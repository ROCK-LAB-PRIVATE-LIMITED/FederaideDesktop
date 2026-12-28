import { htmlText, scriptText, scriptTextMap } from './uiText.mjs';
import { ideCSVCode } from './ideCsv.mjs';
import { ideFileIcons } from './ideFileIcons.mjs';
import { ideGitMarkup, ideGitStyles, ideGitView } from './ideGitView.mjs';

export const ideMarkup = () => `
<section id="mobile-ide" hidden aria-label="${htmlText('mobile_ide_title')}">
    <header class="ide-toolbar">
        <button type="button" id="ide-back"><span aria-hidden="true">←</span><span id="ide-back-label">${htmlText('mobile_ide_back_chat')}</span></button>
        <button type="button" id="ide-title" title="${htmlText('mobile_ide_back_chat')}" aria-label="${htmlText('mobile_ide_title')} · ${htmlText('mobile_ide_back_chat')}"><strong>${htmlText('mobile_ide_title')}</strong></button>
        <div class="ide-header-actions">
            <button type="button" id="ide-files">${htmlText('mobile_ide_files')}</button>
            <button type="button" id="ide-settings" class="ide-icon" aria-label="${htmlText('mobile_ide_settings')}">⚙</button>
        </div>
    </header>
    <div id="ide-tabs" role="tablist" aria-label="${htmlText('mobile_ide_tabs')}"></div>
    <div id="ide-message" role="status" hidden></div>
    <div id="ide-browser" class="ide-panel" hidden>
        <nav id="ide-breadcrumb" aria-label="${htmlText('mobile_ide_files')}"></nav>
        <div class="ide-toolbar">
            <input type="search" id="ide-filter" class="form-control" placeholder="${htmlText('mobile_ide_filter')}" aria-label="${htmlText('mobile_ide_filter')}">
            <button type="button" id="ide-new">${htmlText('mobile_ide_new')}</button>
            <button type="button" id="ide-workspace-actions">${htmlText('mobile_ide_workspace_actions')}</button>
        </div>
        <form class="ide-toolbar" id="ide-new-form" hidden>
            <input id="ide-new-name" class="form-control" aria-label="${htmlText('ide_new_file_placeholder')}" placeholder="${htmlText('ide_new_file_placeholder')}" required>
            <button type="submit">${htmlText('mobile_ide_open')}</button>
            <button type="button" id="ide-new-cancel">${htmlText('mobile_cancel')}</button>
        </form>
        <div id="ide-file-list"></div>
        <div class="ide-toolbar" id="ide-selection" hidden>
            <button type="button" id="ide-attach">${htmlText('mobile_ide_attach')}</button>
            <button type="button" id="ide-copy">${htmlText('mobile_ide_copy')}</button>
            <button type="button" id="ide-unmark">${htmlText('mobile_ide_unmark')}</button>
        </div>
    </div>
    <div id="ide-buffers" class="ide-panel" hidden></div>
    <form id="ide-run-settings" class="ide-panel" hidden>
        <h2>${htmlText('mobile_ide_settings')}</h2>
        <label for="ide-run-language">${htmlText('mobile_ide_language')}</label>
        <select id="ide-run-language" class="form-control"></select>
        <label for="ide-executable">${htmlText('mobile_ide_executable')}</label>
        <input id="ide-executable" class="form-control" autocomplete="off" autocapitalize="off" spellcheck="false">
        <label for="ide-flags">${htmlText('mobile_ide_flags')}</label>
        <textarea id="ide-flags" rows="3" class="form-control" autocomplete="off" autocapitalize="off" spellcheck="false"></textarea>
        <p>${htmlText('mobile_ide_runner_placeholders')}</p>
        <div class="ide-toolbar">
            <button type="submit">${htmlText('mobile_ide_save')}</button>
            <button type="button" id="ide-reset-runner">${htmlText('mobile_ide_reset')}</button>
            <button type="button" id="ide-close-settings">${htmlText('mobile_close')}</button>
        </div>
    </form>
    <div id="ide-runs" class="ide-panel" hidden></div>
    ${ideGitMarkup()}
    <div id="ide-actions" hidden>
        <div role="dialog" aria-modal="true" aria-labelledby="ide-actions-title">
            <h2 id="ide-actions-title"></h2>
            <div id="ide-actions-list"></div>
        </div>
    </div>
    <div id="ide-confirm" hidden>
        <div role="alertdialog" aria-modal="true" aria-labelledby="ide-confirm-text">
            <p id="ide-confirm-text"></p>
            <button type="button" id="ide-confirm-yes">${htmlText('mobile_ide_discard')}</button>
            <button type="button" id="ide-confirm-no">${htmlText('mobile_cancel')}</button>
        </div>
    </div>
</section>`;

export const ideStyles = `
    ${ideGitStyles}
    #mobile-ide {
        position: fixed; inset: 0; z-index: 600; background: var(--bg-base); color: var(--text-main);
        display: flex; flex-direction: column; min-height: 0; min-width: 0; overflow: hidden;
        overscroll-behavior: contain; --ide-row: 36px; --ide-gutter: 3.1rem;
    }
    #mobile-ide [hidden], #mobile-ide[hidden], #ide-tabs:empty { display: none !important; }
    #mobile-ide button {
        color: var(--text-main); background: transparent; border: 0; border-radius: .38rem;
        padding: 0 .66rem; min-height: 2.3rem; font: inherit; white-space: nowrap; cursor: pointer;
        transition: background-color 150ms, color 150ms;
    }
    #mobile-ide button:active, #mobile-ide button[aria-pressed="true"] { background: var(--bg-surface); color: var(--brand-teal); }
    #mobile-ide button[disabled] { opacity: .4; }
    #mobile-ide #ide-back { display: inline-flex; align-items: center; gap: .35rem; }
    #mobile-ide #ide-back > span:first-child { display: grid; place-items: center; line-height: 1; font-family: system-ui; }
    #mobile-ide .ide-icon { flex: 0 0 2.65rem; padding: 0; min-height: 2.65rem; font-size: 1.18rem; }
    #mobile-ide .ide-toolbar {
        display: flex; gap: .18rem; align-items: center; padding: .22rem .55rem; flex-shrink: 0;
        overflow-x: auto; scrollbar-width: none; font-size: .82rem; border-bottom: 1px solid var(--border-subtle);
    }
    #mobile-ide .ide-toolbar > button, #mobile-ide select { flex-shrink: 0; }
    #mobile-ide > header.ide-toolbar {
        position: static; height: auto; mask-image: none; -webkit-mask-image: none; touch-action: auto;
        background: var(--bg-base); padding-block: .18rem; gap: .35rem;
        display: grid; grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
    }
    #mobile-ide #ide-title { justify-self: center; min-width: 44px; padding-inline: .35rem; }
    #mobile-ide > header strong { font-size: .94rem; text-align: center; }
    #mobile-ide > header #ide-back { justify-self: start; min-width: 0; }
    .ide-header-actions { display: flex; justify-self: end; min-width: 0; }
    #ide-back-label, #mobile-ide #ide-files { min-width: 0; overflow: hidden; text-overflow: ellipsis; }
    #mobile-ide .form-control { min-width: 0; max-width: 100%; font-size: .82rem; margin: 0; }
    .ide-toolbar .form-control { width: auto; flex: 1 0 7.8rem; }
    #ide-tabs, #ide-breadcrumb {
        display: flex; flex: 0 0 auto; overflow-x: auto; white-space: nowrap; scrollbar-width: none;
        border-bottom: 1px solid var(--border-subtle); overscroll-behavior-x: contain;
    }
    #ide-breadcrumb { padding: .14rem .36rem; font-size: .82rem; }
    #ide-breadcrumb > button { color: var(--text-muted); }
    #ide-breadcrumb > button + button::before { content: '/'; margin-inline-end: .45rem; opacity: .55; }
    #ide-tabs > div {
        display: flex; flex: 0 0 auto; align-items: center; border-inline-end: 1px solid var(--border-subtle);
        border-bottom: 2px solid transparent; gap: .1rem; font-size: .8rem; transition: border-color 160ms, background-color 160ms;
    }
    #ide-tabs > .ide-active-tab { border-bottom-color: var(--brand-teal); background: var(--bg-surface); }
    #ide-tabs [role="tab"] { max-width: 60vw; overflow: hidden; text-overflow: ellipsis; text-align: start; }
    #ide-tabs [aria-selected="true"] { color: var(--brand-teal); }
    #ide-tabs [role="tab"] + button { color: var(--text-muted); }
    #ide-message {
        padding: .35rem .65rem; font-size: .78rem; color: var(--brand-teal);
        background: var(--bg-surface); overflow-wrap: anywhere;
    }
    #ide-message[data-error="true"] { color: var(--brand-red); }
    .ide-panel { flex: 1; min-height: 0; min-width: 0; }
    #ide-browser, #ide-buffers, #ide-runs, .ide-buffer, .ide-run { display: flex; flex-direction: column; }
    #ide-run-settings { overflow: auto; padding: .9rem; }
    #ide-run-settings label, #ide-run-settings p { display: block; margin: .6rem 0 .2rem; font-size: .82rem; }
    #ide-run-settings textarea { font-family: var(--font-mono); }
    #ide-file-list {
        flex: 1; min-height: 0; overflow: auto; padding: .3rem .55rem; overscroll-behavior: contain;
        --tree-column: 1.45rem; --tree-axis: calc(var(--tree-column) / 2);
        --tree-line: color-mix(in srgb, var(--text-muted) 68%, transparent);
    }
    .ide-file-row { display: flex; align-items: center; min-height: 1.95rem; }
    .ide-file-row[data-stripe="true"] { background: color-mix(in srgb, var(--bg-base) 32%, var(--bg-card)); }
    .ide-file-row:focus-within { background: var(--bg-hover); }
    .ide-tree-guides { display: flex; flex: 0 0 auto; align-self: stretch; pointer-events: none; }
    .ide-tree-guide { position: relative; width: var(--tree-column); }
    .ide-tree-guide[data-kind="stem"]::before, .ide-tree-guide[data-kind="joint"]::before {
        content: ''; position: absolute; inset-block: 0; inset-inline-start: var(--tree-axis);
        border-inline-start: 1px solid var(--tree-line);
    }
    .ide-tree-guide[data-kind="joint"]::after, .ide-tree-guide[data-kind="end"]::after {
        content: ''; position: absolute; inset-inline: var(--tree-axis) -.11rem; inset-block: 0 50%;
        border-block-end: 1px solid var(--tree-line);
    }
    .ide-tree-guide[data-kind="end"]::after {
        border-inline-start: 1px solid var(--tree-line); border-end-start-radius: .25rem;
    }
    #mobile-ide .ide-tree-icon {
        position: relative; display: grid; place-items: center; align-self: stretch;
        flex: 0 0 var(--tree-column); padding: 0; min-height: 1.95rem; font-size: .82rem;
        color: var(--text-muted);
    }
    #mobile-ide .ide-tree-icon[aria-expanded] { color: var(--brand-teal); }
    .ide-tree-icon[aria-expanded="true"]::after {
        content: ''; position: absolute; inset-inline-start: var(--tree-axis); inset-block: calc(50% + .44rem) 0;
        border-inline-start: 1px solid var(--tree-line); pointer-events: none;
    }
    #mobile-ide .ide-tree-icon { font-family: system-ui, sans-serif; }
    #mobile-ide .ide-tree-icon[data-nerd="true"] { font-family: var(--font-mono); font-size: 1rem; }
    .ide-tree-parent { position: relative; }
    .ide-tree-parent[data-has-children="true"]::after {
        content: ''; position: absolute; inset-inline-start: calc(var(--tree-column) + var(--tree-axis));
        inset-block: calc(50% + .48rem) 0; border-inline-start: 1px solid var(--tree-line); pointer-events: none;
    }
    .ide-tree-root { padding-inline-start: var(--tree-column); }
    .ide-tree-message { display: flex; gap: .4rem; align-items: center; min-height: 1.95rem; color: var(--text-muted); font-size: .78rem; }
    .ide-file-row input {
        accent-color: var(--brand-teal); flex: 0 0 auto; width: .9rem; height: .9rem; margin: 0 .4rem;
    }
    #mobile-ide .ide-file-row .ide-icon { flex-basis: 1.95rem; min-height: 1.95rem; }
    #mobile-ide .ide-file-link {
        flex: 1; min-width: 0; background: transparent; text-align: start; min-height: 1.95rem;
        white-space: nowrap; overflow: hidden; text-overflow: ellipsis; font-size: .85rem; padding-inline: .23rem;
    }
    #mobile-ide .ide-file-link[data-kind="folder"], #mobile-ide .ide-parent-folder { color: var(--brand-teal); }
    #mobile-ide .ide-ribbon-tabs { padding-block: 0; }
    #mobile-ide .ide-ribbon-tabs button { border-radius: 0; border-bottom: 2px solid transparent; }
    #mobile-ide .ide-ribbon-tabs button[aria-pressed="true"] { border-bottom-color: var(--brand-teal); background: transparent; }
    #mobile-ide .ide-ribbon-actions { background: var(--bg-surface); min-height: 2.7rem; }
    #mobile-ide .ide-ribbon-actions button:active { background: var(--bg-base); }
    .ide-buffer, .ide-run { flex: 1; min-width: 0; min-height: 0; }
    .ide-stack { flex: 1; position: relative; min-height: 0; overflow: hidden; background: var(--code-block-bg); }
    .ide-stack > pre, .ide-stack > textarea, .ide-line-gutter, .ide-source-diff {
        font: .84rem/1.52 var(--font-mono); letter-spacing: normal; tab-size: 4; text-align: start;
        white-space: pre; overflow-wrap: normal; word-break: normal;
    }
    .ide-stack > pre, .ide-stack > textarea {
        position: absolute; inset: 0 0 0 var(--ide-gutter); width: calc(100% - var(--ide-gutter)); height: 100%;
        box-sizing: border-box; padding: .6rem; margin: 0; border: 0; background: transparent; overflow: auto;
        resize: none; scrollbar-width: none; overscroll-behavior: contain; touch-action: pan-x pan-y;
    }
    .ide-stack > pre { pointer-events: none; }
    .ide-line-gutter {
        position: absolute; inset: 0 auto 0 0; width: var(--ide-gutter); padding: .6rem .5rem; pointer-events: none;
        color: var(--text-muted); text-align: end; border-inline-end: 1px solid var(--border-subtle);
    }
    .ide-stack pre code { display: inline; padding: 0; font: inherit; background: transparent; color: var(--text-main); }
    .ide-stack > textarea { color: transparent; caret-color: var(--text-main); outline: none; }
    #mobile-ide textarea, #mobile-ide input:not([type="checkbox"]) { user-select: text; -webkit-user-select: text; }
    .ide-stack > textarea::selection { background: color-mix(in srgb, var(--brand-teal) 34%, transparent); }
    .ide-stack[data-wrap="true"] .ide-line-gutter { display: none; }
    .ide-stack[data-wrap="true"] > textarea, .ide-stack[data-wrap="true"] > pre {
        left: 0; width: 100%; white-space: pre-wrap; overflow-wrap: anywhere;
    }
    .ide-status { flex-shrink: 0; padding: .35rem .65rem; text-align: end; color: var(--text-muted); font-size: .75rem; border-top: 1px solid var(--border-subtle); }
    .ide-csv { flex: 1; min-height: 0; display: flex; flex-direction: column; }
    .ide-formula { display: flex; gap: .4rem; align-items: center; padding: .4rem .6rem; border-bottom: 1px solid var(--border-subtle); }
    .ide-formula span { min-width: 3.4rem; text-align: center; white-space: nowrap; color: var(--brand-teal); font: .8rem var(--font-mono); }
    .ide-formula textarea {
        width: 100%; min-width: 0; resize: none; padding: .35rem .55rem; color: var(--text-main); background: var(--code-block-bg);
        border: 1px solid var(--border-subtle); border-radius: .3rem; font: .86rem/1.4 var(--font-mono);
    }
    .ide-formula textarea:focus { min-height: 3.4rem; }
    .ide-grid-viewport { flex: 1; min-height: 0; overflow: auto; touch-action: pan-x pan-y; overscroll-behavior: contain; background: var(--code-block-bg); }
    .ide-grid-surface { position: relative; isolation: isolate; min-width: 100%; min-height: 100%; }
    .ide-grid-tile {
        position: absolute; height: var(--ide-row); box-sizing: border-box; border-inline-end: 1px solid var(--border-subtle);
        border-block-end: 1px solid var(--border-subtle); padding: 0 .5rem; line-height: calc(var(--ide-row) - 1px);
        white-space: nowrap; overflow: hidden; text-overflow: ellipsis; font-size: .82rem; user-select: none;
    }
    .ide-grid-cell.is-range[class*="ide-change-"] {
        background: color-mix(in srgb, var(--ide-change) 26%, var(--code-block-bg));
    }
    .ide-grid-index { z-index: 2; background: var(--bg-surface); color: var(--text-muted); text-align: center; font-family: var(--font-mono); }
    .ide-grid-origin { z-index: 3; }
    .ide-grid-cell.is-range { background: color-mix(in srgb, var(--brand-teal) 12%, var(--code-block-bg)); }
    .ide-grid-cell.is-active { box-shadow: inset 0 0 0 1px var(--brand-teal); }
    .ide-range-handle { position: absolute; inset: auto 0 0 auto; width: 22px; height: 22px; touch-action: none; cursor: crosshair; }
    .ide-range-handle::after { content: ''; position: absolute; inset: auto 2px 2px auto; width: 10px; height: 10px; border-radius: 2px; background: var(--brand-teal); }
    .ide-diff { display: flex; flex-direction: column; flex: 1; min-height: 0; }
    .ide-source-diff, .ide-media { flex: 1; min-height: 0; overflow: auto; overscroll-behavior: contain; }
    .ide-media { padding: .6rem; }
    .ide-source-diff { background: var(--code-block-bg); user-select: text; -webkit-user-select: text; }
    .ide-source-diff-inner { min-width: 100%; width: max-content; padding-block: .6rem; }
    .ide-source-diff[data-wrap="true"] .ide-source-diff-inner { width: 100%; }
    .ide-source-diff-row { display: flex; min-height: 1.52em; }
    .ide-source-diff-row > span {
        position: sticky; inset-inline-start: 0; flex: 0 0 var(--ide-gutter); width: var(--ide-gutter);
        border-inline-end: 1px solid var(--border-subtle); color: var(--text-muted);
        background: var(--code-block-bg); padding-inline: .4rem; text-align: end; user-select: none;
    }
    .ide-source-diff-row > code { padding: 0 .6rem; font: inherit; border: 0; background: transparent; color: var(--text-main); }
    .ide-source-diff[data-wrap="true"] code { white-space: pre-wrap; overflow-wrap: anywhere; min-width: 0; }
    .ide-change-added { --ide-change: var(--brand-green); }
    .ide-change-removed { --ide-change: var(--brand-red); }
    .ide-change-added, .ide-change-removed {
        background: color-mix(in srgb, var(--ide-change) 16%, var(--code-block-bg));
    }
    .ide-source-diff-row[class*="ide-change-"] > span, .ide-grid-index[class*="ide-change-"] {
        background: color-mix(in srgb, var(--ide-change) 24%, var(--bg-surface)); color: var(--ide-change);
    }
    .ide-media > img { display: block; max-width: 100%; margin-inline: auto; }
    .ide-media > img:not([src]) { display: none; }
    .ide-media .chat-pdf { max-width: 100%; margin: 0 auto; }
    .ide-run-terminal { flex: 1; min-height: 0; padding: .35rem; background: var(--code-block-bg); }
    #ide-confirm, #ide-actions { position: absolute; inset: 0; display: grid; place-items: center; background: #0009; z-index: 8; }
    #ide-confirm > div, #ide-actions > div { width: min(92%, 26rem); padding: .85rem 1rem; background: var(--bg-surface); border-radius: .8rem; overflow-wrap: anywhere; }
    #ide-confirm p, #ide-actions h2 { margin-bottom: .6rem; }
    #ide-actions { align-items: end; }
    #ide-actions > div { margin-bottom: .45rem; max-height: 95%; overflow-y: auto; }
    #ide-actions h2 { font-size: 1rem; margin-top: .2rem; }
    #ide-actions-list button { display: block; width: 100%; text-align: start; min-height: 2.65rem; }
    #ide-confirm, #ide-actions {
        opacity: 1;
        transition: opacity 240ms cubic-bezier(.24,.74,.28,1), display 240ms allow-discrete;
    }
    #ide-confirm[hidden], #ide-actions[hidden] { opacity: 0; }
    #ide-confirm > div, #ide-actions > div {
        transform: translateY(0) scale(1);
        transition: transform 240ms cubic-bezier(.24,.74,.28,1);
    }
    #ide-confirm[hidden] > div, #ide-actions[hidden] > div { transform: translateY(12px) scale(.98); }
    @starting-style {
        #ide-confirm:not([hidden]), #ide-actions:not([hidden]) { opacity: 0; }
        #ide-confirm:not([hidden]) > div, #ide-actions:not([hidden]) > div { transform: translateY(12px) scale(.98); }
    }
    @media (prefers-reduced-motion: reduce) {
        #mobile-ide *, #mobile-ide *::before, #mobile-ide *::after { animation: none !important; transition: none !important; }
    }
`;

export const ideView = () => String.raw`
        const ideLabels = ${scriptTextMap('mobile_ide_')};
        let ideLimits = {};
        function ideLimit(key, fallback) {
            return (ideLimits[key] ?? fallback) || Infinity;
        }
        function showIDELimits(text) {
            ideRequest('ide_limits', { text }, msg => {
                if (!msg.ok) { showCommandOutput(ideLabels.limits, msg.error); return; }
                const display = (key, n) => !n ? 'unlimited' :
                    ['copy', 'file'].includes(key) ? n / 1024 + ' KiB' : String(n);
                const keys = msg.key ? [msg.key] : Object.keys(msg.limits);
                const lines = keys.map(key => key + ' = ' + display(key, msg.limits[key]) +
                    ' (' + display(key, msg.defaults[key]) + ')');
                showCommandOutput(ideLabels.limits, lines.join('\n') + '\n\n' + ideLabels.limits_usage);
            });
        }
        ${ideCSVCode}
        const ideRoot = document.getElementById('mobile-ide');
        const ideTabs = document.getElementById('ide-tabs');
        const ideBrowser = document.getElementById('ide-browser');
        const ideBuffers = document.getElementById('ide-buffers');
        const ideRuns = document.getElementById('ide-runs');
        const ideSettingsForm = document.getElementById('ide-run-settings');
        const ideDirectory = new Map();
        const ideFiles = new Map();
        const ideExecutions = new Map();
        const ideRequests = new Map();
        let ideWorkspace = '';
        let ideSuspended = false;
        let ideActive = null;
        let ideRequestSequence = 0;
        let ideConfirm = null;
        let ideRunners = null;
        let ideShowHidden = false;
        let ideClipboard = null;
        let ideTransferPending = false;
        const ideIcons = ${JSON.stringify(ideFileIcons)};
        ${ideGitView()}

        function ideNotice(text = '', error = false) {
            const box = document.getElementById('ide-message');
            box.textContent = text;
            box.dataset.error = String(error);
            box.hidden = !text;
        }

        function ideRequest(action, fields, respond) {
            const value = String(++ideRequestSequence);
            if (respond) ideRequests.set(value, respond);
            sendToBridge({ action, value, ...fields });
        }

        function receiveIDE(msg) {
            if (msg.ok && msg.limits) ideLimits = msg.limits;
            const respond = ideRequests.get(msg.value);
            ideRequests.delete(msg.value);
            if (respond) respond(msg);
            else if (!msg.ok && msg.code !== 'terminal_session_closed') ideNotice(msg.error, true);
        }

        function ideButton(parent, label, onClick) {
            const button = activityText(parent, label, 'button');
            button.type = 'button';
            button.onclick = onClick;
            return button;
        }

        function ideConfirmDiscard(text, action, label = ideLabels.discard) {
            document.getElementById('ide-confirm-yes').textContent = label;
            ideConfirm = action;
            document.getElementById('ide-confirm-text').textContent = text;
            document.getElementById('ide-confirm').hidden = false;
            document.getElementById('ide-confirm-no').focus();
        }

        function dismissIDEConfirm(confirm = false) {
            const action = ideConfirm;
            ideConfirm = null;
            document.getElementById('ide-confirm').hidden = true;
            if (confirm) action?.();
        }

        document.getElementById('ide-confirm-yes').onclick = () => dismissIDEConfirm(true);
        document.getElementById('ide-confirm-no').onclick = () => dismissIDEConfirm();

        function closeMobileIDE() {
            if (!ideRoot.hidden) {
                dismissIDEConfirm();
                dismissIDEActions();
                ideRoot.hidden = true;
                appWebView?.postMessage(JSON.stringify({ type: '_ide_visibility', visible: false }));
                document.activeElement?.blur();
                return true;
            }
            return false;
        }

        function ideParentPath(path) {
            return path.split('/').slice(0, -1).join('/') || '.';
        }

        function ideFolderName(path) {
            return path.split('/').filter(Boolean).at(-1) || '/';
        }

        function ideFileGlyph(name) {
            let suffix = name.toLowerCase();
            if (Object.hasOwn(ideIcons.names, suffix)) return ideIcons.names[suffix];
            for (let dot = suffix.indexOf('.'); dot >= 0; dot = suffix.indexOf('.')) {
                suffix = suffix.slice(dot + 1);
                if (Object.hasOwn(ideIcons.extensions, suffix)) return ideIcons.extensions[suffix];
            }
            return '';
        }

        function renderIDEFileIcon(icon) {
            const glyph = icon.dataset.ideGlyph;
            const available = typeof appearanceHasFileGlyph === 'function' && appearanceHasFileGlyph(glyph);
            icon.dataset.nerd = String(available);
            icon.textContent = available ? glyph : '📄';
        }

        function refreshIDEFileIcons() {
            for (const icon of ideBrowser.querySelectorAll('[data-ide-glyph]')) renderIDEFileIcon(icon);
        }

        function showIDEFolder() {
            const state = ideDirectory.get(ideWorkspace);
            if (!state) { openMobileIDE(''); return; }
            ++ideOpenSequence;
            document.activeElement?.blur();
            ideNotice();
            showIDEPanel(ideBrowser);
            renderIDEBrowser();
        }

        function handleIDEBack() {
            if (ideConfirm) dismissIDEConfirm();
            else if (!ideActions.hidden) dismissIDEActions();
            else if (!gitPanel.hidden) document.getElementById('ide-git-back').onclick();
            else if (ideBrowser.hidden) showIDEFolder();
            else if (!document.getElementById('ide-new-form').hidden) {
                document.getElementById('ide-new-form').hidden = true;
                document.activeElement?.blur();
                updateIDEBackLabel();
            } else {
                const path = ideDirectory.get(ideWorkspace)?.path;
                if (path && path !== '.') loadIDEPath(ideParentPath(path));
                else closeMobileIDE();
            }
        }

        function updateIDEWorkspace(workspace) {
            if (!workspace || workspace === ideWorkspace) return;
            closeIDEGit();
            ideSuspended = false;
            const previous = ideWorkspace;
            ideWorkspace = workspace;
            if (previous && !ideRoot.hidden) openMobileIDE('');
        }

        function updateIDEBackLabel() {
            const path = ideDirectory.get(ideWorkspace)?.path;
            const returnsToFolders = ideBrowser.hidden || (path && path !== '.') || !document.getElementById('ide-new-form').hidden;
            document.getElementById('ide-back-label').textContent = returnsToFolders ? ideLabels.back_folders : ideLabels.back_chat;
        }

        function revealIDE() {
            if (ideRoot.hidden) appWebView?.postMessage(JSON.stringify({ type: '_ide_visibility', visible: true }));
            ideRoot.hidden = false;
        }

        function showIDEPanel(panel) {
            // A pending file open can finish while chat is in front.
            if (!ideSuspended) revealIDE();
            [ideBrowser, ideBuffers, ideRuns, ideSettingsForm].forEach(node => { node.hidden = node !== panel; });
            updateIDEBackLabel();
        }

        function ideFileKey(workspace, path) { return JSON.stringify([workspace, path]); }

        function renderIDETabs() {
            const position = ideTabs.scrollLeft;
            ideTabs.replaceChildren();
            for (const tab of [...ideFiles.values(), ...ideExecutions.values()]) {
                if (tab.workspace !== ideWorkspace) continue;
                const group = activityText(ideTabs, '');
                const name = tab.path.split('/').pop();
                const title = tab.kind === 'run' ? formatMobileText(ideLabels.run_tab, { file: name }) : (tab.dirty ? '● ' : '') + name;
                const label = ideButton(group, title, () => activateIDETab(tab));
                label.setAttribute('role', 'tab');
                label.setAttribute('aria-selected', String(tab === ideActive));
                label.title = tab.path;
                group.dataset.active = String(tab === ideActive);
                if (tab === ideActive) group.className = 'ide-active-tab';
                const close = ideButton(group, '×', () => closeIDETab(tab));
                close.setAttribute('aria-label', formatMobileText(ideLabels.close_tab, { file: name }));
            }
            ideTabs.scrollLeft = position;
        }

        function activateIDETab(tab) {
            ++ideOpenSequence;
            ideActive = tab;
            ideNotice();
            const collection = tab.kind === 'run' ? ideExecutions : ideFiles;
            for (const item of collection.values()) item.node.hidden = item !== tab;
            showIDEPanel(tab.kind === 'run' ? ideRuns : ideBuffers);
            renderIDETabs();
            const selected = ideTabs.querySelector('.ide-active-tab');
            if (selected?.scrollIntoView) selected.scrollIntoView({ block: 'nearest', inline: 'nearest' });
            if (!ideRoot.hidden) fitIDETab(tab);
        }

        function fitIDETab(tab) {
            if (tab.mode === 'source') requestAnimationFrame(() => syncIDEEditorScroll(tab));
            if (tab.sheet && tab.mode === 'csv') requestAnimationFrame(() => tab.sheet.paint());
            if (tab.diffSheet && tab.mode === 'diff') requestAnimationFrame(() => tab.diffSheet?.sheet?.paint());
            if (tab.kind === 'run') requestAnimationFrame(() => { if (ideActive === tab && !ideRoot.hidden) tab.fit.fit(); });
        }

        let ideTabSwipe;
        ideTabs.addEventListener('touchstart', event => {
            if (event.touches.length !== 1 || !event.target.closest('.ide-active-tab [role="tab"]')) {
                ideTabSwipe = null;
                return;
            }
            const { clientX, clientY } = event.touches[0];
            ideTabSwipe = { clientX, clientY };
        }, { passive: true });
        ideTabs.addEventListener('touchend', event => {
            const start = ideTabSwipe;
            ideTabSwipe = null;
            if (!start || !ideActive) return;
            const { clientX, clientY } = event.changedTouches[0];
            const delta = clientX - start.clientX;
            if (Math.abs(delta) < 48 || Math.abs(delta) < Math.abs(clientY - start.clientY) * 1.5) return;
            const tabs = [...ideFiles.values(), ...ideExecutions.values()].filter(tab => tab.workspace === ideWorkspace);
            const next = tabs[tabs.indexOf(ideActive) - Math.sign(delta)];
            if (next) activateIDETab(next);
        }, { passive: true });
        ideTabs.addEventListener('touchcancel', () => { ideTabSwipe = null; }, { passive: true });

        function closeIDETab(tab) {
            if (tab.pending) return;
            if (tab.kind === 'file' && tab.dirty) {
                ideConfirmDiscard(ideLabels.unsaved, () => removeIDETab(tab));
                return;
            }
            removeIDETab(tab);
        }

        function removeIDETab(tab) {
            if (tab.kind === 'run') {
                if (tab.running) ideRequest('ide_stop', { session_id: tab.key }, () => {});
                tab.observer?.disconnect();
                tab.term.dispose();
                ideExecutions.delete(tab.key);
            } else {
                tab.resizeObserver?.disconnect();
                ideFiles.delete(tab.key);
            }
            tab.node.remove();
            if (ideActive === tab) {
                const next = [...ideFiles.values(), ...ideExecutions.values()].reverse().find(item => item.workspace === ideWorkspace);
                if (next) activateIDETab(next);
                else openMobileIDE(ideDirectory.get(ideWorkspace)?.path || '');
            } else renderIDETabs();
        }

        let ideOpenSequence = 0;
        function resumeMobileIDE() {
            if (!ideSuspended) return openMobileIDE('');
            closeModals();
            toggleDrawer(false);
            chatInput.blur();
            ideSuspended = false;
            revealIDE();
            if (!ideBrowser.hidden) renderIDEBrowser();
            else if (ideActive && ideSettingsForm.hidden) fitIDETab(ideActive);
        }

        function openMobileIDE(path = '', afterDirectory = null) {
            ideSuspended = false;
            closeModals();
            toggleDrawer(false);
            chatInput.blur();
            ideActive = null;
            showIDEPanel(ideBrowser);
            renderIDETabs();
            loadIDEPath(path, null, afterDirectory);
        }

        function loadIDEPath(path, replaceFile = null, afterDirectory = null) {
            const key = ideFileKey(ideWorkspace, path);
            if (!replaceFile && ideFiles.has(key)) { activateIDETab(ideFiles.get(key)); return; }
            const sequence = ++ideOpenSequence;
            const expectedWorkspace = ideWorkspace;
            ideNotice(ideLabels.loading);
            ideRequest('ide_open', { path, workspace: ideWorkspace }, msg => {
                if (expectedWorkspace !== ideWorkspace || sequence !== ideOpenSequence || (ideRoot.hidden && !ideSuspended)) return;
                if (!msg.ok) { ideNotice(msg.error, true); return; }
                ideWorkspace = msg.workspace;
                ideNotice();
                if (msg.directory) {
                    const previous = ideDirectory.get(msg.workspace);
                    const names = new Set(msg.items.map(item => msg.path === '.' ? item.name : msg.path + '/' + item.name));
                    const sameFolder = previous?.path === msg.path;
                    const marked = previous?.marked || new Set();
                    for (const path of marked) {
                        if (ideParentPath(path) === msg.path && !names.has(path)) marked.delete(path);
                    }
                    const state = {
                        path: msg.path, items: msg.items, marked,
                        expanded: sameFolder ? previous.expanded : new Set(),
                        children: sameFolder ? previous.children : new Map(),
                        loading: new Set(),
                        errors: new Map(),
                    };
                    ideDirectory.set(msg.workspace, state);
                    const list = document.getElementById('ide-file-list');
                    const position = previous?.path === msg.path ? list.scrollTop : 0;
                    if (previous?.path !== msg.path) document.getElementById('ide-filter').value = '';
                    showIDEPanel(ideBrowser);
                    renderIDEBrowser();
                    list.scrollTop = position;
                    for (const path of state.expanded) {
                        if (!state.children.has(path)) loadIDETreeBranch(state, path);
                    }
                    afterDirectory?.();
                } else {
                    const key = ideFileKey(msg.workspace, msg.path);
                    let file = ideFiles.get(key);
                    if (!file) file = msg.media_kind ? createIDEMedia(msg) : createIDEFile(msg);
                    else if (replaceFile) resetIDEFile(file, msg);
                    activateIDETab(file);
                }
            });
        }

        function refreshIDEFolder(afterDirectory) {
            const state = ideDirectory.get(ideWorkspace);
            if (!ideRoot.hidden && !ideBrowser.hidden && state) {
                state.children.clear();
                loadIDEPath(state.path, null, afterDirectory);
            }
        }

        const ideActions = document.getElementById('ide-actions');
        function dismissIDEActions() { ideActions.hidden = true; }
        ideActions.onclick = event => { if (event.target === ideActions) dismissIDEActions(); };

        function showIDEActions(title, actions) {
            document.getElementById('ide-actions-title').textContent = title;
            const list = document.getElementById('ide-actions-list');
            list.replaceChildren();
            for (const [label, action] of actions) {
                const button = ideButton(list, label, () => { dismissIDEActions(); action?.(); });
                button.disabled = !action;
            }
            ideButton(list, ideLabels.close, dismissIDEActions);
            ideActions.hidden = false;
        }

        function shareIDEPath(path, args) {
            ideNotice();
            ideRequest('ide_share', { path, args, workspace: ideWorkspace }, msg => {
                if (!msg.ok) ideNotice(msg.error, true);
            });
        }

        function compressIDEPaths(path, args) {
            const workspace = ideWorkspace;
            ideRequest('ide_zip', { path, args, workspace }, msg => {
                if (workspace !== ideWorkspace || ideRoot.hidden) return;
                const showResult = () => ideNotice(msg.ok ? formatMobileText(ideLabels.zip_created, { filename: msg.filename }) : msg.error, !msg.ok);
                if (msg.ok && !ideBrowser.hidden) refreshIDEFolder(showResult);
                else showResult();
            });
        }

        function stageIDESelection(operation, state) {
            const paths = [...state.marked].filter(path => {
                for (let parent = ideParentPath(path); parent !== '.'; parent = ideParentPath(parent)) {
                    if (state.marked.has(parent)) return false;
                }
                return true;
            });
            ideClipboard = { workspace: ideWorkspace, operation, paths };
            ideNotice(operation === 'cut' ? ideLabels.cut_marked : ideLabels.copy_marked);
        }

        function pasteIDEClipboard(directory) {
            if (ideTransferPending || ideClipboard?.workspace !== ideWorkspace) return;
            const clipboard = ideClipboard;
            const { workspace, operation, paths } = clipboard;
            ideTransferPending = true;
            ideNotice(ideLabels.transferring);
            ideRequest('ide_paste', { workspace, operation, path: directory, args: paths }, msg => {
                ideTransferPending = false;
                const completed = msg.completed || [];
                const current = ideDirectory.get(workspace);
                if (operation === 'cut' && completed.length) {
                    const movedSource = path => completed.find(source => path === source || path.startsWith(source + '/'));
                    for (const path of current?.marked || []) if (movedSource(path)) current.marked.delete(path);
                    for (const path of current?.expanded || []) if (movedSource(path)) current.expanded.delete(path);
                    for (const tab of [...ideFiles.values()]) {
                        if (tab.workspace !== workspace) continue;
                        const source = movedSource(tab.path);
                        if (!source) continue;
                        const name = source.split('/').pop();
                        const newPath = (directory === '.' ? name : directory + '/' + name) + tab.path.slice(source.length);
                        if (newPath === tab.path) continue;
                        ideFiles.delete(tab.key);
                        if (tab.kind === 'media') {
                            tab.node.remove();
                            const replacement = createIDEMedia({ workspace, path: newPath, media_kind: tab.mediaKind });
                            if (ideActive === tab) activateIDETab(replacement);
                            else replacement.node.hidden = true;
                        } else {
                            tab.path = newPath;
                            tab.key = ideFileKey(workspace, newPath);
                            tab.editor.setAttribute('aria-label', formatMobileText(ideLabels.edit_file, { file: newPath }));
                            ideFiles.set(tab.key, tab);
                        }
                    }
                }
                if (clipboard === ideClipboard && (operation === 'cut' || !msg.ok) && completed.length) {
                    const remaining = paths.filter(path => !completed.includes(path));
                    ideClipboard = remaining.length ? { ...clipboard, paths: remaining } : null;
                }
                if (workspace !== ideWorkspace || ideRoot.hidden) return;
                const showResult = () => ideNotice(msg.ok ? ideLabels.transfer_done : completed.length
                    ? formatMobileText(ideLabels.transfer_partial, { count: completed.length, error: msg.error })
                    : msg.error, !msg.ok);
                if (completed.length && !ideBrowser.hidden) refreshIDEFolder(showResult);
                else showResult();
                renderIDETabs();
            });
        }

        function deleteIDEPath(path) {
            const workspace = ideWorkspace;
            const affected = () => [...ideFiles.values()].filter(tab => tab.workspace === workspace &&
                (tab.path === path || tab.path.startsWith(path + '/')));
            const dirty = affected().some(tab => tab.dirty);
            ideConfirmDiscard(formatMobileText(dirty ? ideLabels.delete_dirty : ideLabels.delete_confirm, { file: path }), () => {
                ideRequest('ide_delete', { path, workspace }, msg => {
                    if (workspace !== ideWorkspace) return;
                    if (!msg.ok) { ideNotice(msg.error, true); return; }
                    for (const tab of affected()) {
                        if (tab.dirty) continue;
                        if (ideActive === tab) ideActive = null;
                        tab.resizeObserver?.disconnect();
                        ideFiles.delete(tab.key);
                        tab.node.remove();
                    }
                    const state = ideDirectory.get(workspace);
                    if (state) {
                        const belongsToDeleted = item => item === path || item.startsWith(path + '/');
                        for (const marked of state.marked) if (belongsToDeleted(marked)) state.marked.delete(marked);
                        for (const expanded of state.expanded) if (belongsToDeleted(expanded)) state.expanded.delete(expanded);
                        for (const folder of state.children.keys()) if (belongsToDeleted(folder)) state.children.delete(folder);
                        const parent = ideParentPath(path);
                        if (state.children.has(parent)) {
                            state.children.set(parent, state.children.get(parent).filter(item => item.name !== path.split('/').pop()));
                        }
                    }
                    openMobileIDE(state?.path || '');
                });
            }, ideLabels.delete);
        }

        function attachIDEPaths(paths) {
            closeMobileIDE();
            for (const path of paths) {
                const tag = '&' + path.replace(/ /g, '\\ ');
                if (!chatInput.value.includes(tag)) chatInput.value = chatInput.value.trimEnd() + ' ' + tag + ' ';
            }
            adjustTextareaHeight();
            chatInput.focus();
        }

        function copyIDEText(text, limited = false) {
            const value = String(++ideRequestSequence);
            ideRequests.set(value, msg => {
                ideNotice(msg.ok ? (limited ? ideLabels.copied_limited : ideLabels.copied) : msg.error, !msg.ok);
            });
            appWebView?.postMessage(JSON.stringify({ type: '_ide_clipboard', value, text }));
        }

        function readIDEClipboard(respond) {
            const value = String(++ideRequestSequence);
            ideRequests.set(value, msg => {
                if (msg.ok) respond(msg.text);
                else ideNotice(msg.error, true);
            });
            appWebView?.postMessage(JSON.stringify({ type: '_ide_clipboard', value }));
        }

        function copyIDEPaths(paths) {
            const workspace = ideWorkspace;
            ideRequest('ide_copy', { workspace, args: paths }, msg => {
                if (ideRoot.hidden || workspace !== ideWorkspace) return;
                if (!msg.ok) { ideNotice(msg.error, true); return; }
                copyIDEText(msg.text, msg.limited);
            });
        }

        function openIDEFileActions(path, directory, inEditor = false) {
            const actions = [[directory ? ideLabels.share_folder : ideLabels.share, () => shareIDEPath(path)]];
            actions.push([ideLabels.compress_zip, () => compressIDEPaths(path)]);
            if (!inEditor) actions.unshift([ideLabels.open, () => loadIDEPath(path)]);
            if (directory && !inEditor) {
                const state = ideDirectory.get(ideWorkspace);
                const label = state.expanded.has(path) ? ideLabels.collapse_folder : ideLabels.expand_folder;
                actions.unshift([formatMobileText(label, { file: path.split('/').pop() }), () => toggleIDEFolder(state, path)]);
            }
            if (!directory) actions.push([ideLabels.attach, () => attachIDEPaths([path])]);
            if (!inEditor) actions.push([ideLabels.copy_ready_button, () => copyIDEPaths([path])]);
            actions.push([ideLabels.copy_path, () => copyIDEText(path)]);
            actions.push([ideLabels.delete, () => deleteIDEPath(path)]);
            showIDEActions(path.split('/').pop(), actions);
        }

        function createIDEMedia(msg) {
            const node = activityText(ideBuffers, '');
            node.className = 'ide-buffer';
            const tab = { kind: 'media', node, key: ideFileKey(msg.workspace, msg.path), path: msg.path, workspace: msg.workspace, mediaKind: msg.media_kind };
            ideFiles.set(tab.key, tab);
            const toolbar = activityText(node, '');
            toolbar.className = 'ide-toolbar ide-ribbon-actions';
            ideButton(toolbar, ideLabels.share, () => shareIDEPath(tab.path));
            ideButton(toolbar, ideLabels.delete, () => deleteIDEPath(tab.path));
            const viewer = activityText(node, '');
            viewer.className = 'ide-media';
            if (msg.media_kind === 'pdf') attachChatPDF(viewer, tab.path, tab.workspace);
            else {
                const image = document.createElement('img');
                image.alt = tab.path.split('/').pop();
                viewer.appendChild(image);
                const notice = activityText(viewer, ideLabels.loading);
                requestChatMedia(tab.path, 'image', 0, tab.workspace).then(message => message?.data).then(data => {
                    if (!data) { notice.textContent = ideLabels.preview_failed; return; }
                    image.onerror = () => { notice.hidden = false; notice.textContent = ideLabels.preview_failed; };
                    image.src = data;
                    notice.hidden = true;
                });
            }
            return tab;
        }

        function loadIDETreeBranch(state, path) {
            if (state.loading.has(path)) return;
            const workspace = ideWorkspace;
            state.errors.delete(path);
            state.loading.add(path);
            ideRequest('ide_open', { path, workspace }, msg => {
                if (ideDirectory.get(workspace) !== state) return;
                state.loading.delete(path);
                if (msg.ok && msg.directory) state.children.set(path, msg.items);
                else state.errors.set(path, msg.error || ideLabels.file_missing);
                if (!ideBrowser.hidden && !ideRoot.hidden && ideWorkspace === workspace) renderIDEBrowser();
            });
        }

        function toggleIDEFolder(state, path) {
            if (state.expanded.has(path)) state.expanded.delete(path);
            else {
                state.expanded.add(path);
                loadIDETreeBranch(state, path);
            }
            renderIDEBrowser();
        }

        function renderIDEBrowser() {
            const state = ideDirectory.get(ideWorkspace);
            if (!state) return;
            ideActive = null;
            renderIDETabs();
            const crumbs = document.getElementById('ide-breadcrumb');
            crumbs.replaceChildren();
            const rootName = ideFolderName(ideWorkspace);
            ideButton(crumbs, rootName, () => loadIDEPath('.'));
            if (state.path !== '.') {
                const parts = state.path.split('/');
                parts.forEach((part, index) => ideButton(crumbs, part, () => loadIDEPath(parts.slice(0, index + 1).join('/'))));
            }
            crumbs.lastElementChild?.setAttribute('aria-current', 'location');
            crumbs.scrollLeft = crumbs.scrollWidth;
            const list = document.getElementById('ide-file-list');
            const position = list.scrollTop;
            list.replaceChildren();
            let parentRow;
            if (state.path !== '.' || ideWorkspace !== '/') {
                parentRow = activityText(list, '');
                parentRow.className = 'ide-file-row ide-tree-parent';
                const icon = activityText(parentRow, '↰', 'span');
                icon.className = 'ide-tree-icon ide-parent-icon';
                icon.setAttribute('aria-hidden', 'true');
                const parent = ideParentPath(state.path);
                const workspaceParent = ideWorkspace.slice(0, ideWorkspace.lastIndexOf('/')) || '/';
                const parentName = parent === '.' ? (state.path === '.' ? ideFolderName(workspaceParent) : rootName) : ideFolderName(parent);
                const up = ideButton(parentRow, '../  ' + parentName, () => state.path === '.' ? sendToBridge({ action: 'set_directory', path: '..' }) : loadIDEPath(parent));
                up.className = 'ide-file-link ide-parent-folder';
                up.setAttribute('aria-label', ideLabels.parent_folder);
            }
            const filter = document.getElementById('ide-filter').value.toLowerCase();
            function hasMatch(item, path) {
                if (!ideShowHidden && item.name.startsWith('.')) return false;
                return !filter || item.name.toLowerCase().includes(filter) ||
                    (state.expanded.has(path) && state.children.get(path)?.some(child => hasMatch(child, path + '/' + child.name)));
            }

            function addTreeGuides(row, ancestry, last) {
                const guides = activityText(row, '');
                guides.className = 'ide-tree-guides';
                guides.setAttribute('aria-hidden', 'true');
                for (const kind of [...ancestry.slice(-7), last ? 'end' : 'joint']) {
                    const guide = activityText(guides, '', 'span');
                    guide.className = 'ide-tree-guide';
                    guide.dataset.kind = kind;
                }
            }

            let rowIndex = 0;
            function renderBranch(parent, items, directory, ancestry, hasGuides) {
                const visible = items
                    .map(item => ({ item, path: directory === '.' ? item.name : directory + '/' + item.name }))
                    .filter(({ item, path }) => hasMatch(item, path));
                for (const [index, { item, path }] of visible.entries()) {
                    const row = activityText(parent, '');
                    row.className = 'ide-file-row';
                    row.dataset.stripe = String(rowIndex++ % 2 === 1);
                    const last = index === visible.length - 1;
                    if (hasGuides) addTreeGuides(row, ancestry, last);
                    const expanded = state.expanded.has(path);
                    let icon;
                    if (item.is_dir) {
                        icon = ideButton(row, '', () => toggleIDEFolder(state, path));
                        icon.setAttribute('aria-expanded', String(expanded));
                        icon.setAttribute('aria-label', formatMobileText(expanded ? ideLabels.collapse_folder : ideLabels.expand_folder, { file: item.name }));
                    } else {
                        icon = activityText(row, '', 'span');
                        icon.setAttribute('aria-hidden', 'true');
                    }
                    icon.className = 'ide-tree-icon';
                    if (item.is_dir) icon.textContent = expanded ? '📂' : '📁';
                    else {
                        icon.dataset.ideGlyph = ideFileGlyph(item.name);
                        renderIDEFileIcon(icon);
                    }

                    const button = ideButton(row, item.name + (item.is_dir ? '/' : ''), () => loadIDEPath(path));
                    if (item.is_dir) {
                        const toggle = icon.onclick;
                        for (const target of [icon, button]) {
                            let timer, held = false;
                            target.onpointerdown = event => {
                                if (!event.isPrimary || event.button !== 0) return;
                                held = false;
                                timer = setTimeout(() => { held = true; loadIDEPath(path); }, 480);
                            };
                            target.onpointercancel = target.onpointerleave = target.onpointerup = () => clearTimeout(timer);
                            target.oncontextmenu = event => event.preventDefault();
                            target.onclick = () => { if (!held) toggle(); held = false; };
                        }
                    }
                    button.className = 'ide-file-link';
                    button.dataset.kind = item.is_dir ? 'folder' : 'file';
                    const mark = document.createElement('input');
                    mark.type = 'checkbox';
                    mark.checked = state.marked.has(path);
                    mark.setAttribute('aria-label', formatMobileText(ideLabels.mark, { file: path }));
                    mark.onchange = () => {
                        if (mark.checked) state.marked.add(path); else state.marked.delete(path);
                        document.getElementById('ide-selection').hidden = state.marked.size === 0;
                    };
                    row.appendChild(mark);
                    const menu = ideButton(row, '⋯', () => openIDEFileActions(path, item.is_dir));
                    menu.className = 'ide-icon';
                    menu.setAttribute('aria-label', formatMobileText(ideLabels.file_actions, { file: item.name }));
                    if (item.is_dir && expanded) {
                        const branch = activityText(parent, '');
                        const children = state.children.get(path);
                        const childAncestry = hasGuides ? [...ancestry, last ? 'space' : 'stem'] : ancestry;
                        if (children?.length) renderBranch(branch, children, path, childAncestry, true);
                        if (!branch.childElementCount) {
                            const status = activityText(branch, '');
                            status.className = 'ide-file-row ide-tree-message';
                            status.dataset.stripe = String(rowIndex++ % 2 === 1);
                            addTreeGuides(status, childAncestry, true);
                            activityText(status, state.loading.has(path) ? ideLabels.loading : state.errors.get(path) || ideLabels.empty, 'span');
                        }
                    }
                }
            }
            const root = activityText(list, '');
            if (parentRow) root.className = 'ide-tree-root';
            renderBranch(root, state.items, state.path, [], !!parentRow);
            if (parentRow) parentRow.dataset.hasChildren = String(root.childElementCount > 0);
            if (!root.childElementCount) activityText(list, ideLabels.empty);
            list.scrollTop = position;
            document.getElementById('ide-selection').hidden = state.marked.size === 0;
        }

        document.getElementById('ide-title').onclick = () => {
            if (closeMobileIDE()) ideSuspended = true;
        };
        document.getElementById('ide-back').onclick = handleIDEBack;
        document.getElementById('ide-files').onclick = showIDEFolder;
        document.getElementById('ide-filter').oninput = renderIDEBrowser;
        document.getElementById('ide-workspace-actions').onclick = () => {
            const state = ideDirectory.get(ideWorkspace);
            const marked = state?.marked?.size || 0;
            showIDEActions(ideLabels.workspace_actions, [
                [gitLabel('title'), openIDEGit],
                ...(marked ? [
                    [ideLabels.share_selected, () => marked === 1 ? shareIDEPath([...state.marked][0]) : shareIDEPath('.', [...state.marked])],
                    [ideLabels.compress_zip, () => compressIDEPaths(state.path, [...state.marked])],
                ] : []),
                [ideLabels.cut_files, marked && !ideTransferPending ? () => stageIDESelection('cut', state) : null],
                [ideLabels.copy_files, marked && !ideTransferPending ? () => stageIDESelection('copy', state) : null],
                [ideLabels.paste, !ideTransferPending && state && ideClipboard?.workspace === ideWorkspace ? () => pasteIDEClipboard(state.path) : null],
                [ideShowHidden ? ideLabels.hide_hidden : ideLabels.show_hidden, () => {
                    ideShowHidden = !ideShowHidden;
                    const state = ideDirectory.get(ideWorkspace);
                    if (!ideShowHidden && state) {
                        for (const path of state.marked) {
                            if (path.split('/').some(part => part.startsWith('.'))) state.marked.delete(path);
                        }
                    }
                    renderIDEBrowser();
                }],
                [ideLabels.refresh, refreshIDEFolder],
                [ideLabels.clear_exports, () => ideRequest('ide_clear_exports', { workspace: ideWorkspace }, msg => {
                    ideNotice(msg.ok ? formatMobileText(ideLabels.exports_cleared, { count: msg.count }) : msg.error, !msg.ok);
                })],
            ]);
        };
        const ideNewForm = document.getElementById('ide-new-form');
        const ideNewName = document.getElementById('ide-new-name');
        function openIDENewEntry(kind = 'file') {
            if (ideRoot.hidden || !ideDirectory.has(ideWorkspace)) {
                openMobileIDE(ideDirectory.get(ideWorkspace)?.path || '', () => openIDENewEntry(kind));
                return;
            }
            if (ideBrowser.hidden) showIDEFolder();
            const label = kind === 'folder' ? ideLabels.new_folder : ${scriptText('ide_new_file_placeholder')};
            if (ideNewForm.dataset.kind !== kind) ideNewName.value = '';
            ideNewForm.dataset.kind = kind;
            ideNewName.placeholder = label;
            ideNewName.setAttribute('aria-label', label);
            ideNewForm.hidden = false;
            updateIDEBackLabel();
            ideNewName.focus();
        }
        document.getElementById('ide-new').onclick = () => openIDENewEntry();
        document.getElementById('ide-new-cancel').onclick = () => {
            ideNewForm.hidden = true;
            updateIDEBackLabel();
        };
        ideNewForm.onsubmit = event => {
            event.preventDefault();
            const name = ideNewName.value;
            const folder = ideNewForm.dataset.kind === 'folder';
            const directory = ideDirectory.get(ideWorkspace)?.path || '.';
            if (!name.trim() || name === '.' || name === '..' || name.includes('/') || name.includes('\\')) {
                ideNotice(folder ? ideLabels.invalid_folder : ideLabels.invalid_new, true);
                return;
            }
            const path = directory === '.' ? name : directory + '/' + name;
            const workspace = ideWorkspace;
            const fields = folder ? { workspace, path } : { workspace, path, text: '', revision: '' };
            ideRequest(folder ? 'ide_mkdir' : 'ide_save', fields, msg => {
                if (workspace !== ideWorkspace) return;
                if (!msg.ok) { ideNotice(msg.error, true); return; }
                ideNewName.value = '';
                ideNewForm.hidden = true;
                updateIDEBackLabel();
                if (folder) refreshIDEFolder();
                else activateIDETab(createIDEFile({ ...msg, text: '' }));
            });
        };
        document.getElementById('ide-unmark').onclick = () => {
            ideDirectory.get(ideWorkspace).marked.clear();
            renderIDEBrowser();
        };
        document.getElementById('ide-attach').onclick = () => {
            const selected = ideDirectory.get(ideWorkspace)?.marked;
            if (selected?.size) attachIDEPaths(selected);
        };
        document.getElementById('ide-copy').onclick = () => {
            const selected = ideDirectory.get(ideWorkspace)?.marked;
            if (selected?.size) copyIDEPaths([...selected].sort());
        };

        const ideLanguageAliases = {
            py: 'python', pyw: 'python', rs: 'rust', rb: 'ruby', sh: 'bash', zsh: 'bash', fish: 'bash',
            h: 'c', cc: 'cpp', cxx: 'cpp', hpp: 'cpp', mjs: 'javascript', cjs: 'javascript',
            js: 'javascript', jsx: 'javascript', ts: 'typescript', tsx: 'typescript',
            yml: 'yaml', htm: 'xml', html: 'xml', svg: 'xml', md: 'markdown', cs: 'csharp',
            kt: 'kotlin', kts: 'kotlin', f90: 'fortran', ps1: 'powershell', bat: 'dos', cmd: 'dos',
        };

        function ideSyntax(path) {
            const name = path.split('/').pop().toLowerCase();
            if (name === 'makefile' || name === 'dockerfile') return name;
            if (name === 'cmakelists.txt') return 'cmake';
            const extension = name.includes('.') ? name.split('.').pop() : '';
            return ideLanguageAliases[extension] || extension;
        }

        function renderIDESyntax(code, source, language) {
            try {
                if (source.length <= ideLimit('highlight_chars', 160000) && language && window.hljs?.getLanguage(language)) {
                    code.innerHTML = window.hljs.highlight(source, { language, ignoreIllegals: true }).value;
                } else code.textContent = source;
            } catch (_) { code.textContent = source; }
        }

        function syncIDEHighlight(buffer) {
            if (!buffer.stack || buffer.stack.hidden) return;
            renderIDESyntax(buffer.highlight, buffer.editor.value, buffer.syntax.value);
            buffer.highlight.appendChild(document.createTextNode('\n'));
            syncIDEEditorScroll(buffer);
        }

        function syncIDEEditorScroll(buffer) {
            buffer.preview.scrollTop = buffer.editor.scrollTop;
            buffer.preview.scrollLeft = buffer.editor.scrollLeft;
            const lineHeight = parseFloat(getComputedStyle(buffer.editor).lineHeight) || 21;
            const first = Math.floor(buffer.editor.scrollTop / lineHeight);
            const count = Math.ceil(buffer.editor.clientHeight / lineHeight) + 1;
            buffer.gutter.textContent = Array.from({ length: count }, (_, index) =>
                first + index < buffer.lineCount ? first + index + 1 : '').join('\n');
            buffer.gutter.style.transform = 'translateY(' + -(buffer.editor.scrollTop % lineHeight) + 'px)';
        }

        function syncIDEEditorStatus(file) {
            const before = file.editor.value.slice(0, file.editor.selectionStart || 0);
            const row = before.split('\n').length;
            const col = before.length - before.lastIndexOf('\n');
            file.status.textContent = formatMobileText(ideLabels.caret_position, { row, column: col });
        }

        function setIDEDraft(file, text, editorHasValue = false) {
            file.draft = text;
            file.lineCount = text.split('\n').length;
            if (!editorHasValue) file.editor.value = text;
            const dirty = file.draft !== file.saved;
            if (dirty !== file.dirty) {
                file.dirty = dirty;
                renderIDETabs();
            }
        }

        function resetIDEFile(file, msg) {
            file.revision = msg.revision;
            file.language = msg.language;
            file.lineEnding = msg.text.includes('\r\n') ? '\r\n' : '\n';
            file.saved = msg.text.replace(/\r\n/g, '\n');
            file.opened = file.saved;
            file.externalText = null;
            file.externalRevision = null;
            file.csv = null;
            file.csvUndo = [];
            file.csvRedo = [];
            file.sheetSelection = null;
            setIDEDraft(file, file.saved);
            if (file.mode === 'csv') showIDEFileMode(file, 'csv');
            else showIDEFileMode(file, 'source');
        }

        function createIDERibbon(node) {
            const ribbon = activityText(node, '');
            ribbon.className = 'ide-ribbon';
            const tabs = activityText(ribbon, '');
            tabs.className = 'ide-toolbar ide-ribbon-tabs';
            const panels = [];
            function addSection(label) {
                const panel = activityText(ribbon, '');
                panel.className = 'ide-toolbar ide-ribbon-actions';
                panel.hidden = panels.length > 0;
                const tab = ideButton(tabs, label, () => {
                    for (const entry of panels) {
                        entry.panel.hidden = entry.panel !== panel;
                        entry.tab.setAttribute('aria-pressed', String(entry.panel === panel));
                    }
                });
                tab.setAttribute('aria-pressed', String(!panel.hidden));
                panels.push({ panel, tab });
                return panel;
            }
            return { ribbon, addSection };
        }

        function createIDEFile(msg) {
            const node = activityText(ideBuffers, '');
            node.className = 'ide-buffer';
            const file = { kind: 'file', node, key: ideFileKey(msg.workspace, msg.path), path: msg.path, workspace: msg.workspace,
                mode: 'source', dirty: false, pending: false };
            ideFiles.set(file.key, file);
            const { ribbon, addSection } = createIDERibbon(node);
            file.editorRibbon = ribbon;
            const home = addSection(ideLabels.home);
            const edit = addSection(ideLabels.edit);
            const view = addSection(ideLabels.view);
            const execute = addSection(ideLabels.run);
            const save = ideButton(home, ideLabels.save, () => saveIDEFileDraft(file));
            const run = ideButton(execute, ideLabels.run, () => saveIDEFileDraft(file, true));
            file.actions = [save, run];
            ideButton(execute, ideLabels.settings, () => openIDERunSettings(file.language));
            ideButton(home, ideLabels.reload, () => {
                const reload = () => loadIDEPath(file.path, file);
                if (file.dirty) ideConfirmDiscard(ideLabels.unsaved, reload);
                else reload();
            });
            ideButton(home, ideLabels.workspace_actions, () => openIDEFileActions(file.path, false, true));
            ideButton(edit, ideLabels.find, () => {
                file.search.hidden = !file.search.hidden;
                if (!file.search.hidden) file.needle.focus();
            });
            ideButton(edit, ideLabels.go_line, () => { file.jump.hidden = !file.jump.hidden; if (!file.jump.hidden) file.lineInput.focus(); });
            ideButton(edit, ideLabels.select_all, () => { showIDEFileMode(file, 'source'); file.editor.focus(); file.editor.select(); });
            ideButton(edit, ideLabels.copy_ready_button, () => {
                const text = file.draft.slice(file.editor.selectionStart, file.editor.selectionEnd);
                if (text) copyIDEText(text);
            });
            const wrap = ideButton(view, ideLabels.wrap, () => {
                const active = file.stack.dataset.wrap !== 'true';
                file.stack.dataset.wrap = String(active);
                file.editor.setAttribute('wrap', active ? 'soft' : 'off');
                wrap.setAttribute('aria-pressed', String(active));
                if (file.mode === 'diff') renderIDEFileDiff(file);
                else syncIDEEditorScroll(file);
            });
            wrap.setAttribute('aria-pressed', 'false');
            const diff = ideButton(view, ideLabels.changes, () => showIDEFileMode(file, file.mode === 'diff' ? file.diffReturn : 'diff'));
            diff.setAttribute('aria-pressed', 'false');
            file.diffButton = diff;
            if (/\.csv$/i.test(file.path)) {
                file.csvButton = ideButton(home, ideLabels.csv, () => showIDEFileMode(file, file.mode === 'csv' ? 'source' : 'csv'));
            }
            const syntax = activityText(view, '', 'select');
            syntax.className = 'form-control';
            syntax.setAttribute('aria-label', ideLabels.highlight);
            syntax.add(new Option(ideLabels.plain, ''));
            for (const name of (window.hljs?.listLanguages() || []).sort()) syntax.add(new Option(window.hljs.getLanguage(name)?.name || name, name));
            const initial = window.hljs?.getLanguage(ideSyntax(file.path));
            syntax.value = initial ? Array.from(syntax.options).find(option => window.hljs.getLanguage(option.value) === initial)?.value || '' : '';
            syntax.onchange = () => file.mode === 'diff' ? renderIDEFileDiff(file) : syncIDEHighlight(file);
            file.syntax = syntax;

            createIDESearch(file);
            const stack = activityText(node, '');
            stack.className = 'ide-stack';
            const gutter = activityText(stack, '');
            gutter.className = 'ide-line-gutter';
            gutter.setAttribute('aria-hidden', 'true');
            const preview = activityText(stack, '', 'pre');
            preview.setAttribute('aria-hidden', 'true');
            const highlight = activityText(preview, '', 'code');
            highlight.className = 'hljs';
            const editor = activityText(stack, '', 'textarea');
            editor.setAttribute('aria-label', formatMobileText(ideLabels.edit_file, { file: file.path }));
            for (const [key, value] of Object.entries({ wrap: 'off', spellcheck: 'false', autocapitalize: 'off', autocomplete: 'off', autocorrect: 'off' })) {
                editor.setAttribute(key, value);
            }
            const status = activityText(node, '');
            status.className = 'ide-status';
            Object.assign(file, { stack, preview, highlight, editor, gutter, status });
            file.diff = activityText(node, '');
            file.diff.className = 'ide-diff';
            file.grid = activityText(node, '');
            file.grid.className = 'ide-csv';
            if (typeof ResizeObserver === 'function') {
                file.resizeObserver = new ResizeObserver(() => {
                    if (file.mode === 'source') syncIDEEditorScroll(file);
                    if (file.mode === 'csv') file.sheet?.paint();
                    if (file.mode === 'diff') file.diffSheet?.sheet?.paint();
                });
                file.resizeObserver.observe(stack);
                file.resizeObserver.observe(file.grid);
                file.resizeObserver.observe(file.diff);
            }
            editor.onscroll = () => syncIDEEditorScroll(file);
            editor.onselect = editor.onkeyup = editor.onclick = () => syncIDEEditorStatus(file);
            editor.oninput = () => {
                file.csv = null;
                file.sheetSelection = null;
                setIDEDraft(file, editor.value, true);
                syncIDEEditorScroll(file);
                syncIDEEditorStatus(file);
                clearTimeout(file.highlightTimer);
                file.highlightTimer = setTimeout(() => syncIDEHighlight(file), 36);
            };
            editor.onkeydown = event => {
                if ((event.ctrlKey || event.metaKey) && ['s', 'f', 'r', 'g'].includes(event.key.toLowerCase())) {
                    event.preventDefault();
                    if (event.key.toLowerCase() === 's') saveIDEFileDraft(file);
                    if (event.key.toLowerCase() === 'r') saveIDEFileDraft(file, true);
                    if (event.key.toLowerCase() === 'f') { file.search.hidden = false; file.needle.focus(); }
                    if (event.key.toLowerCase() === 'g') { file.jump.hidden = false; file.lineInput.focus(); }
                } else if (event.key === 'Tab' && !event.shiftKey) {
                    event.preventDefault();
                    editor.setRangeText('    ', editor.selectionStart, editor.selectionEnd, 'end');
                    editor.oninput();
                }
            };
            resetIDEFile(file, msg);
            if (file.csvButton && parseCSV(file.draft)) showIDEFileMode(file, 'csv');
            return file;
        }

        function createIDESearch(file) {
            const search = activityText(file.node, '', 'form');
            search.className = 'ide-toolbar';
            search.hidden = true;
            const needle = activityText(search, '', 'input');
            needle.className = 'form-control';
            needle.placeholder = ideLabels.search_text;
            needle.setAttribute('aria-label', ideLabels.search_text);
            const replacement = activityText(search, '', 'input');
            replacement.className = 'form-control';
            replacement.placeholder = ideLabels.replace_text;
            replacement.setAttribute('aria-label', ideLabels.replace_text);
            ideButton(search, ideLabels.previous, () => ideFind(file, true));
            ideButton(search, ideLabels.next, () => ideFind(file));
            ideButton(search, ideLabels.replace, () => {
                if (!needle.value) return;
                if (file.mode === 'csv') {
                    const { row, col } = file.sheetSelection;
                    const selected = file.csv.rows[row]?.[col];
                    if (selected?.includes(needle.value)) {
                        editIDECsvStructure(file, () => { file.csv.rows[row][col] = selected.replace(needle.value, () => replacement.value); });
                    } else ideFind(file);
                    return;
                }
                const { editor } = file;
                if (editor.value.slice(editor.selectionStart, editor.selectionEnd) !== needle.value && !ideFind(file)) return;
                editor.setRangeText(replacement.value, editor.selectionStart, editor.selectionEnd, 'end');
                editor.oninput();
            });
            ideButton(search, ideLabels.replace_all, () => {
                if (!needle.value) return;
                if (file.mode === 'csv') {
                    editIDECsvStructure(file, () => {
                        for (const row of file.csv.rows) {
                            for (let col = 0; col < row.length; col++) row[col] = row[col].split(needle.value).join(replacement.value);
                        }
                    });
                    return;
                }
                showIDEFileMode(file, 'source');
                setIDEDraft(file, file.draft.split(needle.value).join(replacement.value));
                file.editor.oninput();
            });
            ideButton(search, ideLabels.close, () => { search.hidden = true; });
            search.onsubmit = event => { event.preventDefault(); ideFind(file); };

            const jump = activityText(file.node, '', 'form');
            jump.className = 'ide-toolbar';
            jump.hidden = true;
            const lineInput = activityText(jump, '', 'input');
            lineInput.type = 'number';
            lineInput.className = 'form-control';
            lineInput.min = 1;
            lineInput.required = true;
            lineInput.placeholder = ideLabels.go_line;
            lineInput.setAttribute('aria-label', ideLabels.go_line);
            const go = activityText(jump, ideLabels.go_line, 'button');
            go.type = 'submit';
            ideButton(jump, ideLabels.close, () => { jump.hidden = true; });
            jump.onsubmit = event => {
                event.preventDefault();
                const lines = file.draft.split('\n');
                const index = Math.max(0, Math.min(lines.length - 1, lineInput.valueAsNumber - 1));
                const offset = index ? lines.slice(0, index).join('\n').length + 1 : 0;
                showIDEFileMode(file, 'source');
                selectIDEText(file, offset, offset);
            };
            Object.assign(file, { search, jump, lineInput, needle });
        }

        function selectIDEText(file, start, end) {
            file.editor.focus();
            file.editor.setSelectionRange(start, end);
            const before = file.editor.value.slice(0, start);
            const row = before.split('\n').length - 1;
            const lineHeight = parseFloat(getComputedStyle(file.editor).lineHeight);
            file.editor.scrollTop = Math.max(0, row * lineHeight - file.editor.clientHeight / 3);
            if (file.stack.dataset.wrap !== 'true') {
                const context = document.createElement('canvas').getContext('2d');
                if (context) {
                    context.font = getComputedStyle(file.editor).font;
                    const segment = before.slice(before.lastIndexOf('\n') + 1).replaceAll('\t', '    ');
                    file.editor.scrollLeft = Math.max(0, context.measureText(segment).width - file.editor.clientWidth / 3);
                }
            }
            syncIDEEditorStatus(file);
            syncIDEEditorScroll(file);
        }

        function ideFind(file, backwards = false) {
            const query = file.needle.value;
            if (!query) return false;
            if (file.mode === 'csv') {
                const matches = [];
                file.csv.rows.forEach((row, index) => row.forEach((cell, col) => {
                    if (cell.includes(query)) matches.push({ row: index, col });
                }));
                const { row, col } = file.sheetSelection;
                const match = backwards
                    ? matches.findLast(item => item.row < row || (item.row === row && item.col < col)) || matches.at(-1)
                    : matches.find(item => item.row > row || (item.row === row && item.col > col)) || matches[0];
                if (!match) { ideNotice(ideLabels.no_match); return false; }
                ideNotice();
                file.sheet.select(match.row, match.col, false, true);
                return true;
            }
            showIDEFileMode(file, 'source');
            const { editor } = file;
            let match;
            if (backwards) {
                match = editor.selectionStart > 0 ? editor.value.lastIndexOf(query, editor.selectionStart - 1) : -1;
                if (match < 0) match = editor.value.lastIndexOf(query);
            } else {
                match = editor.value.indexOf(query, editor.selectionEnd);
                if (match < 0) match = editor.value.indexOf(query);
            }
            if (match < 0) { ideNotice(ideLabels.no_match); return false; }
            ideNotice();
            selectIDEText(file, match, match + query.length);
            return true;
        }

        function showIDEFileMode(file, mode) {
            if (mode === 'csv') {
                file.csv ||= parseCSV(file.draft);
                if (!file.csv) { ideNotice(ideLabels.csv_invalid, true); return; }
                if (file.csv.rows.length > ideLimit('csv_rows', 10000) || ideCSVColumns(file.csv.rows) > ideLimit('csv_columns', 500)) {
                    ideNotice(ideLabels.csv_large, true);
                    return;
                }
                renderIDEGrid(file);
            }
            if (mode === 'diff' && file.mode !== 'diff') file.diffReturn = file.mode;
            file.mode = mode;
            file.editorRibbon.hidden = mode === 'csv' || (mode === 'diff' && file.diffReturn === 'csv');
            file.stack.hidden = mode !== 'source';
            file.grid.hidden = mode !== 'csv';
            if (mode !== 'source') file.jump.hidden = true;
            if (mode === 'diff') file.search.hidden = true;
            file.diff.hidden = mode !== 'diff';
            file.syntax.hidden = mode === 'csv';
            file.csvButton?.setAttribute('aria-pressed', String(mode === 'csv'));
            file.diffButton.setAttribute('aria-pressed', String(mode === 'diff'));
            file.status.hidden = mode !== 'source';
            if (mode === 'source') {
                syncIDEHighlight(file);
                syncIDEEditorStatus(file);
            }
            if (mode === 'csv') requestAnimationFrame(() => file.sheet?.paint());
            if (mode === 'diff') renderIDEFileDiff(file);
        }

        function ideChangeClass(sign) {
            return sign === '+' ? 'ide-change-added' : sign === '-' ? 'ide-change-removed' : '';
        }

        function renderIDEFileDiff(file) {
            const before = file.externalText ?? file.opened;
            if (file.draft.length + before.length > ideLimit('diff_chars', 160000)) {
                file.diff.replaceChildren();
                file.diffSheet = null;
                file.editorRibbon.hidden = false;
                activityText(file.diff, ideLabels.diff_large);
            } else if (file.diffReturn === 'csv') {
                const older = parseCSV(before), newer = parseCSV(file.draft);
                if (!older || !newer) {
                    file.diffReturn = 'source';
                    file.editorRibbon.hidden = false;
                    renderIDEFileDiff(file);
                    return;
                }
                const edits = diffRows(older.rows.map(row => JSON.stringify(row)), newer.rows.map(row => JSON.stringify(row)));
                if (!file.diffSheet) {
                    file.diff.replaceChildren();
                    file.diffSheet = {
                        grid: file.diff, csv: {}, diffRows: [],
                        exitDiff: () => showIDEFileMode(file, file.diffReturn),
                    };
                }
                const sheet = file.diffSheet;
                sheet.csv.rows = edits.map(([sign, old, next]) => sign === '-' ? older.rows[old - 1] : newer.rows[next - 1]);
                sheet.diffRows = edits;
                renderIDEGrid(sheet);
            } else {
                const position = file.diffSource ? [file.diffSource.scrollLeft, file.diffSource.scrollTop] : [0, 0];
                file.diff.replaceChildren();
                file.diffSheet = null;
                const surface = activityText(file.diff, '');
                file.diffSource = surface;
                surface.className = 'ide-source-diff';
                surface.dataset.wrap = file.stack.dataset.wrap || 'false';
                const content = activityText(surface, '');
                content.className = 'ide-source-diff-inner';
                for (const [sign, old, next, text] of diffRows(before, file.draft)) {
                    const row = activityText(content, '');
                    row.className = 'ide-source-diff-row ' + ideChangeClass(sign);
                    activityText(row, (sign === '-' ? '−' : sign) + (next || old), 'span');
                    const code = activityText(row, '', 'code');
                    code.className = 'hljs';
                    renderIDESyntax(code, text, file.syntax.value);
                }
                [surface.scrollLeft, surface.scrollTop] = position;
            }
            const empty = before === file.draft;
            if (empty) ideNotice(ideLabels.no_changes);
        }

        // Even six-byte JSON escapes fit the bridge's 24 MiB line budget.
        function sendIDEFile(fields, text, done) {
            const chunk = 2 * 1024 * 1024;
            if (text.length <= chunk) return ideRequest('ide_save', { ...fields, text }, done);
            const session_id = Date.now() + '-' + (++ideRequestSequence);
            let start = 0, page = 0;
            function sendPart() {
                let end = Math.min(text.length, start + chunk);
                if (end < text.length && /[\uD800-\uDBFF]/.test(text[end - 1])) end--;
                const operation = end === text.length ? 'finish' : 'more';
                ideRequest('ide_save_part', {
                    ...fields, session_id, page: page++, operation, text: text.slice(start, end)
                }, msg => {
                    if (!msg.ok || operation === 'finish') return done(msg);
                    start = end;
                    sendPart();
                });
            }
            sendPart();
        }

        function saveIDEFileDraft(file, run = false) {
            if (file.pending) return;
            if (!file.dirty) { if (run) startIDEExecution(file); return; }
            const draft = file.draft;
            const text = file.lineEnding === '\r\n' ? draft.replace(/\n/g, '\r\n') : draft;
            file.pending = true;
            file.actions.forEach(button => { button.disabled = true; });
            ideNotice(ideLabels.saving);
            sendIDEFile({ workspace: file.workspace, path: file.path, revision: file.revision }, text, msg => {
                file.pending = false;
                file.actions.forEach(button => { button.disabled = false; });
                if (!msg.ok) { if (ideActive === file) ideNotice(msg.error, true); return; }
                file.saved = draft;
                file.revision = msg.revision;
                file.externalText = null;
                file.externalRevision = null;
                file.language = msg.language;
                file.dirty = file.draft !== draft;
                renderIDETabs();
                if (ideActive === file) ideNotice(file.dirty ? ideLabels.changed_during_save : ideLabels.saved);
                if (run && !file.dirty && ideActive === file) startIDEExecution(file);
            });
        }

        setInterval(() => {
            const file = ideActive;
            if (ideRoot.hidden || document.hidden || file?.kind !== 'file' || file.node.parentElement !== ideBuffers ||
                ideBuffers.hidden || file.pending || file.checkingDisk || file.workspace !== ideWorkspace) return;
            file.checkingDisk = true;
            const checkedRevision = file.revision;
            ideRequest('ide_open', {workspace: file.workspace, path: file.path}, msg => {
                file.checkingDisk = false;
                if (ideActive !== file || ideRoot.hidden || ideBuffers.hidden || file.pending || file.revision !== checkedRevision) return;
                if (!msg.ok || msg.directory) {
                    if (!file.missingOnDisk) ideNotice(ideLabels.file_missing, true);
                    file.missingOnDisk = true;
                    return;
                }
                file.missingOnDisk = false;
                if (msg.revision === file.revision) {
                    file.externalText = null;
                    file.externalRevision = null;
                } else if (msg.revision !== file.externalRevision) {
                    file.externalText = msg.text.replace(/\r\n/g, '\n');
                    file.externalRevision = msg.revision;
                    if (file.mode === 'diff') showIDEFileMode(file, 'diff');
                    ideNotice(ideLabels.disk_changed, true);
                }
            });
        }, 3500);

        function startIDEExecution(file) {
            if (!file.language) { ideNotice(ideLabels.no_runner, true); return; }
            if (!window.Terminal || !window.FitAddon) { ideNotice(ideLabels.run_failed, true); return; }
            if (ideExecutions.size >= ideLimit('tabs', 12)) { ideNotice(ideLabels.tab_limit, true); return; }
            const key = 'ide-' + Date.now() + '-' + (++ideRequestSequence);
            const node = activityText(ideRuns, '');
            node.className = 'ide-run';
            const toolbar = activityText(node, '');
            toolbar.className = 'ide-toolbar';
            const tab = { kind: 'run', node, key, workspace: file.workspace, path: file.path,
                starting: true, running: false, stopped: false };
            ideExecutions.set(key, tab);
            ideButton(toolbar, ideLabels.editor, () => {
                const editor = ideFiles.get(file.key);
                if (editor) activateIDETab(editor);
                else openMobileIDE(file.path);
            });
            tab.stop = ideButton(toolbar, ideLabels.stop, () => {
                tab.stopped = true;
                tab.stop.disabled = true;
                ideRequest('ide_stop', { session_id: key }, msg => {
                    if (!msg.ok && msg.code !== 'terminal_session_closed') ideNotice(msg.error, true);
                });
            });
            tab.stop.disabled = true;
            ideButton(toolbar, ideLabels.rerun, () => {
                const editor = ideFiles.get(file.key);
                if (!editor) { openMobileIDE(file.path); return; }
                activateIDETab(editor);
                saveIDEFileDraft(editor, true);
            });
            const signal = activityText(toolbar, ideLabels.starting, 'span');
            signal.setAttribute('role', 'status');
            tab.signal = signal;
            const terminalNode = activityText(node, '');
            terminalNode.className = 'ide-run-terminal';
            tab.term = new window.Terminal({
                fontFamily: activeCodeFont, fontSize: 13, scrollback: 3000, cursorBlink: true,
                theme: appearanceTerminalTheme(),
            });
            tab.fit = new window.FitAddon.FitAddon();
            tab.term.loadAddon(tab.fit);
            tab.term.options.linkHandler = { activate() {} };
            const write = text => {
                if (!tab.running) return;
                const chars = Array.from(text);
                for (let i = 0; i < chars.length; i += 8192) {
                    ideRequest('ide_write', { session_id: key, text: chars.slice(i, i + 8192).join('') });
                }
            };
            tab.term.onData(write);
            tab.term.onBinary(data => {
                if (tab.running) ideRequest('ide_write', { session_id: key, data: btoa(data) });
            });
            tab.term.onResize(({ cols, rows }) => {
                if (tab.running && cols >= 2 && rows >= 2 && cols <= 500 && rows <= 300) {
                    ideRequest('ide_resize', { session_id: key, cols, rows });
                }
            });
            ideButton(toolbar, ideLabels.interrupt, () => { write('\x03'); tab.term.focus(); });
            ideButton(toolbar, ideLabels.eof, () => { write('\x04'); tab.term.focus(); });
            ideButton(toolbar, ideLabels.clear, () => tab.term.clear());
            activateIDETab(tab);
            tab.term.open(terminalNode);
            tab.observer = new ResizeObserver(() => {
                if (ideActive === tab && !ideRoot.hidden && !ideRuns.hidden && terminalNode.clientWidth && terminalNode.clientHeight) tab.fit.fit();
            });
            tab.observer.observe(terminalNode);
            tab.fit.fit();
            ideNotice();
            tab.pending = true;
            ideRequest('ide_run', {
                session_id: key, path: file.path, workspace: file.workspace, revision: file.revision,
                cols: Math.min(500, Math.max(2, tab.term.cols)), rows: Math.min(300, Math.max(2, tab.term.rows)),
            }, msg => {
                tab.pending = false;
                if (!msg.ok) {
                    tab.starting = tab.running = false;
                    tab.stop.disabled = true;
                    signal.textContent = msg.error;
                }
            });
        }

        function receiveIDETerminal(msg) {
            if (!msg.session_id?.startsWith('ide-')) return false;
            const tab = ideExecutions.get(msg.session_id);
            if (!tab) return true;
            if (msg.type === 'terminal_started') {
                tab.starting = false;
                tab.running = true;
                tab.stop.disabled = false;
                tab.signal.textContent = ideLabels.running;
            } else if (msg.type === 'terminal_output') {
                try { tab.term.write(Uint8Array.from(atob(msg.data), character => character.charCodeAt(0))); }
                catch (_) {}
            } else if (msg.type === 'terminal_exited') {
                tab.running = false;
                tab.stop.disabled = true;
                tab.signal.textContent = tab.stopped ? ideLabels.stopped : msg.ok ? ideLabels.finished : ideLabels.exit_unsuccessful;
            }
            return true;
        }

        const ideRunLanguage = document.getElementById('ide-run-language');
        const ideExecutable = document.getElementById('ide-executable');
        const ideFlags = document.getElementById('ide-flags');
        function showIDERunner(language) {
            const runner = ideRunners?.[language];
            if (!runner) return;
            ideExecutable.value = runner.executable;
            ideFlags.value = runner.flags;
        }
        ideRunLanguage.onchange = () => showIDERunner(ideRunLanguage.value);

        function setIDERunners(runners, selected) {
            ideRunners = runners;
            const languages = Object.keys(ideRunners).sort();
            ideRunLanguage.replaceChildren(...languages.map(language => new Option(language, language)));
            ideRunLanguage.value = languages.includes(selected) ? selected : languages[0];
            showIDERunner(ideRunLanguage.value);
        }

        function openIDERunSettings(language = '', focusExecutable = false) {
            ideSuspended = false;
            const selected = (language || ideActive?.language || ideRunLanguage.value).trim().toLowerCase();
            ++ideOpenSequence;
            closeModals();
            toggleDrawer(false);
            showIDEPanel(ideSettingsForm);
            ideNotice();
            ideRequest('ide_get_settings', {}, msg => {
                if (ideSettingsForm.hidden || (ideRoot.hidden && !ideSuspended)) return;
                if (!msg.ok) { ideNotice(msg.error, true); return; }
                setIDERunners(msg.runners, selected);
                if (focusExecutable && !ideRoot.hidden) ideExecutable.focus();
            });
        }

        let requestingIDERunners = false;
        function ideRunnerSuggestions(prefix, argument) {
            if (!ideRunners && !requestingIDERunners) {
                requestingIDERunners = true;
                ideRequest('ide_get_settings', {}, msg => {
                    requestingIDERunners = false;
                    if (!msg.ok) return;
                    ideRunners = msg.runners;
                    if (chatInput.value.trimStart().startsWith('/runsettings ')) renderSuggestions(slashSuggestions(chatInput.value));
                });
            }
            return choices(prefix, argument, Object.keys(ideRunners || {}).sort().map(language => [language, '']));
        }

        function saveIDERunner(reset = false) {
            const name = ideRunLanguage.value;
            if (!name) return;
            ideRequest('ide_save_settings', { name, operation: reset ? 'reset' : '',
                settings: { executable: ideExecutable.value, flags: ideFlags.value } }, msg => {
                if (!msg.ok) { ideNotice(msg.error, true); return; }
                setIDERunners(msg.runners, name);
                ideNotice(ideLabels.settings_saved);
            });
        }

        document.getElementById('ide-settings').onclick = () => openIDERunSettings();
        document.getElementById('ide-reset-runner').onclick = () => saveIDERunner(true);
        document.getElementById('ide-close-settings').onclick = () => {
            if (ideActive) activateIDETab(ideActive);
            else openMobileIDE(ideDirectory.get(ideWorkspace)?.path || '');
        };
        ideSettingsForm.onsubmit = event => { event.preventDefault(); saveIDERunner(); };

        ideRoot.addEventListener('keydown', event => {
            if (event.key === 'Escape') {
                event.preventDefault();
                handleIDEBack();
            } else if ((event.ctrlKey || event.metaKey) && event.key === 'Tab') {
                const tabs = [...ideFiles.values(), ...ideExecutions.values()].filter(tab => tab.workspace === ideWorkspace);
                if (!tabs.length) return;
                event.preventDefault();
                const active = tabs.indexOf(ideActive);
                const delta = event.shiftKey ? -1 : 1;
                activateIDETab(tabs[active < 0 ? 0 : (active + delta + tabs.length) % tabs.length]);
            }
        });
`;
