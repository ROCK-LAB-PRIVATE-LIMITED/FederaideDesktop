const fs = require('node:fs');
const path = require('node:path');

const [mobileSource, output, rendererBundle] = process.argv.slice(2);
if (!mobileSource || !output || !rendererBundle) throw new Error('Usage: stage-shared-ui.cjs MOBILE_SOURCE OUTPUT RENDERER_BUNDLE');
const mobile = path.resolve(mobileSource);
fs.mkdirSync(output, { recursive: true });

const read = name => fs.readFileSync(path.join(mobile, name), 'utf8');
const imported = new Set();
const importPattern = /^(import .+? from )(['"])(\.\/[^'"]+)\2;$/gm;
function stage(relative) {
    const ext = path.extname(relative);
    const input = ['.json', '.csv', '.js'].includes(ext) ? relative : relative + '.js';
    const target = input.replace(/\.js$/, '') + '.mjs';
    if (imported.has(target)) return target;
    imported.add(target);

    let source;
    if (input === 'rendererBundle.generated.js') {
        source = fs.readFileSync(rendererBundle, 'utf8').replace(/^module\.exports\s*=/, 'export default');
    } else if (ext === '.csv') {
        const { parseCatalog } = require(path.join(mobile, 'scripts/parseCatalog.js'));
        source = 'export default ' + JSON.stringify(parseCatalog(read(input))) + ';';
    } else if (ext === '.json') {
        source = 'export default ' + JSON.stringify(JSON.parse(read(input))) + ';';
    } else {
        source = rewriteImports(read(input));
    }

    const destination = path.join(output, target);
    fs.mkdirSync(path.dirname(destination), { recursive: true });
    fs.writeFileSync(destination, source);
    return target;
}

function rewriteImports(source) {
    return source.replace(importPattern, (_, prefix, quote, relative) =>
        prefix + quote + './' + stage(relative.slice(2)) + quote + ';');
}

const app = read('App.js');
const declaration = /^const createClientHTML = .* => `$/m;
const start = app.search(declaration);
const end = app.indexOf('\nfunction NativeModalMotion(', start);
if (start < 0 || end < 0) throw new Error('Mobile renderer boundaries changed');

let template = app.slice(start, end).trimEnd();
if (!template.endsWith('`;')) throw new Error('Unexpected Mobile renderer template');
template = template.replace(declaration, "export const createClientHTML = (nativeApplicationVersion, webViewToken = '', enableYouTube = true) => `");
const media = fs.readFileSync(path.resolve(__dirname, '../desktop-media.js'), 'utf8');
const controls = fs.readFileSync(path.resolve(__dirname, '../desktop-controls.js'), 'utf8');
const desktopScript = media + '\n' + controls + '\nwindow.desktopHost.onMessage(event => { if (!event.type.startsWith("desktop:")) window.__receiveFromBridge(event); });';
const desktopLabels = 'const desktopDisplayLabel = ${scriptText("mobile_lite_tool_display")};\n';
template = template.replace('</body>', () => '<script>' + desktopLabels + desktopScript.replace(/[\\`$]/g, '\\$&') + '</script></body>');
const imports = [
    "import { htmlText, scriptText, uiLanguage } from './uiText';",
    "import { liteCommands } from './liteCommands';",
    "import { automationPanels, automationView } from './automationView';",
    "import { rgbPicker, rgbPickerStyles, rgbPickerCode } from './rgbPicker';",
    "import { mobileSurfaces } from './mobileSurfaces';",
    "import { terminalView } from './terminalView';",
    "import { freshChatMarkup, freshChatScript } from './freshChat';",
    "import { chatActivity } from './chatActivity';",
    "import { chatMediaView } from './chatMedia';",
    "import { voiceWaterfall } from './voiceWaterfall';",
    "import { functionKeys } from './functionKeys';",
    "import { backgroundActivity } from './backgroundActivity';",
    "import { innerLifeView } from './innerLifeView';",
    "import { ideMarkup, ideStyles, ideView } from './ideView';",
    "import { appearanceMarkup, appearanceStyles, appearanceView } from './appearanceView';",
    "import rendererScripts from './rendererBundle.generated';",
    "import { onboardingPersonaCode } from './onboardingPersonas';",
];
fs.writeFileSync(path.join(output, 'web.mjs'), rewriteImports(imports.join('\n')) + '\n\n' + template + '\n');
stage('liteBridge');
stage('startupView');
for (const license of ['Michroma-OFL.txt', 'SpaceGrotesk-OFL.txt']) {
    const relative = path.join('assets', license);
    const source = path.join(mobile, relative);
    if (fs.existsSync(source)) fs.copyFileSync(source, path.join(output, relative));
}
stage('googleFonts');
