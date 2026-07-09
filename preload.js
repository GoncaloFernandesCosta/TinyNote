const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('api', {
  readFile: (filePath) => ipcRenderer.invoke('read-file', filePath),
  writeFile: (filePath, content) => ipcRenderer.invoke('write-file', filePath, content),
  listDir: (dirPath) => ipcRenderer.invoke('list-dir', dirPath),
  getFileInfo: (filePath) => ipcRenderer.invoke('get-file-info', filePath),
  renameItem: (oldPath, newPath) => ipcRenderer.invoke('rename-item', oldPath, newPath),
  deleteItem: (targetPath) => ipcRenderer.invoke('delete-item', targetPath),
  createFile: (filePath) => ipcRenderer.invoke('create-file', filePath),
  createFolder: (dirPath) => ipcRenderer.invoke('create-folder', dirPath),
  showOpenDialog: (options) => ipcRenderer.invoke('show-open-dialog', options),
  showSaveDialog: (options) => ipcRenderer.invoke('show-save-dialog', options),
  getHomeDir: () => ipcRenderer.invoke('get-home-dir'),
  getCwd: () => ipcRenderer.invoke('get-cwd'),
  showItemInFolder: (targetPath) => ipcRenderer.invoke('show-item-in-folder', targetPath),
  pathExists: (targetPath) => ipcRenderer.invoke('path-exists', targetPath),
  showMenu: () => ipcRenderer.invoke('show-menu'),
  onMenuAction: (callback) => { ipcRenderer.on('menu-action', (_e, action) => callback(action)); },
  removeMenuAction: () => { ipcRenderer.removeAllListeners('menu-action'); },
  platform: process.platform,
});
