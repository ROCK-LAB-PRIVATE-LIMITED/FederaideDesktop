export const voiceWaterfall = () => `
    const waterfall = document.getElementById('voice-waterfall');
    const waterfallRow = waterfall.parentElement;
    const waterfallContext = waterfall.getContext('2d');
    const waterfallReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const waterfallBandCount = 24;
    const waterfallRowHeight = 3;
    const waterfallColors = [
        [17, 29, 61], [44, 62, 142], [105, 77, 201],
        [64, 177, 236], [83, 240, 210], [248, 226, 173],
    ];
    let waterfallCapture = '';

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
        ctx.drawImage(waterfall, 0, 0, width, height - waterfallRowHeight,
            0, waterfallRowHeight, width, height - waterfallRowHeight);
        ctx.clearRect(0, 0, width, waterfallRowHeight);
        const bandWidth = width / waterfallBandCount;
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
            ctx.fillRect(index * bandWidth, 0, bandWidth - 1, waterfallRowHeight - 1);
        });
    }
`;
