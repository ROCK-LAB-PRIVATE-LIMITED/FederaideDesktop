const fs = require('node:fs/promises');
const path = require('node:path');

const executables = [
    'fedlite-linux-amd64',
    'fedlite-linux-arm64',
    'whisper-linux-amd64',
    'whisper-linux-arm64',
];
const engineFiles = [...executables, 'LICENSE-whisper.cpp'];

async function verifyEngineFiles(source) {
    for (const name of engineFiles) {
        const file = await fs.stat(path.join(source, name)).catch(error => {
            if (error.code !== 'ENOENT') throw error;
        });
        if (!file?.isFile() || file.size === 0) {
            throw new Error(`Desktop engine artifact is missing or empty: ${path.join(source, name)}`);
        }
    }
}

module.exports = async function packageEngine({ appOutDir, electronPlatformName, packager }) {
    const source = process.env.FEDERAIDE_ENGINE_DIR || path.join(packager.projectDir, 'resources', 'engine');
    await verifyEngineFiles(source);

    const resources = electronPlatformName === 'darwin'
        ? path.join(appOutDir, `${packager.appInfo.productFilename}.app`, 'Contents', 'Resources')
        : path.join(appOutDir, 'resources');
    const engine = path.join(resources, 'engine');
    await fs.mkdir(engine, { recursive: true });
    for (const name of engineFiles) {
        await fs.copyFile(path.join(source, name), path.join(engine, name));
    }
    if (electronPlatformName !== 'win32') {
        for (const name of executables) {
            await fs.chmod(path.join(engine, name), 0o755);
        }
    }
};

if (require.main === module) {
    const source = process.argv[2] || process.env.FEDERAIDE_ENGINE_DIR || path.join('resources', 'engine');
    verifyEngineFiles(source).catch(error => {
        console.error(error.message);
        process.exitCode = 1;
    });
}
