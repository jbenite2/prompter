const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('api', {
  loadData: () => ipcRenderer.invoke('load-data'),
  saveData: (data) => ipcRenderer.invoke('save-data', data),
  saveImage: (data) => ipcRenderer.invoke('save-image', data),
  getImagePath: (filename) => ipcRenderer.invoke('get-image-path', filename),
  deleteImage: (filename) => ipcRenderer.invoke('delete-image', filename),
  exportImages: (data) => ipcRenderer.invoke('export-images', data)
});
