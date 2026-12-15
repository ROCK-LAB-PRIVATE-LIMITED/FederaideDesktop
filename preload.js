const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('ReactNativeWebView', {
    postMessage: message => ipcRenderer.send('desktop:web-message', message),
});
contextBridge.exposeInMainWorld('desktopHost', {
    onMessage: callback => ipcRenderer.on('desktop:bridge-event', (_event, message) => callback(message)),
    dictationAudio: audio => ipcRenderer.send('desktop:dictation-audio', audio),
});

ipcRenderer.on('desktop:startup', (_event, message) => {
    const status = document.getElementById('desktop-startup-status');
    if (status) status.textContent = message;
});
