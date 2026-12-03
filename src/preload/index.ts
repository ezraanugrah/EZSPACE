import { contextBridge, ipcRenderer } from 'electron'
import type { Profile, Workspace } from '../shared/layout'

contextBridge.exposeInMainWorld('ezspace', {
  readWorkspace: () => ipcRenderer.invoke('workspace:read'),
  setWorkspace: (workspace: Workspace) => ipcRenderer.invoke('workspace:set', workspace),
  openService: (id: string) => ipcRenderer.invoke('service:open', id),
  reload: (profile: Profile) => ipcRenderer.invoke('panel:reload', profile),
})
