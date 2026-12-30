import { htmlText, scriptText, uiLanguage } from './uiText.mjs';
import { liteCommands } from './liteCommands.mjs';
import { automationPanels, automationView } from './automationView.mjs';
import { rgbPicker, rgbPickerStyles, rgbPickerCode } from './rgbPicker.mjs';
import { mobileSurfaces } from './mobileSurfaces.mjs';
import { terminalView } from './terminalView.mjs';
import { freshChatMarkup, freshChatScript } from './freshChat.mjs';
import { chatActivity } from './chatActivity.mjs';
import { chatMediaView } from './chatMedia.mjs';
import { voiceWaterfall } from './voiceWaterfall.mjs';
import { functionKeys } from './functionKeys.mjs';
import { backgroundActivity } from './backgroundActivity.mjs';
import { innerLifeView } from './innerLifeView.mjs';
import { ideMarkup, ideStyles, ideView } from './ideView.mjs';
import { appearanceMarkup, appearanceStyles, appearanceView } from './appearanceView.mjs';
import rendererScripts from './rendererBundle.generated.mjs';
import { onboardingPersonaCode } from './onboardingPersonas.mjs';

export const createClientHTML = (nativeApplicationVersion, webViewToken = '', enableYouTube = true) => `
<!DOCTYPE html>
<html lang="${uiLanguage}" data-theme="dark">
<head>
    <meta charset="UTF-8">
    <meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline' https:; font-src https: data:; img-src https: data: blob:; media-src https: data: blob:; base-uri 'none'; form-action 'none'; frame-src ${enableYouTube ? 'https://www.youtube-nocookie.com/embed/' : "'none'"}; object-src 'none'">
    <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover, interactive-widget=resizes-content">
    <title>${htmlText("mobile_federaide_mobile")}</title>
    <!-- KaTeX Stylesheet for Mathematical Equations -->
    <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/katex@0.18.10/dist/katex.min.css">
    <!-- Typography -->
    <link href="https://fonts.googleapis.com/css2?family=Michroma&family=Space+Grotesk:wght@300;400;500;600;700&family=Space+Mono:ital,wght@0,400;0,700;1,400&display=swap" rel="stylesheet">
    
    <!-- Dependencies (KaTeX, Auto-Render, Marked, Marked-KaTeX, Highlight.js) -->
    ${rendererScripts.map(source => '<script>' + source + '</script>').join('\n')}

    <style>
        ${ideStyles}
        :root {
            font-size: var(--ui-font-scale, 100%);
            --chat-canvas: #060709;
            --bg-base: #1a1b26;
            --bg-surface: #1f2335;
            --bg-card: #24283b;
            --bg-hover: #3b4261;
            --border-subtle: #292e42;
            --border-focus: #7aa2f7;
            --text-main: #c0caf5;
            --text-muted: #787c99;
            --text-dim: #565f89;
            --user-bubble-bg: var(--bg-card);
            --code-block-bg: var(--bg-base);
            --brand-primary: #7aa2f7;
            --theme-secondary: #bb9af7;
            --brand-teal: #7dcfff;
            --brand-green: #9ece6a;
            --brand-yellow: #e0af68;
            --brand-orange: #ff9e64;
            --brand-red: #db4b4b;
            --font-display: 'Michroma', sans-serif;
            --font-sans: 'Space Grotesk', -apple-system, sans-serif;
            --font-mono: 'Space Mono', monospace;
            --drawer-width: 290px;
        }

        * { box-sizing: border-box; margin: 0; padding: 0; -webkit-tap-highlight-color: transparent; }
        
        html, body {
            background-color: var(--chat-canvas);
            color: var(--text-main);
            font-family: var(--font-sans);
            height: 100%;
            width: 100%;
            position: fixed;
            inset: 0;
            overflow: hidden;
            overscroll-behavior: none;
            -webkit-overscroll-behavior: none;
            user-select: none;
            -webkit-user-select: none;
            transition: background-color 0.2s ease, color 0.2s ease;
        }
        body {
            display: flex;
        }

        ::view-transition {
            pointer-events: none !important;
        }
        ::view-transition-old(root),
        ::view-transition-new(root) {
            animation: none;
            mix-blend-mode: normal;
        }
        ::view-transition-old(root) {
            z-index: 1;
        }
        ::view-transition-new(root) {
            z-index: 9999;
            animation: vt-circle-reveal 900ms cubic-bezier(0.4, 0, 0.2, 1) forwards;
        }

        @keyframes vt-circle-reveal {
            0% {
                clip-path: circle(0px at var(--theme-reveal-origin, 50% 28px));
            }
            100% {
                clip-path: circle(var(--theme-reveal-radius, 3000px) at var(--theme-reveal-origin, 50% 28px));
            }
        }

        /* --- SIDEBAR / DRAWER --- */
        #sidebar-overlay {
            position: fixed;
            inset: 0;
            background: rgba(0, 0, 0, 0.7);
            backdrop-filter: blur(4px);
            z-index: 900;
            display: none;
            opacity: 0;
            transition: opacity 0.25s ease;
        }
        #sidebar-overlay.active { display: block; opacity: 1; }

        #sidebar {
            width: var(--drawer-width);
            height: 100vh;
            background: var(--bg-surface);
            border-right: 1px solid var(--border-subtle);
            position: fixed;
            top: 0;
            left: 0;
            z-index: 1000;
            display: flex;
            flex-direction: column;
            transform: translateX(-100%);
            transition: transform 0.3s cubic-bezier(0.16, 1, 0.3, 1);
            box-shadow: none;
        }
        #sidebar.open { transform: translateX(0); }

        .sidebar-header {
            padding: 1.25rem 1.25rem 0.75rem 1.25rem;
            display: flex;
            justify-content: space-between;
            align-items: center;
            gap: 0.5rem;
        }
        .sidebar-brand {
            font-family: var(--font-display);
            font-size: 1.15rem;
            color: var(--brand-red);
            display: flex;
            align-items: baseline;
            gap: 8px;
            min-width: 0;
        }
        .sidebar-brand::before { content: '>'; flex: none; color: var(--brand-yellow); font-weight: bold; }
        .sidebar-brand-label {
            display: flex;
            align-items: baseline;
            flex-wrap: wrap;
            gap: 0.2rem 0.5rem;
            min-width: 0;
        }
        .sidebar-wordmark {
            flex: none;
            white-space: nowrap;
        }
        .sidebar-version {
            flex: none;
            white-space: nowrap;
            font-family: 'Michroma', sans-serif;
            font-size: 0.52em;
            color: var(--text-muted);
        }
        #btn-close-drawer { flex: none; }

        .btn-new-chat-tray {
            margin: 0.75rem 1.25rem;
            background: var(--bg-card);
            border: 1px solid var(--border-subtle);
            color: var(--text-main);
            padding: 0.75rem 1rem;
            border-radius: 24px;
            font-size: 0.9rem;
            font-weight: 600;
            display: flex;
            align-items: center;
            gap: 12px;
            cursor: pointer;
            transition: all 0.2s ease;
        }
        .btn-new-chat-tray:hover {
            background: var(--bg-hover);
            border-color: var(--border-focus);
            transform: translateY(-1px);
        }

        .sidebar-scroll {
            flex: 1;
            overflow-y: auto;
            padding: 0.5rem 1.25rem;
            scrollbar-width: thin;
        }

        .sidebar-section-title {
            font-size: 0.75rem;
            font-weight: 700;
            text-transform: uppercase;
            letter-spacing: 0.08em;
            color: var(--text-dim);
            margin: 1.25rem 0 0.5rem 0;
        }

        .recents-list { display: flex; flex-direction: column; gap: 2px; }
        .recent-chat-item {
            padding: 0.6rem 0.75rem;
            border-radius: 10px;
            font-size: 0.85rem;
            color: var(--text-muted);
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
            cursor: pointer;
        }
        .recent-chat-item:hover, .recent-chat-item.active {
            background: var(--bg-card);
            color: var(--text-main);
        }

        .btn-toggle-all-chats {
            font-size: 0.8rem;
            color: var(--brand-primary);
            background: none;
            border: none;
            padding: 0.5rem 0.75rem;
            text-align: left;
            cursor: pointer;
            margin-top: 4px;
        }

        .sidebar-footer {
            padding: 1rem 1.25rem calc(1.75rem + env(safe-area-inset-bottom, 16px)) 1.25rem;
            display: flex;
            flex-direction: column;
            gap: 8px;
        }
        .tray-action-btn {
            background: none;
            border: none;
            color: var(--text-muted);
            font-size: 0.85rem;
            display: flex;
            align-items: center;
            gap: 10px;
            padding: 0.4rem 0;
            cursor: pointer;
        }
        .tray-action-btn:hover { color: var(--text-main); }
        .tray-action-btn svg { width: 16px; height: 16px; fill: currentColor; }

        .drawer-voice-row {
            display: flex;
            align-items: center;
            gap: .5rem;
        }
        .drawer-voice-row .tray-action-btn {
            flex: 1;
            min-height: 44px;
        }
        .drawer-voice-switch {
            display: grid;
            place-items: center;
            width: 48px;
            min-height: 44px;
            padding: 0;
            border: 0;
            background: transparent;
            cursor: pointer;
        }
        .drawer-voice-track {
            box-sizing: border-box;
            display: flex;
            align-items: center;
            width: 38px;
            height: 22px;
            padding: 2px;
            border: 1px solid var(--border-subtle);
            border-radius: var(--ui-radius);
            background: var(--bg-card);
            transition: background-color .16s ease;
        }
        .drawer-voice-track::before {
            content: '';
            width: 16px;
            height: 16px;
            border-radius: 50%;
            background: var(--text-muted);
            transition: transform .16s ease, background-color .16s ease;
        }
        .drawer-voice-switch[aria-checked="true"] .drawer-voice-track {
            background: var(--brand-primary);
        }
        .drawer-voice-switch[aria-checked="true"] .drawer-voice-track::before {
            transform: translateX(16px);
            background: var(--theme-on-primary);
        }
        @media (prefers-reduced-motion: reduce) {
            .drawer-voice-track, .drawer-voice-track::before { transition: none; }
        }

        /* --- MAIN APP VIEWPORT --- */
        #app-main {
            --chat-header-height: 56px;
            display: flex;
            flex-direction: column;
            width: 100%;
            height: 100%;
            height: 100vh;
            position: fixed;
            top: 0;
            left: 0;
            right: 0;
            bottom: 0;
            background: var(--chat-canvas);
            min-width: 0;
            overflow: hidden;
            overscroll-behavior: none;
            -webkit-overscroll-behavior: none;
        }
        #app-main[data-background-image]::before {
            content: '';
            position: absolute;
            inset: calc(-2 * var(--app-background-blur));
            z-index: -1;
            pointer-events: none;
            background-image: var(--app-background-image);
            background-size: var(--bg-fit,cover);
            background-repeat: var(--bg-repeat,no-repeat);
            background-position: var(--bg-x,50%) var(--bg-y,50%);
            filter: blur(var(--app-background-blur));
            opacity: var(--app-background-opacity);
        }
        #app-main[data-background-image] { isolation: isolate; }
        #app-main[data-background-image]:not(.terminal-mode) > header::before {
            clip-path:none; backdrop-filter:none; -webkit-backdrop-filter:none;
            background:linear-gradient(to bottom, color-mix(in srgb,var(--chat-canvas) 65%,transparent),transparent);
        }
        input[id^="cfg-background-"][type="range"] { width:100%; }
        #cfg-background-file { max-width: 100%; }
        #cfg-background-status { overflow-wrap: anywhere; }

        header {
            flex-shrink: 0;
            height: var(--chat-header-height);
            display: flex;
            align-items: center;
            justify-content: space-between;
            padding: 0 1rem;
            z-index: 200;
            border-bottom: none;
            position: relative;
            touch-action: none;
        }
        #app-main:not(.terminal-mode) > header::before {
            content: '';
            position: absolute;
            inset: 0;
            z-index: -1;
            pointer-events: none;
            background: linear-gradient(to bottom, var(--chat-canvas) 45%, transparent);
            backdrop-filter: blur(12px);
            -webkit-backdrop-filter: blur(12px);
            clip-path: inset(0 0 clamp(0px, -1 * var(--panel-feather-top, 0px), 100%) 0);
        }
        :root[data-chat-top-overlap="true"] #app-main:not(.terminal-mode) > header { pointer-events: none; }
        :root[data-chat-top-overlap="true"] #app-main:not(.terminal-mode) > header button { pointer-events: auto; }
        .header-left { display: flex; align-items: center; gap: 8px; position: relative; }
        .header-center { position: absolute; inset-inline-start: 50%; transform: translateX(-50%); }
        .memory-operation { padding: 3px 8px; font-size: .85em; overflow-wrap: anywhere; }
        .memory-operation progress, .reindex-progress { display: block; width: 100%; height: 7px; accent-color: var(--brand-primary); }
        .composer-activity { position: relative; z-index: 1; display: flex; justify-content: center; }
        #header-mood {
            display: block; color: var(--text-main); background: transparent; border: 0; font: inherit;
            font-size: .77rem; padding: 6px 3px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
            max-width: 100%;
        }
        #header-mood[hidden] { display: none; }
        #header-affect-badge {
            display: inline-block; color: var(--brand-primary); border: 1px solid var(--border-subtle);
            border-radius: var(--ui-radius); padding: 1px 5px; margin-inline-start: .45em;
        }
        #header-mood-label:empty + #header-affect-badge { margin-inline-start: 0; }
        #header-affect-badge[hidden] { display: none; }
        @media (prefers-reduced-motion: no-preference) {
            #header-mood:not([hidden]), #working-indicator { animation: header-activity-in 270ms cubic-bezier(.2,.75,.25,1); }
        }
        @keyframes header-activity-in { from { opacity: 0; translate: 0 4px; } }
        #app-main > header { mask-image: none; -webkit-mask-image: none; padding-inline: clamp(.35rem, 3vw, 1rem); }
        .icon-btn {
            background: none;
            border: none;
            color: var(--text-muted);
            width: 36px;
            height: 36px;
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            cursor: pointer;
        }
        .icon-btn svg { width: 20px; height: 20px; fill: currentColor; }

        .icon-btn.btn-header-stop {
            padding: 0;
            transition: transform 0.2s ease, filter 0.2s ease;
        }
        .icon-btn.btn-header-stop svg {
            width: 28px !important;
            height: 28px !important;
            fill: none;
        }
        .icon-btn.btn-header-stop:hover, .icon-btn.btn-header-stop:active {
            background: transparent;
            transform: scale(1.08);
            filter: drop-shadow(0 0 8px rgba(218, 96, 87, 0.65));
        }

        .model-selector-pill {
            display: flex;
            align-items: center;
            gap: 5px;
            padding: 0.28rem 0.55rem;
            background: var(--bg-card);
            border: 1px solid var(--border-subtle);
            border-radius: 16px;
            font-size: 0.78rem;
            font-weight: 600;
            cursor: pointer;
            white-space: nowrap;
            transition: all 0.2s ease;
        }
        .model-selector-pill:hover, .model-selector-pill:active {
            background: var(--bg-hover);
            border-color: var(--border-focus);
        }
        .model-selector-pill .agent-dot {
            width: 7px;
            height: 7px;
            border-radius: 50%;
            background: var(--brand-teal);
            flex-shrink: 0;
        }
        .team-icon-pill {
            padding: 0.28rem 0.45rem;
        }

        :root {
            --nomem-color: var(--brand-primary); /* <-- ONE-LINER: Change this color to change both button & badge */
        }

        #btn-header-new-chat.btn-chat-empty { color: var(--text-muted); }
        #btn-header-new-chat.btn-chat-nomem { color: var(--nomem-color); }
        #btn-header-new-chat .nomem-ghost { display: none; width: 28px; height: 28px; flex: none; }
        #btn-header-new-chat:is(.btn-chat-empty,.btn-chat-nomem) .nomem-ghost { display: block; }
        #btn-header-new-chat:is(.btn-chat-empty,.btn-chat-nomem) .new-chat-glyph { display: none; }


        #header-agent-dropdown, #team-dropdown {
            display: none;
            position: fixed;
            bottom: calc(env(safe-area-inset-bottom, 16px) + 72px);
            left: 0.75rem;
            right: 0.75rem;
            max-width: 360px;
            margin: 0 auto;
            max-height: 48vh;
            background: var(--bg-surface);
            border: 1.5px solid var(--border-focus);
            border-radius: 16px;
            box-shadow: 0 16px 48px rgba(0, 0, 0, 0.92);
            z-index: 2500;
            padding: 0.85rem;
            flex-direction: column;
            gap: 8px;
        }
        #header-agent-dropdown.open, #team-dropdown.open { display: flex; }
        .dropdown-search-input {
            width: 100%;
            background: var(--bg-card);
            border: 1px solid var(--border-subtle);
            color: var(--text-main);
            padding: 0.5rem 0.75rem;
            border-radius: 8px;
            font-size: 0.82rem;
            outline: none;
        }
        .dropdown-agents-list {
            max-height: 220px;
            overflow-y: auto;
            display: flex;
            flex-direction: column;
            gap: 2px;
        }
        .dropdown-agent-item {
            padding: 0.5rem 0.75rem;
            border-radius: 8px;
            display: flex;
            align-items: center;
            justify-content: space-between;
            cursor: pointer;
            font-size: 0.85rem;
        }
        .dropdown-agent-item:hover, .dropdown-agent-item.active { background: var(--bg-hover); }

        .header-right { display: flex; align-items: center; gap: 8px; }
        .badge-pill {
            padding: 4px 10px;
            border-radius: 12px;
            font-size: 0.75rem;
            font-weight: 700;
            font-family: var(--font-mono);
            cursor: pointer;
        }
        .mode-plan { background: rgba(140, 200, 75, 0.15); color: var(--brand-green); border: 1px solid var(--brand-green); }
        .mode-intermediate { background: rgba(233, 132, 53, 0.15); color: var(--brand-orange); border: 1px solid var(--brand-orange); }
        .mode-execute { background: rgba(218, 96, 87, 0.15); color: var(--brand-red); border: 1px solid var(--brand-red); }

        /* Chat Stream */
        :is(#chat-container, #background-transcript) {
            flex: 1 1 0%;
            height: 0;
            min-height: 0;
            /* Move the scrollport edge with the mask so a negative offset can
               show scrolling content behind the header or composer. */
            --edge: min(var(--panel-feather, 28px), 25%);
            --top-offset: max(-1 * var(--chat-header-height), var(--panel-feather-top, 0px));
            --bottom-offset: max(-1 * var(--chat-dock-height, 0px), var(--panel-feather-bottom, 0px));
            margin-block: min(var(--top-offset), 20%) min(var(--bottom-offset), 20%);
            -webkit-mask-image: var(--chat-mask, none);
            mask-image: var(--chat-mask, none);
            padding: calc(10px + max(var(--panel-feather, 28px), -1 * var(--top-offset)))
                1rem calc(12px + max(var(--panel-feather, 28px), -1 * var(--bottom-offset)));
            overflow-y: auto;
            overflow-x: hidden;
            -webkit-overflow-scrolling: touch;
            overscroll-behavior-y: contain;
            -webkit-overscroll-behavior-y: contain;
            user-select: text;
            -webkit-user-select: text;
            display: flex;
            flex-direction: column;
            gap: 12px;
            position: relative;
        }

        #background-chat { display: flex; flex: 1 1 0; flex-direction: column; min-height: 0; }
        #background-chat[hidden], #background-chat [hidden] { display: none; }
        .background-chat-open > :is(#chat-container, #input-dock, #terminal-panel),
        .background-chat-open :is(#btn-header-new-chat, #btn-header-abort, #btn-header-termux) { display: none; }
        #background-transcript { margin: 0; padding-block: .75rem; mask-image: none; -webkit-mask-image: none; }
        #background-chat-nav, #background-actions {
            flex-shrink: 0; display: grid; gap: .45rem; background: var(--bg-surface);
            padding: .5rem clamp(.65rem, 3vw, 1rem);
        }
        #background-chat-nav { grid-template-columns: auto minmax(0, 1fr); align-items: center; border-bottom: 1px solid var(--border-subtle); }
        #background-selection { width: 100%; min-width: 0; text-overflow: ellipsis; }
        #background-chat-state { grid-column: 2; color: var(--text-muted); font-size: .85em; }
        #btn-background-sessions[data-waiting="true"] { color: var(--brand-orange); }
        #background-pending { flex: 0 1 auto; display: grid; gap: .5rem; min-height: 0; max-height: 30%; overflow-y: auto; }
        #background-pending:not(:empty) { padding: .55rem clamp(.65rem, 3vw, 1rem); border-top: 1px solid var(--border-subtle); }
        .background-prompt { display: grid; gap: .45rem; min-width: 0; }
        .background-prompt p { white-space: pre-wrap; overflow-wrap: anywhere; }
        #background-actions { border-top: 1px solid var(--border-subtle); padding-bottom: max(.5rem, env(safe-area-inset-bottom)); }
        .background-controls { display: flex; flex-wrap: wrap; gap: .45rem; align-items: center; }
        #background-latest { margin-inline-start: auto; }
        #background-composer { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: end; gap: .5rem; }
        #background-interject { min-width: 0; min-height: 44px; max-height: 24vh; font: inherit; padding: .6rem; resize: none; }
        #background-transcript > .background-line { color: var(--text-muted); white-space: pre-wrap; overflow-wrap: anywhere; }
        #background-transcript > .tool-activity { flex-shrink: 0; }

        a:any-link { color: var(--brand-primary); }
        .welcome-hero {
            margin: 3.5rem auto 2rem auto;
            text-align: center;
            max-width: 500px;
            width: 100%;
        }
        .welcome-hero h1 {
            font-family: var(--font-display);
            font-size: 1.5rem;
            font-weight: normal;
            background: linear-gradient(135deg, var(--brand-primary) 40%, var(--theme-secondary) 100%);
            -webkit-background-clip: text;
            -webkit-text-fill-color: transparent;
            margin-bottom: 0.5rem;
        }
        .welcome-hero p {
            color: var(--text-muted);
            font-size: 0.88rem;
            margin-bottom: 1.5rem;
        }
        .starter-card {
            display: flex; align-items: center; margin-top: .7rem;
            background: var(--bg-surface); border: 1px solid var(--border-subtle);
            border-radius: calc(var(--ui-radius, 6px) + 8px);
        }
        .starter-card button {
            color: inherit; font: inherit; cursor: pointer; border: 0; background: transparent;
            text-align: start; border-radius: inherit; touch-action: manipulation;
        }
        .starter-card button:focus-visible { outline: 2px solid var(--border-focus); }
        .starter-card button:is(:hover, :active) { background: var(--bg-hover); }
        .starter-pick {
            display: flex; align-items: center; gap: .8rem; min-width: 0; flex: 1;
            padding: 1rem; overflow-wrap: anywhere;
        }
        .starter-icon {
            flex: none; display: grid; place-items: center; color: var(--brand-teal);
            background: var(--bg-card); width: 2.45rem; height: 2.45rem; border-radius: 30%;
        }
        #starter-game .starter-icon, #starter-guide .starter-icon { color: var(--theme-secondary); }
        .starter-pick strong { display: block; font-size: .96rem; }
        .starter-example { display: block; color: var(--text-muted); margin-top: .25rem; font-size: .88rem; line-height: 1.45; }

        .agent-thinking { flex: none; max-width: 100%; color: var(--text-muted); font-size: .88rem; }
        .agent-thinking summary { cursor: pointer; padding: .4rem 0; }
        .agent-thinking div { white-space: pre-wrap; overflow-wrap: anywhere; border-left: 2px solid currentColor; padding-left: .7rem; }
        .agent-thinking[hidden] { display: none; }
        .message-block {
            display: flex;
            flex: 0 0 auto;
            flex-direction: column;
            width: var(--message-width, 80%);
            max-width: 100%;
            min-width: 0;
            align-self: flex-start;
            --corner-start: 4px;
            --corner-end: 16px;
        }
        .message-block.user-block {
            align-self: flex-end;
            --agent-accent: var(--user-accent, #dda0dd);
            --corner-start: 16px;
            --corner-end: 4px;
        }
        :is(#chat-container, #background-transcript)[data-alignment="both_left"] .message-block,
        :is(#chat-container, #background-transcript)[data-alignment="agents_right"] .user-block {
            align-self: flex-start;
            --corner-start: 4px;
            --corner-end: 16px;
        }
        :is(#chat-container, #background-transcript)[data-alignment="both_right"] .message-block,
        :is(#chat-container, #background-transcript)[data-alignment="agents_right"] .ai-block {
            align-self: flex-end;
            --corner-start: 16px;
            --corner-end: 4px;
        }
        .chat-bubble {
            min-width: 0;
            max-width: 100%;
            background: var(--bg-surface);
            border: 1px solid color-mix(in srgb, var(--agent-accent, var(--brand-teal)) 70%, var(--border-subtle));
            border-radius: 16px;
            border-end-start-radius: var(--corner-start);
            border-end-end-radius: var(--corner-end);
            padding: 0.72rem 0.95rem;
            overflow: hidden;
        }
        .user-block .chat-bubble { background: var(--user-bubble-bg); }
        .chat-bubble .message-header {
            display: flex;
            align-items: center;
            gap: 7px;
            font-size: 0.82rem;
            font-weight: 700;
            color: var(--agent-accent, var(--brand-teal));
            padding-block-end: 0.3rem;
            border-block-end: 1px solid currentColor;
            margin-bottom: 0.4rem;
        }
        .chat-bubble .message-author { min-width: 0; overflow-wrap: anywhere; }
        .chat-bubble .message-body {
            min-width: 0;
            font-size: 0.92rem;
            line-height: 1.58;
            color: var(--text-main);
            overflow-wrap: anywhere;
        }
        .chat-bubble .message-body > :first-child { margin-top: 0; }
        .chat-bubble .message-body > :last-child { margin-bottom: 0; }

        /* Markdown & Headings */
        .message-body h1, .message-body h2, .message-body h3 { margin-top: 1rem; margin-bottom: 0.4rem; color: var(--text-main); font-weight: 600; font-size: 1.05rem; }
        .message-body p { margin-bottom: 0.6rem; }
        .message-body ul, .message-body ol { margin: 0.4rem 0 0.6rem 1.25rem; }
        .message-body li { margin-bottom: 0.2rem; }
        
        .message-body code {
            font-family: var(--font-mono);
            background: rgba(125, 125, 125, 0.15);
            padding: 2px 5px;
            border-radius: 4px;
            font-size: 0.82rem;
        }

        .message-body > pre {
            white-space: pre-wrap;
            word-break: break-word;
            overflow-wrap: anywhere;
            font-family: var(--font-mono);
            font-size: 0.85rem;
            line-height: 1.5;
            margin: 0;
        }

        /* Code Block Wrapper with Top-Right Copy Button */
        .code-block-wrapper {
            position: relative;
            margin: 0.75rem 0;
            background: var(--code-block-bg);
            border: 1px solid var(--border-subtle);
            border-radius: 10px;
            overflow: hidden;
            max-width: 100%;
        }
        .code-header-bar {
            display: flex;
            justify-content: space-between;
            align-items: center;
            padding: 0.35rem 0.75rem;
            background: var(--bg-card);
            border-bottom: 1px solid var(--border-subtle);
            font-size: 0.75rem;
            font-family: var(--font-mono);
            color: var(--text-dim);
        }
        .code-copy-btn {
            background: transparent;
            border: 1px solid var(--border-subtle);
            color: var(--text-muted);
            font-size: 0.72rem;
            font-family: var(--font-sans);
            padding: 2px 8px;
            border-radius: 6px;
            display: inline-flex;
            align-items: center;
            gap: 4px;
            cursor: pointer;
            transition: all 0.2s ease;
        }
        .code-copy-btn:hover, .code-copy-btn.copied {
            background: var(--bg-hover);
            color: var(--brand-primary);
            border-color: var(--brand-primary);
        }
        .code-copy-btn svg { width: 12px; height: 12px; fill: currentColor; }
        
        .code-block-wrapper pre {
            margin: 0;
            padding: 0.75rem 1rem;
            background: transparent;
            border: none;
            overflow-x: auto;
            -webkit-overflow-scrolling: touch;
            font-family: var(--font-mono);
            font-size: 0.8rem;
            scrollbar-width: thin;
        }
        .code-block-wrapper pre code {
            background: transparent;
            padding: 0;
        }

        /* Responsive Table Scroll Container */
        .table-container {
            width: 100%;
            max-width: 100%;
            overflow-x: auto;
            -webkit-overflow-scrolling: touch;
            margin: 0.8rem 0;
            border-radius: 8px;
            border: 1px solid var(--border-subtle);
            scrollbar-width: thin;
            background: var(--bg-surface);
        }
        .message-body table {
            width: 100%;
            border-collapse: collapse;
            font-size: 0.82rem;
            margin: 0;
        }
        .message-body th, .message-body td {
            padding: 7px 12px;
            border: 1px solid var(--border-subtle);
            text-align: left;
            white-space: nowrap;
        }
        .message-body th { background: var(--bg-card); font-weight: 600; color: var(--text-main); }

        /* KaTeX Block Math & Matrix Scrolling */
        .katex-display {
            width: 100%;
            max-width: 100% !important;
            overflow-x: auto !important;
            overflow-y: hidden !important;
            padding: 0.6rem 0.25rem !important;
            margin: 0.6rem 0 !important;
            -webkit-overflow-scrolling: touch;
            scrollbar-width: thin;
        }
        .katex {
            font-size: 1.05em;
            max-width: 100%;
        }

        .tool-result-box {
            width: 100%;
            max-width: 100%;
            min-width: 0;
            background: var(--bg-surface);
            border: 2px dotted var(--agent-accent, var(--brand-teal));
            border-radius: 18px;
            padding: 0.85rem 1.1rem;
            box-shadow: 0 4px 15px rgba(0, 0, 0, 0.2);
            overflow: hidden;
            cursor: pointer;
        }
        .tool-result-box .message-header {
            display: flex;
            align-items: center;
            gap: 8px;
            font-size: 0.82rem;
            font-weight: 700;
            color: var(--agent-accent, var(--brand-teal));
            margin-bottom: 0.5rem;
            border-bottom: 1px dashed var(--border-subtle);
            padding-bottom: 4px;
        }
        .tool-result-box .message-body {
            width: 100%;
            font-size: 0.92rem;
            line-height: 1.6;
            color: var(--text-muted);
            word-break: break-word;
            overflow-wrap: break-word;
            white-space: pre-wrap;
            font-family: var(--font-mono);
        }

        /* Working / Gyro Reactor */
        #working-indicator {
            display: none;
            align-items: center;
            gap: 4px;
            justify-content: center;
            min-width: 0;
        }
        #reactor-canvas { width: 22px; height: 22px; border-radius: 50%; flex-shrink: 0; }
        #working-text {
            font-size: .72rem; color: var(--text-muted); font-weight: 500;
            white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
        }

        /* Floating Input Dock */
        #input-dock {
            flex-shrink: 0;
            padding: 0.5rem 1rem calc(1.5rem + env(safe-area-inset-bottom, 16px)) 1rem;
            position: relative;
            z-index: 100;
            transition: background-color 0.3s ease;
        }
        #input-dock::before {
            content: '';
            position: absolute;
            top: 0;
            left: 0;
            right: 0;
            bottom: 0;
            background: linear-gradient(to top, var(--chat-canvas) 30%, transparent 100%);
            backdrop-filter: blur(12px);
            -webkit-backdrop-filter: blur(12px);
            mask-image: linear-gradient(to top, black 30%, transparent 100%);
            -webkit-mask-image: linear-gradient(to top, black 30%, transparent 100%);
            clip-path: inset(clamp(0px, -1 * var(--panel-feather-bottom, 0px), 100%) 0 0);
            z-index: -1;
            pointer-events: none;
            transition: background 0.3s ease;
        }
        :root[data-chat-bottom-overlap="true"] #input-dock { pointer-events: none; }
        :root[data-chat-bottom-overlap="true"] #input-dock > :not(.composer-activity),
        :root[data-chat-bottom-overlap="true"] #input-dock #header-mood { pointer-events: auto; }

        /* Staged Attachment Chips */
        #pending-attachments-bar {
            display: none;
            flex-wrap: wrap;
            gap: 6px;
            padding-bottom: 6px;
        }
        .attachment-chip {
            background: var(--bg-surface);
            border: 1px solid var(--brand-teal);
            color: var(--text-main);
            padding: 3px 8px 3px 10px;
            border-radius: 14px;
            font-size: 0.78rem;
            font-family: var(--font-mono);
            display: flex;
            align-items: center;
            gap: 6px;
            max-width: 220px;
        }
        .attachment-chip span {
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
        }
        .attachment-chip button {
            background: none;
            border: none;
            color: var(--brand-red);
            cursor: pointer;
            font-size: 0.95rem;
            line-height: 1;
            padding: 0 2px;
        }

        .input-capsule {
            background: var(--bg-surface);
            border: 1.5px solid var(--active-agent-color, var(--border-subtle));
            border-radius: 20px;
            padding: 0.65rem 0.75rem 0.55rem 0.75rem;
            display: flex;
            flex-direction: column;
            gap: 6px;
            box-shadow: 0 4px 20px var(--active-agent-glow, rgba(0, 0, 0, 0.4));
            transition: border-color 0.3s ease, box-shadow 0.3s ease;
        }
        .input-capsule:focus-within {
            border-color: var(--active-agent-color, var(--brand-primary));
            box-shadow: 0 4px 24px var(--active-agent-glow-strong, rgba(61, 219, 217, 0.25));
        }
        .input-capsule.drag-over { outline: 2px solid var(--brand-primary); outline-offset: 2px; }

        .input-text-row {
            width: 100%;
            display: flex;
            position: relative;
            min-width: 0;
        }

        .input-text-row[data-recording] {
            min-height: 76px;
            border-radius: 11px;
            overflow: hidden;
            background: radial-gradient(ellipse at top, #173650, #11152d 68%, #0c1022);
            box-shadow: inset 0 0 0 1px #9cc8ff38;
        }
        #voice-waterfall {
            position: absolute;
            inset: 0;
            width: 100%;
            height: 100%;
            pointer-events: none;
            mask-image: linear-gradient(to right, transparent, black 45%);
        }
        #voice-waterfall[data-direction="left-to-right"] {
            mask-image: linear-gradient(to left, transparent, black 45%);
        }
        .input-text-row[data-recording] #chat-input {
            position: relative;
            padding: 5px 8px;
            color: #fff;
            caret-color: #fff;
        }
        .input-text-row[data-recording] #chat-input:not(:placeholder-shown) {
            background: #100f28b8;
        }
        .input-text-row[data-recording] #chat-input::placeholder {
            color: transparent;
        }

        #chat-input, #credential-preview {
            flex: 1;
            background: transparent;
            border: none;
            color: var(--text-main);
            font-size: 0.92rem;
            font-family: var(--font-sans);
            outline: none;
            user-select: text;
            -webkit-user-select: text;
            resize: none;
            min-height: 24px;
            max-height: 120px;
            line-height: 1.45;
            padding: 2px 4px;
            margin: 0;
            display: block;
        }

        #credential-preview {
            position: absolute;
            inset: 0;
            width: 100%;
            height: 100%;
            pointer-events: none;
            user-select: none;
            -webkit-user-select: none;
        }
        #credential-preview[hidden] { display: none; }
        #chat-input.masked-command, #credential-preview {
            font-family: monospace;
            word-break: break-all;
        }
        #chat-input.masked-command {
            -webkit-text-fill-color: transparent;
            caret-color: var(--text-main);
        }
        .input-text-row[data-recording] #credential-preview { padding: 5px 8px; color: #fff; }

        .input-controls-row {
            display: grid;
            grid-template-columns: auto minmax(0, 1fr) 30px;
            grid-template-rows: 30px;
            align-items: center;
            width: 100%;
            gap: 5px;
        }

        .input-controls-right {
            display: flex;
            justify-content: flex-end;
            align-items: center;
            gap: 5px;
            min-width: 0;
        }
        .input-controls-row:has(#background-activity:not([hidden])) {
            grid-template-columns: auto minmax(0, 1fr) 30px auto;
        }
        #background-activity:not([hidden]) {
            display: flex;
            gap: 3px;
            align-items: center;
            max-width: min(108px, 25vw);
            overflow-x: auto;
            scrollbar-width: thin;
            padding: 2px;
        }
        .background-activity-item {
            --activity-color: var(--brand-orange);
            position: relative;
            display: grid;
            place-items: center;
            flex: 0 0 23px;
            height: 23px;
            padding: 0;
            border: 0;
            border-radius: 50%;
            color: var(--activity-color);
            background: color-mix(in srgb, var(--activity-color) 12%, var(--bg-surface));
            font: 10px var(--font-mono);
        }
        .background-activity-item[data-kind="chat"] { --activity-color: color-mix(in srgb, #8267e6 73%, var(--text-main)); }
        .background-activity-item::before {
            content: '';
            position: absolute;
            inset: 1px;
            border-radius: 50%;
            border: 1px solid currentColor;
            opacity: .45;
        }
        .background-activity-item[data-state="running"]::before {
            border-inline-end-color: transparent;
            opacity: 1;
            animation: background-activity-spin 1.15s linear infinite;
        }
        .background-activity-item:is([data-state="queued"], [data-state="waiting"])::before { border-style: dashed; }
        .background-activity-item[data-state="waiting"]::before { opacity: 1; }
        @keyframes background-activity-spin { to { transform: rotate(360deg); } }
        @media (prefers-reduced-motion: reduce) {
            .background-activity-item::before { animation: none !important; }
        }
        .composer-picker { position: relative; min-width: 0; flex-shrink: 5; }
        .composer-team-picker { flex-shrink: 0; }
        #header-agent-name, #status-mode {
            min-width: 0;
            overflow: hidden;
            text-overflow: ellipsis;
            white-space: nowrap;
        }
        #status-mode { flex: 0 1 auto; padding-inline: 6px; }
        #status-nomem-badge {
            flex: 0 0 auto;
            padding: 4px 6px;
            color: var(--nomem-color);
            border: 1px solid currentColor;
            background: color-mix(in srgb, var(--nomem-color) 12%, transparent);
            cursor: default;
        }

        .attach-btn {
            position: relative;
            background: var(--bg-card);
            color: var(--text-muted);
            border: 1px solid var(--border-subtle);
            width: 30px;
            height: 30px;
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            cursor: pointer;
            flex-shrink: 0;
            font-size: 1.2rem;
            font-family: var(--font-sans);
            line-height: 1;
            transition: all 0.2s ease;
            user-select: none;
            -webkit-user-select: none;
            overflow: hidden;
        }
        .attach-btn:hover, .attach-btn:active {
            background: var(--bg-hover);
            border-color: var(--brand-primary);
            color: var(--brand-primary);
        }
        .hidden-file-input {
            position: absolute;
            inset: 0;
            width: 100%;
            height: 100%;
            opacity: 0.001;
            cursor: pointer;
            z-index: 10;
        }

        .send-btn {
            background: var(--active-agent-color, var(--brand-primary));
            color: var(--theme-on-primary);
            border: none;
            width: 30px;
            height: 30px;
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            cursor: pointer;
            flex-shrink: 0;
            transition: all 0.2s ease;
        }
        .send-btn svg { width: 14px; height: 14px; fill: currentColor; }
        #btn-send { touch-action: none; -webkit-touch-callout: none; }
        #btn-send .send-mic, #btn-send.recording .send-arrow { display: none; }
        #btn-send.recording .send-mic { display: block; }
        #btn-send.recording { background: var(--brand-red); }
        #voice-dictation-status { margin: 0 0 .35rem; color: var(--text-muted); font-size: .8rem; }
        #voice-dictation-status.error { color: var(--brand-red); }
        .message-voice[aria-busy="true"] { font-size: 0; }
        .message-voice[aria-busy="true"]::after { content: ''; display: block; width: .85rem; height: .85rem; border: 2px solid currentColor; border-inline-end-color: transparent; border-radius: 50%; animation: voice-spin .8s linear infinite; }
        @keyframes voice-spin { to { transform: rotate(360deg); } }
        @media (prefers-reduced-motion: reduce) { .message-voice[aria-busy="true"]::after { animation: none; } }
        .message-voice { margin-inline-start: auto; padding: 0 .25rem; border: 0; background: transparent; color: var(--text-muted); }
        /* Suggestions Popup */
        #suggestions-popup {
            display: none;
            position: absolute;
            bottom: calc(100% + 4px);
            left: 1rem;
            right: 1rem;
            background: var(--bg-surface);
            border: 1px solid var(--border-focus);
            border-radius: 12px;
            max-height: 180px;
            overflow-y: auto;
            box-shadow: 0 10px 40px rgba(0,0,0,0.6);
            z-index: 100;
        }
        .suggestion-item {
            padding: 8px 12px;
            font-size: 0.82rem;
            display: flex;
            justify-content: space-between;
            cursor: pointer;
            border-bottom: 1px solid rgba(125, 125, 125, 0.08);
        }
        .suggestion-item > span { overflow-wrap: anywhere; }
        .suggestion-item > span + span { margin-inline-start: 10px; text-align: end; }
        .suggestion-item.selected, .suggestion-item:hover {
            background: var(--bg-card);
            color: var(--brand-primary);
        }

        /* --- COMPREHENSIVE MODALS --- */
        .modal-overlay {
            display: none;
            position: fixed; inset: 0;
            background: rgba(0, 0, 0, 0.8);
            backdrop-filter: blur(6px);
            justify-content: center;
            align-items: center;
            z-index: 2000;
            padding: 1rem;
        }
        .modal-dialog {
            background: var(--bg-surface);
            border: 1px solid var(--border-subtle);
            border-radius: 16px;
            padding: 1.25rem;
            width: 100%;
            max-width: 520px;
            max-height: 85vh;
            display: flex;
            flex-direction: column;
            box-shadow: 0 20px 60px rgba(0,0,0,0.8);
        }
        .modal-overlay {
            opacity: 0;
            transition: opacity 240ms cubic-bezier(.24,.74,.28,1), display 240ms allow-discrete;
        }
        .modal-overlay .modal-dialog {
            transform: translateY(14px) scale(.98);
            transform-origin: center;
            transition: transform 240ms cubic-bezier(.24,.74,.28,1);
        }
        .modal-overlay:is([style*="display: flex"], [style*="display: block"], [style*="display: grid"]) {
            opacity: 1;
        }
        .modal-overlay:is([style*="display: flex"], [style*="display: block"], [style*="display: grid"]) .modal-dialog {
            transform: translateY(0) scale(1);
        }
        @starting-style {
            .modal-overlay:is([style*="display: flex"], [style*="display: block"], [style*="display: grid"]) { opacity: 0; }
            .modal-overlay:is([style*="display: flex"], [style*="display: block"], [style*="display: grid"]) .modal-dialog {
                transform: translateY(14px) scale(.98);
            }
        }
        @supports not (transition-behavior: allow-discrete) {
            .modal-overlay:is([style*="display: flex"], [style*="display: block"], [style*="display: grid"]) {
                animation: modal-overlay-in 240ms cubic-bezier(.24,.74,.28,1);
            }
            .modal-overlay:is([style*="display: flex"], [style*="display: block"], [style*="display: grid"]) .modal-dialog {
                animation: modal-dialog-in 240ms cubic-bezier(.24,.74,.28,1);
            }
        }
        @keyframes modal-overlay-in { from { opacity: 0; } }
        @keyframes modal-dialog-in { from { transform: translateY(14px) scale(.98); } }
        @media (prefers-reduced-motion: reduce) {
            .modal-overlay, .modal-overlay .modal-dialog { transition: none; animation: none !important; }
        }
        .modal-dialog h2 {
            font-family: var(--font-display);
            font-size: 1.05rem;
            font-weight: normal;
            margin-bottom: 0.6rem;
            color: var(--text-main);
            border-bottom: 1px solid var(--border-subtle);
            padding-bottom: 0.4rem;
        }
        .modal-body { flex: 1; overflow-y: auto; padding-right: 4px; }
        .section-header {
            font-size: 0.72rem;
            font-weight: 700;
            text-transform: uppercase;
            letter-spacing: 0.08em;
            color: var(--brand-orange);
            margin: 1rem 0 0.4rem 0;
            border-bottom: 1px dashed var(--border-subtle);
            padding-bottom: 2px;
        }
        #teams-modal .form-row:has(label) { align-items:end; }
        #teams-modal textarea { height:auto; min-height:6em; resize:vertical; }
        #teams-modal label.form-group { font-size:.78rem; font-weight:600; color:var(--text-muted); }
        #teams-modal .form-row:has(> button) { display:flex; flex-wrap:wrap; }
        #teams-modal [hidden] { display:none; }
        #team-feedback { color:var(--brand-teal); }
        .form-row {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 10px;
            margin-bottom: 0.65rem;
            align-items: flex-start;
        }
        .form-group {
            display: flex;
            flex-direction: column;
            gap: 4px;
            margin-bottom: 0.65rem;
            min-width: 0;
        }
        .form-group label, .oauth-fields label {
            font-size: 0.74rem;
            font-weight: 600;
            color: var(--text-muted);
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
        }
        .form-control {
            background: var(--bg-card);
            border: 1px solid var(--border-subtle);
            border-radius: 8px;
            padding: 7px 10px;
            color: var(--text-main);
            font-size: 0.84rem;
            outline: none;
            width: 100%;
            height: 36px;
            box-sizing: border-box;
        }
        .oauth-fields {
            grid-template-columns: repeat(2, minmax(0, 1fr));
            row-gap: 4px;
            align-items: stretch;
            margin-bottom: 1.3rem;
        }
        .oauth-endpoint-label { grid-area: 1 / 1; }
        #cfg-agent-api-key-label { grid-area: 1 / 2; }
        #cfg-agent-base-url { grid-area: 2 / 1; }
        #cfg-agent-api-key, #btn-chatgpt-auth { grid-area: 2 / 2; }
        .oauth-fields .form-control, #btn-chatgpt-auth { height: auto; min-height: 36px; }
        #btn-chatgpt-auth { font-size: .75rem; padding: 4px 8px; }
        #chatgpt-auth-status {
            grid-area: 3 / 1 / 4 / -1;
            font-size: .75rem;
            font-weight: 600;
        }
        #chatgpt-auth-status:empty { display: none; }
        .form-control:focus { border-color: var(--brand-primary); }
        select.form-control { height: 36px; }
        textarea.form-control {
            height: auto;
            min-height: 56px;
            resize: vertical;
            font-family: var(--font-sans);
        }
        
        .checkbox-group { display: flex; align-items: center; gap: 8px; margin: 0.4rem 0; }
        .checkbox-group label { font-size: 0.78rem; color: var(--text-main); cursor: pointer; }
        .form-row > .emotions-control { align-self: end; min-height: 36px; margin: 0 0 0.65rem; }

        ${rgbPickerStyles}

        .modal-note { margin: .35rem 0 .65rem; color: var(--text-muted); font-size: .8rem; line-height: 1.45; }
        .abilities-table { width: 100%; border-collapse: collapse; margin-top: 0.4rem; font-size: 0.78rem; }
        .abilities-table th, .abilities-table td { padding: 6px 8px; text-align: left; border-bottom: 1px solid var(--border-subtle); }
        .abilities-table th { color: var(--text-muted); font-weight: 600; }

        .modal-actions {
            display: flex;
            justify-content: flex-end;
            gap: 8px;
            margin-top: 0.8rem;
            padding-top: 0.8rem;
            border-top: 1px solid var(--border-subtle);
        }
        .modal-btn {
            font-size: 0.82rem;
            font-weight: 700;
            padding: 7px 15px;
            border-radius: 20px;
            border: none;
            cursor: pointer;
        }
        .btn-primary { background: var(--brand-primary); color: var(--theme-on-primary, #000); }
        .btn-secondary { background: var(--bg-card); color: var(--text-main); border: 1px solid var(--border-subtle); }
        .btn-danger { background: var(--brand-red); color: var(--theme-on-primary); }

        #automation-modal { top: var(--automation-viewport-top, 0px); bottom: auto; height: var(--automation-viewport-height, 100dvh); }
        #automation-modal .modal-dialog {
            max-width: 580px; max-height: min(100%, 720px); padding: 0; overflow: hidden;
        }
        #automation-title { flex-shrink: 0; margin: 0; padding: .85rem 1rem .65rem; }
        #automation-body {
            display: flex; flex-direction: column; gap: .75rem; min-height: 0;
            padding: .8rem 1rem; overscroll-behavior: contain;
        }
        #automation-body :is(.form-group, p) { margin: 0; }
        #automation-body .form-group { min-width: 0; }
        #automation-body label.form-group { font-size: .85em; color: var(--text-muted); }
        #automation-body label:has(> input[type=checkbox]) {
            min-height: 44px; display: flex; flex-direction: row-reverse; align-items: center;
            justify-content: flex-end; gap: .5rem; color: var(--text-main);
        }
        #automation-body :is(input:not([type=checkbox]), select, textarea) { min-height: 44px; min-width: 0; }
        .automation-field-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: .75rem; }
        .automation-switches { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 10rem), 1fr)); gap: .45rem; }
        #automation-body fieldset { padding: .65rem; border: 1px solid var(--border-subtle); border-radius: var(--ui-radius); min-width: 0; }
        #automation-body fieldset .form-group + .form-group { margin-top: .45rem; }
        .automation-caption { color: var(--text-muted); font-size: .85em; overflow-wrap: anywhere; white-space: pre-wrap; }
        #automation-footer { flex-shrink: 0; padding: .6rem 1rem; border-top: 1px solid var(--border-subtle); }
        #automation-footer .modal-actions { margin: 0; padding: 0; border: 0; justify-content: space-between; flex-wrap: wrap; }
        #automation-actions { display: flex; flex-wrap: wrap; justify-content: flex-end; margin-inline-start: auto; gap: 8px; }
        #automation-actions > .btn-primary { order: 1; }
        #automation-feedback:not(:empty) { margin: 0 0 .45rem; max-height: 4.5rem; overflow: auto; }
        :is(#automation-modal, #background-chat) .modal-btn { min-height: 44px; padding: .45rem .8rem; border-radius: var(--ui-radius); }
        :is(#automation-modal, #background-chat) .modal-btn:disabled { opacity: .55; cursor: default; }
        .contractor-profile-actions { display: flex; gap: 8px; align-items: stretch; }
        .contractor-profile-actions > :first-child {
            flex: 1;
            min-width: 0;
            text-align: left;
            overflow-wrap: anywhere;
        }

        /* Clear Cache Broom & Glow Animations */
        @keyframes broom-sweep {
            0% { transform: rotate(0deg) scale(1); }
            25% { transform: rotate(-25deg) scale(1.15); }
            50% { transform: rotate(15deg) scale(1.15); }
            75% { transform: rotate(-20deg) scale(1.15); }
            100% { transform: rotate(0deg) scale(1); }
        }

        @keyframes cache-pulse {
            0% { box-shadow: 0 0 0 0 rgba(242, 168, 19, 0.4); border-color: var(--brand-yellow); }
            50% { box-shadow: 0 0 12px 3px rgba(242, 168, 19, 0.6); border-color: var(--brand-teal); }
            100% { box-shadow: 0 0 0 0 rgba(242, 168, 19, 0.4); border-color: var(--brand-yellow); }
        }

        @keyframes success-pop {
            0% { transform: scale(0.9); opacity: 0; }
            50% { transform: scale(1.05); }
            100% { transform: scale(1); opacity: 1; }
        }

        .btn-clearing {
            animation: cache-pulse 1.2s infinite ease-in-out;
            pointer-events: none;
            opacity: 0.85;
        }

        .btn-clearing .sweep-icon {
            display: inline-block;
            animation: broom-sweep 0.6s infinite ease-in-out;
        }

        .btn-cleared {
            animation: success-pop 0.3s ease-out;
            border-color: var(--brand-green) !important;
            color: var(--brand-green) !important;
        }

        .btn-action-busy {
            background: var(--bg-hover) !important;
            border-color: var(--brand-teal) !important;
            color: var(--brand-teal) !important;
            box-shadow: 0 0 12px color-mix(in srgb, var(--brand-teal) 30%, transparent) !important;
            opacity: 0.85;
            pointer-events: none;
        }
        ${mobileSurfaces}
        ${appearanceStyles}
    </style>
</head>
<body>

    <!-- SIDEBAR DRAWER OVERLAY -->
    <div id="sidebar-overlay"></div>

    <!-- SIDEBAR DRAWER -->
    <aside id="sidebar">
        <div class="sidebar-header">
            <div class="sidebar-brand">
                <div class="sidebar-brand-label">
                    <span class="sidebar-wordmark">${htmlText("mobile_federaide")}</span>
                    ${nativeApplicationVersion ? `<span class="sidebar-version"
                        aria-label="${htmlText("mobile_apk_version_label", { version: nativeApplicationVersion })}">${htmlText("mobile_apk_version_display", { version: nativeApplicationVersion })}</span>` : ''}
                </div>
            </div>
            <button class="icon-btn" id="btn-close-drawer" aria-label="${htmlText("mobile_close_menu")}">
                <svg viewBox="0 0 24 24"><path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg>
            </button>
        </div>

        <button class="btn-new-chat-tray" id="btn-tray-new-chat">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z"/></svg>
            <span>${htmlText("mobile_new_conversation")}</span>
        </button>

        <div class="sidebar-scroll">
            <div class="sidebar-section-title">${htmlText("mobile_recent_conversations")}</div>
            <div id="drawer-recents-list" class="recents-list"></div>
            <button id="btn-toggle-all-sessions" class="btn-toggle-all-chats" style="display: none;">${htmlText("mobile_view_all_conversations")}</button>
        </div>

        <div class="sidebar-footer">
            <div class="drawer-voice-row">
                <button class="tray-action-btn" id="btn-tray-voice">
                    <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M12 14a3 3 0 003-3V5a3 3 0 00-6 0v6a3 3 0 003 3zm5-3a5 5 0 01-10 0H5a7 7 0 006 6.92V21h2v-3.08A7 7 0 0019 11z"/></svg>
                    <span>${htmlText('mobile_voice_title')}</span>
                </button>
                <button type="button" class="drawer-voice-switch" id="btn-tray-voice-switch" role="switch"
                    aria-checked="false" aria-label="${htmlText('mobile_voice_enabled')}">
                    <span class="drawer-voice-track" aria-hidden="true"></span>
                </button>
            </div>
            <button class="tray-action-btn" id="btn-tray-settings">
                <svg viewBox="0 0 24 24"><path d="M19.14 12.94c.04-.3.06-.61.06-.94 0-.32-.02-.64-.07-.94l2.03-1.58c.18-.14.23-.41.12-.61l-1.92-3.32c-.12-.22-.37-.29-.59-.22l-2.39.96c-.5-.38-1.03-.7-1.62-.94l-.36-2.54c-.04-.24-.24-.41-.48-.41h-3.84c-.24 0-.43.17-.47.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96c-.22-.08-.47 0-.59.22L2.74 8.87c-.12.21-.08.47.12.61l2.03 1.58c-.05.3-.09.63-.09.94s.02.64.07.94l-2.03 1.58c-.18.14-.23.41-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32c.12-.22.07-.47-.12-.61l-2.01-1.58zM12 15.6c-1.98 0-3.6-1.62-3.6-3.6s1.62-3.6 3.6-3.6 3.6 1.62 3.6 3.6-1.62 3.6-3.6 3.6z"/></svg>
                <span>${htmlText("mobile_global_settings")}</span>
            </button>
            <button class="tray-action-btn" id="btn-tray-agent-edit">
                <svg viewBox="0 0 24 24"><path d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04c.39-.39.39-1.02 0-1.41l-2.34-2.34c-.39-.39-1.02-.39-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z"/></svg>
                <span>${htmlText("mobile_manage_active_agent")}</span>
            </button>
            <button class="tray-action-btn" id="btn-tray-inner-life">
                <svg aria-hidden="true" viewBox="0 0 24 24" fill="none"><path d="M3 12h4l3-6 4 12 3-6h4M4.8 8A8 8 0 0 1 19 7M5 17a8 8 0 0 0 14-1" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>
                <span>${htmlText("mobile_lite_inner_life")}</span>
            </button>
            <button class="tray-action-btn" id="btn-tray-schedules">
                <svg viewBox="0 0 24 24"><path d="M11.99 2C6.47 2 2 6.48 2 12s4.47 10 9.99 10C17.52 22 22 17.52 22 12S17.52 2 11.99 2zM12 20c-4.42 0-8-3.58-8-8s3.58-8 8-8 8 3.58 8 8-3.58 8-8 8zm.5-13H11v6l5.25 3.15.75-1.23-4.5-2.67z"/></svg>
                <span>${htmlText("mobile_task_schedules")}</span>
            </button>
            <button class="tray-action-btn" id="btn-tray-contractors">
                <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M10 4h4a2 2 0 0 1 2 2v1h3a2 2 0 0 1 2 2v3H3V9a2 2 0 0 1 2-2h3V6a2 2 0 0 1 2-2zm0 3h4V6h-4zm-7 7h7v2h4v-2h7v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg>
                <span>${htmlText("mobile_automation_contractors")}</span>
            </button>
            <button class="tray-action-btn" id="btn-tray-background">
                <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M5 3h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-5l-4 4v-4H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zm1 4v2h12V7zm0 4v2h8v-2z"/></svg>
                <span>${htmlText('mobile_automation_background')}</span>
            </button>
            <button class="tray-action-btn" id="btn-tray-teams">
                <svg viewBox="0 0 24 24"><path d="M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z"/></svg>
                <span>${htmlText("mobile_team_workspaces")}</span>
            </button>
            <button class="tray-action-btn" id="btn-tray-mcp">
                <!-- MCP logo from the official Model Context Protocol Go SDK. -->
                <svg aria-hidden="true" viewBox="0 0 180 180" style="fill:none" stroke="currentColor" stroke-width="12" stroke-linecap="round"><path d="M18 84.8528L85.8822 16.9706C95.2548 7.59798 110.451 7.59798 119.823 16.9706V16.9706C129.196 26.3431 129.196 41.5391 119.823 50.9117L68.5581 102.177"/><path d="M69.2652 101.47L119.823 50.9117C129.196 41.5391 144.392 41.5391 153.765 50.9117L154.118 51.2652C163.491 60.6378 163.491 75.8338 154.118 85.2063L92.7248 146.6C89.6006 149.724 89.6006 154.789 92.7248 157.913L105.331 170.52"/><path d="M102.853 33.9411L52.6482 84.1457C43.2756 93.5183 43.2756 108.714 52.6482 118.087V118.087C62.0208 127.459 77.2167 127.459 86.5893 118.087L136.794 67.8822"/></svg>
                <span>${htmlText("mobile_mcp_servers")}</span>
            </button>
            <button class="tray-action-btn" id="btn-tray-directory">
                <svg viewBox="0 0 24 24"><path d="M10 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2h-8l-2-2z"/></svg>
                <span>${htmlText("mobile_files_and_sharing")}</span>
            </button>
        </div>
    </aside>
    
    <!-- MAIN INTERFACE -->
    <main id="app-main">
        <header>
            <div class="header-left">
                <button class="icon-btn" id="btn-open-drawer" title="${htmlText("mobile_menu")}">
                    <svg viewBox="0 0 24 24"><path d="M3 18h18v-2H3v2zm0-5h18v-2H3v2zm0-7v2h18V6H3z"/></svg>
                </button>
                <button class="icon-btn" id="btn-header-termux" title="${htmlText("mobile_lite_terminal")}">
                    <svg viewBox="0 0 24 24"><path d="M20 4H4c-1.1 0-2 .9-2 2v12c0 1.1.89 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.89-2-2-2zm0 14H4V8h16v10zm-2-1h-6v-2h6v2zM7.5 17l-1.41-1.41L8.67 13l-2.58-2.59L7.5 9l4 4-4 4z"/></svg>
                </button>
            </div>

            <div class="header-center">
                <button class="icon-btn" id="btn-theme-toggle" title="${htmlText("mobile_appearance_tone_hint")}">
                    <svg id="theme-moon-icon" viewBox="0 0 24 24" style="display: none;"><path d="M12 3c-4.97 0-9 4.03-9 9s4.03 9 9 9 9-4.03 9-9c0-.46-.04-.92-.1-1.36-.98 1.37-2.58 2.26-4.4 2.26-2.98 0-5.4-2.42-5.4-5.4 0-1.81.89-3.42 2.26-4.4-.44-.06-.9-.1-1.36-.1z"/></svg>
                    <svg id="theme-sun-icon" viewBox="0 0 24 24"><path d="M12 7c-2.76 0-5 2.24-5 5s2.24 5 5 5 5-2.24 5-5-2.24-5-5-5zM2 13h2c.55 0 1-.45 1-1s-.45-1-1-1H2c-.55 0-1 .45-1 1s.45 1 1 1zm18 0h2c.55 0 1-.45 1-1s-.45-1-1-1h-2c-.55 0-1 .45-1 1s.45 1 1 1zM11 2v2c0 .55.45 1 1 1s1-.45 1-1V2c0-.55-.45-1-1-1s-1 .45-1 1zm0 18v2c0 .55.45 1 1 1s1-.45 1-1v-2c0-.55-.45-1-1-1s-1 .45-1 1zM5.99 4.58a.996.996 0 0 0-1.41 0 .996.996 0 0 0 0 1.41l1.06 1.06c.39.39 1.03.39 1.41 0s.39-1.03 0-1.41L5.99 4.58zm12.37 12.37a.996.996 0 0 0-1.41 0 .996.996 0 0 0 0 1.41l1.06 1.06c.39.39 1.03.39 1.41 0s.39-1.03 0-1.41l-1.06-1.06zm1.06-10.96a.996.996 0 0 0 0-1.41.996.996 0 0 0-1.41 0l-1.06 1.06c-.39.39-.39 1.03 0 1.41s1.03.39 1.41 0l1.06-1.06zM7.05 18.36a.996.996 0 0 0 0-1.41.996.996 0 0 0-1.41 0l-1.06 1.06c-.39.39-.39 1.03 0 1.41s1.03.39 1.41 0l1.06-1.06z"/></svg>
                </button>
            </div>

            <div class="header-right">
                <button class="icon-btn" id="btn-background-sessions" style="display:none" hidden aria-label="${htmlText('mobile_automation_background')}"></button>
                <button class="icon-btn btn-chat-empty" id="btn-header-new-chat" title="${htmlText("mobile_new_conversation_2")}">
                    <svg class="new-chat-glyph" viewBox="0 0 24 24"><path d="M21.99 6c0-1.1-.89-2-1.99-2H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h14l4 4-.01-18zM17 13h-4v4h-2v-4H7v-2h4V7h2v4h4v2z"/></svg>
                    <svg class="nomem-ghost" viewBox="-4 -4 32 32" aria-hidden="true">
                        <circle cx="12" cy="12" r="14.7" fill="none" stroke="currentColor" stroke-width="1.3"/>
                        <path fill="currentColor" d="M12 2.8c-4.3 0-7.7 3.6-7.7 8.2 0 2.8-.5 4.7-1.6 6.2-.5.7-.2 1.6.5 1.9 1.3.5 2.5-.2 3.5-.9.8-.5 1.4-.3 2 .5 1 1.2 2.3 2.2 3.4 2.2s2.4-1 3.4-2.2c.6-.8 1.2-1 2-.5 1 .7 2.2 1.4 3.5.9.7-.3 1-1.2.5-1.9-1.1-1.5-1.6-3.4-1.6-6.2 0-4.6-3.5-8.2-7.9-8.2Z"/>
                        <circle cx="9" cy="10.2" r="1.35" fill="var(--bg-base)"/>
                        <circle cx="15" cy="10.2" r="1.35" fill="var(--bg-base)"/>
                        <path d="M10.7 13.3Q12 14.8 13.3 13.3" fill="none" stroke="var(--bg-base)" stroke-width="1.2" stroke-linecap="round"/>
                    </svg>
                </button>
                <button class="icon-btn btn-header-stop" id="btn-header-abort" title="${htmlText("mobile_emergency_abort")}">
                    <svg viewBox="0 0 100 100" style="width: 28px; height: 28px;">
                        <circle cx="50" cy="50" r="48" fill="var(--brand-red, #da6057)"/>
                        <defs>
                            <path id="abort-arrow-seg" d="M 77.2 27.2 A 35.5 35.5 0 0 1 77.2 72.8 L 83.6 74.4 L 66.7 76.7 L 65.2 65.2 L 71.1 67.7 A 27.5 27.5 0 0 0 71.1 32.3 Z" fill="#ffffff"/>
                        </defs>
                        <use href="#abort-arrow-seg"/>
                        <use href="#abort-arrow-seg" transform="rotate(120 50 50)"/>
                        <use href="#abort-arrow-seg" transform="rotate(240 50 50)"/>
                    </svg>
                </button>
            </div>
        </header>

        <!-- STREAMING CHAT AREA -->
        <div id="chat-notice" role="status" hidden></div>
        <div id="chat-container">
            ${freshChatMarkup()}
        </div>

        ${automationPanels('background')}

        <section id="terminal-panel" hidden aria-label="${htmlText('mobile_lite_terminal')}">
            <div class="terminal-heading">
                <div>
                    <strong>${htmlText('mobile_lite_termux_shell')}</strong>
                    <span id="terminal-location"></span>
                </div>
                <div class="terminal-controls">
                    <button id="terminal-expand" type="button"></button>
                    <button id="terminal-hide" type="button">${htmlText('mobile_hide')}</button>
                </div>
            </div>
            <div id="terminal-screen"></div>
            <small id="terminal-status" role="status"></small>
            <div class="terminal-controls">
                <button id="terminal-keyboard" type="button">${htmlText('mobile_lite_terminal_keyboard')}</button>
                <button id="terminal-start" type="button" hidden>${htmlText('mobile_lite_terminal_restart')}</button>
                <button class="terminal-destructive" id="terminal-stop" type="button" disabled>${htmlText('mobile_lite_terminal_end')}</button>
            </div>
            <div class="terminal-controls">
                <button class="modal-btn btn-secondary" data-terminal-key="ctrl" aria-pressed="false">${htmlText("mobile_terminal_ctrl")}</button>
                <button class="modal-btn btn-secondary" data-terminal-key="alt" aria-pressed="false">${htmlText("mobile_terminal_alt")}</button>
                <button class="modal-btn btn-secondary" data-terminal-key="tab">${htmlText("mobile_lite_terminal_tab")}</button>
                <button class="modal-btn btn-secondary" data-terminal-key="escape">${htmlText("mobile_lite_terminal_esc")}</button>
                <button class="modal-btn btn-secondary" data-terminal-key="left" aria-label="${htmlText('mobile_lite_left')}">←</button>
                <button class="modal-btn btn-secondary" data-terminal-key="up" aria-label="${htmlText('mobile_up')}">↑</button>
                <button class="modal-btn btn-secondary" data-terminal-key="down" aria-label="${htmlText('mobile_lite_down')}">↓</button>
                <button class="modal-btn btn-secondary" data-terminal-key="right" aria-label="${htmlText('mobile_lite_right')}">→</button>
            </div>
            <div id="terminal-changes"></div>
        </section>

        <!-- FLOATING INPUT DOCK -->
        <div id="input-dock">
            <div id="provider-timers" hidden></div>
            <div id="embedding-progress" class="memory-operation" hidden>
                <div role="status"></div><progress></progress>
            </div>
            <div id="compression-progress" class="memory-operation" role="status" hidden>${htmlText('mobile_compress_working')}<progress aria-label="${htmlText('mobile_compress_working')}"></progress></div>
            <div id="turn-queue" hidden>
                <button id="steering-now" class="modal-btn btn-secondary" type="button" hidden>${htmlText('mobile_steering_now')}</button>
                <div id="turn-queue-details" aria-live="polite">
                    <div id="turn-queue-label" hidden></div>
                    <div id="turn-queue-next" hidden></div>
                </div>
                <button id="turn-queue-resume" class="modal-btn btn-secondary" type="button" hidden>${htmlText('mobile_lite_resume_queue')}</button>
            </div>
            <div id="suggestions-popup"></div>
            <div id="pending-attachments-bar"></div>

                <div class="composer-activity">
                    <div id="working-indicator" role="status">
                        <canvas id="reactor-canvas" width="36" height="36" aria-hidden="true"></canvas>
                        <span id="working-text"></span>
                    </div>
                    <button id="header-mood" type="button" hidden><span id="header-mood-label"></span><span id="header-affect-badge" hidden></span></button>
                </div>
            <div class="input-capsule" id="input-capsule-dropzone">
                <div id="voice-dictation-status" role="status" aria-live="polite" hidden></div>
                <div class="input-text-row">
                    <canvas id="voice-waterfall" width="288" height="96" hidden aria-hidden="true"></canvas>
                    <textarea id="chat-input" rows="1" placeholder='${htmlText("mobile_ask_what_can_you_do_agent_or_command")}' autofocus></textarea>
                    <textarea id="credential-preview" rows="1" readonly hidden tabindex="-1" aria-hidden="true"></textarea>
                </div>

                <div class="input-controls-row">
                    <label class="attach-btn" title="${htmlText("mobile_attach_file")}">
                        +
                        <input type="file" id="file-picker-input" class="hidden-file-input" multiple>
                    </label>

                    <div class="input-controls-right">
                        <!-- Team Switcher Icon-Only Pill & Dropdown -->
                        <div class="composer-picker composer-team-picker">
                            <div class="model-selector-pill team-icon-pill" id="btn-team-pill" title="${htmlText("mobile_switch_team_workspace")}">
                                <svg viewBox="0 0 24 24" style="width: 14px; height: 14px; fill: currentColor; flex-shrink: 0;"><path d="M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z"/></svg>
                                <span style="font-size: 0.65rem; color: var(--text-dim);">▾</span>
                            </div>

                            <div id="team-dropdown">
                                <div id="dropdown-teams-list" class="dropdown-agents-list"></div>
                                <button class="modal-btn btn-secondary" id="btn-dropdown-manage-teams" style="width: 100%; margin-top: 4px; padding: 6px 10px; font-size: 0.78rem;">${htmlText("mobile_manage_teams")}</button>
                            </div>
                        </div>

                        <!-- Agent Switcher Pill & Dropdown -->
                        <div class="composer-picker">
                            <div class="model-selector-pill" id="btn-header-agent-pill" title="${htmlText("mobile_select_agent")}">
                                <span class="agent-dot" id="header-agent-dot"></span>
                                <span id="header-agent-name">…</span>
                                <span style="font-size: 0.65rem; color: var(--text-dim);">▾</span>
                            </div>

                            <div id="header-agent-dropdown">
                                <div id="dropdown-agents-list" class="dropdown-agents-list"></div>
                                <button class="modal-btn btn-secondary" id="btn-dropdown-manage-agents" style="width: 100%; margin-top: 4px; padding: 6px 10px; font-size: 0.78rem;">${htmlText("mobile_add_agent")}</button>
                            </div>
                        </div>

                        <span id="status-mode" class="badge-pill mode-plan" title="${htmlText("mobile_click_to_cycle_security_permissions")}">${htmlText("mobile_safe")}</span>

                        <span id="status-nomem-badge" class="badge-pill" hidden title="${htmlText('mobile_lite_no_memory_short')}">${htmlText('mobile_lite_nomem_pill')}</span>
                    </div>
                    <button class="send-btn" id="btn-send" title="${htmlText("mobile_voice_send_or_dictate")}">
                        <svg class="send-mic" aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="currentColor"><path d="M12 14a3 3 0 003-3V5a3 3 0 00-6 0v6a3 3 0 003 3zm5-3a5 5 0 01-10 0H5a7 7 0 006 6.92V21h2v-3.08A7 7 0 0019 11z"/></svg>
                        <svg class="send-arrow" viewBox="0 0 24 24"><path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z"/></svg>
                    </button>
                    <div id="background-activity" role="group" aria-label="${htmlText('mobile_activity_group')}" hidden></div>
                </div>
            </div>
        </div>
    </main>

    

    <!-- ONBOARDING MODAL [First-Time Launch] -->
    <div id="onboarding-modal" class="modal-overlay">
        <div class="modal-dialog" style="max-width: 490px; border: 1.5px solid var(--brand-green); box-shadow: 0 10px 40px rgba(140, 200, 75, 0.25);">
            <h2 style="color: var(--brand-green); text-align: center; border: none; padding-bottom: 2px; margin-bottom: 2px;">${htmlText("mobile_welcome_to_federaide")}</h2>
            <p style="color: var(--text-muted); font-size: 0.78rem; text-align: center; margin-bottom: 12px;">${htmlText("mobile_configure_your_primary_agent_to_initialize_the_multi")}</p>
            
            <div class="modal-body">
                <div class="form-row">
                    <div class="form-group">
                        <label>${htmlText("agent_name")}</label>
                        <input type="text" id="onboard-name" class="form-control">
                        <button type="button" class="modal-btn btn-secondary" id="onboard-next-preset" hidden>${htmlText("mobile_next_preset")}</button>
                    </div>
                    <div class="form-group">
                        <label>${htmlText("mobile_color")}</label>
                        ${rgbPicker('onboard-color', 'mobile_color', '#3ddbd9')}
                    </div>
                </div>

                <div class="form-group">
                    <label>${htmlText("agent_backstory")}</label>
                    <textarea id="onboard-backstory" class="form-control" style="min-height: 60px;"></textarea>
                </div>

                <div class="form-row">
                    <div class="form-group">
                        <label>${htmlText("mobile_pronouns")}</label>
                        <select id="onboard-pronouns" class="form-control">
                            <option value="she/her">${htmlText("mobile_she_her")}</option>
                            <option value="he/him">${htmlText("mobile_he_him")}</option>
                            <option value="neither">${htmlText("mobile_neither")}</option>
                        </select>
                    </div>
                    <div class="checkbox-group emotions-control">
                        <input type="checkbox" checked id="onboard-emotions">
                        <label for="onboard-emotions">${htmlText('mobile_lite_emotions_enable')}</label>
                    </div>
                </div>
                <div class="form-row">
                    <div class="form-group">
                        <label>${htmlText("mobile_base_url_preset")}</label>
                        <select id="onboard-base-preset" class="form-control">
                            <option value="https://generativelanguage.googleapis.com/v1beta/openai/">${htmlText("mobile_google_gemini")}</option>
                            <option value="https://openrouter.ai/api/v1">${htmlText("mobile_openrouter")}</option>
                            <option value="https://api.openai.com/v1/">${htmlText("mobile_openai")}</option>
                            <option value="https://api.anthropic.com/v1/">${htmlText("mobile_anthropic")}</option>
                            <option value="https://chatgpt.com/backend-api/codex">${htmlText("mobile_chatgpt_oauth")}</option>
                            <option value="custom">${htmlText("mobile_custom")}</option>
                        </select>
                    </div>
                    <div class="form-group">
                        <label>${htmlText("mobile_model_identifier")}</label>
                        <input type="text" id="onboard-model" class="form-control" value="gemini-3.5-flash-lite">
                    </div>
                </div>

                <div class="form-group">
                    <label>${htmlText("mobile_base_url_endpoint")}</label>
                    <input type="text" id="onboard-base-url" class="form-control" value="https://generativelanguage.googleapis.com/v1beta/openai/">
                </div>

                <div class="form-group">
                    <label id="onboard-api-key-label">${htmlText("api_key")}</label>
                    <input type="password" id="onboard-api-key" class="form-control" placeholder="${htmlText("mobile_enter_api_key")}">
                    <button type="button" class="modal-btn btn-primary" id="btn-onboard-chatgpt-auth" style="display: none; height: 36px; width: 100%; font-size: 0.8rem; background: var(--brand-green); color: var(--theme-on-primary);">${htmlText("mobile_authenticate_with_chatgpt_oauth")}</button>
                    <div id="onboard-chatgpt-status" style="font-size: 0.75rem; margin-top: 3px; font-weight: 600; text-align: center; min-height: 14px;"></div>
                </div>

                <div class="form-group">
                    <label for="onboard-subagent-context">${htmlText('mobile_subagent_context')}</label>
                    <input type="number" min="1000" id="onboard-subagent-context" class="form-control" value="32000" required>
                </div>
                <div id="onboard-status-msg" style="font-size: 0.78rem; text-align: center; margin-top: 4px; min-height: 18px; font-weight: 600;"></div>
            </div>

            <div class="modal-actions" style="border: none; padding-top: 4px;">
                <button class="modal-btn btn-primary" id="btn-onboard-submit" style="background: var(--brand-green); color: var(--theme-on-primary); width: 100%; padding: 10px; font-size: 0.88rem;">${htmlText("mobile_initialize_agent_start")}</button>
            </div>
        </div>
    </div>

    <!-- TOOL CONFIRMATION MODAL -->
    <div id="tool-modal" class="modal-overlay">
        <div class="modal-dialog" style="max-width: 480px;">
            <h2 id="modal-tool-title" style="color: var(--brand-yellow);">${htmlText("mobile_tool_authorization_required")}</h2>
            <div class="modal-body">
                <p id="modal-tool-desc" style="font-size: 0.85rem; color: var(--text-muted);">${htmlText("mobile_the_agent_has_requested_execution_of_the_following")}</p>
                <div id="modal-tool-args"></div>
                
                <div id="clarify-options-container" style="display: none; flex-direction: column; gap: 6px; margin: 10px 0;"></div>
                
                <div id="clarify-input-box" style="display: none; margin-top: 10px;">
                    <label style="font-size: 0.78rem; font-weight: 600; color: var(--text-muted);">${htmlText("mobile_or_type_a_custom_response")}</label>
                    <input type="text" id="clarify-user-input" class="form-control" placeholder="${htmlText("mobile_type_clarification_response")}">
                </div>
            </div>
            <div class="modal-actions" style="justify-content: flex-end; gap: 6px; flex-wrap: wrap;">
                <button class="modal-btn btn-primary" id="btn-approve">${htmlText("mobile_approve")}</button>
                <button class="modal-btn btn-secondary" id="btn-reject" style="color: var(--brand-yellow);">${htmlText("mobile_reject")}</button>
                <button class="modal-btn btn-danger" id="btn-modal-abort">${htmlText("mobile_abort_stop")}</button>
            </div>
        </div>
    </div>

    <!-- AGENT CONFIGURATION MODAL [F4] -->
    <div id="agent-config-modal" class="modal-overlay">
        <div class="modal-dialog">
            <h2 id="agent-editor-title">${htmlText("mobile_agent_configuration")}</h2>
            <div class="modal-body">
                <div class="section-header">${htmlText("mobile_primary_settings")}</div>
                <div class="form-row">
                    <div class="form-group">
                        <label>${htmlText("agent_name")}</label>
                        <input type="text" id="cfg-agent-name" class="form-control">
                        <button type="button" class="modal-btn btn-secondary" id="cfg-agent-next-preset" hidden>${htmlText("mobile_next_preset")}</button>
                    </div>
                    <div class="form-group">
                        <label>${htmlText("agent_color")}</label>
                        ${rgbPicker('cfg-agent-color', 'agent_color', '#3ddbd9')}
                    </div>
                </div>
                <div class="form-group">
                    <label>${htmlText("mobile_backstory")}</label>
                    <textarea id="cfg-agent-backstory" class="form-control"></textarea>
                </div>
                <div class="form-row">
                    <div class="form-group">
                        <label>${htmlText("mobile_pronouns")}</label>
                        <select id="cfg-agent-pronouns" class="form-control">
                            <option value="she/her">${htmlText("mobile_she_her")}</option>
                            <option value="he/him">${htmlText("mobile_he_him")}</option>
                            <option value="neither">${htmlText("mobile_neither")}</option>
                        </select>
                    </div>
                    <div class="checkbox-group emotions-control">
                        <input type="checkbox" id="cfg-agent-emotions">
                        <label for="cfg-agent-emotions">${htmlText('mobile_lite_emotions_enable')}</label>
                    </div>
                </div>
                <div class="form-row">
                    <div class="form-group">
                        <label>${htmlText("mobile_model_identifier")}</label>
                        <input type="text" id="cfg-agent-model" class="form-control">
                    </div>
                    <div class="form-group">
                        <label>${htmlText("mobile_reasoning_effort")}</label>
                        <input id="cfg-agent-reasoning" type="text" class="form-control" list="reasoning-presets" autocapitalize="none" spellcheck="false" pattern="[^ ]+" required>
                        <datalist id="reasoning-presets">
                            <option value="none">${htmlText("mobile_default_none")}</option>
                            <option value="low">${htmlText("mobile_low")}</option>
                            <option value="medium">${htmlText("mobile_medium")}</option>
                            <option value="high">${htmlText("mobile_high")}</option>
                        </datalist>
                    </div>
                </div>
                <div class="form-row">
                    <div class="form-group">
                        <label>${htmlText("mobile_temperature")}</label>
                        <input type="number" id="cfg-agent-temp" class="form-control" step="0.1" min="0" max="2">
                    </div>
                    <div class="form-group">
                        <label>${htmlText("mobile_base_url_preset")}</label>
                        <select id="cfg-agent-base-preset" class="form-control">
                            <option value="https://generativelanguage.googleapis.com/v1beta/openai/">${htmlText("mobile_google_gemini")}</option>
                            <option value="https://openrouter.ai/api/v1">${htmlText("mobile_openrouter")}</option>
                            <option value="https://api.openai.com/v1/">${htmlText("mobile_openai")}</option>
                            <option value="https://api.anthropic.com/v1/">${htmlText("mobile_anthropic")}</option>
                            <option value="https://chatgpt.com/backend-api/codex">${htmlText("mobile_chatgpt_subscription_oauth")}</option>
                            <option value="custom">${htmlText("mobile_custom")}</option>
                        </select>
                    </div>
                </div>
                <div class="form-row oauth-fields">
                    <label for="cfg-agent-base-url" class="oauth-endpoint-label">${htmlText("mobile_base_url_endpoint")}</label>
                    <input type="text" id="cfg-agent-base-url" class="form-control">
                    <label for="cfg-agent-api-key" id="cfg-agent-api-key-label">${htmlText("api_key")}</label>
                    <input type="password" id="cfg-agent-api-key" class="form-control">
                    <button type="button" class="modal-btn btn-primary" id="btn-chatgpt-auth" hidden>${htmlText("mobile_authenticate_oauth")}</button>
                    <div id="chatgpt-auth-status" role="status"></div>
                </div>
                <div class="form-group">
                    <label for="cfg-agent-timeout">${htmlText('mobile_agent_timeout')}</label>
                    <input type="number" min="1" max="2147483647" step="1" id="cfg-agent-timeout" class="form-control" required>
                </div>
                <div class="form-group">
                    <label for="cfg-agent-context">${htmlText('mobile_lite_context_limit')}</label>
                    <input type="number" min="1" id="cfg-agent-context" class="form-control" required>
                </div>
                <div class="form-group">
                    <label for="cfg-agent-subagent-context">${htmlText('mobile_subagent_context')}</label>
                    <input type="number" min="1000" id="cfg-agent-subagent-context" class="form-control" required>
                </div>
                <div class="form-group">
                    <label for="cfg-agent-streaming">${htmlText('mobile_lite_streaming')}</label>
                    <select id="cfg-agent-streaming" class="form-control">
                        <option value="">${htmlText('mobile_lite_streaming_default')}</option>
                        <option value="true">${htmlText('mobile_lite_streaming_on')}</option>
                        <option value="false">${htmlText('mobile_lite_streaming_off')}</option>
                    </select>
                </div>
                <div class="section-header">${htmlText('mobile_lite_inner_life')}</div>

                <div class="form-group">
                    <label for="cfg-agent-affect-history">${htmlText('mobile_affect_history')}</label>
                    <select id="cfg-agent-affect-history" class="form-control">
                        <option value="ephemeral">${htmlText('mobile_affect_ephemeral')}</option>
                        <option value="persistent">${htmlText('mobile_affect_persistent')}</option>
                    </select>
                </div>
                <div class="form-group">
                    <label for="cfg-agent-affect-position">${htmlText('mobile_affect_position')}</label>
                    <select id="cfg-agent-affect-position" class="form-control">
                        <option value="prefix">${htmlText('mobile_affect_prefix')}</option>
                        <option value="suffix">${htmlText('mobile_affect_suffix')}</option>
                    </select>
                </div>
                <div class="form-group">
                    <label for="cfg-agent-expressiveness">${htmlText('mobile_lite_expressiveness')}</label>
                    <select id="cfg-agent-expressiveness" class="form-control">
                        <option value="subtle">${htmlText('mobile_lite_subtle')}</option>
                        <option value="balanced">${htmlText('mobile_lite_balanced')}</option>
                        <option value="expressive">${htmlText('mobile_lite_expressive')}</option>
                    </select>
                </div>
                <div class="form-row">
                    <div class="form-group">
                        <label for="cfg-agent-sensitivity">${htmlText('mobile_lite_sensitivity')}</label>
                        <input type="number" min="0.2" max="3" step="any" id="cfg-agent-sensitivity" class="form-control" required>
                    </div>
                    <div class="form-group">
                        <label for="cfg-agent-resilience">${htmlText('mobile_lite_resilience')}</label>
                        <input type="number" min="0.25" max="4" step="any" id="cfg-agent-resilience" class="form-control" required>
                    </div>
                </div>
                <div class="form-row">
                    <div class="checkbox-group">
                        <input type="checkbox" id="cfg-agent-vision">
                        <label for="cfg-agent-vision">${htmlText("mobile_vision_capable")}</label>
                    </div>
                    <div class="checkbox-group">
                        <input type="checkbox" id="cfg-agent-disable-all">
                        <label for="cfg-agent-disable-all">${htmlText("mobile_disable_all_tools")}</label>
                    </div>
                </div>

                <!-- Backup Failover -->
                <div class="section-header">${htmlText("mobile_backup_provider_failover")}</div>
                <div class="checkbox-group">
                    <input type="checkbox" id="cfg-agent-use-backup">
                    <label for="cfg-agent-use-backup">${htmlText("mobile_enable_automatic_backup_failover")}</label>
                </div>
                <div class="form-row">
                    <div class="form-group">
                        <label>${htmlText("mobile_copy_credentials_from_agent")}</label>
                        <select id="cfg-copy-from-agent" class="form-control">
                            <option value="">${htmlText("mobile_manual_entry")}</option>
                        </select>
                    </div>
                    <div class="form-group">
                        <label>${htmlText("mobile_backup_api_key")}</label>
                        <input type="password" id="cfg-agent-backup-key" class="form-control">
                    </div>
                </div>
                <div class="form-row">
                    <div class="form-group">
                        <label>${htmlText("mobile_backup_model")}</label>
                        <input type="text" id="cfg-agent-backup-model" class="form-control">
                    </div>
                    <div class="form-group">
                        <label>${htmlText("mobile_backup_base_url")}</label>
                        <input type="text" id="cfg-agent-backup-base" class="form-control">
                    </div>
                </div>

                <!-- Tool Abilities Table -->
                <div id="agent-tools-heading" tabindex="-1" class="section-header">${htmlText("mobile_agent_tool_permissions")}</div>
                <p class="modal-note">${htmlText('mobile_ide_agent_tool_help')}</p>
                <table class="abilities-table">
                    <thead>
                        <tr>
                            <th>${htmlText("mobile_tool_name")}</th>
                            <th>${htmlText('mobile_lite_tool_permission')}</th>
                        </tr>
                    </thead>
                    <tbody id="abilities-table-body"></tbody>
                </table>
            </div>
            <div id="cfg-agent-status-msg" style="font-size: 0.78rem; text-align: center; margin-top: 6px; min-height: 18px; font-weight: 600;"></div>
            <div class="modal-actions">
                <button class="modal-btn btn-danger" id="btn-delete-agent">${htmlText("mobile_delete")}</button>
                <button class="modal-btn btn-primary" id="btn-save-agent">${htmlText("mobile_save_changes")}</button>
                <button class="modal-btn btn-secondary" onclick="closeModals()">${htmlText("mobile_cancel")}</button>
            </div>
        </div>
    </div>

    <!-- GLOBAL HARNESS SETTINGS MODAL [F3] -->
    ${appearanceMarkup()}
    <div id="global-settings-modal" class="modal-overlay">
        <div class="modal-dialog">
            <h2>${htmlText("global_harness_settings")}</h2>
            <div class="modal-body">
                <button type="button" class="modal-btn btn-secondary" onclick="openAppearance()">${htmlText('mobile_appearance_title')}</button>
                <div class="section-header">${htmlText("mobile_user_identity")}</div>
                <div class="form-row">
                    <div class="form-group">
                        <label>${htmlText("mobile_user_display_name")}</label>
                        <input type="text" id="cfg-user-name" class="form-control">
                    </div>
                    <div class="form-group">
                        <label>${htmlText("mobile_user_label_color")}</label>
                        ${rgbPicker('cfg-user-color', 'mobile_user_label_color', '#dda0dd')}
                    </div>
                </div>

                <div class="form-row">
                    <div class="form-group">
                        <label for="cfg-chat-alignment">${htmlText('mobile_lite_chat_alignment')}</label>
                        <select id="cfg-chat-alignment" class="form-control">
                            <option value="user_right">${htmlText('mobile_lite_align_user_right')}</option>
                            <option value="agents_right">${htmlText('mobile_lite_align_agents_right')}</option>
                            <option value="both_left">${htmlText('mobile_lite_align_left')}</option>
                            <option value="both_right">${htmlText('mobile_lite_align_right')}</option>
                        </select>
                    </div>
                    <div class="form-group">
                        <label for="cfg-chat-width">${htmlText('mobile_lite_chat_width')}</label>
                        <input type="number" id="cfg-chat-width" class="form-control" min="20" max="100">
                    </div>
                </div>
                <div class="form-group">
                    <label for="cfg-thinking-mode">${htmlText('mobile_thinking_mode')}</label>
                    <select id="cfg-thinking-mode" class="form-control">
                        <option value="compact">${htmlText('mobile_thinking_compact')}</option>
                        <option value="hide">${htmlText('mobile_thinking_hide')}</option>
                        <option value="show">${htmlText('mobile_thinking_show')}</option>
                    </select>
                </div>
                <div class="form-group">
                    <label for="cfg-interrupt-mode">${htmlText('mobile_interrupt_mode')}</label>
                    <select id="cfg-interrupt-mode" class="form-control">
                        <option value="steer">${htmlText('mobile_interrupt_steer')}</option>
                        <option value="immediate">${htmlText('mobile_interrupt_immediate')}</option>
                    </select>
                    <small>${htmlText('mobile_interrupt_note')}</small>
                </div>
                <div class="section-header">${htmlText("mobile_search_scraping_parameters")}</div>
                <div class="form-group">
                    <label for="cfg-image-search-provider">${htmlText('mobile_image_provider')}</label>
                    <select id="cfg-image-search-provider" class="form-control">
                        <option value="openverse">${htmlText('mobile_image_openverse')}</option>
                        <option value="google">${htmlText('mobile_image_google')}</option>
                    </select>
                    <small>${htmlText('mobile_google_images_warning')}</small>
                </div>
                <div class="form-row">
                    <div class="form-group">
                        <label for="cfg-search-provider">${htmlText('mobile_lite_search_provider')}</label>
                        <select id="cfg-search-provider" class="form-control">
                            <option value="duckduckgo">${htmlText('mobile_lite_duckduckgo')}</option>
                            <option value="searxng">${htmlText('mobile_lite_searxng')}</option>
                        </select>
                    </div>
                    <div class="form-group">
                        <label for="cfg-searxng-url">${htmlText('mobile_lite_searxng_url')}</label>
                        <input type="url" id="cfg-searxng-url" class="form-control">
                    </div>
                </div>
                <div class="form-row">
                    <div class="form-group">
                        <label>${htmlText("mobile_search_pacing_delay_sec")}</label>
                        <input type="number" id="cfg-search-delay" class="form-control" min="0" step="any">
                    </div>
                    <div class="form-group">
                        <label>${htmlText("mobile_max_search_results")}</label>
                        <input type="number" id="cfg-max-search-results" class="form-control">
                    </div>
                </div>
                <div class="form-group">
                    <label for="cfg-research-workers">${htmlText('mobile_research_workers')}</label>
                    <input type="number" id="cfg-research-workers" class="form-control" min="1" max="10" step="1" required>
                </div>
                <div class="form-group">
                    <label for="cfg-research-evidence">${htmlText('mobile_research_evidence')}</label>
                    <input type="number" id="cfg-research-evidence" class="form-control" min="2048" max="128000" step="1" required>
                </div>
                <div class="form-group">
                    <label for="cfg-research-length">${htmlText('mobile_research_length')}</label>
                    <input type="number" id="cfg-research-length" class="form-control" min="256" max="32000" step="1" required>
                </div>
                <div class="form-group">
                    <label for="cfg-research-attempts">${htmlText('mobile_research_attempts')}</label>
                    <input type="number" id="cfg-research-attempts" class="form-control" min="10" max="100" step="1" required>
                </div>
                <div class="form-row">
                    <div class="form-group">
                        <label>${htmlText("mobile_scraper_max_bytes")}</label>
                        <input type="number" id="cfg-scraper-max-bytes" class="form-control">
                    </div>
                    <div class="form-group">
                        <label>${htmlText("mobile_scraper_timeout_sec")}</label>
                        <input type="number" id="cfg-scraper-timeout" class="form-control" min="0" step="any">
                    </div>
                </div>
                <div class="form-row">
                    <div class="form-group">
                        <label>${htmlText("mobile_scraper_max_token_limit")}</label>
                        <input type="number" id="cfg-scraper-max-tokens" class="form-control">
                    </div>
                    <div class="form-group">
                        <label>${htmlText("mobile_quota_block_wait_sec")}</label>
                        <input type="number" id="cfg-quota-retry-delay" class="form-control" min="0" step="any">
                    </div>
                </div>

                <div class="section-header">${htmlText("mobile_api_connection_recovery")}</div>
                <div class="form-row">
                    <div class="form-group">
                        <label>${htmlText("mobile_max_connection_retries")}</label>
                        <input type="number" id="cfg-max-api-retries" class="form-control">
                    </div>
                    <div class="form-group">
                        <label>${htmlText("mobile_retry_delay_sec")}</label>
                        <input type="number" id="cfg-api-retry-delay" class="form-control" min="0" step="any">
                    </div>
                </div>

                <div class="form-group">
                    <label for="cfg-stream-retry-delay">${htmlText('mobile_lite_stream_retry')}</label>
                    <input type="number" id="cfg-stream-retry-delay" class="form-control" min="0" step="any">
                </div>
                <div class="form-group">
                    <label for="cfg-tool-display">${htmlText('mobile_lite_tool_display')}</label>
                    <select id="cfg-tool-display" class="form-control">
                        <option value="compact">${htmlText('mobile_lite_tool_compact')}</option>
                        <option value="preview">${htmlText('mobile_lite_tool_preview')}</option>
                    </select>
                </div>
                <div class="form-group">
                    <label for="cfg-voice-waterfall-direction">${htmlText('mobile_voice_waterfall_direction')}</label>
                    <select id="cfg-voice-waterfall-direction" class="form-control">
                        <option value="right-to-left">${htmlText('mobile_voice_waterfall_right_to_left')}</option>
                        <option value="left-to-right">${htmlText('mobile_voice_waterfall_left_to_right')}</option>
                    </select>
                </div>
                <div class="section-header">${htmlText("mobile_intercom_memory")}</div>
                <div class="form-group">
                    <label for="cfg-embedding-provider">${htmlText('embedding_provider_2')}</label>
                    <select id="cfg-embedding-provider" class="form-control">
                        <option value="local">${htmlText('mobile_embedding_local')}</option>
                        <option value="auto">${htmlText('mobile_embedding_auto')}</option>
                        <option value="disabled">${htmlText('mobile_embedding_disabled')}</option>
                        <option value="gemini">Gemini</option>
                        <option value="openai">${htmlText('mobile_embedding_openai')}</option>
                    </select>
                </div>
                <div class="form-group">
                    <label for="cfg-embedding-model">${htmlText('embedding_model')}</label>
                    <input id="cfg-embedding-model" class="form-control" autocapitalize="none">
                </div>
                <div class="form-group">
                    <label for="cfg-embedding-url">${htmlText('embedding_base_url_optional')}</label>
                    <input id="cfg-embedding-url" type="url" class="form-control" autocapitalize="none">
                </div>
                <button class="modal-btn btn-secondary" type="button" onclick="openEmbeddingKey()">${htmlText('embedding_api_key_online_models')}</button>

                <div class="form-row">
                    <div class="form-group">
                        <label>${htmlText("mobile_tool_visibility")}</label>
                        <select id="cfg-tool-vis" class="form-control">
                            <option value="private">${htmlText("mobile_private_hidden_behind_stubs")}</option>
                            <option value="public">${htmlText("mobile_public_broadcast_immediately")}</option>
                        </select>
                    </div>
                    <div class="form-group">
                        <label>${htmlText("mobile_verbatim_messages_to_keep")}</label>
                        <input type="number" id="cfg-keep-verbatim-count" class="form-control" min="1">
                    </div>
                    <div class="form-group">
                        <label for="cfg-tool-output-lines">${htmlText("mobile_automation_output_lines")}</label>
                        <input type="number" id="cfg-tool-output-lines" class="form-control" min="1">
                    </div>
                </div>
                <div class="section-header">${htmlText('mobile_appearance_background')}</div>
                <div class="form-group">
                    <label for="cfg-background-file">${htmlText('mobile_appearance_background_png')}</label>
                    <input id="cfg-background-file" type="file" accept="image/png,.png">
                    <p id="cfg-background-status" class="appearance-hint" role="status" hidden></p>
                    <div><button type="button" id="cfg-background-remove" class="modal-btn btn-secondary" disabled>${htmlText('mobile_appearance_background_remove')}</button></div>
                </div>
                <div class="background-controls">
                    <label class="form-group" for="cfg-background-blur">
                        <span>${htmlText('mobile_appearance_background_blur')} · <output id="cfg-background-blur-value" for="cfg-background-blur"></output></span>
                        <input id="cfg-background-blur" type="range" min="0" max="40" value="12">
                    </label>
                    <label class="form-group" for="cfg-background-transparency">
                        <span>${htmlText('mobile_appearance_background_transparency')} · <output id="cfg-background-transparency-value" for="cfg-background-transparency"></output></span>
                        <input id="cfg-background-transparency" type="range" min="0" max="100" value="65">
                    </label>
                </div>
                <label class="form-group">${htmlText('mobile_bg_layout')}
                    <select class="form-control" id="cfg-background-layout">
                        <option value="cover">${htmlText("mobile_bg_cover")}</option>
                        <option value="contain">${htmlText("mobile_bg_contain")}</option>
                        <option value="scale">${htmlText("mobile_bg_scale")}</option>
                        <option value="tile">${htmlText("mobile_bg_tile")}</option>
                    </select>
                </label>
                <label class="form-group" for="cfg-background-scale">
                    <span>${htmlText("mobile_bg_scale")} · <output id="cfg-background-scale-value"></output></span>
                    <input id="cfg-background-scale" type="range" min="5" max="300" value="100">
                </label>
                <label class="form-group" for="cfg-background-x">
                    <span>${htmlText("mobile_bg_x")} · <output id="cfg-background-x-value"></output></span>
                    <input id="cfg-background-x" type="range" min="0" max="100" value="50">
                </label>
                <label class="form-group" for="cfg-background-y">
                    <span>${htmlText("mobile_bg_y")} · <output id="cfg-background-y-value"></output></span>
                    <input id="cfg-background-y" type="range" min="0" max="100" value="50">
                </label>
            </div>
            <div class="modal-actions">
                <button class="modal-btn btn-primary" id="btn-save-global">${htmlText("mobile_save_all")}</button>
                <button class="modal-btn btn-secondary" onclick="closeModals()">${htmlText("mobile_cancel")}</button>
            </div>
        </div>
    </div>

    <div id="workspace-directory-modal" class="modal-overlay" role="dialog" aria-modal="true" aria-labelledby="workspace-directory-title">
        <form id="workspace-directory-form" class="modal-dialog">
            <h2 id="workspace-directory-title">${htmlText('mobile_workspace_directory')}</h2>
            <div class="modal-body">
                <label for="workspace-directory-path">${htmlText('mobile_enter_target_workspace_directory_path')}</label>
                <input id="workspace-directory-path" class="form-control" required>
            </div>
            <div class="modal-actions">
                <button id="workspace-directory-cancel" type="button" class="modal-btn btn-secondary">${htmlText('mobile_cancel')}</button>
                <button type="submit" class="modal-btn btn-primary">${htmlText('mobile_ide_save')}</button>
            </div>
        </form>
    </div>

    <div id="command-output-modal" class="modal-overlay">
        <div class="modal-dialog">
            <h2 id="command-output-title"></h2>
            <div class="modal-body"><pre id="command-output-content"></pre></div>
            <div class="modal-actions">
                <button class="modal-btn btn-secondary" onclick="closeModals()">${htmlText('mobile_close')}</button>
            </div>
        </div>
    </div>

    <div id="command-language-modal" class="modal-overlay">
        <div class="modal-dialog">
            <h2>${htmlText('mobile_lite_language')}</h2>
            <div id="command-language-options" class="modal-body"></div>
            <div class="modal-actions">
                <button class="modal-btn btn-secondary" onclick="closeModals()">${htmlText('mobile_cancel')}</button>
            </div>
        </div>
    </div>

    <div id="commands-modal" class="modal-overlay">
        <div class="modal-dialog">
            <h2>${htmlText('mobile_lite_commands')}</h2>
            <input type="search" id="command-filter" class="form-control" placeholder="${htmlText('mobile_lite_command_search')}" aria-label="${htmlText('mobile_lite_command_search')}">
            <div id="command-list" class="modal-body" style="display:grid; gap:6px;"></div>
            <div class="modal-actions">
                <button class="modal-btn btn-secondary" onclick="closeModals()">${htmlText('mobile_close')}</button>
            </div>
        </div>
    </div>

    <div id="inner-life-modal" class="modal-overlay">
        <div class="modal-dialog">
            <h2 class="affect-heading"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none"><path d="M3 12h4l3-6 4 12 3-6h4M4.8 8A8 8 0 0 1 19 7M5 17a8 8 0 0 0 14-1" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>${htmlText('mobile_lite_inner_life')}</h2>
            <select id="inner-life-agent" class="form-control" aria-label="${htmlText('mobile_lite_agent')}"></select>
            <div class="modal-body" id="inner-life-body" aria-live="polite"></div>
            <div class="modal-actions">
                <button class="modal-btn btn-secondary" id="inner-life-refresh">${htmlText('mobile_lite_refresh')}</button>
                <button class="modal-btn btn-secondary" id="inner-life-edit">${htmlText('mobile_lite_agent_settings')}</button>
                <button class="modal-btn btn-secondary" onclick="closeModals()">${htmlText('mobile_close')}</button>
            </div>
        </div>
    </div>

    ${automationPanels()}

    <!-- TEAMS MODAL [F1] -->
    <div id="teams-modal" class="modal-overlay">
        <div class="modal-dialog" style="max-width: 680px; max-height: 90vh;">
            <div style="border-bottom: 1px solid var(--border-subtle); padding-bottom: 0.6rem; margin-bottom: 0.75rem;">
                <div style="display:flex; align-items:center; justify-content:space-between; gap:.6rem;">
                    <h2 style="margin: 0; border: none; padding: 0;">${htmlText("mobile_team_workspaces_remote_git")}</h2>
                    <button type="button" id="btn-add-team" class="modal-btn btn-secondary">${htmlText("mobile_add_team")}</button>
                </div>
                <div style="display: flex; align-items: center; gap: 6px; margin-top: 6px;">
                    <span style="font-size: 0.72rem; color: var(--text-dim); text-transform: uppercase; letter-spacing: 0.05em; font-weight: 600;">${htmlText("mobile_active_team")}</span>
                    <span id="active-team-header-pill" class="badge-pill" style="border: 1px solid var(--brand-teal); color: var(--brand-teal); font-size: 0.72rem; text-transform: uppercase;">…</span>
                </div>
            </div>

            <div class="modal-body">
                <div class="section-header" id="team-form-title">${htmlText("mobile_create_or_edit_team_workspace")}</div>
                <div class="form-row">
                    <div class="form-group">
                        <label>${htmlText("mobile_team_name")}</label>
                        <input type="text" id="team-name-input" class="form-control" placeholder="${htmlText("mobile_e_g_scraper_team")}">
                    </div>
                    <div class="form-group">
                        <label for="team-folder-input">${htmlText("mobile_folder_name_or_path")}</label>
                        <input type="text" id="team-folder-input" class="form-control" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="${htmlText("mobile_e_g_teamscraper")}">
                    </div>
                </div>

                <small id="team-path-hint" hidden>${htmlText("mobile_team_path_hint")}</small>
                <div class="section-header">${htmlText("mobile_team_git")}</div>
                <label class="form-group">${htmlText("mobile_remote_url")}<input class="form-control" type="password" id="team-Remote" autocomplete="off" autocapitalize="none" spellcheck="false">
                </label>
                <div class="form-row">
                    <label class="form-group">${htmlText("mobile_git_username")}<input class="form-control" type="password" id="team-GitUser" autocomplete="off" autocapitalize="none" spellcheck="false">
                    </label>
                    <label class="form-group">${htmlText("mobile_pat_short")}<input class="form-control" type="password" id="team-GitPAT" autocomplete="off" autocapitalize="none" spellcheck="false">
                    </label>
                </div>
                <div class="section-header">${htmlText("mobile_workspace_git_title")}</div>
                <small id="team-workspace-path"></small>
                <label class="form-group">${htmlText("mobile_remote_url")}<input class="form-control" type="password" id="team-WorkspaceRemote" autocomplete="off" autocapitalize="none" spellcheck="false"></label>
                <div class="form-row">
                    <label class="form-group">${htmlText("mobile_git_username")}<input class="form-control" type="password" id="team-WorkspaceUser" autocomplete="off" autocapitalize="none" spellcheck="false"></label>
                    <label class="form-group">${htmlText("mobile_pat_short")}<input class="form-control" type="password" id="team-WorkspacePAT" autocomplete="off" autocapitalize="none" spellcheck="false"></label>
                </div>
                <div class="form-row" id="workspace-git-actions" hidden>
                    <button type="button" class="modal-btn btn-secondary" id="btn-team-workspace_pull">${htmlText("mobile_pull")}</button>
                    <button type="button" class="modal-btn btn-secondary" id="btn-team-workspace_push">${htmlText("mobile_push")}</button>
                    <button type="button" class="modal-btn btn-secondary" id="btn-team-workspace_sync">${htmlText("mobile_sync_now")}</button>
                    <button type="button" class="modal-btn btn-secondary" id="btn-team-workspace_off">${htmlText("mobile_workspace_git_off")}</button>
                </div>
                <div class="section-header">${htmlText("mobile_team_identity")}</div>
                <textarea class="form-control" id="team-identity" rows="4" aria-label="${htmlText("mobile_team_identity")}">
                </textarea>
                <div class="section-header">${htmlText("mobile_team_channel")}</div>
                <label class="form-group">${htmlText("https_relay_repo_url")}<input class="form-control" type="password" id="team-Relay" autocomplete="off" autocapitalize="none" spellcheck="false">
                </label>
                <div class="form-row">
                    <label class="form-group">${htmlText("relay_git_username")}<input class="form-control" type="password" id="team-RelayUser" autocomplete="off" autocapitalize="none" spellcheck="false">
                    </label>
                    <label class="form-group">${htmlText("mobile_pat_short")}<input class="form-control" type="password" id="team-RelayPAT" autocomplete="off" autocapitalize="none" spellcheck="false">
                    </label>
                </div>
                <small>${htmlText('mobile_team_token_scope')}</small>
                <label class="form-group">${htmlText("mobile_team_psk")}<input class="form-control" type="password" id="team-Seed" autocomplete="off" autocapitalize="none" spellcheck="false">
                </label>
                <div id="team-folder-review" role="alert" hidden>
                    <p id="team-folder-question"></p>
                    <p id="team-folder-paths" style="white-space:pre-wrap;overflow-wrap:anywhere"></p>
                    <div class="form-row">
                        <button type="button" class="modal-btn btn-primary" id="team-folder-confirm"></button>
                        <button type="button" class="modal-btn btn-secondary" id="team-folder-cancel">${htmlText("mobile_cancel")}</button>
                    </div>
                </div>
                <div id="team-access-warning" role="alert" hidden>
                    <p id="team-access-text"></p>
                    <button type="button" id="team-relay-continue" class="modal-btn btn-secondary" hidden>${htmlText("mobile_relay_continue")}</button>
                </div>
                <p class="appearance-hint" id="team-create-hint">${htmlText("mobile_team_create_hint")}</p>
                <div class="form-row">
                    <button class="modal-btn btn-primary" id="btn-save-team">
                        <span id="btn-save-team-label">${htmlText("mobile_save_team")}</span>
                    </button>
                    <button type="button" class="modal-btn btn-secondary" id="btn-team-restore">${htmlText("mobile_restore")}</button>
                </div>
                <div id="team-existing-actions">
                    <div class="section-header">${htmlText("mobile_team_git")}</div>
                    <div class="form-row">
                        <button type="button" class="modal-btn btn-secondary" id="btn-team-pull">${htmlText("mobile_pull")}</button>
                        <button type="button" class="modal-btn btn-secondary" id="btn-team-push">${htmlText("mobile_push")}</button>
                        <button type="button" class="modal-btn btn-secondary" id="btn-team-sync">${htmlText("mobile_sync_now")}</button>
                    </div>
                    <div class="section-header">${htmlText("mobile_team_peers")}</div>
                    <div id="team-peer-list" style="display:grid;gap:8px;overflow-wrap:anywhere"></div>
                    <div class="form-row">
                        <button type="button" class="modal-btn btn-secondary" id="btn-team-publish">${htmlText("mobile_team_publish")}</button>
                        <button type="button" class="modal-btn btn-secondary" id="btn-team-peers">${htmlText("sync_list_peer_teams_on")}</button>
                    </div>
                </div>
                <button type="button" class="modal-btn btn-secondary" hidden id="team-install-git">${htmlText("mobile_team_install_git")}</button>
                <p id="team-feedback" role="status">
                </p>

                <div class="section-header">${htmlText("mobile_registered_teams")}</div>
                <div id="teams-list-container" style="display: flex; flex-direction: column; gap: 8px; min-height: 80px;"></div>

            </div>
            
            <div class="modal-actions" style="display: flex; justify-content: flex-end; align-items: center;">
                <button class="modal-btn btn-secondary" onclick="closeModals()">${htmlText("mobile_close")}</button>
            </div>
        </div>
    </div>

    <!-- TEAM DELETE MODAL -->
    <dialog id="team-git-conflict" aria-labelledby="merge-heading" aria-describedby="merge-message">
        <h3 id="merge-heading" tabindex="-1" autofocus>${htmlText('mobile_team_git_conflict')}</h3>
        <strong id="merge-team"></strong>
        <p id="merge-revisions"></p>
        <p id="merge-message"></p>
        <button id="merge-local" class="modal-btn btn-secondary">${htmlText('mobile_team_git_local')}</button>
        <button id="merge-remote" class="modal-btn btn-secondary">${htmlText('mobile_team_git_remote')}</button>
        <button id="merge-back" class="modal-btn btn-secondary" hidden>${htmlText('mobile_merge_back')}</button>
        <button id="merge-confirm" class="modal-btn" hidden>${htmlText('mobile_merge_confirm')}</button>
    </dialog>
    <div id="team-delete-modal" class="modal-overlay">
        <div class="modal-dialog" style="max-width: 440px; border: 1.5px solid var(--brand-red);">
            <h2 style="color: var(--brand-red);">${htmlText("mobile_delete_team_workspace")}</h2>
            <div class="modal-body">
                <p style="font-size: 0.85rem; color: var(--text-main);" id="team-del-prompt-text"></p>
            </div>
            <div class="modal-actions">
                <button class="modal-btn btn-secondary" id="btn-del-unregister" style="color:var(--brand-yellow);">${htmlText("mobile_unregister_only")}</button>
                <button class="modal-btn btn-secondary" onclick="document.getElementById('team-delete-modal').style.display='none'">${htmlText("mobile_cancel")}</button>
            </div>
        </div>
    </div>

    <!-- FIND & REPLACE MODAL [Ctrl+F Parity] -->
    <div id="find-replace-modal" class="modal-overlay">
        <div class="modal-dialog" style="max-width: 460px;">
            <h2 style="color: var(--brand-primary);">${htmlText("mobile_find_replace")}</h2>
            <div class="modal-body">
                <div class="form-group">
                    <label>${htmlText("mobile_find")}</label>
                    <input type="text" id="fr-find-input" class="form-control" placeholder="${htmlText("mobile_search_text")}">
                </div>
                <div class="form-group">
                    <label>${htmlText("mobile_replace")}</label>
                    <input type="text" id="fr-replace-input" class="form-control" placeholder="${htmlText("mobile_replace_with")}">
                </div>
                <div class="checkbox-group">
                    <input type="checkbox" id="fr-case-cb">
                    <label for="fr-case-cb">${htmlText("mobile_match_case")}</label>
                </div>
                <div id="fr-status-msg" style="font-size: 0.78rem; color: var(--brand-yellow); min-height: 16px; margin-top: 4px;"></div>
            </div>
            <div class="modal-actions" style="flex-wrap: wrap; justify-content: space-between;">
                <div style="display: flex; gap: 6px;">
                    <button class="modal-btn btn-secondary" id="fr-btn-prev">${htmlText("mobile_prev")}</button>
                    <button class="modal-btn btn-primary" id="fr-btn-next">${htmlText("mobile_next")}</button>
                </div>
                <div style="display: flex; gap: 6px;">
                    <button class="modal-btn btn-secondary" id="fr-btn-replace" style="color: var(--brand-yellow);">${htmlText("mobile_replace_2")}</button>
                    <button class="modal-btn btn-danger" id="fr-btn-all">${htmlText("mobile_all")}</button>
                    <button class="modal-btn btn-secondary" onclick="closeModals()">${htmlText("mobile_close")}</button>
                </div>
            </div>
        </div>
    </div>

    ${ideMarkup()}
    <script>
        function formatMobileText(template, values) {
            return template.replace(/[{]([a-zA-Z0-9_]+)[}]/g, function (placeholder, key) {
                return Object.prototype.hasOwnProperty.call(values, key) ? values[key] : placeholder;
            });
        }
    // --- REACT NATIVE IPC RELAY LAYER ---
    const canEmbedYouTube = ${enableYouTube};
    const appWebView = window.ReactNativeWebView && {
        // Authenticate top-page messages even on Android's legacy JavaScript interface.
        postMessage: message => window.ReactNativeWebView?.postMessage(${JSON.stringify(webViewToken)} + message),
    };
    let bridgeListeners = [];

    // --- ZERO-DEPENDENCY SYNTH SOUND EFFECTS & HAPTICS ---
    let audioCtx = null;
    function getAudioCtx() {
        if (!audioCtx) {
            const AudioClass = window.AudioContext || window.webkitAudioContext;
            if (AudioClass) audioCtx = new AudioClass();
        }
        if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
        return audioCtx;
    }
    // Unlock Audio Context on first interaction
    ['click', 'touchstart', 'keydown'].forEach(evt => {
        document.addEventListener(evt, () => getAudioCtx(), { once: true });
    });

    function vibrateSend(hold = false) {
        const duration = hold ? 160 : 65;
        if (navigator.vibrate?.(duration)) return;
        appWebView?.postMessage(JSON.stringify({ type: '_send_vibration', hold }));
    }

    const soundFX = {
        // Crisp whoosh/pop on prompt submission (restored original tone with boosted volume)
        send: () => {
            try {
                const ctx = getAudioCtx(); if (!ctx) return;
                const now = ctx.currentTime;
                const osc = ctx.createOscillator();
                const gain = ctx.createGain();
                osc.type = 'sine';
                osc.frequency.setValueAtTime(280, now);
                osc.frequency.exponentialRampToValueAtTime(750, now + 0.10);
                gain.gain.setValueAtTime(0.45, now);
                gain.gain.exponentialRampToValueAtTime(0.001, now + 0.10);
                osc.connect(gain); gain.connect(ctx.destination);
                osc.start(now); osc.stop(now + 0.10);

            } catch(e) {}
        },
        // Double electronic tech blip for tool calls & tool authorization
        toolCall: () => {
            sendUIHaptic();
            try {
                const ctx = getAudioCtx(); if (!ctx) return;
                const now = ctx.currentTime;
                [840, 1150].forEach((freq, i) => {
                    const osc = ctx.createOscillator();
                    const gain = ctx.createGain();
                    const start = now + (i * 0.06);
                    osc.type = 'sine';
                    osc.frequency.setValueAtTime(freq, start);
                    gain.gain.setValueAtTime(0.14, start);
                    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.06);
                    osc.connect(gain); gain.connect(ctx.destination);
                    osc.start(start); osc.stop(start + 0.06);
                });
            } catch(e) {}
        },
        // Soft confirmation blip for tool results
        toolResult: () => {
            try {
                const ctx = getAudioCtx(); if (!ctx) return;
                const now = ctx.currentTime;
                const osc = ctx.createOscillator();
                const gain = ctx.createGain();
                osc.type = 'triangle';
                osc.frequency.setValueAtTime(540, now);
                gain.gain.setValueAtTime(0.12, now);
                gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
                osc.connect(gain); gain.connect(ctx.destination);
                osc.start(now); osc.stop(now + 0.12);
            } catch(e) {}
        },
        // Harmonic 3-tone chime for incoming agent response
        agentChime: () => {
            sendUIHaptic(true);
            try {
                const ctx = getAudioCtx(); if (!ctx) return;
                const now = ctx.currentTime;
                [659.25, 987.77, 1318.51].forEach((freq, i) => { // E5 -> B5 -> E6
                    const osc = ctx.createOscillator();
                    const gain = ctx.createGain();
                    const start = now + (i * 0.07);
                    osc.type = 'sine';
                    osc.frequency.setValueAtTime(freq, start);
                    gain.gain.setValueAtTime(0.16, start);
                    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.35);
                    osc.connect(gain); gain.connect(ctx.destination);
                    osc.start(start); osc.stop(start + 0.35);
                });
            } catch(e) {}
        }
    };

        window.electronAPI = {
            getPathForFile: (file) => file.name || '',
            openDirectoryDialog: openWorkspaceDirectoryDialog,
            openExternal: (url) => {
                if (appWebView && appWebView.postMessage) {
                    appWebView.postMessage(JSON.stringify({ type: "_open_url", url: url }));
                } else {
                    window.open(url, '_blank');
                }
            },
            renderMarkdown: (text) => {
                return renderMarkdownText(text);
            },
            escapeHtml: (text) => text ? text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;') : '',
            onBridgeMessage: (callback) => {
                bridgeListeners.push(callback);
                return () => {
                    bridgeListeners = bridgeListeners.filter(cb => cb !== callback);
                };
            },
            sendToBridge: (payload) => {
                if (appWebView && appWebView.postMessage) {
                    appWebView.postMessage(JSON.stringify(payload));
                }
            }
        };

        window.__receiveFromBridge = function(rawMsg) {
            try {
                const msg = typeof rawMsg === 'string' ? JSON.parse(rawMsg) : rawMsg;
                if (bridgeListeners.length === 0) {
                    window.__pendingQueue = window.__pendingQueue || [];
                    window.__pendingQueue.push(msg);
                } else {
                    bridgeListeners.forEach(cb => cb(msg));
                }
            } catch (err) {
                console.error("[IPC Relay Parse Error]", err);
            }
        };

        window.addEventListener('message', (e) => window.__receiveFromBridge(e.data));
        document.addEventListener('message', (e) => window.__receiveFromBridge(e.data));

        const RANDOM_PLACEHOLDERS = [
            ${scriptText("mobile_ask_what_tools_do_you_have")},
            ${scriptText("mobile_ask_what_memories_do_you_have")},
            ${scriptText("mobile_ask_what_skills_do_you_have")},
            ${scriptText("mobile_ask_what_can_you_do")},
            ${scriptText("mobile_ask_who_are_you")}
        ];

        function setRandomPlaceholder() {
            const inputEl = document.getElementById('chat-input');
            if (inputEl) {
                const choice = RANDOM_PLACEHOLDERS[Math.floor(Math.random() * RANDOM_PLACEHOLDERS.length)];
                inputEl.placeholder = choice;
            }
        }

        document.addEventListener('DOMContentLoaded', () => {
            setRandomPlaceholder();
            setTimeout(() => {
                window.electronAPI.sendToBridge({ action: "get_status" });
                window.electronAPI.sendToBridge({ action: "get_global_settings" });
                window.electronAPI.sendToBridge({ action: "get_sessions" });
                window.electronAPI.sendToBridge({ action: "get_teams" });
                if (window.__pendingQueue && window.__pendingQueue.length > 0) {
                    window.__pendingQueue.forEach(m => {
                        bridgeListeners.forEach(cb => cb(m));
                    });
                    window.__pendingQueue = [];
                }
            }, 100);
        });

        // --- MARKDOWN & KATEX INITIALIZATION ENGINE ---
        function initMarkdownEngine() {
            if (window._markdownInitialized) return;
            if (!window.marked) return;

            try {
                const katexExt = window.markedKatex || (window['marked-katex-extension'] && window['marked-katex-extension'].default) || window['marked-katex-extension'];
                if (katexExt && typeof katexExt === 'function') {
                    window.marked.use(katexExt({
                        throwOnError: false,
                        nonStandard: true
                    }));
                }
            } catch (e) {
                console.error("KaTeX extension init error:", e);
            }

            const renderer = new window.marked.Renderer();

            // Clickable external links
            renderer.link = function(href, title, text) {
                if (typeof href === 'object' && href.href) {
                    text = href.text;
                    title = href.title;
                    href = href.href;
                }
                const titleAttr = title ? ' title="' + title + '"' : '';
                return '<a href="' + href + '" target="_blank" rel="noopener noreferrer"' + titleAttr + '>' + text + '</a>';
            };

            // Responsive Horizontal Scroll Table Container
            renderer.table = function(header, body) {
                if (typeof header === 'object' && header.header) {
                    var h = header.header;
                    var b = header.rows ? header.rows.join('') : '';
                    return '<div class="table-container"><table><thead>' + h + '</thead><tbody>' + b + '</tbody></table></div>';
                }
                return '<div class="table-container"><table><thead>' + header + '</thead><tbody>' + body + '</tbody></table></div>';
            };

            // Syntax Highlighted Code Blocks with Top-Right Verbatim Copy Action
            renderer.code = function(code, language) {
                if (typeof code === 'object' && code.text) {
                    language = code.lang;
                    code = code.text;
                }
                const lang = (language || '').trim();
                const validLang = Boolean(lang && window.hljs && window.hljs.getLanguage(lang));
                let highlighted = code;
                try {
                    if (window.hljs) {
                        highlighted = validLang
                            ? window.hljs.highlight(code, { language: lang, ignoreIllegals: true }).value
                            : window.hljs.highlightAuto(code).value;
                    }
                } catch (e) {
                    highlighted = code;
                }
                const langClass = validLang ? ' language-' + lang : '';
                const displayLang = lang || ${scriptText('mobile_lite_code_label')};
                
                return '<div class="code-block-wrapper">' +
                    '<div class="code-header-bar">' +
                    '<span>' + displayLang + '</span>' +
                    '<button class="code-copy-btn" onclick="copyCodeBlock(this)">' +
                    '<svg viewBox="0 0 24 24"><path d="M16 1H4c-1.1 0-2 .9-2 2v14h2V3h12V1zm3 4H8c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h11c1.1 0 2-.9 2-2V7c0-1.1-.9-2-2-2zm0 16H8V7h11v14z"/></svg>' +
                    '<span>${htmlText("mobile_copy")}</span>' +
                    '</button>' +
                    '</div>' +
                    '<pre><code class="hljs' + langClass + '">' + highlighted + '</code></pre>' +
                    '</div>';
            };

            window.marked.setOptions({
                breaks: true,
                gfm: true,
                renderer: renderer
            });

            window._markdownInitialized = true;
        }

        // Verbatim Code Copy Handler
        window.copyCodeBlock = function(btn) {
            const wrapper = btn.closest('.code-block-wrapper');
            const codeEl = wrapper.querySelector('pre code');
            const textToCopy = codeEl.innerText || codeEl.textContent;

            if (navigator.clipboard && navigator.clipboard.writeText) {
                navigator.clipboard.writeText(textToCopy);
            } else {
                const ta = document.createElement('textarea');
                ta.value = textToCopy;
                ta.style.position = 'fixed';
                ta.style.opacity = '0';
                document.body.appendChild(ta);
                ta.select();
                try { document.execCommand('copy'); } catch(e) {}
                document.body.removeChild(ta);
            }

            const span = btn.querySelector('span');
            if (span) span.innerText = ${scriptText("mobile_copied")};
            btn.classList.add('copied');
            setTimeout(() => {
                if (span) span.innerText = ${scriptText("mobile_copy")};
                btn.classList.remove('copied');
            }, 2000);
        };

        function renderMarkdownText(text) {
            if (!text) return '';
            initMarkdownEngine();

            var mathList = [];

            function addBlock(mathStr) {
                var id = 'KATEXBLOCK' + mathList.length + 'KATEX';
                mathList.push({ type: 'block', math: mathStr });
                return '\\n\\n' + id + '\\n\\n';
            }

            function addInline(mathStr) {
                var id = 'KATEXINLINE' + mathList.length + 'KATEX';
                mathList.push({ type: 'inline', math: mathStr });
                return id;
            }

            // 1. Extract Display Math ($$...$$, \\[...\\], and \\begin{matrix}...\\end{matrix})
            var str = text.replace(/\\$\\$([\\s\\S]+?)\\$\\$/g, function(m, math) {
                return addBlock(math);
            });

            str = str.replace(/\\\\\\[([\\s\\S]+?)\\\\\\]/g, function(m, math) {
                return addBlock(math);
            });

            str = str.replace(/(\\\\begin\\{(?:matrix|pmatrix|bmatrix|Bmatrix|vmatrix|Vmatrix|aligned|align|align\\*|equation|equation\\*|cases)\\}[\\s\\S]+?\\\\end\\{(?:matrix|pmatrix|bmatrix|Bmatrix|vmatrix|Vmatrix|aligned|align|align\\*|equation|equation\\*|cases)\\})/g, function(m, math) {
                return addBlock(math);
            });

            // 2. Extract Inline Math (\\(...\\) and $...$)
            str = str.replace(/\\\\\\(([\\s\\S]+?)\\\\\\)/g, function(m, math) {
                return addInline(math);
            });

            str = str.replace(/(?<!\\\\|\\$)\\$([^\\$\\n]+?)(?<!\\\\|\\$)\\$/g, function(m, math) {
                if (/^[0-9]/.test(math.trim())) return m; // Leave currency ($5, $100) intact
                return addInline(math);
            });

            // 3. Parse Markdown (All math symbols _, &, \\\\ are protected from markdown corruption)
            var html = '';
            try {
                if (window.marked) {
                    html = window.marked.parse(str);
                } else {
                    html = str.replace(/\\n/g, '<br>');
                }
            } catch (e) {
                html = str.replace(/\\n/g, '<br>');
            }

            if (!window.DOMPurify) return window.electronAPI.escapeHtml(text).replace(/\\n/g, '<br>');
            html = window.DOMPurify.sanitize(html, { FORBID_TAGS: ['style', 'form'], FORBID_ATTR: ['style'] });

            // 4. Unwrap paragraph wrappers around block math placeholders
            html = html.replace(/<p>\\s*(KATEXBLOCK[0-9]+KATEX)\\s*<\\/p>/g, '$1');

            // 5. Replace alphanumeric placeholders directly with compiled KaTeX HTML
            html = html.replace(/KATEX(BLOCK|INLINE)([0-9]+)KATEX/g, function(m, type, idxStr) {
                var idx = parseInt(idxStr, 10);
                var item = mathList[idx];
                if (!item) return m;

                var isBlock = (item.type === 'block');
                try {
                    if (window.katex) {
                        return window.katex.renderToString(item.math.trim(), {
                            displayMode: isBlock,
                            throwOnError: false
                        });
                    }
                } catch (e) {
                    console.error("KaTeX compilation error:", e);
                }
                const escaped = window.electronAPI.escapeHtml(item.math);
                return isBlock ? '$$' + escaped + '$$' : '$' + escaped + '$';
            });

            return html;
        }

        // Post-processing KaTeX pass supporting matrix environments
        function applyLatexPass(element) {
            if (window.renderMathInElement && element) {
                try {
                    window.renderMathInElement(element, {
                        delimiters: [
                            { left: '$$', right: '$$', display: true },
                            { left: '$', right: '$', display: false },
                            { left: '\\\\(', right: '\\\\)', display: false },
                            { left: '\\\\[', right: '\\\\]', display: true },
                            { left: '\\\\begin{bmatrix}', right: '\\\\end{bmatrix}', display: true },
                            { left: '\\\\begin{pmatrix}', right: '\\\\end{pmatrix}', display: true },
                            { left: '\\\\begin{matrix}', right: '\\\\end{matrix}', display: true },
                            { left: '\\\\begin{aligned}', right: '\\\\end{aligned}', display: true },
                            { left: '\\\\begin{equation}', right: '\\\\end{equation}', display: true },
                            { left: '\\\\begin{cases}', right: '\\\\end{cases}', display: true },
                            { left: '\\\\begin{align}', right: '\\\\end{align}', display: true }
                        ],
                        throwOnError: false
                    });
                } catch (e) {
                    console.error("KaTeX Auto-Render error:", e);
                }
            }
        }

        // --- RENDERER ENGINE ---
        const chatContainer = document.getElementById('chat-container');
        const chatInput = document.getElementById('chat-input');
        const inputCapsule = document.getElementById('input-capsule-dropzone');
        const statusMode = document.getElementById('status-mode');
        const workingIndicator = document.getElementById('working-indicator');
        const workingText = document.getElementById('working-text');
        const reactorCanvas = document.getElementById('reactor-canvas');
        const reactorCtx = reactorCanvas ? reactorCanvas.getContext('2d') : null;
        const suggestionsPopup = document.getElementById('suggestions-popup');
        const sidebar = document.getElementById('sidebar');
        const sidebarOverlay = document.getElementById('sidebar-overlay');
        const drawerRecentsList = document.getElementById('drawer-recents-list');
        const btnToggleAllSessions = document.getElementById('btn-toggle-all-sessions');
        const welcomeHero = document.getElementById('welcome-hero');
        const headerAgentDropdown = document.getElementById('header-agent-dropdown');
        const dropdownAgentsList = document.getElementById('dropdown-agents-list');
        const headerAgentSearch = document.getElementById('header-agent-search');

        let reactorAnimId = null;
        let reactorAngle = 0;
        let reactorColor = "#3ddbd9";
        const workingAgentsMap = new Map();
        const agentActivities = new Map();
        const agentPhaseLabels = {
            compression: ${scriptText('activity_compression')},
            oauth_refresh: ${scriptText('activity_oauth_refresh')},
            backstories: ${scriptText('activity_backstories')}
        };
        let sessionToken = null;
        let currentSuggestions = [];
        let selectedSuggestionIdx = -1;
        let currentPrefix = "";
        let cachedUserName = localStorage.getItem("federaide-username") || '';
        let cachedUserColor = localStorage.getItem("federaide-usercolor") || "#dda0dd";
        let cachedAgents = [];
        let activeAgentName = "";
        let defaultAgentName = null;
        let cachedSessions = [];
        let showAllSessions = false;
        const activeAgentMessages = new Map();
        let editingTeamPath = null;
        let teamEditSequence = 0;
        let teamCredentialPresence = {};
        let pendingDeleteTeam = null;
        let cachedTeams = [];

        function hexToRgba(hex, alpha = 1) {
            let c = (hex || '#3ddbd9').replace('#', '');
            if (c.length === 3) c = c.split('').map(x => x + x).join('');
            const num = parseInt(c, 16) || 0;
            return 'rgba(' + ((num >> 16) & 255) + ',' + ((num >> 8) & 255) + ',' + (num & 255) + ',' + alpha + ')';
        }

        function drawReactorFrame() {
            if (!reactorCtx) return;
            const w = 36, h = 36, cx = 18, cy = 18;
            reactorCtx.clearRect(0, 0, w, h);
            reactorAngle += 0.07;

            const nucleusPulse = 2.0 + Math.sin(reactorAngle * 2.5) * 0.4;
            reactorCtx.beginPath();
            reactorCtx.arc(cx, cy, nucleusPulse, 0, Math.PI * 2);
            reactorCtx.fillStyle = '#ffffff';
            reactorCtx.shadowColor = reactorColor;
            reactorCtx.shadowBlur = 8;
            reactorCtx.fill();
            reactorCtx.shadowBlur = 0;

            const orbits = [
                { tilt: 0, rx: 13.5, ry: 4.8, speed: 1.0, offset: 0 },
                { tilt: Math.PI / 3, rx: 13.5, ry: 4.8, speed: 1.2, offset: 2.1 },
                { tilt: (2 * Math.PI) / 3, rx: 13.5, ry: 4.8, speed: -1.1, offset: 4.2 }
            ];

            const trailSegments = 20;
            const maxTrailAngle = Math.PI;

            orbits.forEach(orb => {
                reactorCtx.save();
                reactorCtx.translate(cx, cy);
                reactorCtx.rotate(orb.tilt);

                const currentPhase = reactorAngle * orb.speed + orb.offset;
                const direction = orb.speed >= 0 ? 1 : -1;

                for (let i = 0; i < trailSegments; i++) {
                    const frac1 = i / trailSegments;
                    const frac2 = (i + 1) / trailSegments;
                    const t1 = currentPhase - direction * (frac1 * maxTrailAngle);
                    const t2 = currentPhase - direction * (frac2 * maxTrailAngle);
                    const alpha = Math.pow(1 - frac1, 2.2) * 0.85;
                    const lineWidth = Math.max(0.5, (1 - frac1) * 1.8);

                    reactorCtx.beginPath();
                    reactorCtx.ellipse(0, 0, orb.rx, orb.ry, 0, direction > 0 ? t2 : t1, direction > 0 ? t1 : t2, false);
                    reactorCtx.strokeStyle = hexToRgba(reactorColor, alpha);
                    reactorCtx.lineWidth = lineWidth;
                    reactorCtx.stroke();
                }

                const ex = orb.rx * Math.cos(currentPhase);
                const ey = orb.ry * Math.sin(currentPhase);
                reactorCtx.beginPath();
                reactorCtx.arc(ex, ey, 1.5, 0, Math.PI * 2);
                reactorCtx.fillStyle = '#ffffff';
                reactorCtx.shadowColor = reactorColor;
                reactorCtx.shadowBlur = 8;
                reactorCtx.fill();
                reactorCtx.restore();
            });

            reactorAnimId = requestAnimationFrame(drawReactorFrame);
        }

        function startReactorAnimation(color = "#3ddbd9") {
            reactorColor = color;
            if (!reactorAnimId) drawReactorFrame();
        }

        function stopReactorAnimation() {
            if (reactorAnimId) {
                cancelAnimationFrame(reactorAnimId);
                reactorAnimId = null;
            }
        }

        function updateMultiAgentWorkingState(agentName, isWorking, color) {
            if (!agentName) return;
            if (isWorking) {
                workingAgentsMap.set(agentName, color || getAgentColor(agentName));
            } else {
                workingAgentsMap.delete(agentName);
            }

            if (!isWorking && agentName === activeAgentName) refreshHeaderMood();
            else updateHeaderMood();
            renderWorkingAgents();
        }

        function renderWorkingAgents() {
            const activeList = Array.from(workingAgentsMap.entries());
            for (const agent of agentActivities.keys()) {
                if (!workingAgentsMap.has(agent)) activeList.push([agent, getAgentColor(agent)]);
            }
            if (activeList.length === 0) {
                workingIndicator.style.display = "none";
                workingIndicator.dataset.active = "false";
                stopReactorAnimation();
                workingText.innerHTML = "";
                return;
            }

            workingIndicator.style.display = "flex";
            workingIndicator.dataset.active = "true";
            const primaryColor = activeList[0][1] || "var(--brand-teal)";
            startReactorAnimation(primaryColor);

            if (agentActivities.size) {
                workingText.textContent = activeList.map(([agent]) => agentActivities.has(agent)
                    ? agent + ' · ' + agentActivities.get(agent) : agent).join(' / ');
                return;
            }
            workingText.textContent = activeList.length === 1
                ? formatMobileText(${scriptText("mobile_lite_agent_is_working")}, { agent: activeList[0][0] })
                : formatMobileText(${scriptText("mobile_lite_agents_are_working")}, { count: activeList.length });
        }

        function sendUIHaptic(hold = false) {
            appWebView?.postMessage(JSON.stringify({ type: '_ui_haptic', hold }));
        }
        function pressFeedback(event) {
            if (!event.isTrusted || event.isPrimary === false || event.button > 0) return;
            const control = event.composedPath().find(node => node instanceof Element && (
                node.matches('button, a[href], summary, select, [role="button"], [role="tab"], [role="option"], label.attach-btn, input[type="checkbox"], .model-selector-pill, #status-mode') ||
                (typeof node.onclick === 'function' && node.tabIndex >= 0)
            ));
            if (!control || control.disabled || control.getAttribute('aria-disabled') === 'true') return;
            if (control.id !== 'btn-send') sendUIHaptic();
            if (control.closest('#mobile-ide') && !document.getElementById('ide-buffers').hidden) return;
            if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
            const abort = control.id === 'btn-header-abort';
            const target = abort ? control.querySelector('svg') || control : control;
            const frames = abort ? [{ transform: 'rotate(0deg)' }, { transform: 'rotate(360deg)' }]
                : [{ transform: 'translateX(0)' }, { transform: 'translateX(-2.5px)', offset: .25 },
                   { transform: 'translateX(2px)', offset: .53 }, { transform: 'translateX(-.75px)', offset: .78 },
                   { transform: 'translateX(0)' }];
            target.animate(frames, { duration: abort ? 520 : 260, easing: 'cubic-bezier(.22,.63,.27,1)' });
        }
        document.addEventListener('pointerdown', pressFeedback, true);
        document.addEventListener('click', event => { if (!event.detail) pressFeedback(event); }, true);

        let teamSwitchTimer;
        function sendToBridge(payload) {
            if (payload.action === 'switch_team') {
                if (teamSwitchTimer) return;
                teamSwitchTimer = setTimeout(() => {
                    showNotice(${scriptText('mobile_team_waiting')});
                    teamSwitchTimer = setTimeout(() => {
                        teamSwitchTimer = null;
                        showNotice(${scriptText('mobile_team_no_reply')});
                        sendToBridge({ action: 'get_teams' });
                    }, 18000);
                }, 2000);
            }
            window.electronAPI.sendToBridge(payload);
        }

        function stripRichTags(text) {
            if (!text) return "";
            return text.replace(/\\[\\/\\]/g, "").replace(/\\[\\/?(bold|dim|italic|underline|\\#[a-fA-F0-9]{6}|[a-zA-Z]+)(?:\\s+[a-zA-Z0-9#_]+)?\\]/g, "");
        }

        function closeModals() {
            closeChatViewer();
            resetTeamSecrets();
            closeAppearance();
            queueMicrotask(advanceInteraction);
            document.querySelectorAll('.modal-overlay:not(#tool-modal)').forEach(m => m.style.display = 'none');
            headerAgentDropdown.classList.remove('open');
            resetScheduleForm();
            chatInput.focus();
        }

        ${onboardingPersonaCode()}

        // --- ONBOARDING MODAL ENGINE ---
        function showOnboardingModal() {
            const modal = document.getElementById('onboarding-modal');
            if (!modal || modal.style.display === 'flex') return;

            const persona = pickOnboardingPersona(cachedAgents);
            wirePersonaPicker('onboard', persona.name, true);
            for (const field of ['name', 'color', 'backstory', 'pronouns']) {
                document.getElementById('onboard-' + field).value = persona[field];
            }
            syncRGBPicker('onboard-color');

            const presetSelect = document.getElementById('onboard-base-preset');
            const baseUrlInput = document.getElementById('onboard-base-url');
            const modelInput = document.getElementById('onboard-model');
            const authBtn = document.getElementById('btn-onboard-chatgpt-auth');
            const apiKeyInput = document.getElementById('onboard-api-key');
            const apiKeyLabel = document.getElementById('onboard-api-key-label');
            const statusEl = document.getElementById('onboard-chatgpt-status');

            function updateOnboardPreset(val) {
                if (val !== 'custom') {
                    baseUrlInput.value = val;
                }
                if (val === "https://generativelanguage.googleapis.com/v1beta/openai/") {
                    modelInput.value = "gemini-3.5-flash-lite";
                } else if (val === "https://openrouter.ai/api/v1") {
                    modelInput.value = "google/gemini-3.5-flash-lite";
                } else if (val === "https://api.openai.com/v1/") {
                    modelInput.value = "gpt-5.5";
                } else if (val === "https://api.anthropic.com/v1/") {
                    modelInput.value = "claude-3-5-sonnet";
                } else if (val === "https://chatgpt.com/backend-api/codex") {
                    modelInput.value = "gpt-5.5";
                }

                if (val === "https://chatgpt.com/backend-api/codex") {
                    authBtn.style.display = "block";
                    apiKeyInput.style.display = "none";
                    apiKeyLabel.style.display = "none";
                    if (statusEl) statusEl.style.display = "block";
                } else {
                    authBtn.style.display = "none";
                    apiKeyInput.style.display = "block";
                    apiKeyLabel.style.display = "block";
                    if (statusEl) {
                        statusEl.style.display = "none";
                        statusEl.innerHTML = '';
                    }
                }
            }

            if (presetSelect && !presetSelect._hasListener) {
                presetSelect.addEventListener('change', (e) => updateOnboardPreset(e.target.value));
                presetSelect._hasListener = true;
            }

            if (authBtn && !authBtn._hasListener) {
                authBtn.onclick = () => {
                    authBtn.disabled = true;
                    authBtn.innerText = ${scriptText("mobile_waiting_for_browser_sign_in")};
                    if (statusEl) statusEl.innerHTML = '<span style="color: var(--brand-teal);">${htmlText("mobile_please_complete_sign_in_in_your_browser")}</span>';
                    sendToBridge({ action: "start_chatgpt_oauth" });
                };
                authBtn._hasListener = true;
            }

            modal.style.display = 'flex';
            setTimeout(() => { document.getElementById('onboard-api-key')?.focus(); }, 100);
        }

        document.addEventListener('DOMContentLoaded', () => {
            const btnSubmit = document.getElementById('btn-onboard-submit');
            if (btnSubmit) {
                btnSubmit.onclick = () => {
                    const name = (document.getElementById('onboard-name')?.value || '').trim();
                    const model = (document.getElementById('onboard-model')?.value || '').trim();
                    const baseUrl = (document.getElementById('onboard-base-url')?.value || '').trim();
                    let apiKey = (document.getElementById('onboard-api-key')?.value || '').trim();
                    const preset = document.getElementById('onboard-base-preset')?.value;
                    const statusMsg = document.getElementById('onboard-status-msg');

                    if (preset === "https://chatgpt.com/backend-api/codex" && !apiKey) {
                        apiKey = "CHATGPT_OAUTH_ACTIVE";
                    }

                    if (!apiKey) {
                        if (statusMsg) statusMsg.innerHTML = '<span style="color: var(--brand-red);">${htmlText("mobile_api_key_cannot_be_empty")}</span>';
                        return;
                    }
                    if (!name) {
                        if (statusMsg) statusMsg.innerHTML = '<span style="color: var(--brand-red);">${htmlText("mobile_agent_name_cannot_be_empty")}</span>';
                        return;
                    }

                    if (!document.getElementById('onboard-subagent-context').reportValidity()) return;
                    btnSubmit.disabled = true;
                    btnSubmit.innerText = ${scriptText("saving_agent")};
                    if (statusMsg) statusMsg.innerHTML = '<span style="color: var(--brand-yellow);">${htmlText("mobile_saving_agent_settings")}</span>';

                    const fields = {
                        name: name,
                        onboarding_persona: document.getElementById('onboard-next-preset').value,
                        color: (document.getElementById('onboard-color')?.value || '#3ddbd9').trim(),
                        backstory: (document.getElementById('onboard-backstory')?.value || '').trim(),
                        model: model,
                        reasoning_effort: 'none',
                        temperature: 1.0,
                        base_url: baseUrl,
                        api_key: apiKey,
                        pronouns: document.getElementById('onboard-pronouns').value,
                        subagent_max_tokens: document.getElementById('onboard-subagent-context').valueAsNumber,
                        enable_emotions: document.getElementById('onboard-emotions').checked,
                        is_capable_vision: true,
                        disable_all_tools: false,
                        use_backup: false,
                        backup_model: '',
                        backup_base_url: '',
                        backup_api_key: '',
                        enabled_tools: ["read", "fetch_url"],
                        disabled_tools: []
                    };

                    sendToBridge({
                        action: "save_agent_data",
                        fields,
                        is_new: true,
                        old_name: name
                    });
                };
            }
        });

        function toggleDrawer(open) {
            if (open) {
                sidebar.classList.add('open');
                sidebarOverlay.classList.add('active');
                sendToBridge({ action: "get_sessions" });
            } else {
                sidebar.classList.remove('open');
                sidebarOverlay.classList.remove('active');
            }
        }

        const credentialPreview = document.getElementById('credential-preview');
        chatInput.addEventListener('scroll', () => {
            if (!credentialPreview.hidden) credentialPreview.scrollTop = chatInput.scrollTop;
        });
        function adjustTextareaHeight() {
            const masked = maskedCredentialCommand(chatInput.value);
            chatInput.classList.toggle('masked-command', !!masked);
            credentialPreview.hidden = !masked;
            credentialPreview.value = masked;
            chatInput.style.height = 'auto';
            chatInput.style.height = Math.min(chatInput.scrollHeight, 100) + 'px';
            if (masked) credentialPreview.scrollTop = chatInput.scrollTop;
        }

        function setPromptText(text) {
            chatInput.value = text;
            adjustTextareaHeight();
            chatInput.focus();
        }

        ${freshChatScript()}

        function updateViewportHeight() {
            if (window.visualViewport) {
                const vh = window.visualViewport.height;
                const offsetTop = window.visualViewport.offsetTop || 0;
                document.documentElement.style.setProperty('--automation-viewport-height', vh + 'px');
                document.documentElement.style.setProperty('--automation-viewport-top', offsetTop + 'px');
                for (const surface of document.querySelectorAll('#app-main, #mobile-ide')) {
                    surface.style.height = vh + 'px';
                    surface.style.top = offsetTop + 'px';
                }
            }
            if (window.scrollY !== 0 || window.scrollX !== 0) {
                window.scrollTo(0, 0);
            }
            document.body.scrollTop = 0;
            document.documentElement.scrollTop = 0;
        }

        if (window.visualViewport) {
            window.visualViewport.addEventListener('resize', updateViewportHeight);
            window.visualViewport.addEventListener('scroll', () => {
                updateViewportHeight();
            });
        }
        window.addEventListener('resize', updateViewportHeight);
        window.addEventListener('scroll', () => {
            updateViewportHeight();
        });

        // Prevent root document bounce/pull from lifting the entry dock
        document.addEventListener('touchmove', (e) => {
            if (!e.target.closest('#chat-container, #background-transcript, #background-pending, #background-interject, #automation-feedback') &&
                !e.target.closest('.modal-body') && 
                !e.target.closest('.sidebar-scroll') && 
                !e.target.closest('.dropdown-agents-list') && 
                !e.target.closest('#suggestions-popup') && 
                !e.target.closest('#chat-input, #terminal-panel, #mobile-ide')) {
                e.preventDefault();
            }
        }, { passive: false });

        // A refresh can arrive between pointerdown and click. Keep live rows
        // attached unless the actual roster or active team changed.
        function updateTeamRoster(teams) {
            if (!Array.isArray(teams)) return;
            const unchanged = teams.length === cachedTeams.length && teams.every((team, i) =>
                team.path === cachedTeams[i].path && team.name === cachedTeams[i].name &&
                team.is_active === cachedTeams[i].is_active);
            const list = document.getElementById('dropdown-teams-list');
            if (unchanged && list.childElementCount) return;
            cachedTeams = teams;
            renderTeamDropdown();
            renderRegisteredTeams();
        }

        function renderTeamDropdown() {
            const listEl = document.getElementById('dropdown-teams-list');
            listEl.replaceChildren();
            if (!cachedTeams.length) {
                listEl.textContent = ${scriptText('mobile_no_teams_registered')};
                return;
            }
            cachedTeams.forEach(function(t) {
                const isActive = !!t.is_active;
                const item = document.createElement('div');
                item.className = 'dropdown-agent-item ' + (isActive ? 'active' : '');
                item.tabIndex = 0;
                item.setAttribute('role', 'button');
                item.innerHTML = '<div style="display:flex; align-items:center; gap:8px; overflow:hidden; min-width:0;">' +
                    '<span style="font-size:0.85rem; flex-shrink:0;">📁</span>' +
                    '<div style="overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">' +
                        '<div style="font-weight:' + (isActive ? '700' : '500') + '; color:' + (isActive ? 'var(--brand-teal)' : 'var(--text-main)') + '; font-size:0.82rem; text-overflow:ellipsis; overflow:hidden;">' + window.electronAPI.escapeHtml(t.name) + '</div>' +
                        '<div style="font-size:0.68rem; color:var(--text-dim); text-overflow:ellipsis; overflow:hidden;">' + window.electronAPI.escapeHtml(t.path) + '</div>' +
                    '</div>' +
                '</div>' +
                (isActive ? '<span style="font-size:0.75rem; color:var(--brand-teal); font-weight:bold; flex-shrink:0; margin-left:6px;">✓</span>' : '');

                item.onclick = function(e) {
                    e.stopPropagation();
                    if (!isActive) {
                        sendToBridge({ action: "switch_team", path: t.path, name: t.name });
                    }
                    const teamDd = document.getElementById('team-dropdown');
                    if (teamDd) teamDd.classList.remove('open');
                };
                item.onkeydown = function(e) {
                    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
                        e.preventDefault();
                        (e.key === 'ArrowUp' ? item.previousElementSibling : item.nextElementSibling)?.focus();
                        return;
                    }
                    if (e.key !== 'Enter' && e.key !== ' ') return;
                    e.preventDefault();
                    item.click();
                    chatInput.focus();
                };

                listEl.appendChild(item);
            });
        }

        const btnTeamPill = document.getElementById('btn-team-pill');
        if (btnTeamPill) {
            btnTeamPill.onclick = function(e) {
                e.stopPropagation();
                headerAgentDropdown.classList.remove('open');
                const teamDd = document.getElementById('team-dropdown');
                if (teamDd) {
                    teamDd.classList.toggle('open');
                    if (teamDd.classList.contains('open')) {
                        sendToBridge({ action: "get_teams" });
                    }
                }
            };
        }

        const btnManageTeamsDropdown = document.getElementById('btn-dropdown-manage-teams');
        if (btnManageTeamsDropdown) {
            btnManageTeamsDropdown.onclick = function(e) {
                e.stopPropagation();
                const teamDd = document.getElementById('team-dropdown');
                if (teamDd) teamDd.classList.remove('open');
                openTeamsModal();
            };
        }

        const btnManageAgentsDropdown = document.getElementById('btn-dropdown-manage-agents');
        if (btnManageAgentsDropdown) {
            btnManageAgentsDropdown.onclick = function(e) {
                e.stopPropagation();
                headerAgentDropdown.classList.remove('open');
                openAgentConfig(undefined, 'add');
            };
        }

        document.addEventListener('click', (e) => {
            if (!e.target.closest('#btn-header-agent-pill, #header-agent-dropdown, #btn-send')) {
                headerAgentDropdown.classList.remove('open');
            }
            if (!e.target.closest('#btn-team-pill') && !e.target.closest('#team-dropdown')) {
                const teamDd = document.getElementById('team-dropdown');
                if (teamDd) teamDd.classList.remove('open');
            }
            const link = e.target.closest('a');
            if (link && link.href) {
                const href = link.getAttribute('href') || link.href;
                if (href.startsWith('http://') || href.startsWith('https://') || href.startsWith('mailto:')) {
                    e.preventDefault();
                    window.electronAPI.openExternal(link.href);
                }
            }
        });



        const triggerAbort = function() {
            sendToBridge({ action: "abort" });
            workingAgentsMap.clear(); agentActivities.clear();
            workingIndicator.style.display = "none";
            workingIndicator.dataset.active = "false";
            stopReactorAnimation();
            refreshHeaderMood();
            showNotice(${scriptText("mobile_lite_operation_aborted")}, false);
        };

        let isChatEmpty = true;
        let isNoMemorySession = false;

        function updateNewChatButtonState() {
            const btn = document.getElementById('btn-header-new-chat');
            if (!btn) return;

            btn.classList.remove('btn-chat-empty', 'btn-chat-nomem');

            btn.classList.toggle('btn-chat-nomem', isNoMemorySession);
            document.getElementById('status-nomem-badge').hidden = !isNoMemorySession;
            refreshHeaderMood();

            if (isChatEmpty) {
                if (isNoMemorySession) {
                    btn.title = ${scriptText("mobile_no_memory_session_active_click_to_toggle_normal")};
                } else {
                    btn.classList.add('btn-chat-empty');
                    btn.title = ${scriptText("mobile_empty_chat_click_to_toggle_no_memory_session")};
                }
            } else {
                btn.title = isNoMemorySession ? ${scriptText("mobile_lite_new_from_no_memory")} : ${scriptText("mobile_new_conversation")};
            }
        }

        const btnHeaderAbort = document.getElementById('btn-header-abort') || document.getElementById('btn-abort');
        if (btnHeaderAbort) {
            btnHeaderAbort.onclick = triggerAbort;
        }

        document.getElementById('btn-header-termux').onclick = () => showTerminal(true);

        const btnHeaderNewChat = document.getElementById('btn-header-new-chat');
        if (btnHeaderNewChat) {
            btnHeaderNewChat.onclick = function() {
                if (isChatEmpty) {
                    isNoMemorySession = !isNoMemorySession;
                    sendToBridge({ action: "clear_all", no_memory: isNoMemorySession });
                    updateNewChatButtonState();
                } else {
                    isNoMemorySession = false;
                    sendToBridge({ action: "clear_all", no_memory: false });
                    isChatEmpty = true;
                    updateNewChatButtonState();
                }
            };
        }

        function openMcpModal() {
            appWebView?.postMessage(JSON.stringify({ type: '_mcp_editor' }));
        }

        // Header Agent Dropdown with Long-Press Default Setting
        function renderHeaderAgentDropdown(filter) {
            dropdownAgentsList.innerHTML = '';
            const q = (filter || '').toLowerCase().trim();
            const agentsList = (cachedAgents && cachedAgents.length > 0) 
                ? cachedAgents 
                : [{ name: activeAgentName, color: "var(--brand-teal)", model: ''  }];
                
            const filtered = agentsList.filter(function(a) { return a.name.toLowerCase().includes(q); });

            filtered.forEach(function(a) {
                const model = a.active_model || a.model || '';
                const isActive = (a.name.toLowerCase() === activeAgentName.toLowerCase());
                const isDefault = (defaultAgentName && a.name.toLowerCase() === defaultAgentName.toLowerCase());
                const item = document.createElement('div');
                item.className = 'dropdown-agent-item ' + (isActive ? 'active' : '');
                item.innerHTML = '<div style="display:flex; align-items:center; gap:8px;">' +
                    '<span style="width:10px; height:10px; border-radius:50%; background:' + (a.color || 'var(--brand-teal)') + '; flex-shrink:0;"></span>' +
                    '<span style="font-weight:' + (isActive ? '700' : '500') + ';">' + window.electronAPI.escapeHtml(a.name) + (isDefault ? ' <span title="${htmlText('mobile_lite_default_agent')}" style="color:var(--brand-yellow); font-size:0.78rem;">★</span>' : '') + '</span>' +
                    '</div>' +
                    '<span style="font-size:0.75rem; color:var(--text-dim);">' + window.electronAPI.escapeHtml(model.split('/').slice(1).join('/') || model) + (isActive ? ' ✓' : '') + '</span>';

                let pressTimer = null;
                let isLongPress = false;

                function startPress() {
                    isLongPress = false;
                    pressTimer = setTimeout(function() {
                        isLongPress = true;
                        if (navigator.vibrate) navigator.vibrate([40, 60]);
                        defaultAgentName = a.name;
                        sendToBridge({ action: "set_default_agent", name: a.name });
                        renderHeaderAgentDropdown("");
                    }, 500);
                }

                function cancelPress() {
                    if (pressTimer) {
                        clearTimeout(pressTimer);
                        pressTimer = null;
                    }
                }

                item.addEventListener('touchstart', startPress, { passive: true });
                item.addEventListener('touchend', cancelPress);
                item.addEventListener('touchcancel', cancelPress);
                item.addEventListener('touchmove', cancelPress, { passive: true });

                item.addEventListener('mousedown', startPress);
                item.addEventListener('mouseup', cancelPress);
                item.addEventListener('mouseleave', cancelPress);

                item.onclick = function(e) {
                    if (isLongPress) {
                        isLongPress = false;
                        return;
                    }
                    e.stopPropagation();
                    activeAgentName = a.name;
                    updateHeaderAgentPill(a.name, a.color);
                    sendToBridge({ action: "select_agent", name: a.name });
                    headerAgentDropdown.classList.remove('open');
                    sendToBridge({ action: "get_agent_data", name: a.name });
                };

                item.oncontextmenu = function(e) {
                    e.preventDefault();
                    e.stopPropagation();
                    if (navigator.vibrate) navigator.vibrate([40, 60]);
                    defaultAgentName = a.name;
                    sendToBridge({ action: "set_default_agent", name: a.name });
                    renderHeaderAgentDropdown("");
                };

                dropdownAgentsList.appendChild(item);
            });

            if (filtered.length === 0) {
                const empty = document.createElement('div');
                empty.style.fontSize = '0.8rem';
                empty.style.color = 'var(--text-dim)';
                empty.style.padding = '0.5rem';
                empty.innerText = formatMobileText(${scriptText("mobile_no_agents_matching_filter")}, { filter: filter || '' });
                dropdownAgentsList.appendChild(empty);
            }
        }

        document.getElementById('btn-header-agent-pill').onclick = (e) => {
            e.stopPropagation();
            headerAgentDropdown.classList.toggle('open');
            if (headerAgentDropdown.classList.contains('open')) {
                sendToBridge({ action: "get_status" });
                sendToBridge({ action: "get_agent_data" });
                renderHeaderAgentDropdown("");
            }
        };

        // Drawer Controls
        document.getElementById('btn-open-drawer').onclick = () => toggleDrawer(true);
        document.getElementById('btn-close-drawer').onclick = () => toggleDrawer(false);
        sidebarOverlay.onclick = () => toggleDrawer(false);

        document.getElementById('btn-tray-new-chat').onclick = () => {
            sendToBridge({ action: "clear_all" });
            toggleDrawer(false);
        };

        document.getElementById('btn-tray-inner-life').onclick = () => {
            toggleDrawer(false);
            openInnerLife();
        };

        document.getElementById('btn-tray-settings').onclick = () => {
            toggleDrawer(false);
            openGlobalSettings();
        };
        document.getElementById('btn-tray-agent-edit').onclick = () => {
            toggleDrawer(false);
            openAgentConfig();
        };
        document.getElementById('btn-tray-schedules').onclick = () => {
            toggleDrawer(false);
            openSchedulesModal();
        };
        const btnTrayMcp = document.getElementById('btn-tray-mcp');
        if (btnTrayMcp) {
            btnTrayMcp.onclick = () => {
                toggleDrawer(false);
                openMcpModal();
            };
        }
        document.getElementById('btn-tray-directory').onclick = resumeMobileIDE;

        const btnTrayTeams = document.getElementById('btn-tray-teams');
        if (btnTrayTeams) {
            btnTrayTeams.onclick = () => {
                toggleDrawer(false);
                openTeamsModal();
            };
        }

        function openTeamsModal(targetPath = null) {
            resetTeamSecrets();
            if (!cachedTeams.length) sendToBridge({ action: "get_teams" });
            sendToBridge({ action: "edit_team", path: targetPath || "", value: String(++teamEditSequence) });
            document.getElementById('teams-modal').style.display = 'flex';
        }

        function renderTeamsUI(data) {
            const edit = data.editing_team || {};
            editingTeamPath = edit.path || null;
            document.getElementById('team-path-hint').hidden = !editingTeamPath;
            document.getElementById('team-install-git').hidden = !edit.git_missing;
            const identity = document.getElementById('team-identity');
            identity.value = edit.identity || '';
            identity.defaultValue = identity.value;
            identity.disabled = Boolean(edit.identity_unavailable);
            document.getElementById('team-existing-actions').hidden = !edit.path;
            document.getElementById('workspace-git-actions').hidden = !edit.workspace_configured;
            document.getElementById('team-workspace-path').textContent = edit.workspace_path || '';
            document.getElementById('team-create-hint').hidden = Boolean(edit.path);
            document.getElementById('btn-team-restore').hidden = Boolean(edit.path);
            renderTeamPeers(edit, cachedTeams.some(team => team.is_active && team.path === edit.path));
            teamCredentialPresence = edit.configured || {};
            resetTeamSecrets(teamCredentialPresence);

            const titleEl = document.getElementById('team-form-title');
            if (titleEl) titleEl.innerText = edit.path ? (formatMobileText(${scriptText("mobile_editing_team_workspace_team")}, { team: edit.name })) : ${scriptText('mobile_create_new_team_workspace')};

            document.getElementById('team-name-input').value = edit.name || '';
            document.getElementById('team-folder-input').value = edit.path || '';
            const saveLabel = document.getElementById('btn-save-team-label');
            if (saveLabel) saveLabel.innerText = edit.path ? ${scriptText("mobile_update_team")} : ${scriptText("mobile_save_team")};
        }

        function renderRegisteredTeams() {
            const listEl = document.getElementById('teams-list-container');
            listEl.replaceChildren();
            const activeTeam = cachedTeams.find(t => t.is_active) || cachedTeams[0] || { name: ${scriptText('mobile_lite_default_team')} };
            const activeTeamLabel = document.getElementById('active-team-header-pill');
            if (activeTeamLabel) activeTeamLabel.innerText = activeTeam.name;

            const teams = cachedTeams;
            if (teams.length === 0) {
                listEl.innerHTML = '<div style="color:var(--text-dim); font-size:0.82rem; padding:12px; text-align:center; background:var(--bg-card); border-radius:8px;">${htmlText("mobile_no_teams_registered")}</div>';
                return;
            }

            teams.forEach(t => {
                const card = document.createElement('div');
                card.style.cssText = 'background: var(--bg-card); border: 1.5px solid ' + (t.is_active ? 'var(--brand-teal)' : 'var(--border-subtle)') + '; border-radius: 12px; padding: 12px 14px; display: flex; flex-direction: column; gap: 8px; margin-bottom: 8px; box-shadow: ' + (t.is_active ? '0 0 16px color-mix(in srgb, var(--brand-teal) 12%, transparent)' : 'none') + ';';

                // Line 1: Team Name + Action Buttons
                const line1 = document.createElement('div');
                line1.style.cssText = 'display: flex; flex-wrap:wrap; justify-content: space-between; align-items: center; width: 100%; gap: 10px;';

                const nameWrap = document.createElement('div');
                nameWrap.style.cssText = 'display: flex; align-items: center; gap: 8px; min-width: 0;';
                nameWrap.innerHTML = '<span style="font-weight:700; font-size:0.92rem; color:' + (t.is_active ? 'var(--brand-teal)' : 'var(--text-main)') + '; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">' + window.electronAPI.escapeHtml(t.name) + '</span>';

                const btnGroup = document.createElement('div');
                btnGroup.style.cssText = 'display: flex; gap: 6px; align-items: center; flex-shrink: 0;';

                if (!t.is_active) {
                    const btnSw = document.createElement('button');
                    btnSw.className = 'modal-btn btn-secondary';
                    btnSw.style.cssText = 'padding: 4px 10px; font-size: 0.75rem; border-radius: 6px; border-color: var(--brand-teal); color: var(--brand-teal); font-weight: 600;';
                    btnSw.innerText = ${scriptText("mobile_switch")};
                    btnSw.onclick = () => {
                        sendToBridge({ action: "switch_team", path: t.path, name: t.name });
                        closeModals();
                    };
                    btnGroup.appendChild(btnSw);
                } else {
                    const btnActive = document.createElement('button');
                    btnActive.className = 'modal-btn btn-secondary';
                    btnActive.disabled = true;
                    btnActive.style.cssText = 'padding: 4px 10px; font-size: 0.75rem; border-radius: 6px; opacity: 0.85; border-color: var(--brand-green); color: var(--brand-green); font-weight: 600;';
                    btnActive.innerText = ${scriptText("mobile_current")};
                    btnGroup.appendChild(btnActive);
                }

                const btnEd = document.createElement('button');
                btnEd.className = 'modal-btn btn-secondary';
                btnEd.style.cssText = 'padding: 4px 10px; font-size: 0.75rem; border-radius: 6px; font-weight: 600;';
                btnEd.innerText = ${scriptText("edit")};
                btnEd.onclick = () => openTeamsModal(t.path);
                btnGroup.appendChild(btnEd);

                const btnDel = document.createElement('button');
                btnDel.className = 'modal-btn btn-secondary';
                btnDel.style.cssText = 'padding: 4px 8px; font-size: 0.75rem; border-radius: 6px; color: var(--brand-red);';
                btnDel.innerText = '🗑️';
                btnDel.disabled = t.is_active;
                btnDel.setAttribute('aria-label', ${scriptText('mobile_delete_team_workspace')});
                btnDel.onclick = () => {
                    pendingDeleteTeam = t;
                    document.getElementById('team-del-prompt-text').innerText = formatMobileText(${scriptText("mobile_are_you_sure_you_want_to_remove_team")}, { team: t.name, path: t.path });
                    document.getElementById('team-delete-modal').style.display = 'flex';
                };
                btnGroup.appendChild(btnDel);

                line1.appendChild(nameWrap);
                line1.appendChild(btnGroup);
                card.appendChild(line1);

                // Line 2: Full Workspace Path (Full width, wraps cleanly)
                const line2 = document.createElement('div');
                line2.style.cssText = 'font-family: var(--font-mono); font-size: 0.75rem; color: var(--text-dim); width: 100%; word-break: break-all; line-height: 1.4;';
                line2.innerHTML = '<span style="color: var(--brand-teal);">📁</span> ' + window.electronAPI.escapeHtml(t.path);
                card.appendChild(line2);

                listEl.appendChild(card);
            });
        }

        const teamFields = {'Remote': 'Remote', 'WorkspaceRemote': 'WorkspaceRemote', 'WorkspaceUser': 'WorkspaceUser', 'WorkspacePAT': 'WorkspacePAT', 'GitUser': 'git_user_', 'GitPAT': 'git_pat_', 'Relay': 'Relay', 'RelayUser': 'mesh_relay_user_', 'RelayPAT': 'mesh_relay_pat_', 'Seed': 'mesh_seed_'};
        let accessSequence = 0;
        let pendingTeamAccess = null;
        let pendingFolderReview = null;
        function cancelTeamAccess() {
            pendingFolderReview = null;
            document.getElementById('team-folder-review').hidden = true;
            pendingTeamAccess = null;
            document.getElementById('team-access-warning').hidden = true;
        }
        document.getElementById('teams-modal').addEventListener?.('input', cancelTeamAccess);
        function resetTeamSecrets(configured = {}) {
            cancelTeamAccess();
            for (const [field, marker] of Object.entries(teamFields)) {
                const input = document.getElementById('team-' + field);
                input.value = '';
                input.placeholder = configured[marker] ? '********' : '';
            }
        }
        document.getElementById('btn-add-team').onclick = () => {
            ++teamEditSequence;
            renderTeamsUI({teams:cachedTeams});
            document.getElementById('team-feedback').textContent = '';
            const name = document.getElementById('team-name-input');
            name.closest('.modal-body').scrollTop = 0;
            name.focus();
        };
        document.getElementById('team-folder-input').oninput = event => {
            const sameFolder = event.currentTarget.value.trim() === editingTeamPath;
            for (const [field, marker] of Object.entries(teamFields)) {
                document.getElementById('team-' + field).placeholder = sameFolder && teamCredentialPresence[marker] ? '********' : '';
            }
        };

        function markButtonBusy(btn, text) {
            if (!btn) return;
            btn.classList.add('btn-action-busy');
            if (text) btn.dataset.origText = btn.innerText;
        }

        function restoreButtonState(btn, fallbackText) {
            if (!btn) return;
            btn.classList.remove('btn-action-busy');
            btn.disabled = false;
            if (btn.dataset.origText) {
                btn.innerText = btn.dataset.origText;
                delete btn.dataset.origText;
            } else if (fallbackText) {
                btn.innerText = fallbackText;
            }
        }

        document.getElementById('team-install-git').onclick = function() {
            this.disabled = true;
            document.getElementById('team-feedback').textContent = ${scriptText("mobile_team_working")};
            sendToBridge({type:'_team_install_git'});
        };
        function submitTeam(action) {
            cancelTeamAccess();
            const path = document.getElementById('team-folder-input').value.trim();
            if (action === 'save_team' && editingTeamPath && path !== editingTeamPath) {
                const value = String(++accessSequence);
                pendingFolderReview = {value, edit:teamEditSequence};
                document.getElementById('team-feedback').textContent = ${scriptText("mobile_team_working")};
                return sendToBridge({action:'check_team_folder', path, source_path:editingTeamPath, value,
                    name:document.getElementById('team-name-input').value.trim()});
            }
            checkTeamAccess(action, '');
        }
        function finishFolderReview(msg) {
            const pending = pendingFolderReview;
            if (!pending || pending.value !== msg.value || pending.edit !== teamEditSequence) return;
            document.getElementById('team-feedback').textContent = msg.error || '';
            if (msg.error) return cancelTeamAccess();
            if (!msg.mode) return checkTeamAccess('save_team', '');
            pending.mode = msg.mode;
            const move = msg.mode === 'move';
            document.getElementById('team-folder-question').textContent = move ? ${scriptText("mobile_team_move_review")} : ${scriptText("mobile_team_rebind_review")};
            document.getElementById('team-folder-paths').textContent = msg.from + ' → ' + msg.to;
            document.getElementById('team-folder-confirm').textContent = move ? ${scriptText("mobile_team_move")} : ${scriptText("mobile_team_rebind")};
            const review = document.getElementById('team-folder-review');
            review.hidden = false;
            review.scrollIntoView?.({block:'nearest'});
        }
        document.getElementById('team-folder-cancel').onclick = cancelTeamAccess;
        document.getElementById('team-folder-confirm').onclick = () => {
            const pending = pendingFolderReview;
            if (pending?.mode && pending.edit === teamEditSequence) checkTeamAccess('save_team', pending.mode);
        };
        function checkTeamAccess(action, operation) {
            cancelTeamAccess();
            const Remote = document.getElementById('team-Remote').value.trim();
            const Relay = document.getElementById('team-Relay').value.trim();
            if (!Remote && !Relay) return sendTeamForm(action, false, operation);
            const value = String(++accessSequence);
            pendingTeamAccess = {action, operation, value, edit:teamEditSequence};
            document.getElementById('team-feedback').textContent = ${scriptText("repo_checking")};
            sendToBridge({action:'check_team_access', value, team_form:{Remote, Relay}});
        }
        function showTeamAccessError(error, allowRelay) {
            const warning = document.getElementById('team-access-warning');
            document.getElementById('team-access-text').textContent = error;
            document.getElementById('team-relay-continue').hidden = !allowRelay;
            document.getElementById('team-feedback').textContent = '';
            warning.hidden = false;
            warning.scrollIntoView?.({block:'nearest'});
        }
        function finishTeamAccess(msg) {
            const pending = pendingTeamAccess;
            if (!pending || pending.value !== msg.value || pending.edit !== teamEditSequence) return;
            if (!msg.error) return sendTeamForm(pending.action, false, pending.operation);
            pending.canContinue = msg.code === 'relay_repo_public' || msg.code === 'relay_repo_unverified';
            showTeamAccessError(msg.error, pending.canContinue);
        }
        document.getElementById('team-relay-continue').onclick = () => {
            const pending = pendingTeamAccess;
            if (pending?.canContinue && pending.edit === teamEditSequence) sendTeamForm(pending.action, true, pending.operation);
        };
        function sendTeamForm(action, allowRelay, operation) {
            cancelTeamAccess();
            const form = {};
            for (const field of Object.keys(teamFields)) {
                const input = document.getElementById('team-' + field);
                if (input.value) form[field] = input.value;
            }
            if (allowRelay) form.AllowPublicRelay = true;
            const identity = document.getElementById('team-identity');
            if (identity.value !== identity.defaultValue) form.Identity = identity.value;
            document.getElementById('team-feedback').textContent = ${scriptText("mobile_team_working")};
            sendToBridge({action, operation, team_form:form, source_path:editingTeamPath || '',
                path:document.getElementById('team-folder-input').value.trim(), name:document.getElementById('team-name-input').value.trim()});
            for (const field of Object.keys(teamFields)) document.getElementById('team-' + field).value = '';
        }
        document.getElementById('btn-save-team').onclick = () => submitTeam('save_team');
        document.getElementById('btn-team-restore').onclick = () => submitTeam('restore_team');
        for (const operation of ['pull','push','sync','publish','peers','workspace_pull','workspace_push','workspace_sync','workspace_off']) {
            document.getElementById('btn-team-' + operation).onclick = () => {
                document.getElementById('team-feedback').textContent = ${scriptText("mobile_team_working")};
                sendToBridge({action:'team_operation', operation, path:editingTeamPath});
            };
        }

        const btnDelUnregister = document.getElementById('btn-del-unregister');
        if (btnDelUnregister) {
            btnDelUnregister.onclick = () => {
                document.getElementById('team-delete-modal').style.display = 'none';
                if (pendingDeleteTeam) sendToBridge({ action: "delete_team", path: pendingDeleteTeam.path, purge: false });
            };
        }
        function renderDrawerRecents() {
            drawerRecentsList.innerHTML = '';
            const namedSessions = cachedSessions.filter(s => s.is_nomem || (s.name && !s.name.startsWith("sess_")));
            const displayList = showAllSessions ? cachedSessions : namedSessions.slice(0, 10);

            if (displayList.length === 0) {
                const empty = document.createElement('div');
                empty.style.color = 'var(--text-dim)';
                empty.style.fontSize = '0.8rem';
                empty.style.padding = '0.5rem 0';
                empty.innerText = ${scriptText("mobile_no_conversations_yet")};
                drawerRecentsList.appendChild(empty);
                btnToggleAllSessions.style.display = 'none';
                return;
            }

            displayList.forEach(s => {
                const item = document.createElement('div');
                item.className = 'recent-chat-item';
                const displayName = (s.is_nomem ? '[' + ${scriptText('mobile_lite_no_memory_short')} + '] ' : '') + (s.name || s.id);
                item.innerText = displayName;
                item.title = (s.is_nomem ? '[' + ${scriptText('mobile_lite_no_memory_short')} + '] ' : '') + (s.name || s.id);
                if (s.is_nomem) {
                    item.style.color = 'var(--nomem-color, #f2a813)';
                }
                item.onclick = () => {
                    sendToBridge({ action: "load_session", path: s.path });
                    toggleDrawer(false);
                };
                drawerRecentsList.appendChild(item);
            });

            btnToggleAllSessions.style.display = cachedSessions.length > 10 ? 'block' : 'none';
            btnToggleAllSessions.innerText = showAllSessions ? ${scriptText("mobile_show_less")} : ${scriptText("mobile_view_all_conversations")};
        }

        btnToggleAllSessions.onclick = () => {
            showAllSessions = !showAllSessions;
            renderDrawerRecents();
        };

        // --- IPC INCOMING DISPATCHER ---
        window.electronAPI.onBridgeMessage((msg) => {
            try {
                if (msg.team_switch_complete) {
                    clearTimeout(teamSwitchTimer);
                    teamSwitchTimer = null;
                }
                switch (msg.type) {
                    case "init":
                        if (msg.session_token) sessionToken = msg.session_token;
                        if (typeof msg.default_agent === "string") defaultAgentName = msg.default_agent;
                        if (Array.isArray(msg.agents)) {
                            cachedAgents = msg.agents;
                        }
                        if (typeof msg.active_agent === "string") {
                            activeAgentName = msg.active_agent;
                        }
                        const currentAgent = cachedAgents.find(a => a.name === activeAgentName);
                        updateHeaderAgentPill(activeAgentName, currentAgent ? currentAgent.color : null);
                        renderHeaderAgentDropdown("");

                        if (msg.needs_onboarding && !cachedAgents.length) {
                            showOnboardingModal();
                        } else if (cachedAgents.length) {
                            document.getElementById('onboarding-modal').style.display = 'none';
                        }
                        
                        refreshAgentBubbleColors();

                        sendToBridge({ action: "get_sessions" });
                        sendToBridge({ action: "get_teams" });
                        break;

                    

                    case "agent_selected":
                        activeAgentName = msg.name;
                        updateHeaderAgentPill(msg.name, msg.color);
                        break;

                    case "default_agent_set":
                        defaultAgentName = msg.name;
                        renderHeaderAgentDropdown("");
                        break;

                    case "open_external_url":
                        if (msg.url) {
                            window.electronAPI.openExternal(msg.url);
                        }
                        break;

                    case "chatgpt_oauth_status": {
                        const authBtn = document.getElementById('btn-chatgpt-auth');
                        const statusEl = document.getElementById('chatgpt-auth-status');
                        const apiKeyInput = document.getElementById('cfg-agent-api-key');

                        const onboardAuthBtn = document.getElementById('btn-onboard-chatgpt-auth');
                        const onboardStatusEl = document.getElementById('onboard-chatgpt-status');
                        const onboardApiKeyInput = document.getElementById('onboard-api-key');

                        if (msg.status === "pending") {
                            for (const el of [statusEl, onboardStatusEl]) if (el) el.textContent = msg.message;
                            if (msg.url) window.electronAPI.openExternal(msg.url);
                        } else if (msg.status === "success") {
                            // Agent Config Modal updates
                            if (authBtn) {
                                authBtn.disabled = false;
                                authBtn.innerText = ${scriptText("mobile_authenticated_with_chatgpt")};
                                authBtn.style.background = 'var(--brand-green)';
                                authBtn.style.color = 'var(--theme-on-primary)';
                            }
                            if (statusEl) {
                                statusEl.innerHTML = '<span style="color: var(--brand-green);">✓ ' + window.electronAPI.escapeHtml(msg.message) + '</span>';
                            }
                            if (apiKeyInput) {
                                apiKeyInput.value = 'CHATGPT_OAUTH_ACTIVE';
                            }

                            // Onboarding Modal updates
                            if (onboardAuthBtn) {
                                onboardAuthBtn.disabled = false;
                                onboardAuthBtn.innerText = ${scriptText("mobile_authenticated_with_chatgpt")};
                                onboardAuthBtn.style.background = 'var(--brand-green)';
                                onboardAuthBtn.style.color = 'var(--theme-on-primary)';
                            }
                            if (onboardStatusEl) {
                                onboardStatusEl.innerHTML = '<span style="color: var(--brand-green);">✓ ' + window.electronAPI.escapeHtml(msg.message) + '</span>';
                            }
                            if (onboardApiKeyInput) {
                                onboardApiKeyInput.value = 'CHATGPT_OAUTH_ACTIVE';
                            }
                        } else if (msg.status === "failed") {
                            if (authBtn) {
                                authBtn.disabled = false;
                                authBtn.innerText = ${scriptText("mobile_authenticate_oauth")};
                                authBtn.style.background = 'var(--brand-primary)';
                                authBtn.style.color = 'var(--theme-on-primary)';
                            }
                            if (statusEl) {
                                statusEl.innerHTML = '<span style="color: var(--brand-red);">✗ ' + window.electronAPI.escapeHtml(msg.message) + '</span>';
                            }
                            if (onboardAuthBtn) {
                                onboardAuthBtn.disabled = false;
                                onboardAuthBtn.innerText = ${scriptText("mobile_authenticate_with_chatgpt_oauth")};
                                onboardAuthBtn.style.background = 'var(--brand-green)';
                                onboardAuthBtn.style.color = 'var(--theme-on-primary)';
                            }
                            if (onboardStatusEl) {
                                onboardStatusEl.innerHTML = '<span style="color: var(--brand-red);">✗ ' + window.electronAPI.escapeHtml(msg.message) + '</span>';
                            }
                        }
                        break;
                    }

                    case "log":
                        if (!routeTerminalLog(msg) && msg.content) {
                            appWebView?.postMessage(JSON.stringify({ type: '_engine_log', text: msg.content }));
                        }
                        break;

                    case "notice":
                        if (msg.error) showCommandOutput(agentErrorTitle, msg.content);
                        else showNotice(msg.content);
                        break;

                    case "voice_haptic":
                        vibrateSend(msg.hold === true);
                        break;

                    case "voice_state":
                        receiveVoiceState(msg);
                        break;

                    case "voice_spectrum":
                        receiveVoiceSpectrum(msg);
                        break;

                    case "voice_playback":
                        receiveVoicePlayback(msg);
                        break;

                    case "voice_notice":
                        showNotice(msg.text);
                        break;

                    case "shared_text":
                    case "voice_transcript": {
                        const { value, selectionStart, selectionEnd } = chatInput;
                        const before = /\\S$/.test(value.slice(0, selectionStart)) ? ' ' : '';
                        const after = /^\\S/.test(value.slice(selectionEnd)) ? ' ' : '';
                        chatInput.setRangeText(before + msg.text + after, selectionStart, selectionEnd, 'end');
                        chatInput.dispatchEvent(new Event('input', { bubbles: true }));
                        chatInput.focus();
                        break;
                    }

                    case "command_output":
                        showCommandOutput(msg.title, msg.content);
                        break;

                    case "team_git_pending":
                        sendToBridge({ action: 'get_turn_status' });
                        break;
                    case "team_git_result":
                        if (mergeTarget?.call_id === msg.decision_id) {
                            clearInterval(mergeTimer);
                            mergeDialog.removeAttribute('aria-busy');
                            mergeSending = false;
                            displayMerge(null);
                            const result = msg.error || ${scriptText('mobile_team_done')};
                            document.getElementById('team-feedback').textContent = result;
                            showNotice(result);
                        }
                        break;
                    case "prompt_delivery":
                        finishDelivery(msg);
                        break;
                    case "message_block": {
                        const body = appendMessageBlock(msg.role, msg.header, msg.content, msg.color, msg.is_markdown, !!msg.silent);
                        if (msg.role === 'user') showDelivery(body?.deliverySlot, msg);
                        break;
                    }

                    case "thought":
                        appendThinking(msg);
                        break;

                    case "mount_ai_box":
                        mountAIBox(msg.agent_name, msg.color);
                        break;

                    case "update_ai_box":
                        updateAIBox(msg.agent, msg.content);
                        break;

                    case "ai_end":
                        activeThinking.delete(msg.agent);
                        activeAgentMessages.delete(msg.agent);
                        break;

                    case "interaction_cancelled":
                        cancelInteraction(msg.call_id);
                        cancelTerminalPrompt(msg.call_id);
                        break;

                    case "terminal_started":
                    case "terminal_output":
                    case "terminal_exited":
                    case "terminal_action_result":
                        if (!receiveIDETerminal(msg)) receiveTerminalEvent(msg);
                        break;

                    case "ide_response":
                        receiveIDE(msg);
                        break;

                    case "terminal_input":
                        showTerminalPrompt(msg);
                        break;

                    case "inner_life_data":
                        renderInnerLife(msg.data);
                        break;

                    case "inner_life_error":
                        if (msg.value !== 'header_mood') innerLifeBody.textContent = msg.error;
                        break;

                    case "oauth_chat_result": {
                        const dialog = document.getElementById('command-output-modal');
                        if (dialog.dataset.owner === 'oauth' && dialog.style.display === 'flex') {
                            dialog.dataset.owner = '';
                            if (!msg.ok) {
                                document.getElementById('command-output-content').textContent = msg.content;
                                break;
                            }
                            dialog.style.display = 'none';
                        }
                        showNotice(msg.content);
                        break;
                    }
                    case "oauth_browser":
                    case "oauth_code":
                        showCommandOutput(${scriptText('mobile_authenticate_with_chatgpt_oauth')}, msg.message, 'oauth');
                        if (msg.url) window.electronAPI.openExternal(msg.url);
                        break;

                    case "tool_call":
                        activeThinking.delete(msg.agent);
                        if (!msg.silent) soundFX.toolCall();
                        beginToolRow(msg);
                        break;

                    case "tool_output_data":
                        receiveToolOutput(msg);
                        break;

                    case "chat_media_chunk":
                    case "chat_media_data":
                        receiveChatMedia(msg);
                        break;

                    case "media_workspace":
                        chatWorkspace = msg.workspace || '';
                        break;

                    case "embedding_download":
                    case "embedding_prepare":
                        receiveEmbeddingProgress(msg);
                        break;

                    case "compression":
                        document.getElementById('compression-progress').hidden = !msg.active;
                        break;

                    case "tool_wait":
                        setToolCountdown(msg);
                        break;

                    case "provider_retry":
                        updateProviderCountdown(msg);
                        break;

                    case "tool_workspace_diff":
                    case "shell_workspace_diff":
                        receiveWorkspaceDiff(msg);
                        break;

                    case "terminal_file_changes":
                        appendTerminalSummary(msg);
                        break;

                    case "tool_preview":
                        receiveToolPreview(msg);
                        break;

                    case "tool_result":
                    case "tool_error":
                        finishToolRow(msg);
                        break;

                    case "subagent_progress":
                        updateSubagentProgress(msg);
                        break;

                    case "worker_tool":
                        workerToolProgress(msg);
                        break;
                    case "agent_activity":
                        if (agentPhaseLabels[msg.phase]) agentActivities.set(msg.agent, agentPhaseLabels[msg.phase]);
                        else agentActivities.delete(msg.agent);
                        renderWorkingAgents();
                        break;
                    case "spinner":
                        recordTurn(msg);
                        updateMultiAgentWorkingState(msg.agent, !!msg.show, msg.color);
                        sendToBridge({ action: 'get_turn_status' });
                        if (!msg.show) {
                            activeThinking.delete(msg.agent);
                            clearPendingToolRows(msg.agent);
                            if (innerLife.style.display === 'flex' && innerLifeAgent.value === msg.agent) {
                                refreshInnerLife();
                            }
                        }
                        break;

                    case "status_bar":
                        receiveFunctionKeys(msg.function_keys);
                        updateBackgroundActivityTeam(msg.team);
                        if (msg.is_nomem !== undefined) {
                            isNoMemorySession = !!msg.is_nomem;
                            updateNewChatButtonState();
                        }
                        if (Array.isArray(msg.agents)) cachedAgents = msg.agents;
                        updateStatusBar(msg);
                        updateAutomationScope(msg.team, msg.session_id);
                        chatWorkspace = msg.workspace || msg.cwd || chatWorkspace;
                        updateIDEWorkspace(msg.workspace || msg.cwd);
                        renderTurnQueue(msg);
                        if (msg.agents?.length && document.getElementById('onboarding-modal').style.display === 'flex') {
                            cachedAgents = msg.agents;
                            activeAgentName = msg.active_agent;
                            document.getElementById('onboarding-modal').style.display = 'none';
                            renderHeaderAgentDropdown('');
                        }
                        if (!msg.busy && 'team_git_conflict' in msg) displayMerge(msg.team_git_conflict);
                        if (msg.team !== lastMcpTeam) invalidateMcpOptions(msg.team);
                        updateAppearanceTeam(msg.team, msg.workspace || msg.cwd);
                        updateHeaderMoodTeam(msg.team);
                        break;

                    case "clear_chat":
                        window._isReplayingHistory = true;
                        setTimeout(() => { window._isReplayingHistory = false; }, 400);
                        clearLiteActivity();
                        // Restore the greeting before refreshing its document-bound fields.
                        chatContainer.replaceChildren(welcomeHero);
                        welcomeHero.style.display = 'block';
                        refreshFreshChat();
                        activeAgentMessages.clear();
                        workingAgentsMap.clear(); agentActivities.clear();
                        workingIndicator.style.display = "none";
                        workingIndicator.dataset.active = "false";
                        stopReactorAnimation();
                        isChatEmpty = true;
                        if (msg.is_nomem !== undefined) {
                            isNoMemorySession = !!msg.is_nomem;
                        }
                        updateNewChatButtonState();
                        chatContainer.scrollTop = 0;
                        break;

                    case "confirm_tool":
                        toolWaiting(msg);
                        showToolModal(msg);
                        break;

                    case "mcp_commands":
                        receiveMcpOptions(msg);
                        break;

                    case "suggestions":
                        if (msg.value === chatInput.value) renderSuggestions(msg);
                        break;

                    case "agent_data":
                        receiveAgentConfig(msg);
                        break;

                    case "agent_save_status": {
                        document.getElementById('cfg-agent-status-msg').textContent = '';
                        const saveBtn = document.getElementById('btn-save-agent');
                        const onboardBtn = document.getElementById('btn-onboard-submit');
                        const onboardStatus = document.getElementById('onboard-status-msg');
                        const onboardModal = document.getElementById('onboarding-modal');

                        if (saveBtn) { saveBtn.disabled = false; saveBtn.innerText = agentSaveLabel(); }
                        if (onboardBtn) { onboardBtn.disabled = false; onboardBtn.innerText = ${scriptText("mobile_initialize_agent_start")}; }

                        if (msg.status === "success") {
                            if (onboardStatus) onboardStatus.textContent = '';
                            closeModals();
                            const hero = document.getElementById('welcome-hero');
                            if (hero) hero.style.display = 'block';
                        } else if (msg.status === "failed") {
                            const error = formatMobileText(${scriptText('mobile_lite_agent_verification_failed')}, {
                                detail: msg.error || ${scriptText('mobile_lite_check_agent_connection')},
                            });
                            if (onboardStatus && onboardModal?.style.display === 'flex') onboardStatus.textContent = error;
                            else showNotice(error, false);
                        }
                        break;
                    }

                    case "appearance_google_fonts":
                        receiveGoogleAppearanceFonts(msg.families);
                        break;

                    case "appearance_reply":
                        receiveAppearance(msg);
                        break;

                    case "video_frame_count":
                        slashGlobals.video_frames = msg.frames;
                        break;
                    case "global_settings_saved":
                        globalSave.disabled = false;
                        if (!msg.ok) {
                            pendingDisplayPreferences = null;
                            showNotice(msg.error);
                            break;
                        }
                        if (pendingDisplayPreferences) {
                            setDefaultToolDisplay(pendingDisplayPreferences.toolDisplay);
                            setVoiceWaterfallDirection(pendingDisplayPreferences.waterfallDirection);
                            pendingDisplayPreferences = null;
                        }
                        if (msg.data) populateGlobalSettingsModal(msg.data);
                        document.getElementById('global-settings-modal').style.display = 'none';
                        break;

                    case "global_settings_data":
                        if (msg.data) populateGlobalSettingsModal(msg.data);
                        break;

                    case "sessions_list_data":
                        cachedSessions = msg.sessions || [];
                        renderDrawerRecents();
                        break;

                    case "automation_reply":
                    case "background_changed":
                    case "background_notice":
                    case "background_open":
                    case "schedule_proposal":
                    case "schedule_proposal_cancelled":
                        receiveAutomation(msg);
                        break;

                    case "background_activity":
                        receiveBackgroundActivity(msg);
                        break;

                    case "team_git_install_result":
                        document.getElementById('team-install-git').disabled = false;
                        document.getElementById('team-install-git').hidden = msg.ok;
                        document.getElementById('team-feedback').textContent = msg.ok ? ${scriptText("mobile_team_done")} : ${scriptText("mobile_team_install_failed")};
                        break;
                    case "team_folder_review":
                        finishFolderReview(msg);
                        break;
                    case "team_access":
                        finishTeamAccess(msg);
                        break;
                    case "teams_data":
                        if (msg.action === 'edit_team' && msg.value !== String(teamEditSequence)) break;
                        if (msg.error) {
                            if (msg.access_error) {
                                showTeamAccessError(msg.error, false);
                                break;
                            }
                            if (msg.action === 'get_teams') showNotice(msg.error);
                            if (msg.git_missing) document.getElementById('team-install-git').hidden = false;
                            document.getElementById('team-feedback').textContent = msg.error;
                            break;
                        }
                        updateTeamRoster(msg.teams);
                        if (msg.activated) document.getElementById('teams-modal').style.display = 'none';
                        if (msg.action !== 'get_teams') {
                            renderTeamsUI(msg);
                            const feedback = document.getElementById('team-feedback');
                            if (msg.operation === 'peers' || msg.operation === 'publish') {
                                const count = msg.editing_team?.peers?.length || 0;
                                feedback.textContent = formatMobileText(msg.operation === 'publish'
                                    ? ${scriptText('mobile_relay_published')} : ${scriptText('mobile_relay_refreshed')}, {count});
                                document.getElementById('team-peer-list').scrollIntoView({block:'nearest'});
                            } else {
                                feedback.textContent = msg.action === 'edit_team' ? '' : ${scriptText("mobile_team_done")};
                            }
                        }
                        break;

                }
            } catch (err) {
                console.error("IPC Message Handler Error:", err);
            }
        });

        function updateHeaderAgentPill(name, color) {
            const label = document.getElementById('header-agent-name');
            const dot = document.getElementById('header-agent-dot');
            if (label) label.innerText = name;
            refreshHeaderMood();
            if (dot && color) dot.style.background = color;

            const safeColor = color || '#3ddbd9';
            document.documentElement.style.setProperty('--active-agent-color', safeColor);
            document.documentElement.style.setProperty('--active-agent-glow', hexToRgba(safeColor, 0.15));
            document.documentElement.style.setProperty('--active-agent-glow-strong', hexToRgba(safeColor, 0.35));
        }

        let currentAgentMode = "PLAN";

        function updateStatusBar(msg) {
            if (msg.mode) {
                currentAgentMode = msg.mode;
            }
            const modeMap = {
                PLAN: ${scriptText("mobile_lite_mode_safe")},
                INTERMEDIATE: ${scriptText("mobile_lite_mode_semi_auto")},
                EXECUTE: ${scriptText("mobile_lite_mode_full_auto")}
            };
            const displayMode = modeMap[currentAgentMode] || currentAgentMode;
            statusMode.innerText = '[' + displayMode + ']';
            statusMode.className = 'badge-pill ' + (currentAgentMode === "PLAN" ? "mode-plan" : (currentAgentMode === "INTERMEDIATE" ? "mode-intermediate" : "mode-execute"));
        }

        function hideWelcomeHero() {
            const hero = document.getElementById('welcome-hero');
            if (hero) hero.style.display = 'none';
        }

        function getAgentColor(name) {
            const found = cachedAgents.find(a => a.name.toLowerCase() === (name || "").toLowerCase());
            return found ? found.color : "var(--brand-teal)";
        }

        const agentErrorTitle = ${scriptText('mobile_lite_action_failed')};
        let noticeTimer;

        function showNotice(text) {
            if (!text) return;
            const notice = document.getElementById('chat-notice');
            notice.textContent = stripRichTags(text);
            notice.hidden = false;
            clearTimeout(noticeTimer);
            noticeTimer = setTimeout(() => { notice.hidden = true; }, 3500);
        }

        function showCommandOutput(title, content, owner = '') {
            document.getElementById('command-output-modal').dataset.owner = owner;
            document.getElementById('command-output-title').textContent = title;
            document.getElementById('command-output-content').textContent = content || ${scriptText('mobile_lite_no_command_output')};
            document.getElementById('command-output-modal').style.display = 'flex';
        }

        let speakingAgents = new Set();
        let dictationEnabled = false;
        ${voiceWaterfall()}
        function receiveVoiceState(msg) {
            dictationEnabled = msg.dictation === true;
            speakingAgents = new Set(msg.speech || []);
            for (const button of document.querySelectorAll('#chat-container .message-voice, #background-transcript .message-voice')) {
                button.hidden = !speakingAgents.has(button.dataset.agent);
            }
            const status = document.getElementById('voice-dictation-status');
            status.textContent = msg.text || '';
            status.hidden = !msg.text;
            status.classList.toggle('error', !!msg.error);
            const send = document.getElementById('btn-send');
            setVoiceWaterfallCapture(msg.recording ? msg.capture_id : '');
            send.classList.toggle('recording', !!msg.recording);
            send.title = msg.recording ? ${scriptText('mobile_voice_release_dictation')} :
                voiceEnabled && dictationEnabled ? ${scriptText('mobile_voice_send_or_dictate')} : ${scriptText('mobile_send_enter')};
            send.setAttribute('aria-label', send.title);
        }
        let voiceBubbleSequence = 0;
        const voicePendingButtons = new Map();
        function receiveVoicePlayback(msg) {
            let button;
            if (msg.pending) {
                const text = msg.text.trim();
                const buttons = Array.from(document.querySelectorAll('#chat-container .message-voice, #background-transcript .message-voice'));
                button = msg.bubble ? buttons.find(item => item.dataset.voiceBubble === msg.bubble) :
                    buttons.reverse().find(item => item.dataset.agent === msg.agent && item.voiceBody.voiceText.trim().startsWith(text));
                if (!button) return;
                voicePendingButtons.set(msg.id, button);
            } else {
                button = voicePendingButtons.get(msg.id);
                voicePendingButtons.delete(msg.id);
                if (!button) return;
            }
            button.setAttribute('aria-busy', String(msg.pending));
            button.setAttribute('aria-disabled', String(msg.pending));
            button.title = msg.pending ? ${scriptText('mobile_voice_synthesizing')} : ${scriptText('mobile_voice_play')};
            button.setAttribute('aria-label', button.title);
        }
        const voiceSwitch = document.getElementById('btn-tray-voice-switch');
        const voicePreference = 'federaide-voice-enabled';
        let voiceEnabled = false;
        try { voiceEnabled = localStorage.getItem(voicePreference) === 'on'; } catch (_) {}
        function syncVoiceEnabled() {
            voiceSwitch.setAttribute('aria-checked', String(voiceEnabled));
            appWebView?.postMessage(JSON.stringify({ type: '_voice_enabled', enabled: voiceEnabled }));
        }
        voiceSwitch.onclick = () => {
            voiceEnabled = !voiceEnabled;
            try { localStorage.setItem(voicePreference, voiceEnabled ? 'on' : 'off'); } catch (_) {}
            syncVoiceEnabled();
        };
        syncVoiceEnabled();
        document.getElementById('btn-tray-voice').onclick = () => {
            toggleDrawer(false);
            appWebView?.postMessage(JSON.stringify({ type: '_voice_open' }));
        };

        function refreshAgentBubbleColors() {
            chatContainer.querySelectorAll('.message-block.ai-block[data-sender]').forEach(block => {
                const current = cachedAgents.find(agent => agent.name === block.dataset.sender);
                if (current?.color) block.style.setProperty('--agent-accent', current.color);
            });
        }

        function displayUserName() {
            return !cachedUserName || cachedUserName === 'User' ? ${scriptText('mobile_lite_user')} : cachedUserName;
        }

        function applyUserProfile(data) {
            cachedUserName = data.user_name || '';
            cachedUserColor = data.user_color || '#dda0dd';
            chatContainer.style.setProperty('--user-accent', cachedUserColor);
            chatContainer.querySelectorAll('.user-block .message-author').forEach(author => {
                author.textContent = displayUserName();
            });
            try {
                localStorage.setItem('federaide-username', cachedUserName);
                localStorage.setItem('federaide-usercolor', cachedUserColor);
            } catch (_) {}
        }

        function isChatFollowing() {
            return chatContainer.scrollHeight - chatContainer.scrollTop - chatContainer.clientHeight < 85;
        }

        function createChatBubble(role, sender, color, surface = chatContainer) {
            if (surface === chatContainer) {
                hideWelcomeHero();
                isChatEmpty = false;
                updateNewChatButtonState();
            }
            const block = document.createElement('article');
            const user = role === 'user';
            block.className = 'message-block ' + (user ? 'user-block' : 'ai-block');
            if (!user) {
                block.dataset.sender = sender;
                block.style.setProperty('--agent-accent', color || getAgentColor(sender));
            }

            const card = document.createElement('div');
            card.className = 'chat-bubble';
            const head = document.createElement('div');
            head.className = 'message-header';
            const icon = activityText(head, user ? '●' : '✦', 'span');
            icon.setAttribute('aria-hidden', 'true');
            activityText(head, user ? displayUserName() : sender, 'span').className = 'message-author';
            const body = document.createElement('div');
            body.className = 'message-body';
            if (user) body.deliverySlot = activityText(head, '', 'span');
            if (!user) {
                const play = activityText(head, '▶', 'button');
                play.className = 'message-voice';
                play.type = 'button';
                play.dataset.agent = sender;
                play.dataset.voiceBubble = String(++voiceBubbleSequence);
                play.voiceBody = body;
                body.voiceText = '';
                play.hidden = !speakingAgents.has(sender);
                play.title = ${scriptText('mobile_voice_play')};
                play.setAttribute('aria-label', play.title);
                play.onclick = () => {
                    if (play.getAttribute('aria-busy') === 'true') return;
                    appWebView?.postMessage(JSON.stringify({
                        type: '_voice_play', agent: sender, text: body.voiceText, bubble: play.dataset.voiceBubble,
                    }));
                };
            }

            card.append(head, body);
            block.appendChild(card);
            surface.appendChild(block);
            return body;
        }

        function renderBubbleContent(body, text, isMarkdown) {
            const { text: clean, images } = extractChatImages(text);
            const media = extractChatAttachments(stripRichTags(clean), true);
            const content = media.text;
            body.voiceText = text || '';
            if (isMarkdown) {
                body.innerHTML = renderMarkdownText(content);
            } else {
                body.replaceChildren();
                activityText(body, content, 'pre');
            }
            resolveMarkdownImages(body);
            appendChatImages(body, images);
            for (const path of media.paths) attachChatPDF(body, path);
            applyLatexPass(body);
        }

        function appendMessageBlock(role, header, content, color, isMarkdown, silent = false) {
            const user = role === 'user';
            const clean = stripRichTags(content);
            const follow = user || isChatFollowing();
            const body = createChatBubble(role, stripRichTags(header), color);
            const display = user ? extractChatAttachments(content) : { text: content, paths: [] };
            renderBubbleContent(body, display.text, isMarkdown);
            for (const path of display.paths) {
                if (/\\.pdf$/i.test(path)) attachChatPDF(body, path);
                else appendChatImages(body, [path], true);
            }
            if (!silent && !user) soundFX.agentChime();
            if (follow) chatContainer.scrollTop = chatContainer.scrollHeight;
            return body;
        }

        function mountAIBox(agentName, color) {
            const follow = isChatFollowing();
            soundFX.agentChime();
            const body = createChatBubble('agent', agentName, color);
            if (follow) chatContainer.scrollTop = chatContainer.scrollHeight;
            activeAgentMessages.set(agentName, body);
            const turn = responseTurns.get(agentName);
            if (turn) turn.response = body;
            return body;
        }

        function updateAIBox(agent, content) {
            const follow = isChatFollowing();
            const body = activeAgentMessages.get(agent) || mountAIBox(agent, getAgentColor(agent));
            renderBubbleContent(body, content || '', true);
            if (follow) chatContainer.scrollTop = chatContainer.scrollHeight;
        }

        // Suggestions
        function renderSuggestions(msg) {
            currentSuggestions = msg.matches || [];
            currentPrefix = msg.prefix || "";
            selectedSuggestionIdx = -1;

            if (currentSuggestions.length === 0) {
                suggestionsPopup.style.display = 'none';
                return;
            }

            suggestionsPopup.innerHTML = '';
            currentSuggestions.forEach((item, idx) => {
                const row = document.createElement('div');
                row.className = 'suggestion-item' + (item.hint ? ' suggestion-hint' : '');
                row.innerHTML = '<span>' + (item.current ? '✓ ' : '') + window.electronAPI.escapeHtml(item.match) + '</span><span style="color:var(--text-dim); font-size:0.75rem;">' + window.electronAPI.escapeHtml(item.desc) + '</span>';
                if (!item.hint) row.onclick = () => applySuggestion(item.match);
                suggestionsPopup.appendChild(row);
            });
            suggestionsPopup.style.display = 'block';
        }

        function applySuggestion(matchText) {
            chatInput.value = currentPrefix + matchText;
            suggestionsPopup.style.display = 'none';
            currentSuggestions = [];
            adjustTextareaHeight();
            chatInput.focus();
            const slash = slashSuggestions(chatInput.value);
            if (slash) renderSuggestions(slash);
        }

        chatInput.addEventListener('keydown', event => {
            if (event.isComposing) return;
            if (event.ctrlKey && !event.altKey && !event.metaKey && !event.shiftKey &&
                event.key.toLowerCase() === 'e' && thinkingMode === 'compact' && thinkingRows.size &&
                !document.getElementById('app-main').classList.contains('background-chat-open')) {
                event.preventDefault();
                if (!event.repeat) toggleThinking();
                return;
            }
            if (event.ctrlKey && !event.altKey && !event.metaKey && !event.shiftKey &&
                event.key.toLowerCase() === 's' && !steeringNow.hidden && !document.getElementById('app-main').classList.contains('background-chat-open')) {
                event.preventDefault();
                if (!event.repeat) steeringNow.click();
                return;
            }
            if (event.key === 'Escape' && currentSuggestions.length) {
                renderSuggestions({ matches: [] });
                return;
            }
            if (!currentSuggestions.some(item => !item.hint)) return;
            if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
                event.preventDefault();
                const direction = event.key === 'ArrowDown' ? 1 : -1;
                selectedSuggestionIdx = selectedSuggestionIdx < 0 && direction < 0 ? currentSuggestions.length - 1 :
                    (selectedSuggestionIdx + direction + currentSuggestions.length) % currentSuggestions.length;
                Array.from(suggestionsPopup.children).forEach((row, index) => {
                    row.classList.toggle('selected', index === selectedSuggestionIdx);
                });
                suggestionsPopup.children[selectedSuggestionIdx]?.scrollIntoView({ block: 'nearest' });
            } else if (event.key === 'Tab' || (event.key === 'Enter' && selectedSuggestionIdx >= 0)) {
                event.preventDefault();
                applySuggestion(currentSuggestions[Math.max(0, selectedSuggestionIdx)].match);
            }
        });

        chatInput.addEventListener('input', () => {
            adjustTextareaHeight();
            const slash = slashSuggestions(chatInput.value);
            if (slash) renderSuggestions(slash);
            else {
                renderSuggestions({ matches: [] });
                sendToBridge({ action: 'get_suggestions', value: chatInput.value });
            }
        });

        chatInput.addEventListener('focus', () => {
            updateViewportHeight();
            setTimeout(() => {
                updateViewportHeight();
                chatContainer.scrollTop = chatContainer.scrollHeight;
            }, 80);
        });

        // --- ATTACHMENT SYSTEM ---
        let pendingAttachments = [];
        let attachmentSequence = 0;

        const filePickerInput = document.getElementById('file-picker-input');
        const pendingAttachmentsBar = document.getElementById('pending-attachments-bar');

        function sanitizeAttachmentName(originalName, defaultExt) {
            defaultExt = defaultExt || '.jpg';
            let name = originalName || 'file';
            let clean = name.replace(/[^a-zA-Z0-9._-]/g, '_');
            const suffix = '_' + Date.now() + '_' + (++attachmentSequence);
            const dotIdx = clean.lastIndexOf('.');
            if (dotIdx !== -1 && dotIdx < clean.length - 1) {
                const baseName = clean.substring(0, dotIdx);
                const ext = clean.substring(dotIdx);
                return baseName + suffix + ext;
            }
            return clean + suffix + defaultExt;
        }

        function handleSelectedFiles(files) {
            if (!files || files.length === 0) return;
            Array.from(files).forEach(file => {
                const reader = new FileReader();
                reader.onerror = () => showNotice(${scriptText("mobile_lite_attachment_failed")}, true);
                reader.onload = (e) => {
                    let fallbackExt = '.jpg';
                    if (file.type) {
                        const sub = file.type.split('/')[1];
                        if (sub) fallbackExt = '.' + sub.replace(/[^a-zA-Z0-9]/g, '');
                    }
                    const savedName = sanitizeAttachmentName(file.name, fallbackExt);
                    pendingAttachments.push({
                        name: savedName,
                        data: e.target.result
                    });
                    renderPendingAttachments();
                };
                reader.readAsDataURL(file);
            });
        }

        filePickerInput.onchange = (e) => {
            handleSelectedFiles(e.target.files);
            e.target.value = '';
        };

        window.removeAttachment = function(idx) {
            pendingAttachments.splice(idx, 1);
            renderPendingAttachments();
        };

        window.handleIncomingSharedFile = function(filename) {
            const inputEl = document.getElementById('chat-input');
            if (inputEl) {
                const tag = '&' + filename;
                if (!inputEl.value.includes(tag)) {
                    const currentVal = inputEl.value.trim();
                    inputEl.value = currentVal ? currentVal + ' ' + tag + ' ' : tag + ' ';
                    adjustTextareaHeight();
                    inputEl.focus();
                }
            }
            refreshIDEFolder();
        };

        function renderPendingAttachments() {
            if (pendingAttachments.length === 0) {
                pendingAttachmentsBar.style.display = 'none';
                pendingAttachmentsBar.innerHTML = '';
                return;
            }
            pendingAttachmentsBar.innerHTML = '';
            pendingAttachmentsBar.style.display = 'flex';
            pendingAttachments.forEach((att, idx) => {
                const chip = document.createElement('div');
                chip.className = 'attachment-chip';
                
                // Strict Regex Guardrail: Double-escaped backslash for React Native template literal
                const isImg = att.data && /^data:image\\/[a-zA-Z0-9+.-]+;base64,/.test(att.data);
                
                const preview = isImg 
                    ? '<img src="' + window.electronAPI.escapeHtml(att.data) + '" style="height:16px;width:16px;border-radius:3px;object-fit:cover;vertical-align:middle;margin-right:4px;">' 
                    : '📎 ';
                    
                chip.innerHTML = '<span>' + preview + window.electronAPI.escapeHtml(att.name) + '</span><button type="button" aria-label="${htmlText('mobile_lite_remove_attachment')}" onclick="removeAttachment(' + idx + ')">×</button>';
                pendingAttachmentsBar.appendChild(chip);
            });
        }

        function submitPrompt() {
            const text = chatInput.value.trim();
            if (!text && pendingAttachments.length === 0) return;
            if (runSlashCommand(text)) return;
        
            soundFX.send();

            if (pendingAttachments.some(attachment => attachment.data.length > 23 * 1024 * 1024)) {
                showNotice(${scriptText("mobile_lite_attachment_too_large")}, false);
                return;
            }

            // Save attached files before submitting the prompt.
            pendingAttachments.forEach(att => {
                sendToBridge({
                    action: "save_attachment",
                    filename: att.name,
                    data: att.data
                });
            });

            // 2. Append &filename internally into the prompt payload
            let fullText = text;
            if (pendingAttachments.length > 0) {
                const attachmentTags = pendingAttachments.map(a => '&' + a.name.split(' ').join('\\\\ ')).join(' ');
                fullText = (fullText ? fullText + ' ' : '') + attachmentTags;
            }

            sendToBridge({ action: "input", text: fullText });

            // 5. Reset entry inputs
            chatInput.value = '';
            chatInput.style.height = 'auto';
            suggestionsPopup.style.display = 'none';
            pendingAttachments = [];
            renderPendingAttachments();
            chatInput.focus();
        }

        const sendButton = document.getElementById('btn-send');
        let sendPress = null;
        let suppressSendClick = false;
        let voiceHoldOwner;
        function voiceHold(phase, owner = 'pointer') {
            if (phase === 'start') {
                if (voiceHoldOwner) return false;
                voiceHoldOwner = owner;
            } else {
                if (voiceHoldOwner !== owner) return false;
                voiceHoldOwner = undefined;
            }
            appWebView?.postMessage(JSON.stringify({ type: '_voice_hold', phase }));
            return true;
        }

        sendButton.addEventListener('pointerdown', event => {
            if (event.isPrimary === false || event.button !== 0 || sendPress) return;
            vibrateSend();
            suppressSendClick = false;
            const press = { pointer: event.pointerId, held: false };
            sendPress = press;
            try { sendButton.setPointerCapture(event.pointerId); } catch (_) {}
            if (voiceEnabled && dictationEnabled) press.timer = setTimeout(() => {
                press.held = true;
                suppressSendClick = true;
                press.dictating = voiceEnabled && dictationEnabled && voiceHold('start');
            }, 400);
        });
        function finishSendPress(event) {
            if (sendPress?.pointer !== event.pointerId) return;
            const press = sendPress;
            sendPress = null;
            clearTimeout(press.timer);
            if (press.held) {
                if (press.dictating) voiceHold(event.type === 'pointerup' ? 'release' : 'cancel');
            } else if (event.type === 'pointerup') {
                const over = document.elementFromPoint(event.clientX, event.clientY);
                suppressSendClick = !sendButton.contains(over);
            }
        }
        for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) {
            sendButton.addEventListener(event, finishSendPress);
        }
        sendButton.addEventListener('contextmenu', event => event.preventDefault());
        sendButton.onclick = event => {
            const keyboard = event.detail === 0 && !event.pointerType;
            if (!suppressSendClick || keyboard) {
                if (keyboard) vibrateSend();
                submitPrompt();
            }
            suppressSendClick = false;
        };

        let modeLongPressTimer = null;
        let modeLongPressTriggered = false;

        function resetToSafeMode() {
            if (currentAgentMode !== "PLAN") {
                updateStatusBar({ mode: "PLAN", agent: activeAgentName });
                sendToBridge({ action: "set_mode", mode: "PLAN" });
                if (navigator.vibrate) navigator.vibrate([30, 50]);
            }
        }

        function startModeLongPress() {
            modeLongPressTriggered = false;
            if (modeLongPressTimer) clearTimeout(modeLongPressTimer);
            modeLongPressTimer = setTimeout(function() {
                modeLongPressTriggered = true;
                resetToSafeMode();
            }, 500);
        }

        function cancelModeLongPress() {
            if (modeLongPressTimer) {
                clearTimeout(modeLongPressTimer);
                modeLongPressTimer = null;
            }
        }

        statusMode.addEventListener('touchstart', startModeLongPress, { passive: true });
        statusMode.addEventListener('touchend', cancelModeLongPress);
        statusMode.addEventListener('touchcancel', cancelModeLongPress);
        statusMode.addEventListener('mousedown', startModeLongPress);
        statusMode.addEventListener('mouseup', cancelModeLongPress);
        statusMode.addEventListener('mouseleave', cancelModeLongPress);

        statusMode.onclick = function() {
            if (modeLongPressTriggered) {
                modeLongPressTriggered = false;
                return;
            }
            if (currentAgentMode === "PLAN") {
                // Step 1: SAFE -> SEMI-AUTO (No biometrics required)
                updateStatusBar({ mode: "INTERMEDIATE", agent: activeAgentName });
                sendToBridge({ action: "set_mode", mode: "INTERMEDIATE" });
            } else if (currentAgentMode === "INTERMEDIATE") {
                // Step 2: SEMI-AUTO -> FULL-AUTO (Biometrics strictly required!)
                if (appWebView && appWebView.postMessage) {
                    appWebView.postMessage(JSON.stringify({ type: "_request_full_auto_auth" }));
                }
            } else {
                // Step 3: FULL-AUTO -> SAFE (Drop permissions immediately, no biometrics required)
                resetToSafeMode();
            }
        };

        let lastAgentData = null;
        let requestedAgentName = '';
        let lastAllTools = [];
        let lastMCPTools = {};
        let lastActiveSkills = [];
        function openGlobalSettings() {
            globalSave.disabled = true;
            sendToBridge({ action: "get_global_settings" });
            document.getElementById('global-settings-modal').style.display = 'flex';
        }

        let agentEditorMode = 'manage';
        function agentSaveLabel() {
            return agentEditorMode === 'add' ? ${scriptText("mobile_save_as_new")} : ${scriptText("mobile_save_changes")};
        }
        let jumpToTools = false;
        function openAgentConfig(targetName, mode = 'manage', tools = false) {
            jumpToTools = tools;
            agentEditorMode = mode;
            document.getElementById('cfg-agent-status-msg').textContent = '';
            document.getElementById('agent-editor-title').textContent = mode === 'add' ? ${scriptText("mobile_add_agent")} : ${scriptText("mobile_agent_configuration")};
            document.getElementById('btn-delete-agent').hidden = mode === 'add';
            document.getElementById('btn-save-agent').innerText = agentSaveLabel();
            const template = cachedAgents.find(agent => agent.name === (targetName || activeAgentName));
            requestedAgentName = template?.name || (mode === 'manage' ? targetName || activeAgentName : '');
            const cached = requestedAgentName && lastAgentData?.name === requestedAgentName
                ? lastAgentData : template || { name: requestedAgentName };
            const agent = mode === 'add' ? { ...cached, ...pickOnboardingPersona(cachedAgents) } : cached;
            wirePersonaPicker('cfg-agent', agent.name, mode === 'add');
            populateAgentModal(agent, lastAllTools.filter(tool => !lastActiveSkills.includes(tool)), {}, lastMCPTools, []);
            document.getElementById('btn-save-agent').disabled = !!requestedAgentName;
            document.getElementById('btn-delete-agent').disabled = !!requestedAgentName;
            document.getElementById('agent-config-modal').style.display = 'flex';
            if (requestedAgentName) sendToBridge({ action: "get_agent_data", name: requestedAgentName });
        }

        function receiveAgentConfig(msg) {
            if (!msg.data || msg.data.name.toLowerCase() !== requestedAgentName.toLowerCase() ||
                document.getElementById('agent-config-modal').style.display !== 'flex') return;

            const agent = { ...msg.data };
            if (agentEditorMode === 'add') {
                for (const field of ['name', 'color', 'backstory', 'pronouns']) {
                    agent[field] = document.getElementById('cfg-agent-' + field).value;
                }
            }
            populateAgentModal(agent, msg.all_tools, msg.tool_permissions, msg.mcp_tools, msg.active_skills);
            document.getElementById('btn-save-agent').disabled = false;
            document.getElementById('btn-delete-agent').disabled = false;
            if (jumpToTools) {
                jumpToTools = false;
                const heading = document.getElementById('agent-tools-heading');
                heading.focus();
                heading.scrollIntoView({ block: 'start' });
            }
        }

        function updateAuthButtonVisibility(presetValue) {
            const oauth = presetValue === 'https://chatgpt.com/backend-api/codex';
            document.getElementById('btn-chatgpt-auth').hidden = !oauth;
            document.getElementById('cfg-agent-api-key').hidden = oauth;
            document.getElementById('cfg-agent-api-key-label').hidden = oauth;
            document.getElementById('chatgpt-auth-status').hidden = !oauth;
        }

        document.getElementById('cfg-agent-base-preset').addEventListener('change', (e) => {
            if (e.target.value !== 'custom') {
                document.getElementById('cfg-agent-base-url').value = e.target.value;
            }
            updateAuthButtonVisibility(e.target.value);
        });

        document.getElementById('btn-chatgpt-auth').onclick = () => {
            const authBtn = document.getElementById('btn-chatgpt-auth');
            const statusEl = document.getElementById('chatgpt-auth-status');
            authBtn.disabled = true;
            authBtn.innerText = ${scriptText("mobile_waiting_for_browser_sign_in")};
            if (statusEl) statusEl.innerHTML = '<span style="color: var(--brand-teal);">${htmlText("mobile_please_complete_sign_in_in_your_browser")}</span>';
            sendToBridge({ action: "start_chatgpt_oauth" });
        };

        ${rgbPickerCode}

        function populateAgentModal(agent, allTools, toolPermissions = {}, mcpTools, activeSkills) {
            if (!agent) return;
            lastAgentData = agent;
            if (allTools) lastAllTools = allTools;
            if (mcpTools) lastMCPTools = mcpTools;
            if (activeSkills) lastActiveSkills = activeSkills;

            const agentColor = agent.color || "#3ddbd9";
            document.getElementById('cfg-agent-name').value = agent.name || "";
            document.getElementById('cfg-agent-color').value = agentColor;
            syncRGBPicker('cfg-agent-color');
            document.getElementById('cfg-agent-backstory').value = agent.backstory || "";
            document.getElementById('cfg-agent-model').value = agent.model || "";
            document.getElementById('cfg-agent-reasoning').value = agent.reasoning_effort || "none";
            const timeout = document.getElementById('cfg-agent-timeout');
            timeout.value = agentEditorMode === 'add' ? 300 : agent.timeout_seconds || 300;
            timeout.parentElement.style.display = agentEditorMode === 'add' ? 'none' : '';
            document.getElementById('cfg-agent-temp').value = agent.temperature ?? 1;
            document.getElementById('cfg-agent-context').value = agent.max_tokens ?? 256000;
            document.getElementById('cfg-agent-subagent-context').value = agent.subagent_max_tokens || 32000;
            document.getElementById('cfg-agent-streaming').value = agent.enable_streaming == null ? '' : String(agent.enable_streaming);
            document.getElementById('cfg-agent-emotions').checked = agent.enable_emotions ?? true;
            document.getElementById('cfg-agent-sensitivity').value = agent.emotional_sensitivity || 1;
            document.getElementById('cfg-agent-resilience').value = agent.mood_resilience || 1;
            document.getElementById('cfg-agent-affect-history').value = agentEditorMode === 'add' ? 'ephemeral' : agent.affect_history || 'ephemeral';
            document.getElementById('cfg-agent-affect-position').value = agentEditorMode === 'add' ? 'prefix' : agent.affect_position || 'prefix';
            document.getElementById('cfg-agent-expressiveness').value = agent.emotional_expressiveness || 'balanced';

            const bUrl = agent.base_url || "https://openrouter.ai/api/v1";
            document.getElementById('cfg-agent-base-url').value = bUrl;

            const presetSelect = document.getElementById('cfg-agent-base-preset');
            let matched = "custom";
            for (let opt of presetSelect.options) {
                if (opt.value === bUrl) {
                    matched = bUrl;
                    break;
                }
            }
            presetSelect.value = matched;
            updateAuthButtonVisibility(matched);

            document.getElementById('cfg-agent-api-key').value = agent.api_key || "";
            
            document.getElementById('cfg-agent-pronouns').value = agent.pronouns || "she/her";
            document.getElementById('cfg-agent-vision').checked = !!agent.is_capable_vision;
            document.getElementById('cfg-agent-disable-all').checked = !!agent.disable_all_tools;

            document.getElementById('cfg-agent-use-backup').checked = !!agent.use_backup;
            document.getElementById('cfg-agent-backup-model').value = agent.backup_model || "";
            document.getElementById('cfg-agent-backup-base').value = agent.backup_base_url || "";
            document.getElementById('cfg-agent-backup-key').value = agent.backup_api_key || "";

            const copySelect = document.getElementById('cfg-copy-from-agent');
            copySelect.innerHTML = '<option value="">${htmlText("mobile_manual_entry")}</option>';
            const namesToUse = cachedAgents.map(agent => agent.name);
            namesToUse.forEach(name => {
                if (name !== agent.name) {
                    const opt = document.createElement('option');
                    opt.value = name;
                    opt.innerText = name;
                    copySelect.appendChild(opt);
                }
            });

            copySelect.onchange = (e) => {
                if (!e.target.value) return;
                const target = cachedAgents.find(a => a.name === e.target.value);
                if (target) {
                    document.getElementById('cfg-agent-backup-model').value = target.model || "";
                    document.getElementById('cfg-agent-backup-base').value = target.base_url || "";
                }
            };

            const tbody = document.getElementById('abilities-table-body');
            tbody.innerHTML = '';
            function appendPermission(tool, displayName) {
                const row = tbody.insertRow();
                const nameCell = row.insertCell();
                nameCell.textContent = displayName;
                if (tool === 'read' || tool === 'renderpdf') {
                    const identifier = document.createElement('code');
                    identifier.style.display = 'block';
                    identifier.style.color = 'var(--text-muted)';
                    identifier.textContent = tool;
                    nameCell.appendChild(identifier);
                }
                const permission = document.createElement('select');
                permission.className = 'form-control tool-permission';
                permission.dataset.tool = tool;
                permission.setAttribute('aria-label', displayName);
                for (const [value, label] of [
                    ['default', ${scriptText('mobile_lite_tool_default')}],
                    ['safe', ${scriptText('mobile_lite_tool_safe')}],
                    ['disabled', ${scriptText('mobile_lite_tool_disabled')}],
                ]) {
                    if (value !== 'safe' || !lastActiveSkills.includes(tool)) permission.add(new Option(label, value));
                }
                permission.value = toolPermissions[tool] === 'safe' && lastActiveSkills.includes(tool) ? 'default' : toolPermissions[tool] || 'default';
                permission.dataset.original = permission.value;
                row.insertCell().appendChild(permission);
                return { row, permission };
            }
            function section(label) {
                const cell = tbody.insertRow().insertCell();
                cell.colSpan = 2;
                activityText(cell, label, 'strong');
            }
            section(${scriptText('mobile_tools_builtin')});
            const servers = new Map();
            for (const tool of lastAllTools) {
                if (lastActiveSkills.includes(tool)) continue;
                const info = lastMCPTools[tool];
                if (!info) {
                    appendPermission(tool, toolDisplayName(tool));
                    continue;
                }
                if (!servers.has(info.server)) servers.set(info.server, []);
                servers.get(info.server).push({ tool, name: info.name });
            }
            if (lastActiveSkills.length) {
                section(${scriptText('mobile_skills_active')});
                lastActiveSkills.forEach(tool => appendPermission(tool, tool));
            }
            if (servers.size) section(${scriptText('mobile_mcp_servers')});
            for (const [server, tools] of [...servers].sort(([a], [b]) => a.localeCompare(b))) {
                const group = tbody.insertRow();
                const expand = activityText(group.insertCell(), '▸ ' + server, 'button');
                expand.type = 'button';
                expand.className = 'form-control';
                expand.setAttribute('aria-expanded', 'false');
                const label = activityText(group.insertCell(), '', 'label');
                const toggle = activityText(label, '', 'input');
                toggle.type = 'checkbox';
                toggle.setAttribute('aria-label', formatMobileText(${scriptText('mobile_mcp_all_server_tools')}, { server }));
                const children = tools.sort((a, b) => a.name.localeCompare(b.name)).map(({ tool, name }) => {
                    const child = appendPermission(tool, name);
                    child.row.hidden = true;
                    child.permission.onchange = () => updateToggle();
                    return child;
                });
                function updateToggle() {
                    const enabled = children.filter(child => child.permission.value !== 'disabled').length;
                    toggle.checked = enabled === children.length;
                    toggle.indeterminate = enabled > 0 && enabled < children.length;
                }
                expand.onclick = () => {
                    const open = expand.getAttribute('aria-expanded') !== 'true';
                    expand.setAttribute('aria-expanded', String(open));
                    expand.textContent = (open ? '▾ ' : '▸ ') + server;
                    children.forEach(child => { child.row.hidden = !open; });
                };
                toggle.onchange = () => {
                    const enabled = toggle.checked;
                    for (const { permission } of children) {
                        if (!enabled) permission.value = 'disabled';
                        else if (permission.value === 'disabled') permission.value = 'default';
                    }
                    updateToggle();
                };
                updateToggle();
            }
        }

        document.getElementById('btn-save-agent').onclick = () => saveAgent(agentEditorMode === 'add');
        document.getElementById('btn-delete-agent').onclick = () => {
            if (requestedAgentName) confirmAgentDeletion(requestedAgentName);
        };

        function saveAgent(isNew) {
            const name = document.getElementById('cfg-agent-name').value.trim();
            const statusEl = document.getElementById('cfg-agent-status-msg');
            if (!name) {
                if (statusEl) statusEl.innerHTML = '<span style="color: var(--brand-red);">${htmlText("mobile_agent_name_cannot_be_empty")}</span>';
                return;
            }

            if (!document.getElementById('cfg-agent-reasoning').reportValidity()) return;
            if (Array.from(document.querySelectorAll('#agent-config-modal input[type="number"]')).some(input => !input.reportValidity())) return;

            const permissions = {};
            document.querySelectorAll('.tool-permission').forEach(field => {
                if (isNew || field.value !== field.dataset.original) permissions[field.dataset.tool] = field.value;
            });

            const saveBtn = document.getElementById('btn-save-agent');
            if (saveBtn) { saveBtn.disabled = true; saveBtn.innerText = ${scriptText("mobile_verifying")}; }
            if (statusEl) statusEl.innerHTML = '<span style="color: var(--brand-yellow);">${htmlText("mobile_saving_agent_settings")}</span>';

            const streaming = document.getElementById('cfg-agent-streaming').value;
            const fields = {
                name: name,
                ...(isNew ? {onboarding_persona: document.getElementById('cfg-agent-next-preset').value} : {}),
                enable_streaming: streaming ? streaming === 'true' : null,
                color: document.getElementById('cfg-agent-color').value.trim(),
                backstory: document.getElementById('cfg-agent-backstory').value.trim(),
                model: document.getElementById('cfg-agent-model').value.trim(),
                reasoning_effort: document.getElementById('cfg-agent-reasoning').value,
                ...(!isNew ? {timeout_seconds: document.getElementById('cfg-agent-timeout').valueAsNumber} : {}),
                temperature: document.getElementById('cfg-agent-temp').valueAsNumber,
                max_tokens: document.getElementById('cfg-agent-context').valueAsNumber,
                subagent_max_tokens: document.getElementById('cfg-agent-subagent-context').valueAsNumber,
                enable_emotions: document.getElementById('cfg-agent-emotions').checked,
                emotional_sensitivity: document.getElementById('cfg-agent-sensitivity').valueAsNumber,
                mood_resilience: document.getElementById('cfg-agent-resilience').valueAsNumber,
                affect_history: document.getElementById('cfg-agent-affect-history').value,
                affect_position: document.getElementById('cfg-agent-affect-position').value,
                emotional_expressiveness: document.getElementById('cfg-agent-expressiveness').value,
                base_url: document.getElementById('cfg-agent-base-url').value.trim(),
                api_key: document.getElementById('cfg-agent-api-key').value.trim(),
                pronouns: document.getElementById('cfg-agent-pronouns').value,
                is_capable_vision: document.getElementById('cfg-agent-vision').checked,
                disable_all_tools: document.getElementById('cfg-agent-disable-all').checked,
                use_backup: document.getElementById('cfg-agent-use-backup').checked,
                backup_model: document.getElementById('cfg-agent-backup-model').value.trim(),
                backup_base_url: document.getElementById('cfg-agent-backup-base').value.trim(),
                backup_api_key: document.getElementById('cfg-agent-backup-key').value.trim(),
                tool_permissions: permissions
            };

            sendToBridge({
                action: "save_agent_data", 
                fields, 
                is_new: isNew,
                old_name: (lastAgentData && lastAgentData.name) ? lastAgentData.name : name
            });
        }

        const globalSettingFields = {
            user_name: 'cfg-user-name',
            user_color: 'cfg-user-color',
            chat_alignment: 'cfg-chat-alignment',
            chat_width_percent: 'cfg-chat-width',
            thinking_mode: 'cfg-thinking-mode',
            interrupt_mode: 'cfg-interrupt-mode',
            image_search_provider: 'cfg-image-search-provider',
            search_provider: 'cfg-search-provider',
            searxng_url: 'cfg-searxng-url',
            search_pacing_delay: 'cfg-search-delay',
            max_search_results: 'cfg-max-search-results',
            max_research_agents: 'cfg-research-workers',
            research_context_tokens: 'cfg-research-evidence',
            research_min_length: 'cfg-research-length',
            research_report_attempts: 'cfg-research-attempts',
            scraper_max_bytes: 'cfg-scraper-max-bytes',
            scraper_timeout: 'cfg-scraper-timeout',
            scraper_max_tokens: 'cfg-scraper-max-tokens',
            max_api_retries: 'cfg-max-api-retries',
            api_retry_delay: 'cfg-api-retry-delay',
            quota_retry_delay: 'cfg-quota-retry-delay',
            stream_retry_delay: 'cfg-stream-retry-delay',
            tool_display: 'cfg-tool-display',
            tool_result_visibility: 'cfg-tool-vis',
            keep_verbatim_count: 'cfg-keep-verbatim-count',
            tool_output_context_lines: 'cfg-tool-output-lines',
            embedding_provider: 'cfg-embedding-provider',
            embedding_model: 'cfg-embedding-model',
            embedding_base_url: 'cfg-embedding-url',
        };
        const globalSave = document.getElementById('btn-save-global');
        const waterfallDirectionField = document.getElementById('cfg-voice-waterfall-direction');
        let pendingDisplayPreferences = null;

        function populateGlobalSettingsModal(data) {
            setThinkingMode(data.thinking_mode || 'compact');
            rememberSlashSettings(data);
            applyUserProfile(data);
            chatContainer.dataset.alignment = data.chat_alignment || 'user_right';
            const width = Number(data.chat_width_percent);
            chatContainer.style.setProperty('--message-width', (width >= 20 && width <= 100 ? width : 80) + '%');
            for (const [key, id] of Object.entries(globalSettingFields)) {
                document.getElementById(id).value = key === 'tool_display' ? defaultToolDisplay : data[key] ?? '';
            }
            waterfallDirectionField.value = voiceWaterfallDirection;
            syncRGBPicker('cfg-user-color');
            globalSave.disabled = false;
        }

        globalSave.onclick = () => {
            const settings = {};
            for (const [key, id] of Object.entries(globalSettingFields)) {
                if (key === 'tool_display') continue;
                const input = document.getElementById(id);
                if (!input.reportValidity()) return;
                if (input.type === 'number' && !Number.isFinite(input.valueAsNumber)) continue;
                settings[key] = input.type === 'number' ? input.valueAsNumber : input.value.trim();
            }
            pendingDisplayPreferences = {
                toolDisplay: document.getElementById(globalSettingFields.tool_display).value,
                waterfallDirection: waterfallDirectionField.value,
            };
            globalSave.disabled = true;
            sendToBridge({ action: 'save_global_settings', settings });
        };

        const interactionQueue = [];
        let activeInteraction = null;

        function showToolModal(msg) {
            if (activeInteraction?.call_id === msg.call_id || interactionQueue.some(item => item.call_id === msg.call_id)) return;
            interactionQueue.push(msg);
            advanceInteraction();
        }

        function advanceInteraction() {
            const modal = document.getElementById('tool-modal');
            if (activeInteraction || ['appearance-modal', 'agent-config-modal', 'onboarding-modal'].some(id =>
                document.getElementById(id)?.style.display === 'flex')) return;
            const msg = interactionQueue.shift();
            modal.style.display = msg ? 'flex' : 'none';
            if (!msg) return;
            activeInteraction = msg;
            const title = document.getElementById('modal-tool-title');
            const description = document.getElementById('modal-tool-desc');
            const details = document.getElementById('modal-tool-args');
            const input = document.getElementById('clarify-user-input');
            const inputBox = document.getElementById('clarify-input-box');
            const options = document.getElementById('clarify-options-container');
            const approve = document.getElementById('btn-approve');
            const clarification = msg.tool_name === 'get_user_clarification';
            const mcpProposal = msg.tool_name === 'propose_mcp';

            input.value = '';
            inputBox.style.display = clarification ? 'block' : 'none';
            details.style.display = clarification ? 'none' : 'block';
            details.replaceChildren();
            if (mcpProposal) {
                const { server, draft } = msg.arguments || {};
                activityText(details, String(server || ''), 'strong');
                if (draft) activityText(details, String(draft), 'pre');
            } else if (!clarification && !renderContractorApproval(details, msg.tool_name, msg.arguments || {}) &&
                !renderEditPreview(details, msg.tool_name, msg.arguments, msg.before, true)) {
                const args = msg.arguments || {};
                const pertinent = Object.fromEntries(Object.entries(args).filter(([key]) => key !== 'input'));
                activityText(details, JSON.stringify(pertinent, null, 2), 'pre');
            }
            options.replaceChildren();
            options.style.display = clarification && msg.arguments?.options?.length ? 'flex' : 'none';

            if (clarification) {
                title.innerText = formatMobileText(${scriptText("mobile_clarification_required_agent")}, { agent: msg.agent_name });
                description.innerText = msg.arguments?.question || formatMobileText(${scriptText("mobile_select_an_option_or_provide_a_custom_response")}, { agent: msg.agent_name });
                approve.innerText = ${scriptText("mobile_submit_response")};
                (msg.arguments?.options || []).forEach(option => {
                    const button = document.createElement('button');
                    button.className = 'modal-btn btn-secondary';
                    button.textContent = option;
                    button.onclick = () => finishInteraction(true, option);
                    options.appendChild(button);
                });
            } else {
                title.innerText = formatMobileText(${scriptText("mobile_tool_authorization_tool_agent")}, { tool: toolDisplayName(msg.tool_name), agent: msg.agent_name });
                description.innerText = msg.tool_name === 'perform_research' ? ${scriptText('mobile_research_approval')} :
                    mcpProposal ? String(msg.arguments?.review || '') :
                    ${scriptText("mobile_the_agent_has_requested_execution_of_the_following")};
                approve.innerText = ${scriptText("mobile_approve")};
            }
            if (clarification) input.focus();
        }

        function cancelInteraction(callId) {
            const index = interactionQueue.findIndex(interaction => interaction.call_id === callId);
            if (index !== -1) interactionQueue.splice(index, 1);
            if (activeInteraction?.call_id === callId) {
                activeInteraction = null;
                advanceInteraction();
            }
        }

        function finishInteraction(approved, response = '') {
            if (!activeInteraction) return;
            const msg = activeInteraction;
            sendToBridge({
                action: 'tool_response', call_id: msg.call_id, approved, response,
            });
            if (msg.background) requestBackground();
            else toolDecision(msg, approved);
            cancelInteraction(msg.call_id);
        }

        document.getElementById('btn-approve').onclick = () => {
            finishInteraction(true, document.getElementById('clarify-user-input').value);
        };
        document.getElementById('clarify-user-input').addEventListener('keydown', event => {
            if (event.key === 'Enter') document.getElementById('btn-approve').click();
        });
        document.getElementById('btn-reject').onclick = () => finishInteraction(false);
        document.getElementById('btn-modal-abort').onclick = () => {
            const background = activeInteraction?.background;
            finishInteraction(false);
            if (!background) sendToBridge({ action: 'abort' });
        };

        // --- FIND & REPLACE CONTROLLER ---
        function openFindReplaceModal() {
            document.getElementById('find-replace-modal').style.display = 'flex';
            document.getElementById('fr-find-input').focus();
        }

        document.addEventListener('keydown', (e) => {
            if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'f') {
                e.preventDefault();
                openFindReplaceModal();
            }
        });

        let activeMatchIdx = -1;
        function performSearch(direction = 1) {
            const searchTerm = document.getElementById('fr-find-input').value;
            const matchCase = document.getElementById('fr-case-cb').checked;
            const statusEl = document.getElementById('fr-status-msg');

            if (!searchTerm) {
                statusEl.innerText = ${scriptText("mobile_please_enter_search_text")};
                return;
            }

            document.querySelectorAll('mark.fr-highlight').forEach(el => {
                el.outerHTML = el.innerHTML;
            });

            const contentEl = document.getElementById('chat-container');
            const treeWalker = document.createTreeWalker(contentEl, NodeFilter.SHOW_TEXT);
            const textNodes = [];
            while (treeWalker.nextNode()) textNodes.push(treeWalker.currentNode);

            let matches = [];
            textNodes.forEach(node => {
                const text = matchCase ? node.nodeValue : node.nodeValue.toLowerCase();
                const query = matchCase ? searchTerm : searchTerm.toLowerCase();
                let pos = text.indexOf(query);
                while (pos !== -1) {
                    matches.push({ node, pos, len: query.length });
                    pos = text.indexOf(query, pos + query.length);
                }
            });

            if (matches.length === 0) {
                statusEl.innerText = ${scriptText("mobile_string_not_found")};
                return;
            }

            statusEl.innerText = formatMobileText(${scriptText("mobile_found_count_matches")}, { count: matches.length });

            matches.forEach(m => {
                const range = document.createRange();
                range.setStart(m.node, m.pos);
                range.setEnd(m.node, m.pos + m.len);
                const mark = document.createElement('mark');
                mark.className = 'fr-highlight';
                mark.style.backgroundColor = 'var(--brand-yellow)';
                mark.style.color = 'var(--theme-on-primary)';
                mark.style.borderRadius = '2px';
                range.surroundContents(mark);
            });

            const allMarks = document.querySelectorAll('mark.fr-highlight');
            if (allMarks.length > 0) {
                activeMatchIdx = (activeMatchIdx + direction + allMarks.length) % allMarks.length;
                allMarks.forEach((m, idx) => {
                    m.style.backgroundColor = (idx === activeMatchIdx) ? 'var(--brand-teal)' : 'var(--brand-yellow)';
                });
                allMarks[activeMatchIdx].scrollIntoView({ behavior: 'smooth', block: 'center' });
            }
        }

        document.getElementById('fr-btn-next').onclick = () => performSearch(1);
        document.getElementById('fr-btn-prev').onclick = () => performSearch(-1);

        document.getElementById('fr-btn-replace').onclick = () => {
            const allMarks = document.querySelectorAll('mark.fr-highlight');
            const replaceText = document.getElementById('fr-replace-input').value;
            if (activeMatchIdx >= 0 && activeMatchIdx < allMarks.length) {
                allMarks[activeMatchIdx].replaceWith(document.createTextNode(replaceText));
                performSearch(0);
            }
        };

        document.getElementById('fr-btn-all').onclick = () => {
            const allMarks = document.querySelectorAll('mark.fr-highlight');
            const replaceText = document.getElementById('fr-replace-input').value;
            const count = allMarks.length;
            allMarks.forEach(mark => {
                mark.outerHTML = replaceText;
            });
            document.getElementById('fr-status-msg').innerText = formatMobileText(${scriptText("mobile_replaced_count_occurrences")}, { count });
        };
        ${terminalView()}
        ${chatMediaView()}
        ${chatActivity()}

        const mergeDialog = document.getElementById('team-git-conflict');
        const mergeButtons = ['local', 'remote', 'back', 'confirm'].map(id => document.getElementById('merge-' + id));
        let mergeTimer;
        let mergeTarget = null, mergeChoice = '', mergeSending = false;

        function chooseMerge(choice) {
            if (mergeSending) return;
            mergeChoice = choice;
            document.getElementById('merge-message').textContent = !choice ? ${scriptText('mobile_team_git_merge_failed')} :
                choice === 'keep_local' ? ${scriptText('mobile_team_git_local_warning')} : ${scriptText('mobile_team_git_remote_warning')};
            mergeButtons.forEach((button, index) => {
                button.hidden = index < 2 ? !!choice : !choice;
                button.disabled = false;
            });
            document.getElementById('merge-heading').focus();
        }

        function displayMerge(target) {
            if (mergeSending || mergeTarget?.call_id === target?.call_id) return;
            mergeTarget = target;
            if (!target) { mergeDialog.close(); return; }
            document.getElementById('merge-team').textContent = target.name + ' · ' + target.branch;
            document.getElementById('merge-revisions').textContent = formatMobileText(${scriptText('mobile_team_git_revisions')},
                { local: target.local.slice(0,10), remote: target.remote.slice(0,10) });
            if (!mergeDialog.open) mergeDialog.showModal();
            chooseMerge('');
        }

        mergeButtons[0].onclick = () => chooseMerge('keep_local');
        mergeButtons[1].onclick = () => chooseMerge('keep_remote');
        mergeButtons[2].onclick = () => chooseMerge('');
        mergeButtons[3].onclick = () => {
            if (!mergeTarget || !mergeChoice || mergeSending) return;
            mergeSending = true;
            mergeDialog.setAttribute?.('aria-busy','true');
            mergeTimer = setInterval(() => {
                if (!mergeSending) return;
                document.getElementById('merge-message').textContent = ${scriptText('mobile_merge_slow')};
                sendToBridge({ action:'get_turn_status', call_id:mergeTarget.call_id });
            }, 12000);
            mergeButtons.forEach(button => button.disabled = true);
            document.getElementById('merge-message').textContent = ${scriptText('mobile_team_working')};
            sendToBridge({ action:'team_operation', operation:mergeChoice, path:mergeTarget.path, call_id:mergeTarget.call_id, approved:true });
        };
        mergeDialog.addEventListener('cancel', e => { e.preventDefault(); chooseMerge(''); });
        mergeDialog.addEventListener('keydown', e => {
            e.stopPropagation();
            if (mergeSending || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
            if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
                e.preventDefault();
                const pair = mergeButtons.filter(b => !b.hidden);
                (document.activeElement === pair[0] ? pair[1] : pair[0]).focus();
            }
            if (mergeChoice && e.key.toLowerCase() === 'n') chooseMerge('');
            if (mergeChoice && e.key.toLowerCase() === 'y') mergeButtons[3].click();
        });
        ${innerLifeView()}
        ${ideView()}
        ${appearanceView()}
        ${automationView()}
        ${liteCommands()}
        const workspaceDirectoryModal = document.getElementById('workspace-directory-modal');
        const workspaceDirectoryPath = document.getElementById('workspace-directory-path');
        let originalWorkspaceDirectory;
        function openWorkspaceDirectoryDialog() {
            originalWorkspaceDirectory = chatWorkspace;
            workspaceDirectoryPath.value = originalWorkspaceDirectory || '';
            workspaceDirectoryModal.style.display = 'flex';
            workspaceDirectoryPath.focus();
        }
        function closeWorkspaceDirectoryDialog() {
            workspaceDirectoryModal.style.display = 'none';
            if (ideRoot.hidden) chatInput.focus();
        }
        document.getElementById('workspace-directory-cancel').onclick = closeWorkspaceDirectoryDialog;
        workspaceDirectoryModal.addEventListener('keydown', event => {
            if (event.key === 'Escape') closeWorkspaceDirectoryDialog();
        });
        document.getElementById('workspace-directory-form').onsubmit = event => {
            event.preventDefault();
            const path = workspaceDirectoryPath.value.trim();
            closeWorkspaceDirectoryDialog();
            if (path && path !== originalWorkspaceDirectory && chatWorkspace === originalWorkspaceDirectory) {
                sendToBridge({ action: 'set_directory', path, workspace: originalWorkspaceDirectory });
            }
        };

        ${functionKeys()}
        ${backgroundActivity()}
    </script>
<script>const desktopDisplayLabel = ${scriptText("mobile_lite_tool_display")};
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

(() => {
    const displayButton = document.getElementById('btn-header-termux');
    const requestDisplay = () => window.ReactNativeWebView.postMessage(JSON.stringify({ type: '_desktop_display' }));
    displayButton.title = desktopDisplayLabel;
    displayButton.setAttribute('aria-label', desktopDisplayLabel);
    displayButton.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 3H3a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h6v2H6v2h12v-2h-3v-2h6a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2zm0 14H3V5h18z"/></svg>';
    displayButton.onclick = requestDisplay;

    const terminalSuggestion = document.querySelector('.hero-suggestion-card[onclick="showTerminal(false)"]');
    if (terminalSuggestion) {
        terminalSuggestion.querySelector('h4').textContent = desktopDisplayLabel;
        terminalSuggestion.onclick = requestDisplay;
    }

    // Keep the dock independent of Mobile's transient drawer and dismissal handlers.
    let docked = false, refreshSessions;
    if (window.matchMedia) {
        const wide = window.matchMedia('(min-width: 1000px)');
        const style = document.createElement('style');
        style.textContent = \`
            .desktop-docked #sidebar { transform: translateX(0); z-index: 500; }
            .desktop-docked #sidebar-overlay.active { display: none; }
            .desktop-docked #app-main { left: var(--drawer-width); width: auto; }
        \`;
        document.head.appendChild(style);
        let collapsed = false;
        function syncDock(refresh = true) {
            toggleDrawer(false);
            docked = wide.matches && !collapsed;
            document.documentElement.classList.toggle('desktop-docked', docked);
            if (refresh && docked) sendToBridge({ action: 'get_sessions' });
        }
        function drawer(open) {
            if (!wide.matches) return toggleDrawer(open);
            collapsed = !open;
            syncDock();
        }
        document.getElementById('btn-open-drawer').onclick = () => drawer(!docked);
        document.getElementById('btn-close-drawer').onclick = () => drawer(false);
        wide.addEventListener('change', syncDock);
        syncDock(false);
    }

    window.desktopHost.onMessage(event => {
        if (docked && (event.type === 'ai_end' || event.type === 'clear_chat')) {
            clearTimeout(refreshSessions);
            refreshSessions = setTimeout(() => {
                if (docked) sendToBridge({ action: 'get_sessions' });
            }, 500);
        }
        if (event.type === 'desktop:show-terminal') showTerminal(true);
    });

    const composer = document.getElementById('chat-input');
    const dropZone = document.getElementById('input-capsule-dropzone');
    const isFileDrag = event => Array.from(event.dataTransfer?.types || []).includes('Files');
    for (const type of ['dragenter', 'dragover']) {
        document.addEventListener(type, event => {
            if (!isFileDrag(event)) return;
            event.preventDefault();
            event.dataTransfer.dropEffect = 'copy';
            dropZone.classList.add('drag-over');
        });
    }
    document.addEventListener('dragleave', event => {
        if (!event.relatedTarget) dropZone.classList.remove('drag-over');
    });
    document.addEventListener('drop', event => {
        dropZone.classList.remove('drag-over');
        const files = event.dataTransfer?.files;
        if (!files?.length && !isFileDrag(event)) return;
        event.preventDefault();
        if (!files?.length) return;
        handleSelectedFiles(files);
        composer.focus();
    });
    const send = document.getElementById('btn-send');
    send.setAttribute('aria-keyshortcuts', 'Meta+Enter Control+Enter');
    composer.addEventListener('keydown', event => {
        if (event.key !== 'Enter' || !(event.ctrlKey || event.metaKey) || event.altKey || event.shiftKey || event.isComposing) return;
        event.preventDefault();
        event.stopImmediatePropagation();
        if (!event.repeat) send.click();
    }, true);

    // Move focus before Chromium performs the native edit. This preserves
    // the first character, keyboard layout, undo history and input handlers.
    function focusForTyping(event) {
        const target = event.target;
        if (target === composer || event.defaultPrevented || event.isComposing ||
            target.isContentEditable || target.closest('input, textarea, select, [role="textbox"], [role="slider"]')) return;
        const paste = (event.ctrlKey || event.metaKey) && !event.altKey && event.key.toLowerCase() === 'v';
        const altGraph = event.getModifierState('AltGraph');
        if (!paste && (event.metaKey || (event.ctrlKey && !altGraph) ||
            (event.altKey && !altGraph && !navigator.platform.startsWith('Mac')) ||
            (event.key !== 'Dead' && [...event.key].length !== 1))) return;
        if (event.key === ' ' && target.closest('button, [role="button"], [role="checkbox"]')) return;
        if (!ideRoot.hidden || !terminalPanel.hidden || modalOpen() || heldDictationKey ||
            composer.disabled || composer.readOnly || !composer.getClientRects().length ||
            Array.from(document.querySelectorAll('dialog[open], [aria-modal="true"]')).some(dialog => dialog.getClientRects().length)) return;
        if (document.querySelector('#sidebar.open')) toggleDrawer(false);
        composer.focus({ preventScroll: true });
    }

    document.addEventListener('keydown', event => {
        focusForTyping(event);
        if (event.defaultPrevented || event.repeat || event.isComposing || event.altKey || event.shiftKey ||
            !(event.ctrlKey || event.metaKey) || !ideRoot.hidden || modalOpen() || heldDictationKey) return;
        let action;
        switch (event.key.toLowerCase()) {
            case 'g':
                action = () => {
                    if (cachedAgents.length < 2) return;
                    const current = cachedAgents.findIndex(agent => agent.name === activeAgentName);
                    sendToBridge({ action: 'select_agent', name: cachedAgents[(current + 1) % cachedAgents.length].name });
                };
                break;
            case 't': action = () => document.getElementById('status-mode').click(); break;
            case 'k': action = () => document.getElementById('btn-tray-new-chat').click(); break;
        }
        if (!action) return;
        event.preventDefault();
        action();
    });
})();

window.desktopHost.onMessage(event => { if (!event.type.startsWith("desktop:")) window.__receiveFromBridge(event); });</script></body>
</html>
`;
