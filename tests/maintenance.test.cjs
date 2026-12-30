const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { EventEmitter } = require('node:events');
const { maintenanceMenu, recreateVM } = require('../desktop-maintenance');

test('reset targets only the private VM and refuses redirected instances', async t => {
    const home = fs.mkdtempSync(path.join(os.tmpdir(), 'desktop-test-'));
    t.after(() => fs.rmSync(home, { recursive: true, force: true }));
    const share = path.join(home, 'share');
    const vm = path.join(home, 'federaide');
    fs.mkdirSync(share);
    fs.symlinkSync(share, vm, 'junction');
    await assert.rejects(recreateVM(home, assert.fail), /redirected/);
    fs.unlinkSync(vm);
    fs.mkdirSync(vm);
    await recreateVM(home, assert.fail);
    assert.ok(fs.readdirSync(home).some(name => name.startsWith('.incomplete-')));
    fs.mkdirSync(vm);
    fs.writeFileSync(path.join(vm, 'lima.yaml'), '');
    await assert.rejects(recreateVM(home, async () => {}), /did not remove/);
    await recreateVM(home, async args => {
        assert.deepEqual(args, ['delete', '--force', 'federaide']);
        fs.rmSync(vm, { recursive: true });
    });
    assert.ok(fs.existsSync(share));
});

function fixture(t, packaged = true, directory) {
    if (!directory) {
        directory = fs.mkdtempSync(path.join(os.tmpdir(), 'desktop-updates-'));
        t.after(() => fs.rmSync(directory, { recursive: true, force: true }));
    }
    const updater = new EventEmitter();
    const dialogs = [], actions = [], progress = [], replies = [];
    const item = id => menu.entries.find(entry => entry.id === id);
    const menu = maintenanceMenu({
        app: { getPath: () => directory, isPackaged: packaged, getVersion: () => '1' },
        Menu: { getApplicationMenu: () => ({ getMenuItemById: item }) },
        dialog: { showMessageBox: async (_, options) => {
            dialogs.push(options);
            return { response: replies.shift() ?? 0 };
        } },
        window: { isDestroyed: () => false, setProgressBar: n => progress.push(n) },
        shell: { openExternal: url => actions.push(url) },
        autoUpdater: updater, perform: action => actions.push(action),
    });
    return { menu, item, updater, dialogs, replies, actions, progress };
}

test('VM actions require startup, explicit confirmation and exclude overlapping actions', async t => {
    const { menu, item, dialogs, replies, actions } = fixture(t);
    await item('restart').click();
    assert.equal(dialogs.length, 0);
    menu.started();
    await item('recreate').click();
    assert.equal(dialogs[0].defaultId, 0);
    assert.deepEqual(actions, []);
    replies.push(1);
    await Promise.all([item('recreate').click(), item('restart').click()]);
    assert.deepEqual(actions, ['recreate']);
});

test('update progress, background checks and confirmed installation', async t => {
    const old = process.env.APPIMAGE;
    process.env.APPIMAGE = '/tmp/example';
    t.after(() => { if (old === undefined) delete process.env.APPIMAGE; else process.env.APPIMAGE = old; });
    const { menu, item, updater, dialogs, replies, actions, progress } = fixture(t);
    menu.started();
    let checks = 0;
    updater.checkForUpdatesAndNotify = async () => { checks++; updater.emit('update-not-available'); };
    await menu.check(false);
    assert.equal(checks, 0);
    assert.equal(updater.autoInstallOnAppQuit, false);
    assert.equal(dialogs.length, 0);
    updater.checkForUpdates = async () => {
        updater.emit('download-progress', { percent: 50 });
        assert.equal(item('updates').enabled, false);
        updater.emit('update-downloaded', { version: '2' });
        return {};
    };
    await item('updates').click();
    assert.deepEqual(progress.slice(-2), [0.5, -1]);
    assert.match(item('updates').label, /Install 2/);
    assert.deepEqual(actions, []);
    replies.push(1);
    await item('updates').click();
    assert.deepEqual(actions, ['install']);
});

test('manual builds offer the desktop release page', async t => {
    const { item, replies, actions } = fixture(t, false);
    replies.push(1);
    await item('updates').click();
    assert.match(actions[0], /FederaideDesktop\/releases\/latest$/);
});

test('automatic updates require explicit opt-in and remember both choices across launches', async t => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'desktop-opt-in-'));
    const old = process.env.APPIMAGE;
    process.env.APPIMAGE = '/tmp/example';
    t.after(() => {
        fs.rmSync(dir, { recursive: true, force: true });
        if (old === undefined) delete process.env.APPIMAGE; else process.env.APPIMAGE = old;
    });
    for (const expected of [false, true, false]) {
        const { item, menu, updater } = fixture(t, true, dir);
        const toggle = item('automatic-updates');
        assert.equal(toggle.checked, expected);
        assert.equal(updater.autoInstallOnAppQuit, expected);
        let checks = 0;
        updater.checkForUpdatesAndNotify = async () => { checks++; updater.emit('update-not-available'); };
        await menu.check(false);
        assert.equal(checks, Number(expected));
        toggle.checked = !expected;
        toggle.click(toggle);
        assert.equal(updater.autoInstallOnAppQuit, !expected);
    }
});
