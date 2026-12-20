import { scriptText } from './uiText.mjs';

export const terminalView = () => `
        const appMain = document.getElementById('app-main');
        const terminalPanel = document.getElementById('terminal-panel');
        const terminalScreen = document.getElementById('terminal-screen');
        const terminalStatus = document.getElementById('terminal-status');
        const terminalLocation = document.getElementById('terminal-location');
        const terminalStop = document.getElementById('terminal-stop');
        const terminalExpand = document.getElementById('terminal-expand');
        const terminalStart = document.getElementById('terminal-start');
        let shell;
        let shellFit;
        let shellID;
        let shellOpening = false;
        let fitFrame;
        let terminalMotion;
        let terminalClosing = false;

        function animateTerminal(frames) {
            terminalMotion?.cancel();
            terminalMotion = null;
            if (terminalPanel.animate && !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
                terminalMotion = terminalPanel.animate(frames, { duration: 275, easing: 'cubic-bezier(.24,.74,.28,1)' });
            }
            return terminalMotion;
        }

        function fitTerminal() {
            cancelAnimationFrame(fitFrame);
            fitFrame = requestAnimationFrame(() => {
                if (!terminalPanel.hidden && terminalScreen.clientWidth && terminalScreen.clientHeight) shellFit?.fit();
            });
        }

        function writeShell(text) {
            if (!shellID) return;
            const chars = Array.from(text);
            for (let i = 0; i < chars.length; i += 8192) {
                sendToBridge({ action: 'terminal_write', session_id: shellID, text: chars.slice(i, i + 8192).join('') });
            }
        }

        const terminalModifiers = new Map();
        function resetTerminalModifiers() {
            for (const button of terminalModifiers.values()) button.setAttribute('aria-pressed', 'false');
            terminalModifiers.clear();
        }

        function sendTerminalKey(text) {
            if (terminalModifiers.size && text) {
                const ctrl = terminalModifiers.has('ctrl');
                const alt = terminalModifiers.has('alt');
                resetTerminalModifiers();
                const modifier = 1 + (alt ? 2 : 0) + (ctrl ? 4 : 0);
                if (/^\\x1b(?:\\[|O)[A-FHP-S]$/.test(text)) {
                    text = '\\x1b[1;' + modifier + text.slice(-1);
                } else if (/^\\x1b\\[\\d+~$/.test(text)) {
                    text = text.slice(0, -1) + ';' + modifier + '~';
                } else {
                    const code = text[0].toUpperCase().charCodeAt(0);
                    const aliases = { ' ': 0, '2': 0, '3': 27, '4': 28, '5': 29, '6': 30, '7': 31, '8': 127, '?': 127, '/': 31 };
                    const control = aliases[text[0]] ?? (code >= 64 && code <= 95 ? code - 64 : null);
                    if (ctrl && control !== null) text = String.fromCharCode(control) + text.slice(1);
                    if (alt) text = '\\x1b' + text;
                }
            }
            writeShell(text);
        }

        function startShell() {
            if (!shell || shellOpening || shellID) return;
            shellFit.fit();
            shellOpening = true;
            terminalStart.hidden = true;
            terminalStatus.textContent = ${scriptText('mobile_lite_terminal_starting')};
            sendToBridge({ action: 'terminal_open', cols: shell.cols, rows: shell.rows });
        }

        function showTerminal(fullscreen = false) {
            if (!window.Terminal || !window.FitAddon) {
                appendLog(${scriptText('mobile_lite_terminal_unavailable')}, false);
                return;
            }
            chatInput.blur();
            const entering = terminalPanel.hidden || terminalClosing;
            terminalClosing = false;
            terminalPanel.style.pointerEvents = '';
            terminalPanel.hidden = false;
            if (typeof renderBackgroundActivity === 'function') renderBackgroundActivity();
            appWebView?.postMessage(JSON.stringify({ type: '_terminal_visibility', visible: true }));
            setTerminalFullscreen(fullscreen, entering);
            if (!shell) {
                window.Terminal.strings.promptLabel = ${scriptText('mobile_lite_terminal_input_label')};
                window.Terminal.strings.tooMuchOutput = ${scriptText('mobile_lite_terminal_accessible_output')};
                shell = new window.Terminal({
                    fontFamily: activeCodeFont, fontSize: 13, lineHeight: 1.17,
                    scrollback: 3000, cursorBlink: true, allowProposedApi: false,
                    theme: appearanceTerminalTheme(),
                });
                shellFit = new window.FitAddon.FitAddon();
                shell.loadAddon(shellFit);
                shell.open(terminalScreen);
                shell.options.linkHandler = { activate() {} };
                shell.onData(sendTerminalKey);
                shell.onBinary(data => {
                    if (shellID) sendToBridge({ action: 'terminal_write', session_id: shellID, data: btoa(data) });
                });
                shell.onResize(({ cols, rows }) => {
                    if (shellID) sendToBridge({ action: 'terminal_resize', session_id: shellID, cols, rows });
                });
                new ResizeObserver(fitTerminal).observe(terminalScreen);
                startShell();
            }
            fitTerminal();
        }

        function setTerminalFullscreen(fullscreen, entering = false) {
            const before = terminalPanel.getBoundingClientRect();
            terminalMotion?.cancel();
            terminalMotion = null;
            appMain.classList.toggle('terminal-mode', fullscreen);
            terminalPanel.classList.toggle('terminal-expanded', fullscreen);
            terminalExpand.textContent = fullscreen ? ${scriptText('mobile_lite_terminal_inline')} : ${scriptText('mobile_lite_terminal_expand')};
            if (fullscreen) {
                appMain.appendChild(terminalPanel);
            } else {
                hideWelcomeHero();
                chatContainer.appendChild(terminalPanel);
                chatContainer.scrollTop = chatContainer.scrollHeight;
            }
            const after = terminalPanel.getBoundingClientRect();
            const translate = 'translate(' + (before.left - after.left) + 'px,' + (before.top - after.top) + 'px)';
            if (entering || !before.width || !after.width || !after.height) {
                animateTerminal([{ opacity: 0, transform: 'translateY(12px) scale(.98)' }, { opacity: 1, transform: 'none' }]);
            } else {
                animateTerminal([
                    { transformOrigin: 'top left', transform: translate + ' scale(' + before.width / after.width + ',' + before.height / after.height + ')' },
                    { transformOrigin: 'top left', transform: 'none' },
                ]);
            }
            fitTerminal();
        }

        function hideTerminal() {
            if (terminalPanel.hidden || terminalClosing) return;
            terminalClosing = true;
            resetTerminalModifiers();
            terminalPanel.style.pointerEvents = 'none';
            shell?.blur();
            const finish = () => {
                if (!terminalClosing) return;
                terminalClosing = false;
                terminalPanel.hidden = true;
                appWebView?.postMessage(JSON.stringify({ type: '_terminal_visibility', visible: false }));
                terminalPanel.style.pointerEvents = '';
                appMain.classList.remove('terminal-mode');
                terminalPanel.classList.remove('terminal-expanded');
                appMain.appendChild(terminalPanel);
                if (typeof renderBackgroundActivity === 'function') renderBackgroundActivity();
            };
            const motion = animateTerminal([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(12px) scale(.98)' }]);
            if (motion) motion.finished.then(finish, () => {});
            else finish();
        }

        terminalExpand.onclick = () => setTerminalFullscreen(!appMain.classList.contains('terminal-mode'));
        terminalStart.onclick = startShell;
        document.getElementById('terminal-hide').onclick = hideTerminal;
        document.getElementById('terminal-keyboard').onclick = () => shell?.focus();
        terminalStop.onclick = () => {
            if (!shellID) return;
            terminalStop.disabled = true;
            sendToBridge({ action: 'terminal_close', session_id: shellID });
        };
        terminalPanel.querySelectorAll('[data-terminal-key]').forEach(button => {
            button.addEventListener('pointerdown', event => event.preventDefault());
            button.onclick = () => {
                const key = button.dataset.terminalKey;
                if (key === 'ctrl' || key === 'alt') {
                    if (terminalModifiers.has(key)) terminalModifiers.delete(key);
                    else terminalModifiers.set(key, button);
                    button.setAttribute('aria-pressed', String(terminalModifiers.has(key)));
                    shell?.focus();
                    return;
                }
                const keys = { tab: '\\t', escape: '\\x1b',
                    up: '\\x1b[A', down: '\\x1b[B', left: '\\x1b[D', right: '\\x1b[C' };
                sendTerminalKey(keys[key]);
            };
        });

        function receiveTerminalEvent(msg) {
            if (msg.type === 'terminal_started') {
                if (!shell) return;
                resetTerminalModifiers();
                shellID = msg.session_id;
                shellOpening = false;
                terminalStart.hidden = true;
                terminalStop.disabled = false;
                const folder = (msg.workspace || '').split('/').filter(Boolean).pop();
                const executable = (msg.executable || '').split('/').pop();
                terminalLocation.textContent = [folder, executable].filter(Boolean).join(' · ');
                terminalLocation.title = msg.workspace || '';
                terminalStatus.textContent = '';
                document.getElementById('terminal-changes').replaceChildren();
                shell.options.disableStdin = false;
                const { cols, rows } = shell;
                sendToBridge({ action: 'terminal_resize', session_id: shellID, cols, rows });
                fitTerminal();
            } else if (msg.type === 'terminal_output' && msg.session_id === shellID) {
                shell?.write(Uint8Array.from(atob(msg.data), char => char.charCodeAt(0)));
            } else if (msg.type === 'terminal_exited' && msg.session_id === shellID) {
                shellID = undefined;
                shell.options.disableStdin = true;
                terminalStop.disabled = true;
                terminalStart.hidden = false;
                terminalStatus.textContent = ${scriptText('mobile_lite_terminal_exited')};
            } else if (msg.type === 'terminal_action_result' && !msg.ok) {
                if (msg.action === 'terminal_open') {
                    shellOpening = false;
                    terminalStart.hidden = false;
                }
                if (msg.action === 'terminal_close' && shellID) terminalStop.disabled = false;
                terminalStatus.textContent = msg.error;
            }
        }
`;
