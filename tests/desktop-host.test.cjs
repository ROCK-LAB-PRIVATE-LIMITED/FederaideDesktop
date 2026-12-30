const assert = require('node:assert/strict');
const { EventEmitter, once } = require('node:events');
const Module = require('node:module');
const { PassThrough } = require('node:stream');
const { test } = require('node:test');

test('desktop restores chats and protects keyring and managed-secret forms from the chat renderer', async () => {
    let modal;
    let viewer;
    let protocolHandler;
    let beforeSendHeaders;
    const replies = [];
    class Window extends EventEmitter {
        constructor(options) {
            super();
            this.webContents = new EventEmitter();
            this.history = [];
            this.mainFrame = { parent: null };
            Object.assign(this.webContents, {
                id: options?.parent ? 2 : 1,
                navigationHistory: { clear: () => { this.history = [this.mainFrame.url]; } },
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
            this.history.push(url);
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
        session: { defaultSession: {
            setPermissionCheckHandler() {}, setPermissionRequestHandler() {},
            webRequest: { onBeforeSendHeaders: (_filter, handler) => { beforeSendHeaders = handler; } },
        } },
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
    assert.deepEqual(window.history, ['federaide://app/chat'], 'Back must not lead to the launch animation');
    assert.equal(window.mainFrame.url, 'federaide://app/chat');
    assert.ok(replies.some(message => message.type === 'message_block' && message.content === 'restored'));
    assert.ok(!JSON.stringify(replies).includes('test-password'));

    const youtubeURL = 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?playsinline=1';
    const blocked = (url, isMainFrame) => {
        let prevented = false;
        window.webContents.emit('will-frame-navigate', { url, isMainFrame, preventDefault: () => { prevented = true; } });
        return prevented;
    };
    assert.equal(blocked(youtubeURL, false), false);
    assert.equal(blocked(youtubeURL, true), true);
    assert.equal(blocked('https://www.youtube.com/watch?v=dQw4w9WgXcQ', false), true);
    const headers = (webContentsId, resourceType) => {
        let result;
        beforeSendHeaders({ url: youtubeURL, webContentsId, resourceType, requestHeaders: {} }, response => { result = response.requestHeaders; });
        return result;
    };
    assert.deepEqual(headers(window.webContents.id, 'subFrame'), { Referer: 'https://com.federaide.desktop/' });
    assert.deepEqual(headers(window.webContents.id, 'mainFrame'), {});
    assert.deepEqual(headers(2, 'subFrame'), {});

    const statusRequestLine = once(child.stdin, 'data');
    ipcMain.emit('desktop:web-message', chatSender, JSON.stringify({ type: '_request_full_auto_auth' }));
    const statusRequest = JSON.parse((await statusRequestLine)[0]);
    assert.equal(statusRequest.action, 'get_status');
    const updateModeLine = once(child.stdin, 'data');
    output({ type: 'response', id: statusRequest.id, action: statusRequest.action, ok: true,
        status: { team: 'FixtureTeam', session_id: 'chat-id', mode: 'INTERMEDIATE' } });
    const mode = JSON.parse((await updateModeLine)[0]);
    assert.equal(mode.mode, 'EXECUTE');
    assert.equal(mode.operation, 'device_authorized');
    assert.equal(mode.session_id, 'chat-id');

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

    for (const managed of [true, false]) {
        ipcMain.emit('desktop:web-message', chatSender, JSON.stringify({
            type: '_ide_git_remote_form', workspace: '/workspace', path: '.', page: 1, value: 'config',
            remote: { url: 'https://example.invalid/project.git', has_pat: true, managed },
        }));
        const remoteForm = await protocolHandler({ url: modal.mainFrame.url }).text();
        for (const name of ['url', 'username', 'pat']) {
            const type = managed || name === 'pat' ? 'password' : 'text';
            assert.ok(remoteForm.includes('name="' + name + '" type="' + type + '"'), name);
        }
        modal.close();
    }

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

    function submitNative(operation, values) {
        ipcMain.emit('desktop:form-submit', { sender: modal.webContents, senderFrame: modal.mainFrame }, { operation, values });
    }
    const settleForm = () => new Promise(resolve => setImmediate(resolve));
    modal.close();
    await settleForm();
    ipcMain.emit('desktop:web-message', chatSender, JSON.stringify({ action: 'apply_mcp_import', config: '{}' }));
    assert.equal(observed.length, 2);
    ipcMain.emit('desktop:web-message', chatSender, JSON.stringify({ type: '_mcp_editor' }));
    const config = observed.at(-1);
    assert.equal(config.action, 'get_mcp_config');
    output({ type: 'response', id: config.id, action: config.action, ok: true, team: 'FixtureTeam', config: '{}' });
    await settleForm();
    assert.match(await protocolHandler({ url: 'federaide://secure/form' }).text(), /value="setup"/);
    submitNative('setup', {});
    await settleForm();
    assert.match(await protocolHandler({ url: 'federaide://secure/form' }).text(), /value="draft_mcp_import"/);
    submitNative('draft_mcp_import', { input: 'Install example with /bin/example' });
    await settleForm();
    const draft = observed.at(-1);
    assert.equal(draft.action, 'draft_mcp_import');
    assert.equal(draft.path, 'FixtureTeam');
    const source = modal;
    const reply = { type: 'response', id: draft.id, action: draft.action, ok: true };
    output({ ...reply, pending: true });
    await settleForm();
    assert.equal(modal, source);
    const candidate = '{"mcpServers":{"example":{"command":"/bin/example"}}}';
    output({ ...reply, candidate });
    await settleForm();
    assert.notEqual(modal, source);
    assert.equal(observed.at(-1), draft);
    submitNative('apply', { candidate });
    await settleForm();
    const apply = observed.at(-1);
    assert.equal(apply.action, 'apply_mcp_import');
    assert.equal(apply.path, 'FixtureTeam');
    assert.equal(apply.config, candidate);
    output({ type: 'response', id: apply.id, action: apply.action, ok: true });
    await settleForm();
    assert.ok(!replies.some(message => message.candidate === candidate));

    ipcMain.emit('desktop:web-message', chatSender, JSON.stringify({ action: 'save_mcp_config', config: '{}' }));
    assert.equal(observed.at(-1), apply);
    ipcMain.emit('desktop:web-message', chatSender, JSON.stringify({ type: '_mcp_editor' }));
    const rawEditor = observed.at(-1);
    const raw = '{"mcpServers":{"example":{"headers":{"Authorization":"raw-native-fixture"}}}}';
    output({ type: 'response', id: rawEditor.id, action: rawEditor.action, ok: true, team: 'FixtureTeam', config: raw });
    await settleForm();
    assert.match(await protocolHandler({ url: 'federaide://secure/form' }).text(), /raw-native-fixture/);
    const edited = raw.replace('raw-native-fixture', 'edited-native-fixture');
    submitNative('save', { config: edited });
    await settleForm();
    const save = observed.at(-1);
    assert.equal(save.action, 'save_mcp_config');
    assert.equal(save.path, 'FixtureTeam');
    assert.equal(save.config, edited);
    output({ type: 'response', id: save.id, action: save.action, ok: true });
    await settleForm();
    assert.doesNotMatch(JSON.stringify(replies), /(?:raw|edited)-native-fixture/);

    modal.close();
    window.close();
    child.stdout.end();
});
