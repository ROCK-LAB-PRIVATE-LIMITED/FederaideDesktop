const assert = require('node:assert/strict');
const { mkdtemp, rm } = require('node:fs/promises');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const { createHash } = require('node:crypto');
const { EventEmitter } = require('node:events');
const { PassThrough } = require('node:stream');
const { test } = require('node:test');
const { createWhisper, modelFor } = require('../desktop-whisper');

function sandboxFixture() {
    const files = new Map();
    const commands = [];
    return {
        files, commands, container: 'sandbox',
        guest(args) {
            commands.push(args);
            const child = Object.assign(new EventEmitter(), {
                stdout: new PassThrough(), stdin: new PassThrough(), exitCode: null,
                kill() { return false; },
            });
            const finish = (code, output = '') => {
                child.exitCode = code;
                child.stdout.end(output);
                child.emit('close', code);
            };
            const command = args.includes('-i') ? args[2] : args[1];
            if (command === 'sh') {
                const chunks = [];
                child.stdin.on('data', chunk => chunks.push(chunk));
                child.stdin.on('end', () => {
                    files.set(args.at(-1), Buffer.concat(chunks));
                    finish(0);
                });
            } else {
                queueMicrotask(() => {
                    if (command === 'test') finish(files.has(args.at(-1)) ? 0 : 1);
                    if (command === 'mv') {
                        files.set(args.at(-1), files.get(args.at(-2)));
                        files.delete(args.at(-2));
                        finish(0);
                    }
                    if (command === 'rm') { files.delete(args.at(-1)); finish(0); }
                    if (command === 'timeout') finish(0, ' First sentence. \n Also this.');
                });
            }
            return child;
        },
    };
}

test('Whisper variants use the expected language and reject unsupported values', () => {
    assert.match(modelFor('small', 'en').path, /small\.en/);
    assert.doesNotMatch(modelFor('small', 'auto').path, /\.en/);
    assert.equal(modelFor('large', 'en').path, modelFor('large', 'auto').path);
    assert.equal(modelFor('large', 'auto').language, 'auto');
    assert.equal(modelFor('__proto__', 'en'), null);
    assert.equal(modelFor('small', '../somewhere'), null);
});

test('model data is verified before publication and reused for offline transcription', async t => {
    const sandbox = sandboxFixture();
    const whisper = createWhisper(sandbox);
    const bytes = Buffer.from('fixture model bytes');
    const model = { ...modelFor('medium', 'auto'), hash: createHash('sha256').update(bytes).digest('hex') };
    const request = t.mock.method(globalThis, 'fetch', async () => new Response(bytes));
    const controller = new AbortController();
    const progress = [];
    await assert.rejects(whisper.download({ ...model, hash: 'wrong' }, controller.signal, () => {}), /checksum/);
    assert.equal(sandbox.files.size, 0);
    await whisper.download(model, controller.signal, (done, total) => progress.push([done, total]));
    assert.deepEqual(sandbox.files.get(model.path), bytes);
    assert.deepEqual(progress.at(-1), [bytes.length, bytes.length]);
    assert.equal(await whisper.transcribe(model, '/private/audio.wav'), 'First sentence. Also this.');
    const command = sandbox.commands.at(-1);
    assert.ok(command.includes('-otxt'));
    assert.ok(command.includes('auto'));
    await whisper.download(model, controller.signal, () => {});
    assert.equal(request.mock.callCount(), 2);
});

test('local preferences survive restart and are scoped to team and agent', async t => {
    const Module = require('node:module');
    const previous = Module._load;
    let voicePreferences;
    try {
        Module._load = function(id, ...args) {
            return id === 'electron' ? {} : previous.call(this, id, ...args);
        };
        ({ voicePreferences } = require('../desktop-voice'));
    } finally { Module._load = previous; }
    const directory = await mkdtemp(join(tmpdir(), 'desktop-voice-test-'));
    t.after(() => rm(directory, { recursive: true, force: true }));
    const store = voicePreferences(directory);
    await Promise.all([
        store.save('/teams/a', 'Rita', { size: 'small', language: 'en' }),
        store.save('/teams/b', 'Rita', { size: 'medium', language: 'auto' }),
    ]);
    const opened = voicePreferences(directory);
    assert.deepEqual(await opened.forAgent('/teams/a', 'Rita'), { size: 'small', language: 'en' });
    assert.deepEqual(await opened.forAgent('/teams/b', 'Rita'), { size: 'medium', language: 'auto' });
    assert.equal(await opened.forAgent('/teams/a', 'Danny'), null);
    await opened.save('/teams/a', 'Rita', null);
    assert.equal(await opened.forAgent('/teams/a', 'Rita'), null);
});
