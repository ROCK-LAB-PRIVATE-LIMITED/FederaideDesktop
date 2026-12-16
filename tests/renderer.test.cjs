const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');

test('the staged Mobile renderer compiles for Electron in all supported languages', async () => {
    const { createClientHTML } = await import('../desktop-ui/web.mjs');
    const { uiText, setUILanguage } = await import('../desktop-ui/uiText.mjs');
    const { webEvents } = await import('../desktop-ui/liteBridge.mjs');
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
        assert.ok(html.includes('Meta+Enter Control+Enter'));
        assert.ok(html.includes('1.4.6'));
        const scripts = [...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/gi)];
        assert.ok(scripts.length >= 5);
        scripts.forEach((script, index) => new vm.Script(script[1], { filename: language + '-script-' + index + '.js' }));
    }
    assert.deepEqual(webEvents({ type: 'response', action: 'ide_git', ok: false, detail: 'PRIVATE', code: 'ide_git_failed' })
        .map(event => event.detail), [undefined]);
});

test('Desktop send shortcut uses the composer button and preserves plain Return and IME input', () => {
    let keydown;
    let sends = 0;
    const control = { setAttribute() {}, querySelector: () => ({}), addEventListener() {} };
    const controls = {
        'chat-input': { addEventListener: (_name, handler) => { keydown = handler; } },
        'btn-send': { setAttribute() {}, click: () => { sends++; } },
        'chat-container': { style: {} },
        'input-dock': { style: {} },
    };
    const marginRows = [];
    const preferences = new Map([['federaide-desktop-side-margin-input-dock', '13']]);
    vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../desktop-controls.js'), 'utf8'), {
        desktopDisplayLabel: 'Display',
        window: { desktopHost: { onMessage() {} } },
        localStorage: { getItem: key => preferences.get(key) ?? null, setItem: (key, value) => preferences.set(key, value) },
        document: {
            documentElement: { lang: 'en' },
            getElementById: id => controls[id] || control,
            querySelector: selector => selector === '[data-appearance-panel="fonts"]' ? { appendChild: row => marginRows.push(row) } : null,
            createElement: () => ({ append(...children) { this.children = children; }, addEventListener(name, handler) { this[name] = handler; } }),
            body: { insertAdjacentHTML() {} },
            addEventListener() {},
        },
    });
    assert.equal(controls['chat-container'].style.paddingInline, '6%');
    assert.equal(controls['input-dock'].style.paddingInline, '13%');
    const chatMargin = marginRows[0].children[1];
    chatMargin.value = '11';
    chatMargin.input();
    assert.equal(controls['chat-container'].style.paddingInline, '11%');
    assert.equal(preferences.get('federaide-desktop-side-margin-chat-container'), '11');
    assert.equal(controls['input-dock'].style.paddingInline, '13%');
    for (const [modifiers, handled] of [
        [{}, false], [{ ctrlKey: true }, true], [{ metaKey: true }, true],
        [{ metaKey: true, isComposing: true }, false], [{ ctrlKey: true, repeat: true }, true],
    ]) {
        let prevented = false;
        keydown({ key: 'Enter', ...modifiers, preventDefault() { prevented = true; }, stopImmediatePropagation() {} });
        assert.equal(prevented, handled);
    }
    assert.equal(sends, 2);
});
