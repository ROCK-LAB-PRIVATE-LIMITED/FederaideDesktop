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
        assert.ok(html.includes('1.4.6'));
        const scripts = [...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/gi)];
        assert.ok(scripts.length >= 5);
        scripts.forEach((script, index) => new vm.Script(script[1], { filename: language + '-script-' + index + '.js' }));
    }
    assert.deepEqual(webEvents({ type: 'response', action: 'ide_git', ok: false, detail: 'PRIVATE', code: 'ide_git_failed' })
        .map(event => event.detail), [undefined]);
});
