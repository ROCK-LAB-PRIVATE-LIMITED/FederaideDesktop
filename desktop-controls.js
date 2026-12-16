(() => {
    const marginPanel = document.querySelector('[data-appearance-panel="fonts"]');
    if (marginPanel) {
        document.getElementById('chat-container').style.scrollbarGutter = 'stable both-edges';
        const language = document.documentElement.lang;
        const labels = {
            en: ['Chat side margins', 'Composer side margins'],
            bn: ['চ্যাটের পাশের মার্জিন', 'বার্তা লেখার বক্সের পাশের মার্জিন'],
            hi: ['चैट के किनारों का मार्जिन', 'संदेश बॉक्स के किनारों का मार्जिन'],
        }[language] || ['Chat side margins', 'Composer side margins'];
        for (const [index, id, initial] of [[0, 'chat-container', 6], [1, 'input-dock', 8]]) {
            const key = 'federaide-desktop-side-margin-' + id;
            const saved = localStorage.getItem(key);
            const panel = document.getElementById(id);
            const label = document.createElement('label');
            label.className = 'appearance-radius';
            const caption = document.createElement('span');
            const slider = document.createElement('input');
            slider.type = 'range';
            slider.min = '0';
            slider.max = '30';
            slider.step = '1';
            slider.value = saved !== null && Number.isFinite(Number(saved)) ? saved : String(initial);
            const apply = () => {
                caption.textContent = labels[index] + ' · ' + slider.value + '%';
                panel.style.paddingInline = slider.value + '%';
            };
            slider.addEventListener('input', () => {
                apply();
                localStorage.setItem(key, slider.value);
            });
            label.append(caption, slider);
            marginPanel.appendChild(label);
            apply();
        }
    }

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

    window.desktopHost.onMessage(event => {
        if (event.type === 'desktop:show-terminal') showTerminal(true);
    });

    const composer = document.getElementById('chat-input');
    const send = document.getElementById('btn-send');
    send.setAttribute('aria-keyshortcuts', 'Meta+Enter Control+Enter');
    composer.addEventListener('keydown', event => {
        if (event.key !== 'Enter' || !(event.ctrlKey || event.metaKey) || event.altKey || event.shiftKey || event.isComposing) return;
        event.preventDefault();
        event.stopImmediatePropagation();
        if (!event.repeat) send.click();
    }, true);

    const shortcuts = {
        F1: () => openTeamsModal(),
        F2: () => toggleDrawer(true),
        F3: () => openGlobalSettings(),
        F4: () => openAgentConfig(),
        F8: () => openMobileIDE(),
    };
    document.addEventListener('keydown', event => {
        if (event.defaultPrevented || event.repeat || event.isComposing || event.altKey || event.shiftKey) return;
        const modifier = event.ctrlKey || event.metaKey;
        let action = modifier ? undefined : shortcuts[event.key];
        if (modifier && document.getElementById('mobile-ide').hidden &&
            !document.querySelector('.modal-overlay:is([style*="display: flex"], [style*="display: block"], [style*="display: grid"])')) {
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
        }
        if (!action) return;
        event.preventDefault();
        action();
    });
})();
