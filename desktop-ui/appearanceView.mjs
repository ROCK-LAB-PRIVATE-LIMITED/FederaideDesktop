import fedliteThemes from './bridge/theme-palettes.json.mjs';
import { htmlText, scriptTextMap } from './uiText.mjs';

const [ , surface, card, , border, fg, muted, , , primary, , , error, , , , onPrimary] = fedliteThemes.palettes['tokyo-night'];
export const defaultNativeColors = { surface, card, border, fg, muted, primary, onPrimary, error };

const appearanceNumbers = {
    radius: { label: 'mobile_appearance_radius', min: 0, max: 40, step: 1, default: 6, storage: 'federaide-corner-radius' },
    feather: { label: 'mobile_appearance_feather', min: 0, max: 64, step: 1, default: 28, storage: 'federaide-panel-feather' },
    feather_base: { label: 'mobile_appearance_feather_base', min: 1.1, max: 100, step: .1, default: 10 },
    feather_top: { label: 'mobile_appearance_feather_top', min: -512, max: 96, step: 1, default: 0 },
    feather_bottom: { label: 'mobile_appearance_feather_bottom', min: -512, max: 96, step: 1, default: 0 },
};
const appearanceSideMargins = [
    { key: 'chat', panel: 'chat-container', initial: 6 },
    { key: 'composer', panel: 'input-dock', initial: 8 },
];

export const appearanceMarkup = () => `
    <div id="appearance-modal" class="modal-overlay">
        <div class="modal-dialog" role="dialog" aria-modal="true" aria-labelledby="appearance-title">
            <h2 id="appearance-title">${htmlText('mobile_appearance_title')}</h2>
            <div class="appearance-tabs">
                <button type="button" data-appearance-tab="themes" aria-pressed="true">${htmlText('mobile_appearance_themes')}</button>
                <button type="button" data-appearance-tab="fonts" aria-pressed="false">${htmlText('mobile_appearance_fonts')}</button>
                <button type="button" data-appearance-tab="custom" aria-pressed="false">${htmlText('mobile_appearance_custom')}</button>
            </div>
            <div class="modal-body">
                <div data-appearance-panel="themes">
                    <input id="appearance-filter" type="search" class="form-control" aria-label="${htmlText('mobile_appearance_search')}" placeholder="${htmlText('mobile_appearance_search')}">
                    <div id="appearance-list"></div>
                </div>
                <div data-appearance-panel="fonts" hidden>
                    ${['header', 'body', 'code'].map(role => `
                        <div class="appearance-font-picker">
                            <label id="appearance-${role}-label" for="appearance-${role}">${htmlText('mobile_appearance_' + role + '_font')}</label>
                            <input id="appearance-${role}" class="form-control" readonly autocomplete="off"
                                autocapitalize="off" spellcheck="false" role="combobox" aria-autocomplete="list" aria-controls="appearance-${role}-results" aria-expanded="false">
                            <div id="appearance-${role}-results" class="appearance-font-results" role="listbox" aria-labelledby="appearance-${role}-label" hidden></div>
                        </div>`).join('')}
                    ${Object.entries(appearanceNumbers).map(([key, field]) => `
                        <label class="appearance-radius" for="appearance-${key}">
                            ${htmlText(field.label)}
                            <input id="appearance-${key}" type="number" inputmode="${field.min < 0 ? 'text' : field.step < 1 ? 'decimal' : 'numeric'}"
                                min="${field.min}" max="${field.max}" step="${field.step}" class="form-control">
                        </label>`).join('')}
                    ${appearanceSideMargins.map(({ key, initial }) => `
                        <label class="appearance-radius" for="appearance-${key}-margin">
                            <span>${htmlText('mobile_appearance_' + key + '_side_margin')} · <output id="appearance-${key}-margin-value" for="appearance-${key}-margin">${initial}%</output></span>
                            <input id="appearance-${key}-margin" type="range" min="0" max="30" step="1" value="${initial}">
                        </label>`).join('')}
                    <label for="appearance-online">${htmlText('mobile_appearance_find_font')}</label>
                    <input id="appearance-online" class="form-control" type="search" autocomplete="off" placeholder="${htmlText('mobile_appearance_font_query')}">
                    <div id="appearance-downloads" class="appearance-font-results" hidden></div>
                    <div class="appearance-font-sample">
                        <strong>${htmlText('mobile_appearance_header_font')}</strong>
                        <span>${htmlText('mobile_appearance_body_font')}</span>
                        <code>${htmlText('mobile_appearance_code_font')}</code>
                    </div>
                </div>
                <div data-appearance-panel="custom" hidden>
                    <label for="appearance-custom-select">${htmlText('mobile_appearance_custom')}</label>
                    <select id="appearance-custom-select" class="form-control"></select>
                    <label for="appearance-custom-name">${htmlText('mobile_appearance_theme_name')}</label>
                    <input id="appearance-custom-name" class="form-control" maxlength="80" autocomplete="off" autocapitalize="off" spellcheck="false">
                    <label for="appearance-custom-json">${htmlText('mobile_appearance_theme_json')}</label>
                    <textarea id="appearance-custom-json" class="form-control" rows="7" autocomplete="off" autocapitalize="off" spellcheck="false"></textarea>
                </div>
            </div>
            <p id="appearance-notice" role="status" hidden></p>
            <div class="modal-actions">
                <button type="button" id="appearance-preview" class="modal-btn btn-secondary" hidden>${htmlText('mobile_appearance_preview')}</button>
                <button type="button" id="appearance-apply" class="modal-btn btn-primary">${htmlText('mobile_appearance_apply')}</button>
                <button type="button" id="appearance-close" class="modal-btn btn-secondary">${htmlText('mobile_close')}</button>
            </div>
        </div>
    </div>`;

export const appearanceStyles = `
    #appearance-modal [hidden] { display: none !important; }
    #appearance-modal .modal-dialog {
        box-sizing: border-box; display: grid; grid-template-rows: auto auto minmax(0, 1fr) auto auto;
        height: min(83dvh, 44rem); max-height: 100%; min-height: 0;
    }
    #appearance-modal .modal-dialog h2 { margin: 0; }
    #appearance-modal .modal-actions { margin-top: .4rem; flex-wrap: wrap; }
    #appearance-modal .modal-body { flex: 1 1 auto; min-height: 0; overflow: auto; }
    .appearance-tabs { display: flex; flex-wrap: wrap; gap: .3rem; padding: .35rem 0; }
    #appearance-modal .modal-body > [data-appearance-panel]:not([hidden]) {
        animation: appearance-section-in 230ms cubic-bezier(.2,.75,.25,1);
    }
    @keyframes appearance-section-in { from { opacity: .4; transform: translateY(7px); } }
    @media (prefers-reduced-motion: reduce) {
        #appearance-modal .modal-body > [data-appearance-panel] { animation: none !important; }
    }
    .appearance-tabs button, .appearance-theme {
        font: inherit; text-align: start; color: var(--text-main); background: transparent; border: 1px solid transparent;
        min-height: 2.65rem; border-radius: .45rem; padding: .2rem .55rem;
    }
    .appearance-tabs button { white-space: nowrap; }
    .appearance-tabs [aria-pressed="true"], .appearance-theme[aria-pressed="true"] {
        color: var(--brand-teal); background: var(--bg-card); border-color: var(--border-focus);
    }
    #appearance-list { display: flex; flex-direction: column; gap: .12rem; }
    .appearance-theme { display: flex; align-items: center; justify-content: space-between; gap: .45rem; min-width: 0; }
    .appearance-theme > span:first-child { overflow: hidden; text-overflow: ellipsis; }
    .appearance-swatches { display: flex; flex: 0 0 auto; gap: 3px; }
    .appearance-swatches > span { width: .8rem; height: .8rem; border: 1px solid var(--border-subtle); border-radius: 50%; }
    .appearance-hint, #appearance-notice { color: var(--text-muted); font-size: .8rem; margin: .45rem 0; }
    #appearance-notice[data-error="true"] { color: var(--brand-red); }
    #appearance-custom-json { font-family: var(--font-mono); }
    .appearance-font-picker { margin-bottom: .4rem; }
    .appearance-font-results {
        display: grid; max-height: 9.5rem; overflow: auto; overscroll-behavior: contain;
        background: var(--bg-card); border: 1px solid var(--border-subtle); border-radius: var(--ui-radius);
        margin-top: .15rem; scrollbar-width: thin;
    }
    .appearance-font-results button {
        border: 0; background: transparent; color: var(--text-main); font: inherit;
        padding: .45rem .6rem; text-align: start; min-height: 2.1rem; overflow-wrap: anywhere;
    }
    .appearance-font-results button:is(:hover, :focus-visible) { background: var(--bg-hover); color: var(--brand-teal); }
    .appearance-radius { display: flex; gap: .6rem; justify-content: space-between; align-items: center; }
    .appearance-radius input { width: 5rem; margin: 0; }
    :root { --ui-radius: 6px; --panel-feather: 28px; }
    :is(button, [role="button"], .btn, .chat-bubble, .input-capsule, .modal-dialog, .form-control,
        .appearance-font-sample, .model-selector-pill, .badge-pill, .tool-approval-box, .ide-csv-wrap,
        #terminal-panel, #suggestions-popup, #header-agent-dropdown, #team-dropdown, .tool-result-box,
        .hero-suggestion-card, pre, .code-block-wrapper, .table-container, .attachment-chip,
        .chat-media-image, .ide-tab, #ide-actions > div, #ide-confirm > div) { border-radius: var(--ui-radius) !important; }
    button, [role="button"] { touch-action: manipulation; }
    .appearance-font-sample { display: grid; gap: .4rem; padding: .7rem; background: var(--code-block-bg); border-radius: .45rem; }
    .appearance-font-sample strong, .modal-dialog h2 { font-family: var(--font-display); }
    .appearance-font-sample code { font-family: var(--font-mono); }
    .chat-bubble :is(h1,h2,h3,h4,h5,h6), .chat-bubble .message-header, #mobile-ide > header strong {
        font-family: var(--font-display);
    }
    .hljs :is(.hljs-keyword,.hljs-selector-tag,.hljs-literal,.hljs-meta) { color: var(--theme-keyword); }
    .hljs :is(.hljs-title,.hljs-section,.hljs-name,.hljs-function) { color: var(--brand-primary); }
    .hljs :is(.hljs-tag,.hljs-attr,.hljs-property,.hljs-variable,.hljs-type,.hljs-built_in) { color: var(--theme-secondary); }
    .hljs :is(.hljs-number,.hljs-symbol,.hljs-bullet) { color: var(--brand-orange); }
    .hljs :is(.hljs-string,.hljs-regexp,.hljs-addition) { color: var(--brand-green); }
    .hljs :is(.hljs-comment,.hljs-quote) { color: var(--text-muted); }
    .hljs :is(.hljs-deletion,.hljs-selector-id) { color: var(--brand-red); }
    .hljs { color: var(--text-main); background: var(--code-block-bg); }
    .diff-line[data-kind="+"] { background: var(--theme-insert-bg); }
    .diff-line[data-kind="-"] { background: var(--theme-delete-bg); }
`;

export const appearanceView = () => String.raw`
        const appearanceCatalog = ${JSON.stringify(fedliteThemes.palettes)};
        const appearanceText = ${scriptTextMap('mobile_appearance_')};
        const appearanceFields = ['header', 'body', 'code'];
        const appearanceNumberFields = ${JSON.stringify(appearanceNumbers)};
        for (const { key, panel, initial } of ${JSON.stringify(appearanceSideMargins)}) {
            const storage = 'federaide-side-margin-' + key;
            const target = document.getElementById(panel);
            const slider = document.getElementById('appearance-' + key + '-margin');
            const output = document.getElementById('appearance-' + key + '-margin-value');
            let inset = initial;
            try {
                const raw = localStorage.getItem(storage) ?? localStorage.getItem('federaide-desktop-side-margin-' + panel);
                if (raw !== null && /^\d+$/.test(raw) && Number(raw) <= 30) inset = Number(raw);
            } catch (_) {}
            slider.value = String(inset);
            const apply = () => {
                const value = slider.value + '%';
                output.textContent = value;
                target.style.paddingInline = value;
            };
            slider.oninput = () => {
                apply();
                try { localStorage.setItem(storage, slider.value); } catch (_) {}
            };
            if (key === 'chat') target.style.scrollbarGutter = 'stable both-edges';
            apply();
        }
        const appearanceNumberStorage = (key, field) => field.storage || 'federaide-appearance-' + key;
        const appearanceDefaultFonts = { header: 'Michroma', body: 'Space Grotesk', code: 'Space Mono' };
        const appearanceFontVariables = ['--font-display', '--font-sans', '--font-mono'];
        const appearanceFontFallbacks = ['sans-serif', 'system-ui, sans-serif', 'monospace'];
        const appearanceFontPattern = /^[\p{L}\p{N}][\p{L}\p{M}\p{N} .-]{0,79}$/u;
        const appearanceForm = document.getElementById('appearance-modal');
        const appearanceList = document.getElementById('appearance-list');
        const appearanceFilter = document.getElementById('appearance-filter');
        const appearanceCustomName = document.getElementById('appearance-custom-name');
        const appearanceCustomJSON = document.getElementById('appearance-custom-json');
        const appearanceCustomSelect = document.getElementById('appearance-custom-select');
        const appearanceApplyButton = document.getElementById('appearance-apply');
        const appearancePreviewButton = document.getElementById('appearance-preview');
        let appearanceTeam = '';
        let appearanceWorkspace = '';
        const appearanceLocalFonts = new Map();
        let appearanceFontSequence = 0;
        const appearanceGlyphCoverage = new Map();
        let appearanceGlyphCanvas;

        function appearanceHasFileGlyph(glyph) {
            const key = JSON.stringify([appearanceWorkspace, activeAppearanceFonts.code?.trim()]);
            const alias = appearanceLocalFonts.get(key);
            const coverage = appearanceGlyphCoverage.get(alias);
            if (!coverage) return false;
            if (!coverage.has(glyph)) {
                appearanceGlyphCanvas ||= document.createElement('canvas');
                appearanceGlyphCanvas.width = appearanceGlyphCanvas.height = 56;
                const context = appearanceGlyphCanvas.getContext?.('2d', { willReadFrequently: true });
                if (!context) return false;
                const draw = family => {
                    context.clearRect(0, 0, 56, 56);
                    context.font = '26px ' + family;
                    context.fillText(glyph, 5, 40);
                    return context.getImageData(0, 0, 56, 56).data;
                };
                const fallback = draw('monospace');
                const face = draw(alias + ', monospace');
                coverage.set(glyph, face.some((pixel, index) => pixel !== fallback[index]));
            }
            return coverage.get(glyph);
        }
        let appearanceEpoch = 0;
        let appearanceSequence = 0;
        const appearancePending = new Map();
        let appearanceCustom = {};
        let appearanceInvalid = [];
        let appearanceTab = 'themes';
        let savedThemeName = 'tokyo-night';
        let previewThemeName = savedThemeName;
        let savedAppearanceFonts = {};
        let appearanceTone = 'dark';
        try {
            if (localStorage.getItem('federaide-theme') === 'light') appearanceTone = 'light';
            for (const [key, field] of Object.entries(appearanceNumberFields)) {
                const raw = localStorage.getItem(appearanceNumberStorage(key, field));
                const value = raw?.trim() ? Number(raw) : NaN;
                if (value >= field.min && value <= field.max) savedAppearanceFonts[key] = value;
            }
        } catch (_) {}
        let selectedAppearancePalette = appearanceCatalog['tokyo-night'];
        let activeAppearancePalette = selectedAppearancePalette;
        let activeAppearanceFonts = {};
        let activeCodeFont = "'Space Mono', monospace";
        const appearanceLoadedFonts = new Set(Object.values(appearanceDefaultFonts));
        const chatDock = document.getElementById('input-dock');
        function updateChatDockHeight() {
            document.documentElement.style.setProperty('--chat-dock-height', chatDock.offsetHeight + 'px');
        }
        if (typeof ResizeObserver === 'function') new ResizeObserver(updateChatDockHeight).observe(chatDock);

        function appearanceBlend(first, second, ratio) {
            return '#' + [1, 3, 5].map(index => Math.round(
                parseInt(first.slice(index, index + 2), 16) * (1 - ratio) +
                parseInt(second.slice(index, index + 2), 16) * ratio
            ).toString(16).padStart(2, '0')).join('');
        }

        function appearanceLuminance(color) {
            return [1, 3, 5].reduce((sum, index, channel) => {
                const value = parseInt(color.slice(index, index + 2), 16) / 255;
                return sum + [0.2126, 0.7152, 0.0722][channel] *
                    (value <= .04045 ? value / 12.92 : ((value + .055) / 1.055) ** 2.4);
            }, 0);
        }

        function customAppearancePalette(spec) {
            const { background: bg, foreground: fg, accent } = spec || {};
            const primary = spec?.primary || accent;
            const secondary = spec?.secondary || accent;
            const hex = /^#[a-f0-9]{6}$/i;
            if (![bg, fg, accent, primary, secondary].every(value => typeof value === 'string' && hex.test(value)) ||
                bg.toLowerCase() === fg.toLowerCase()) return null;
            const light = appearanceLuminance(bg) > appearanceLuminance(fg);
            const [red, orange, yellow, green] = light ? ['#a5263d', '#934000', '#796020', '#376521'] :
                ['#f7768e', '#ff9e64', '#e0af68', '#9ece6a'];
            const surface = appearanceBlend(bg, fg, .08), hover = appearanceBlend(bg, fg, .17);
            return [bg, surface, appearanceBlend(surface, hover, .5), hover, appearanceBlend(bg, fg, .32),
                fg, appearanceBlend(bg, fg, .72), appearanceBlend(bg, fg, .6), accent, primary, secondary, secondary,
                red, yellow, orange, green, bg, appearanceBlend(bg, green, .14), appearanceBlend(bg, red, .14)];
        }

        function appearanceThemeNames() {
            return [...new Set([...Object.keys(appearanceCatalog), ...Object.keys(appearanceCustom)])].sort();
        }

        function appearancePalette(name) {
            return customAppearancePalette(Object.hasOwn(appearanceCustom, name) ? appearanceCustom[name] : null) ||
                (Object.hasOwn(appearanceCatalog, name) ? appearanceCatalog[name] : null);
        }

        function appearanceOpen() { return appearanceForm.style.display === 'flex'; }

        function requestAppearance(action, fields = {}, respond) {
            const value = String(++appearanceSequence);
            if (respond) appearancePending.set(value, respond);
            sendToBridge({ action: 'appearance_' + action, path: appearanceTeam, value, ...fields });
        }

        function receiveAppearance(msg) {
            const respond = appearancePending.get(msg.value);
            appearancePending.delete(msg.value);
            respond?.(msg);
        }

        function updateAppearanceTeam(team, workspace = '') {
            const changedWorkspace = appearanceWorkspace !== workspace;
            appearanceWorkspace = workspace;
            if (!team || team === appearanceTeam) {
                if (changedWorkspace) {
                    applyAppearance(selectedAppearancePalette, activeAppearanceFonts);
                    if (appearanceOpen() && appearanceTab === 'fonts') requestAppearanceFontLists();
                }
                return;
            }
            appearanceTeam = team;
            appearanceEpoch++;
            appearancePending.clear();
            appearanceApplyButton.disabled = false;
            refreshAppearance(true);
            if (appearanceOpen() && appearanceTab === 'fonts') requestAppearanceFontLists();
        }

        function refreshAppearance(resetPreview = false) {
            const epoch = appearanceEpoch;
            requestAppearance('get', {}, message => {
                if (appearanceEpoch !== epoch) return;
                if (!message.ok) { showAppearanceNotice(message.error, true); return; }
                loadAppearancePreferences(message);
                if (resetPreview || !appearanceOpen()) restoreAppearance();
                if (appearanceOpen()) refreshAppearancePicker();
            });
        }

        function loadAppearancePreferences(message) {
            appearanceCustom = message.custom || {};
            appearanceInvalid = message.invalid || [];
            savedThemeName = message.theme || 'tokyo-night';
            savedAppearanceFonts = message.fonts || {};
            try {
                for (const [key, field] of Object.entries(appearanceNumberFields)) {
                    localStorage.setItem(appearanceNumberStorage(key, field), String(savedAppearanceFonts[key] ?? field.default));
                }
            } catch (_) {}
        }

        function restoreAppearance() {
            previewThemeName = savedThemeName;
            applyAppearance(appearancePalette(savedThemeName) || appearanceCatalog['charmtone-panther'], savedAppearanceFonts);
        }

        function appearanceTerminalTheme() {
            const [bg, , , hover, , fg, muted, , accent, primary, secondary, , red, yellow, , green] = activeAppearancePalette;
            return {
                background: bg, foreground: fg, cursor: accent, cursorAccent: bg, selectionBackground: hover,
                black: bg, red, green, yellow, blue: primary, magenta: secondary, cyan: accent, white: fg,
                brightBlack: muted, brightRed: red, brightGreen: green, brightYellow: yellow, brightBlue: primary,
                brightMagenta: secondary, brightCyan: accent, brightWhite: fg,
            };
        }

        function applyChatFeather(root, fonts) {
            const width = fonts.feather ?? appearanceNumberFields.feather.default;
            const base = fonts.feather_base ?? appearanceNumberFields.feather_base.default;
            root.style.setProperty('--panel-feather', width + 'px');
            const topOffset = fonts.feather_top ?? 0;
            const bottomOffset = fonts.feather_bottom ?? 0;
            root.style.setProperty('--panel-feather-top', topOffset + 'px');
            root.style.setProperty('--panel-feather-bottom', bottomOffset + 'px');
            root.dataset.chatTopOverlap = String(topOffset < 0);
            root.dataset.chatBottomOverlap = String(bottomOffset < 0);
            updateChatDockHeight();
            if (!width) {
                chatContainer.style.setProperty('--chat-mask', 'none');
                return;
            }
            const stops = [0, .05, .1, .18, .25, .375, .5, .625, .75, .875, 1];
            const alpha = stops.map(stop => Math.log1p((base - 1) * stop) / Math.log(base));
            const top = stops.map((stop, i) => 'rgba(0,0,0,' + alpha[i].toFixed(4) + ') calc(var(--edge) * ' + stop + ')');
            const bottom = stops.map((stop, i) => 'rgba(0,0,0,' + alpha[i].toFixed(4) + ') calc(100% - var(--edge) * ' + stop + ')').reverse();
            chatContainer.style.setProperty('--chat-mask', 'linear-gradient(to bottom,' + [...top, ...bottom].join(',') + ')');
        }

        function applyAppearance(palette, fonts) {
            selectedAppearancePalette = palette;
            activeAppearanceFonts = fonts;
            activeAppearancePalette = palette;
            const [bg, surface, card, hover, border, fg, muted, dim, accent, primary, secondary, keyword,
                error, warning, attention, success, onPrimary, insert, remove] = activeAppearancePalette;
            const light = appearanceTone === 'light';
            const canvas = light ? '#f8f9fa' : '#060709';
            const root = document.documentElement;
            root.dataset.theme = appearanceTone;
            applyChatFeather(root, fonts);
            root.style.setProperty('--ui-radius', (fonts.radius ?? 6) + 'px');
            document.getElementById('theme-sun-icon').style.display = light ? 'none' : 'block';
            document.getElementById('theme-moon-icon').style.display = light ? 'block' : 'none';
            const colors = {
                '--chat-canvas': canvas, '--bg-base': bg, '--bg-surface': surface, '--bg-card': card, '--bg-hover': hover,
                '--border-subtle': border, '--border-focus': primary, '--text-main': fg, '--text-muted': muted,
                '--text-dim': dim, '--user-bubble-bg': card, '--code-block-bg': bg, '--brand-primary': primary,
                '--brand-teal': accent, '--brand-green': success, '--brand-yellow': warning, '--brand-orange': attention,
                '--brand-red': error, '--theme-secondary': secondary, '--theme-keyword': keyword,
                '--theme-on-primary': onPrimary, '--theme-insert-bg': insert, '--theme-delete-bg': remove,
            };
            for (const [property, value] of Object.entries(colors)) root.style.setProperty(property, value);
            const stacks = appearanceFields.map((field, index) => {
                const choice = fonts[field]?.trim();
                const family = choice && appearanceFontPattern.test(choice) ? choice : appearanceDefaultFonts[field];
                const stack = appearanceFontStack(choice, family, index);
                root.style.setProperty(appearanceFontVariables[index], stack);
                return stack;
            });
            activeCodeFont = stacks[2];
            if (typeof refreshIDEFileIcons === 'function') refreshIDEFileIcons();
            updateAppearanceTerminals();
            window.ReactNativeWebView?.postMessage(JSON.stringify({ type: '_appearance_surface', background: canvas, light, radius: fonts.radius ?? 6,
                colors: { surface, card, border, fg, muted, primary, onPrimary, error } }));
        }

        function appearanceFontStack(choice, family, index) {
            const file = choice && /\.(woff2?|otf|ttf)$/i.test(choice);
            if (file) {
                const key = JSON.stringify([appearanceWorkspace, choice]);
                if (!appearanceLocalFonts.has(key) && typeof FontFace === 'function' && document.fonts) {
                    const alias = 'FederaideFont' + (++appearanceFontSequence);
                    appearanceLocalFonts.set(key, alias);
                    requestChatMedia(choice, 'font', 0, appearanceWorkspace).then(async result => {
                        if (!result.ok || !/^data:font\/(woff2?|ttf|otf);base64,[a-z0-9+/=]+$/i.test(result.data || '')) {
                            throw new Error();
                        }
                        const face = await new FontFace(alias, 'url("' + result.data + '")').load();
                        document.fonts.add(face);
                        appearanceGlyphCoverage.set(alias, new Map());
                        if (typeof refreshIDEFileIcons === 'function') refreshIDEFileIcons();
                        refitAppearanceTerminals();
                    }).catch(() => {
                        appearanceLocalFonts.delete(key);
                        if (appearanceOpen() && appearanceTab === 'fonts') showAppearanceNotice(appearanceText.font_load_failed, true);
                    });
                }
                const alias = appearanceLocalFonts.get(key);
                if (alias) family = alias;
                else family = appearanceDefaultFonts[appearanceFields[index]];
            } else if (!appearanceLoadedFonts.has(family)) {
                appearanceLoadedFonts.add(family);
                const link = document.createElement('link');
                link.rel = 'stylesheet';
                link.href = 'https://fonts.googleapis.com/css2?family=' + encodeURIComponent(family) + '&display=swap';
                link.onload = () => {
                    document.fonts?.load('400 16px ' + JSON.stringify(family)).then(refitAppearanceTerminals, () => {});
                };
                link.onerror = () => {
                    link.remove();
                    appearanceLoadedFonts.delete(family);
                    if (appearanceOpen() && appearanceTab === 'fonts') showAppearanceNotice(appearanceText.font_load_failed, true);
                };
                document.head.appendChild(link);
            }
            const defaultFamily = appearanceDefaultFonts[appearanceFields[index]];
            const fallback = family === defaultFamily ? '' : JSON.stringify(defaultFamily) + ', ';
            return JSON.stringify(family) + ', ' + fallback + appearanceFontFallbacks[index];
        }

        function toggleAppearanceTone(event) {
            const next = appearanceTone === 'dark' ? 'light' : 'dark';
            const change = () => {
                appearanceTone = next;
                try { localStorage.setItem('federaide-theme', appearanceTone); } catch (_) {}
                applyAppearance(selectedAppearancePalette, activeAppearanceFonts);
            };
            if (!document.startViewTransition || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
                change();
                return;
            }
            const button = event.currentTarget.getBoundingClientRect();
            const x = button.left + button.width / 2, y = button.top + button.height / 2;
            const root = document.documentElement;
            root.style.setProperty('--theme-reveal-origin', x + 'px ' + y + 'px');
            root.style.setProperty('--theme-reveal-radius', Math.ceil(Math.hypot(
                Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y)
            )) + 'px');
            document.startViewTransition(change);
        }

        function refitAppearanceTerminals() {
            if (shell && !terminalPanel.hidden) fitTerminal();
            if (ideActive?.kind === 'run' && !ideRoot.hidden) ideActive.fit.fit();
            if (ideActive?.mode === 'source') syncIDEEditorScroll(ideActive);
        }

        function updateAppearanceTerminals() {
            const theme = appearanceTerminalTheme();
            for (const terminal of [shell, ...Array.from(ideExecutions.values(), tab => tab.term)]) {
                if (terminal) {
                    terminal.options.theme = theme;
                    terminal.options.fontFamily = activeCodeFont;
                }
            }
            requestAnimationFrame(refitAppearanceTerminals);
        }

        function showAppearanceNotice(text = '', error = false) {
            const notice = document.getElementById('appearance-notice');
            notice.textContent = text;
            notice.hidden = !text;
            notice.dataset.error = String(error);
            if (text && !appearanceOpen()) showNotice(text, error);
        }

        function readAppearanceInputs() {
            const fonts = Object.fromEntries(appearanceFields.map(field =>
                [field, document.getElementById('appearance-' + field).value.trim()]));
            for (const [key, field] of Object.entries(appearanceNumberFields)) {
                const input = document.getElementById('appearance-' + key).value;
                if (input === '') continue;
                const value = Math.min(field.max, Math.max(field.min, Number(input)));
                fonts[key] = Number(value.toFixed(field.step < 1 ? 1 : 0));
            }
            return fonts;
        }

        function showAppearanceFonts(fonts) {
            for (const [key, field] of Object.entries(appearanceNumberFields)) {
                document.getElementById('appearance-' + key).value = fonts[key] ?? field.default;
            }
            closeFontPicker();
            for (const field of appearanceFields) {
                const input = document.getElementById('appearance-' + field);
                input.value = fonts[field] || '';
                input.placeholder = appearanceDefaultFonts[field];
            }
        }

        function fillAppearanceThemes(reveal = false) {
            const search = appearanceFilter.value.toLowerCase().trim().split(/\s+/).filter(Boolean);
            const position = appearanceList.closest('.modal-body').scrollTop;
            appearanceList.replaceChildren();
            const names = appearanceThemeNames().filter(name => search.every(term => name.includes(term)));
            if (!names.length) activityText(appearanceList, appearanceText.no_themes, 'p');
            for (const name of names) {
                const button = activityText(appearanceList, '', 'button');
                button.type = 'button';
                button.className = 'appearance-theme';
                button.setAttribute('aria-pressed', String(name === previewThemeName));
                activityText(button, name, 'span');
                const swatches = activityText(button, '', 'span');
                swatches.className = 'appearance-swatches';
                swatches.setAttribute('aria-hidden', 'true');
                const palette = appearancePalette(name);
                for (const index of [0, 5, 8, 9, 10]) {
                    const swatch = activityText(swatches, '', 'span');
                    swatch.style.backgroundColor = palette[index];
                }
                button.onclick = () => {
                    appearanceList.querySelector('[aria-pressed="true"]')?.setAttribute('aria-pressed', 'false');
                    button.setAttribute('aria-pressed', 'true');
                    previewThemeName = name;
                    showAppearanceNotice();
                    applyAppearance(palette, savedAppearanceFonts);
                };
            }
            const viewport = appearanceList.closest('.modal-body');
            const selected = reveal && appearanceList.querySelector('[aria-pressed="true"]');
            viewport.scrollTop = position;
            if (selected) {
                const item = selected.getBoundingClientRect();
                const bounds = viewport.getBoundingClientRect();
                if (item.top < bounds.top) viewport.scrollTop -= bounds.top - item.top;
                else if (item.bottom > bounds.bottom) viewport.scrollTop += item.bottom - bounds.bottom;
            }
        }

        function setCustomAppearanceEditor(name = '') {
            const spec = Object.hasOwn(appearanceCustom, name) ? appearanceCustom[name] : null;
            const [background, , , , , foreground, , , accent, primary, secondary] = activeAppearancePalette;
            appearanceCustomName.value = name;
            appearanceCustomJSON.value = JSON.stringify(spec || { background, foreground, accent, primary, secondary }, null, 2);
        }

        function refreshAppearancePicker() {
            appearanceCustomSelect.replaceChildren(new Option(appearanceText.new_theme, ''));
            for (const name of Object.keys(appearanceCustom).sort()) appearanceCustomSelect.add(new Option(name, name));
            if (appearanceTab === 'themes') fillAppearanceThemes(true);
            if (appearanceTab === 'fonts') showAppearanceFonts(savedAppearanceFonts);
            if (appearanceInvalid.length && appearanceTab === 'themes') {
                showAppearanceNotice(formatMobileText(appearanceText.invalid_files, { names: appearanceInvalid.join(', ') }), true);
            }
        }

        function selectAppearanceTab(tab) {
            restoreAppearance();
            appearanceTab = tab;
            for (const button of appearanceForm.querySelectorAll('[data-appearance-tab]')) {
                button.setAttribute('aria-pressed', String(button.dataset.appearanceTab === tab));
            }
            for (const panel of appearanceForm.querySelectorAll('[data-appearance-panel]')) panel.hidden = panel.dataset.appearancePanel !== tab;
            appearanceApplyButton.textContent = tab === 'custom' ? appearanceText.save_custom : appearanceText.apply;
            appearancePreviewButton.hidden = tab !== 'custom';
            showAppearanceNotice();
            refreshAppearancePicker();
            if (tab === 'custom') setCustomAppearanceEditor();
            if (tab === 'fonts') requestAppearanceFontLists();
        }

        function openAppearance(tab = 'themes') {
            closeModals();
            chatInput.blur();
            appearanceForm.style.display = 'flex';
            window.ReactNativeWebView?.postMessage(JSON.stringify({ type: '_appearance_visibility', visible: true }));
            appearanceFilter.value = '';
            selectAppearanceTab(tab);
            if (tab !== 'fonts') refreshAppearance();
        }

        function closeAppearance() {
            if (!appearanceOpen()) return;
            closeFontPicker();
            appearanceForm.style.display = 'none';
            if (typeof advanceInteraction === 'function') queueMicrotask(advanceInteraction);
            window.ReactNativeWebView?.postMessage(JSON.stringify({ type: '_appearance_visibility', visible: false }));
            restoreAppearance();
        }

        function saveAppearance(action, fields, done) {
            const epoch = appearanceEpoch;
            appearanceApplyButton.disabled = true;
            requestAppearance(action, fields, message => {
                if (epoch !== appearanceEpoch) return;
                appearanceApplyButton.disabled = false;
                if (!message.ok) { showAppearanceNotice(message.error, true); return; }
                loadAppearancePreferences(message);
                restoreAppearance();
                if (done) done();
                if (appearanceOpen()) refreshAppearancePicker();
                showAppearanceNotice(appearanceText.saved);
            });
        }

        function setAppearanceTheme(name = '') {
            name = name.trim().toLowerCase();
            if (!name) { openAppearance(); return; }
            if (name === 'light' || name === 'dark') name = 'default-' + name;
            saveAppearance('set_theme', { name });
        }

        function previewCustomAppearance() {
            let spec;
            try { spec = JSON.parse(appearanceCustomJSON.value); } catch (_) {}
            const palette = customAppearancePalette(spec);
            if (!palette) { showAppearanceNotice(appearanceText.invalid_theme, true); return null; }
            applyAppearance(palette, savedAppearanceFonts);
            showAppearanceNotice();
            return spec;
        }

        let googleAppearanceFonts = [];
        let workspaceAppearanceFonts = [];
        let activeFontPicker = '';
        let googleFontsRequested = false;

        function receiveGoogleAppearanceFonts(families) {
            googleFontsRequested = Array.isArray(families);
            googleAppearanceFonts = families || [];
            renderFontDownloads();
            if (!families && appearanceOpen()) showAppearanceNotice(appearanceText.font_load_failed, true);
            if (activeFontPicker) renderFontPicker(activeFontPicker);
        }

        const onlineFontInput = document.getElementById('appearance-online');
        onlineFontInput.oninput = renderFontDownloads;
        onlineFontInput.onpaste = event => {
            const url = event.clipboardData?.getData('text/plain').trim();
            if (!/^https:\/\//i.test(url || '')) return;
            event.preventDefault();
            onlineFontInput.value = url;
            renderFontDownloads();
            document.getElementById('appearance-downloads').firstElementChild?.click();
        };
        onlineFontInput.onkeydown = event => {
            if (event.key === 'Enter') {
                event.preventDefault();
                document.getElementById('appearance-downloads').firstElementChild?.click();
            }
        };
        function renderFontDownloads() {
            const query = onlineFontInput.value.trim().toLowerCase();
            const list = document.getElementById('appearance-downloads');
            list.replaceChildren();
            const direct = /^https:\/\//i.test(query);
            const names = direct ? [onlineFontInput.value.trim()] : googleAppearanceFonts.map(item => item[0])
                .filter(name => query && query.split(/\s+/).every(word => name.toLowerCase().includes(word)))
                .sort((a,b) => Number(b.toLowerCase().startsWith(query)) - Number(a.toLowerCase().startsWith(query)) || a.localeCompare(b)).slice(0,20);
            for (const name of names) {
                const button = document.createElement('button');
                button.type = 'button';
                button.textContent = appearanceText.download + ' · ' + name;
                button.onclick = () => {
                    button.disabled = true;
                    requestAppearance('download_font', direct ? {text:name} : {name}, reply => {
                        button.disabled = false;
                        if (!reply.ok) { showAppearanceNotice(appearanceText.font_load_failed,true); return; }
                        if (!workspaceAppearanceFonts.includes(reply.font)) workspaceAppearanceFonts.unshift(reply.font);
                        showAppearanceNotice(appearanceText.saved);
                        if (activeFontPicker) renderFontPicker(activeFontPicker,false);
                    });
                };
                list.appendChild(button);
            }
            list.hidden = !names.length;
        }

        function requestAppearanceFontLists() {
            if (!googleFontsRequested) {
                googleFontsRequested = true;
                window.ReactNativeWebView?.postMessage(JSON.stringify({ type: '_appearance_google_fonts' }));
            }
            workspaceAppearanceFonts = [];
            requestAppearance('list_fonts', { workspace: appearanceWorkspace }, message => {
                workspaceAppearanceFonts = message.workspace_fonts || [];
                if (activeFontPicker) renderFontPicker(activeFontPicker);
            });
        }

        function closeFontPicker() {
            if (!activeFontPicker) return;
            document.getElementById('appearance-' + activeFontPicker + '-results').hidden = true;
            document.getElementById('appearance-' + activeFontPicker).setAttribute('aria-expanded', 'false');
            activeFontPicker = '';
        }

        function renderFontPicker(field, currentValue = true) {
            if (activeFontPicker !== field) closeFontPicker();
            const input = document.getElementById('appearance-' + field);
            const results = document.getElementById('appearance-' + field + '-results');
            const query = currentValue ? input.value.toLowerCase().trim().split(/\s+/).filter(Boolean) : [];
            const matches = choices => choices.filter(name => query.every(word => name.toLowerCase().includes(word)));
            const choices = ['', ...matches(workspaceAppearanceFonts)];
            results.replaceChildren();
            for (const font of choices) {
                const button = document.createElement('button');
                button.type = 'button';
                button.setAttribute('role', 'option');
                button.setAttribute('aria-selected', String(font === input.value));
                button.textContent = font ? font.replace(/^@fonts\//, '') : appearanceText.default_font;
                button.onclick = () => {
                    input.value = font;
                    closeFontPicker();
                    input.blur();
                    applyAppearance(selectedAppearancePalette, readAppearanceInputs());
                };
                results.appendChild(button);
            }
            activeFontPicker = field;
            results.hidden = choices.length === 0;
            input.setAttribute('aria-expanded', String(choices.length > 0));
        }

        for (const button of appearanceForm.querySelectorAll('[data-appearance-tab]')) {
            button.onclick = () => selectAppearanceTab(button.dataset.appearanceTab);
        }
        for (const field of appearanceFields) {
            const input = document.getElementById('appearance-' + field);
            input.onclick = input.onfocus = () => renderFontPicker(field, false);
            input.oninput = () => renderFontPicker(field);
            input.onkeydown = event => {
                if (event.key === 'ArrowDown') {
                    const result = document.getElementById('appearance-' + field + '-results').firstElementChild;
                    if (result) { event.preventDefault(); result.focus(); }
                } else if (event.key === 'Enter') {
                    event.preventDefault();
                    closeFontPicker();
                    input.blur();
                    applyAppearance(selectedAppearancePalette, readAppearanceInputs());
                }
            };
            input.onchange = () => applyAppearance(selectedAppearancePalette, readAppearanceInputs());
        }
        for (const key of Object.keys(appearanceNumberFields)) {
            document.getElementById('appearance-' + key).oninput = () => {
                applyAppearance(selectedAppearancePalette, readAppearanceInputs());
            };
        }
        appearanceFilter.oninput = () => fillAppearanceThemes();
        appearanceCustomSelect.onchange = () => setCustomAppearanceEditor(appearanceCustomSelect.value);
        appearancePreviewButton.onclick = previewCustomAppearance;
        appearanceApplyButton.onclick = () => {
            if (appearanceTab === 'fonts') saveAppearance('set_fonts', { settings: readAppearanceInputs() });
            else if (appearanceTab === 'custom') {
                const spec = previewCustomAppearance();
                if (spec) saveAppearance('save_custom', { name: appearanceCustomName.value, text: JSON.stringify(spec) }, () => {
                    const name = appearanceCustomName.value.trim().toLowerCase();
                    selectAppearanceTab('themes');
                    appearanceFilter.value = name;
                    fillAppearanceThemes();
                    appearanceList.querySelector('.appearance-theme')?.click();
                });
            } else setAppearanceTheme(previewThemeName);
        };
        document.getElementById('appearance-close').onclick = closeAppearance;
        appearanceForm.onclick = event => {
            if (event.target === appearanceForm) closeAppearance();
            else if (!event.target.closest('.appearance-font-picker')) closeFontPicker();
        };
        appearanceForm.addEventListener('keydown', event => {
            if (event.key === 'Escape') {
                if (activeFontPicker) closeFontPicker();
                else closeAppearance();
            }
        });
        const toneButton = document.getElementById('btn-theme-toggle');
        let toneHold = 0;
        let toneOrigin;
        let toneHeld = false;
        const stopToneHold = () => clearTimeout(toneHold);
        toneButton.onpointerdown = event => {
            if (!event.isPrimary || event.button !== 0) return;
            toneHeld = false;
            toneOrigin = [event.clientX, event.clientY];
            toneHold = setTimeout(() => {
                toneHeld = true;
                sendUIHaptic(true);
                openAppearance();
            }, 470);
        };
        toneButton.onpointermove = event => {
            if (toneOrigin && Math.hypot(event.clientX - toneOrigin[0], event.clientY - toneOrigin[1]) > 9) stopToneHold();
        };
        toneButton.onpointerup = toneButton.onpointercancel = toneButton.onpointerleave = stopToneHold;
        toneButton.oncontextmenu = event => {
            event.preventDefault();
            if (toneHeld) return;
            stopToneHold();
            toneHeld = true;
            sendUIHaptic(true);
            openAppearance();
        };
        toneButton.onclick = event => { if (!toneHeld || event.detail === 0) toggleAppearanceTone(event); };

        restoreAppearance();
`;
