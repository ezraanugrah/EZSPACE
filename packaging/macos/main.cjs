const { app, BrowserWindow, dialog, session, shell } = require('electron')

const site = new URL('https://ezspaceid.vercel.app/')
let window

function safeHttps(value) {
  try {
    const url = new URL(value)
    if (url.protocol === 'https:' && !url.username && !url.password) return url
  } catch {
    return undefined
  }
}

function openExternal(url) {
  void shell.openExternal(url.href).catch(() => {
    dialog.showErrorBox('EZSPACE', 'Tautan gagal dibuka di browser.')
  })
}

async function openWindow() {
  window = new BrowserWindow({
    title: 'EZSPACE',
    width: 1230,
    height: 780,
    minWidth: 520,
    minHeight: 360,
    backgroundColor: '#0f0f14',
    webPreferences: {
      sandbox: true,
      contextIsolation: true,
      nodeIntegration: false,
      webSecurity: true,
      partition: 'persist:ezspace-web',
    },
  })
  const contents = window.webContents
  contents.setWindowOpenHandler(({ url }) => {
    const external = safeHttps(url)
    if (external) openExternal(external)
    return { action: 'deny' }
  })
  contents.on('will-navigate', event => {
    const url = safeHttps(event.url)
    if (url?.origin === site.origin) return
    event.preventDefault()
    if (url) openExternal(url)
  })
  contents.on('will-redirect', event => {
    if (safeHttps(event.url)?.origin !== site.origin) event.preventDefault()
  })
  window.on('closed', () => { window = undefined })
  try {
    await window.loadURL(site.href)
  } catch {
    if (window && !window.isDestroyed()) {
      dialog.showErrorBox('EZSPACE gagal dimuat', 'Periksa koneksi internet, lalu muat ulang dengan Command+R.')
    }
  }
}

app.setName('EZSPACE')
if (!app.requestSingleInstanceLock()) {
  app.quit()
} else {
  app.on('second-instance', () => {
    if (window?.isMinimized()) window.restore()
    window?.focus()
  })
  app.whenReady().then(() => {
    const webSession = session.fromPartition('persist:ezspace-web')
    webSession.setPermissionCheckHandler(() => false)
    webSession.setPermissionRequestHandler((_contents, _permission, callback) => callback(false))
    webSession.on('will-download', event => event.preventDefault())
    app.on('activate', () => {
      if (!window) void openWindow()
    })
    return openWindow()
  })
  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit()
  })
}
