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

    window.desktopHost.onMessage(event => {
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
