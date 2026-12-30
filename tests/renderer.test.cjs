const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');

test('the staged Mobile renderer compiles for Electron in all supported languages', async () => {
    const { createClientHTML } = await import('../desktop-ui/web.mjs');
    const { uiText, setUILanguage } = await import('../desktop-ui/uiText.mjs');
    const { requestForWebView, webEvents } = await import('../desktop-ui/liteBridge.mjs');
    const desktop = fs.readFileSync(path.join(__dirname, '../desktop-host.js'), 'utf8');
    const ids = [...desktop.matchAll(/(?<![\w])t\('(mobile_\w+)'\)/g)].map(match => match[1]);
    const locales = ['en', 'bn', 'hi'];
    for (const language of locales) {
        setUILanguage(language);
        for (const id of ids) assert.ok(uiText(id).length, id);
        const html = createClientHTML('1.4.6');
        assert.equal(html.match(/class="starter-card"/g).length, 4);
        assert.ok(html.includes(uiText('mobile_starter_make_game')));
        assert.ok(html.includes(uiText('mobile_starter_programming')));
        assert.ok(html.includes(uiText('mobile_starter_guide')));
        assert.ok(html.includes(uiText('mobile_deep_research')));
        assert.ok(html.includes('id="team-git-conflict"'));
        for (const side of ['local', 'remote']) assert.ok(html.includes(uiText('mobile_team_git_' + side)));
        assert.ok(html.includes('case "prompt_delivery"'));
        assert.ok(html.includes('msg.waiting_agent'));
        assert.match(html, /id="welcome-hero">\s*<h1 id="starter-title"><\/h1>\s*<p id="starter-subtitle"><\/p>/);
        assert.match(html, /\.welcome-hero \{[^}]*text-align: center;/);
        assert.ok(html.includes('linear-gradient(135deg, var(--brand-primary) 40%, var(--theme-secondary) 100%)'));
        assert.ok(html.includes('window.desktopHost.onMessage'));
        assert.doesNotMatch(html, /id="turn-queue-current"/);
        assert.match(html, /id="turn-queue-next"/);
        assert.ok(html.includes(uiText('queued_agents')));
        for (const key of ['acute_duration','mood_duration','relational_acute_duration','relational_mood_duration','drive_duration']) {
            assert.ok(html.includes(key + ": 'duration'"), key);
            const fields = { name: 'Ada', [key]: 2.5 };
            assert.deepEqual(requestForWebView({ action: 'patch_agent_settings', fields }).agent, fields);
        }
        const steps = [{ path: ['Ada'], names: ['Cal', 'Dan'], executing: [true, false], parallel: true }];
        const [queue] = webEvents({ type: 'response', action: 'get_turn_status', ok: true, status: { queue_timeline: steps } });
        assert.deepEqual(queue.queue_timeline, steps);
        assert.ok(html.includes('window.__receiveFromBridge'));
        assert.ok(html.includes('id="mobile-ide"'));
        assert.ok(html.includes('desktop:show-terminal'));
        assert.ok(html.includes("['/limits']"));
        assert.ok(html.includes("ideRequest('ide_limits'"));
        for (const id of ['cfg-image-search-provider', 'cfg-interrupt-mode', 'steering-now']) {
            assert.ok(html.includes('id="' + id + '"'));
        }
        for (const tool of ['docx', 'pptx', 'xlsx', 'search_web_images']) {
            assert.ok(html.includes(uiText('mobile_lite_tool_label_' + tool)));
        }
        assert.ok(html.includes('send_steering_now'));
        assert.ok(html.includes('contractor-profile-actions'));
        assert.ok(html.includes(uiText('mobile_search_attempts_summary')));
        assert.ok(html.includes(uiText('mobile_search_successful')));
        assert.ok(html.includes('receiveToolPreview(msg)'));
        assert.ok(html.includes('id="voice-waterfall"'));
        assert.ok(html.includes('id="cfg-voice-waterfall-direction"'));
        for (const field of ['workers', 'evidence', 'length', 'attempts']) {
            assert.ok(html.includes('id="cfg-research-' + field + '"'));
            assert.ok(html.includes(uiText('mobile_research_' + field)));
        }
        assert.ok(html.includes('function renderResearchProgress('));
        assert.ok(html.includes('research-panel'));
        assert.ok(html.includes('perform_research'));
        assert.ok(html.includes('value="right-to-left"'));
        assert.ok(html.includes('value="left-to-right"'));
        assert.ok(html.includes('Meta+Enter Control+Enter'));
        assert.ok(html.includes('1.4.6'));
        const scripts = [...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/gi)];
        assert.ok(scripts.length >= 5);
        scripts.forEach((script, index) => new vm.Script(script[1], { filename: language + '-script-' + index + '.js' }));
    }
    const removal = { action: 'contractor_remove', name: 'codex', revision: 'latest', value: '34' };
    assert.deepEqual(requestForWebView(removal), removal);
    assert.deepEqual(webEvents({ type: 'response', action: 'ide_git', ok: false, detail: 'PRIVATE', code: 'ide_git_failed' })
        .map(event => event.detail), [undefined]);
});

test('Desktop measures mic audio during capture and drops the waterfall on release or device loss', async () => {
    let message;
    let ended;
    let stopped = 0;
    const intervals = new Set();
    const frames = [];
    const reports = [];
    const track = { addEventListener: (_, handler) => { ended = handler; }, stop: () => { stopped++; } };
    const stream = { getTracks: () => [track] };
    const context = vm.createContext({
        window: { desktopHost: {
            onMessage: handler => { message = handler; },
            dictationAudio: event => reports.push(event),
        } },
        navigator: { mediaDevices: { getUserMedia: async () => stream } },
        AudioContext: class {
            sampleRate = 48000;
            createMediaStreamSource() { return { connect() {} }; }
            createScriptProcessor() { return { connect() {} }; }
            createAnalyser() {
                return { frequencyBinCount: 1024, getByteFrequencyData: bins => { bins[43] = 221; } };
            }
            async resume() {}
            async close() {}
        },
        waterfallBandCount: 24,
        waterfallCapture: '',
        waterfallReducedMotion: { matches: false },
        receiveVoiceSpectrum: frame => frames.push(frame),
        setInterval: handler => { intervals.add(handler); return handler; },
        clearInterval: handler => intervals.delete(handler),
        setTimeout: () => 1,
        clearTimeout() {},
    });
    vm.runInContext(fs.readFileSync(path.join(__dirname, '../desktop-media.js'), 'utf8'), context);
    await message({ type: 'desktop:record', id: 'capture', phase: 'start' });
    assert.equal(reports.at(-1).started, true);
    const poll = [...intervals][0];
    poll();
    assert.equal(frames.length, 0);
    context.waterfallCapture = 'capture';
    poll();
    assert.equal(frames.at(-1).id, 'capture');
    assert.equal(frames.at(-1).bands.length, 24);
    assert.equal(Math.max(...frames.at(-1).bands), 221);
    await message({ type: 'desktop:record', id: 'capture', phase: 'release' });
    assert.equal(intervals.size, 0);
    assert.equal(stopped, 1);
    await message({ type: 'desktop:record', id: 'lost', phase: 'start' });
    ended();
    assert.equal(reports.at(-1).id, 'lost');
    assert.equal(reports.at(-1).error, true);
    assert.equal(intervals.size, 0);
    assert.equal(stopped, 2);
});

test('Desktop send shortcut uses the composer button and preserves plain Return and IME input', () => {
    let keydown;
    let sends = 0;
    let focused = false;
    let attached;
    const handlers = {};
    const dragStyles = new Set();
    const control = { setAttribute() {}, querySelector: () => ({}), addEventListener() {} };
    const controls = {
        'chat-input': { addEventListener: (_name, handler) => { keydown = handler; }, focus() { focused = true; } },
        'btn-send': { setAttribute() {}, click: () => { sends++; } },
        'input-capsule-dropzone': { classList: { add: name => dragStyles.add(name), remove: name => dragStyles.delete(name) } },
    };
    vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../desktop-controls.js'), 'utf8'), {
        desktopDisplayLabel: 'Display',
        handleSelectedFiles: files => { attached = files; },
        window: { desktopHost: { onMessage() {} }, addEventListener() {} },
        document: {
            getElementById: id => controls[id] || control,
            querySelector: () => null,
            addEventListener(type, handler) { handlers[type] = handler; },
        },
    });
    for (const [modifiers, handled] of [
        [{}, false], [{ ctrlKey: true }, true], [{ metaKey: true }, true],
        [{ metaKey: true, isComposing: true }, false], [{ ctrlKey: true, repeat: true }, true],
    ]) {
        let prevented = false;
        keydown({ key: 'Enter', ...modifiers, preventDefault() { prevented = true; }, stopImmediatePropagation() {} });
        assert.equal(prevented, handled);
    }
    assert.equal(sends, 2);
    const dataTransfer = { types: ['Files'], files: [{ name: 'notes.txt' }] };
    let prevented = 0;
    const drag = { dataTransfer, preventDefault() { prevented++; } };
    handlers.dragover(drag);
    assert.equal(dataTransfer.dropEffect, 'copy');
    assert.ok(dragStyles.has('drag-over'));
    handlers.drop(drag);
    assert.equal(prevented, 2);
    assert.equal(attached, dataTransfer.files);
    assert.equal(dragStyles.size, 0);
    assert.equal(focused, true);
    handlers.drop({ dataTransfer: { types: ['text/plain'], files: [] }, preventDefault: assert.fail });
});

test('the shared renderer follows Fedlite function key assignments and keeps dictation scoped', async () => {
    const { functionKeys } = await import('../desktop-ui/functionKeys.mjs');
    const calls = [];
    const handlers = {};
    const workspace = '/workspace';
    const ideRoot = { hidden: true };
    const ideRuns = { hidden: true };
    const control = { setAttribute() {}, querySelector: () => ({}), addEventListener() {}, focus() {} };
    let modal = false;
    const context = vm.createContext({
        chatInput: control,
        slashCommands: ['/team', '/load', '/settings', '/edit', '/agents', '/runsettings'].map(command => [[command], '', () => calls.push(command)]),
        closeMobileIDE: () => { if (!ideRoot.hidden) calls.push('chat'); ideRoot.hidden = true; },
        toggleDrawer() {},
        ideRoot, ideRuns, ideSuspended: false, ideWorkspace: workspace, ideDirectory: new Map(),
        ideFiles: new Map([['file', { kind: 'file', workspace }]]),
        ideExecutions: new Map([['run', { kind: 'run', workspace }]]),
        activateIDETab: tab => {
            calls.push(tab.kind);
            ideRoot.hidden = false;
            ideRuns.hidden = tab.kind !== 'run';
        },
        openIDENewEntry: kind => calls.push(kind),
        openWorkspaceDirectoryDialog: () => calls.push('workspace'),
        openIDERunSettings: (lang, focus) => calls.push(focus ? lang : 'run-settings'),
        voiceEnabled: true, dictationEnabled: true,
        voiceHold: (phase, owner) => { calls.push(owner + ':' + phase); return true; },
        window: {
            desktopHost: { onMessage() {} },
            ReactNativeWebView: { postMessage: raw => calls.push(JSON.parse(raw).type) },
            addEventListener: (type, handler) => { handlers[type] = handler; },
        },
        document: {
            getElementById: () => control,
            querySelector: selector => modal && selector.startsWith('.modal-overlay') ? {} : null,
            addEventListener: (type, handler, capture) => { handlers[type + (capture ? ':capture' : '')] = handler; },
        },
    });
    vm.runInContext(functionKeys(), context);
    const key = (type, key, options) => {
        let stopped = false;
        handlers[type + ':capture']({ key, preventDefault() {}, stopPropagation() { stopped = true; }, ...options });
        return stopped;
    };
    assert.equal(key('keydown', 'F1'), false);
    vm.runInContext(`receiveFunctionKeys({
        F1: '/team', F2: '/load', F3: '/settings', F4: '/edit', F5: '/agents', F6: 'cycle_view',
        F7: 'ide_create_folder', F8: 'ide_change_folder', F9: '/runsettings', F10: 'ide_venv_manager', F12: 'hold_mic',
    })`, context);
    for (const number of [1, 2, 3, 4, 5, 6, 6, 6, 7, 8, 9, 10]) key('keydown', 'F' + number);
    assert.equal(key('keydown', 'F11'), false);
    assert.equal(key('keydown', 'F6', { repeat: true }), true);
    modal = true;
    key('keydown', 'F1');
    key('keydown', 'F12');
    modal = false;
    key('keydown', 'F12');
    key('keydown', 'F12', { repeat: true });
    key('keyup', 'F12');
    key('keydown', 'F12');
    handlers.blur();
    key('keyup', 'F12');
    vm.runInContext("receiveFunctionKeys({ F1: 'ide_change_folder', F11: 'hold_mic' })", context);
    assert.equal(key('keydown', 'F12'), false);
    key('keydown', 'F1');
    key('keydown', 'F11');
    key('keyup', 'F11');
    assert.deepEqual(calls, [
        '/team', '/load', '/settings', '/edit', '/agents', 'file', 'run', 'chat', 'folder',
        'workspace', '/runsettings', 'python', 'keyboard:start', 'keyboard:release',
        'keyboard:start', 'keyboard:cancel', 'workspace', 'keyboard:start', 'keyboard:release',
    ]);
});

test('Desktop exports only its dedicated directory on every host', () => {
    const main = fs.readFileSync(path.join(__dirname, '../main.js'), 'utf8');
    assert.ok(main.includes("const LIMA_HOME = path.join(os.homedir(), '.f-lima-desk')"));
    assert.ok(main.includes("'mountpoint', '-q', '/mnt/fed_desk'"));
    assert.deepEqual(main.match(/type=bind,[^']+/g), [
        'type=bind,src=/mnt/fed_desk/workspaces,dst=/workspace',
        'type=bind,src=/mnt/fed_desk/data,dst=/home/federate/.federaide/core'
    ]);
    for (const host of ['mac', 'linux', 'win']) {
        const yaml = fs.readFileSync(path.join(__dirname, '../resources/lima/federaide-' + host + '.yaml'), 'utf8');
        assert.deepEqual(yaml.trim().split(/^mounts:\s*$/m).slice(1), [
            '\n  - location: "~/.fed_desk"\n    mountPoint: "/mnt/fed_desk"\n    writable: true'
        ]);
    }
});

test('Desktop storage ignores native teams and rejects redirected shares', t => {
    const main = fs.readFileSync(path.join(__dirname, '../main.js'), 'utf8');
    const source = main.slice(main.indexOf('function desktopDirectory('), main.indexOf('async function startSandbox'));
    const home = fs.realpathSync(fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'fed-storage-')));
    t.after(() => fs.rmSync(home, { recursive: true, force: true }));
    const native = path.join(home, '.federaide');
    fs.mkdirSync(path.join(native, 'fedlite'), { recursive: true });
    const api = vm.runInNewContext(source + '\n({desktopDirectory, workspaceOnHost})', {
        os: { homedir: () => home }, fs, path
    });
    const root = path.join(home, '.fed_desk');
    fs.symlinkSync(native, root, 'junction');
    assert.throws(() => api.desktopDirectory('data'));
    assert.deepEqual(fs.readdirSync(native), ['fedlite']);
    fs.unlinkSync(root);
    assert.equal(api.desktopDirectory('data'), path.join(root, 'data'));
    const ws = path.join(root, 'workspaces');
    assert.equal(api.workspaceOnHost(), ws);
    fs.mkdirSync(path.join(ws, 'team'));
    assert.equal(api.workspaceOnHost('/workspace/team'), path.join(ws, 'team'));
    fs.symlinkSync(native, path.join(ws, 'escape'), 'junction');
    assert.equal(api.workspaceOnHost('/workspace/escape'), ws);
    assert.equal(api.workspaceOnHost('/workspace/../../.federaide'), ws);
    fs.renameSync(ws, ws + '-old');
    fs.symlinkSync(native, ws, 'junction');
    assert.throws(() => api.workspaceOnHost('/workspace/fedlite'));
});

test('typing from chat moves focus to the composer without consuming the keystroke', () => {
    let keydown, focused, dialog = false;
    const composer = {
        addEventListener() {}, focus() { focused = true; }, getClientRects: () => [1],
    };
    const button = { setAttribute() {}, closest: selector => selector.includes('button') };
    const context = {
        desktopDisplayLabel: 'Display',
        ideRoot: { hidden: true }, terminalPanel: { hidden: true },
        heldDictationKey: '', modalOpen: () => false,
        window: { desktopHost: { onMessage() {} } },
        document: {
            getElementById: id => id === 'chat-input' ? composer : button,
            querySelector: () => null,
            querySelectorAll: () => [{ getClientRects: () => dialog ? [1] : [] }],
            addEventListener(type, handler) { if (type === 'keydown') keydown = handler; },
        },
    };
    vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../desktop-controls.js'), 'utf8'), context);
    function key(value, options = {}) {
        focused = false;
        keydown({ key: value, target: button, getModifierState: () => false, preventDefault: assert.fail, ...options });
        return focused;
    }
    for (const value of ['a', '/', '@', 'A', 'ক', 'Dead']) assert.ok(key(value));
    assert.ok(key('v', { metaKey: true }));
    for (const value of [' ', 'Tab', 'Enter', 'Escape', 'ArrowUp']) assert.ok(!key(value));
    for (const options of [{ ctrlKey: true }, { isComposing: true }, { defaultPrevented: true },
        { target: composer }, { target: { closest: () => true } }, { target: { isContentEditable: true } }]) {
        assert.ok(!key('a', options));
    }
    for (const view of [context.ideRoot, context.terminalPanel]) {
        view.hidden = false;
        assert.ok(!key('a'));
        view.hidden = true;
    }
    dialog = true;
    assert.ok(!key('a'));
    dialog = false;
    composer.getClientRects = () => [];
    assert.ok(!key('a'));
});

test('wide desktop docks by default and narrow windows keep the overlay drawer', () => {
    let resize, docked, overlay;
    const wide = { matches: true, addEventListener(_, fn) { resize = fn; } };
    const controls = {};
    const context = {
        desktopDisplayLabel: 'Display', toggleDrawer(open) { overlay = open; }, sendToBridge() {},
        window: { matchMedia: () => wide, desktopHost: { onMessage() {} } },
        document: {
            getElementById: id => controls[id] ??= { setAttribute() {}, addEventListener() {} },
            querySelector: () => null, addEventListener() {}, createElement: () => ({}),
            head: { appendChild() {} },
            documentElement: { classList: { toggle(_, value) { docked = value; } } },
        },
    };
    vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../desktop-controls.js'), 'utf8'), context);
    assert.ok(docked && !overlay);
    controls['btn-close-drawer'].onclick();
    assert.ok(!docked);
    controls['btn-open-drawer'].onclick();
    assert.ok(docked);
    wide.matches = false;
    resize();
    controls['btn-open-drawer'].onclick();
    assert.ok(overlay && !docked);
    wide.matches = true;
    resize();
    assert.ok(docked && !overlay);
});
