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
        style.textContent = `
            .desktop-docked #sidebar { transform: translateX(0); z-index: 500; }
            .desktop-docked #sidebar-overlay.active { display: none; }
            .desktop-docked #app-main { left: var(--drawer-width); width: auto; }
        `;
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
