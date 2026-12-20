// Evaluated inline in the same isolated web renderer as Mobile's chat.
(() => {
    let recording;
    let playing;
    let generation = 0;
    let playQueue = Promise.resolve();

    function wav(chunks, sampleRate) {
        const length = chunks.reduce((total, item) => total + item.length, 0);
        const rate = 16000;
        const count = Math.floor(length * rate / sampleRate);
        const input = new Float32Array(length);
        let offset = 0;
        for (const chunk of chunks) {
            input.set(chunk, offset);
            offset += chunk.length;
        }
        const result = new ArrayBuffer(44 + count * 2);
        const view = new DataView(result);
        const put = (offset, text) => [...text].forEach((letter, index) => view.setUint8(offset + index, letter.charCodeAt(0)));
        put(0, 'RIFF');
        view.setUint32(4, 36 + count * 2, true);
        put(8, 'WAVEfmt ');
        view.setUint32(16, 16, true);
        view.setUint16(20, 1, true);
        view.setUint16(22, 1, true);
        view.setUint32(24, rate, true);
        view.setUint32(28, rate * 2, true);
        view.setUint16(32, 2, true);
        view.setUint16(34, 16, true);
        put(36, 'data');
        view.setUint32(40, count * 2, true);
        for (let i = 0; i < count; i++) {
            const source = i * sampleRate / rate;
            const index = Math.floor(source);
            const sample = input[index] + ((input[index + 1] || 0) - input[index]) * (source - index);
            view.setInt16(44 + i * 2, Math.max(-1, Math.min(1, sample)) * 32767, true);
        }
        return result;
    }

    function stop(capture) {
        clearInterval(capture.spectrumTimer);
        capture.stream?.getTracks().forEach(track => track.stop());
        capture.context?.close().catch(() => {});
        if (capture.timer) clearTimeout(capture.timer);
    }

    function watchRecordingSpectrum(capture, analyser) {
        const bins = new Uint8Array(analyser.frequencyBinCount);
        const binScale = analyser.fftSize / capture.context.sampleRate;
        const edges = Array.from({ length: waterfallBandCount + 1 }, (_, band) =>
            Math.min(bins.length, Math.max(1, Math.round(125 * 2 ** (band / 4) * binScale))));
        capture.spectrumTimer = setInterval(() => {
            if (waterfallCapture !== capture.id || waterfallReducedMotion.matches) return;
            analyser.getByteFrequencyData(bins);
            const bands = edges.slice(0, -1).map((first, band) => {
                let peak = 0;
                const last = Math.min(bins.length, Math.max(first + 1, edges[band + 1]));
                for (let bin = first; bin < last; bin++) peak = Math.max(peak, bins[bin]);
                return peak;
            });
            receiveVoiceSpectrum({ id: capture.id, bands });
        }, 50);
    }

    async function record(id, phase) {
        if (phase !== 'start') {
            if (recording?.id !== id) return;
            const capture = recording;
            recording = undefined;
            stop(capture);
            if (phase === 'release') {
                if (capture.context && capture.chunks.length) {
                    window.desktopHost.dictationAudio({ id, audio: wav(capture.chunks, capture.context.sampleRate) });
                } else {
                    window.desktopHost.dictationAudio({ id, error: true });
                }
            }
            return;
        }
        const capture = { id, chunks: [] };
        recording = capture;
        const failed = () => {
            if (recording !== capture) return;
            recording = undefined;
            stop(capture);
            window.desktopHost.dictationAudio({ id, error: true });
        };
        try {
            capture.stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            if (recording !== capture) { stop(capture); return; }
            capture.stream.getTracks().forEach(track => track.addEventListener('ended', failed));
            const context = capture.context = new AudioContext();
            const source = context.createMediaStreamSource(capture.stream);
            const analyser = context.createAnalyser();
            analyser.fftSize = 2048;
            analyser.minDecibels = -72;
            analyser.maxDecibels = -20;
            analyser.smoothingTimeConstant = 0.35;
            const processor = context.createScriptProcessor(4096, 1, 1);
            processor.onaudioprocess = event => capture.chunks.push(event.inputBuffer.getChannelData(0).slice());
            source.connect(processor);
            source.connect(analyser);
            processor.connect(context.destination);
            await context.resume();
            if (recording !== capture) { stop(capture); return; }
            capture.timer = setTimeout(failed, 120000);
            window.desktopHost.dictationAudio({ id, started: true });
            watchRecordingSpectrum(capture, analyser);
        } catch (_) {
            failed();
        }
    }

    window.desktopHost.onMessage(async event => {
        if (event.type === 'desktop:record') await record(event.id, event.phase);
        if (event.type === 'desktop:stop-audio' || (event.type === 'desktop:play-audio' && !event.append)) {
            generation++;
            playQueue = Promise.resolve();
            if (playing) {
                playing.pause();
                playing.dispatchEvent(new Event('ended'));
                playing = undefined;
            }
        }
        if (event.type !== 'desktop:play-audio') return;
        const id = generation;
        playQueue = playQueue.then(async () => {
            for (const clip of event.clips || []) {
                if (generation !== id) break;
                const audio = playing = new Audio(clip);
                const ended = new Promise(resolve => {
                    audio.addEventListener('ended', resolve, { once: true });
                    audio.addEventListener('error', resolve, { once: true });
                });
                try { await audio.play(); await ended; } catch (_) { break; }
                finally { if (playing === audio) playing = undefined; }
            }
        });
    });
})();
