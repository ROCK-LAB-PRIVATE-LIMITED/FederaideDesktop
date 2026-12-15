const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const { test } = require('node:test');
const packageEngine = require('../scripts/package-engine.cjs');

const engineFiles = [
    'fedlite-linux-amd64',
    'fedlite-linux-arm64',
    'whisper-linux-amd64',
    'whisper-linux-arm64',
    'LICENSE-whisper.cpp',
];

async function fixture(t, electronPlatformName) {
    const projectDir = await fs.mkdtemp(path.join(os.tmpdir(), 'federaide-package-test-'));
    t.after(() => fs.rm(projectDir, { recursive: true, force: true }));
    const appOutDir = path.join(projectDir, 'out');
    const engine = path.join(projectDir, 'resources', 'engine');
    await fs.mkdir(engine, { recursive: true });
    return { appOutDir, engine, electronPlatformName, packager: { projectDir, appInfo: { productFilename: 'FEDERaiDE' } } };
}

test('packaging places Fedlite and Whisper in the resources directory opened at runtime', async t => {
    for (const platform of ['darwin', 'linux', 'win32']) {
        const context = await fixture(t, platform);
        for (const file of engineFiles) await fs.writeFile(path.join(context.engine, file), file);
        await packageEngine(context);
        const resources = platform === 'darwin'
            ? path.join(context.appOutDir, 'FEDERaiDE.app', 'Contents', 'Resources')
            : path.join(context.appOutDir, 'resources');
        for (const file of engineFiles) {
            const installed = path.join(resources, 'engine', file);
            assert.equal(await fs.readFile(installed, 'utf8'), file);
            if (process.platform !== 'win32' && platform !== 'win32' && file !== 'LICENSE-whisper.cpp') {
                assert.equal((await fs.stat(installed)).mode & 0o111, 0o111);
            }
        }
    }
});

test('packaging fails before producing an app when the arm64 bridge is absent or empty', async t => {
    const context = await fixture(t, 'darwin');
    for (const file of engineFiles.filter(file => file !== 'fedlite-linux-arm64')) {
        await fs.writeFile(path.join(context.engine, file), file);
    }
    await assert.rejects(packageEngine(context), /missing or empty:.*fedlite-linux-arm64/);
    await fs.writeFile(path.join(context.engine, 'fedlite-linux-arm64'), '');
    await assert.rejects(packageEngine(context), /missing or empty:.*fedlite-linux-arm64/);
    await assert.rejects(fs.stat(context.appOutDir), { code: 'ENOENT' });
});

test('packaging reads engine files staged outside the project directory', async t => {
    const context = await fixture(t, 'linux');
    const artifactDir = await fs.mkdtemp(path.join(os.tmpdir(), 'federaide-engine-artifact-'));
    t.after(() => fs.rm(artifactDir, { recursive: true, force: true }));
    for (const file of engineFiles) await fs.writeFile(path.join(artifactDir, file), file);

    const previous = process.env.FEDERAIDE_ENGINE_DIR;
    process.env.FEDERAIDE_ENGINE_DIR = artifactDir;
    try {
        await packageEngine(context);
    } finally {
        if (previous === undefined) delete process.env.FEDERAIDE_ENGINE_DIR;
        else process.env.FEDERAIDE_ENGINE_DIR = previous;
    }
    for (const file of engineFiles) {
        const installed = path.join(context.appOutDir, 'resources', 'engine', file);
        assert.equal(await fs.readFile(installed, 'utf8'), file);
    }
});
