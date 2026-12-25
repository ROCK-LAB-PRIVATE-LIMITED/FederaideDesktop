import { htmlText, scriptText, scriptTextMap } from './uiText.mjs';

export const automationPanels = (surface) => surface === 'background' ? backgroundChatPanel() : `
    <div id="automation-modal" class="modal-overlay">
        <div class="modal-dialog">
            <h2 id="automation-title"></h2>
            <div id="automation-body" class="modal-body"></div>
            <footer id="automation-footer">
                <p id="automation-feedback" class="automation-caption" role="status"></p>
                <div class="modal-actions">
                    <button type="button" class="modal-btn btn-secondary" id="automation-close">${htmlText('mobile_close')}</button>
                    <div id="automation-actions"></div>
                </div>
            </footer>
        </div>
    </div>
`;

const backgroundChatPanel = () => `
    <section id="background-chat" hidden aria-label="${htmlText('mobile_automation_background')}">
        <div id="background-chat-nav">
            <button class="modal-btn btn-secondary" type="button" id="background-main">${htmlText('mobile_background_main_chat')}</button>
            <select class="form-control" id="background-selection" aria-label="${htmlText('mobile_automation_background')}"></select>
            <span id="background-chat-state" role="status"></span>
        </div>
        <div id="background-transcript"></div>
        <div id="background-pending"></div>
        <div id="background-actions" hidden>
            <div class="background-controls">
                <button class="modal-btn btn-secondary" type="button" id="background-toggle" aria-controls="background-composer"
                    aria-expanded="false">${htmlText('mobile_background_write_message')}</button>
                <button class="modal-btn btn-secondary" type="button" id="background-latest" hidden>${htmlText('mobile_background_latest')}</button>
            </div>
            <div id="background-composer" hidden>
                <textarea class="form-control" id="background-interject" rows="2" maxlength="8192"
                    aria-label="${htmlText('mobile_automation_message')}"></textarea>
                <button class="modal-btn btn-primary" type="button" id="background-send">${htmlText('mobile_automation_send')}</button>
            </div>
        </div>
    </section>
`;

export const automationView = () => `
    const automationText = ${scriptTextMap('mobile_automation_')};
    const automationModal = document.getElementById('automation-modal');
    const automationBody = document.getElementById('automation-body');
    const automationActions = document.getElementById('automation-actions');
    const automationFeedback = document.getElementById('automation-feedback');
    const automationBack = document.getElementById('automation-close');
    const backgroundBadge = document.getElementById('btn-background-sessions');
    let automationPanel = '', automationDraft = null, scheduleProposal = null;
    let automationRequest = 0, backgroundTimer, backgroundSelected = '';
    const backgroundChat = document.getElementById('background-chat');
    const backgroundTranscript = document.getElementById('background-transcript');
    const backgroundSelection = document.getElementById('background-selection');
    const backgroundInput = document.getElementById('background-interject');
    const backgroundToggle = document.getElementById('background-toggle');
    const backgroundSend = document.getElementById('background-send');
    const backgroundComposer = document.getElementById('background-composer');
    const backgroundActions = document.getElementById('background-actions');
    const backgroundLatest = document.getElementById('background-latest');
    let backgroundOpen = false, backgroundInputVisible = false, backgroundSnapshot = [], pendingBackgroundOpen = '';
    let backgroundSequence = 0, backgroundRequest = null, backgroundDirty = false, backgroundLoaded = '', foregroundScroll = 0;
    const backgroundDrafts = new Map(), backgroundScroll = new Map(), backgroundSends = new Map();
    const backgroundRows = new Map();
    let automationTeam = '', automationSession = '';
    function updateAutomationScope(team, session) {
        if (team && team !== automationTeam) {
            closeAutomation();
            closeBackgroundChat();
            backgroundSnapshot = [];
            clearBackgroundRequest();
            backgroundSelected = pendingBackgroundOpen = backgroundLoaded = '';
            backgroundDrafts.clear();
            backgroundScroll.clear();
            backgroundSends.clear();
            backgroundRows.clear();
            backgroundTranscript.replaceChildren();
            backgroundBadge.hidden = true;
            backgroundBadge.style.display = 'none';
            requestBackground();
        } else if (session && session !== automationSession) {
            if (scheduleProposal) closeAutomation();
            closeBackgroundChat();
        }
        if (team) automationTeam = team;
        if (session) automationSession = session;
    }
    const scheduleRepeats = ['once', 'hourly', 'daily', 'weekly', 'monthly', 'annually'];
    let contractorPresets = {};
    function automationNode(tag, text, parent = automationBody) {
        const node = document.createElement(tag);
        if (text) node.textContent = text;
        parent.appendChild(node);
        return node;
    }
    function automationButton(text, handler, parent = automationBody) {
        const button = automationNode('button', text, parent);
        button.type = 'button';
        button.className = 'modal-btn btn-secondary';
        button.onclick = handler;
        return button;
    }
    function automationAction(text, handler, appearance = 'primary') {
        const button = automationButton(text, handler, automationActions);
        button.className = 'modal-btn btn-' + appearance;
        return button;
    }
    function automationGoBack(handler, label = automationText.back) {
        automationBack.textContent = label;
        automationBack.onclick = handler;
    }
    function automationField(parent, title, value, kind = 'text', options = []) {
        const row = automationNode('label', title, parent);
        row.className = 'form-group';
        const input = automationNode(kind === 'select' ? 'select' : kind === 'textarea' ? 'textarea' : 'input', '', row);
        input.className = kind === 'checkbox' ? '' : 'form-control';
        if (kind === 'select') {
            for (const [key, label] of options) automationNode('option', label, input).value = key;
        } else if (kind === 'checkbox') {
            input.type = 'checkbox';
            input.checked = value === true;
            return input;
        } else if (kind !== 'textarea') input.type = kind;
        input.value = value ?? '';
        return input;
    }
    function automationSend(action, args = {}) {
        const value = String(++automationRequest);
        sendToBridge({ action, ...args, value });
        return value;
    }
    function automationTitle(panel, title) {
        automationPanel = panel;
        document.getElementById('automation-title').textContent = title;
        automationBody.replaceChildren();
        automationBody.scrollTop = 0;
        automationActions.replaceChildren();
        automationFeedback.textContent = '';
        automationGoBack(closeAutomation, ${scriptText('mobile_close')});
        automationModal.style.display = 'flex';
    }
    function resetScheduleForm() {
        teamPeerTarget = null;
        if (scheduleProposal) sendToBridge({ action: 'decline_schedule', call_id: scheduleProposal.call_id });
        scheduleProposal = null;
        automationPanel = '';
        automationDraft = null;
        automationRequest++;
    }
    function closeAutomation() {
        const target = teamPeerTarget;
        resetScheduleForm();
        automationModal.style.display = 'none';
        if (target) {
            document.getElementById('teams-modal').style.display = 'flex';
            target.button.focus();
        }
    }
    document.getElementById('btn-tray-contractors').onclick = () => { toggleDrawer(false); openContractors(); };
    document.getElementById('btn-tray-background').onclick = () => { toggleDrawer(false); openBackgroundSessions(); };
    backgroundBadge.onclick = () => openBackgroundSessions(
        backgroundSnapshot.find(session => session.state === 'waiting')?.id || backgroundSelected);
    document.getElementById('background-main').onclick = closeBackgroundChat;
    backgroundSelection.onchange = () => selectBackgroundChat(backgroundSelection.value);
    backgroundToggle.onclick = () => {
        backgroundInputVisible = !backgroundInputVisible;
        renderBackground();
        if (backgroundInputVisible) backgroundInput.focus();
        else backgroundToggle.focus();
    };
    backgroundSend.onclick = sendBackgroundMessage;
    backgroundLatest.onclick = () => {
        backgroundTranscript.scrollTop = backgroundTranscript.scrollHeight;
        updateBackgroundControls();
    };
    backgroundTranscript.addEventListener('scroll', updateBackgroundControls, { passive: true });
    backgroundInput.addEventListener('input', updateBackgroundControls);
    backgroundInput.addEventListener('keydown', event => {
        if (event.key === 'Enter' && (event.ctrlKey || event.metaKey) && !event.isComposing) {
            event.preventDefault();
            event.stopPropagation();
            sendBackgroundMessage();
        }
    });
    document.addEventListener('keydown', event => {
        if (event.key === 'Escape' && automationModal.style.display === 'flex' && !activeInteraction) {
            event.preventDefault();
            closeAutomation();
        } else if (event.key === 'Escape' && backgroundOpen && !activeInteraction) {
            event.preventDefault();
            closeBackgroundChat();
        }
        if (event.ctrlKey && event.shiftKey && !event.altKey && event.key.toLowerCase() === 'x' &&
            backgroundOpen && !backgroundToggle.hidden && !activeInteraction) {
            event.preventDefault();
            backgroundToggle.click();
        } else if (event.ctrlKey && !event.altKey && !event.shiftKey && event.key.toLowerCase() === 'x' &&
            !window.getSelection()?.toString() &&
            document.activeElement?.selectionStart === document.activeElement?.selectionEnd) {
            event.preventDefault();
            if (backgroundOpen) closeBackgroundChat();
            else openBackgroundSessions();
        }
    });
    function openContractors(arg = '') {
        if (arg && arg !== 'add' && arg !== 'delete' && !arg.startsWith('edit ') && !arg.startsWith('delete ')) return false;
        closeAutomation();
        automationTitle('contractors', automationText.contractors);
        automationDraft = { contractorCommand: arg };
        automationSend('contractors_list');
    }
    function showContractors(message, command = '') {
        automationTitle('contractors', automationText.contractors);
        contractorPresets = Object.fromEntries((message.presets || []).map(preset => [preset.format, preset]));
        const profiles = message.profiles || [];
        if (command.startsWith('delete ')) {
            const match = profiles.find(row => row.profile.name === command.slice(7).trim());
            if (match) { confirmContractorRemoval(match); return; }
            automationFeedback.textContent = automationText.conflict;
        }
        if (command === 'delete') {
            document.getElementById('automation-title').textContent = automationText.delete_contractor;
            automationGoBack(() => openContractors());
            if (!profiles.length) automationNode('p', automationText.no_contractors);
            for (const row of profiles) automationButton(row.profile.name, () => confirmContractorRemoval(row));
            return;
        }
        const programs = message.installed || [];
        automationNode('p', programs.length ? automationText.detected + ' ' + programs.join(', ') : automationText.none_detected)
            .className = 'automation-caption';
        automationAction(automationText.add_contractor, () => editContractor(null));
        for (const row of profiles) {
            const label = row.profile.name + ' · ' + row.profile.executable;
            const actions = automationNode('div', '');
            actions.className = 'contractor-profile-actions';
            automationButton(label, () => editContractor(row), actions);
            const remove = automationButton(${scriptText('mobile_delete')}, () => confirmContractorRemoval(row), actions);
            remove.setAttribute('aria-label', formatMobileText(automationText.remove_named_contractor, { name: row.profile.name }));
        }
        if (command === 'add') editContractor(null);
        if (command.startsWith('edit ')) {
            const match = profiles.find(row => row.profile.name === command.slice(5).trim());
            if (match) editContractor(match);
            else automationNode('p', automationText.conflict);
        }
    }
    function editContractor(row) {
        automationTitle('contractor_edit', row ? row.profile.name : automationText.add_contractor);
        const profile = row?.profile || {};
        const preset = profile.format || 'codex-app-server';
        const initial = contractorPresets[preset] || {};
        const format = automationField(automationBody, automationText.format, preset, 'select',
            Object.keys(contractorPresets).map(value => [value, automationText["preset_" + value] || value]));
        const name = automationField(automationBody, automationText.name, profile.name);
        name.readOnly = !!row;
        const executable = automationField(automationBody, automationText.executable, profile.executable ?? initial.executable);
        const args = automationField(automationBody, automationText.argv, (profile.arguments ?? initial.arguments ?? []).join('\\n'), 'textarea');
        const folder = automationField(automationBody, automationText.folder, profile.folder);
        const timeout = automationField(automationBody, automationText.timeout, profile.timeout_seconds ?? 0, 'number');
        const exitCode = automationField(automationBody, automationText.exit_code, profile.permission_exit_code ?? 0, 'number');
        const approval = automationField(automationBody, automationText.approval, profile.approval_mode || 'ask', 'select',
            ['ask', 'defer', 'stop', 'yolo'].map(key => [key, automationText['approval_' + key]]));
        const details = automationField(automationBody, automationText.details, profile.approval_view || 'compact', 'select',
            ['compact', 'full'].map(key => [key, automationText['details_' + key]]));
        const replies = automationNode('div', '');
        const approvalReply = automationField(replies, automationText.approval_reply, profile.approval_reply);
        const denialReply = automationField(replies, automationText.denial_reply, profile.denial_reply);
        approvalReply.placeholder = 'y';
        denialReply.placeholder = 'n';
        automationNode('small', automationText.reply_help, replies);
        const showReplies = () => {
            replies.hidden = !['text', 'json', 'codex', 'claude', 'hermes', 'protocol'].includes(format.value);
        };
        showReplies();
        format.onchange = () => {
            showReplies();
            const choice = contractorPresets[format.value];
            executable.value = choice.executable;
            args.value = (choice.arguments || []).join('\\n');
        };
        const feedback = automationFeedback;
        const test = automationAction(automationText.test_save, () => {
            const settings = { name: name.value.trim(), format: format.value, executable: executable.value.trim(),
                arguments: args.value ? args.value.split('\\n') : [], folder: folder.value.trim(),
                timeout_seconds: Number(timeout.value), permission_exit_code: Number(exitCode.value),
                approval_mode: approval.value, approval_view: details.value };
            if (!replies.hidden) {
                if (approvalReply.value) settings.approval_reply = approvalReply.value;
                if (denialReply.value) settings.denial_reply = denialReply.value;
            }
            const revision = row?.revision || '';
            test.disabled = true;
            feedback.textContent = automationText.testing;
            automationDraft = { settings, revision, feedback, test };
            automationSend('contractor_test', { settings, revision });
        });
        if (row) automationAction(${scriptText('mobile_delete')}, () => confirmContractorRemoval(row), 'secondary');
        automationGoBack(() => openContractors());
    }
    function confirmContractorRemoval(row) {
        automationTitle('contractor_delete', automationText.contractors);
        automationNode('p', formatMobileText(automationText.remove_contractor, { name: row.profile.name }));
        const remove = automationAction(${scriptText('mobile_delete')}, () => {
            remove.disabled = true;
            automationSend('contractor_remove', { name: row.profile.name, revision: row.revision });
        }, 'danger');
        automationDraft = { feedback: automationFeedback, remove };
        automationGoBack(() => openContractors(), ${scriptText('mobile_cancel')});
        automationBack.focus();
    }
    function openSchedulesModal(proposal = null) {
        closeAutomation();
        scheduleProposal = proposal;
        automationTitle('schedules', automationText.schedules);
        automationSend('get_schedules');
    }
    function showSchedules(message) {
        automationTitle('schedules', automationText.schedules);
        if (scheduleProposal) return editSchedule(message, {
            ...scheduleProposal, is_active: true, tools: scheduleProposal.contractor_resume ? [] : ['search_web'],
        });
        const tasks = message.tasks || [];
        automationAction(automationText.add_schedule, () => editSchedule(message));
        if (!tasks.length) automationNode('p', automationText.no_schedules);
        for (const task of tasks) {
            const row = automationNode('div', '');
            row.className = 'form-group';
            automationButton(task.agent_name + ' · ' + task.date_str + ' ' + task.time_str + ' · ' + automationText[task.repeat],
                () => editSchedule(message, task), row);
            automationNode('p', task.prompt, row).className = 'automation-caption';
            if (!task.is_active) automationNode('p', automationText.inactive, row).className = 'automation-caption';
        }
    }
    function editSchedule(message, task = {}) {
        automationTitle('schedule_edit', scheduleProposal ? automationText.review
            : task.id ? ${scriptText('mobile_automation_edit_schedule')} : automationText.add_schedule);
        const prompt = automationField(automationBody, ${scriptText('mobile_task_prompt')}, task.prompt, 'textarea');
        prompt.maxLength = 8192;
        prompt.rows = 5;
        const name = automationField(automationBody, ${scriptText('agent_046')}, task.agent_name || cachedAgents[0]?.name,
            'select', cachedAgents.map(agent => [agent.name, agent.name]));
        const timing = automationNode('div', '');
        timing.className = 'automation-field-grid';
        const date = automationField(timing, automationText.date, task.date_str || message.date, 'date');
        const time = automationField(timing, automationText.time, task.time_str || message.time, 'time');
        if (message.timezone) automationNode('small', message.timezone).className = 'automation-caption';
        const repeat = automationField(automationBody, automationText.repeat, task.repeat || 'once', 'select',
            scheduleRepeats.map(value => [value, automationText[value]]));
        const folder = automationField(automationBody, automationText.folder, task.workspace || message.workspace);
        const switches = automationNode('div', '');
        switches.className = 'automation-switches';
        const active = automationField(switches, automationText.enabled, task.is_active ?? true, 'checkbox');
        const automatic = automationField(switches, automationText.automatic, task.automatic, 'checkbox');
        const memory = automationField(switches, automationText.memory, task.state?.memory, 'checkbox');
        const affect = automationField(switches, automationText.affect, task.state?.affect, 'checkbox');
        const tools = automationNode('fieldset', '');
        automationNode('legend', automationText.tools, tools);
        const resume = task.contractor_resume;
        if (resume) {
            name.disabled = repeat.disabled = folder.readOnly = true;
            tools.hidden = true;
            automationNode('p', formatMobileText(automationText.resume_target, { tool: toolDisplayName(resume.tool), reference: resume.reference }));
        }
        const feedback = automationFeedback;
        const rows = new Map();
        const selected = new Set(task.tools ?? ['search_web']);
        const inputs = Object.fromEntries(Object.entries(task.external_tools || {}).map(([key, grant]) => [key, grant.arguments]));
        const save = automationAction(${scriptText('mobile_ide_save')}, () => {
            if (!prompt.value.trim()) {
                feedback.textContent = ${scriptText('mobile_automation_prompt_required')};
                prompt.focus();
                return;
            }
            feedback.textContent = '';
            const settings = { id: task.id || '', agent_name: name.value, date_str: date.value, time_str: time.value,
                repeat: repeat.value, workspace: folder.value.trim(), prompt: prompt.value.trim(), is_active: active.checked,
                automatic: automatic.checked, state: { memory: memory.checked, affect: affect.checked },
                tools: [], arguments: {} };
            if (resume) settings.contractor_resume = resume;
            for (const [id, row] of rows) {
                if (!row.selected.checked) continue;
                settings.tools.push(id);
                if (row.input) settings.arguments[id] = row.input.value.trim();
            }
            appWebView?.postMessage(JSON.stringify({ type: '_schedule_authorize', action: 'save_schedule',
                call_id: scheduleProposal?.call_id, path: message.team, settings }));
        });
        function loadTools() {
            save.disabled = true;
            rows.clear();
            tools.replaceChildren(automationNode('legend', automationText.tools, tools));
            automationDraft = {
                feedback, tools, save, name, rows, selected, inputs,
                toolRequest: automationSend('schedule_tools', { name: name.value }),
            };
        }
        if (!resume) {
            name.onchange = loadTools;
            loadTools();
        }
        if (task.id) automationAction(${scriptText('mobile_delete')}, () => appWebView?.postMessage(JSON.stringify({
            type: '_schedule_authorize', action: 'delete_schedule', path: message.team, name: task.id, summary: task.prompt,
        })), 'secondary');
        automationGoBack(() => openSchedulesModal());
    }
    function showScheduleTools(message) {
        const draft = automationDraft;
        if (!draft?.tools || message.value !== draft.toolRequest || message.agent !== draft.name.value) return;
        for (const tool of message.tools || []) {
            const label = (tool.Group ? tool.Group + ' · ' : '') + tool.Label;
            const selected = automationField(draft.tools, label, draft.selected.has(tool.ID), 'checkbox');
            let input;
            if (tool.FixedArguments || tool.OptionalArguments) {
                input = automationField(draft.tools, automationText.arguments + (tool.Inputs ? ' · ' + tool.Inputs : ''),
                    draft.inputs[tool.ID] ?? tool.Template, 'textarea');
                input.parentElement.hidden = !selected.checked;
                selected.onchange = () => { input.parentElement.hidden = !selected.checked; };
            }
            draft.rows.set(tool.ID, { selected, input });
        }
        draft.save.disabled = false;
    }
    function confirmAgentDeletion(name) {
        closeAutomation();
        automationTitle('delete_agent', ${scriptText('mobile_delete')});
        automationNode('p', ${scriptText('mobile_agent_delete_confirm')});
        automationNode('h3', name);
        automationAction(${scriptText('mobile_delete')}, () => {
            if (automationPanel !== 'delete_agent') return;
            sendToBridge({ action: 'delete_agent', name });
            closeModals();
        }, 'danger');
        automationGoBack(closeAutomation, ${scriptText('mobile_cancel')});
    }
    let teamPeerTarget = null;
    function renderTeamPeers(edit, active) {
        const list = document.getElementById('team-peer-list');
        list.replaceChildren();
        if (!edit.peers?.length) {
            list.textContent = ${scriptText('no_peer_teams_detected_on_this_channel')};
            return;
        }
        if (!active) automationNode('p', ${scriptText('mobile_peer_activate')}, list);
        for (const peer of edit.peers) {
            const row = automationNode('div', '', list);
            row.className = 'form-row';
            const label = automationNode('span', peer, row);
            label.style.flex = '1 1 120px';
            if (!active) continue;
            const button = automationButton(${scriptText('mobile_peer_permissions')}, () => {
                closeAutomation();
                teamPeerTarget = { path: edit.path, name: peer, button };
                document.getElementById('teams-modal').style.display = 'none';
                automationTitle('dispatch', automationText.dispatch);
                automationNode('h3', peer);
                automationSend('dispatch_policy_get', { path: edit.path, name: peer });
            }, row);
        }
    }
    function openDispatchPolicy() {
        closeAutomation();
        automationTitle('dispatch', automationText.dispatch);
        automationSend('dispatch_policy_peers');
    }
    function showDispatchPeers(message) {
        automationTitle('dispatch', automationText.dispatch);
        if (!message.peers?.length) automationNode('p', automationText.no_peers);
        for (const peer of message.peers || []) {
            automationButton(peer, () => automationSend('dispatch_policy_get', { name: peer, path: message.team }));
        }
    }
    function editDispatchPolicy(message) {
        automationTitle('dispatch_edit', automationText.dispatch);
        automationNode('h3', message.peer);
        const state = message.policy.state || {};
        const memory = automationField(automationBody, automationText.memory, state.memory, 'checkbox');
        const affect = automationField(automationBody, automationText.affect, state.affect, 'checkbox');
        const tools = automationNode('fieldset', '');
        automationNode('legend', automationText.tools, tools);
        const selected = new Map((message.tools || []).map(tool => [tool, automationField(tools, toolDisplayName(tool),
            message.policy.tools?.includes(tool), 'checkbox')]));
        automationAction(${scriptText('mobile_ide_save')}, () => appWebView?.postMessage(JSON.stringify({
            type: '_schedule_authorize', action: 'dispatch_policy_save', path: message.team,
            name: message.peer, revision: message.revision, value: String(automationRequest),
            settings: { tools: [...selected].filter(([, field]) => field.checked).map(([tool]) => tool),
                state: { memory: memory.checked, affect: affect.checked } },
        })));
        automationGoBack(teamPeerTarget ? closeAutomation : openDispatchPolicy);
    }
    function rememberBackgroundPosition() {
        if (!backgroundSelected || backgroundLoaded !== backgroundSelected) return;
        backgroundDrafts.set(backgroundSelected, backgroundInput.value);
        const remaining = backgroundTranscript.scrollHeight - backgroundTranscript.scrollTop - backgroundTranscript.clientHeight;
        backgroundScroll.set(backgroundSelected, remaining < 40 ? null : backgroundTranscript.scrollTop);
    }
    function closeBackgroundChat() {
        if (!backgroundOpen) return;
        rememberBackgroundPosition();
        backgroundOpen = false;
        backgroundInputVisible = false;
        backgroundInput.blur();
        backgroundChat.hidden = true;
        document.getElementById('app-main').classList.toggle('background-chat-open', false);
        chatContainer.scrollTop = foregroundScroll ?? chatContainer.scrollHeight;
        appWebView?.postMessage(JSON.stringify({ type: '_background_visibility', visible: false }));
        requestBackground();
    }
    function openBackgroundSessions(sessionID) {
        if (!backgroundOpen) {
            closeAutomation();
            foregroundScroll = isChatFollowing() ? null : chatContainer.scrollTop;
            chatInput.blur();
            backgroundChat.hidden = false;
            document.getElementById('app-main').classList.toggle('background-chat-open', true);
            backgroundOpen = true;
            appWebView?.postMessage(JSON.stringify({ type: '_background_visibility', visible: true }));
        }
        selectBackgroundChat(typeof sessionID === 'string' ? sessionID : backgroundSelected);
    }
    function selectBackgroundChat(id) {
        rememberBackgroundPosition();
        if (id !== backgroundSelected) {
            backgroundSelected = id;
            backgroundInputVisible = false;
            backgroundInput.blur();
        }
        backgroundInput.value = backgroundDrafts.get(id) || '';
        renderBackground();
        requestBackground();
    }
    function requestBackground() {
        backgroundDirty = true;
        if (backgroundTimer || backgroundRequest) return;
        backgroundTimer = setTimeout(() => {
            backgroundTimer = null;
            backgroundDirty = false;
            const selection = backgroundOpen ? backgroundSelected : '';
            const value = String(++backgroundSequence);
            const timeout = setTimeout(() => {
                clearBackgroundRequest();
                if (backgroundOpen || backgroundDirty) requestBackground();
            }, 5000);
            backgroundRequest = { value, selection, timeout };
            sendToBridge({ action: 'background_sessions', session_id: selection, value });
        }, 100);
    }
    function clearBackgroundRequest() {
        clearTimeout(backgroundRequest?.timeout);
        backgroundRequest = null;
    }
    function backgroundFollowing() {
        return backgroundTranscript.scrollHeight - backgroundTranscript.scrollTop - backgroundTranscript.clientHeight < 32;
    }
    function updateBackgroundControls() {
        const view = backgroundSnapshot.find(session => session.id === backgroundSelected);
        const canSend = view?.state === 'running' || view?.state === 'waiting';
        const composerVisible = canSend && backgroundInputVisible;
        backgroundLatest.hidden = !view?.items || backgroundFollowing();
        backgroundActions.hidden = !canSend && backgroundLatest.hidden;
        backgroundToggle.hidden = !canSend;
        const label = composerVisible ? ${scriptText('mobile_hide')} : ${scriptText('mobile_background_write_message')};
        if (backgroundToggle.textContent !== label) backgroundToggle.textContent = label;
        backgroundToggle.setAttribute('aria-expanded', String(!!composerVisible));
        backgroundComposer.hidden = !composerVisible;
        backgroundSend.disabled = !backgroundInput.value.trim() || backgroundSends.has(backgroundSelected);
    }
    function sendBackgroundMessage() {
        const id = backgroundSelected, draft = backgroundInput.value;
        if (!backgroundOpen || backgroundComposer.hidden || !draft.trim() || backgroundSends.has(id)) return;
        backgroundSends.set(id, draft);
        backgroundSend.disabled = true;
        sendToBridge({ action: 'background_send', session_id: id, value: id, text: draft.trim() });
    }
    function renderBackgroundMessages(view) {
        const previous = backgroundLoaded === view.id;
        if (!previous) {
            backgroundRows.clear();
            backgroundTranscript.replaceChildren();
            backgroundLoaded = view.id;
        }
        backgroundTranscript.dataset.alignment = chatContainer.dataset.alignment || '';
        backgroundTranscript.style.setProperty('--message-width', chatContainer.style.getPropertyValue('--message-width'));
        backgroundTranscript.style.setProperty('--user-accent', chatContainer.style.getPropertyValue('--user-accent'));
        const rows = view.prompt ? [{ type: 'user', content: view.prompt, seq: 'prompt' }] : [];
        const tools = new Map();
        for (const item of view.items || []) {
            const key = JSON.stringify([item.agent, item.tool_name]);
            if (item.type === 'tool_call') {
                const row = { ...item };
                const queue = tools.get(key) || [];
                queue.push(row);
                tools.set(key, queue);
                rows.push(row);
            } else if (['tool_preview', 'tool_result', 'tool_error'].includes(item.type)) {
                const queue = tools.get(key);
                const row = queue?.[0];
                if (row) {
                    if (item.type === 'tool_preview') row.text = item.text;
                    else {
                        row.result = item;
                        queue.shift();
                        if (!queue.length) tools.delete(key);
                    }
                } else if (item.type !== 'tool_preview' || item.tool_name !== 'search_web') {
                    const row = { ...item, result: item.type !== 'tool_preview' ? item : null };
                    rows.push(row);
                    if (item.type === 'tool_preview') tools.set(key, [row]);
                }
            } else if (['ai_delta', 'user', 'log', 'notice'].includes(item.type)) {
                rows.push(item);
            }
        }
        const seen = new Set();
        for (const [index, item] of rows.entries()) {
            const key = item.seq ?? index;
            seen.add(key);
            let row = backgroundRows.get(key);
            if (!row) {
                if (item.tool_name) {
                    const entry = makeToolRow({ ...item, silent: true }, backgroundTranscript);
                    row = { entry, node: entry.row };
                } else if (item.type === 'ai_delta' || item.type === 'user') {
                    const body = createChatBubble(item.type === 'user' ? 'user' : 'agent', item.agent || view.agent, item.color, backgroundTranscript);
                    row = { body, node: body.parentElement.parentElement };
                } else {
                    const node = automationNode('p', item.content, backgroundTranscript);
                    node.className = 'background-line';
                    row = { node };
                }
                backgroundRows.set(key, row);
            }
            const atIndex = backgroundTranscript.children[index];
            if (atIndex && atIndex !== row.node) backgroundTranscript.insertBefore(row.node, atIndex);
            if (row.body && row.content !== item.content) {
                renderBubbleContent(row.body, item.content || '', true);
                row.content = item.content;
            } else if (row.entry) {
                const result = item.result;
                const output = item.tool_name === 'search_web' ? '' : result?.summary || item.text || '';
                const failed = result?.type === 'tool_error' || result?.search_failed;
                const state = result ? failed ? 'error' : 'success' : view.state === 'complete' ? 'paused' : 'running';
                if (item.tool_name === 'perform_research' && state === 'running') {
                    researchPanel(row.entry);
                    for (const progress of item.research || []) renderResearchProgress(row.entry, progress);
                }
                const signature = JSON.stringify([state, output]);
                if (row.signature !== signature) {
                    row.signature = signature;
                    const entry = row.entry;
                    if (result && item.tool_name === 'search_web') finishSearchRow(entry, failed);
                    else {
                        setToolStatus(entry, state, state === 'running' ? ${scriptText('mobile_lite_tool_running')} : '');
                        entry.result = { name: item.tool_name, silent: true, failed };
                        renderToolResult(entry, output);
                    }
                }
            }
        }
        for (const [key, row] of backgroundRows) {
            if (!seen.has(key)) {
                row.node.remove();
                backgroundRows.delete(key);
            }
        }
    }
    function renderBackground() {
        if (!backgroundOpen) return;
        const view = backgroundSnapshot.find(s => s.id === backgroundSelected);
        const previous = backgroundLoaded === view?.id;
        const follow = previous && backgroundFollowing();
        const state = document.getElementById('background-chat-state');
        const optionsKey = JSON.stringify(backgroundSnapshot.map(s => [s.id, s.title, s.state]));
        if (backgroundSelection.dataset.key !== optionsKey) {
            backgroundSelection.dataset.key = optionsKey;
            backgroundSelection.replaceChildren();
            for (const session of backgroundSnapshot) {
                automationNode('option', session.title + ' · ' + automationText[session.state], backgroundSelection).value = session.id;
            }
        }
        backgroundSelection.value = view?.id || '';
        state.textContent = view ? (view.items ? [view.agent, automationText[view.state]].filter(Boolean).join(' · ') : ${scriptText('mobile_background_loading')})
            : pendingBackgroundOpen || backgroundRequest ? ${scriptText('mobile_background_loading')} : automationText.no_background;
        const pending = document.getElementById('background-pending');
        if (!view?.items && backgroundLoaded !== backgroundSelected) {
            backgroundTranscript.replaceChildren();
            backgroundRows.clear();
            backgroundLoaded = '';
        }
        if (!view?.items) {
            pending.replaceChildren();
            pending.dataset.key = '';
            updateBackgroundControls();
            return;
        }
        const interactions = view.pending || [];
        const pendingKey = view.id + ':' + interactions.map(item => item.call_id).sort().join(',');
        if (pending.dataset.key !== pendingKey) {
            pending.dataset.key = pendingKey;
            pending.replaceChildren();
            for (const item of interactions) {
                if (item.type === 'terminal_input') {
                    const panel = automationNode('form', '', pending);
                    panel.className = 'background-prompt';
                    automationNode('strong', item.command || view.agent, panel);
                    if (item.prompt) automationNode('p', item.prompt, panel);
                    const input = automationField(panel, automationText.message, '', item.secret ? 'password' : 'text');
                    input.autocomplete = 'off';
                    input.autocapitalize = 'off';
                    input.spellcheck = false;
                    const buttons = automationNode('div', '', panel);
                    buttons.className = 'background-controls';
                    const answer = operation => {
                        sendToBridge({ action: 'tool_response', call_id: item.call_id, approved: operation !== 'abort',
                            operation, response: operation === 'input' ? input.value : '' });
                        panel.remove();
                        requestBackground();
                    };
                    panel.onsubmit = event => { event.preventDefault(); answer('input'); };
                    const send = automationButton(automationText.send, null, buttons);
                    send.type = 'submit';
                    send.className = 'modal-btn btn-primary';
                    automationButton(${scriptText('mobile_lite_terminal_delegate')}, () => answer('delegate'), buttons);
                    automationButton(${scriptText('mobile_cancel')}, () => answer('abort'), buttons);
                    continue;
                }
                const buttons = automationNode('div', '', pending);
                buttons.className = 'background-controls';
                automationButton(item.tool_name ? toolDisplayName(item.tool_name) : automationText.review, () => {
                    if (item.type === 'clarification') showToolModal({
                        ...item, background: true, agent_name: item.agent, tool_name: 'get_user_clarification',
                        arguments: { question: item.question, options: item.options },
                    });
                    else if (item.type === 'confirm_team_dispatch') showToolModal({
                        ...item, background: true, agent_name: item.sender, tool_name: 'team_dispatch',
                        arguments: { instruction: item.instruction, attachments: item.attachments },
                    });
                    else showToolModal({ ...item, background: true, agent_name: item.agent });
                }, buttons);
                if (item.tool_name === 'scheduled_run') automationButton(automationText.snooze, () => {
                    sendToBridge({ action: 'tool_response', call_id: item.call_id, approved: false, response: 'snooze' });
                    requestBackground();
                }, buttons);
            }
        }
        renderBackgroundMessages(view);
        updateBackgroundControls();
        if (!previous || follow) {
            backgroundTranscript.scrollTop = (previous ? null : backgroundScroll.get(view.id)) ?? backgroundTranscript.scrollHeight;
            updateBackgroundControls();
        }
    }
    function receiveAutomation(msg) {
        if (msg.type === 'background_changed') { if (msg.team === automationTeam) requestBackground(); return; }
        if (msg.type === 'background_notice' || msg.type === 'background_open') {
            if (msg.team !== automationTeam) return;
            if (msg.type === 'background_open') {
                pendingBackgroundOpen = msg.session_id;
                openBackgroundSessions(msg.session_id);
            } else {
                const status = msg.state === 'waiting' ? ${scriptText('mobile_background_needs_attention')} : ${scriptText('mobile_background_finished')};
                showNotice([msg.agent, status].filter(Boolean).join(' · '));
                requestBackground();
            }
            return;
        }
        if (msg.type === 'schedule_proposal') {
            if (scheduleProposal) {
                sendToBridge({ action: 'decline_schedule', call_id: msg.call_id });
                return;
            }
            openSchedulesModal(msg);
            return;
        }
        if (msg.type === 'schedule_proposal_cancelled') {
            if (scheduleProposal?.call_id === msg.call_id) closeAutomation();
            return;
        }
        if (msg.action === 'background_sessions') {
            if (msg.team !== automationTeam || msg.value !== backgroundRequest?.value) return;
            const requestedSelection = backgroundRequest.selection;
            clearBackgroundRequest();
            const incoming = msg.sessions || [];
            const wanted = incoming.find(session => session.id === backgroundSelected);
            if (wanted && !wanted.items) {
                const previous = backgroundSnapshot.find(session => session.id === wanted.id);
                if (previous?.items) Object.assign(wanted, { items: previous.items, pending: previous.pending });
            }
            backgroundSnapshot = incoming;
            const count = incoming.filter(session => session.state !== 'complete').length;
            const waiting = incoming.filter(session => session.state === 'waiting').length;
            backgroundBadge.hidden = !count;
            backgroundBadge.textContent = count || '';
            backgroundBadge.style.display = count ? '' : 'none';
            backgroundBadge.dataset.waiting = String(waiting > 0);
            backgroundBadge.setAttribute('aria-label', [automationText.background, count, waiting ? automationText.waiting + ' ' + waiting : ''].filter(Boolean).join(' · '));
            if (pendingBackgroundOpen) pendingBackgroundOpen = '';
            if (backgroundOpen && !wanted) {
                const next = incoming.find(session => session.state === 'waiting') ||
                    incoming.find(session => session.state !== 'complete') || incoming[0];
                if (next) { selectBackgroundChat(next.id); return; }
            }
            if (backgroundDirty || (backgroundOpen && wanted && requestedSelection !== wanted.id)) requestBackground();
            renderBackground();
            return;
        }
        if (msg.action === 'background_send') {
            const id = msg.value;
            const draft = backgroundSends.get(id);
            backgroundSends.delete(id);
            if (msg.ok && draft !== undefined) {
                if (backgroundDrafts.get(id) === draft) backgroundDrafts.delete(id);
                if (backgroundSelected === id && backgroundInput.value === draft) backgroundInput.value = '';
            }
            if (!msg.ok) showNotice(msg.error);
            renderBackground();
            requestBackground();
            return;
        }
        if (msg.value && msg.value !== String(automationRequest)) return;
        if (!msg.ok) {
            const detail = [msg.error, msg.detail].filter(Boolean).join(' · ');
            if (automationDraft?.feedback) automationDraft.feedback.textContent = detail;
            else showNotice(detail, false);
            if (automationDraft?.test) automationDraft.test.disabled = false;
            if (automationDraft?.remove) automationDraft.remove.disabled = false;
            return;
        }
        if (msg.pending) return;
        switch (msg.action) {
            case 'contractors_list':
                if (automationPanel === 'contractors') showContractors(msg, automationDraft?.contractorCommand);
                break;
            case 'contractor_test':
                if (automationPanel === 'contractor_edit' && automationDraft?.settings) {
                    const { settings, revision } = automationDraft;
                    automationSend('contractor_save', { settings, revision, call_id: msg.proof });
                }
                break;
            case 'contractor_save':
            case 'contractor_remove':
                if (automationPanel.startsWith('contractor')) openContractors();
                showNotice(msg.action === 'contractor_remove' ? automationText.contractor_deleted : automationText.saved, true);
                break;
            case 'get_schedules':
                if (automationPanel === 'schedules') showSchedules(msg);
                break;
            case 'schedule_tools': showScheduleTools(msg); break;
            case 'dispatch_policy_peers':
                if (automationPanel === 'dispatch') showDispatchPeers(msg);
                break;
            case 'dispatch_policy_get':
                if (automationPanel === 'dispatch' && (!teamPeerTarget ||
                    (msg.team === teamPeerTarget.path && msg.peer === teamPeerTarget.name))) editDispatchPolicy(msg);
                break;
            case 'dispatch_policy_save':
                if (automationPanel === 'dispatch_edit') {
                    if (teamPeerTarget) closeAutomation();
                    else openDispatchPolicy();
                }
                showNotice(automationText.saved, true);
                break;
            case 'save_schedule':
            case 'delete_schedule':
                scheduleProposal = null;
                if (automationPanel.startsWith('schedule')) openSchedulesModal();
                showNotice(automationText.saved, true);
                break;
        }
    }
`;
