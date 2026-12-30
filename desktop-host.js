const { app, BrowserWindow, clipboard, dialog, ipcMain, Notification, protocol, shell, session } = require('electron');
const { basename, dirname, join, posix } = require('node:path');
const { Readable } = require('node:stream');
const { createWriteStream } = require('node:fs');
const { mkdtemp, rename, rm } = require('node:fs/promises');
const { pipeline } = require('node:stream/promises');
const { once } = require('node:events');
const { randomUUID } = require('node:crypto');
const { createInterface } = require('node:readline');
const { connectBridge } = require('./desktop-transport');
const { createWhisper, modelFor, guestOutput } = require('./desktop-whisper');
const { createVoicePanel, voiceURL, voicePreferences } = require('./desktop-voice');

const scheme = 'federaide';
const origin = scheme + '://app';
const chatURL = origin + '/chat';
const startupURL = origin + '/startup';
const formURL = scheme + '://secure/form';
const displayURL = 'http://127.0.0.1:6080/vnc.html?autoconnect=true&resize=scale';
const youtubeEmbed = /^https:\/\/www\.youtube-nocookie\.com\/embed\/[A-Za-z0-9_-]{11}(?:\?|$)/;
const isSameFrame = (event, window, url) => !window.isDestroyed() && event.sender === window.webContents &&
    event.senderFrame === window.webContents.mainFrame && event.senderFrame?.url === url;
const escape = value => String(value ?? '').replace(/[&<>"']/g, ch => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[ch]);

function external(url) {
    if (typeof url !== 'string') return;
    try {
        if (['https:', 'http:', 'mailto:'].includes(new URL(url).protocol)) void shell.openExternal(url).catch(() => {});
    } catch (_) {}
}

function blockNavigation(window, allowYouTube = false) {
    window.webContents.setWindowOpenHandler(({ url, referrer }) => {
        if (allowYouTube && youtubeEmbed.test(referrer?.url) && /^https:\/\//i.test(url)) external(url);
        return { action: 'deny' };
    });
    window.webContents.on('will-navigate', event => event.preventDefault());
    const guardFrame = event => {
        if (allowYouTube && event.isMainFrame === false && window.webContents.getURL() === chatURL) {
            if (youtubeEmbed.test(event.url)) return;
            for (let parent = event.frame?.parent; parent && parent !== window.webContents.mainFrame; parent = parent.parent) {
                if (youtubeEmbed.test(parent.url) && /^https:\/\//i.test(event.url)) return;
            }
        }
        event.preventDefault();
    };
    window.webContents.on('will-frame-navigate', guardFrame);
    if (allowYouTube) window.webContents.on('will-redirect', guardFrame);
}

function formField(field) {
    const name = escape(field.name);
    const value = escape(field.value);
    let control;
    if (field.options) {
        control = '<select name="' + name + '">' + field.options.map(([id, label]) =>
            '<option value="' + escape(id) + '"' + (id === field.value ? ' selected' : '') + '>' + escape(label) + '</option>').join('') + '</select>';
    } else if (field.multiline) {
        control = '<textarea rows="' + (field.rows || 8) + '" name="' + name + '"' +
            (field.maxLength ? ' maxlength="' + field.maxLength + '"' : '') + '>' + value + '</textarea>';
    } else {
        const flags = (field.required ? ' required' : '') + (field.checked ? ' checked' : '');
        control = '<input name="' + name + '" type="' + (field.type || 'text') + '" value="' + value +
            '" placeholder="' + escape(field.placeholder) + '"' + flags + ' autocomplete="off">';
    }
    return '<label>' + escape(field.label) + control + '</label>';
}

async function attachDesktop(window, sandbox) {
    const [{ createClientHTML }, { startupHTML }, { uiText: t, setUILanguage },
        { requestForWebView, webEvents, bridgeError, isManagedSecretsAction, scheduleAuthorization, PROTOCOL_VERSION }, { fetchGoogleFontFamilies }] = await Promise.all(
        ['web', 'startupView', 'uiText', 'liteBridge', 'googleFonts'].map(name => import('./desktop-ui/' + name + '.mjs')));
    const send = message => {
        if (!window.isDestroyed() && window.webContents.getURL() === chatURL) {
            window.webContents.send('desktop:bridge-event', message);
        }
    };
    let transport;
    let password;
    let booted = false;
    let form;
    let secretsOpen = false;
    let palette = {};
    let latestStatus;
    let voiceEnabled = false;
    let voiceConfig;
    let recording;
    let transcribing;
    let localModel;
    let voiceAgent;
    let playbackEpoch = 0;
    let paragraphPlayback = Promise.resolve();
    const cache = '/home/federate/.cache/federaide-desktop';
    const whisper = createWhisper(sandbox);
    const preferences = voicePreferences(app.getPath('userData'));
    const voicePanel = createVoicePanel({
        window, sandbox, t, escape, formField, call: (message, options) => call(message, options),
        write: message => { if (password) write(message); }, context: () => latestStatus, blockNavigation, isSameFrame,
        cache, whisper, preferences, external, changed: refreshVoice, audio: guestAudio, stopAudio: stopSpeech,
    });
    let backendReady = false;
    let bootStatus = '';
    let coldChat;
    let startupTimer;
    let fontRequest;
    let displayWindow;
    let displayWatcher;
    const errorNotice = code => send({ type: 'notice', content: bridgeError(code) });
    const call = (message, options) => transport.request(message, password, options);
    const write = message => transport.send(message, password);
    const renderVoiceState = (extra = {}) => {
        const speaking = Object.entries(voiceConfig?.speech || {}).filter(([, p]) => p.provider && !p.disabled).map(([name]) => name);
        const dictating = Object.entries(voiceConfig?.dictation || {}).filter(([, p]) => ['voxfederaide', 'elevenlabs'].includes(p.provider)).map(([name]) => name);
        const capturing = !!recording?.started && !recording.released;
        send({ type: 'voice_state', speech: voiceEnabled ? speaking : [],
            dictation: voiceEnabled && voiceAgent === latestStatus?.active_agent && (!!localModel || dictating.includes(voiceAgent)),
            recording: capturing, capture_id: capturing ? recording.id : '',
            text: capturing ? t('mobile_voice_recording_now') : '', ...extra });
    };

    protocol.handle(scheme, request => {
        const html = request.url === startupURL ? startupHTML.replace('</main>', '<p id="desktop-startup-status" role="status"></p></main>') :
            request.url === chatURL && password ? createClientHTML(app.getVersion()) :
            request.url === formURL ? form?.html : request.url === voiceURL && voicePanel.html;
        return html ? new Response(html, { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'Content-Security-Policy': "frame-ancestors 'none'" } }) :
            new Response(null, { status: 404 });
    });
    blockNavigation(window, true);
    session.defaultSession.webRequest.onBeforeSendHeaders({ urls: ['https://www.youtube-nocookie.com/embed/*'] }, (details, complete) => {
        const { requestHeaders } = details;
        if (!window.isDestroyed() && details.webContentsId === window.webContents.id && details.resourceType === 'subFrame' &&
            window.webContents.getURL() === chatURL && youtubeEmbed.test(details.url)) {
            for (const name of Object.keys(requestHeaders)) {
                if (name.toLowerCase() === 'referer') delete requestHeaders[name];
            }
            requestHeaders.Referer = 'https://com.federaide.desktop/';
        }
        complete({ requestHeaders });
    });
    window.webContents.on('did-finish-load', () => {
        if (window.webContents.getURL() !== chatURL || !password) return;
        // The launch page only receives status during boot. Never revisit it via Back.
        window.webContents.navigationHistory.clear();
        watchDisplay();
        if (coldChat) {
            const chat = coldChat;
            coldChat = undefined;
            void handleBridge(chat).catch(() => errorNotice());
        } else {
            write({ action: 'get_current_chat' });
        }
    });
    window.on('closed', () => {
        clearTimeout(startupTimer);
        cancelDictation();
        voicePanel.close();
        displayWatcher?.kill();
    });
    const permitMic = (contents, permission, requestingOrigin) => !window.isDestroyed() && contents === window.webContents && requestingOrigin?.replace(/\/$/, '') === origin && contents.getURL() === chatURL && voiceEnabled && !!recording && permission === 'media';
    session.defaultSession.setPermissionCheckHandler((contents, permission, requestingOrigin, details) =>
        permitMic(contents, permission, requestingOrigin) && details.mediaType === 'audio');
    session.defaultSession.setPermissionRequestHandler((contents, permission, complete, details) =>
        complete(permitMic(contents, permission, details.securityOrigin || origin) &&
            details.mediaTypes?.length === 1 && details.mediaTypes[0] === 'audio'));

    function showForm(title, fields, { buttons = [[t('mobile_ide_save'), 'save']], notice = '', height = 395, purpose } = {}) {
        if (form || window.isDestroyed()) return Promise.resolve(null);
        const modal = new BrowserWindow({
            parent: window, modal: true, show: false, width: 510, height,
            backgroundColor: palette.surface || '#22242b', autoHideMenuBar: true,
            webPreferences: { preload: join(__dirname, 'desktop-form-preload.js'), sandbox: true, contextIsolation: true, nodeIntegration: false },
        });
        const submit = (label, value) => '<button type="submit" value="' + value + '"' +
            (['cancel', 'reset'].includes(value) ? ' formnovalidate' : '') + '>' + escape(label) + '</button>';
        const color = (key, fallback) => palette[key] || fallback;
        const html = '<!doctype html><html><head><meta charset="utf-8">' +
            '<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'; form-action \'none\'; base-uri \'none\'">' +
            '<title>' + escape(title) + '</title><style>' +
            'body{margin:0;padding:24px;font:15px system-ui;background:' + color('surface', '#22242b') + ';color:' + color('fg', '#f3f3f3') +
            '}h1{font-size:21px;margin:0 0 18px}p{line-height:1.4;white-space:pre-wrap;overflow-wrap:anywhere}label{display:block;margin:0 0 12px}input,textarea,select,button{font:inherit;' +
            'box-sizing:border-box;border:1px solid ' + color('border', '#858892') + ';border-radius:6px;background:' + color('card', '#30323a') +
            ';color:inherit;padding:8px}input:not([type=checkbox]),textarea,select{display:block;width:100%;margin-top:5px}input[type=checkbox]{margin-left:10px}' +
            'footer{display:flex;justify-content:flex-end;gap:8px;flex-wrap:wrap;margin-top:16px}</style></head><body><h1>' + escape(title) +
            '</h1>' + (notice ? '<p role="status">' + escape(notice) + '</p>' : '') + '<form>' + fields.map(formField).join('') + '<footer>' +
            buttons.map(([label, value]) => submit(label, value)).join('') + submit(t('mobile_close'), 'cancel') + '</footer></form></body></html>';
        form = { modal, html, purpose };
        blockNavigation(modal);
        return new Promise(resolve => {
            let result;
            const onSubmit = (event, data) => {
                if (!isSameFrame(event, modal, formURL)) return;
                result = data;
                modal.close();
            };
            ipcMain.on('desktop:form-submit', onSubmit);
            modal.on('closed', () => {
                ipcMain.removeListener('desktop:form-submit', onSubmit);
                form = null;
                resolve(result || null);
            });
            modal.once('ready-to-show', () => modal.show());
            modal.loadURL(formURL).catch(() => modal.close());
        });
    }

    async function unlock(setup) {
        let notice = '';
        let reset = false;
        while (!window.isDestroyed() && backendReady) {
            const form = await showForm(t(setup || reset ? 'mobile_lite_set_password' : 'mobile_keyring_locked'), [
                { name: 'password', label: t('mobile_master_password'), type: 'password', required: true },
            ], {
                height: 300, notice, buttons: [
                    [t(setup || reset ? 'mobile_ide_save' : 'mobile_unlock'), 'save'],
                    ...(!setup && !reset ? [[t('mobile_reset_keyring'), 'reset']] : []),
                ],
            });
            if (!form) { if (!window.isDestroyed()) window.close(); return; }
            if (form.operation === 'reset') {
                const result = await dialog.showMessageBox(window, {
                    type: 'warning', message: t('mobile_reset_keyring_warning'),
                    buttons: [t('mobile_close'), t('mobile_reset_keyring')], defaultId: 0, cancelId: 0,
                });
                reset = result.response === 1;
                continue;
            }
            const candidate = form.values.password;
            if (!candidate) continue;
            const result = await transport.request({
                action: reset ? 'keyring_reset' : setup ? 'keyring_initialize' : 'keyring_unlock', approved: reset,
            }, candidate);
            if (result?.ok) {
                password = candidate;
                latestStatus = result.status;
                if (!setup && !reset) coldChat = await call({ action: 'keyring_unlock', operation: 'resume' });
                await window.loadURL(chatURL);
                return;
            }
            notice = bridgeError(result?.code || 'authentication_failed');
        }
    }

    async function exportGuestFile(guestPath, filename) {
        if (typeof guestPath !== 'string' || !posix.isAbsolute(guestPath)) return false;
        const target = await dialog.showSaveDialog(window, { defaultPath: basename(filename || guestPath) });
        if (target.canceled || !target.filePath) return true;
        const temp = await mkdtemp(join(dirname(target.filePath), '.federaide-export-'));
        try {
            const output = join(temp, 'download');
            const child = sandbox.guest([sandbox.container, 'cat', '--', guestPath], ['ignore', 'pipe', 'ignore']);
            const status = once(child, 'close').then(([code]) => { if (code !== 0) throw new Error('Export failed'); });
            await Promise.all([pipeline(child.stdout, createWriteStream(output, { mode: 0o600 })), status]);
            await rename(output, target.filePath);
            return true;
        } catch (_) { return false; }
        finally { await rm(temp, { recursive: true, force: true }); }
    }

    async function handleBridge(message) {
        if (message.type === 'ready' && !booted) {
            booted = true;
            clearTimeout(startupTimer);
            if (message.protocol !== PROTOCOL_VERSION) {
                await dialog.showMessageBox(window, { type: 'error', message: t('mobile_lite_action_failed') });
                window.close();
                return;
            }
            backendReady = true;
            setUILanguage(message.ui_language);
            await unlock(message.needs_password_setup);
            return;
        }
        if (!password) return;
        if (message.status && typeof message.status === 'object') {
            const newTeam = latestStatus?.team && message.status.team !== latestStatus.team;
            const newChat = latestStatus?.session_id && message.status.session_id !== latestStatus.session_id;
            const newAgent = latestStatus?.active_agent !== message.status.active_agent;
            if (newTeam || newChat || newAgent) cancelDictation();
            if (newTeam || newAgent) {
                voiceAgent = undefined;
                localModel = null;
                if (newTeam) voiceConfig = undefined;
            }
            if (newTeam && ['secrets', 'schedule'].includes(form?.purpose)) form.modal.close();
            if (newTeam || newChat) {
                stopSpeech();
                voicePanel.close();
            }
            latestStatus = message.status;
            if (voiceEnabled && (newTeam || newAgent || !voiceConfig)) {
                renderVoiceState();
                void refreshVoice().catch(() => {});
            }
        }
        if (message.type === 'oauth_prompt') external(message.url);
        if (message.type === 'voice_reply') {
            const profile = voiceConfig?.speech?.[message.agent];
            if (profile?.auto && !profile.sentences) void speak({ agent: message.agent, text: message.content }, 'auto').catch(() => {});
            return;
        }
        if (message.type === 'voice_paragraphs') {
            const profile = voiceConfig?.speech?.[message.agent];
            if (profile?.auto && profile.sentences && Array.isArray(message.paragraphs)) {
                queueParagraphs(message.agent, message.paragraphs);
            }
            return;
        }
        if (message.type === 'response' && message.status && voiceEnabled) renderVoiceState();
        const backgroundNotice = message.type === 'background_notice' && message.team === latestStatus?.team;
        if (!window.isDestroyed() && (message.type === 'ai_end' || backgroundNotice) &&
            (!window.isFocused() || window.isMinimized()) && Notification.isSupported()) {
            const body = backgroundNotice ? t(message.state === 'waiting' ? 'mobile_background_needs_attention' : 'mobile_background_finished') :
                t('mobile_new_response_ready');
            const notification = new Notification({ title: message.agent, body });
            notification.on('click', () => {
                window.restore();
                window.focus();
                if (backgroundNotice) send({ ...message, type: 'background_open' });
            });
            notification.show();
        }
        if (message.type === 'response') {
            if (message.ok && ['get_global_settings', 'set_ui_language'].includes(message.action) &&
                setUILanguage(message.data?.ui_language)) {
                await window.loadURL(chatURL);
                return;
            }
            if (message.share_path || message.action === 'ide_share' || message.action === 'prepare_share') {
                const path = message.share_path || (message.ok && message.path);
                if (path) {
                    const ok = await exportGuestFile(path, message.filename);
                    send({ type: message.action === 'chat_media' ? 'chat_media_data' : 'ide_response', value: message.value, ok });
                    return;
                }
            }
        }
        webEvents(message).forEach(send);
    }

    async function embeddingKey() {
        const status = await call({ action: 'get_embedding_key_status' });
        if (!status?.ok) return errorNotice(status?.code);
        const form = await showForm(t('mobile_voice_key'), [
            { name: 'key', label: t('mobile_voice_key'), type: 'password', placeholder: status.has_key ? '••••••••' : '' },
        ]);
        if (form) webEvents(await call({ action: 'save_embedding_key', text: form.values.key })).forEach(send);
    }


    async function manageSecrets() {
        if (secretsOpen || form || window.isDestroyed()) return;
        secretsOpen = true;
        const options = { purpose: 'secrets' };
        const title = t('mobile_secrets_title');
        const notice = content => send({ type: 'notice', content });
        try {
            let result = await call({ action: 'managed_secrets_list' });
            if (!result?.ok) return notice(bridgeError(result?.code || 'managed_secrets_failed'));
            const team = result.team;
            const current = () => !window.isDestroyed() && latestStatus?.team === team;
            let feedback = '';
            while (current()) {
                const names = result.names || [];
                const choice = await showForm(title, [{
                    name: 'name', label: t('mobile_secrets_mnemonic'),
                    options: [['', t('mobile_secrets_new')], ...names.map(name => [name, '%' + name + '%   ••••••••'])],
                }], { ...options, notice: feedback || t('mobile_secrets_hint'), height: 375, buttons: [
                    [t('mobile_secrets_continue'), 'choose'],
                    ...(names.length ? [[t('mobile_secrets_purge'), 'purge']] : []),
                ] });
                if (!choice || !current()) return;
                const name = choice.values.name;
                let change;
                if (choice.operation === 'purge') {
                    if (await confirmSecretRemoval(title, t('mobile_secrets_purge_confirm'), t('mobile_secrets_purge'))) {
                        change = { action: 'managed_secrets_purge', path: team, approved: true };
                    }
                } else {
                    if (name && !names.includes(name)) return;
                    const edit = await showForm(name ? t('mobile_secrets_edit', { name }) : t('mobile_secrets_new'), [
                        ...(!name ? [{ name: 'name', label: t('mobile_secrets_mnemonic') }] : []),
                        { name: 'secret', label: t('mobile_secrets_value'), type: 'password', placeholder: name ? '••••••••' : '' },
                    ], { ...options, height: 370, buttons: [
                        [t('mobile_ide_save'), 'save'],
                        ...(name ? [[t('mobile_delete'), 'delete']] : []),
                    ] });
                    if (!edit || !current()) return;
                    if (edit.operation === 'delete' && name) {
                        if (await confirmSecretRemoval(title, t('mobile_secrets_delete_confirm', { name }), t('mobile_delete'))) {
                            change = { action: 'managed_secrets_delete', path: team, name, approved: true };
                        }
                    } else if (edit.values.secret && (name || edit.values.name?.trim())) {
                        change = { action: 'managed_secrets_save', path: team, name: name || edit.values.name.trim(), secret: edit.values.secret };
                    } else {
                        feedback = t('mobile_secrets_invalid');
                    }
                }
                if (change && current()) {
                    const updated = await call(change);
                    if (updated?.ok && updated.team === team) {
                        result = updated;
                        feedback = t('mobile_secrets_updated');
                    } else {
                        feedback = bridgeError(updated?.code || 'managed_secrets_failed');
                    }
                }
            }
        } finally {
            secretsOpen = false;
        }
    }

    async function confirmSecretRemoval(title, message, label) {
        const selection = await dialog.showMessageBox(window, {
            type: 'warning', title, message, buttons: [t('mobile_cancel'), label], defaultId: 0, cancelId: 0,
        });
        return selection.response === 1;
    }

    async function gitRemote(message) {
        const { value, workspace, path, page, remote } = message;
        if (typeof remote?.url !== 'string' || typeof path !== 'string' || typeof workspace !== 'string' || !Number.isSafeInteger(page)) return;
        const form = await showForm(t('mobile_git_remote_configuration_pat_stored_in_os_keyring'), [
            { name: 'url', label: t('mobile_remote_url'), type: remote.managed ? 'password' : 'text', value: remote.url },
            { name: 'username', label: t('mobile_git_username'), type: remote.managed ? 'password' : 'text' },
            { name: 'pat', label: t('mobile_pat_short'), type: 'password', placeholder: remote.has_pat ? '••••••••' : '' },
            ...(remote.has_pat ? [{ name: 'clear_pat', label: t('mobile_git_clear_pat'), type: 'checkbox', value: '1' }] : []),
        ]);
        if (!form) return;
        const result = await call({ action: 'ide_git', operation: 'remote_save', path, workspace, page, value,
            git: { remote: form.values.url, base_remote: remote.url, username: form.values.username, pat: form.values.pat, clear_pat: form.values.clear_pat === '1', page } }, { waitForCompletion: true, timeout: 180000 });
        if (result) webEvents(result).forEach(send);
    }

    async function configureMCP() {
        let result = await call({ action: 'get_mcp_config' });
        if (!result?.ok) return errorNotice(result?.code);
        const team = result.team;
        const form = await showForm(t('mobile_model_context_protocol_mcp_configuration'), [
            { name: 'config', label: t('mobile_mcp_json_editor'), value: result.config, multiline: true },
        ], { notice: t('mobile_mcp_credentials_editor'), height: 520, buttons: [
            [t('mobile_save_config'), 'save'], [t('mobile_mcp_setup'), 'setup'],
        ] });
        if (!form) return;
        if (form.operation === 'setup') {
            const source = await showForm(t('mobile_mcp_setup'), [
                { name: 'input', label: t('mobile_mcp_setup_input'), multiline: true },
            ], { notice: t('mobile_mcp_setup_help'), height: 500, buttons: [
                [t('mobile_mcp_setup_validate'), 'prepare_mcp_import'], [t('mobile_mcp_setup_generate'), 'draft_mcp_import'],
            ] });
            if (!source || !['prepare_mcp_import', 'draft_mcp_import'].includes(source.operation)) return;
            const draft = await call({ action: source.operation, path: team, config: source.values.input },
                { waitForCompletion: true, timeout: 65000 });
            if (!draft?.ok) return errorNotice(draft?.code);
            const reviewed = await showForm(t('mobile_mcp_setup'), [
                { name: 'candidate', label: t('mobile_mcp_json_editor'), value: draft.candidate, multiline: true },
            ], { notice: t('mobile_mcp_setup_review'), height: 510,
                buttons: [[t('mobile_mcp_setup_apply'), 'apply']] });
            if (reviewed?.operation !== 'apply') return;
            result = await call({ action: 'apply_mcp_import', path: team, config: reviewed.values.candidate },
                { waitForCompletion: true, timeout: 125000 });
        } else if (form.operation === 'save') {
            result = await call({ action: 'save_mcp_config', path: team, config: form.values.config });
        } else return;
        send({ type: 'notice', content: result?.ok ? t(result.refresh_failed ? 'mobile_mcp_setup_refresh_failed' : 'mobile_lite_mcp_updated') : bridgeError(result?.code) });
    }

    async function mode() {
        const status = (await call({ action: 'get_status' }))?.status;
        if (!status) return;
        write({ action: 'set_mode', mode: 'EXECUTE', operation: 'device_authorized',
            path: status.team, session_id: status.session_id, text: status.mode });
    }

    async function renderMessage(message) {
        if (message.type === '_appearance_surface') {
            palette = Object.fromEntries(Object.entries(message.colors || {}).filter(([, value]) =>
                typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value)));
            return;
        }
        if (!password || !message || typeof message !== 'object') return;
        switch (message.type) {
            case '_open_url': return external(message.url);
            case '_desktop_display': return openDisplay();
            case '_embedding_key_form': return embeddingKey();
            case '_managed_secrets_open': return manageSecrets();
            case '_schedule_authorize': {
                const authorization = scheduleAuthorization(message);
                if (!authorization || authorization.request.path !== latestStatus?.team) return;
                const team = latestStatus.team;
                const answer = await showForm(t(authorization.dispatch ? 'mobile_automation_dispatch' : authorization.deleting ? 'mobile_delete_schedule' : 'mobile_automation_review'), [
                    { name: 'secret', label: t('mobile_automation_keyring_password'), type: 'password' },
                ], { notice: authorization.summary, height: 510, purpose: 'schedule', buttons: [
                    [t(authorization.deleting ? 'mobile_delete_schedule' : 'mobile_ide_save'), 'save'],
                ] });
                if (!answer?.values.secret || latestStatus?.team !== team) return;
                const result = await call({ ...authorization.request, secret: answer.values.secret });
                if (result) webEvents(result).forEach(send);
                return;
            }
            case '_ide_git_remote_form': return gitRemote(message);
            case '_mcp_editor': return configureMCP();
            case '_request_full_auto_auth': return mode();
            case '_appearance_google_fonts':
                fontRequest ??= fetchGoogleFontFamilies();
                send({ type: 'appearance_google_fonts', families: await fontRequest });
                return;
            case '_ide_clipboard':
                if (typeof message.text === 'string') clipboard.writeText(message.text);
                send({ type: 'ide_response', value: message.value, ok: true,
                    text: typeof message.text === 'string' ? undefined : clipboard.readText() });
                return;
            case '_voice_enabled':
                if (typeof message.enabled !== 'boolean') return;
                voiceEnabled = message.enabled;
                if (!voiceEnabled) {
                    cancelDictation();
                    stopSpeech();
                }
                write({ action: 'voice_set_enabled', enabled: voiceEnabled });
                if (voiceEnabled) await refreshVoice();
                else renderVoiceState();
                return;
            case '_voice_open': return configureVoice();
            case '_voice_play': return speak(message);
            case '_voice_hold': return dictate(message.phase);
            case '_team_install_git':
                send({ type: 'team_git_install_result', ok: false });
                return;
            case '_ide_git_install':
                send({ type: 'ide_response', value: message.value, ok: false, error: t('mobile_git_missing') });
                return;
        }
        const action = message.action;
        if (typeof action !== 'string' || isManagedSecretsAction(action) || /^(voice_|keyring_)/.test(action) ||
            ['get_mcp_config', 'save_mcp_config', 'query_mcp_tools', 'import_shared_file', 'get_embedding_key_status', 'save_embedding_key'].includes(action) ||
            (action === 'ide_git' && message.operation === 'remote_save')) return;
        const request = requestForWebView(message);
        if (!request) return;
        if (action === 'start_chatgpt_oauth') request.oauth_mode = 'device';
        if (action === 'chat_media') {
            const result = await call(request);
            if (result?.ok && result.pdf_path && !result.share_path) {
                const recovered = await call({ ...request, operation: request.operation === 'display_pdf' ? 'display_pdf_recovery' : 'pdf_recovery' });
                webEvents(recovered || { ...result, ok: false }).forEach(send);
            } else if (result) await handleBridge(result);
            return;
        }
        write(request);
    }

    ipcMain.on('desktop:web-message', (event, raw) => {
        if (!isSameFrame(event, window, chatURL) || typeof raw !== 'string' || raw.length > 24 * 1024 * 1024) return;
        let message;
        try { message = JSON.parse(raw); } catch (_) { return; }
        if (message && typeof message === 'object') void renderMessage(message).catch(() => errorNotice());
    });

    async function refreshVoice() {
        const scope = latestStatus;
        const config = await call({ action: 'voice_get' });
        const agent = scope?.active_agent || config?.active_agent;
        const local = config?.ok && await preferences.forAgent(config.voice_scope || config.team, agent);
        if (scope?.team !== latestStatus?.team || scope?.active_agent !== latestStatus?.active_agent || config?.team !== scope?.team) return config;
        voiceConfig = config?.ok ? config : undefined;
        voiceAgent = voiceConfig ? agent : undefined;
        localModel = local ? modelFor(local.size, local.language) : null;
        renderVoiceState();
        return config;
    }

    async function configureVoice() {
        if (form) return;
        const config = await refreshVoice();
        if (!config?.ok) return send({ type: 'voice_notice', text: voiceError(config?.code) });
        if (!config.agents?.length) return send({ type: 'notice', content: t('mobile_voice_no_agents') });
        if (latestStatus?.team === config.team) await voicePanel.open(config, palette);
    }

    function voiceError(code) {
        try { return t('mobile_' + (code || 'voice_failed')); } catch (_) { return t('mobile_voice_failed'); }
    }

    function stopSpeech() {
        playbackEpoch++;
        paragraphPlayback = Promise.resolve();
        send({ type: 'desktop:stop-audio' });
    }

    function cancelDictation() {
        if (recording) dictate('cancel');
        if (transcribing) {
            transcribing.abort.abort();
            if (transcribing.requestID && password) write({ action: 'voice_transcribe_cancel', call_id: transcribing.requestID });
        }
    }

    async function guestAudio(file, preview = false) {
        if (typeof file !== 'string' || posix.dirname(file) !== cache ||
            !/^fedlite-voice-(?:play|cached)-[-\w.]+\.(?:wav|mp3)$/.test(posix.basename(file))) return;
        try {
            const bytes = await guestOutput(sandbox, ['cat', '--', file], { limit: 24 * 1024 * 1024 });
            return 'data:audio/' + (file.endsWith('.wav') ? 'wav' : 'mpeg') + ';base64,' + bytes.toString('base64');
        } finally {
            if (preview || posix.basename(file).startsWith('fedlite-voice-play-')) {
                await guestOutput(sandbox, ['rm', '-f', '--', file]).catch(() => {});
            }
        }
    }

    function queueParagraphs(agent, paragraphs, bubble, manual = false) {
        const epoch = playbackEpoch;
        paragraphPlayback = paragraphPlayback.then(async () => {
            for (const text of paragraphs) {
                if (epoch !== playbackEpoch || !voiceEnabled) break;
                await speak({ agent, text, bubble }, manual ? 'manual_paragraph' : 'paragraph');
            }
        }).catch(() => send({ type: 'voice_notice', text: voiceError() }));
    }

    async function speak({ agent, text, bubble }, operation = 'manual') {
        const profile = voiceConfig?.speech?.[agent];
        if (!voiceEnabled || recording || !profile?.provider || profile.disabled || typeof text !== 'string' || !text.trim()) return;
        text = text.slice(0, 24000);
        if (operation === 'manual' && profile.sentences) operation = 'prepare_paragraphs';
        const id = randomUUID(), epoch = playbackEpoch;
        send({ type: 'voice_playback', pending: true, id, agent, text, bubble });
        try {
            const result = await call({ action: 'voice_speak', name: agent, text, operation, session_id: latestStatus?.session_id }, { waitForCompletion: true, timeout: 370000 });
            if (!result?.ok) { send({ type: 'voice_notice', text: voiceError(result?.code) }); return; }
            if (result.ignored) return;
            if (operation === 'prepare_paragraphs' && Array.isArray(result.paragraphs)) {
                if (voiceEnabled && epoch === playbackEpoch) queueParagraphs(agent, result.paragraphs, bubble, true);
                return;
            }
            const current = () => voiceEnabled && epoch === playbackEpoch && result.team === latestStatus?.team &&
                result.session_id === latestStatus?.session_id;
            const clips = [];
            for (const file of result.audio_paths || []) {
                if (!current()) {
                    if (typeof file === 'string' && posix.dirname(file) === cache && /^fedlite-voice-play-[-\w.]+$/.test(posix.basename(file))) {
                        await guestOutput(sandbox, ['rm', '-f', '--', file]).catch(() => {});
                    }
                    continue;
                }
                const clip = await guestAudio(file).catch(() => undefined);
                if (clip) clips.push(clip);
            }
            if (clips.length && current()) {
                send({ type: 'desktop:play-audio', clips, append: operation === 'paragraph' || operation === 'manual_paragraph' });
            }
        } finally {
            send({ type: 'voice_playback', pending: false, id });
        }
    }

    function dictate(phase) {
        if (phase === 'start') {
            const agent = latestStatus?.active_agent || voiceConfig?.active_agent;
            if (!voiceEnabled || voiceAgent !== agent || recording || transcribing || (!localModel && !voiceConfig?.dictation?.[agent]?.provider)) return;
            stopSpeech();
            recording = { id: randomUUID(), agent, model: localModel, team: latestStatus?.team, session: latestStatus?.session_id };
            send({ type: 'desktop:record', id: recording.id, phase });
        } else if (recording && (phase === 'release' || phase === 'cancel')) {
            recording.released = phase === 'release';
            send({ type: 'desktop:record', id: recording.id, phase });
            if (phase === 'cancel') recording = null;
            renderVoiceState();
        }
    }

    ipcMain.on('desktop:dictation-audio', async (event, data) => {
        if (!isSameFrame(event, window, chatURL) || !recording || data?.id !== recording.id) return;
        if (data.started && !recording.released) {
            recording.started = true;
            renderVoiceState();
            return;
        }
        if (!data.error && !recording.released) return;
        const input = recording;
        recording = null;
        const audio = data.audio;
        if (!voiceEnabled || input.session !== latestStatus?.session_id || input.team !== latestStatus?.team) return renderVoiceState();
        if (data.error || !(audio instanceof ArrayBuffer) || audio.byteLength <= 44 || audio.byteLength > 16 * 1024 * 1024) {
            return renderVoiceState({ error: true, text: t(data.error ? 'mobile_voice_microphone' : 'mobile_voice_recording') });
        }
        const path = cache + '/fedlite-voice-record-' + randomUUID() + '.wav';
        const job = transcribing = { abort: new AbortController() };
        const signal = job.abort.signal;
        const stillCurrent = () => !signal.aborted && voiceEnabled && input.session === latestStatus?.session_id &&
            input.team === latestStatus?.team && input.agent === latestStatus?.active_agent;
        renderVoiceState({ busy: true, text: t('mobile_voice_transcribing') });
        let error;
        try {
            await guestOutput(sandbox, ['sh', '-ec', 'umask 077; set -C; cat > "$1"', 'recording', path],
                { input: Readable.from([Buffer.from(audio)]), signal });
            if (!stillCurrent()) return;
            if (input.model && !await whisper.available()) {
                error = 'voice_whisper_launch';
                return;
            }
            const result = input.model ? { ok: true, transcript: await whisper.transcribe(input.model, path, signal) } :
                await call({ action: 'voice_transcribe', name: input.agent, source_path: path, session_id: input.session },
                    { waitForCompletion: true, timeout: 370000, signal, onID: id => { job.requestID = id; } });
            if (!stillCurrent()) return;
            if (!result?.ok) error = result?.code || 'voice_failed';
            else if (!result.transcript) error = 'voice_empty';
            else send({ type: 'voice_transcript', text: result.transcript });
        } catch (err) {
            error = err.voiceCode ? 'voice_' + err.voiceCode : input.model ? 'voice_whisper_failed' : 'voice_recording';
        } finally {
            await guestOutput(sandbox, ['rm', '-f', '--', path]).catch(() => {});
            if (transcribing === job) {
                transcribing = undefined;
                renderVoiceState(error && stillCurrent() ? { error: true, text: voiceError(error) } : {});
            }
        }
    });

    function watchDisplay() {
        if (displayWatcher || !sandbox.guest) return;
        const child = sandbox.guest(['-e', 'DISPLAY=:1', sandbox.container, 'stdbuf', '-oL', 'xprop', '-spy', '-root', '_NET_CLIENT_LIST'],
            ['ignore', 'pipe', 'ignore']);
        displayWatcher = child;
        const changes = createInterface({ input: child.stdout });
        let windows = new Set();
        changes.on('line', line => {
            if (!line.startsWith('_NET_CLIENT_LIST')) return;
            const next = line.match(/\b0x0*[1-9a-f][0-9a-f]*\b/gi) || [];
            if (next.some(id => !windows.has(id))) openDisplay(false);
            windows = new Set(next);
        });
        child.once('error', () => changes.close());
        child.once('close', () => {
            changes.close();
            if (displayWatcher === child) displayWatcher = undefined;
        });
    }

    function openDisplay(focusExisting = true) {
        if (!backendReady || window.isDestroyed()) return;
        if (displayWindow && !displayWindow.isDestroyed()) {
            if (focusExisting) displayWindow.focus();
            return;
        }
        displayWindow = new BrowserWindow({
            parent: window, width: 1024, height: 768, title: t('mobile_lite_tool_display'), autoHideMenuBar: true,
            webPreferences: { sandbox: true, contextIsolation: true, nodeIntegration: false },
        });
        blockNavigation(displayWindow);
        const viewer = displayWindow;
        void viewer.loadURL(displayURL).catch(() => {
            if (!viewer.isDestroyed()) {
                viewer.close();
                errorNotice();
            }
        });
    }

    return {
        startupURL,
        displayLabel: t('mobile_lite_tool_display'),
        terminalLabel: t('mobile_lite_terminal'),
        openTerminal: () => send({ type: 'desktop:show-terminal' }),
        workspaceLabel: t('mobile_workspace_directory'),
        workspaceLocation: () => latestStatus?.workspace,
        openDisplay,
        status(text) {
            bootStatus = text;
            if (!window.isDestroyed() && window.webContents.getURL() === startupURL) window.webContents.send('desktop:startup', text);
        },
        connect(process) {
            startupTimer = setTimeout(async () => {
                if (window.isDestroyed() || booted) return;
                await dialog.showMessageBox(window, { type: 'error', message: t('mobile_lite_startup_timeout'),
                    detail: 'Use View to restart the VM or check for updates.' });
            }, 30000);
            transport = connectBridge(process, message => {
                void handleBridge(message).catch(() => errorNotice());
            }, () => {
                backendReady = false;
                displayWatcher?.kill();
                clearTimeout(startupTimer);
                password = undefined;
                if (!window.isDestroyed() && !process.stdin.writableEnded) {
                    void dialog.showMessageBox(window, { type: 'error', message: t('mobile_lite_action_failed'),
                        detail: bootStatus + '\n\nConnection lost. Use View to restart the VM.' });
                }
            });
        },
    };
}

module.exports = { attachDesktop, scheme };
