const { ipcRenderer } = require('electron');

window.addEventListener('DOMContentLoaded', () => {
    const form = document.querySelector('form');
    form.addEventListener('submit', event => {
        event.preventDefault();
        if (event.submitter?.value === 'cancel') {
            ipcRenderer.send('desktop:form-submit', null);
            return;
        }
        ipcRenderer.send('desktop:form-submit', {
            values: Object.fromEntries(new FormData(form)),
            operation: event.submitter?.value || 'save',
        });
    });
});
