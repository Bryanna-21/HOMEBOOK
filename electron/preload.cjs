const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("homebookDesktop", {
  platform: "desktop",

  importMedia: () => ipcRenderer.invoke("homebook:media:import"),

  scanMedia: (onProgress) => {
    const listener = (_event, progress) => {
      if (typeof onProgress === "function") onProgress(progress);
    };

    ipcRenderer.on("homebook:media:scan-progress", listener);

    return ipcRenderer.invoke("homebook:media:scan").finally(() => {
      ipcRenderer.removeListener("homebook:media:scan-progress", listener);
    });
  },

  cancelMediaScan: () => ipcRenderer.invoke("homebook:media:scan-cancel"),

  startDownload: (payload) => ipcRenderer.invoke("homebook:downloads:start", payload),
  cancelDownload: (id) => ipcRenderer.invoke("homebook:downloads:cancel", id),
  onDownloadProgress: (callback) => {
    const listener = (_event, progress) => callback(progress);
    ipcRenderer.on("homebook:downloads:progress", listener);
    return () => ipcRenderer.removeListener("homebook:downloads:progress", listener);
  },

  getUpdateStatus: () => ipcRenderer.invoke("homebook:updates:get-status"),
  checkForUpdates: () => ipcRenderer.invoke("homebook:updates:check"),
  installUpdate: () => ipcRenderer.invoke("homebook:updates:install"),
  onUpdateStatus: (callback) => {
    const listener = (_event, status) => callback(status);
    ipcRenderer.on("homebook:updates:status", listener);
    return () => ipcRenderer.removeListener("homebook:updates:status", listener);
  },
});
