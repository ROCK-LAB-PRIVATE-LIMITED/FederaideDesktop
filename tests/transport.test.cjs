const assert = require('node:assert/strict');
const { EventEmitter, once } = require('node:events');
const { PassThrough } = require('node:stream');
const { test } = require('node:test');
const { connectBridge } = require('../desktop-transport');

test('secret responses stay private and asynchronous responses resolve only when complete', async () => {
    const seen = [];
    let stopped = 0;
    const child = Object.assign(new EventEmitter(), {
        stdin: new PassThrough(), stdout: new PassThrough(), stderr: new PassThrough(),
    });
    const bridge = connectBridge(child, event => seen.push(event), () => stopped++);
    const nextLine = once(child.stdin, 'data');
    const request = bridge.request({ action: 'voice_speak' }, 'password', { waitForCompletion: true });
    const [line] = await nextLine;
    const { id, password } = JSON.parse(line);
    assert.equal(password, 'password');

    child.stdout.write('non-protocol diagnostic\n');
    child.stdout.write(JSON.stringify({ id, type: 'response', ok: true, pending: true }) + '\n');
    child.stdout.write(JSON.stringify({ type: 'ai_start', agent: 'Rita' }) + '\n');
    const result = { id, type: 'response', ok: true, audio_paths: ['private'] };
    child.stdout.write(JSON.stringify(result) + '\n');
    assert.deepEqual(await request, result);
    assert.deepEqual(seen, [{ type: 'ai_start', agent: 'Rita' }]);
    const pending = bridge.request({ action: 'get_status' }, 'password');
    child.emit('close');
    assert.equal(await pending, null);
    assert.equal(stopped, 1);
    child.stdout.end();
});
