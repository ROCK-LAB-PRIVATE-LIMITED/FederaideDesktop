export const voiceWaterfall = () => `
    const waterfall = document.getElementById('voice-waterfall');
    const waterfallRow = waterfall.parentElement;
    const waterfallContext = waterfall.getContext('2d');
    const waterfallReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const waterfallBandCount = 24;
    const waterfallColumnWidth = 3;
    const waterfallPreference = 'federaide-voice-waterfall-direction';
    const waterfallColors = [
        [17, 29, 61], [44, 62, 142], [105, 77, 201],
        [64, 177, 236], [83, 240, 210], [248, 226, 173],
    ];
    let waterfallCapture = '';
    let voiceWaterfallDirection = 'right-to-left';
    try {
        if (localStorage.getItem(waterfallPreference) === 'left-to-right') voiceWaterfallDirection = 'left-to-right';
    } catch (_) {}
    waterfall.dataset.direction = voiceWaterfallDirection;

    function setVoiceWaterfallDirection(value) {
        const direction = value === 'left-to-right' ? value : 'right-to-left';
        if (direction !== voiceWaterfallDirection) {
            voiceWaterfallDirection = direction;
            waterfall.dataset.direction = direction;
            waterfallContext?.clearRect(0, 0, waterfall.width, waterfall.height);
        }
        try { localStorage.setItem(waterfallPreference, direction); } catch (_) {}
    }

    function setVoiceWaterfallCapture(id) {
        if (id === waterfallCapture) return;
        waterfallCapture = id;
        waterfall.hidden = !id;
        waterfallRow.toggleAttribute('data-recording', !!id);
        waterfallContext?.clearRect(0, 0, waterfall.width, waterfall.height);
    }

    function receiveVoiceSpectrum({ id, bands }) {
        if (!waterfallCapture || id !== waterfallCapture || waterfallReducedMotion.matches ||
            !waterfallContext || !Array.isArray(bands) || bands.length !== waterfallBandCount) return;
        const ctx = waterfallContext;
        const { width, height } = waterfall;
        const leftToRight = voiceWaterfallDirection === 'left-to-right';
        const column = leftToRight ? 0 : width - waterfallColumnWidth;
        const span = width - waterfallColumnWidth;
        ctx.globalCompositeOperation = 'copy';
        ctx.drawImage(waterfall, leftToRight ? 0 : waterfallColumnWidth, 0, span, height,
            leftToRight ? waterfallColumnWidth : 0, 0, span, height);
        ctx.globalCompositeOperation = 'source-over';
        ctx.clearRect(column, 0, waterfallColumnWidth, height);
        const bandHeight = height / waterfallBandCount;
        const lastColor = waterfallColors.length - 1;
        bands.forEach((band, index) => {
            if (!Number.isFinite(band) || band <= 0) return;
            const energy = Math.min(1, band / 255);
            const color = energy * lastColor;
            const lower = Math.min(lastColor - 1, Math.floor(color));
            const fraction = color - lower;
            const rgb = waterfallColors[lower].map((channel, i) =>
                Math.round(channel + (waterfallColors[lower + 1][i] - channel) * fraction));
            ctx.fillStyle = 'rgb(' + rgb.join(',') + ')';
            ctx.fillRect(column, height - (index + 1) * bandHeight, waterfallColumnWidth - 1, bandHeight - 1);
        });
    }
`;
