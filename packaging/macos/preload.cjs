const { contextBridge, ipcRenderer } = require('electron')

if (process.isMainFrame && location.origin === 'https://ezspaceid.vercel.app') {
  contextBridge.exposeInMainWorld('ezspaceMacGmail', {
    configured: () => ipcRenderer.invoke('gmail:configured'),
    importClient: () => ipcRenderer.invoke('gmail:import'),
    connect: (panel, email) => ipcRenderer.invoke('gmail:connect', panel, email),
    read: panel => ipcRenderer.invoke('gmail:read', panel),
    disconnect: panel => ipcRenderer.invoke('gmail:disconnect', panel),
  })
}
