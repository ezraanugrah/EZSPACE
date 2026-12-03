const { contextBridge, ipcRenderer } = require('electron')

if (process.isMainFrame && location.origin === 'https://ezspaceid.vercel.app') {
  contextBridge.exposeInMainWorld('ezspaceMacServices', {
    accounts: true,
    show: (slot, id, url, bounds, account) => ipcRenderer.invoke('service:show', slot, id, url, bounds, account),
    close: slot => ipcRenderer.invoke('service:close', slot),
    onStatus: listener => {
      const handler = (_event, slot, status, host) => listener(slot, status, host)
      ipcRenderer.on('service:status', handler)
      return () => ipcRenderer.removeListener('service:status', handler)
    },
  })
  contextBridge.exposeInMainWorld('ezspaceMacGmail', {
    configured: () => ipcRenderer.invoke('gmail:configured'),
    importClient: () => ipcRenderer.invoke('gmail:import'),
    connect: (panel, email) => ipcRenderer.invoke('gmail:connect', panel, email),
    read: panel => ipcRenderer.invoke('gmail:read', panel),
    disconnect: panel => ipcRenderer.invoke('gmail:disconnect', panel),
  })
}
