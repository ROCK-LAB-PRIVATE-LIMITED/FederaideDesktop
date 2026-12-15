import { scriptText, scriptTextMap } from './uiText.mjs';

export const innerLifeView = () => `
        const innerLife = document.getElementById('inner-life-modal');
        const innerLifeAgent = document.getElementById('inner-life-agent');
        const innerLifeBody = document.getElementById('inner-life-body');
        const innerLifeRefresh = document.getElementById('inner-life-refresh');
        let innerLifeTarget = '';
        const headerMood = document.getElementById('header-mood');
        const headerMoodLabel = document.getElementById('header-mood-label');
        const headerAffectBadge = document.getElementById('header-affect-badge');
        const affectBadgeLabels = { yearning: ${scriptText('release_ready')}, afterglow: ${scriptText('release_afterglow')} };
        const headerMoodsByAgent = new Map();
        let headerMoodRequest = 0;
        let headerAfterglowRefresh = 0;
        let headerMoodTeam = '';
        function updateHeaderMoodTeam(team) {
            if (!team || team === headerMoodTeam) return;
            headerMoodTeam = team;
            headerMoodsByAgent.clear();
            refreshHeaderMood();
        }
        headerMood.onclick = () => openInnerLife(activeAgentName);

        function updateHeaderMood() {
            const { mood = '', badge } = headerMoodsByAgent.get(activeAgentName) || {};
            const badgeLabel = affectBadgeLabels[badge] || '';
            headerMood.hidden = isNoMemorySession || workingAgentsMap.size > 0 || (!mood && !badgeLabel);
            headerMoodLabel.textContent = mood;
            headerAffectBadge.hidden = headerMood.hidden || !badgeLabel;
            headerAffectBadge.textContent = badgeLabel;
            headerMood.title = [mood, badgeLabel].filter(Boolean).join(' · ');

            // Ask Fedlite to recheck afterglow while idle so it clears without a new turn.
            clearTimeout(headerAfterglowRefresh);
            if (!headerAffectBadge.hidden && badge === 'afterglow') {
                headerAfterglowRefresh = setTimeout(refreshHeaderMood, 5000);
            }
        }

        function refreshHeaderMood() {
            updateHeaderMood();
            clearTimeout(headerMoodRequest);
            if (!isNoMemorySession && cachedAgents.some(agent => agent.name === activeAgentName)) {
                headerMoodRequest = setTimeout(() => sendToBridge({
                    action: 'get_inner_life', name: activeAgentName, value: 'header_mood',
                }), 150);
            }
        }

        function openInnerLife(name) {
            if (!cachedAgents.length) {
                showOnboardingModal();
                return;
            }
            innerLifeAgent.replaceChildren();
            for (const agent of cachedAgents) innerLifeAgent.add(new Option(agent.name, agent.name));
            innerLifeAgent.value = name || activeAgentName;
            if (!innerLifeAgent.value) innerLifeAgent.selectedIndex = 0;
            innerLife.style.display = 'flex';
            innerLifeTarget = '';
            refreshInnerLife(true);
        }

        function refreshInnerLife(showLoading = false) {
            if (showLoading) innerLifeBody.textContent = ${scriptText('mobile_lite_inner_loading')};
            sendToBridge({ action: 'get_inner_life', name: innerLifeAgent.value, value: showLoading ? 'inspector_refresh' : '' });
        }

        innerLifeAgent.onchange = () => {
            innerLifeTarget = '';
            refreshInnerLife(true);
        };
        innerLifeRefresh.onclick = () => refreshInnerLife(true);
        document.getElementById('inner-life-edit').onclick = () => {
            closeModals();
            openAgentConfig(innerLifeAgent.value);
        };

        function makeInnerLifeSection(title, parent) {
            const section = document.createElement('section');
            section.className = 'affect-section';
            activityText(section, title, 'h3');
            parent.appendChild(section);
            return section;
        }

        const affectNumber = new Intl.NumberFormat(document.documentElement.lang, {
            minimumFractionDigits: 2, maximumFractionDigits: 2,
        });

        function renderAffectAxes(parent, axes) {
            for (const axis of axes || []) {
                const row = document.createElement('details');
                row.className = 'affect-axis';
                const summary = document.createElement('summary');
                const label = affectAxisLabels[axis.id] || axis.label;
                activityText(summary, label, 'span').className = 'axis-label';
                const meter = document.createElement('meter');
                meter.min = axis.min;
                meter.max = axis.max;
                meter.value = axis.value;
                meter.setAttribute('aria-label', label);
                summary.appendChild(meter);
                activityText(summary, affectNumber.format(axis.value), 'span').className = 'axis-value';
                row.appendChild(summary);
                if (axis.anchor) {
                    const key = axis.anchor.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
                    activityText(row, affectAnchors[key] || axis.anchor, 'p');
                }
                parent.appendChild(row);
            }
        }

        const moodWords = ${scriptTextMap('mood_')};
        const affectAxisLabels = ${scriptTextMap('mobile_lite_affect_axis_')};
        const affectAnchors = ${scriptTextMap('mobile_lite_affect_anchor_')};
        const desireStatuses = ${scriptTextMap('mobile_lite_desire_status_')};
        const sentimentCategories = ${scriptTextMap('mobile_lite_sentiment_category_')};
        const emotionTones = {
            subtle: ${scriptText('mobile_lite_subtle')}, balanced: ${scriptText('mobile_lite_balanced')},
            expressive: ${scriptText('mobile_lite_expressive')},
        };

        function localMoodLabel(data) {
            return (data.mood_label || '').split(' & ').map(mood => {
                const axis = [...(data.weather || []), ...(data.dormant || [])]
                    .find(item => item.label.toLowerCase() === mood);
                return moodWords[mood] || affectAxisLabels[axis?.id] || mood;
            }).join(moodWords.join);
        }

        function renderInnerLife(data) {
            const mood = data.enabled ? localMoodLabel(data) : '';
            let badge;
            if (data.enabled && !data.is_nomem) {
                if (data.yearning === true) badge = 'yearning';
                else if (data.afterglow === true) badge = 'afterglow';
            }
            headerMoodsByAgent.set(data.agent_name, { mood, badge });
            updateHeaderMood();
            if (data.agent_name !== innerLifeAgent.value || innerLife.style.display !== 'flex') return;
            const previousScroll = innerLifeBody.scrollTop;
            innerLifeBody.replaceChildren();
            if (!data.enabled) {
                activityText(innerLifeBody, data.is_nomem ? ${scriptText('mobile_lite_inner_nomem')} :
                    ${scriptText('mobile_lite_emotions_disabled')}, 'p').className = 'affect-empty';
                return;
            }
            const overview = document.createElement('section');
            overview.className = 'affect-overview';
            if (/^#[a-f0-9]{6}$/i.test(data.color)) overview.style.setProperty('--affect-color', data.color);
            activityText(overview, mood, 'h3');
            activityText(overview, formatMobileText(${scriptText('mobile_lite_inner_profile')}, {
                salience: affectNumber.format(data.salience), tone: emotionTones[data.expressiveness] || data.expressiveness,
                sensitivity: affectNumber.format(data.sensitivity), resilience: affectNumber.format(data.resilience),
            }), 'p');
            if (data.carryover) activityText(overview, data.carryover, 'p');
            innerLifeBody.appendChild(overview);

            const weather = makeInnerLifeSection(${scriptText('mobile_lite_inner_weather')}, innerLifeBody);
            if (data.weather?.length) renderAffectAxes(weather, data.weather);
            else activityText(weather, ${scriptText('mobile_lite_inner_quiet')}, 'p');
            if (data.dormant?.length) {
                const dormant = document.createElement('details');
                dormant.className = 'affect-dormant';
                activityText(dormant, formatMobileText(${scriptText('mobile_lite_inner_dormant')}, {
                    count: data.dormant.length,
                }), 'summary');
                renderAffectAxes(dormant, data.dormant);
                weather.appendChild(dormant);
            }

            if (data.drives?.length) {
                renderAffectAxes(makeInnerLifeSection(${scriptText('mobile_lite_drives')}, innerLifeBody), data.drives);
            }
            if (data.relationships?.some(relation => relation.axes.length)) {
                const section = makeInnerLifeSection(${scriptText('mobile_lite_relationships')}, innerLifeBody);
                const select = document.createElement('select');
                select.className = 'form-control';
                select.setAttribute('aria-label', ${scriptText('mobile_lite_relationships')});
                for (const relation of data.relationships) {
                    if (relation.axes.length) {
                        select.add(new Option(relation.is_user ? displayUserName() : relation.name, relation.name));
                    }
                }
                if (Array.from(select.options).some(option => option.value === innerLifeTarget)) {
                    select.value = innerLifeTarget;
                } else {
                    const user = data.relationships.find(relation => relation.is_user && relation.axes.length);
                    if (user) select.value = user.name;
                }
                const axesPanel = document.createElement('div');
                select.onchange = () => {
                    innerLifeTarget = select.value;
                    axesPanel.replaceChildren();
                    const relation = data.relationships.find(item => item.name === innerLifeTarget);
                    renderAffectAxes(axesPanel, relation?.axes);
                };
                section.append(select, axesPanel);
                select.onchange();
            }

            for (const [title, items, empty, kind] of [
                [${scriptText('mobile_lite_desires')}, data.desires, ${scriptText('mobile_lite_inner_no_desires')}, 'desire'],
                [${scriptText('mobile_lite_sentiments')}, data.sentiments, ${scriptText('mobile_lite_inner_no_sentiments')}, 'sentiment'],
            ]) {
                const section = makeInnerLifeSection(title, innerLifeBody);
                if (!items?.length) activityText(section, empty, 'p');
                for (const item of items || []) {
                    const article = document.createElement('article');
                    article.className = 'affect-record';
                    activityText(article, item.content, 'p');
                    const meta = kind === 'desire'
                        ? [desireStatuses[item.status] || item.status, affectAxisLabels[item.linked_drive] || item.linked_drive]
                        : [sentimentCategories[item.category] || item.category, item.target, item.subject];
                    if (meta.some(Boolean)) activityText(article, meta.filter(Boolean).join(' · '), 'small');
                    section.appendChild(article);
                }
            }
            innerLifeBody.scrollTop = previousScroll;
        }
`;
