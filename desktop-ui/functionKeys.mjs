export const functionKeys = () => `
    function cycleWorkspaceView() {
        if (ideRoot.hidden) {
            if (ideSuspended) return resumeMobileIDE();
            const file = [...ideFiles.values()].reverse().find(tab => tab.workspace === ideWorkspace);
            if (file) {
                toggleDrawer(false);
                activateIDETab(file);
            } else openMobileIDE(ideDirectory.get(ideWorkspace)?.path || '');
            return;
        }
        if (ideRuns.hidden) {
            const run = [...ideExecutions.values()].reverse().find(tab => tab.workspace === ideWorkspace);
            if (run) {
                activateIDETab(run);
                return;
            }
        }
        closeMobileIDE();
        chatInput.focus();
    }

    const shortcutActions = {
        cycle_view: cycleWorkspaceView,
        ide_create_folder: () => openIDENewEntry('folder'),
        ide_change_folder: openWorkspaceDirectoryDialog,
        ide_venv_manager: () => openIDERunSettings('python', true),
    };
    const modalOpen = () => document.querySelector('.modal-overlay:is([style*="display: flex"], [style*="display: block"], [style*="display: grid"])') ||
        document.querySelector('#ide-confirm:not([hidden]), #ide-actions:not([hidden])');
    let functionKeyBindings = {};
    let heldDictationKey = '';

    function receiveFunctionKeys(bindings) {
        if (bindings && typeof bindings === 'object' && !Array.isArray(bindings)) functionKeyBindings = bindings;
    }

    function finishKeyDictation(phase) {
        if (!heldDictationKey) return;
        heldDictationKey = '';
        voiceHold(phase, 'keyboard');
    }

    window.addEventListener('blur', () => finishKeyDictation('cancel'));
    document.addEventListener('keyup', event => {
        if (!heldDictationKey || event.key !== heldDictationKey) return;
        event.preventDefault();
        event.stopPropagation();
        finishKeyDictation('release');
    }, true);
    document.addEventListener('keydown', event => {
        if (event.defaultPrevented || event.isComposing || event.altKey || event.shiftKey || event.ctrlKey || event.metaKey) return;
        if (event.key === 'Escape' && heldDictationKey) {
            event.preventDefault();
            event.stopPropagation();
            finishKeyDictation('cancel');
            return;
        }
        if (modalOpen() || !Object.hasOwn(functionKeyBindings, event.key)) return;
        const action = functionKeyBindings[event.key];
        if (action === 'hold_mic' && ideRoot.hidden && voiceEnabled && dictationEnabled) {
            event.preventDefault();
            event.stopPropagation();
            if (!event.repeat && !heldDictationKey && voiceHold('start', 'keyboard')) heldDictationKey = event.key;
            return;
        }
        if (heldDictationKey) return;
        const command = slashCommands.find(([names]) => names.includes(action));
        const run = Object.hasOwn(shortcutActions, action) ? shortcutActions[action] : command && (() => {
            if (action !== '/runsettings') closeMobileIDE();
            toggleDrawer(false);
            command[2]('');
        });
        if (!run) return;
        event.preventDefault();
        event.stopPropagation();
        if (!event.repeat) run();
    }, true);
`;
