const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');

const [, , binary, release] = process.argv;
const result = spawnSync(binary, [], {
    input: JSON.stringify({ action: 'startup_status', id: 'smoke' }) + '\n',
    timeout: 15000,
    encoding: 'utf8',
});
assert.ifError(result.error);
assert.equal(result.status, 0, result.stderr);
const [ready, response] = result.stdout.trim().split('\n').map(line => JSON.parse(line));
assert.equal(ready.type, 'ready');
assert.equal(ready.protocol, 1);
assert.equal(ready.version, release);
assert.equal(response.id, 'smoke');
assert.equal(response.ok, true);
