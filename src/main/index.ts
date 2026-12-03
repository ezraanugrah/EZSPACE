import { app, BrowserWindow, dialog, ipcMain, session, shell, WebContentsView } from 'electron'
import type { IpcMainInvokeEvent, Session } from 'electron'
import { readFileSync, renameSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { startFixture } from './fixture'
import { getLayout, initialWorkspace, profiles, validWorkspace } from '../shared/layout'
import { services } from '../shared/services'
import type { Profile, Workspace } from '../shared/layout'

const shellPath = join(__dirname, '../../shell/index.html')
const shellUrl = pathToFileURL(shellPath).href
const testDataPath = process.env.EZSPACE_TEST_DATA
if (testDataPath && !app.isPackaged) app.setPath('userData', testDataPath)
const configPath = join(app.getPath('userData'), 'workspace.json')
let window: BrowserWindow | undefined
let workspace = readWorkspace()
let fixture: Awaited<ReturnType<typeof startFixture>>
const views = new Map<Profile, WebContentsView>()
const configuredSessions = new WeakSet<Session>()
let frame: NodeJS.Immediate | undefined

function readWorkspace(): Workspace {
  try {
    const saved: unknown = JSON.parse(readFileSync(configPath, 'utf8'))
    if (validWorkspace(saved)) return saved
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') console.warn('Workspace tidak bisa dipulihkan.')
  }
  return { ...initialWorkspace }
}

function createView(profile: Profile) {
  const partition = session.fromPartition(`persist:ezspace-poc-${profile}`)
  if (!configuredSessions.has(partition)) {
    partition.setPermissionCheckHandler(() => false)
    partition.setPermissionRequestHandler((_contents, _permission, callback) => callback(false))
    partition.on('will-download', event => event.preventDefault())
    partition.webRequest.onBeforeRequest((request, callback) => {
      callback({ cancel: !request.url.startsWith(`${fixture.origin}/`) })
    })
    configuredSessions.add(partition)
  }
  const view = new WebContentsView({
    webPreferences: {
      session: partition,
      sandbox: true,
      contextIsolation: true,
      nodeIntegration: false,
      webSecurity: true,
    },
  })
  const contents = view.webContents
  contents.setWindowOpenHandler(() => ({ action: 'deny' }))
  contents.on('will-frame-navigate', event => {
    if (!event.isMainFrame || event.url !== `${fixture.origin}/`) event.preventDefault()
  })
  contents.on('will-redirect', event => event.preventDefault())
  contents.on('render-process-gone', () => {
    if (views.get(profile) === view) removeView(profile)
  })
  void contents.loadURL(fixture.origin).catch(() => {
    if (views.get(profile) === view) removeView(profile)
  })
  return view
}

function removeView(profile: Profile) {
  const view = views.get(profile)
  if (!view) return
  views.delete(profile)
  window?.contentView.removeChildView(view)
  if (!view.webContents.isDestroyed()) view.webContents.close()
}

function layoutViews() {
  if (!window || window.isDestroyed()) return
  const [width, height] = window.getContentSize()
  const panels = getLayout(width, height, workspace)
  for (const profile of views.keys()) {
    if (!panels.some(panel => panel.profile === profile)) removeView(profile)
  }
  for (const { profile, ...bounds } of panels) {
    let view = views.get(profile)
    if (!view) {
      view = createView(profile)
      views.set(profile, view)
      window.contentView.addChildView(view)
    }
    view.setBounds(bounds)
  }
}

function queueLayout() {
  if (frame) return
  frame = setImmediate(() => {
    frame = undefined
    layoutViews()
  })
}

function requireShell(event: IpcMainInvokeEvent) {
  const senderFrame = event.senderFrame
  if (event.sender !== window?.webContents || !senderFrame
    || senderFrame !== event.sender.mainFrame || senderFrame.url !== shellUrl) {
    throw new Error('Pengirim IPC tidak valid')
  }
}

ipcMain.handle('workspace:read', event => {
  requireShell(event)
  return workspace
})
ipcMain.handle('workspace:set', (event, value: unknown) => {
  requireShell(event)
  if (!validWorkspace(value)) throw new Error('Workspace tidak valid')
  const { mode, active, ratio, links, hiddenProfiles } = value
  const next = { mode, active, ratio, links, hiddenProfiles }
  writeFileSync(`${configPath}.tmp`, JSON.stringify(next), { mode: 0o600 })
  renameSync(`${configPath}.tmp`, configPath)
  workspace = next
  layoutViews()
  return workspace
})
ipcMain.handle('panel:reload', (event, profile: Profile) => {
  requireShell(event)
  if (!profiles.includes(profile)) throw new Error('Profil tidak valid')
  if (views.has(profile)) views.get(profile)?.webContents.reload()
  else layoutViews()
})

ipcMain.handle('service:open', (event, id: unknown) => {
  requireShell(event)
  const service = (workspace.links ?? services).find(item => item.id === id)
  if (!service) throw new Error('Layanan tidak valid')
  return shell.openExternal(service.url)
})

async function openWindow() {
  window = new BrowserWindow({
    title: 'EZSPACE',
    width: 1060,
    height: 680,
    minWidth: 550,
    minHeight: 370,
    backgroundColor: '#0f0f14',
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: true,
      contextIsolation: true,
      nodeIntegration: false,
      webSecurity: true,
    },
  })
  window.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
  window.webContents.on('will-navigate', event => event.preventDefault())
  window.on('resize', queueLayout)
  window.on('close', () => {
    if (frame) clearImmediate(frame)
    frame = undefined
    for (const profile of views.keys()) removeView(profile)
  })
  window.on('closed', () => { window = undefined })
  await window.loadFile(shellPath)
  layoutViews()
}

if (!app.requestSingleInstanceLock()) {
  app.quit()
} else {
  app.on('second-instance', () => window?.focus())
  app.whenReady().then(async () => {
    const port = testDataPath && !app.isPackaged ? Number(process.env.EZSPACE_TEST_PORT ?? 0) : 48739
    fixture = await startFixture(port)
    await openWindow()
    app.on('activate', () => {
      if (!window) void openWindow()
    })
  }).catch((error: Error) => {
    dialog.showErrorBox('EZSPACE gagal dibuka', error.message)
    app.quit()
  })
  app.on('window-all-closed', () => app.quit())
  app.on('will-quit', () => fixture?.close())
}
