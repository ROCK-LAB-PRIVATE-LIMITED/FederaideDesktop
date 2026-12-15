const { BrowserWindow, dialog, ipcMain } = require('electron');
const { join } = require('node:path');
const { readFile, writeFile, rename, rm, open } = require('node:fs/promises');
const { Readable } = require('node:stream');
const { randomUUID } = require('node:crypto');
const { modelFor, guestOutput } = require('./desktop-whisper');

const voiceURL = 'federaide://secure/voice';
const voiceLabURL = 'https://elevenlabs.io/app/voice-lab';
const voiceTabs = { fedvoice: 'mobile_voice_fedvoice_speech', speech: 'mobile_voice_elevenlabs_speech', dictation: 'mobile_voice_dictation' };
const flags = ['speech_enabled', 'sentences', 'auto', 'affect'];
const textFields = ['endpoint', 'account', 'ca_path', 'model', 'voice', 'language', 'api_key'];

function voicePreferences(directory) {
    const filename = join(directory, 'whisper-dictation.json');
    let cache, saving = Promise.resolve();
    const scope = (team, agent) => JSON.stringify([team, agent]);
    const load = async () => {
        if (!cache) cache = new Map(Object.entries(JSON.parse(await readFile(filename, 'utf8').catch(error => {
            if (error.code !== 'ENOENT') throw error;
            return '{}';
        }))));
        return cache;
    };
    return {
        async forAgent(team, agent) {
            const stored = (await load()).get(scope(team, agent));
            return modelFor(stored?.size, stored?.language) ? stored : null;
        },
        save(team, agent, value) {
            const task = saving.then(async () => {
                const next = new Map(await load());
                if (value) next.set(scope(team, agent), value);
                else next.delete(scope(team, agent));
                const temp = filename + '.' + randomUUID();
                try {
                    await writeFile(temp, JSON.stringify(Object.fromEntries(next)), { mode: 0o600, flag: 'wx' });
                    await rename(temp, filename);
                    cache = next;
                } finally {
                    await rm(temp, { force: true });
                }
            });
            saving = task.catch(() => {});
            return task;
        },
    };
}

function voiceProfile(config, agent, tab, provider, local) {
    const speech = config.speech?.[agent] || {};
    const dictation = config.dictation?.[agent] || {};
    const shared = config.fedvoice_connection || {};
    const routes = config.speech_routes?.[agent] || {};
    if (tab === 'fedvoice') {
        return { endpoint: config.fedvoice_default, ...shared, ...routes.fedvoice,
            ...(speech.provider === 'fedvoice' && !speech.disabled ? speech : {}),
            provider: 'fedvoice', speech_enabled: speech.provider === 'fedvoice' && !speech.disabled };
    }
    if (tab === 'speech') {
        return { endpoint: 'https://api.elevenlabs.io', has_key: !!config.elevenlabs_shared_key, ...routes.elevenlabs,
            ...(speech.provider === 'elevenlabs' ? speech : {}), provider: 'elevenlabs',
            speech_enabled: speech.provider === 'elevenlabs' && !speech.disabled };
    }
    const choice = provider ?? (local ? 'whisper' : dictation.provider || '');
    if (choice === 'whisper') return { provider: choice, size: local?.size || 'small', language: local?.language || 'en' };
    return { ...(choice === 'fedvoice' ? { endpoint: config.fedvoice_default, ...shared } : {}),
        ...(config.dictation_routes?.[agent]?.[choice] || {}), ...(dictation.provider === choice ? dictation : {}),
        provider: choice };
}

function profilePayload(profile, values, tab) {
    const result = { provider: profile.provider };
    for (const field of textFields) {
        if (Object.hasOwn(values, field) && typeof values[field] === 'string') result[field] = values[field];
    }
    for (const flag of flags) result[flag] = values[flag] === '1';
    if (tab === 'speech') result.disabled = !result.speech_enabled;
    return result;
}

function createVoicePanel(deps) {
    const { window, sandbox, t, escape, formField, context, call, write, blockNavigation, isSameFrame,
        cache, whisper, preferences, external, changed } = deps;
    let panel;

    const errorText = code => {
        try { return t('mobile_' + (code || 'voice_failed')); } catch (_) { return t('mobile_voice_failed'); }
    };
    function update(state, update) {
        if (panel === state && !state.modal.isDestroyed()) state.modal.webContents.send('desktop:voice-update', update);
    }
    function discard(identity, id) {
        if (id) write({ ...identity, action: 'voice_draft_discard', call_id: id });
    }
    function cancel(state) {
        if (state.job) {
            state.job.abort.abort();
            discard(state.job.identity, state.job.draft);
            state.job.draft = undefined;
            state.job = null;
        }
        if (state.draft) discard(state.draft.identity, state.draft.id);
        state.draft = null;
        update(state, { busy: false, draft: false, status: '', progress: null, clip: '' });
    }

    function button(label, value, attrs = '') {
        return '<button type="button" value="' + value + '"' + attrs + '>' + escape(t(label)) + '</button>';
    }
    async function render(state, status) {
        const local = await preferences.forAgent(state.config.team, state.agent);
        if (panel !== state) return;
        const p = state.profile = voiceProfile(state.config, state.agent, state.tab, state.provider, local);
        const field = (name, label, options) => formField({ name, label: t(label), value: p[name], ...options });
        const toggle = (name, label, checked = p[name]) => field(name, label, { type: 'checkbox', value: '1', checked });
        const key = label => field('api_key', label, { type: 'password', placeholder: p.has_key || p.provider === 'elevenlabs' && state.config.elevenlabs_shared_key ?
            t('mobile_voice_key_saved') : '' });
        const fedvoice = p.provider === 'fedvoice', lab = p.provider === 'elevenlabs';
        const speech = state.tab !== 'dictation';
        const whisperModel = p.provider === 'whisper';
        let fields = field('agent', 'mobile_voice_agent', { value: state.agent, options: state.config.agents.map(name => [name, name]) }) +
            '<nav>' + Object.entries(voiceTabs).map(([name, label]) => button(label, name, ' aria-pressed="' + (state.tab === name) + '"')).join('') + '</nav>';
        if (!speech) fields += field('provider', 'mobile_voice_dictation', { options: [
            ['', t('mobile_voice_off')], ['whisper', t('mobile_voice_whisper')], ['elevenlabs', t('mobile_voice_elevenlabs')], ['fedvoice', t('mobile_voice_fedvoice')],
        ] });
        if (whisperModel) {
            fields += '<p>' + escape(t('mobile_voice_whisper_info')) + '</p>' +
                field('size', 'mobile_voice_model', { options: ['small', 'medium', 'large'].map(name => [name, t('mobile_voice_whisper_' + name)]) }) +
                field('language', 'mobile_voice_dictation_language', { options: [
                    ['en', t('mobile_voice_whisper_english')], ['auto', t('mobile_voice_whisper_multilingual')],
                ] }) + button('mobile_voice_whisper_download', 'download');
        }
        if (fedvoice || (lab && speech)) fields += field('endpoint', 'mobile_voice_endpoint');
        if (fedvoice) fields += field('account', 'mobile_voice_fedvoice_account') + field('ca_path', 'mobile_voice_cert_path') +
            field('language', speech ? 'mobile_voice_speech_language' : 'mobile_voice_dictation_language');
        if (fedvoice || lab) fields += key(lab && !speech ? 'mobile_voice_team_key' : 'mobile_voice_key');
        if (lab) {
            fields += field('model', 'mobile_voice_model', { placeholder: speech ? 'eleven_v4_turbo' : 'scribe_v2' });
            if (p.has_key || state.config.elevenlabs_shared_key) fields += toggle('purge',
                speech ? 'mobile_voice_clear_key' : 'mobile_voice_clear_team_key', false);
        }
        if (speech) {
            fields += toggle('speech_enabled', fedvoice ? 'mobile_voice_use_for_agent' : 'mobile_voice_use_elevenlabs_for_agent') +
                toggle('auto', 'mobile_voice_auto') + toggle('affect', fedvoice ? 'mobile_voice_guidance' : 'mobile_voice_affect') +
                toggle('sentences', 'mobile_voice_by_paragraph');
        }
        if (lab && speech) fields += field('voice', 'mobile_voice_eleven_id', { placeholder: t('mobile_voice_automatic') }) +
            button('mobile_voice_design', 'voice-lab');
        if (fedvoice && speech) {
            fields += '<input type="hidden" name="voice" value="' + escape(p.voice) + '">' +
                field('instructions', 'mobile_voice_design_instructions', { multiline: true, rows: 3, maxLength: 1000 }) +
                field('sample', 'mobile_voice_design_sample', { multiline: true, rows: 3, maxLength: 1000, value: t('mobile_voice_preview_sample') }) +
                field('delivery', 'mobile_voice_preview_delivery', { multiline: true, rows: 2, maxLength: 300 }) +
                '<nav>' + button('mobile_voice_generate_preview', 'generate') + button('mobile_voice_preview_selected', 'preview') +
                button('mobile_voice_choose_wav', 'reference') +
                (state.config.reference_agents?.includes(state.agent) ? button('mobile_voice_use_elevenlabs_reference', 'elevenlabs-reference') : '') +
                button('mobile_voice_replay_preview', 'replay', ' hidden data-draft') +
                button('mobile_voice_accept_preview', 'accept', ' hidden data-draft') +
                button('mobile_voice_discard_preview', 'discard', ' hidden data-draft') + '</nav>';
        }
        fields += '<footer>' + button('mobile_ide_save', 'save') + button('mobile_cancel', 'cancel', ' data-always hidden') +
            button('mobile_close', 'close', ' data-always') + '</footer>';
        state.modal.webContents.send('desktop:voice-view', { fields, status });
        if (whisperModel) await checkModel(state, p);
    }

    async function checkModel(state, values) {
        const model = modelFor(values.size, values.language);
        if (!model) return;
        const revision = state.modelRevision = randomUUID();
        const downloaded = await whisper.ready(model);
        if (state.modelRevision !== revision || state.job || panel !== state) return;
        update(state, { downloaded, status: downloaded ? t('mobile_voice_whisper_ready') :
            t('mobile_voice_whisper_size', { size: Math.ceil(model.mib * 1.048576) }) });
    }

    async function act(state, operation, values) {
        if (operation === 'ready') return render(state);
        if (operation === 'close') return state.modal.close();
        if (operation === 'cancel') {
            cancel(state);
            if (state.profile?.provider === 'whisper') await checkModel(state, state.modelSelection || state.profile);
            return;
        }
        if (operation === 'discard' && !state.job) return cancel(state);
        if (operation === 'edited') {
            if (!state.job && state.draft) cancel(state);
            return;
        }
        if (state.job || !state.profile) return;
        if (operation === 'change' || Object.hasOwn(voiceTabs, operation)) {
            cancel(state);
            const changingAgent = state.agent !== values.agent;
            if (state.config.agents.includes(values.agent)) state.agent = values.agent;
            state.tab = Object.hasOwn(voiceTabs, operation) ? operation : state.tab;
            state.provider = !changingAgent && operation === 'change' && state.tab === 'dictation' &&
                ['', 'whisper', 'elevenlabs', 'fedvoice'].includes(values.provider) ? values.provider : undefined;
            state.modelSelection = null;
            return render(state);
        }
        if (operation === 'model') {
            state.modelSelection = values;
            return checkModel(state, values);
        }
        if (operation === 'voice-lab' && state.tab === 'speech') return external(voiceLabURL);
        if (!['save', 'download', 'generate', 'preview', 'reference', 'elevenlabs-reference', 'replay', 'accept'].includes(operation)) return;
        const current = context();
        if (current?.team !== state.config.team || !current.session_id) return state.modal.close();
        const identity = { path: current.team, session_id: current.session_id, name: state.agent };
        const settings = profilePayload(state.profile, values, state.tab);
        const model = modelFor(values.size, values.language);
        const isWhisper = state.profile.provider === 'whisper';
        const job = { identity, abort: new AbortController() };
        const active = () => panel === state && state.job === job;
        const busy = status => update(state, { status, busy: true,
            cancellable: ['download', 'generate', 'reference', 'elevenlabs-reference'].includes(operation) });
        state.job = job;
        let finalStatus = '';
        let reference;
        busy(t('mobile_voice_preview_working'));
        try {
            if (isWhisper && (operation === 'save' || operation === 'download')) {
                if (!model) return;
                if (!await whisper.available()) {
                    finalStatus = t('mobile_voice_whisper_launch');
                    return;
                }
                if (operation === 'download') {
                    await whisper.download(model, job.abort.signal, (done, total) => {
                        if (!active()) return;
                        const percent = Math.min(100, Math.floor(100 * done / total));
                        update(state, { progress: percent, status: t('mobile_voice_whisper_progress', { model: t('mobile_voice_whisper_' + values.size), percent }) });
                    });
                    finalStatus = t('mobile_voice_whisper_ready');
                    if (active()) update(state, { downloaded: true });
                } else if (!await whisper.ready(model)) {
                    finalStatus = t('mobile_voice_whisper_missing');
                } else if (active()) {
                    await preferences.save(current.team, state.agent, { size: values.size, language: values.language });
                    await changed();
                    finalStatus = t('mobile_voice_saved');
                }
                return;
            }
            if (operation === 'save') {
                const result = await call({ ...identity, action: 'voice_save', operation: state.tab, settings, purge: values.purge === '1' });
                finalStatus = result?.ok ? t('mobile_voice_saved') : errorText(result?.code);
                if (result?.ok) {
                    if (state.tab === 'dictation') await preferences.save(current.team, state.agent, null);
                    const config = await changed();
                    if (active() && config?.team === state.config.team) {
                        state.config = config;
                        await render(state, finalStatus);
                    }
                }
                return;
            }
            if (state.tab !== 'fedvoice' || operation === 'download') return;
            if (operation === 'reference') {
                const file = await dialog.showOpenDialog(state.modal, { properties: ['openFile'], filters: [{ name: 'WAV', extensions: ['wav'] }] });
                if (file.canceled || !active()) return;
                const handle = await open(file.filePaths[0], 'r');
                try {
                    const info = await handle.stat();
                    if (!info.isFile() || info.size > 2 * 1024 * 1024) throw new Error('Invalid reference');
                    const wav = Buffer.alloc(info.size);
                    let offset = 0;
                    while (offset < wav.length) {
                        const { bytesRead } = await handle.read(wav, offset, wav.length - offset, offset);
                        if (!bytesRead) throw new Error('Incomplete reference');
                        offset += bytesRead;
                    }
                    reference = cache + '/fedlite-voice-import-' + randomUUID() + '.wav';
                    await guestOutput(sandbox, ['sh', '-ec', 'umask 077; set -C; cat > "$1"', 'voice', reference],
                        { input: Readable.from([wav]), signal: job.abort.signal });
                } finally {
                    await handle.close();
                }
            }
            if (!active()) return;
            const sample = String(values.sample || '').trim();
            const instructions = String(values.instructions || '').trim();
            const kind = operation === 'reference' ? 'reference' : operation === 'elevenlabs-reference' ? 'elevenlabs_reference' :
                operation === 'generate' ? 'design' : '';
            const action = kind ? 'voice_draft' : ({ accept: 'voice_draft_accept', replay: 'voice_draft_replay', preview: 'voice_preview' })[operation];
            if (!action || (['accept', 'replay'].includes(operation) && !state.draft)) return;
            if (kind === 'design' && !instructions) {
                finalStatus = errorText('voice_invalid');
                return;
            }
            if (kind && state.draft) {
                discard(state.draft.identity, state.draft.id);
                state.draft = null;
                update(state, { draft: false, clip: '' });
            }
            deps.stopAudio();
            busy(t(kind === 'design' ? 'mobile_voice_generating' : 'mobile_voice_preview_working'));
            const captureDraft = result => {
                if (!result?.draft_id) return;
                if (active()) job.draft = result.draft_id;
                else discard(identity, result.draft_id);
            };
            const result = await call({ ...identity, action, operation: kind, call_id: state.draft?.id, settings,
                text: kind.endsWith('reference') ? '' : sample, config: kind === 'design' ? instructions : operation === 'preview' ? String(values.delivery || '') : '', source_path: reference },
                { waitForCompletion: true, timeout: 315000, onPending: captureDraft });
            let clip;
            if (result?.audio_path && result.ok) clip = await deps.audio(result.audio_path, true).catch(() => undefined);
            if (result?.draft_id !== job.draft) captureDraft(result);
            if (!active()) return;
            if (!result?.ok) {
                discard(identity, job.draft);
                finalStatus = errorText(result?.code);
                return;
            }
            if (job.draft && !clip) {
                discard(identity, job.draft);
                finalStatus = errorText();
                return;
            }
            if (job.draft) state.draft = { identity, id: job.draft };
            if (result.audio_path && !clip) finalStatus = errorText();
            if (result.voice) {
                state.draft = null;
                update(state, { voice: result.voice });
                finalStatus = t('mobile_voice_accepted');
            }
            update(state, { draft: !!state.draft, ...(clip ? { clip } : {}) });
        } catch (_) {
            finalStatus = isWhisper && operation === 'download' ? t('mobile_voice_whisper_download_failed') :
                errorText(operation === 'reference' ? 'voice_reference_invalid' : 'voice_failed');
        } finally {
            if (reference) await guestOutput(sandbox, ['rm', '-f', '--', reference]).catch(() => {});
            if (active()) {
                state.job = null;
                update(state, { busy: false, status: finalStatus, progress: null });
            }
        }
    }

    ipcMain.on('desktop:voice-action', (event, message) => {
        const state = panel;
        if (!state || !isSameFrame(event, state.modal, voiceURL) || typeof message?.operation !== 'string') return;
        void act(state, message.operation, message.values || {}).catch(() => update(state, { status: errorText() }));
    });

    return {
        async open(config, colors) {
            if (panel) { panel.modal.focus(); return; }
            if (!config?.agents?.length || window.isDestroyed()) return;
            const modal = new BrowserWindow({
                parent: window, modal: true, show: false, width: 660, height: 800,
                minWidth: 420, minHeight: 460, backgroundColor: colors.surface || '#22242b',
                webPreferences: { preload: join(__dirname, 'desktop-voice-preload.js'), sandbox: true,
                    contextIsolation: true, nodeIntegration: false, autoplayPolicy: 'no-user-gesture-required' },
            });
            const agent = config.active_agent || config.agents[0];
            const state = panel = { config, modal, agent, tab: config.speech?.[agent]?.provider === 'elevenlabs' ? 'speech' : 'fedvoice' };
            blockNavigation(modal);
            modal.on('closed', () => { if (panel === state) { panel = null; cancel(state); } });
            modal.once('ready-to-show', () => modal.show());
            const color = (key, fallback) => colors[key] || fallback;
            state.html = '<!doctype html><html><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="' +
                "default-src 'none'; style-src 'unsafe-inline'; media-src data:; base-uri 'none'; form-action 'none'" +
                '"><title>' + escape(t('mobile_voice_title')) + '</title><style>' +
                'body{margin:0;padding:24px;font:15px system-ui;background:' + color('surface', '#22242b') + ';color:' + color('fg', '#eee') +
                '}nav,footer{display:flex;gap:8px;flex-wrap:wrap;margin:12px 0}footer{justify-content:flex-end}' +
                'label{display:block;margin:12px 0}input,select,textarea,button{box-sizing:border-box;padding:8px;font:inherit;color:inherit;background:' +
                color('card', '#30323a') + ';border:1px solid ' + color('border', '#858892') + ';border-radius:6px}' +
                'input:not([type=checkbox]),textarea,select{display:block;width:100%;margin-top:5px}button[aria-pressed=true]{border-color:' +
                color('primary', '#72d9c5') + '}[hidden]{display:none!important}audio,progress{width:100%}</style></head>' +
                '<body><h1>' + escape(t('mobile_voice_title')) + '</h1><form autocomplete="off"></form><p role="status"></p><progress max="100" hidden></progress>' +
                '<audio controls hidden></audio></body></html>';
            await modal.loadURL(voiceURL).catch(() => modal.close());
        },
        get html() { return panel?.html; },
        close() { if (panel && !panel.modal.isDestroyed()) panel.modal.close(); },
    };
}

module.exports = { createVoicePanel, voiceURL, voicePreferences, voiceProfile, profilePayload };
