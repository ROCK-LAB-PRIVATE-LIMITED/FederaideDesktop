const assert = require('node:assert/strict');
const { EventEmitter } = require('node:events');
const Module = require('node:module');
const { test } = require('node:test');

test('the isolated Voice panel designs, replays, accepts, and saves using private Fedlite actions', async () => {
    const ipcMain = new EventEmitter();
    let modal;
    const views = [];
    class BrowserWindow extends EventEmitter {
        constructor() {
            super();
            modal = this;
            this.webContents = { send: (channel, data) => views.push([channel, data]) };
        }
        async loadURL(url) { this.url = url; }
        isDestroyed() { return false; }
    }
    const previous = Module._load;
    let createVoicePanel;
    try {
        Module._load = function(id, ...args) {
            return id === 'electron' ? { BrowserWindow, ipcMain } : previous.call(this, id, ...args);
        };
        ({ createVoicePanel } = require('../desktop-voice'));
    } finally { Module._load = previous; }
    const { uiText } = await import('../desktop-ui/uiText.mjs');
    const requests = [];
    let finishDraft;
    let holdDraft = false;
    const config = { ok: true, team: 'alpha', voice_scope:'original-folder', agents: ['Rita'], active_agent: 'Rita',
        voxfederaide_connection: { endpoint: 'https://voxfederaide.invalid', has_key: true } };
    const voice = createVoicePanel({
        window: { isDestroyed: () => false }, t: uiText, escape: String,
        formField: field => '[' + field.label + ']', blockNavigation() {}, isSameFrame: event => event.trusted,
        preferences: { forAgent: async scope => { assert.equal(scope, 'original-folder'); return null; } }, context: () => ({ team: 'alpha', session_id: 'chat' }),
        call: async (request, options) => {
            requests.push(request);
            if (request.action === 'voice_draft') {
                options.onPending({ draft_id: 'draft' });
                if (holdDraft) return new Promise(resolve => { finishDraft = resolve; });
                return { ok: true, draft_id: 'draft', audio_path: '/audio.wav' };
            }
            if (request.action === 'voice_draft_replay') return { ok: true, audio_path: '/audio.wav' };
            if (request.action === 'voice_draft_accept') return { ok: true, voice: 'rita' };
            return { ok: true };
        },
        changed: async () => config, write: request => requests.push(request),
        audio: async () => 'data:audio/wav;base64,example', stopAudio() {},
    });
    const act = async (operation, values, trusted = true) => {
        ipcMain.emit('desktop:voice-action', { trusted }, { operation, values });
        await new Promise(resolve => setImmediate(resolve));
    };
    await voice.open(config, {});
    assert.equal(modal.url, 'federaide://secure/voice');
    await act('ready');
    assert.doesNotMatch(views[0][1].fields, /reference|choose_wav/);
    await act('reference', {});
    await act('elevenlabs-reference', {});
    assert.equal(requests.length, 0);
    const inputs = { endpoint: 'https://voxfederaide.invalid', api_key: 'private-key', sample: 'Hello', instructions: 'Warm and measured' };
    await act('generate', inputs, false);
    assert.equal(requests.length, 0);
    await act('generate', inputs);
    assert.equal(requests[0].config, 'Warm and measured');
    assert.equal(requests[0].settings.api_key, 'private-key');
    assert.equal(requests[0].session_id, 'chat');
    await act('replay', inputs);
    await act('accept', inputs);
    assert.equal(requests[1].call_id, 'draft');
    assert.equal(requests[2].call_id, 'draft');
    await act('save', { ...inputs, voice: 'rita', speech_enabled: '1', affect: '1', sentences: '1' });
    assert.equal(requests[3].settings.voice, 'rita');
    assert.equal(requests[3].settings.affect, true);
    assert.equal(requests[3].settings.sentences, true);
    assert.ok(!JSON.stringify(views).includes('private-key'));
    holdDraft = true;
    await act('generate', inputs);
    await act('cancel', {});
    assert.equal(requests.at(-1).action, 'voice_draft_discard');
    assert.equal(requests.at(-1).call_id, 'draft');
    const viewCount = views.length;
    finishDraft({ ok: true, draft_id: 'draft', audio_path: '/audio.wav' });
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(views.length, viewCount, 'the cancelled preview must not play or offer Accept');
});

test('the renderer strings referenced by Desktop Voice exist in the shared catalog', async () => {
    const { readFile } = require('node:fs/promises');
    const { uiText } = await import('../desktop-ui/uiText.mjs');
    const source = await readFile(require.resolve('../desktop-voice'), 'utf8');
    for (const [literal] of source.matchAll(/mobile_voice_[a-z_]+/g)) {
        if (literal !== 'mobile_voice_whisper_') assert.ok(uiText(literal), literal);
    }
});
