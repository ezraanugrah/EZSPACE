import { contextBridge, ipcRenderer } from 'electron'
import type { Profile, Workspace } from '../shared/layout'

contextBridge.exposeInMainWorld('ezspace', {
  readWorkspace: () => ipcRenderer.invoke('workspace:read'),
  setWorkspace: (workspace: Workspace) => ipcRenderer.invoke('workspace:set', workspace),
  openService: (name: string) => ipcRenderer.invoke('service:open', name),
  reload: (profile: Profile) => ipcRenderer.invoke('panel:reload', profile),
})
