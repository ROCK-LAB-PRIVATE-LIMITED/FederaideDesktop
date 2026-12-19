import michroma from './assets/startup-font.json.mjs';
import spaceGrotesk from './assets/startup-status-font.json.mjs';
import { htmlText } from './uiText.mjs';

export const startupHTML = `<!doctype html>
<html><head>
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; font-src data:">
<style>
  @font-face { font-family: Michroma; src: url(data:font/ttf;base64,${michroma}) format('truetype'); }
  @font-face { font-family: 'Space Grotesk'; src: url(data:font/ttf;base64,${spaceGrotesk}) format('truetype'); }
  * { box-sizing: border-box; }
  body { margin: 0; display: grid; place-items: center; min-height: 100vh; background: #060709; color: #f0f2f5; }
  .mark { position: relative; width: fit-content; max-width: calc(100% - 2rem); padding: 1rem .25rem; text-align: center; }
  h1 { margin: 0; padding-inline-start: .09em; font: clamp(20px, 7vw, 38px) Michroma, sans-serif; letter-spacing: .09em; }
  .mark > p { max-width: 60ch; margin: .85rem auto .3rem; font: 400 1rem/1.45 'Space Grotesk', system-ui, sans-serif; overflow-wrap: anywhere; }
  .mark > p:empty { display: none; }
  .mark::after { content: ''; position: absolute; inset: auto 0 0; height: 2px;
    background: linear-gradient(90deg,transparent,#72d9c5 36%,#b5adf4 68%,transparent);
    transform-origin: center; animation: tide .64s ease-in-out infinite alternate; }
  @keyframes tide { from { transform: translateX(-4%) scaleX(.52); opacity: .4; }
    to { transform: translateX(4%) scaleX(.96); opacity: .92; } }
  @media (prefers-reduced-motion: reduce) { .mark::after { animation: none; } }
</style>
</head><body><main class="mark"><h1>${htmlText('mobile_lite_app_name')}</h1></main></body></html>`;

