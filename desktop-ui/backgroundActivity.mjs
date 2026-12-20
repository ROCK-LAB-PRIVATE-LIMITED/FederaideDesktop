import { scriptText, scriptTextMap } from './uiText.mjs';

export const backgroundActivity = () => `
    const activityStrip = document.getElementById('background-activity');
    const activityLabels = ${scriptTextMap('mobile_activity_')};
    const activityKinds = {
        shell: ['terminal', '›_'],
        execution: ['terminal', '›_'],
        terminal: ['terminal', '›_'],
        contractor: ['contractor', '◆'],
        chat: ['chat', '≋'],
    };
    let activityTeam = '', activityItems = [], activitySignature = '';
    let activityTimer, activitySequence = 0, activityRequest = '';

    function requestBackgroundActivity() {
        clearTimeout(activityTimer);
        if (!activityTeam || document.hidden) return;
        activityRequest = String(++activitySequence);
        sendToBridge({ action: 'background_activity', value: activityRequest });
        activityTimer = setTimeout(requestBackgroundActivity, 2000);
    }

    function updateBackgroundActivityTeam(team) {
        if (!team || team === activityTeam) return;
        activityTeam = team;
        activityItems = [];
        renderBackgroundActivity();
        requestBackgroundActivity();
    }

    function receiveBackgroundActivity(msg) {
        if (!msg.ok || msg.team !== activityTeam || msg.value !== activityRequest || !Array.isArray(msg.items)) return;
        activityItems = msg.items;
        renderBackgroundActivity();
    }

    function renderBackgroundActivity() {
        const items = activityItems.filter(item => Object.hasOwn(activityKinds, item.kind) &&
            (item.kind !== 'shell' || terminalPanel.hidden || terminalClosing));
        const signature = JSON.stringify(items);
        if (signature === activitySignature) return;
        activitySignature = signature;
        const scroll = activityStrip.scrollLeft;
        activityStrip.replaceChildren();
        activityStrip.hidden = items.length === 0;
        for (const item of items) {
            const [kind, glyph] = activityKinds[item.kind];
            const tab = item.kind === 'execution' ? ideExecutions.get(item.id) : undefined;
            const open = item.kind === 'shell' ? () => showTerminal(false) :
                item.kind === 'chat' ? () => openBackgroundSessions(item.id) :
                tab ? () => activateIDETab(tab) : undefined;
            const chip = document.createElement(open ? 'button' : 'span');
            if (open) {
                chip.type = 'button';
                chip.onclick = open;
            } else {
                chip.setAttribute('role', 'img');
            }
            chip.className = 'background-activity-item';
            chip.dataset.kind = kind;
            chip.dataset.state = item.state;
            const label = ${scriptText('mobile_activity_description')};
            chip.title = formatMobileText(label, {
                type: activityLabels[kind],
                name: item.name ? ' · ' + item.name : '',
                state: activityLabels[item.state] || '',
            });
            chip.setAttribute('aria-label', chip.title);
            const symbol = document.createElement('span');
            symbol.setAttribute('aria-hidden', 'true');
            symbol.textContent = glyph;
            chip.appendChild(symbol);
            activityStrip.appendChild(chip);
        }
        activityStrip.scrollLeft = scroll;
    }

    document.addEventListener('visibilitychange', requestBackgroundActivity);
`;
