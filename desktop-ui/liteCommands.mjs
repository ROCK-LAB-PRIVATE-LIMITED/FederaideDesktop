import { scriptText } from './uiText.mjs';

export const liteCommands = () => `
        const slashCommands = [
            [['/help'], ${scriptText('mobile_lite_commands')}, showCommandHelp],
            [['/terminal'], ${scriptText('mobile_lite_terminal')}, arg => {
                if (arg && arg !== 'full' && arg !== 'inline') return false;
                showTerminal(arg === 'full');
            }],
            [['/new'], ${scriptText('mobile_new_conversation')}, () => sendToBridge({ action: 'clear_all' })],
            [['/new_nomem'], ${scriptText('mobile_lite_new_no_memory')}, () => sendToBridge({ action: 'clear_all', no_memory: true })],
            [['/load'], ${scriptText('mobile_lite_sessions')}, arg => {
                if (!arg) toggleDrawer(true);
                else {
                    const session = cachedSessions.find(item => item.name?.toLowerCase() === arg.toLowerCase());
                    sendToBridge({ action: 'load_session', path: session?.path || arg });
                }
            }],
            [['/agents'], ${scriptText('mobile_lite_agents')}, () => {
                renderHeaderAgentDropdown('');
                headerAgentDropdown.classList.add('open');
                (dropdownAgentsList.querySelector('.dropdown-agent-item.active') ||
                    dropdownAgentsList.querySelector('.dropdown-agent-item'))?.focus();
            }],
            [['/select'], ${scriptText('mobile_lite_select_agent')}, arg => {
                if (!arg) return false;
                sendToBridge({ action: 'select_agent', name: arg });
            }],
            [['/edit'], ${scriptText('mobile_lite_agent_settings')}, editAgentFromCommand],
            [['/tools'], ${scriptText('mobile_agent_tool_permissions')}, arg => {
                const agent = arg && cachedAgents.find(item => item.name.toLowerCase() === arg.toLowerCase());
                if (arg && !agent) return false;
                openAgentConfig(agent?.name, 'manage', true);
            }],
            [['/mood'], ${scriptText('mobile_lite_inner_life')}, arg => {
                const agent = arg ? cachedAgents.find(item => item.name.toLowerCase() === arg.toLowerCase()) : null;
                if (arg && !agent) return false;
                openInnerLife(agent?.name);
            }],
            [['/video'], ${scriptText('mobile_video_description')}, arg => sendToBridge({ action: 'video_settings', text: arg })],
            [['/settings'], ${scriptText('mobile_global_settings')}, applySlashSetting],
            [['/align'], ${scriptText('mobile_lite_chat_alignment')}, arg => applySlashSetting(arg ? 'chat_alignment ' + arg : '', true)],
            [['/width'], ${scriptText('mobile_lite_chat_width')}, arg => applySlashSetting(arg ? 'chat_width_percent ' + arg.replace(/%$/, '') : '', true)],
            [['/team'], ${scriptText('mobile_manage_teams')}, arg => {
                if (!arg) {
                    openTeamsModal();
                    return;
                }
                if (/^workspace\\s+whitelist(?:\\s|$)/i.test(arg)) {
                    sendToBridge({ action: 'workspace_allowlist', text: arg.split(/\\s+/).slice(2).join(' ') });
                    return;
                }
                const name = arg.match(/^switch\\s+(.+)$/i)?.[1];
                const team = name && cachedTeams.find(item => item.name.toLowerCase() === name.toLowerCase() || item.path === name);
                if (!team) return false;
                sendToBridge({ action: 'switch_team', path: team.path });
            }],
            [['/contractors'], ${scriptText('mobile_automation_contractors')}, arg => openContractors(arg)],
            [['/schedule'], ${scriptText('mobile_automation_schedules')}, arg => {
                if (arg) return false;
                openSchedulesModal();
            }],
            [['/background'], ${scriptText('mobile_automation_background')}, arg => {
                if (arg) return false;
                openBackgroundSessions();
            }],
            [['/dispatch_permissions'], ${scriptText('mobile_automation_dispatch')}, arg => {
                if (arg) return false;
                openDispatchPolicy();
            }],
            [['/mcp'], ${scriptText('mobile_lite_mcp')}, runMcpCommand],
            [['/mode'], ${scriptText('show_permission_mode')}, arg => {
                if (arg) return false;
                showNotice(statusMode.textContent, false);
            }],
            [['/semi'], ${scriptText('mobile_lite_mode_semi_auto')}, arg => {
                if (arg) return false;
                sendToBridge({ action: 'set_mode', mode: 'INTERMEDIATE' });
            }],
            [['/yolo'], ${scriptText('mobile_lite_mode_full_auto')}, arg => {
                if (arg) return false;
                appWebView?.postMessage(JSON.stringify({ type: '_request_full_auto_auth' }));
            }],
            [['/safe'], ${scriptText('mobile_lite_mode_safe')}, () => sendToBridge({ action: 'set_mode', mode: 'PLAN' })],
            [['/arm'], ${scriptText('mobile_lite_set_mode')}, () => statusMode.click()],
            [['/theme'], ${scriptText('mobile_appearance_themes')}, setAppearanceTheme],
            [['/onboarding'], ${scriptText('mobile_lite_agent_setup')}, () => showOnboardingModal()],
            [['/limits'], ${scriptText('mobile_ide_limits')}, arg => showIDELimits(arg || '')],
            [['/ide'], ${scriptText('mobile_ide_title')}, arg => openMobileIDE(arg)],
            [['/runsettings'], ${scriptText('mobile_ide_settings')}, arg => openIDERunSettings(arg)],
            [['/delete_agent'], ${scriptText('mobile_lite_delete_agent_command')}, arg => {
                const agent = cachedAgents.find(item => item.name.toLowerCase() === arg.toLowerCase());
                if (!agent) return false;
                confirmAgentDeletion(agent.name);
            }],
            [['/memory'], ${scriptText('mobile_lite_memory')}, () => sendToBridge({ action: 'get_memory' })],
            [['/skills'], ${scriptText('mobile_lite_skills')}, () => sendToBridge({ action: 'get_skills' })],
            [['/secrets'], ${scriptText('mobile_secrets_title')}, arg => {
                if (arg) return false;
                appWebView?.postMessage(JSON.stringify({ type: '_managed_secrets_open' }));
            }],
            [['/consolidate'], ${scriptText('mobile_lite_consolidate')}, () => sendToBridge({ action: 'consolidate' })],
            [['/compress'], ${scriptText('mobile_lite_compress')}, arg => {
                if (arg) return false;
                sendToBridge({ action: 'compress' });
            }],
            [['/download_embedding'], ${scriptText('mobile_embedding_download_command')}, arg => {
                if (arg && arg !== 'stop') return false;
                sendToBridge({ action: 'download_embedding', operation: arg });
            }],
            [['/reindex_memory'], ${scriptText('mobile_timer_reindex')}, arg => {
                if (arg && arg !== 'fresh' && arg !== 'stop') return false;
                sendToBridge({ action: 'reindex_memory', operation: arg });
            }],
            [['/oauth'], ${scriptText('mobile_authenticate_with_chatgpt_oauth')}, arg => {
                if (arg && !['local', 'device'].includes(arg)) return false;
                sendToBridge({ action: 'start_chatgpt_oauth', operation: 'chat', oauth_mode: arg });
            }],
        ];

        const commandFilter = document.getElementById('command-filter');
        commandFilter.oninput = renderCommandList;

        function showCommandHelp() {
            commandFilter.value = '';
            renderCommandList();
            document.getElementById('commands-modal').style.display = 'flex';
        }

        function renderCommandList() {
            const list = document.getElementById('command-list');
            const query = commandFilter.value.trim().toLowerCase();
            list.replaceChildren();
            for (const [names, description] of slashCommands) {
                const match = names.find(name => name.includes(query));
                if (!match && !description.toLowerCase().includes(query)) continue;
                const button = document.createElement('button');
                button.className = 'modal-btn btn-secondary command-row';
                activityText(button, match || names[0], 'code');
                activityText(button, description, 'span');
                list.appendChild(button);
                button.onclick = () => {
                    closeModals();
                    setPromptText((match || names[0]) + ' ');
                };
            }
            if (!list.childElementCount) activityText(list, ${scriptText('mobile_lite_command_no_match')}, 'p');
        }

        const languageOptions = [
            ['en', ${scriptText('mobile_lite_language_en')}],
            ['bn', ${scriptText('mobile_lite_language_bn')}],
            ['hi', ${scriptText('mobile_lite_language_hi')}],
            ['system', ${scriptText('mobile_lite_language_system')}],
        ];

        function setLanguage(value) {
            const option = languageOptions.find(([code]) => code === value.toLowerCase());
            if (!option) return false;
            closeModals();
            sendToBridge({ action: 'set_ui_language', value: option[0] });
            return true;
        }

        function openLanguagePicker() {
            chatInput.blur();
            const list = document.getElementById('command-language-options');
            list.replaceChildren();
            for (const [code, label] of languageOptions) {
                const button = activityText(list, label, 'button');
                button.className = 'modal-btn btn-secondary';
                button.onclick = () => setLanguage(code);
            }
            document.getElementById('command-language-modal').style.display = 'flex';
        }

        const mcpOperations = [
            ['list', ${scriptText('mobile_lite_mcp_list')}],
            ['reload', ${scriptText('mobile_lite_mcp_reload')}],
            ['add', ${scriptText('mobile_lite_mcp_add')}],
            ['del', ${scriptText('mobile_lite_mcp_remove')}],
            ['enable', ${scriptText('mobile_lite_mcp_enable')}],
            ['disable', ${scriptText('mobile_lite_mcp_disable')}],
            ['safe_allow', ${scriptText('mobile_lite_tool_safe')}],
            ['safe_remove', ${scriptText('mobile_lite_mcp_remove_safe')}],
        ];
        let mcpOptions;
        let requestedMcpOptions = false;
        let lastMcpTeam = '';

        function invalidateMcpOptions(team = lastMcpTeam) {
            lastMcpTeam = team;
            mcpOptions = undefined;
            requestedMcpOptions = false;
        }

        function receiveMcpOptions(msg) {
            mcpOptions = { tools: msg.tools || [], servers: msg.servers || [] };
            const value = chatInput.value;
            if (value.trimStart().toLowerCase().startsWith('/mcp ')) renderSuggestions(slashSuggestions(value));
        }

        function mcpWords(text) {
            return Array.from(text.matchAll(/"([^"]*)"|'([^']*)'|([^\\s]+)/g),
                match => match[1] ?? match[2] ?? match[3]);
        }

        function runMcpCommand(arg) {
            if (!arg) {
                openMcpModal();
                return;
            }
            const [rawOperation, name, target, ...args] = mcpWords(arg);
            const operation = rawOperation.toLowerCase();
            if (operation === 'list' || operation === 'reload') {
                if (name) return false;
                if (operation === 'reload') invalidateMcpOptions();
                sendToBridge({ action: operation === 'list' ? 'list_mcp_tools' : 'reload_mcp' });
                return;
            }
            if (!name || !mcpOperations.some(([candidate]) => candidate === operation) ||
                (operation === 'add' ? !target : Boolean(target))) return false;
            invalidateMcpOptions();
            sendToBridge({ action: 'mcp_command', operation, name, text: target, args });
        }

        function mcpSuggestions(prefix, text) {
            const parsed = splitArgument(text);
            if (!parsed) return choices(prefix, text, mcpOperations);
            const [rawOperation, partial] = parsed;
            const operation = rawOperation.toLowerCase();
            if (operation === 'add') {
                const words = mcpWords(partial);
                const count = words.length + (partial.endsWith(' ') ? 1 : 0);
                const hint = count <= 1 ? ${scriptText('mobile_lite_mcp_server_hint')} :
                    count === 2 ? ${scriptText('mobile_lite_mcp_target_hint')} : ${scriptText('mobile_lite_mcp_args_hint')};
                return { prefix, matches: [{ match: hint, hint: true }] };
            }
            if (!['del', 'enable', 'disable', 'safe_allow', 'safe_remove'].includes(operation)) {
                return choices(prefix, text, []);
            }
            if (!requestedMcpOptions && !mcpOptions) {
                requestedMcpOptions = true;
                sendToBridge({ action: 'get_mcp_commands' });
            }
            const options = operation === 'del' ? mcpOptions?.servers : mcpOptions?.tools;
            return choices(prefix + rawOperation + ' ', partial, (options || []).map(name => [name, '']));
        }

        // Suggestions use acknowledged values, never draft values from a settings form.
        const attachmentLabels = {
            attachment_max_lines: ${scriptText('attachment_max_lines')},
            attachment_max_kb: ${scriptText('attachment_max_kb')},
            attachment_folder_max_kb: ${scriptText('attachment_folder_max_kb')},
        };
        let slashGlobals = {};
        function rememberSlashSettings(data) {
            const saved = { language: data.ui_language || 'system', video_frames: data.video_frames };
            for (const key of Object.keys(globalSettingFields)) {
                let value = data[key];
                if (key.endsWith('_url') && value) {
                    try {
                        const url = new URL(value);
                        value = ['https:', 'http:'].includes(url.protocol) ? url.origin : undefined;
                    } catch (_) { value = undefined; }
                }
                saved[key] = value;
            }
            for (const key of Object.keys(attachmentLabels)) {
                if (Number.isInteger(data[key])) saved[key] = data[key];
            }
            slashGlobals = saved;
        }

        function currentDescription(description, value) {
            if (value == null || value === '') return description;
            const hint = ${scriptText('current_s')}.replace('%s', () => String(value));
            return description ? hint + ' · ' + description : hint;
        }

        function agentSlashSettings(agent) {
            if (!agent) return {};
            const values = { ...agent.slash, model: agent.model };
            if (agent.slash && values.enable_streaming == null) values.enable_streaming = 'default';
            return values;
        }

        function choices(prefix, filter, options, current) {
            return { prefix, matches: options.filter(([value]) =>
                value.toLowerCase().startsWith(filter.toLowerCase()))
                .map(([value, desc]) => ({ match: value + ' ', desc: desc || '', current: value === current })) };
        }

        function namesOf(items, description = () => '') {
            return items.map(item => [item.name, description(item)]);
        }

        const durationRange = '0.01–100×';
        function fieldLabel(id) {
            if (Object.hasOwn(attachmentLabels, id)) return attachmentLabels[id];
            if (id === 'duration') return durationRange;
            const input = document.getElementById(id);
            const label = input?.labels?.[0] || input?.closest('.form-group, .checkbox-group')?.querySelector('label');
            return label?.textContent.trim() || '';
        }

        const booleanSettingChoices = {
            'cfg-agent-emotions': [
                ['yes', ${scriptText('command_emotions_yes')}],
                ['no', ${scriptText('command_emotions_no')}],
            ],
            'cfg-agent-streaming': [
                ['default', ${scriptText('mobile_lite_streaming_default')}],
                ['yes', ${scriptText('command_streaming_yes')}],
                ['no', ${scriptText('command_streaming_no')}],
            ],
            'cfg-agent-use-backup': [
                ['yes', ${scriptText('command_backup_yes')}],
                ['no', ${scriptText('command_backup_no')}],
            ],
            'cfg-agent-disable-all': [
                ['yes', ${scriptText('command_disable_tools_yes')}],
                ['no', ${scriptText('command_disable_tools_no')}],
            ],
            'cfg-agent-vision': [
                ['yes', ${scriptText('command_vision_yes')}],
                ['no', ${scriptText('command_vision_no')}],
            ],
        };

        function fieldChoices(id, current) {
            if (Object.hasOwn(attachmentLabels, id)) return [[current, fieldLabel(id)]];
            if (id === 'duration') return current ? [[current, durationRange]] : [];
            const field = document.getElementById(id);
            if (!field) return [];
            if (Object.hasOwn(booleanSettingChoices, id)) return booleanSettingChoices[id];
            if (field.list) return Array.from(field.list.options, option => [option.value, option.text]);
            if (field.tagName === 'SELECT') {
                return Array.from(field.options).map(option => [option.value || 'default', option.text]);
            }
            if (id === 'cfg-chat-width') return ['60', '70', '80', '90', '100'].map(value => [value, value + '%']);
            if (!current || id.endsWith('-url') || id === 'cfg-agent-backstory') return [];
            return [[current, fieldLabel(id)]];
        }

        function splitArgument(text) {
            const match = text.match(/^(\\S+)(\\s+)([\\s\\S]*)$/);
            return match ? [match[1], match[3]] : null;
        }

        function findNamedAgent(text) {
            const lower = text.toLowerCase();
            return cachedAgents.filter(agent => lower.startsWith(agent.name.toLowerCase() + ' '))
                .sort((a, b) => b.name.length - a.name.length)[0];
        }

        const embeddingModels = [
            'sentence-transformers/all-MiniLM-L6-v2', 'sentence-transformers/all-MiniLM-L12-v2',
            'setu4993/LaBSE', 'setu4993/LEALLA-small', 'setu4993/LEALLA-base', 'setu4993/LEALLA-large',
            'gemini-embedding-2', 'gemini-embedding-2-preview', 'gemini-embedding-001',
            'text-embedding-3-small', 'text-embedding-3-large',
        ];
        const embeddingURLs = [
            'https://generativelanguage.googleapis.com/v1beta', 'https://api.openai.com/v1',
            'https://openrouter.ai/api/v1', 'http://localhost:11434/v1',
        ];

        function openEmbeddingKey() {
            appWebView?.postMessage(JSON.stringify({ type: '_embedding_key_form' }));
        }

        let embeddingPreparing = false;
        let embeddingDownloadError = '';
        function receiveEmbeddingProgress(msg) {
            const card = document.getElementById('embedding-progress');
            const label = card.firstElementChild;
            const bar = card.lastElementChild;
            const preparing = msg.type === 'embedding_prepare';
            if (preparing) {
                embeddingPreparing = msg.active;
                if (msg.active) embeddingDownloadError = '';
            } else if (msg.done) {
                embeddingDownloadError = msg.error;
            }
            if ((preparing && !msg.active) || (!preparing && msg.done && !embeddingPreparing)) {
                card.hidden = true;
                const error = msg.code === 'embedding_prepare_failed' && embeddingDownloadError || msg.error;
                if (error || preparing) showNotice(error || formatMobileText(
                    ${scriptText('mobile_embedding_ready')}, { model: msg.model }));
                return;
            }
            card.hidden = false;
            const determinate = !preparing && !msg.done && msg.total > 0;
            label.textContent = formatMobileText(preparing || msg.done
                ? ${scriptText('mobile_embedding_preparing')}
                : determinate ? ${scriptText('mobile_embedding_progress_percent')} : ${scriptText('mobile_embedding_progress')},
                { model: msg.model, file: msg.file, index: msg.index, files: msg.files,
                    percent: determinate ? Math.floor(100 * msg.bytes / msg.total) : 0 });
            bar.setAttribute('aria-label', label.textContent);
            if (determinate) {
                bar.max = msg.total;
                bar.value = msg.bytes;
            } else bar.removeAttribute('value');
        }

        function settingsSuggestions(prefix, text, fields, values, extra = []) {
            const current = key => {
                if (!Object.hasOwn(values, key)) return undefined;
                const value = values[key];
                return typeof value === 'boolean' ? (value ? 'yes' : 'no') : value == null ? undefined : String(value);
            };
            const parsed = splitArgument(text);
            if (parsed) {
                const [key, value] = parsed;
                const normalized = key.toLowerCase();
                if (!Object.hasOwn(fields, normalized) && normalized !== 'language') return choices(prefix, text, []);
                const saved = current(normalized);
                const presets = fields[normalized] === 'cfg-embedding-model' ? embeddingModels
                    : fields[normalized] === 'cfg-embedding-url' ? embeddingURLs : null;
                const options = normalized === 'language' ? languageOptions
                    : presets ? [...new Set([...presets, 'default', ...fieldChoices(fields[normalized], saved).map(([key]) => key)])]
                        .map(key => [key, key === 'default' ? ${scriptText('mobile_default')} : ''])
                    : fieldChoices(fields[normalized], saved);
                return choices(prefix + key + ' ', value, options, saved);
            }
            return choices(prefix, text, [
                ...extra,
                ['list', ${scriptText('mobile_lite_list_settings')}],
                ...Object.entries(fields).map(([key, id]) => {
                    const value = current(key);
                    return [key, currentDescription(fieldLabel(id), id === 'duration' && value ? value + '×' : value)];
                }),
            ]);
        }

        function maskedCredentialCommand(value) {
            const prefix = value.match(/^\\s*\\/(?:edit\\s+(?:backup_)?api_key|edit\\s+\\S+\\s+(?:backup_)?api_key|settings\\s+(?:embedding_api_key|mesh_relay_url)|team\\s+(?:git|relay)|voice\\s+key)\\s+/i);
            if (!prefix || prefix[0].length === value.length) return '';
            return prefix[0] + value.slice(prefix[0].length).replace(/[^\\r\\n]/gu, '•');
        }

        function slashSuggestions(value) {
            const text = value.trimStart();
            if (!text.startsWith('/')) return null;
            const parsed = splitArgument(text);
            if (!parsed) {
                const mode = { PLAN: '/safe', INTERMEDIATE: '/semi', EXECUTE: '/yolo' }[currentAgentMode];
                const values = {
                    '/mode': mode, '/arm': mode, '/width': slashGlobals.chat_width_percent,
                    '/align': slashGlobals.chat_alignment, '/theme': savedAppearanceTheme(appearanceTone),
                    '/team': cachedTeams.find(team => team.is_active)?.name,
                    '/video': slashGlobals.video_frames || ${scriptText('mobile_default')},
                };
                for (const key of ['/agents', '/edit', '/select', '/tools', '/mood']) values[key] = activeAgentName;
                return choices('', text, slashCommands.flatMap(([names, desc]) =>
                    names.map(name => [name, currentDescription(desc, values[name])])), mode);
            }
            const [typed, arg] = parsed;
            const prefix = typed + ' ';
            switch (typed.toLowerCase()) {
                case '/settings': {
                    const { chat_alignment, chat_width_percent, ...fields } = globalSettingFields;
                    for (const key of Object.keys(attachmentLabels)) {
                        if (Object.hasOwn(slashGlobals, key)) fields[key] = key;
                    }
                    return settingsSuggestions(prefix, arg, fields, slashGlobals, [
                        ['appearance', ${scriptText('mobile_appearance_title')}],
                        ['ui', ${scriptText('mobile_appearance_ui')}],
                        ['embedding_api_key', ${scriptText('embedding_api_key_online_models')}],
                        ['language', currentDescription(${scriptText('mobile_lite_language')}, slashGlobals.language)],
                    ]);
                }
                case '/edit': {
                    const named = findNamedAgent(arg);
                    if (named) {
                        return settingsSuggestions(prefix + named.name + ' ', arg.slice(named.name.length).trimStart(), agentSettingFields, agentSlashSettings(named));
                    }
                    return settingsSuggestions(prefix, arg, agentSettingFields, agentSlashSettings(cachedAgents.find(agent => agent.name === activeAgentName)), namesOf(cachedAgents, agent => agent.active_model || agent.model));
                }
                case '/tools':
                case '/select':
                case '/delete_agent':
                case '/mood':
                    return choices(prefix, arg, namesOf(cachedAgents, agent => agent.active_model || agent.model), activeAgentName);
                case '/team': {
                    const target = splitArgument(arg);
                    if (target?.[0].toLowerCase() === 'switch') {
                        return choices(prefix + 'switch ', target[1], namesOf(cachedTeams, team => team.path), cachedTeams.find(team => team.is_active)?.name);
                    }
                    return choices(prefix, arg, [
                        ['switch', ${scriptText('mobile_switch_team_workspace')}],
                        ['workspace whitelist', ${scriptText('mobile_workspace_rules')}],
                    ]);
                }
                case '/load':
                    return choices(prefix, arg, cachedSessions.flatMap(session => [
                        [session.path, session.name], ...(session.name ? [[session.name, session.path]] : []),
                    ]));
                case '/mcp':
                    return mcpSuggestions(prefix, arg);
                case '/download_embedding':
                    return choices(prefix, arg, [['stop', ${scriptText('mobile_embedding_stop')}]]);
                case '/reindex_memory':
                    return choices(prefix, arg, [
                        ['fresh', ${scriptText('mobile_reindex_fresh')}],
                        ['stop', ${scriptText('mobile_reindex_stop')}],
                    ]);
                case '/runsettings':
                    return ideRunnerSuggestions(prefix, arg);
                case '/terminal':
                    return choices(prefix, arg, [
                        ['inline', ${scriptText('mobile_lite_terminal_inline')}],
                        ['full', ${scriptText('mobile_lite_terminal_expand')}],
                    ]);
                case '/align':
                    return choices(prefix, arg, fieldChoices('cfg-chat-alignment'), slashGlobals.chat_alignment);
                case '/width':
                    return choices(prefix, arg, fieldChoices('cfg-chat-width'), String(slashGlobals.chat_width_percent));
                case '/theme':
                    return choices(prefix, arg, [
                        ...appearanceThemeNames().map(name => [name, '']),
                        ['light', ${scriptText('mobile_lite_theme_light')}],
                        ['dark', ${scriptText('mobile_lite_theme_dark')}],
                    ], savedAppearanceTheme(appearanceTone));
                case '/oauth':
                    return choices(prefix, arg, [['device', ${scriptText('mobile_authenticate_with_chatgpt_oauth')}]]);
                default:
                    return choices(prefix, arg, []);
            }
        }

        function runSlashCommand(text) {
            if (text === '/') {
                renderSuggestions(slashSuggestions(text));
                return true;
            }
            const parsed = text.match(/^(\\/[a-z_]+)(?:\\s+([\\s\\S]*))?$/i);
            if (!parsed) return false;
            const [, command, arg = ''] = parsed;
            const entry = slashCommands.find(([names]) => names.includes(command.toLowerCase()));
            chatInput.value = '';
            adjustTextareaHeight();
            renderSuggestions({ matches: [] });
            if (!entry) {
                showNotice(formatMobileText(${scriptText('mobile_lite_unknown_command')}, { command }), false);
            } else if (entry[2](arg) === false) {
                showNotice(command.toLowerCase() === '/mode' ? ${scriptText('usage_mode_safe_semi_full')}
                    : formatMobileText(${scriptText('mobile_lite_invalid_command')}, { command }), false);
            }
            return true;
        }

        const agentSettingFields = {
            enable_emotions: 'cfg-agent-emotions',
            affect_history: 'cfg-agent-affect-history',
            affect_position: 'cfg-agent-affect-position',
            emotional_expressiveness: 'cfg-agent-expressiveness',
            emotional_sensitivity: 'cfg-agent-sensitivity',
            mood_resilience: 'cfg-agent-resilience',
            acute_duration: 'duration',
            mood_duration: 'duration',
            relational_acute_duration: 'duration',
            relational_mood_duration: 'duration',
            drive_duration: 'duration',
            temperature: 'cfg-agent-temp',
            max_tokens: 'cfg-agent-context',
            subagent_max_tokens: 'cfg-agent-subagent-context',
            model: 'cfg-agent-model',
            base_url: 'cfg-agent-base-url',
            enable_streaming: 'cfg-agent-streaming',
            backstory: 'cfg-agent-backstory',
            timeout: 'cfg-agent-timeout',
            reasoning_effort: 'cfg-agent-reasoning',
            pronouns: 'cfg-agent-pronouns',
            use_backup: 'cfg-agent-use-backup',
            disable_all_tools: 'cfg-agent-disable-all',
            is_capable_vision: 'cfg-agent-vision',
        };

        function editAgentFromCommand(arg) {
            const exact = cachedAgents.find(agent => agent.name.toLowerCase() === arg.toLowerCase());
            if (!arg || arg === 'list' || exact) {
                openAgentConfig(exact?.name);
                return;
            }
            const named = findNamedAgent(arg);
            const setting = named ? arg.slice(named.name.length).trimStart() : arg;
            if (setting === 'list') {
                openAgentConfig(named?.name);
                return;
            }
            const [rawKey, raw] = splitArgument(setting) || [];
            const key = rawKey?.toLowerCase();
            if (!Object.hasOwn(agentSettingFields, key)) return false;
            const result = key === 'enable_streaming' && raw.trim().toLowerCase() === 'default' ?
                null : parseSettingValue(agentSettingFields[key], raw);
            if (result === undefined) return false;
            sendToBridge({ action: 'patch_agent_settings', fields: { name: named?.name || activeAgentName,
                [key === 'timeout' ? 'timeout_seconds' : key]: result } });
        }

        function parseSettingValue(id, raw) {
            if (id === 'duration') {
                const value = Number(raw);
                return value >= 0.01 && value <= 100 ? value : undefined;
            }
            if (Object.hasOwn(booleanSettingChoices, id)) {
                switch (raw.trim().toLowerCase()) {
                    case 'yes':
                    case 'true':
                        return true;
                    case 'no':
                    case 'false':
                        return false;
                    default:
                        return undefined;
                }
            }
            const field = document.getElementById(id).cloneNode(true);
            field.value = raw;
            if (!field.checkValidity() || (field.tagName === 'SELECT' && !field.value)) return;
            if (field.type === 'number') return Number.isFinite(field.valueAsNumber) ? field.valueAsNumber : undefined;
            return field.value;
        }

        function applySlashSetting(arg, standalone = false) {
            if (arg === 'appearance' || arg === 'ui') {
                openAppearance(arg === 'appearance' ? 'themes' : 'ui');
                return;
            }
            if (!arg || arg === 'list') {
                openGlobalSettings();
                return;
            }
            const [rawKey, value] = splitArgument(arg) || [arg, ''];
            const key = rawKey.toLowerCase();
            if (!standalone && ['chat_alignment', 'chat_width_percent'].includes(key)) return false;
            if (key === 'language') {
                if (!value) {
                    openLanguagePicker();
                    return;
                }
                return setLanguage(value);
            }
            if (key === 'embedding_api_key') {
                if (value) return false;
                openEmbeddingKey();
                return;
            }
            if (Object.hasOwn(attachmentLabels, key) && Object.hasOwn(slashGlobals, key)) {
                const lines = key === 'attachment_max_lines';
                const n = Number(value);
                if (!value.trim() || !Number.isInteger(n) || n < (lines ? 0 : 1) || n > (lines ? 2147483647 : 2097151)) return false;
                sendToBridge({ action: 'save_global_settings', settings: { [key]: n } });
                return;
            }
            if (!Object.hasOwn(globalSettingFields, key)) return false;
            if (key.startsWith('embedding_') && !value) {
                openGlobalSettings();
                return;
            }
            if ((key === 'embedding_model' || key === 'embedding_base_url') && value.toLowerCase() === 'default') {
                sendToBridge({ action: 'save_global_settings', settings: { [key]: '' } });
                return;
            }
            if (key === 'tool_display' && !value) {
                openGlobalSettings();
                return;
            }
            const result = parseSettingValue(globalSettingFields[key], value);
            if (result === undefined) return false;
            if (key === 'tool_display') {
                setDefaultToolDisplay(result);
                showNotice(document.querySelector('#cfg-tool-display option[value="' + result + '"]').text);
                return;
            }
            sendToBridge({ action: 'save_global_settings', settings: { [key]: result } });
        }
`;
