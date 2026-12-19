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
        assert.ok(html.includes('window.desktopHost.onMessage'));
        assert.ok(html.includes('window.__receiveFromBridge'));
        assert.ok(html.includes('id="mobile-ide"'));
        assert.ok(html.includes('desktop:show-terminal'));
        assert.ok(html.includes('contractor-profile-actions'));
        assert.ok(html.includes(uiText('mobile_search_attempts_summary')));
        assert.ok(html.includes(uiText('mobile_search_successful')));
        assert.ok(html.includes('receiveToolPreview(msg)'));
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
        window: { desktopHost: { onMessage() {} } },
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
