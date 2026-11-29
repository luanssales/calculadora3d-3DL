const { contextBridge } = require('electron');

contextBridge.exposeInMainWorld('desktop3DL', {
  platform: process.platform,
  isElectron: true,
});
