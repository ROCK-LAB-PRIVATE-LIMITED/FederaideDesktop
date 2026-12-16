const assert = require('node:assert/strict');
const { EventEmitter, once } = require('node:events');
const Module = require('node:module');
const { PassThrough } = require('node:stream');
const { test } = require('node:test');

test('desktop restores chats and protects keyring and managed-secret forms from the chat renderer', async () => {
    let modal;
    let viewer;
    let protocolHandler;
    const replies = [];
    class Window extends EventEmitter {
        constructor(options) {
            super();
            this.webContents = new EventEmitter();
            this.mainFrame = { parent: null };
            Object.assign(this.webContents, {
                setWindowOpenHandler() {},
                getURL: () => this.mainFrame.url,
                mainFrame: this.mainFrame,
                send: (_channel, message) => replies.push(message),
            });
            if (options?.modal) modal = this;
            if (options?.parent && !options.modal && !options.webPreferences?.preload) viewer = this;
        }
        isDestroyed() { return !!this.destroyed; }
        focus() { this.focused = true; }
        async loadURL(url) {
            this.mainFrame.url = url;
            this.webContents.emit('did-finish-load');
        }
        close() {
            this.destroyed = true;
            this.emit('closed');
        }
    }
    const ipcMain = new EventEmitter();
    const electron = {
        app: { getVersion: () => '1.5.2', getPath: () => require('node:os').tmpdir() },
        BrowserWindow: Window,
        ipcMain,
        protocol: { handle: (_scheme, handler) => { protocolHandler = handler; } },
        session: { defaultSession: { setPermissionCheckHandler() {}, setPermissionRequestHandler() {} } },
    };
    const previousLoad = Module._load;
    let attachDesktop;
    try {
        Module._load = function(request, ...args) {
            return request === 'electron' ? electron : previousLoad.call(this, request, ...args);
        };
        ({ attachDesktop } = require('../desktop-host'));
    } finally {
        Module._load = previousLoad;
    }

    const window = new Window();
    const displayProcess = Object.assign(new EventEmitter(), {
        stdout: new PassThrough(), kill() { this.stdout.end(); this.emit('close'); },
    });
    const app = await attachDesktop(window, {
        container: 'federaide-lite-sandbox',
        guest(args) {
            assert.deepEqual(args, ['-e', 'DISPLAY=:1', 'federaide-lite-sandbox', 'stdbuf', '-oL', 'xprop', '-spy', '-root', '_NET_CLIENT_LIST']);
            return displayProcess;
        },
    });
    await window.loadURL(app.startupURL);
    assert.equal(protocolHandler({ url: 'federaide://app/chat' }).status, 404);
    const child = Object.assign(new EventEmitter(), {
        stdin: new PassThrough(), stdout: new PassThrough(), stderr: new PassThrough(),
    });
    const output = message => child.stdout.write(JSON.stringify(message) + '\n');
    app.connect(child);
    output({ type: 'ready', protocol: 1, needs_password_setup: false });
    assert.ok(modal);
    const modalSender = { sender: modal.webContents, senderFrame: modal.mainFrame };
    const chatSender = { sender: window.webContents, senderFrame: window.mainFrame };
    const credentials = { values: { password: 'test-password' }, operation: 'save' };
    ipcMain.emit('desktop:form-submit', chatSender, credentials);
    assert.equal(modal.destroyed, undefined);

    const firstLine = once(child.stdin, 'data');
    ipcMain.emit('desktop:form-submit', modalSender, credentials);
    const unlock = JSON.parse((await firstLine)[0]);
    assert.equal(unlock.action, 'keyring_unlock');
    assert.equal(unlock.password, 'test-password');
    const secondLine = once(child.stdin, 'data');
    output({ type: 'response', id: unlock.id, action: unlock.action, ok: true, status: { workspace: '/workspace', team: 'FixtureTeam' } });
    const resume = JSON.parse((await secondLine)[0]);
    assert.equal(resume.operation, 'resume');
    const chatReady = once(window.webContents, 'did-finish-load');
    output({ type: 'response', id: resume.id, action: resume.action, ok: true, resumed_chat: true,
        messages: [{ role: 'user', content: 'restored' }], status: { active_agent: 'Rita', team: 'FixtureTeam', workspace: '/workspace', agents: [] } });
    await chatReady;
    assert.equal(window.mainFrame.url, 'federaide://app/chat');
    assert.ok(replies.some(message => message.type === 'message_block' && message.content === 'restored'));
    assert.ok(!JSON.stringify(replies).includes('test-password'));

    displayProcess.stdout.write('_NET_CLIENT_LIST(WINDOW): window id # \n');
    assert.equal(viewer, undefined);
    displayProcess.stdout.write('_NET_CLIENT_LIST(WINDOW): window id # 0x0200004\n');
    assert.match(viewer.mainFrame.url, /^http:\/\/127\.0\.0\.1:6080\/vnc\.html\?/);
    const firstViewer = viewer;
    displayProcess.stdout.write('_NET_CLIENT_LIST(WINDOW): window id # 0x0200004, 0x0400012\n');
    assert.equal(viewer, firstViewer);
    assert.equal(viewer.focused, undefined);
    ipcMain.emit('desktop:web-message', chatSender, JSON.stringify({ type: '_desktop_display', url: 'https://invalid.example' }));
    assert.equal(viewer.focused, true);
    assert.equal(viewer, firstViewer);
    app.openTerminal();
    assert.ok(replies.some(message => message.type === 'desktop:show-terminal'));

    const requestLine = once(child.stdin, 'data');
    ipcMain.emit('desktop:web-message', chatSender, JSON.stringify({ action: 'get_status', password: 'untrusted' }));
    const outgoing = JSON.parse((await requestLine)[0]);
    assert.equal(outgoing.action, 'get_status');
    assert.equal(outgoing.password, 'test-password');

    const observed = [];
    child.stdin.on('data', line => observed.push(JSON.parse(line)));
    ipcMain.emit('desktop:web-message', chatSender, JSON.stringify({
        action: 'managed_secrets_save', path: 'FixtureTeam', name: 'api', secret: 'forged',
    }));
    assert.equal(observed.length, 0);
    ipcMain.emit('desktop:web-message', chatSender, JSON.stringify({ type: '_managed_secrets_open' }));
    assert.equal(observed[0].action, 'managed_secrets_list');
    output({ type: 'response', id: observed[0].id, action: observed[0].action, ok: true,
        team: 'FixtureTeam', names: ['existing'] });
    await new Promise(resolve => setImmediate(resolve));
    const chooser = modal;
    const html = await protocolHandler({ url: 'federaide://secure/form' }).text();
    assert.match(html, /%existing%/);
    assert.match(html, /••••••••/);
    ipcMain.emit('desktop:form-submit', { sender: chooser.webContents, senderFrame: chooser.mainFrame },
        { operation: 'choose', values: { name: '' } });
    await new Promise(resolve => setImmediate(resolve));
    assert.notEqual(chooser, modal);
    ipcMain.emit('desktop:form-submit', chatSender, { operation: 'save', values: { name: 'api', secret: 'forged' } });
    assert.equal(observed.length, 1);
    const editor = modal;
    ipcMain.emit('desktop:form-submit', { sender: editor.webContents, senderFrame: editor.mainFrame },
        { operation: 'save', values: { name: 'api', secret: 'native-secret-fixture' } });
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(observed[1].action, 'managed_secrets_save');
    assert.equal(observed[1].path, 'FixtureTeam');
    assert.equal(observed[1].secret, 'native-secret-fixture');
    output({ type: 'response', id: observed[1].id, action: observed[1].action, ok: true,
        team: 'FixtureTeam', names: ['api'] });
    await new Promise(resolve => setImmediate(resolve));
    assert.ok(!replies.some(message => message.names?.includes('api')));
    assert.ok(!JSON.stringify(replies).includes('native-secret-fixture'));
    modal.close();
    window.close();
    child.stdout.end();
});
