const { app, BrowserWindow, Menu, dialog, protocol, shell } = require('electron');
const { spawn, execFile } = require('node:child_process');
const { pipeline } = require('node:stream/promises');
const path = require('node:path');
const fs = require('node:fs');
const os = require('node:os');
const { attachDesktop, scheme } = require('./desktop-host');
const { guestOutput } = require('./desktop-whisper');
const { autoUpdater } = require('electron-updater');

const container = 'federaide-lite-sandbox';
let bridgeProcess;
let quitting = false;
let sandboxStarted = false;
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

const LIMA_HOME = path.join(os.homedir(), '.f-lima');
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

function toGuestPath(p) {
    if (process.platform === 'win32') {
        const resolved = path.resolve(p);
        const match = resolved.match(/^([a-zA-Z]):[\\/](.*)$/);
        if (match) {
            const drive = match[1].toLowerCase();
            const rest = match[2].replace(/\\/g, '/');
            return `/${drive}/${rest}`;
        }
        return resolved.replace(/\\/g, '/');
    }
    return p;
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

function workspaceDirectory() {
    return process.platform === 'darwin'
        ? path.join(os.homedir(), 'Documents', 'FederateWorkspace')
        : path.join(os.homedir(), 'FederateWorkspace');
}

function workspaceOnHost(guestPath) {
    if (!guestPath) return workspaceDirectory();
    const mounts = [
        ['/home/federate/.fedlite', path.join(os.homedir(), '.federaide', 'fedlite')],
        ['/home/federate/FedLiteWorkspace', workspaceDirectory()],
        ['/workspace', workspaceDirectory()],
    ];
    for (const [guestRoot, hostRoot] of mounts) {
        const relative = path.posix.relative(guestRoot, guestPath);
        if (relative === '..' || relative.startsWith('../')) continue;
        try {
            const realRoot = fs.realpathSync(hostRoot);
            const directory = fs.realpathSync(path.join(hostRoot, ...relative.split('/')));
            const local = path.relative(realRoot, directory);
            if (local === '..' || local.startsWith('..' + path.sep) || path.isAbsolute(local)) continue;
            if (fs.statSync(directory).isDirectory()) return directory;
        } catch {
            continue;
        }
    }
    return workspaceDirectory();
}

async function startSandbox(broadcastStatus) {
    const ws = workspaceDirectory();
    const configDir = path.join(os.homedir(), '.federaide');

    fs.mkdirSync(ws, { recursive: true });
    fs.mkdirSync(configDir, { recursive: true });
    fs.mkdirSync(LIMA_HOME, { recursive: true });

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
    broadcastStatus('Booting sandbox hypervisor (software emulation mode)...');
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


    const dataDir = path.join(configDir, 'fedlite');
    fs.mkdirSync(dataDir, { recursive: true, mode: 0o700 });
    const exists = await docker('container', 'ls', '-a', '--filter', 'name=^/' + container + '$', '--format', '{{.Names}}');
    if (quitting) return;
    await docker('stop', '-t', '3', 'federaide-sandbox').catch(() => {});
    if (exists === container) {
        await docker('start', container);
    } else {
        broadcastStatus('Creating the Fedlite sandbox…');
        await docker('run', '-d', '--name', container,
            '-p', '127.0.0.1:6080:6080', '-p', '127.0.0.1:6081:6081',
            '-e', 'DISPLAY=:1', '-e', 'QT_XCB_GL_INTEGRATION=none',
            '-v', toGuestPath(ws) + ':/home/federate/FedLiteWorkspace',
            '-v', toGuestPath(ws) + ':/workspace',
            '-v', toGuestPath(dataDir) + ':/home/federate/.fedlite',
            'federaide:debian', 'sleep', 'infinity');
    }
    sandboxStarted = true;
    if (quitting) return;
    broadcastStatus('Preparing the sandbox desktop…');
    await configureSandboxDesktop().catch(error => console.warn('Could not initialize the sandbox desktop:', error.message));
    if (quitting) return;
    broadcastStatus('Starting Fedlite…');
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
        Menu.setApplicationMenu(Menu.buildFromTemplate([
            ...(process.platform === 'darwin' ? [{ role: 'appMenu' }] : []),
            { role: 'editMenu' },
            { role: 'viewMenu', submenu: [
                { role: 'zoomIn' }, { role: 'zoomOut' }, { role: 'resetZoom' }, { role: 'togglefullscreen' },
                { type: 'separator' },
                { label: desktop.displayLabel, click: () => desktop.openDisplay() },
                { label: desktop.terminalLabel, click: () => desktop.openTerminal() },
                { label: desktop.workspaceLabel, click: () => shell.openPath(workspaceOnHost(desktop.workspaceLocation())) },
            ] },
        ]));
        mainWindow.on('closed', () => { mainWindow = null; });
        await mainWindow.loadURL(desktop.startupURL);
        bridgeProcess = await startSandbox(desktop.status);
        if (bridgeProcess) desktop.connect(bridgeProcess);
        if (app.isPackaged) {
            autoUpdater.autoInstallOnAppQuit = true;
            autoUpdater.checkForUpdatesAndNotify().catch(() => {});
        }
    }).catch(async error => {
        if (quitting || !mainWindow || mainWindow.isDestroyed()) return;
        await dialog.showMessageBox(mainWindow, { type: 'error', message: 'FEDERaiDE could not start', detail: error.message });
        app.quit();
    });
    app.on('window-all-closed', () => app.quit());
    let stopping = false;
    app.on('before-quit', event => {
        quitting = true;
        if (!sandboxStarted || stopping) return;
        event.preventDefault();
        stopping = true;
        bridgeProcess?.stdin.end();
        runLimactlAsync(['shell', 'federaide', 'docker', 'stop', '-t', '5', container], 10000)
            .catch(() => {})
            .then(() => runLimactlAsync(['stop', 'federaide'], 15000).catch(() => {}))
            .finally(() => {
                bridgeProcess?.kill();
                app.quit();
            });
    });
}
