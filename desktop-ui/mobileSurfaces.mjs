export const mobileSurfaces = `
        .tool-activity, .tool-collection, #terminal-panel {
            min-width: 0; flex-shrink: 0; width: 100%;
        }
        #terminal-panel {
            display: flex; flex-direction: column; gap: 10px;
            overflow: hidden; background: var(--bg-surface); color: var(--text-main);
            border: 1px solid var(--border-subtle); border-radius: 14px; padding: 10px;
        }
        #terminal-panel[hidden], #terminal-panel [hidden], #turn-queue[hidden] { display: none; }
        #app-main.terminal-mode > #chat-container, #app-main.terminal-mode > #input-dock { display: none; }
        #app-main.terminal-mode > header { mask-image: none; -webkit-mask-image: none; background: var(--bg-base); }
        #terminal-panel.terminal-expanded {
            flex: 1; min-height: 0; width: auto; margin: 0 8px 8px; border-radius: 14px;
        }
        .terminal-heading { display: flex; align-items: flex-start; justify-content: space-between; gap: 8px; }
        .terminal-heading > div:first-child { min-width: 0; }
        .terminal-heading strong { font-size: .9rem; }
        #terminal-location { display: block; font: .71rem var(--font-mono); color: var(--text-muted); overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
        #terminal-status { font-size: .75rem; color: var(--text-muted); overflow-wrap: anywhere; }
        #terminal-status:empty { display: none; }
        #terminal-screen {
            padding: 6px 4px 2px; height: clamp(145px, 37dvh, 315px);
            min-width: 0; min-height: 0; background: var(--code-block-bg); border-radius: 8px;
        }
        .terminal-expanded #terminal-screen { flex: 1; height: auto; }
        .terminal-controls { display: flex; flex-wrap: wrap; gap: 5px; }
        .terminal-controls button {
            color: var(--text-main); background: var(--bg-card); border: 1px solid var(--border-subtle);
            min-height: 34px; padding: 5px 8px; border-radius: 7px;
            font: 600 .72rem var(--font-sans); white-space: nowrap;
        }
        .terminal-controls button:disabled { opacity: .45; }
        .terminal-controls button[aria-pressed="true"] { background: var(--brand-primary); color: var(--theme-on-primary); }
        .terminal-controls button[data-terminal-key] { font-family: var(--font-mono); }
        .terminal-controls .terminal-destructive { color: var(--brand-red); }
        #terminal-changes:not(:empty) { max-height: 28%; overflow: auto; }

        .tool-activity, .tool-collection {
            margin: 0; max-width: var(--message-width, 100%); min-width: min(100%, 16rem);
            color: var(--text-muted); font: .75rem/1.45 var(--font-mono);
        }
        #chat-container > :is(.tool-activity, .tool-collection) + :is(.tool-activity, .tool-collection) { margin-block-start: -8px; }
        #chat-container:is([data-alignment="both_right"], [data-alignment="agents_right"]) > :is(.tool-activity, .tool-collection) { align-self: flex-end; }
        .tool-collection-entries { padding-inline-start: 1.35em; }
        .tool-collection-entries > .tool-activity { min-width: 0; max-width: 100%; }
        .tool-collection[data-level="compact"] > .tool-collection-entries > .tool-activity[data-level="compact"] > .tool-heading {
            display: none;
        }
        .tool-collection[data-level="compact"][data-tool="search_web"] > .tool-collection-entries {
            display: none;
        }
        .tool-activity[data-level="compact"][data-terminal-output="true"] .tool-changes { display: none; }
        .tool-call-number { flex: none; font-variant-numeric: tabular-nums; color: var(--text-dim); }
        .tool-collection-summary { min-width: 0; color: var(--text-main); }

        .response-timing { margin:.35rem .25rem 0; color:var(--text-muted); font: .75rem/1.45 var(--font-mono); }
        .research-panel { display:none; margin:.45em 0 .6em; font: .82rem/1.4 var(--font-mono); }
        .tool-activity:is([data-state="running"], [data-state="waiting"]) .research-panel { display:block; }
        .research-heading { font-weight:600; }
        .research-worker {
            display:grid; grid-template-columns:minmax(0,1fr) minmax(0,max-content); align-items:center;
            gap:.18em .7em; padding:.45em 0; border-bottom:1px solid var(--border-subtle);
        }
        .research-task { overflow:hidden; white-space:nowrap; text-overflow:ellipsis; }
        .research-phase, .research-detail { color:var(--text-muted); overflow-wrap:anywhere; }
        .research-task, .research-heading { color:var(--text-main); }
        .research-budget { font-size:.9em; font-variant-numeric:tabular-nums; }
        .research-worker progress { width:100%; min-width:0; height:.6em; accent-color:var(--activity-accent); }
        .research-worker[data-phase="complete"] progress { accent-color:var(--brand-green); }
        .research-detail { grid-column:1/-1; overflow-wrap:anywhere; }
        .research-detail:empty, .tool-activity[data-level="compact"] .research-detail { display:none; }
        .tool-activity:not([data-level="compact"]) .research-task { white-space:normal; overflow-wrap:anywhere; }
        .dispatch-workers { display:none; }
        .tool-activity:is([data-state="running"], [data-state="waiting"]) .dispatch-workers {
            display:flex; flex-wrap:wrap; gap:.4em; padding:.2em 0 .2em 1.4em;
        }
        .dispatch-worker-done { color: var(--brand-green); }
        .dispatch-spinner { width:.75em; height:.75em; border:2px solid var(--border-subtle);
            border-top-color:var(--activity-accent); border-radius:50%; animation:dispatch-spin .75s linear infinite; }
        @keyframes dispatch-spin { to { transform:rotate(1turn); } }
        @media (prefers-reduced-motion: reduce) { .dispatch-spinner { animation:none; } }
        .tool-heading {
            position: relative; display: flex; align-items: baseline; gap: .35em;
            width: 100%; min-height: 30px; padding: 4px 0;
            border: 0; background: transparent; color: inherit;
            text-align: start; font: inherit; cursor: pointer;
            user-select: none; -webkit-touch-callout: none;
        }
        .tool-heading:focus-visible { outline: 1px solid var(--brand-teal); outline-offset: 3px; }
        .tool-agent, .tool-name, .tool-collection-summary, .tool-params, .tool-output-line,
        .tool-activity[data-level="preview"] .diff-line code {
            overflow: hidden; text-overflow: ellipsis; white-space: pre;
        }
        .tool-agent { color: var(--activity-accent, var(--brand-teal)); flex-shrink: 0; max-width: 25%; }
        .tool-name { color: var(--text-main); flex-shrink: 0; max-width: 40%; }
        .tool-params { min-width: 0; }
        .tool-timer, .provider-timer-badge { flex: none; color: var(--text-muted); font-variant-numeric: tabular-nums; }
        .tool-timer:empty { display: none; }
        .tool-timer[data-countdown="true"], .provider-timer-badge { color: var(--brand-yellow); }
        #provider-timers { margin-bottom: 5px; font-size: .77rem; color: var(--text-muted); }
        #provider-timers > div { display: flex; gap: .5em; align-items: baseline; overflow-wrap: anywhere; }
        .provider-timer-badge { font-family: var(--font-mono); }
        .tool-params-track { display: inline-block; min-width: max-content; }
        .tool-activity[data-level="full"] .tool-params-track {
            display: inline; min-width: 0;
        }
        @media (prefers-reduced-motion: reduce) {
            .tool-params-track { display: inline; min-width: 0; transform: none !important; }
        }
        .tool-tail {
            color: var(--text-main); white-space: pre; overflow-x: auto; scrollbar-width: none;
        }
        .tool-params:empty, .tool-tail:empty,
        .tool-activity:not([data-level="compact"]) .tool-tail { display: none; }
        .tool-arrow { color: var(--text-dim); }
        .tool-icon { flex: none; width: 1em; text-align: center; color: var(--brand-teal); }
        :is(.tool-activity, .tool-collection)[data-state="success"] .tool-icon { color: var(--brand-green); }
        :is(.tool-activity, .tool-collection)[data-state="error"] .tool-icon, .tool-exit-error { color: var(--brand-red); }
        .tool-activity[data-state="waiting"] .tool-icon,
        .tool-activity[data-state="paused"] .tool-icon { color: var(--brand-yellow); }
        .tool-activity[data-state="interrupted"] .tool-icon { color: var(--text-dim); }
        .tool-activity[data-state="running"] .tool-icon,
        .tool-activity[data-state="waiting"] .tool-icon { animation: tool-pulse 850ms ease-in-out infinite alternate; }
        @keyframes tool-pulse { to { opacity: .3; transform: scale(.76); } }
        @media (prefers-reduced-motion: reduce) { .tool-activity .tool-heading .tool-icon { animation: none; } }
        .tool-status-caption {
            position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%);
        }
        .tool-body {
            position: relative; margin-inline-start: .44em; padding-inline-start: 1.25em;
            padding-bottom: 2px; overflow-wrap: anywhere;
        }
        .tool-body::before {
            content: ''; position: absolute; inset-inline-start: 0; top: 0; bottom: .64em;
            width: .75em; border-inline-start: 1px solid var(--border-subtle);
            border-bottom: 1px solid var(--border-subtle); border-end-start-radius: .25em;
        }
        .tool-body:not(:has(> :not(:empty))),
        .tool-activity[data-level="compact"] .tool-body:not(:has(.tool-diff-summary, .tool-tail:not(:empty), .tool-media:not(:empty), .tool-search-outcome:not(:empty))),
        .tool-activity[data-level="compact"] :is(.tool-detail, .tool-diff .diff-lines),
        .tool-activity[data-level="preview"] .tool-body:not(:has(> :not(.tool-full-only, :empty))),
        .tool-activity:not([data-level="full"]) .tool-full-only,
        .tool-activity[data-level="full"] .tool-preview-only { display: none; }
        .tool-full-params { margin-bottom: .25em; }
        .tool-youtube-viewport {
            display: block; width: min(100%, 640px); min-height: 200px; aspect-ratio: 16 / 9;
            position: relative; margin-block: .35rem;
        }
        .tool-youtube-player { display: block; width: 100%; height: 100%; position: absolute; inset: 0; border: 0; }
        .tool-activity-status { color: var(--text-muted); }
        .tool-more-lines { color: var(--text-dim); font-style: italic; }
        .tool-output-line[data-line]::before {
            content: attr(data-line) ' │ '; color: var(--text-dim); white-space: pre;
        }
        .tool-output-full, .terminal-prompt pre {
            margin: 0; white-space: pre-wrap; overflow-wrap: anywhere; font: inherit;
        }
        .tool-diff .diff-lines { margin: 0; max-height: none; overflow: visible; }
        .tool-diff .diff-line { grid-template-columns: 2em 2em 1em minmax(0, 1fr); }
        .tool-diff-summary { display: flex; align-items: baseline; color: var(--text-main); }
        .tool-diff-path { min-width: 0; }
        .tool-diff-summary .diff-stats { flex: none; white-space: nowrap; }
        .tool-worker-reports > div + div { margin-top: .5em; }
        .diff-file {
            margin-top: 6px; padding: 6px; border: 1px solid var(--border-subtle); border-radius: 7px;
        }
        .terminal-prompt { margin-inline-start: 1.5em; padding-top: 4px; }
        .terminal-prompt button { margin: 4px 4px 0 0; }
        .diff-file summary { padding: 2px 4px; font: .76rem var(--font-mono); cursor: pointer; }
        .diff-stats { font: .72rem var(--font-mono); font-variant-numeric: tabular-nums; margin-left: 8px; }
        .diff-lines { margin-top: 4px; overflow: auto; max-height: 18rem; font: .74rem/1.55 var(--font-mono); }
        .diff-line { display: grid; grid-template-columns: 2.7em 2.7em 1.4em minmax(0, 1fr); }
        .diff-line > * { padding: 0 4px; }
        .diff-line code { white-space: pre-wrap; overflow-wrap: anywhere; font: inherit; }
        .diff-line .diff-number { color: var(--text-dim); text-align: right; user-select: none; }
        .diff-line[data-kind="+"] { background: var(--theme-insert-bg); }
        .diff-line[data-kind="-"] { background: var(--theme-delete-bg); }
        .diff-line[data-kind="+"] .diff-sign, .diff-added { color: var(--brand-green); }
        .diff-line[data-kind="-"] .diff-sign, .diff-removed { color: var(--brand-red); }

        #inner-life-modal .modal-dialog { width: min(94vw, 540px); }
        .affect-heading { display: flex; align-items: center; gap: 9px; }
        .affect-heading svg { width: 23px; height: 23px; color: var(--brand-teal); flex-shrink: 0; }
        .affect-overview {
            --affect-color: var(--brand-teal);
            padding: 13px; border-radius: 12px; margin-bottom: 12px;
            background: color-mix(in srgb, var(--affect-color) 11%, var(--bg-card));
            border: 1px solid color-mix(in srgb, var(--affect-color) 35%, var(--border-subtle));
        }
        .affect-overview h3 { font-size: 1.2rem; margin: 0 0 4px; }
        .affect-overview p, .affect-section p, .affect-record small, .affect-empty { font-size: .78rem; color: var(--text-muted); }
        .affect-section { margin: 0 0 14px; }
        .affect-section h3 { font-size: .87rem; margin: 0 0 5px; }
        .affect-axis { padding: 6px 4px; border-top: 1px solid var(--border-subtle); }
        .affect-axis > summary { display: grid; grid-template-columns: minmax(0, 1.4fr) minmax(40px, 1fr) 3em; align-items: center; gap: 7px; font-size: .78rem; cursor: pointer; }
        .affect-axis summary::-webkit-details-marker { display: none; }
        .affect-axis meter { width: 100%; height: 8px; }
        .affect-axis meter::-webkit-meter-bar { background: var(--bg-card); border: 0; }
        .affect-axis meter::-webkit-meter-optimum-value { background: var(--brand-teal); }
        .axis-value { font: .72rem var(--font-mono); text-align: right; }
        .affect-dormant { color: var(--text-muted); font-size: .76rem; padding: 5px 2px; }
        .affect-record { border-left: 2px solid var(--border-subtle); padding: 6px 8px; margin-top: 5px; }
        .affect-record p { color: var(--text-main); }

        #chat-notice {
            position: absolute; top: 57px; left: 12px; right: 12px; z-index: 400;
            padding: 9px 12px; border-radius: 9px; background: var(--bg-card);
            color: var(--text-main); border: 1px solid var(--border-subtle); font-size: .82rem;
        }
        #chat-notice[hidden] { display: none; }
        #command-language-options { display: grid; gap: 6px; }
        #command-output-content { white-space: pre-wrap; overflow-wrap: anywhere; }
        .suggestion-item.suggestion-hint { cursor: default; color: var(--text-muted); }
        .command-row { display: grid; grid-template-columns: minmax(96px, 1fr) 1.5fr; gap: 8px; text-align: left; padding: 9px 10px; border-radius: 8px; }
        .command-row code { color: var(--brand-teal); font: .79rem var(--font-mono); }
        .command-row span { color: var(--text-main); font-size: .78rem; }
        .chat-bubble img, .chat-media-image { display: block; max-width: 100%; height: auto; margin-top: 8px; border-radius: 7px; }
        .chat-shareable-media { cursor: pointer; }
        .chat-pdf { margin-top: .5em; min-width: 0; }
        .chat-pdf-error {
            padding: .65rem; margin-top: .4rem; color: var(--text-main); background: var(--bg-surface);
            border-inline-start: 2px solid var(--brand-red); overflow-wrap: anywhere; font-size: .82rem;
        }
        .chat-pdf-error p { color: var(--text-muted); white-space: pre-wrap; margin-block: .3rem; }
        .chat-pdf-error button { font: inherit; color: var(--text-main); padding: .25rem .55rem; }
        .chat-pdf summary { cursor: pointer; color: var(--brand-teal); overflow-wrap: anywhere; }
        .chat-pdf-pages { line-height: 0; overflow: hidden; }
        .chat-pdf-pages, .chat-pdf-page {
            display: block; min-width: 0; margin: 0; padding: 0; border: 0; border-radius: 0;
        }
        .chat-pdf-page { background: var(--bg-surface); }
        :is(.chat-pdf, .chat-media-viewer-pdf) .chat-pdf-image {
            width: 100%; height: auto; margin: 0; padding: 0; border: 0; border-radius: 0;
        }
        .chat-pdf-page .chat-pdf-error { line-height: 1.4; }
        .chat-media-image { touch-action: pan-y; -webkit-touch-callout: none; }
        .chat-media-viewer { position: fixed; inset: 0; z-index: 30000; display: flex; flex-direction: column;
            background: #080808; color: white; touch-action: none; user-select: none; overscroll-behavior: contain; }
        .chat-media-viewer header {
            display: flex; padding: 8px 12px; padding-top: max(8px, env(safe-area-inset-top));
            align-items: center; justify-content: space-between; gap: 8px;
        }
        .chat-media-viewer header button {
            color: white; background: #242424; padding: .55em .8em; border: 1px solid #444; border-radius: 6px; font: inherit;
        }
        .chat-media-viewport { position: relative; display: grid; grid-template: minmax(0, 1fr) / minmax(0, 1fr);
            place-items: center; flex: 1; min-height: 0; min-width: 0; overflow: hidden; touch-action: none; }
        .chat-media-viewport img { display: block; max-width: 100%; max-height: 100%; width: auto; height: auto;
            margin: 0; object-fit: contain; pointer-events: none; -webkit-user-drag: none; will-change: transform; }
        .chat-media-viewer-pdf .chat-pdf-image { max-height: none; }
        .chat-media-viewport img[hidden], .chat-media-viewer-status[hidden] { display: none; }
        .chat-media-viewer-status { position: absolute; text-align: center; padding: 12px; pointer-events: none; }
        #turn-queue { display: flex; align-items: center; gap: 6px; margin-bottom: 6px; }
        .delivery { color:var(--text-muted); font-size:.75rem; font-weight:400; }
        .delivery.failed { color:var(--brand-red); }
        @media (pointer:fine) { #steering-now::after { content:' (Ctrl+S)'; } }
        #team-git-conflict { position:fixed; inset:0; margin:auto; max-height:90dvh; overflow:auto; background:var(--bg-card); color:var(--text-main); width:min(88vw,420px);
            padding:20px; border:1px solid var(--text-muted); border-radius:16px; overflow-wrap:anywhere; }
        #team-git-conflict::backdrop { background:rgba(0,0,0,.7); }
        #team-git-conflict button { width:100%; margin-top:10px; }
        #team-git-conflict[aria-busy="true"] button { display:none; }
        #team-git-conflict[aria-busy="true"] #merge-message::before {
            content:""; display:inline-block; margin-right:.6em; width:.8em; height:.8em;
            border:2px solid currentColor; border-top-color:transparent; border-radius:50%; animation:merge-spin .9s linear infinite;
        }
        @keyframes merge-spin { to { transform:rotate(360deg); } }
        #team-git-conflict button[hidden] { display:none; }
        #merge-confirm { background:var(--brand-red); color:var(--bg-card); }
        #steering-now[hidden], .background-chat-open #steering-now { display: none; }
        #steering-now { flex: none; padding: 5px 9px; font-size: .78rem; }
        .delivery.pending::before { content: ''; display: inline-block; width: .7em; height: .7em;
            margin-right: .45em; border: 2px solid currentColor; border-right-color: transparent;
            border-radius: 50%; animation: dispatch-spin .9s linear infinite; }
        @media (prefers-reduced-motion: reduce) { .delivery.pending::before { animation: none; } }
        #turn-queue [hidden], .background-chat-open #turn-queue { display: none; }
        #turn-queue-details { flex: 1; min-width: 0; color: var(--text-muted); font: .76rem/1.5 var(--font-sans); }
        #turn-queue-next { color: var(--text-main); white-space: nowrap; overflow-x: auto; overscroll-behavior-x: contain; }
        #turn-queue-label { overflow-wrap: anywhere; }
        #turn-queue-resume { flex: none; padding: 5px 9px; font-size: .78rem; }
`;
