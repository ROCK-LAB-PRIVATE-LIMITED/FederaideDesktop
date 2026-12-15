const { ipcRenderer } = require('electron');

window.addEventListener('DOMContentLoaded', () => {
    const form = document.querySelector('form');
    const status = document.querySelector('[role="status"]');
    const audio = document.querySelector('audio');
    const progress = document.querySelector('progress');
    function submit(operation) {
        ipcRenderer.send('desktop:voice-action', { operation, values: Object.fromEntries(new FormData(form)) });
    }
    ipcRenderer.on('desktop:voice-view', (_event, view) => {
        audio.pause();
        audio.hidden = true;
        audio.removeAttribute('src');
        form.innerHTML = view.fields;
        status.textContent = view.status || '';
        progress.hidden = true;
    });
    ipcRenderer.on('desktop:voice-update', (_event, update) => {
        if (update.status !== undefined) status.textContent = update.status;
        if (update.busy !== undefined) {
            const cancel = form.querySelector('[value="cancel"]');
            if (cancel) cancel.hidden = !update.busy || !update.cancellable;
            for (const element of form.elements) {
                if (element.dataset.always === undefined) element.disabled = update.busy;
            }
        }
        if (update.progress !== undefined) {
            progress.hidden = update.progress === null;
            if (update.progress !== null) progress.value = update.progress;
        }
        if (update.draft !== undefined) {
            for (const element of form.querySelectorAll('[data-draft]')) element.hidden = !update.draft;
        }
        if (update.downloaded !== undefined) {
            const button = form.querySelector('[value="download"]');
            if (button) button.hidden = update.downloaded;
        }
        if (update.voice !== undefined && form.elements.voice) form.elements.voice.value = update.voice;
        if (update.clearKey && form.elements.api_key) {
            form.elements.api_key.value = '';
            if (form.elements.purge) form.elements.purge.checked = false;
        }
        if (update.clip !== undefined) {
            audio.pause();
            audio.hidden = !update.clip;
            if (update.clip) {
                audio.src = update.clip;
                void audio.play().catch(() => {});
            } else audio.removeAttribute('src');
        }
    });
    form.addEventListener('submit', event => event.preventDefault());
    form.addEventListener('click', event => {
        const button = event.target.closest('button');
        if (button && !button.disabled) submit(button.value);
    });
    form.addEventListener('change', event => {
        if (['agent', 'provider'].includes(event.target.name)) submit('change');
        if (['size', 'language'].includes(event.target.name) && form.elements.provider?.value === 'whisper') submit('model');
    });
    form.addEventListener('input', event => {
        if (['endpoint', 'account', 'ca_path', 'api_key', 'instructions', 'sample', 'language', 'voice'].includes(event.target.name)) {
            ipcRenderer.send('desktop:voice-action', { operation: 'edited' });
        }
    });
    window.addEventListener('keydown', event => { if (event.key === 'Escape') submit('close'); });
    ipcRenderer.send('desktop:voice-action', { operation: 'ready' });
});
