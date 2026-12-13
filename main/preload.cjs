const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  takeScreenshot: () => ipcRenderer.invoke('capture-screen'),
  chatCompletion: (baseUrl, request) => ipcRenderer.invoke('chat-completion', baseUrl, request)
});
