const { createHash, randomUUID } = require('node:crypto');
const { once } = require('node:events');
const { Readable } = require('node:stream');
const { pipeline } = require('node:stream/promises');

const directory = '/home/federate/.cache/federaide-desktop/whisper';
const executable = '/usr/local/bin/federaide-whisper';
const modelSource = 'https://huggingface.co/ggerganov/whisper.cpp/resolve/main/';
const large = ['large-v3-turbo-q5_0', '394221709cd5ad1f40c46e6031ca61bce88931e6e088c188294c6d5a55ffa7e2', 547];
const models = {
    small: {
        en: ['small.en', 'c6138d6d58ecc8322097e0f987c32f1be8bb0a18532a3f88f734d1bbf9c41e5d', 466],
        auto: ['small', '1be3a9b2063867b937e64e2ec7483364a79917e157fa98c5d94b5c1fffea987b', 466],
    },
    medium: {
        en: ['medium.en-q5_0', '76733e26ad8fe1c7a5bf7531a9d41917b2adc0f20f2e4f5531688a8c6cd88eb0', 514],
        auto: ['medium-q5_0', '19fea4b380c3a618ec4723c3eef2eb785ffba0d0538cf43f8f235e7b3b34220f', 514],
    },
    large: { en: large, auto: large },
};

function modelFor(size, language) {
    const variants = Object.hasOwn(models, size) && models[size];
    const entry = variants && Object.hasOwn(variants, language) && variants[language];
    if (!entry) return null;
    const [id, hash, mib] = entry;
    const file = 'ggml-' + id + '.bin';
    return { path: directory + '/' + file, url: modelSource + file, hash, mib, language };
}

async function guestOutput(sandbox, args, { input, signal, limit = 64 * 1024 } = {}) {
    const child = sandbox.guest([...(input ? ['-i'] : []), sandbox.container, ...args],
        [input ? 'pipe' : 'ignore', 'pipe', 'ignore']);
    const closed = once(child, 'close');
    // Abort the input stream when the pipe closes to avoid waiting on a
    // stalled download after the guest has rejected the write.
    const controller = new AbortController();
    const active = signal ? AbortSignal.any([signal, controller.signal]) : controller.signal;
    child.once('exit', code => { if (code !== 0) controller.abort(); });
    const abort = () => child.kill();
    active.addEventListener('abort', abort, { once: true });
    if (active.aborted) abort();
    try {
        const read = (async () => {
            const chunks = [];
            let total = 0;
            for await (const chunk of child.stdout) {
                total += chunk.length;
                if (total > limit) throw new Error('Guest output too large');
                chunks.push(chunk);
            }
            return Buffer.concat(chunks);
        })();
        const [, output, [code]] = await Promise.all([input && pipeline(input, child.stdin, { signal: active }), read, closed]);
        if (code !== 0 || active.aborted) throw new Error('Guest command failed');
        return output;
    } finally {
        active.removeEventListener('abort', abort);
        if (child.exitCode === null) child.kill();
    }
}

function createWhisper(sandbox) {
    const run = (args, options) => guestOutput(sandbox, args, options);
    const inProgress = new Map();
    return {
        ready: async model => !!model && run(['test', '-s', model.path]).then(() => true, () => false),
        available: () => run(['test', '-x', executable]).then(() => true, () => false),
        async download(model, signal, progress) {
            if (inProgress.has(model.path)) return inProgress.get(model.path);
            const job = (async () => {
                if (await this.ready(model)) return;
                const timeout = AbortSignal.any([signal, AbortSignal.timeout(60 * 60 * 1000)]);
                const response = await fetch(model.url, { signal: timeout });
                if (!response.ok || !response.body) throw new Error('Model download failed');
                const length = Number(response.headers.get('content-length')) || model.mib * 1024 * 1024;
                const hash = createHash('sha256');
                const temp = model.path + '.download-' + randomUUID();
                let downloaded = 0, lastUpdate = 0;
                try {
                    const body = Readable.from((async function* () {
                        for await (const bytes of response.body) {
                            downloaded += bytes.length;
                            if (downloaded > (model.mib + 8) * 1024 * 1024) throw new Error('Model exceeds its expected size');
                            hash.update(bytes);
                            if (Date.now() - lastUpdate >= 125) {
                                progress(downloaded, Math.max(length, downloaded));
                                lastUpdate = Date.now();
                            }
                            yield bytes;
                        }
                    })());
                    await run(['sh', '-ec', 'umask 077; mkdir -p "$1"; set -C; cat > "$2"', 'whisper', directory, temp],
                        { input: body, signal: timeout });
                    if (hash.digest('hex') !== model.hash) throw new Error('Model checksum mismatch');
                    await run(['mv', '-f', '--', temp, model.path], { signal: timeout });
                    progress(downloaded, downloaded);
                } finally {
                    // A cancelled network request or failed checksum leaves
                    // the previous verified model intact.
                    await response.body.cancel().catch(() => {});
                    await run(['rm', '-f', '--', temp]).catch(() => {});
                }
            })();
            inProgress.set(model.path, job);
            try { await job; } finally { inProgress.delete(model.path); }
        },
        async transcribe(model, input, signal) {
            if (!await this.ready(model)) throw Object.assign(new Error('Whisper model missing'), { voiceCode: 'whisper_missing' });
            const transcript = await run(['timeout', '-k', '5', '300', executable, '-m', model.path,
                '-l', model.language, '-ng', '-otxt', '-of', '-', '-sns', '-f', input], { signal });
            return transcript.toString('utf8').trim().split(/\r?\n/).map(line => line.trim()).filter(Boolean).join(' ');
        },
    };
}

module.exports = { modelFor, createWhisper, guestOutput };
