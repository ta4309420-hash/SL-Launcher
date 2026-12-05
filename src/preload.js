const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('slAPI', {
  loadData: () => ipcRenderer.invoke('load-data'),
  saveGames: games => ipcRenderer.invoke('save-games', games),
  saveSettings: settings => ipcRenderer.invoke('save-settings', settings),
  addGame: () => ipcRenderer.invoke('add-game'),
  launchGame: p => ipcRenderer.invoke('launch-game', p),
  showGameFiles: p => ipcRenderer.invoke('show-game-files', p),
  openExternal: url => ipcRenderer.invoke('open-external', url)
});
