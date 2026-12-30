const { app, BrowserWindow, Menu, dialog, protocol, shell } = require('electron');
const { spawn, execFile } = require('node:child_process');
const { pipeline } = require('node:stream/promises');
const path = require('node:path');
const fs = require('node:fs');
const os = require('node:os');
const { attachDesktop, scheme } = require('./desktop-host');
const { guestOutput } = require('./desktop-whisper');
const { maintenanceMenu, recreateVM } = require('./desktop-maintenance');
const { autoUpdater } = require('electron-updater');

const container = 'federaide-lite-sandbox';
let bridgeProcess;
let quitting = false;
let sandboxStarted = false;
let vmStarted = false;
function runLimactlAsync(args, timeout) {
    const limactl = getLimactlPath();
    return new Promise((resolve, reject) => {
        execFile(limactl, args, { env: process.env, timeout }, (err, stdout, stderr) => {
            if (err) return reject(new Error(stderr || err.message));
            resolve(stdout ? stdout.trim() : '');
        });
    });
}

let mainWindow;

// Never boot a pre-isolation VM. Its saved YAML shares native team files.
// Keep VM configuration and SSH keys outside the guest share.
const LIMA_HOME = path.join(os.homedir(), '.f-lima-desk');
process.env.LIMA_HOME = LIMA_HOME;

function getLimactlPath() {
    const platform = process.platform;
    const arch = process.arch;
    const binaryName = platform === 'win32' ? 'limactl.exe' : 'limactl';

    const candidates = [
        path.join(process.resourcesPath, 'bin', `${platform}-${arch}`, 'bin', binaryName),
        path.join(process.resourcesPath, 'bin', `${platform}-${arch}`, binaryName),
        path.join(process.resourcesPath, 'bin', binaryName),
        path.join(__dirname, 'resources', 'bin', `${platform}-${arch}`, 'bin', binaryName),
        path.join(__dirname, 'resources', 'bin', `${platform}-${arch}`, binaryName),
        path.join(__dirname, '..', 'resources', 'bin', `${platform}-${arch}`, 'bin', binaryName)
    ];

    for (const p of candidates) {
        if (fs.existsSync(p)) {
            // Prepend the folder containing limactl & qemu-img to PATH
            const binDir = path.dirname(p);
            const pathSep = process.platform === 'win32' ? ';' : ':';
            if (!process.env.PATH || !process.env.PATH.includes(binDir)) {
                process.env.PATH = `${binDir}${pathSep}${process.env.PATH || ''}`;
            }
            return p;
        }
    }

    throw new Error(`limactl binary not found inside app bundle. Checked:\n` + candidates.join('\n'));
}

function getResourceAsset(subpath) {
    const candidates = [
        path.join(process.resourcesPath, subpath),
        path.join(__dirname, 'resources', subpath),
        path.join(__dirname, '..', 'resources', subpath)
    ];
    for (const p of candidates) {
        if (fs.existsSync(p)) return p;
    }
    return path.join(process.resourcesPath, subpath);
}


const docker = (...args) => runLimactlAsync(['shell', 'federaide', 'docker', ...args]);
const guestProcess = (args, stdio = ['pipe', 'pipe', 'pipe']) =>
    spawn(getLimactlPath(), ['shell', 'federaide', 'docker', 'exec', ...args], { stdio });

async function configureSandboxDesktop() {
    const config = '/app/configure-sandbox-desktop.sh';
    await installGuestBinary(path.join(__dirname, 'assets', 'configure-sandbox-desktop.sh'), config);
    await installGuestBinary(path.join(__dirname, 'assets', 'sandbox-entrypoint.sh'), '/entrypoint.sh');
    await guestOutput({ guest: guestProcess, container }, ['bash', config], {
        signal: AbortSignal.timeout(300000),
    });
}

async function installGuestBinary(binary, destination) {
    const install = guestProcess(['-i', '-u', 'root', container, 'sh', '-ec',
        `tmp=$(mktemp /usr/local/bin/.federaide.XXXXXX); trap 'rm -f "$tmp"' EXIT; cat > "$tmp"; chmod 755 "$tmp"; mv -f "$tmp" "$1"`, 'install', destination],
        ['pipe', 'ignore', 'ignore']);
    const uploaded = new Promise((resolve, reject) => {
        install.once('error', reject);
        install.once('close', code => code === 0 ? resolve() : reject(new Error('Installing the bundled sandbox executable failed.')));
    });
    await Promise.all([uploaded, pipeline(fs.createReadStream(binary), install.stdin)]);
}

function desktopDirectory(...parts) {
    let dir = fs.realpathSync(os.homedir());
    for (const name of ['.fed_desk', ...parts]) {
        dir = path.join(dir, name);
        fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
        // Reject symlinks and Windows junctions before creating any children.
        if (!fs.lstatSync(dir).isDirectory() || path.relative(dir, fs.realpathSync(dir))) {
            throw new Error('Desktop storage must be a local directory without redirects: ' + dir);
        }
    }
    return dir;
}

function workspaceOnHost(guestPath) {
    const root = desktopDirectory('workspaces');
    if (!guestPath || !path.posix.isAbsolute(guestPath)) return root;
    const relative = path.posix.relative('/workspace', guestPath);
    if (relative === '..' || relative.startsWith('../') || /[\\:]/.test(relative)) return root;
    try {
        const directory = fs.realpathSync(path.join(root, relative));
        const local = path.relative(root, directory);
        if (local !== '..' && !local.startsWith('..' + path.sep) && !path.isAbsolute(local)
            && fs.statSync(directory).isDirectory()) return directory;
    } catch {
        // The team workspace may not exist yet.
    }
    return root;
}

async function startSandbox(broadcastStatus) {
    desktopDirectory('workspaces');
    desktopDirectory('data');
    fs.mkdirSync(LIMA_HOME, { recursive: true, mode: 0o700 });
    if (!fs.lstatSync(LIMA_HOME).isDirectory()) throw new Error('Invalid Lima home directory.');

    const limactl = getLimactlPath();

    let yamlFile = 'federaide-linux.yaml';
    if (process.platform === 'win32') yamlFile = 'federaide-win.yaml';
    else if (process.platform === 'darwin') yamlFile = 'federaide-mac.yaml';

    const yamlConfig = getResourceAsset(path.join('lima', yamlFile));
    let imageFile = 'federaide-debian.tar.gz';
    if (process.arch === 'arm64' && fs.existsSync(getResourceAsset(path.join('images', 'federaide-debian-arm.tar.gz')))) {
        imageFile = 'federaide-debian-arm.tar.gz';
    }
    const imageTar = getResourceAsset(path.join('images', imageFile));

    broadcastStatus('Checking sandbox environment...');

    // Reuse the existing VM so upgrades retain its configuration and data.
    const instanceDir = path.join(LIMA_HOME, 'federaide');
    const instanceExists = fs.existsSync(path.join(instanceDir, 'lima.yaml'));

    if (!instanceExists) {
        broadcastStatus('Creating sandbox virtual machine...');
        if (fs.existsSync(instanceDir)) {
            throw new Error('The existing Lima instance is incomplete. Its files have been preserved.');
        }
        await runLimactlAsync(['create', '--name=federaide', '--tty=false', yamlConfig]);
    }

    // An existing software-emulated VM can take longer to boot.
    broadcastStatus('Booting sandbox virtual machine…');
    if (quitting) return;
    vmStarted = true;
    try {
        await runLimactlAsync(['start', 'federaide', '--tty=false', '--timeout=30m']);
    } catch (error) {
        if (process.platform !== 'win32' || fs.existsSync(path.join(LIMA_HOME, '.boot_success'))) throw error;
        const flag = path.join(LIMA_HOME, 'whpx-irqchip.conf');
        const current = fs.existsSync(flag) ? fs.readFileSync(flag, 'utf8') : '';
        fs.writeFileSync(flag, /enabled\s*=\s*(true|on|1)\b/i.test(current) ? 'enabled=false\n' : 'enabled=true\n');
        throw new Error(error.message + '\n\nRestart FEDERaiDE to retry with the alternate Windows hypervisor setting.');
    }
    if (process.platform === 'win32') fs.writeFileSync(path.join(LIMA_HOME, '.boot_success'), '1');


    // Never silently write team data into the VM disk if the share failed.
    await runLimactlAsync(['shell', 'federaide', 'mountpoint', '-q', '/mnt/fed_desk']);
    const hasImage = await docker('image', 'inspect', '--format', '{{.Id}}', 'federaide:debian').then(() => true, () => false);
    if (quitting) return;
    if (!hasImage) {
        broadcastStatus('Importing container engine image...');
        const loadProc = spawn(limactl, ['shell', 'federaide', 'docker', 'load'], { stdio: ['pipe', 'ignore', 'ignore'] });
        const loaded = new Promise((resolve, reject) => {
            loadProc.once('error', reject);
            loadProc.once('close', code => code === 0 ? resolve() : reject(new Error('The bundled sandbox image could not be imported.')));
        });
        await Promise.all([loaded, pipeline(fs.createReadStream(imageTar), loadProc.stdin)]);

    }


    const exists = await docker('container', 'ls', '-a', '--filter', 'name=^/' + container + '$', '--format', '{{.Names}}');
    if (quitting) return;
    await docker('stop', '-t', '3', 'federaide-sandbox').catch(() => {});
    if (exists === container) {
        await docker('start', container);
    } else {
        broadcastStatus('Creating the FEDERaiDE sandbox…');
        await docker('run', '-d', '--name', container,
            '-p', '127.0.0.1:6080:6080', '-p', '127.0.0.1:6081:6081',
            '-e', 'DISPLAY=:1', '-e', 'QT_XCB_GL_INTEGRATION=none',
            '--mount', 'type=bind,src=/mnt/fed_desk/workspaces,dst=/workspace',
            '--mount', 'type=bind,src=/mnt/fed_desk/data,dst=/home/federate/.federaide/core',
            'federaide:debian', 'sleep', 'infinity');
    }
    sandboxStarted = true;
    if (quitting) return;
    broadcastStatus('Preparing the sandbox desktop…');
    await configureSandboxDesktop().catch(error => console.warn('Could not initialize the sandbox desktop:', error.message));
    if (quitting) return;
    broadcastStatus('Starting FEDERaiDE…');
    const guestArch = await docker('exec', container, 'uname', '-m');
    const arch = { aarch64: 'arm64', x86_64: 'amd64' }[guestArch];
    if (!arch) throw new Error('Unsupported sandbox architecture: ' + guestArch);
    await installGuestBinary(getResourceAsset(path.join('engine', 'fedlite-linux-' + arch)), '/usr/local/bin/federaide-bridge');
    await docker('exec', '-u', 'root', container, 'ln', '-sfn', '/usr/local/bin/federaide-bridge', '/usr/local/bin/federaide-show-image');
    const whisper = getResourceAsset(path.join('engine', 'whisper-linux-' + arch));
    if (fs.existsSync(whisper)) await installGuestBinary(whisper, '/usr/local/bin/federaide-whisper');
    if (quitting) return;
    const cache = '/home/federate/.cache/federaide-desktop';
    await docker('exec', container, 'mkdir', '-p', cache);
    await docker('exec', container, 'chmod', '700', cache);
    return guestProcess(['-i', '-e', 'DISPLAY=:1', '-e', 'CACHE_DIR=' + cache, '-e', 'FEDLITE_WORKSPACES_DIR=/workspace', '-e', 'TZ=' + Intl.DateTimeFormat().resolvedOptions().timeZone, container, '/usr/local/bin/federaide-bridge']);
}

if (!app.requestSingleInstanceLock()) app.quit();
else {
    protocol.registerSchemesAsPrivileged([{ scheme, privileges: { standard: true, secure: true } }]);
    app.on('second-instance', () => mainWindow?.focus());
    let shutdownComplete = false;
    let maintenance;
    async function shutdown(action) {
        if (quitting) return;
        quitting = true;
        if (action !== 'stop') autoUpdater.autoInstallOnAppQuit = false;
        try {
            bridgeProcess?.stdin.end();
            if (sandboxStarted) {
                await runLimactlAsync(['shell', 'federaide', 'docker', 'stop', '-t', '5', container], 15000).catch(() => {});
            }
            if (vmStarted) {
                await runLimactlAsync(['stop', 'federaide'], 45000).catch(error => {
                    if (action !== 'recreate') throw error;
                });
            }
            if (action === 'recreate') await recreateVM(LIMA_HOME, runLimactlAsync);
            if (action === 'restart' || action === 'recreate') {
                const executable = process.platform === 'linux' ? process.env.APPIMAGE :
                    process.platform === 'win32' ? process.env.PORTABLE_EXECUTABLE_FILE : undefined;
                if (app.isPackaged && executable && path.isAbsolute(executable)) app.relaunch({ execPath: executable });
                else app.relaunch();
            }
        } catch (error) {
            dialog.showErrorBox('Desktop maintenance failed', error.message);
            action = 'stop';
        } finally {
            bridgeProcess?.kill();
            shutdownComplete = true;
            if (action === 'install') {
                const failed = error => {
                    dialog.showErrorBox('Update installation failed', error.message);
                    app.quit();
                };
                autoUpdater.once('error', failed);
                try { await autoUpdater.quitAndInstall(false, true); }
                catch (error) { failed(error); }
            } else app.quit();
        }
    }
    app.whenReady().then(async () => {
        Menu.setApplicationMenu(null);
        mainWindow = new BrowserWindow({
            title: 'FEDERaiDE Desktop',
            width: 1200, height: 800, minWidth: 420, minHeight: 400,
            icon: path.join(__dirname, 'assets', 'icon.png'), backgroundColor: '#060709',
            webPreferences: { preload: path.join(__dirname, 'preload.js'), nodeIntegration: false, sandbox: true, contextIsolation: true },
        });
        mainWindow.on('page-title-updated', event => event.preventDefault());
        const desktop = await attachDesktop(mainWindow, {
            guest: (args, stdio) => guestProcess(args, stdio), container,
        });
        maintenance = maintenanceMenu({ app, autoUpdater, dialog, shell, Menu, window: mainWindow, perform: shutdown });
        Menu.setApplicationMenu(Menu.buildFromTemplate([
            ...(process.platform === 'darwin' ? [{ role: 'appMenu' }] : []),
            { role: 'editMenu' },
            { label: 'View', submenu: [
                { role: 'zoomIn' }, { role: 'zoomOut' }, { role: 'resetZoom' }, { role: 'togglefullscreen' },
                { type: 'separator' },
                { label: desktop.displayLabel, click: () => desktop.openDisplay() },
                { label: desktop.terminalLabel, click: () => desktop.openTerminal() },
                { label: desktop.workspaceLabel, click: () => {
                    try {
                        shell.openPath(workspaceOnHost(desktop.workspaceLocation()));
                    } catch (error) {
                        dialog.showErrorBox('Cannot open workspace', error.message);
                    }
                } },
                { type: 'separator' },
                ...maintenance.entries,
            ] },
        ]));
        mainWindow.on('closed', () => { mainWindow = null; });
        await mainWindow.loadURL(desktop.startupURL);
        void maintenance.check(false);
        bridgeProcess = await startSandbox(desktop.status);
        if (bridgeProcess) desktop.connect(bridgeProcess);
        if (!quitting) maintenance.started();
    }).catch(async error => {
        if (quitting || !mainWindow || mainWindow.isDestroyed()) return;
        if (maintenance) maintenance.started();
        await dialog.showMessageBox(mainWindow, {
            type: 'error', message: 'FEDERaiDE could not start',
            detail: error.message + (maintenance ? '\n\nUse View to restart or recreate the VM, or check for updates.' : ''),
        });
        if (!maintenance) app.quit();
        else if (mainWindow && !mainWindow.isDestroyed()) mainWindow.webContents.send('desktop:startup', 'Startup failed. Open View for recovery options.');
    });
    app.on('window-all-closed', () => app.quit());
    app.on('before-quit', event => {
        if (shutdownComplete || (!quitting && !vmStarted && !sandboxStarted)) return;
        event.preventDefault();
        void shutdown('stop');
    });
}
