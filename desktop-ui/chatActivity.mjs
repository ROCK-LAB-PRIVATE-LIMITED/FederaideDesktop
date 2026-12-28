import { scriptText, scriptTextMap } from './uiText.mjs';

export const chatActivity = () => `
        const pendingToolRows = new Map();
        const agentShellRows = new Map();
        const interactiveTerminalTools = ['run_terminal_command', 'resume_terminal_command', 'resume_background_terminal'];
        const isTerminalTool = name => interactiveTerminalTools.includes(name);

        const toolOutputRequests = new Map();
        const pendingMediaRows = new Set();
        let toolOutputSequence = 0;
        let chatSessionID = '';
        let turnStatusTimer;
        const turnQueue = document.getElementById('turn-queue');
        const turnQueueNext = document.getElementById('turn-queue-next');
        const turnQueueLabel = document.getElementById('turn-queue-label');
        const steeringNow = document.getElementById('steering-now');
        const turnQueueResume = document.getElementById('turn-queue-resume');
        const providerTimers = document.getElementById('provider-timers');
        const providerCountdowns = new Map();
        const runningToolTimers = new Set();
        let activityClock = null;

        // Thoughts arrive before ai_start and can be interleaved across agents.
        const activeThinking = new Map();
        const thinkingRows = new Set();
        let thinkingMode = 'compact';
        let thinkingExpanded = false;

        function displayThinking(row) {
            row.hidden = thinkingMode === 'hide';
            row.open = thinkingMode === 'show' || (thinkingMode === 'compact' && thinkingExpanded);
            row.ontoggle();
        }

        function setThinkingMode(mode) {
            if (mode === thinkingMode) return;
            thinkingMode = mode;
            thinkingExpanded = false;
            thinkingRows.forEach(displayThinking);
        }

        function toggleThinking() {
            if (thinkingMode !== 'compact') return;
            thinkingExpanded = !thinkingExpanded;
            thinkingRows.forEach(displayThinking);
        }

        function appendThinking({agent, content}) {
            if (!content || thinkingMode === 'hide') return;
            const follow = isChatFollowing();
            let text = activeThinking.get(agent);
            if (!text) {
                hideWelcomeHero();
                const row = document.createElement('details');
                row.className = 'agent-thinking';
                const title = activityText(row, '', 'summary');
                row.ontoggle = () => {
                    title.textContent = agent + ' · ' + (row.open ? ${scriptText('mobile_thinking_title')} : ${scriptText('mobile_thinking_hint')});
                };
                text = activityText(row, '');
                activeThinking.set(agent, text);
                thinkingRows.add(row);
                displayThinking(row);
                chatContainer.appendChild(row);
            }
            // Plain text only. Keep reasoning out of markdown, attachments and voice.
            text.append(content);
            if (follow) chatContainer.scrollTop = chatContainer.scrollHeight;
        }

        const responseTurns = new Map();
        let toolRun = 0;

        function recordTurn(msg) {
            if (msg.show) {
                responseTurns.set(msg.agent, { run: ++toolRun, start: msg.at || Date.now(), count: 0, toolTime: 0 });
                return;
            }
            const turn = responseTurns.get(msg.agent);
            responseTurns.delete(msg.agent);
            if (!turn?.response?.isConnected) return;
            const follow = isChatFollowing();
            const footer = document.createElement('footer');
            footer.className = 'response-timing';
            const seconds = ms => formatMobileText(${scriptText('mobile_timer_seconds')}, {time:(Math.max(0, ms) / 1000).toFixed(1)});
            activityText(footer, '◇ ' + ${scriptText('done_in_s')}.replace('%s', seconds((msg.at || Date.now()) - turn.start)));
            if (turn.count > 0) {
                const toolsLabel = turn.count === 1 ? ${scriptText('mobile_completed_tool_call')} : ${scriptText('mobile_completed_tool_calls')};
                activityText(footer, '◇ ' + formatMobileText(toolsLabel, { count:turn.count, time:seconds(turn.toolTime) }));
            }
            turn.response.closest('.message-block').appendChild(footer);
            if (follow) chatContainer.scrollTop = chatContainer.scrollHeight;
        }

        function clockText(seconds) {
            return Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');
        }

        function updateToolTimer(entry, now = Date.now()) {
            if (!entry.startedAt) return;
            const countdown = entry.deadline > now;
            const elapsed = Math.max(0, (entry.finishedAt || now) - entry.startedAt);
            entry.timer.textContent = countdown ? clockText(Math.ceil((entry.deadline - now) / 1000)) :
                elapsed < 1000 ? formatMobileText(${scriptText('mobile_timer_ms')}, { time: elapsed }) :
                elapsed < 60000 ? formatMobileText(${scriptText('mobile_timer_seconds')}, { time: (elapsed / 1000).toFixed(1) }) :
                clockText(Math.floor(elapsed / 1000));
            entry.timer.dataset.countdown = String(countdown);
            entry.timer.title = countdown ? entry.waitLabel : ${scriptText('mobile_timer_elapsed')};
        }

        function refreshActivityClock() {
            const now = Date.now();
            for (const entry of runningToolTimers) updateToolTimer(entry, now);
            for (const retry of providerCountdowns.values()) {
                retry.clock.textContent = clockText(Math.max(0, Math.ceil((retry.deadline - now) / 1000)));
            }
            if (!providerCountdowns.size && !runningToolTimers.size && activityClock !== null) {
                clearInterval(activityClock);
                activityClock = null;
            }
        }

        function startActivityClock() {
            refreshActivityClock();
            if (activityClock === null && (providerCountdowns.size || runningToolTimers.size)) {
                activityClock = setInterval(refreshActivityClock, 250);
            }
        }

        function updateProviderCountdown(msg) {
            if (!msg.waiting) {
                providerCountdowns.get(msg.retry_id)?.row.remove();
                providerCountdowns.delete(msg.retry_id);
            } else if (!providerCountdowns.has(msg.retry_id)) {
                const row = activityText(providerTimers, '');
                const clock = activityText(row, '', 'span');
                clock.className = 'provider-timer-badge';
                activityText(row, formatMobileText(${scriptText('mobile_timer_provider_retry')}, {
                    agent: msg.agent, reason: msg.reason, attempt: msg.attempt, total: msg.total,
                }), 'span');
                providerCountdowns.set(msg.retry_id, { row, clock, deadline: msg.deadline });
            }
            providerTimers.hidden = !providerCountdowns.size;
            startActivityClock();
        }

        function setToolCountdown(msg) {
            const names = msg.kind === 'terminal' ? interactiveTerminalTools : [msg.tool_name];
            const entry = names.map(name => pendingToolRows.get(JSON.stringify([msg.agent, name]))?.[0]).find(Boolean);
            if (!entry) return;
            if (msg.started_at) entry.startedAt = msg.started_at;
            entry.deadline = msg.deadline;
            entry.waitLabel = msg.kind === 'terminal' ? ${scriptText('timeout_in')} : ${scriptText('rate_limit_cooldown')};
            if (msg.progress) {
                const label = formatMobileText(${scriptText('mobile_timer_reindex_progress')}, msg.progress);
                entry.activity.textContent = label;
                if (entry.reindexBar) {
                    const bar = entry.reindexBar;
                    bar.setAttribute('aria-label', label);
                    if (!msg.progress.preparing && msg.progress.total > 0) {
                        bar.max = msg.progress.total;
                        bar.value = msg.progress.done;
                    }
                }
            }
            updateToolTimer(entry);
        }

        let queueTimer, queueKey, queueSession;
        function rollQueue() {
            const row = turnQueueNext;
            const end = row.scrollWidth - row.clientWidth;
            if (row.hidden || turnQueue.hidden || !(end > 0) || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
            const rewind = row.scrollLeft >= end - 0.5;
            row.scrollLeft = rewind ? 0 : row.scrollLeft + 1;
            queueTimer = setTimeout(rollQueue, rewind || row.scrollLeft >= end - 0.5 ? 1600 : 40);
        }

        function delayQueueRoll(delay) {
            clearTimeout(queueTimer);
            queueTimer = setTimeout(rollQueue, delay);
        }
        for (const event of ['pointerdown', 'pointermove', 'wheel']) {
            turnQueueNext.addEventListener(event, () => delayQueueRoll(3500), { passive: true });
        }
        if (typeof ResizeObserver !== 'undefined') {
            new ResizeObserver(() => delayQueueRoll(1200)).observe(turnQueueNext);
        }

        function renderQueueTimeline(msg, steps) {
            const row = turnQueueNext;
            const session = JSON.stringify([msg.team, msg.session_id]);
            const key = JSON.stringify([session, steps, msg.paused, msg.agents?.map(a => [a.name, a.color])]);
            if (key === queueKey) return;
            queueKey = key;
            const reset = row.hidden || queueSession !== session;
            queueSession = session;
            const left = reset ? 0 : row.scrollLeft;
            const parts = [];
            function add(text, active) {
                const span = document.createElement('span');
                span.textContent = text;
                if (active && !msg.paused) {
                    span.style.color = msg.agents?.find(a => a.name === text)?.color || getAgentColor(text);
                    span.style.fontWeight = '700';
                }
                parts.push(span);
            }
            // The bridge lists descendants in depth-first order, followed by
            // each caller's return at the original depth.
            let cursor = 0;
            function writeStage() {
                const step = steps[cursor++];
                const depth = step.path?.length || 0;
                if (step.parallel) add('[');
                step.names.forEach((name, i) => {
                    if (i) add(' ∥ ');
                    add(name, step.executing?.[i]);
                    if (step.review) return;
                    while (cursor < steps.length) {
                        const next = steps[cursor];
                        const nextDepth = next.path?.length || 0;
                        const child = nextDepth === depth + 1 && next.path[depth] === name;
                        const review = next.review && nextDepth === depth &&
                            next.names.length === 1 && next.names[0] === name;
                        if (!child && !review) break;
                        add(' → ');
                        writeStage();
                    }
                });
                if (step.parallel) add(']');
            }
            while (cursor < steps.length) {
                add(cursor ? ' → ' : ${scriptText('queued_agents')} + ' ');
                writeStage();
            }
            const changed = row.textContent !== parts.map(part => part.textContent).join('');
            row.replaceChildren(...parts);
            row.hidden = !parts.length;
            row.scrollLeft = left;
            if (row.hidden) clearTimeout(queueTimer);
            else if (changed || reset) delayQueueRoll(1200);
        }

        function setQueueLine(row, text) {
            if (row.textContent !== text) {
                row.textContent = text;
                row.scrollLeft = 0;
            }
            row.hidden = !text;
        }

        function renderTurnQueue(msg) {
            chatSessionID = msg.session_id || chatSessionID;
            if (chatSessionID) {
                for (const entry of pendingMediaRows) requestFullToolOutput(entry);
            }
            const steps = msg.queue_timeline || [];
            renderQueueTimeline(msg, steps);
            const pending = msg.pending_steering > 0 && !!msg.session_id && !!msg.team;
            steeringNow.hidden = !pending;
            steeringNow.disabled = false;
            steeringNow.onclick = pending ? () => {
                steeringNow.disabled = true;
                sendToBridge({ action: 'send_steering_now', session_id: msg.session_id, path: msg.team });
            } : null;
            const notes = [];
            if (pending) notes.push(msg.waiting_agent ?
                formatMobileText(${scriptText('mobile_steering_scheduled')}, { agent: msg.waiting_agent }) : msg.waiting_tool ? ${scriptText('mobile_steering_tool')} : ${scriptText('mobile_steering_agent')});
            if (msg.paused) notes.push(${scriptText('mobile_lite_queue_paused')});
            setQueueLine(turnQueueLabel, notes.join(' · '));
            turnQueue.hidden = !steps.length && !notes.length;
            turnQueueResume.hidden = !msg.paused;
            clearTimeout(turnStatusTimer);
            if (msg.busy) turnStatusTimer = setTimeout(() => sendToBridge({ action: 'get_turn_status' }), pending || steps.length ? 500 : 1800);
        }

        turnQueueResume.onclick = () => {
            turnQueueResume.hidden = true;
            sendToBridge({ action: 'input', text: '@resume' });
            sendToBridge({ action: 'get_turn_status' });
        };

        const deliverySlots = new Map();
        function showDelivery(slot, msg) {
            if (!slot) return;
            if (msg.delivery_id && !msg.registered_at) {
                deliverySlots.set(msg.delivery_id, slot);
                slot.className = 'delivery pending';
                slot.title = ${scriptText('mobile_steering_agent')};
                slot.setAttribute('aria-label', slot.title);
            } else if (msg.registered_at) {
                slot.className = 'delivery';
                slot.textContent = new Date(msg.registered_at).toTimeString().slice(0, 5);
                slot.title = slot.textContent;
                slot.setAttribute('aria-label', slot.title);
            }
        }

        function finishDelivery(msg) {
            const slot = deliverySlots.get(msg.delivery_id);
            if (!slot) return;
            deliverySlots.delete(msg.delivery_id);
            if (msg.registered_at) showDelivery(slot, msg);
            else {
                slot.className = 'delivery failed';
                slot.title = slot.textContent = ${scriptText('mobile_steering_cancelled')};
                slot.setAttribute('aria-label', slot.title);
            }
        }

        function activityText(parent, text, tag = 'div') {
            const element = document.createElement(tag);
            element.textContent = text;
            parent.appendChild(element);
            return element;
        }

        function diffRows(before, after) {
            function lines(text) {
                if (Array.isArray(text)) return text;
                if (!text) return [];
                return text.replace(/\\r\\n/g, '\\n').split('\\n');
            }
            const oldLines = lines(before);
            const newLines = lines(after);
            const rows = [];
            let i = 0, j = 0;
            while (i < oldLines.length && j < newLines.length && oldLines[i] === newLines[j]) {
                rows.push([' ', ++i, ++j, oldLines[i - 1]]);
            }
            let oldEnd = oldLines.length, newEnd = newLines.length;
            while (oldEnd > i && newEnd > j && oldLines[oldEnd - 1] === newLines[newEnd - 1]) {
                oldEnd--; newEnd--;
            }
            const width = newEnd - j + 1;
            const height = oldEnd - i + 1;
            if (width * height <= 1000000) {
                const table = new Uint16Array(width * height);
                const beginI = i, beginJ = j;
                for (let a = oldEnd - 1; a >= beginI; a--) {
                    for (let b = newEnd - 1; b >= beginJ; b--) {
                        const k = (a - beginI) * width + b - beginJ;
                        table[k] = oldLines[a] === newLines[b] ?
                            table[k + width + 1] + 1 : Math.max(table[k + width], table[k + 1]);
                    }
                }
                while (i < oldEnd && j < newEnd) {
                    const k = (i - beginI) * width + j - beginJ;
                    if (oldLines[i] === newLines[j]) rows.push([' ', ++i, ++j, oldLines[i - 1]]);
                    else if (table[k + width] >= table[k + 1]) rows.push(['-', ++i, '', oldLines[i - 1]]);
                    else rows.push(['+', '', ++j, newLines[j - 1]]);
                }
            }
            while (i < oldEnd) rows.push(['-', ++i, '', oldLines[i - 1]]);
            while (j < newEnd) rows.push(['+', '', ++j, newLines[j - 1]]);
            while (i < oldLines.length) rows.push([' ', ++i, ++j, oldLines[i - 1]]);
            return rows;
        }

        function appendDiffSummary(parent, label, added, removed, inline) {
            const summary = document.createElement(inline ? 'div' : 'summary');
            parent.appendChild(summary);
            if (inline) {
                summary.className = 'tool-diff-summary';
                activityText(summary, label, 'span').className = 'tool-diff-path';
            } else {
                summary.textContent = label;
            }
            const stats = activityText(summary, '', 'span');
            stats.className = 'diff-stats';
            activityText(stats, '+' + added, 'span').className = 'diff-added';
            activityText(stats, ' −' + removed, 'span').className = 'diff-removed';
        }

        function appendDiff(parent, change, open = false, inline = false) {
            const rows = diffRows(change.before, change.after);
            const added = rows.filter(row => row[0] === '+').length;
            const removed = rows.filter(row => row[0] === '-').length;
            if (!added && !removed) return false;
            const details = document.createElement(inline ? 'div' : 'details');
            details.className = inline ? 'tool-diff' : 'diff-file';
            const marker = !change.before ? '+ ' : !change.after ? '− ' : '~ ';
            appendDiffSummary(details, inline ? marker + change.path : change.path, added, removed, inline);
            function expand() {
                if ((!inline && !details.open) || details.querySelector('.diff-lines')) return;
                const body = document.createElement('div');
                body.className = 'diff-lines';
                const visible = new Set();
                rows.forEach((row, index) => {
                    if (row[0] !== ' ') for (let n = Math.max(0, index - 2); n <= index + 2; n++) visible.add(n);
                });
                let skipped = false;
                let rendered = 0;
                for (let index = 0; index < rows.length; index++) {
                    if (!inline && body.childElementCount >= 500) {
                        activityText(body, ${scriptText('mobile_lite_diff_more')});
                        break;
                    }
                    if (!visible.has(index)) {
                        if (!skipped && (rendered || index === 0)) {
                            const gap = activityText(body, '⋯');
                            if (inline && rendered >= 10) gap.className = 'tool-full-only';
                        }
                        skipped = true;
                        continue;
                    }
                    skipped = false;
                    const [kind, oldLine, newLine, code] = rows[index];
                    const line = document.createElement('div');
                    line.className = 'diff-line';
                    if (inline && rendered >= 10) line.classList.add('tool-full-only');
                    rendered++;
                    line.dataset.kind = kind;
                    activityText(line, oldLine, 'span').className = 'diff-number';
                    activityText(line, newLine, 'span').className = 'diff-number';
                    activityText(line, kind, 'span').className = 'diff-sign';
                    activityText(line, code, 'code');
                    body.appendChild(line);
                }
                if (inline && rendered > 10) appendMoreLines(body, rendered - 10);
                details.appendChild(body);
            }
            if (!inline) details.addEventListener('toggle', expand);
            parent.appendChild(details);
            details.open = open;
            expand();
            return true;
        }

        function showWorkspaceDiff(parent, changes, inline = false) {
            const opened = new Set(Array.from(parent.querySelectorAll('.diff-file[open] summary'), row => row.firstChild?.textContent));
            parent.replaceChildren();
            if (!changes?.length) return;
            activityText(parent, ${scriptText('mobile_lite_workspace_changes')}, 'small').className = 'tool-detail';
            for (const change of changes) appendDiff(parent, change, opened.has(change.path), inline);
        }

        function renderEditPreview(parent, name, args = {}, before, open = false, inline = false) {
            if (name === 'edit_file' && (args.search || args.replace)) {
                return appendDiff(parent, { path: args.filepath || '', before: args.search || '', after: args.replace || '' }, open, inline);
            }
            if (name === 'save_file' && typeof args.content === 'string') {
                if (typeof before === 'string') {
                    return appendDiff(parent, { path: args.filepath || '', before, after: args.content }, open, inline);
                }
                if (inline) {
                    return appendDiff(parent, { path: args.filepath || args.path || '', before: '', after: args.content }, open, true);
                }
                if (open) return appendDiff(parent, { path: args.filepath || '', before: '', after: args.content }, open);
                activityText(parent, args.content.slice(0, 12000), 'pre');
                return true;
            }
            return false;
        }

        const toolLabels = ${scriptTextMap('mobile_lite_tool_label_')};

        function isMobileDisplayTool(name) {
            return name === 'show_image' || /^mcp_federaide_app_show_image_[a-f0-9]{24}$/.test(name);
        }

        function isYouTubeTool(name) {
            return name === 'show_youtube' || /^mcp_federaide_app_show_youtube_[a-f0-9]{24}$/.test(name);
        }

        function toolDisplayName(name) {
            if (name === 'scheduled_run') return ${scriptText('mobile_automation_run_approval')};
            if (name === 'propose_schedule') return ${scriptText('mobile_automation_review')};
            if (isMobileDisplayTool(name)) return ${scriptText('mobile_lite_tool_label_show_image')};
            if (isYouTubeTool(name)) return ${scriptText('mobile_lite_tool_label_show_youtube')};
            if (typeof name === 'string' && name.startsWith('contractor_')) return name.slice('contractor_'.length);
            return Object.hasOwn(toolLabels, name) ? toolLabels[name] : name;
        }

        const inlineToolLabels = {
            read: ${scriptText('read')}, run_terminal_command: ${scriptText('bash')},
            edit_file: ${scriptText('edit')}, save_file: ${scriptText('write')},
            renderpdf: ${scriptText('render_pdf')}, fetch_url: ${scriptText('fetch')},
            search_web_images: toolLabels.search_web_images, docx: toolLabels.docx,
            xlsx: toolLabels.xlsx, pptx: toolLabels.pptx,
            perform_research: ${scriptText('mobile_lite_tool_label_perform_research')},
            search_web: ${scriptText('search')}, dispatch_subagent: ${scriptText('private_subagent')},
            send_team_dispatch: ${scriptText('cross_team_dispatch')}, update_core_memory: ${scriptText('core_memory')},
            search_episodic_memory: ${scriptText('search_memory')}, retrieve_episodic_memory: ${scriptText('recall_session')},
            get_toolresult: ${scriptText('read_tool_result')}, set_toolresult: ${scriptText('toggle_visibility')},
            get_user_clarification: ${scriptText('clarify')}, resume_terminal_command: ${scriptText('mobile_lite_tool_label_resume_terminal_command')},
            background_terminal_job: ${scriptText('mobile_lite_tool_label_background_terminal_job')},
            resume_background_terminal: ${scriptText('mobile_lite_tool_label_resume_background_terminal')},
            reindex_memory: ${scriptText('mobile_timer_reindex')},
        };

        const toolRowEntries = new WeakMap();
        const toolGroups = new WeakMap();
        const toolDisplayPreference = 'federaide-tool-display';
        let defaultToolDisplay = 'compact';
        try {
            if (localStorage.getItem(toolDisplayPreference) === 'preview') defaultToolDisplay = 'preview';
        } catch (_) {}

        function setDefaultToolDisplay(value) {
            defaultToolDisplay = value === 'preview' ? 'preview' : 'compact';
            try { localStorage.setItem(toolDisplayPreference, defaultToolDisplay); } catch (_) {}
            for (const row of chatContainer.children) {
                const group = toolGroups.get(row);
                const entry = toolRowEntries.get(row);
                if (group && !group.overridden) setToolGroupLevel(group, defaultToolDisplay, true);
                else if (entry && !entry.overridden) setToolLevel(entry, defaultToolDisplay);
            }
        }

        const toolLevels = ['compact', 'preview', 'full'];
        const toolLevelActions = {
            compact: ${scriptText('mobile_lite_tool_hold_preview')},
            preview: ${scriptText('mobile_lite_tool_hold_full_tap_collapse')},
            full: ${scriptText('mobile_lite_tool_tap_collapse')},
        };
        const toolStatusIcons = { success: '✓', error: '×', waiting: '●', paused: '●', interrupted: '○', running: '●' };

        const toolParamScroll = new WeakMap();
        const toolMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)');
        const toolParamResize = typeof ResizeObserver === 'function' ? new ResizeObserver(records => {
            for (const { target } of records) {
                updateToolParamScroll(toolParamScroll.get(target) || toolParamScroll.get(target.parentElement));
            }
        }) : null;
        const toolParamVisibility = typeof IntersectionObserver === 'function' ? new IntersectionObserver(records => {
            for (const { target, isIntersecting } of records) {
                const entry = toolParamScroll.get(target);
                if (!entry) continue;
                entry.visible = isIntersecting;
                updateToolParamScroll(entry);
            }
        }, { root: chatContainer }) : null;
        toolMotion?.addEventListener('change', () => {
            for (const row of chatContainer.querySelectorAll('.tool-activity')) {
                updateToolParamScroll(toolRowEntries.get(row));
            }
        });

        function updateToolParamScroll(entry) {
            if (!entry) return;
            const { params, track, row } = entry;
            const distance = entry.visible && !toolMotion?.matches && row.dataset.level !== 'full' && params.clientWidth > 0
                ? track.scrollWidth - params.clientWidth : 0;
            const overflow = distance > 1 ? distance : 0;
            if (overflow === entry.scrollDistance) return;
            entry.scrollDistance = overflow;
            entry.scrollAnimation?.cancel();
            entry.scrollAnimation = null;
            if (!overflow) return;

            const column = parseFloat(getComputedStyle(track).fontSize) * 0.6;
            const steps = Math.max(1, Math.round(overflow / column));
            // Fedlite's default start, column step, and repeat delays.
            const startDelay = 1000, stepTime = 300, repeatDelay = 5000;
            const end = startDelay + steps * stepTime;
            const duration = end + repeatDelay;
            const shifted = 'translateX(' + -overflow + 'px)';
            entry.scrollAnimation = track.animate([
                { transform: 'translateX(0)', offset: 0 },
                { transform: 'translateX(0)', offset: startDelay / duration, easing: 'steps(' + steps + ', end)' },
                { transform: shifted, offset: end / duration },
                { transform: shifted, offset: 1 },
            ], { duration, iterations: Infinity });
        }

        function updateToolHeading(entry, level) {
            entry.row.dataset.level = level;
            entry.heading.setAttribute('aria-expanded', String(level !== 'compact'));
            entry.heading.setAttribute('aria-keyshortcuts', 'ArrowRight ArrowLeft');
            entry.heading.title = toolLevelActions[level];
        }

        function setToolLevel(entry, level) {
            updateToolHeading(entry, level);
            updateToolParamScroll(entry);
            if (level === 'full') {
                requestFullToolOutput(entry);
            }
        }

        function bindToolGesture(entry, setLevel, target = entry.row) {
            let press = null, suppressTap = false;
            function step(change) {
                const index = toolLevels.indexOf(entry.row.dataset.level);
                const level = toolLevels[index + change];
                if (!level) return false;
                if (entry.group?.row.dataset.level === 'compact') {
                    entry.group.overridden = true;
                    setToolGroupLevel(entry.group, 'preview');
                }
                entry.overridden = true;
                setLevel(entry, level);
                return true;
            }
            function canInteract(event) {
                const control = event.target.closest('button, a, input, textarea, select, summary, form, .chat-pdf, .chat-media-image');
                return (!control || control === entry.heading) && !window.getSelection()?.toString();
            }
            function release(event) {
                if (press?.id !== event.pointerId) return;
                clearTimeout(press.timer);
                press = null;
            }
            target.onpointerdown = event => {
                if (event.isPrimary === false || event.button !== 0 || press || !canInteract(event)) return;
                suppressTap = false;
                const state = { id: event.pointerId, x: event.clientX, y: event.clientY };
                state.timer = setTimeout(() => {
                    suppressTap = true;
                    if (entry.row.isConnected && !window.getSelection()?.toString() && step(1)) sendUIHaptic(true);
                }, 450);
                press = state;
            };
            target.onpointermove = event => {
                if (press?.id === event.pointerId && Math.hypot(event.clientX - press.x, event.clientY - press.y) > 9) {
                    release(event);
                    suppressTap = true;
                }
            };
            target.onpointerup = target.onpointerleave = target.onpointercancel = release;
            target.oncontextmenu = event => {
                if (event.target.closest('.tool-heading') === entry.heading) event.preventDefault();
            };
            target.onclick = event => {
                if (!canInteract(event)) return;
                if (suppressTap) {
                    suppressTap = false;
                    return;
                }
                const keyboard = event.detail === 0 && !event.pointerType && event.target.closest('.tool-heading') === entry.heading;
                step(keyboard && entry.row.dataset.level === 'compact' ? 1 : -1);
            };
            entry.heading.onkeydown = event => {
                if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
                event.preventDefault();
                step(event.key === 'ArrowRight' ? 1 : -1);
            };
        }

        function setToolGroupLevel(group, level, preserveOverrides = false) {
            updateToolHeading(group, level);
            for (const entry of group.entries) {
                if (preserveOverrides && entry.overridden) continue;
                entry.overridden = false;
                setToolLevel(entry, level);
            }
        }

        function updateToolGroup(group) {
            const { entries, row, icon, summary, timer } = group;
            const latest = entries.at(-1).timer;
            timer.textContent = latest.textContent;
            timer.title = latest.title;
            const failed = entries.filter(entry => entry.row.dataset.state === 'error').length;
            row.dataset.state = failed ? 'error' : 'success';
            icon.textContent = failed && failed < entries.length ? '!' : toolStatusIcons[row.dataset.state];
            if (group.name === 'search_web') {
                summary.textContent = formatMobileText(${scriptText('mobile_search_attempts_summary')},
                    { count: entries.length, succeeded: entries.length - failed });
                return;
            }
            const total = formatMobileText(${scriptText('mobile_lite_tool_collection')}, { count: entries.length, tool: group.label });
            summary.textContent = failed ? formatMobileText(${scriptText('mobile_lite_tool_collection_failures')},
                { summary: total, count: failed }) : total;
        }

        function numberToolCall(entry, index) {
            if (!entry.number) {
                entry.number = document.createElement('span');
                entry.number.className = 'tool-call-number';
                entry.heading.prepend(entry.number);
            }
            entry.number.textContent = String(index + 1) + '.';
        }

        function isCompletedTool(entry) {
            const state = entry?.row.dataset.state;
            return entry?.result && (state === 'success' || state === 'error');
        }

        function completedToolNeighbor(row, key) {
            const group = toolGroups.get(row);
            if (group?.key === key) return group;
            const entry = toolRowEntries.get(row);
            if (entry?.key === key && isCompletedTool(entry)) return { row, entries: [entry] };
            return null;
        }

        function createToolGroup(first) {
            const row = document.createElement('section');
            row.className = 'tool-collection';
            row.dataset.tool = first.name;
            row.style.setProperty('--activity-accent', first.accent);
            const heading = activityText(row, '', 'button');
            heading.type = 'button';
            heading.className = 'tool-heading';
            const icon = activityText(heading, '', 'span');
            icon.className = 'tool-icon';
            icon.setAttribute('aria-hidden', 'true');
            activityText(heading, first.author, 'span').className = 'tool-agent';
            const summary = activityText(heading, '', 'strong');
            summary.className = 'tool-collection-summary';
            const timer = activityText(heading, '', 'span');
            timer.className = 'tool-timer';
            const members = activityText(row, '');
            members.className = 'tool-collection-entries';
            const group = { row, heading, icon, summary, timer, members, key: first.key, label: first.label, name: first.name,
                entries: [], overridden: first.overridden };
            updateToolHeading(group, first.row.dataset.level);
            bindToolGesture(group, setToolGroupLevel, heading);
            toolGroups.set(row, group);
            return group;
        }

        function collectCompletedTool(entry) {
            if (!entry.key || isYouTubeTool(entry.name) || !isCompletedTool(entry)) return;
            const before = completedToolNeighbor(entry.row.previousElementSibling, entry.key);
            const after = completedToolNeighbor(entry.row.nextElementSibling, entry.key);
            if (!before && !after) return;

            const leadingGroup = toolGroups.get(before?.row);
            if (leadingGroup && !after) {
                if (!entry.overridden) setToolLevel(entry, leadingGroup.row.dataset.level);
                entry.group = leadingGroup;
                leadingGroup.entries.push(entry);
                numberToolCall(entry, leadingGroup.entries.length - 1);
                leadingGroup.members.appendChild(entry.row);
                updateToolGroup(leadingGroup);
                return;
            }

            const first = before?.entries[0] || entry;
            const group = leadingGroup || toolGroups.get(after?.row) || createToolGroup(first);
            const start = before?.row || entry.row;
            if (start !== group.row) start.before(group.row);
            const leading = before?.entries || [];
            const trailing = after?.entries || [];
            const entries = [...leading, entry, ...trailing];
            for (const [index, member] of entries.entries()) {
                if (member.group !== group && !member.overridden) setToolLevel(member, group.row.dataset.level);
                member.group = group;
                numberToolCall(member, index);
            }
            group.members.replaceChildren(...entries.map(member => member.row));
            group.entries = entries;
            for (const neighbor of [before, after]) {
                if (neighbor && neighbor.row !== group.row && toolGroups.has(neighbor.row)) neighbor.row.remove();
            }
            updateToolGroup(group);
        }

        function toolParams(args) {
            const primary = ['filepath', 'path', 'command', 'query', 'topic', 'url', 'target_team', 'skill_name', 'section', 'session_id']
                .find(key => args[key] != null && args[key] !== '');
            const omit = new Set([primary, 'content', 'search', 'replace', 'input']);
            const display = value => (typeof value === 'object' ? JSON.stringify(value) : String(value))
                .replace(/\\s+/g, ' ').trim();
            const extra = Object.keys(args).sort()
                .filter(key => !omit.has(key) && !/(password|secret|token|api[_-]?key|credential|authorization)/i.test(key))
                .map(key => key + '=' + display(args[key]));
            return [primary ? display(args[primary]) : '', extra.length ? '(' + extra.join(', ') + ')' : '']
                .filter(Boolean).join(' ');
        }

        function appendMoreLines(parent, count) {
            const hint = formatMobileText(${scriptText('mobile_lite_tool_more_lines')}, { count });
            activityText(parent, hint, 'div').className = 'tool-more-lines tool-preview-only';
        }

        function showToolOutput(parent, text, maxLines = 10, numbered = false) {
            if (!text?.trim()) return;
            if (!numbered) {
                try {
                    text = JSON.stringify(JSON.parse(text), null, 2);
                    numbered = true;
                } catch (_) {}
            }
            const lines = text.replace(/\\r\\n/g, '\\n').replace(/\\n$/, '').split('\\n');
            const start = Math.max(0, lines.length - maxLines);
            const preview = activityText(parent, '');
            preview.className = 'tool-preview-only';
            if (start) appendMoreLines(preview, start);
            for (let index = start; index < lines.length; index++) {
                const line = activityText(preview, lines[index] || ' ');
                line.className = 'tool-output-line';
                if (numbered) line.dataset.line = index + 1;
            }
            const full = activityText(parent, text, 'pre');
            full.className = 'tool-full-only tool-output-full';
            return lines;
        }

        function receiveToolPreview(msg) {
            if (msg.tool_name === 'search_web') return;
            const entry = pendingToolRows.get(JSON.stringify([msg.agent, msg.tool_name]))?.[0];
            if (!entry || typeof msg.text !== 'string') return;
            entry.livePreview = msg.text;
            if (isTerminalTool(entry.name) || entry.name === 'background_terminal_job') {
                entry.tail.textContent = msg.text.trimEnd().split(/\\r?\\n/).at(-1) || '';
                return;
            }
            entry.output.replaceChildren();
            const lines = showToolOutput(entry.output, msg.text);
            entry.tail.textContent = lines?.slice(-3).join('\\n') || '';
        }

        function makeToolRow(msg, surface = chatContainer) {
            const args = msg.arguments || {};
            if (surface === chatContainer) hideWelcomeHero();
            const row = document.createElement('section');
            row.className = 'tool-activity';
            row.dataset.terminalOutput = String(isTerminalTool(msg.tool_name) || msg.tool_name === 'background_terminal_job');
            const accent = /^#[a-f0-9]{6}$/i.test(msg.color) ? msg.color : getAgentColor(msg.agent);
            row.style.setProperty('--activity-accent', accent);
            const heading = activityText(row, '', 'button');
            heading.type = 'button';
            heading.className = 'tool-heading';
            const icon = activityText(heading, '', 'span');
            icon.className = 'tool-icon';
            icon.setAttribute('aria-hidden', 'true');
            const author = msg.tool_name === 'reindex_memory' ? ${scriptText('mobile_timer_memory')} : msg.agent || '';
            activityText(heading, author, 'span').className = 'tool-agent';
            const arrow = activityText(heading, '→', 'span');
            arrow.className = 'tool-arrow';
            arrow.setAttribute('aria-hidden', 'true');
            const label = (Object.hasOwn(inlineToolLabels, msg.tool_name) && inlineToolLabels[msg.tool_name]) ||
                toolDisplayName(msg.tool_name);
            activityText(heading, label, 'strong').className = 'tool-name';
            const params = msg.tool_name === 'search_web' ? '' : toolParams(args);
            const paramsViewport = activityText(heading, '', 'span');
            paramsViewport.className = 'tool-params';
            const paramsTrack = params ? activityText(paramsViewport, params, 'span') : null;
            const timer = activityText(heading, '', 'span');
            timer.className = 'tool-timer';
            const status = activityText(heading, '', 'span');
            status.className = 'tool-status-caption';
            const body = activityText(row, '');
            body.className = 'tool-body';
            const tail = activityText(body, '');
            tail.className = 'tool-tail';
            if (params) activityText(body, params).className = 'tool-full-only tool-full-params';
            const activity = activityText(body, '');
            activity.className = 'tool-activity-status tool-detail';
            const diff = activityText(body, '');
            const output = activityText(body, '');
            output.className = 'tool-detail';
            const media = activityText(body, '');
            media.className = 'tool-media';
            const changes = activityText(body, '');
            const changeLog = activityText(body, '');
            changes.className = changeLog.className = 'tool-changes';
            const key = msg.agent && JSON.stringify([responseTurns.get(msg.agent)?.run, msg.silent === true, msg.agent, msg.tool_name]);
            const entry = { row, heading, accent, author, label, name: msg.tool_name, key, icon, tail, status,
                activity, output, diff, changes, changeLog, timer, media, args,
                startedAt: msg.silent ? 0 : msg.started_at || Date.now(),
                params: paramsViewport, track: paramsTrack, scrollDistance: 0 };
            toolRowEntries.set(row, entry);
            setToolLevel(entry, defaultToolDisplay);
            bindToolGesture(entry, setToolLevel);
            const follow = surface === chatContainer && isChatFollowing();
            surface.appendChild(row);
            if (paramsTrack && toolParamVisibility && toolParamResize && typeof paramsTrack.animate === 'function') {
                paramsTrack.className = 'tool-params-track';
                toolParamScroll.set(paramsViewport, entry);
                toolParamResize.observe(paramsViewport);
                toolParamResize.observe(paramsTrack);
                toolParamVisibility.observe(paramsViewport);
            }
            if (follow) chatContainer.scrollTop = chatContainer.scrollHeight;
            return entry;
        }

        function beginToolRow(msg) {
            const name = msg.tool_name;
            const args = msg.arguments || {};
            const key = JSON.stringify([msg.agent, name]);
            const queue = pendingToolRows.get(key) || [];
            const entry = makeToolRow(msg);
            markToolRunning(entry);
            if (name === 'reindex_memory') {
                entry.reindexBar = activityText(entry.row, '', 'progress');
                entry.reindexBar.className = 'reindex-progress';
                entry.reindexBar.setAttribute('aria-label', ${scriptText('mobile_timer_reindex')});
            }
            const terminalID = args.session_id || args.job_id;
            if (isTerminalTool(name) && terminalID) agentShellRows.set(terminalID, entry.row);
            if (name === 'perform_research') researchPanel(entry);
            if (name === 'dispatch_subagent') {
                const tasks = Array.isArray(args.tasks) ? args.tasks : [args];
                const workers = activityText(entry.row, '');
                workers.className = 'dispatch-workers';
                entry.workers = [];
                entry.workerProgressRows = new Map();
                for (const task of tasks) {
                    const spinner = activityText(workers, '', 'span');
                    spinner.className = 'dispatch-spinner';
                    spinner.title = task?.worker_id || task?.task_description || '';
                    spinner.setAttribute('aria-label', spinner.title);
                    const worker = { name: task?.worker_id || '', indicator: spinner };
                    entry.workers.push(worker);
                    if (task?.task_description || task?.worker_id) activityText(entry.output, task.task_description || task.worker_id);
                    if (task?.guidance) activityText(entry.output, task.guidance);
                    if (task?.stop_criteria) activityText(entry.output, task.stop_criteria, 'small');
                }
            }
            renderEditPreview(entry.diff, name, args, msg.before, false, true);
            entry.hasEditPreview = entry.diff.hasChildNodes();
            queue.push(entry);
            pendingToolRows.set(key, queue);
        }

        function researchPanel(entry) {
            if (!entry.research) {
                const panel = activityText(entry.row, '');
                panel.className = 'research-panel';
                const heading = activityText(panel, ${scriptText('mobile_research_planning')});
                heading.className = 'research-heading';
                heading.setAttribute('aria-live', 'polite');
                entry.research = { panel, heading, workers: new Map() };
            }
            return entry.research;
        }

        function renderResearchProgress(entry, msg) {
            const { panel, heading, workers } = researchPanel(entry);
            if (!msg.evidence_target) {
                if (msg.worker === 'Report' && msg.phase === 'reporting' && !entry.research.synthesis) {
                    entry.research.synthesis = activityText(panel, ${scriptText('mobile_research_synthesis')});
                }
                return;
            }
            const id = msg.worker_progress_id;
            let worker = workers.get(id);
            if (!worker) {
                const row = activityText(panel, '');
                row.className = 'research-worker';
                const title = activityText(row, msg.worker + ' · ' + msg.research_task);
                title.className = 'research-task';
                const phase = activityText(row, '');
                phase.className = 'research-phase';
                const bar = activityText(row, '', 'progress');
                bar.setAttribute('aria-label', title.textContent);
                const budget = activityText(row, '');
                budget.className = 'research-budget';
                const detail = activityText(row, '');
                detail.className = 'research-detail';
                worker = { row, phase, bar, budget, detail };
                workers.set(id, worker);
            }
            worker.row.dataset.phase = msg.phase;
            worker.phase.textContent = msg.phase === 'tool' ? toolDisplayName(msg.tool_name) : ({
                queued: ${scriptText('mobile_subagent_queued')},
                thinking: ${scriptText('mobile_subagent_thinking')},
                screening: ${scriptText('mobile_research_screening')},
                retrying: ${scriptText('mobile_research_retry')},
                reporting: ${scriptText('mobile_subagent_reporting')},
                complete: ${scriptText('mobile_subagent_done')},
                failed: ${scriptText('mobile_lite_tool_error')},
            }[msg.phase] || '');
            worker.bar.max = msg.evidence_target;
            worker.bar.value = Math.min(msg.evidence_target, Math.max(0, msg.evidence_tokens));
            worker.budget.textContent = formatMobileText(${scriptText('mobile_research_budget')}, {
                used: worker.bar.value, target: worker.bar.max, percent: Math.floor(100 * worker.bar.value / worker.bar.max),
            });
            worker.detail.textContent = msg.detail || '';
            const done = Array.from(workers.values()).filter(w => w.row.dataset.phase === 'complete').length;
            const label = formatMobileText(${scriptText('mobile_research_count')}, { done, total: workers.size });
            if (heading.textContent !== label) heading.textContent = label;
        }

        function updateSubagentProgress(msg) {
            if (msg.evidence_target || (msg.worker === 'Report' && msg.phase === 'reporting')) {
                const research = pendingToolRows.get(JSON.stringify([msg.agent, 'perform_research']))?.[0];
                if (research) {
                    const follow = isChatFollowing();
                    renderResearchProgress(research, msg);
                    if (follow) chatContainer.scrollTop = chatContainer.scrollHeight;
                    return;
                }
            }
            const queue = pendingToolRows.get(JSON.stringify([msg.agent, 'dispatch_subagent'])) || [];
            let entry = queue.find(row => row.workerProgressRows?.has(msg.worker_progress_id));
            if (!entry && msg.phase === 'queued') {
                entry = queue.find(row => row.workers?.some(worker => !worker.id && worker.name === msg.worker))
                    || queue.find(row => row.workers?.some(worker => !worker.id));
            }
            if (!entry) return;
            let worker = entry.workerProgressRows.get(msg.worker_progress_id);
            if (!worker) {
                worker = entry.workers.find(candidate => !candidate.id && candidate.name === msg.worker)
                    || entry.workers.find(candidate => !candidate.id);
                if (!worker) return;
                worker.id = msg.worker_progress_id;
                entry.workerProgressRows.set(worker.id, worker);
                if (!entry.workerProgress) entry.workerProgress = activityText(entry.output, '');
                worker.row = activityText(entry.workerProgress, '');
            }
            const phase = {
                queued: ${scriptText('mobile_subagent_queued')},
                thinking: ${scriptText('mobile_subagent_thinking')},
                tool: msg.phase === 'tool' ? toolDisplayName(msg.tool_name) : '',
                reporting: ${scriptText('mobile_subagent_reporting')},
                done: ${scriptText('mobile_subagent_done')},
            }[msg.phase];
            if (!phase) return;
            const label = formatMobileText(msg.phase === 'done'
                ? ${scriptText('mobile_subagent_progress_done')} : ${scriptText('mobile_subagent_progress')},
                { worker: msg.worker, phase, remaining: Math.max(0, Math.min(100, Number(msg.remaining) || 0)) });
            worker.row.textContent = label;
            worker.indicator.title = label;
            worker.indicator.setAttribute('aria-label', label);
            if (msg.phase === 'done') {
                worker.indicator.className = 'dispatch-worker-done';
                worker.indicator.textContent = '✓';
            }
        }

        function workerToolProgress(msg) {
            const queue = pendingToolRows.get(JSON.stringify([msg.agent, 'dispatch_subagent']));
            for (const entry of queue || []) {
                if (entry.workerProgressRows?.size) continue;
                if (!entry.workerProgress) {
                    entry.workerProgress = activityText(entry.output, '');
                    entry.workerProgress.setAttribute('role', 'log');
                }
                activityText(entry.workerProgress, ${scriptText('log_subagent_tool')}.replace('%s', msg.tool_name));
            }
        }

        function showTerminalOutput(entry, text, lastLine = '') {
            const follow = isChatFollowing();
            const extracted = extractChatImages(text, true);
            appendChatImages(entry.media, extracted.images);
            entry.output.replaceChildren();
            showToolOutput(entry.output, extracted.text);
            entry.tail.textContent = lastLine || extracted.text.trimEnd().split(/[\\r\\n]+/).pop() || '';
            if (follow) chatContainer.scrollTop = chatContainer.scrollHeight;
        }

        function setToolStatus(entry, state, text, finishedAt) {
            entry.row.dataset.state = state;
            entry.icon.textContent = toolStatusIcons[state];
            entry.status.textContent = text;
            entry.activity.textContent = state === 'success' ? '' : text;
            if (!entry.startedAt) return;
            if (state === 'running' || state === 'waiting') {
                entry.finishedAt = null;
                runningToolTimers.add(entry);
            } else {
                entry.deadline = 0;
                entry.finishedAt = finishedAt || Date.now();
                runningToolTimers.delete(entry);
                updateToolTimer(entry);
            }
            startActivityClock();
        }

        function markToolRunning(entry) {
            setToolStatus(entry, 'running', ${scriptText('mobile_lite_tool_running')});
        }

        function routeTerminalLog(msg) {
            const entry = interactiveTerminalTools.map(name => pendingToolRows.get(JSON.stringify([msg.agent, name]))?.[0]).find(Boolean);
            if (!entry) return false;
            const text = msg.content || '';
            if (/^(?:Running command: |Resuming term_\\d+ |Waiting on term_\\d+ |Sending EOF \\(Ctrl\\+D\\) to term_\\d+)/.test(text)) {
                markToolRunning(entry);
            if (name === 'reindex_memory') {
                entry.reindexBar = activityText(entry.row, '', 'progress');
                entry.reindexBar.className = 'reindex-progress';
                entry.reindexBar.setAttribute('aria-label', ${scriptText('mobile_timer_reindex')});
            }
                return true;
            }
            if (entry.row.dataset.state !== 'running') return false;
            entry.streamText = ((entry.streamText || '') + text + '\\n').slice(-16000);
            showTerminalOutput(entry, entry.streamText);
            return true;
        }

        function toolWaiting(msg) {
            const entry = pendingToolRows.get(JSON.stringify([msg.agent_name, msg.tool_name]))?.[0];
            if (!entry) return;
            setToolStatus(entry, 'waiting', ${scriptText('mobile_lite_tool_approval')});
        }

        function toolDecision(msg, approved) {
            const entry = pendingToolRows.get(JSON.stringify([msg.agent_name, msg.tool_name]))?.[0];
            if (!entry) return;
            if (approved) markToolRunning(entry);
            else setToolStatus(entry, 'error', ${scriptText('mobile_lite_tool_rejected')});
        }

        function terminalResultText(output, paused) {
            if (!paused) return output.replace(/^OUTPUT:\\r?\\n/, '');
            const [, body = ''] = output.split('Intermediate Output:\\n');
            return body.split('\\n\\nAvailable Actions:')[0].split('\\nSECURITY:')[0];
        }

        function receiveWorkspaceDiff(msg) {
            if (msg.type === 'shell_workspace_diff') {
                if (msg.session_id === shellID) showWorkspaceDiff(document.getElementById('terminal-changes'), msg.changes);
                return;
            }
            const entry = pendingToolRows.get(JSON.stringify([msg.agent, msg.tool_name]))?.[0];
            if (entry) {
                const follow = isChatFollowing();
                showWorkspaceDiff(entry.changes, msg.changes, true);
                entry.workspaceChangePaths = new Set((msg.changes || []).map(change => change.path));
                renderTerminalSummaries(entry);
                if (follow) chatContainer.scrollTop = chatContainer.scrollHeight;
            }
        }

        function appendTerminalSummary(msg) {
            const entry = pendingToolRows.get(JSON.stringify([msg.agent, msg.tool_name]))?.[0];
            if (entry) {
                entry.gitChangeSummary = msg.content;
                renderTerminalSummaries(entry);
            }
        }

        function renderTerminalSummaries(entry) {
            entry.changeLog.replaceChildren();
            if (!entry.gitChangeSummary) return;
            for (const line of entry.gitChangeSummary.split('\\n')) {
                const quotedPath = line.match(/^[^"]*("(?:\\\\.|[^"\\\\])*")/)?.[1];
                if (quotedPath && entry.workspaceChangePaths) {
                    try {
                        if (entry.workspaceChangePaths.has(JSON.parse(quotedPath))) continue;
                    } catch (_) {}
                }
                if (!line) continue;
                activityText(entry.changeLog, line).className = 'tool-diff-summary';
                if (quotedPath) {
                    activityText(entry.changeLog, ${scriptText('mobile_lite_diff_content_unavailable')}).className = 'tool-full-only tool-more-lines';
                }
            }
        }

        function renderWorkerReports(parent, raw) {
            let reports;
            try { reports = JSON.parse(raw.replace(/^Error: /, '')); } catch (_) {}
            if (!Array.isArray(reports)) return false;
            for (const report of reports) {
                if (!report?.worker_id) continue;
                const details = activityText(parent, '');
                activityText(details, report.worker_id + (report.error ? ' · ' + ${scriptText('mobile_lite_worker_failed')} : ''), 'strong');
                for (const [label, value] of [
                    [${scriptText('mobile_lite_worker_report')}, report.report || report.error],
                    [${scriptText('mobile_lite_worker_criteria')}, report.stop_criteria_assessment],
                    [${scriptText('mobile_lite_worker_process')}, report.process],
                    [${scriptText('mobile_lite_worker_evidence')}, report.evidence],
                ]) {
                    if (!value) continue;
                    activityText(details, label, 'strong');
                    activityText(details, value, 'pre').className = 'tool-output-full';
                }
            }
            return true;
        }

        function requestFullToolOutput(entry) {
            const result = entry.result;
            if (!result || result.name === 'search_web' || entry.outputRequest ||
                !(result.needsMedia || result.truncated)) return;
            result.session ||= chatSessionID;
            if (!result.session) {
                pendingMediaRows.add(entry);
                return;
            }
            pendingMediaRows.delete(entry);
            const id = String(++toolOutputSequence);
            entry.outputRequest = id;
            toolOutputRequests.set(id, { entry, attempts: 0 });
            pollToolOutput(id);
        }

        function pollToolOutput(id) {
            const request = toolOutputRequests.get(id);
            if (!request) return;
            const { entry } = request;
            if (request.attempts >= 10) {
                toolOutputRequests.delete(id);
                entry.outputRequest = null;
                return;
            }
            request.attempts++;
            const result = entry.result;
            sendToBridge({ action: 'get_tool_output', value: id, session_id: result.session,
                name: result.agent, operation: result.name, text: result.prefix, with_media: true });
        }

        function receiveToolOutput(msg) {
            const request = toolOutputRequests.get(msg.value);
            if (!request) return;
            if (!msg.content) {
                setTimeout(() => pollToolOutput(msg.value), 1200);
                return;
            }
            toolOutputRequests.delete(msg.value);
            const { entry } = request;
            entry.outputRequest = null;
            entry.result.truncated = false;
            entry.result.needsMedia = false;
            entry.result.previewText = msg.preview_text || '';
            renderToolResult(entry, msg.content);
            if (!entry.pdfPath) appendChatImages(entry.media, msg.media || []);
        }

        const youtubePlayers = new Map();
        let youtubeForeground = true;
        let youtubeVisibility;
        let autoplayingYouTube;

        function youtubeLink(parent, label, url) {
            const link = activityText(parent, label, 'a');
            link.href = url;
            link.onclick = event => {
                event.preventDefault();
                window.electronAPI.openExternal(url);
            };
        }

        function unloadYouTubePlayer(state) {
            state.frame?.remove();
            state.frame = null;
            if (autoplayingYouTube === state) autoplayingYouTube = undefined;
        }

        function refreshYouTubePlayer(state) {
            if (!youtubeForeground || document.visibilityState === 'hidden' ||
                (!state.visible && document.fullscreenElement !== state.frame)) {
                unloadYouTubePlayer(state);
                return;
            }
            if (!state.visible || state.frame) return;
            const frame = document.createElement('iframe');
            frame.className = 'tool-youtube-player';
            frame.title = ${scriptText('mobile_lite_tool_label_show_youtube')};
            frame.referrerPolicy = 'strict-origin-when-cross-origin';
            frame.setAttribute('allow', 'autoplay; encrypted-media; fullscreen; picture-in-picture');
            frame.setAttribute('allowfullscreen', '');
            frame.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-forms allow-presentation allow-popups allow-popups-to-escape-sandbox');
            const autoplay = state.autoplay && !autoplayingYouTube;
            state.autoplay = false;
            state.frame = frame;
            if (autoplay) autoplayingYouTube = state;
            frame.src = 'https://www.youtube-nocookie.com/embed/' + state.id + '?playsinline=1&autoplay=' + (autoplay ? '1' : '0');
            state.viewport.appendChild(frame);
        }

        function updateYouTubeVisibility() {
            for (const state of youtubePlayers.values()) {
                if (!youtubeForeground || document.visibilityState === 'hidden') state.autoplay = false;
                refreshYouTubePlayer(state);
            }
        }
        document.addEventListener('visibilitychange', updateYouTubeVisibility);
        window.setYouTubeForeground = active => {
            youtubeForeground = active === true;
            updateYouTubeVisibility();
        };

        function appendYouTubeVideo(entry, id, replay) {
            if (entry.youtubeVideo === id) return;
            entry.youtubeVideo = id;
            const follow = isChatFollowing();
            const watchURL = 'https://www.youtube.com/watch?v=' + id;
            youtubeLink(entry.media, ${scriptText('mobile_lite_tool_youtube_watch')}, watchURL);
            if (canEmbedYouTube && typeof IntersectionObserver === 'function') {
                const viewport = activityText(entry.media, '', 'div');
                viewport.className = 'tool-youtube-viewport';
                const state = { id, viewport, autoplay: !replay, frame: null };
                youtubePlayers.set(viewport, state);
                youtubeVisibility ??= new IntersectionObserver(changes => {
                    for (const { target, intersectionRatio } of changes) {
                        const player = youtubePlayers.get(target);
                        if (!player) continue;
                        player.visible = intersectionRatio > .5 && target.clientWidth >= 200;
                        refreshYouTubePlayer(player);
                    }
                }, { threshold: [0, .51] });
                youtubeVisibility.observe(viewport);
            }
            if (follow) chatContainer.scrollTop = chatContainer.scrollHeight;
        }

        const contractorStates = ${scriptTextMap('mobile_automation_job_')};
        function contractorResult(name, output) {
            if (!name?.startsWith('contractor_')) return null;
            try {
                const result = JSON.parse(output);
                return typeof result.job_id === 'string' && Object.hasOwn(contractorStates, result.state) ? result : null;
            } catch (_) { return null; }
        }

        function contractorOutput(name, output) {
            const result = contractorResult(name, output);
            if (!result) return output;
            const reset = result.usage_limit?.reset_at;
            const limit = reset ? formatMobileText(${scriptText('mobile_automation_rate_limit_resets')},
                { time: new Date(reset).toLocaleString() }) : '';
            const credits = result.usage_limit?.needs_credits ? ${scriptText('mobile_automation_rate_limit_credits')} : '';
            return [contractorStates[result.state] + ' · ' + result.job_id, limit, credits, result.resume_ref,
                result.diagnostic, result.output, result.request?.prompt]
                .filter(item => typeof item === 'string' && item).join('\\n');
        }

        function renderContractorApproval(node, name, args) {
            if (!name?.startsWith('contractor_')) return false;
            const summary = [args.action, args.job_id, args.folder].filter(item => typeof item === 'string' && item).join(' · ');
            if (summary) activityText(node, summary);
            const body = args.request || args.prompt;
            if (typeof body !== 'string') {
                activityText(node, JSON.stringify(Object.fromEntries(Object.entries(args).filter(([key]) => key !== 'approval_view')), null, 2), 'pre');
            } else {
                const details = document.createElement('details');
                details.open = args.approval_view === 'full';
                node.appendChild(details);
                activityText(details, ${scriptText('mobile_automation_approval_details')}, 'summary');
                activityText(details, body, 'pre');
            }
            return true;
        }

        function renderToolResult(entry, output) {
            const { name, paused, truncated, failed, silent } = entry.result;
            if (name === 'search_web') return;
            output = contractorOutput(name, output);
            const file = entry.args.filepath || entry.args.path || '';
            const path = !failed && (toolPDFPath(name, output) || (name === 'read' && /\\.pdf$/i.test(file) ? file : ''));
            if (path) {
                entry.pdfPath = path;
                attachChatPDF(entry.media, path, chatWorkspace, 'pdf', true);
            }
            let streamed = entry.streamText || '';
            if (!failed && (isMobileDisplayTool(name) || isTerminalTool(name))) {
                const shown = new Set();
                const showDisplay = text => text.replace(/\\[Mobile Display: ([a-f0-9]{32}\\.(?:png|jpg|gif|webp|bmp|ico|avif|svg|pdf))\\]/g,
                    (_, id) => {
                        if (!shown.has(id)) {
                            shown.add(id);
                            appendMobileDisplay(entry.media, id, chatWorkspace);
                        }
                        return '';
                    });
                output = showDisplay(output);
                streamed = showDisplay(streamed);
            }
            if (isYouTubeTool(name) && !failed) {
                output = output.replace(/\\[YouTube Video: ([A-Za-z0-9_-]{11})\\]/, (_, id) => {
                    appendYouTubeVideo(entry, id, silent === true);
                    return '';
                });
            }
            const extracted = extractChatImages(output, true);
            if (!entry.pdfPath) appendChatImages(entry.media, extracted.images);
            if (name === 'read' && !failed && !extracted.images.length && imagePath.test(entry.args.filepath || entry.args.path || '')) {
                appendChatImages(entry.media, [entry.args.filepath || entry.args.path]);
            }
            output = extracted.text.replace(/<base64_data_omitted>/g, '');
            entry.output.replaceChildren();
            if (isTerminalTool(name)) {
                const transcript = terminalResultText(output, paused);
                const exit = transcript.trimEnd().match(/(?:^|\\n)EXIT_ERROR:\\s*([^\\n]*)$/);
                const summary = exit ? transcript.slice(0, exit.index) : transcript;
                if (summary || streamed) showTerminalOutput(entry, truncated && streamed ? streamed : summary || streamed,
                    entry.result.previewText || (truncated && entry.livePreview ? entry.livePreview.trimEnd().split(/\\r?\\n/).at(-1) : ''));
                if (exit?.[1]) {
                    const error = formatMobileText(${scriptText('mobile_lite_tool_exit_error')}, { detail: exit[1] });
                    activityText(entry.output, error).className = 'tool-exit-error';
                }
            } else if (!entry.hasEditPreview || failed) {
                const lines = showToolOutput(entry.output, output);
                const previewText = entry.result.previewText || (truncated && entry.livePreview);
                const latest = previewText ? previewText.trimEnd().split(/\\r?\\n/) : lines;
                entry.tail.textContent = latest?.slice(name === 'background_terminal_job' ? -1 : -3).join('\\n') || '';
                if (name === 'dispatch_subagent') {
                    const reports = activityText(entry.output, '');
                    if (renderWorkerReports(reports, output)) {
                        entry.output.querySelector('.tool-output-full')?.remove();
                        reports.className = 'tool-full-only tool-worker-reports';
                    } else reports.remove();
                }
            }
        }

        function searchOutcome(failed) {
            return failed ? ${scriptText('mobile_search_failed')} : ${scriptText('mobile_search_successful')};
        }

        function finishSearchRow(entry, failed, finishedAt) {
            const message = searchOutcome(failed);
            entry.result = { name: "search_web" };
            setToolStatus(entry, failed ? 'error' : 'success', '', finishedAt);
            entry.tail.textContent = '';
            entry.output.className = 'tool-search-outcome';
            entry.output.textContent = message;
        }

        function finishToolRow(msg) {
            const name = msg.tool_name;
            const key = JSON.stringify([msg.agent, name]);
            const queue = pendingToolRows.get(key);
            const entry = queue?.shift() || makeToolRow(msg);
            if (!queue?.length) pendingToolRows.delete(key);
            const turn = responseTurns.get(msg.agent);
            if (turn && !msg.silent && entry.startedAt) {
                turn.count++;
                turn.toolTime += Math.max(0, (msg.finished_at || Date.now()) - entry.startedAt);
            }
            entry.reindexBar?.remove();
            if (name === 'search_web') {
                // Older replay fixtures and live events may still carry a raw summary.
                const failed = msg.search_failed === true || msg.type === 'tool_error' ||
                    /^(?:Search failed:|Error[: ])/.test((msg.summary || '').trimStart());
                finishSearchRow(entry, failed, msg.finished_at);
                collectCompletedTool(entry);
                return;
            }
            const output = msg.reindex
                ? formatMobileText(msg.type !== 'tool_error' ? ${scriptText('mobile_timer_reindex_progress')}
                    : msg.canceled ? ${scriptText('mobile_timer_reindex_stopped')} : ${scriptText('mobile_reindex_failed')}, msg.reindex)
                : msg.summary || '';
            const failed = msg.type === 'tool_error' || contractorResult(name, output)?.state === 'rate_limited' ||
                /^(?:Error[: ]|MCP Error:|MCP Tool Execution Failed:)/.test(output) ||
                (isTerminalTool(name) && /(?:^|\\n)EXIT_ERROR:[^\\n]*$/.test(output.trimEnd()));
            const rejected = output.includes('was rejected by the user');
            const paused = isTerminalTool(name) && output.startsWith('[TERMINAL PAUSED');
            setToolStatus(entry, failed || rejected ? 'error' : paused ? 'paused' : 'success',
                rejected ? ${scriptText('mobile_lite_tool_rejected')} : failed ? ${scriptText('mobile_lite_tool_error')} :
                paused ? ${scriptText('mobile_lite_tool_paused')} : ${scriptText('mobile_done')}, msg.finished_at);
            const sessionID = isTerminalTool(name) && output.match(/^Session ID:\\s*(term_\\d+)\\s*$/m)?.[1];
            if (sessionID && !msg.silent) agentShellRows.set(sessionID, entry.row);
            if (failed || rejected) entry.diff.replaceChildren();
            const bytes = !msg.silent && output.endsWith('...') ? new TextEncoder().encode(output).length : 0;
            // A UTF-8 character split at Fedlite's cutoff may become a replacement character.
            const truncated = bytes >= 4003 && bytes <= 4005;
            const needsMedia = !msg.silent && (output.includes('<data_transmitted>') || output.includes('<base64_data_omitted>') ||
                (truncated && (name === 'read' || name === 'fetch_url' || name.startsWith('mcp'))));
            entry.result = { name, paused, failed: failed || rejected, agent: msg.agent, session: chatSessionID, truncated, needsMedia, silent: msg.silent,
                prefix: truncated ? output.slice(0, -3).replace(/\uFFFD$/, '') : output };
            renderToolResult(entry, output);
            requestFullToolOutput(entry);
            collectCompletedTool(entry);
        }

        function clearPendingToolRows(agent) {
            for (const [key, queue] of pendingToolRows) {
                if (JSON.parse(key)[0] !== agent) continue;
                for (const entry of queue) {
                    if (entry.name === 'search_web') finishSearchRow(entry, true);
                    else setToolStatus(entry, 'interrupted', ${scriptText('mobile_lite_tool_interrupted')});
                }
                pendingToolRows.delete(key);
            }
        }

        const terminalPrompts = new Map();
        function showTerminalPrompt(msg) {
            const fallback = agentShellRows.get(msg.session_id);
            const entry = interactiveTerminalTools.slice(1).map(name => pendingToolRows.get(JSON.stringify([msg.agent, name]))?.[0]).find(Boolean);
            const active = (fallback && toolRowEntries.get(fallback)) || entry || makeToolRow({
                ...msg, tool_name: 'resume_terminal_command', arguments: { session_id: msg.session_id, command: msg.command },
            });
            setToolStatus(active, 'waiting', ${scriptText('mobile_lite_terminal_waiting')});
            const card = active.row;
            agentShellRows.set(msg.session_id, card);
            const form = document.createElement('form');
            form.className = 'terminal-prompt';
            activityText(form, msg.session_id + ' · ' + ${scriptText('mobile_lite_terminal_waiting')}, 'strong');
            if (msg.prompt) activityText(form, msg.prompt, 'pre');
            const input = document.createElement('input');
            input.className = 'form-control';
            input.type = msg.secret ? 'password' : 'text';
            input.autocomplete = 'off';
            input.setAttribute('aria-label', ${scriptText('mobile_lite_submit_terminal')});
            form.appendChild(input);
            const controls = document.createElement('div');
            for (const [operation, label] of [
                ['input', ${scriptText('mobile_lite_submit_terminal')}],
                ['delegate', ${scriptText('mobile_lite_terminal_delegate')}],
                ['abort', ${scriptText('mobile_cancel')}],
            ]) {
                const button = activityText(controls, label, 'button');
                button.type = operation === 'input' ? 'submit' : 'button';
                button.className = 'modal-btn btn-secondary';
                if (operation !== 'input') button.onclick = () => answer(operation);
            }
            form.appendChild(controls);
            form.onsubmit = event => { event.preventDefault(); answer('input'); };
            function answer(operation) {
                if (!terminalPrompts.has(msg.call_id)) return;
                const response = operation === 'input' ? input.value : '';
                sendToBridge({ action: 'tool_response', call_id: msg.call_id, approved: operation !== 'abort', operation, response });
                if (operation === 'input') markToolRunning(active);
                cancelTerminalPrompt(msg.call_id);
            }
            terminalPrompts.set(msg.call_id, form);
            card.appendChild(form);
            form.scrollIntoView({ block: 'nearest' });
        }

        function cancelTerminalPrompt(id) {
            terminalPrompts.get(id)?.remove();
            terminalPrompts.delete(id);
        }

        function clearLiteActivity() {
            activeThinking.clear();
            thinkingRows.clear();
            thinkingExpanded = false;
            deliverySlots.clear();
            responseTurns.clear();
            youtubeVisibility?.disconnect();
            for (const state of youtubePlayers.values()) unloadYouTubePlayer(state);
            youtubePlayers.clear();
            hideTerminal();
            for (const row of chatContainer.querySelectorAll('.tool-activity')) {
                toolRowEntries.get(row)?.scrollAnimation?.cancel();
            }
            toolParamVisibility?.disconnect();
            toolParamResize?.disconnect();
            for (const form of terminalPrompts.values()) form.remove();
            terminalPrompts.clear();
            pendingToolRows.clear();
            agentShellRows.clear();
            toolOutputRequests.clear();
            pendingMediaRows.clear();
            runningToolTimers.clear();
            providerCountdowns.clear();
            providerTimers.replaceChildren();
            providerTimers.hidden = true;
            refreshActivityClock();
            renderTurnQueue({});
            chatSessionID = '';
        }

`;
