const fs = require('node:fs');
const path = require('node:path');

const releases = 'https://github.com/ROCK-LAB-PRIVATE-LIMITED/FederaideDesktop/releases/latest';

// Only the private Lima instance is disposable. Never recurse through a
// partially created VM or a redirected path, or touch the host share.
async function recreateVM(home, lima) {
    const instance = path.join(home, 'federaide');
    for (const dir of [home, instance]) {
        const info = fs.lstatSync(dir, { throwIfNoEntry: false });
        if (!info) return;
        if (!info.isDirectory()) throw new Error('Refusing to reset a redirected VM directory.');
    }
    const config = fs.lstatSync(path.join(instance, 'lima.yaml'), { throwIfNoEntry: false });
    if (!config) {
        // Lima cannot delete an instance whose initial creation failed.
        fs.renameSync(instance, path.join(home, '.incomplete-' + Date.now()));
    } else {
        if (!config.isFile()) throw new Error('Invalid Lima configuration.');
        await lima(['delete', '--force', 'federaide'], 60000);
        if (fs.existsSync(instance)) throw new Error('Lima did not remove the previous VM.');
    }
    fs.rmSync(path.join(home, '.boot_success'), { force: true });
}

function maintenanceMenu({ app, autoUpdater, dialog, shell, Menu, window, perform }) {
    const item = id => Menu.getApplicationMenu()?.getMenuItemById(id);
    const show = options => window.isDestroyed() ? Promise.resolve({ response: -1 }) :
        dialog.showMessageBox(window, { title: 'FEDERaiDE Desktop', ...options });
    const checkLabel = 'Check for Updates…';
    let checking = false, manual = false, downloaded = '', ready = false, busy = false;
    const vmActions = ['restart', 'recreate', 'stop'];
    function refresh() {
        if (!item('updates')) return;
        for (const id of vmActions) item(id).enabled = ready && !busy;
        item('updates').enabled = !busy && !checking && (!downloaded || ready);
    }
    function updateLabel(label) {
        const entry = item('updates');
        if (!entry || window.isDestroyed()) return;
        entry.label = label;
        refresh();
    }
    async function confirm(action) {
        if (busy || !ready) return;
        busy = true;
        refresh();
        const reset = action === 'recreate';
        const label = { restart: 'Restart VM', recreate: 'Delete and Recreate VM', stop: 'Stop VM and Quit', install: 'Install and Restart' }[action];
        const { response } = await show({
            type: reset ? 'warning' : 'question',
            message: action === 'install' ? 'Install FEDERaiDE ' + downloaded + '?' : label + '?',
            detail: 'Save your work first. Running agents and terminal jobs will stop. ' +
                (reset ? 'All files and installed software stored only inside the VM will be permanently deleted. Teams and workspaces in ~/.fed_desk will be kept. Desktop will restart and create a fresh VM.' :
                    action === 'stop' ? 'Desktop will close.' : 'Desktop will restart.'),
            buttons: ['Cancel', label], defaultId: 0, cancelId: 0, noLink: true,
        });
        if (response !== 1 || window.isDestroyed()) {
            busy = false;
            refresh();
            return;
        }
        await perform(action);
    }
    async function fallback(message) {
        const { response } = await show({ type: 'info', message, detail: 'Installed version ' + app.getVersion(),
            buttons: ['Close', 'Open Releases'], cancelId: 0 });
        if (response === 1) await shell.openExternal(releases);
    }
    function finish(message) {
        if (!checking) return;
        checking = false;
        if (!window.isDestroyed()) window.setProgressBar(-1);
        updateLabel(downloaded ? 'Install ' + downloaded + ' and Restart…' : checkLabel);
        if (manual && !busy) {
            if (message) void fallback(message);
            else if (downloaded && ready) void confirm('install');
            else void show({ message: downloaded ? 'Update downloaded. Install it from View after startup.' :
                'FEDERaiDE ' + app.getVersion() + ' is up to date.' });
        }
        manual = false;
    }
    const supported = app.isPackaged && !process.env.PORTABLE_EXECUTABLE_FILE &&
        (process.platform !== 'linux' || !!process.env.APPIMAGE);
    const preference = path.join(app.getPath('userData'), 'automatic-updates');
    let automatic = false;
    try { automatic = supported && fs.readFileSync(preference, 'utf8') === 'enabled'; }
    catch { /* Missing or unreadable preferences default to manual updates. */ }
    autoUpdater.autoDownload = true;
    autoUpdater.autoInstallOnAppQuit = automatic;
    function setAutomatic(entry) {
        if (busy) { entry.checked = automatic; return; }
        try {
            fs.writeFileSync(preference, entry.checked ? 'enabled' : 'disabled', { mode: 0o600 });
        } catch (error) {
            entry.checked = automatic;
            void show({ type: 'error', message: 'Could not save the update preference.', detail: error.message });
            return;
        }
        automatic = entry.checked;
        autoUpdater.autoInstallOnAppQuit = automatic;
    }
    autoUpdater.on('error', error => finish('Update failed. ' + error.message));
    autoUpdater.on('update-not-available', () => finish());
    autoUpdater.on('update-available', info => updateLabel('Downloading ' + info.version + '…'));
    autoUpdater.on('download-progress', ({ percent }) => {
        if (window.isDestroyed() || !checking) return;
        window.setProgressBar(percent / 100);
        updateLabel('Downloading Update (' + Math.floor(percent) + '%)…');
    });
    autoUpdater.on('update-downloaded', info => {
        downloaded = info.version;
        finish();
    });
    async function check(interactive) {
        if (busy || checking || (!interactive && !automatic)) return;
        if (downloaded) return confirm('install');
        if (!supported) {
            if (interactive) await fallback('This build uses manual updates.');
            return;
        }
        manual = interactive;
        checking = true;
        updateLabel('Checking for Updates…');
        try {
            const result = interactive ? await autoUpdater.checkForUpdates() : await autoUpdater.checkForUpdatesAndNotify();
            if (!result) finish('Automatic updates are unavailable in this build.');
            else if (result.downloadPromise) await result.downloadPromise;
        } catch (error) {
            finish('Update failed. ' + error.message);
        }
    }
    return {
        entries: [
            { id: 'restart', label: 'Restart VM…', enabled: false, click: () => confirm('restart') },
            { id: 'recreate', label: 'Delete and Recreate VM…', enabled: false, click: () => confirm('recreate') },
            { id: 'stop', label: 'Stop VM and Quit…', enabled: false, click: () => confirm('stop') },
            { type: 'separator' },
            { id: 'automatic-updates', label: 'Automatic Updates', type: 'checkbox',
                checked: automatic, enabled: supported, click: setAutomatic },
            { id: 'updates', label: checkLabel, click: () => check(true) },
            { label: 'Open Releases', click: () => shell.openExternal(releases) },
        ],
        started() { ready = true; refresh(); },
        check,
    };
}

module.exports = { maintenanceMenu, recreateVM };
