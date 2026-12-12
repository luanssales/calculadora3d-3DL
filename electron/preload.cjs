const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('desktop3DL', {
  platform: process.platform,
  isElectron: true,
  generateA4Pdf: () => ipcRenderer.invoke('quote-a4:generate-pdf'),
  saveA4Pdf: (base64, defaultFileName) =>
    ipcRenderer.invoke('quote-a4:save-pdf', { base64, defaultFileName }),
  openA4PdfExternal: (base64, defaultFileName) =>
    ipcRenderer.invoke('quote-a4:open-pdf-external', { base64, defaultFileName }),
});
