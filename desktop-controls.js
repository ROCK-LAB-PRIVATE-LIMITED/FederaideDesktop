(() => {
    const displayButton = document.getElementById('btn-header-termux');
    const requestDisplay = (popOut = false) => window.ReactNativeWebView.postMessage(JSON.stringify({
        type: '_desktop_display', popOut,
    }));
    displayButton.title = desktopControlLabels.display;
    displayButton.setAttribute('aria-label', desktopControlLabels.display);
    displayButton.setAttribute('aria-haspopup', 'dialog');
    displayButton.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 3H3a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h6v2H6v2h12v-2h-3v-2h6a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2zm0 14H3V5h18z"/></svg>';
    displayButton.onclick = () => requestDisplay();

    const terminalSuggestion = document.querySelector('.hero-suggestion-card[onclick="showTerminal(false)"]');
    if (terminalSuggestion) {
        terminalSuggestion.querySelector('h4').textContent = desktopControlLabels.display;
        terminalSuggestion.onclick = () => requestDisplay();
    }

    document.body.insertAdjacentHTML('beforeend', '<dialog id="desktop-display" aria-labelledby="desktop-display-title" ' +
        'style="width:min(1080px,92vw);max-width:none;height:min(780px,88vh);max-height:none;padding:0;' +
        'background:var(--bg-card);color:var(--text-main);border:1px solid var(--border-subtle);border-radius:8px">' +
        '<div style="display:flex;flex-direction:column;height:100%"><div style="display:flex;align-items:center;gap:12px;padding:8px 12px">' +
        '<strong id="desktop-display-title" style="flex:1"></strong><button type="button" id="desktop-display-popout" class="modal-btn btn-secondary">↗</button>' +
        '<button type="button" id="desktop-display-close" class="modal-btn btn-secondary" autofocus></button></div>' +
        '</div></dialog>');
    const display = document.getElementById('desktop-display');
    const popOut = document.getElementById('desktop-display-popout');
    const close = document.getElementById('desktop-display-close');
    display.querySelector('strong').textContent = desktopControlLabels.display;
    popOut.title = desktopControlLabels.expand;
    popOut.setAttribute('aria-label', desktopControlLabels.expand);
    close.textContent = desktopControlLabels.close;
    close.onclick = () => display.close();
    popOut.onclick = () => {
        display.close();
        requestDisplay(true);
    };
    display.addEventListener('close', () => {
        if (!display.open) display.querySelector('iframe')?.remove();
    });
    window.desktopHost.onMessage(event => {
        if (event.type !== 'desktop:show-display' || display.open) return;
        display.querySelector('iframe')?.remove();
        const frame = document.createElement('iframe');
        frame.title = desktopControlLabels.display;
        frame.setAttribute('sandbox', 'allow-scripts allow-same-origin');
        frame.referrerPolicy = 'no-referrer';
        frame.style.cssText = 'border:0;flex:1;min-height:0;width:100%;background:#101010';
        frame.src = event.url;
        display.firstElementChild.appendChild(frame);
        display.showModal();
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
        if (event.defaultPrevented || event.repeat || event.isComposing || display.open || event.altKey || event.shiftKey) return;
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
