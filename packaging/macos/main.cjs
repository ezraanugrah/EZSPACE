const { app, BrowserWindow, dialog, ipcMain, safeStorage, session, shell } = require('electron')
const { readFile, writeFile, rename } = require('node:fs/promises')
const { join } = require('node:path')
const { authorize, inbox, parseClient } = require('./gmail.cjs')
const { installServiceViews, serviceUrl } = require('./services.cjs')

const site = new URL('https://ezspaceid.vercel.app/')
let window
let client
let connecting = false
let importing = false
const mailboxes = new Map()
const configFile = () => join(app.getPath('userData'), 'gmail-desktop-client.enc')

function shellHandler(channel, callback) {
  ipcMain.handle(channel, (event, ...args) => {
    const frame = event.senderFrame
    if (event.sender !== window?.webContents || !frame || frame.parent
      || serviceUrl(frame.url)?.origin !== site.origin) {
      throw new Error('Sumber permintaan EZSPACE tidak valid.')
    }
    return callback(...args)
  })
}

const gmailHandler = (name, callback) => shellHandler('gmail:' + name, callback)

function validPanel(panel) {
  if (!['A', 'B', 'C'].includes(panel)) throw new Error('Panel Gmail tidak valid.')
}

gmailHandler('configured', () => Boolean(client))
gmailHandler('import', async () => {
  if (connecting || importing) throw new Error('Selesaikan pengaturan Gmail yang sedang berlangsung.')
  importing = true
  try {
    const selection = await dialog.showOpenDialog(window, {
      title: 'Pilih konfigurasi OAuth Desktop dari Google Cloud',
      properties: ['openFile'],
      filters: [{ name: 'Google OAuth Desktop', extensions: ['json'] }],
    })
    if (selection.canceled) return false
    if (!safeStorage.isEncryptionAvailable()) throw new Error('Penyimpanan aman macOS tidak tersedia.')
    const file = await readFile(selection.filePaths[0], 'utf8')
    if (file.length > 8192) throw new Error('File konfigurasi terlalu besar.')
    let config
    try {
      config = parseClient(JSON.parse(file))
    } catch {
      throw new Error('Pilih JSON OAuth Client ID tipe Desktop app dari Google Cloud.')
    }
    const path = configFile()
    await writeFile(path + '.tmp', safeStorage.encryptString(JSON.stringify(config)), { mode: 0o600 })
    await rename(path + '.tmp', path)
    client = config.installed
    mailboxes.clear()
    return true
  } finally {
    importing = false
  }
})

gmailHandler('connect', async (panel, email) => {
  validPanel(panel)
  if (typeof email !== 'string' || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error('Masukkan alamat email yang valid.')
  }
  if (!client) throw new Error('Impor konfigurasi Google Desktop dulu.')
  if (connecting || importing) throw new Error('Selesaikan pengaturan Gmail yang sedang berlangsung.')
  connecting = true
  try {
    const session = await authorize(client, email, url => shell.openExternal(url))
    const mailbox = await inbox(session, email)
    mailboxes.set(panel, mailbox)
    return mailbox
  } finally {
    connecting = false
    if (window?.isMinimized()) window.restore()
    if (window) app.focus({ steal: true })
  }
})

gmailHandler('read', panel => {
  validPanel(panel)
  const mailbox = mailboxes.get(panel)
  if (mailbox && mailbox.expiresAt > Date.now()) return mailbox
  mailboxes.delete(panel)
  return null
})
gmailHandler('disconnect', panel => {
  validPanel(panel)
  mailboxes.delete(panel)
})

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
      preload: join(__dirname, 'preload.cjs'),
    },
  })
  installServiceViews(window, (channel, callback) => {
    ipcMain.removeHandler(channel)
    shellHandler(channel, callback)
  })
  const contents = window.webContents
  contents.setWindowOpenHandler(({ url }) => {
    const external = serviceUrl(url)
    if (external) openExternal(external)
    return { action: 'deny' }
  })
  contents.on('will-navigate', event => {
    const url = serviceUrl(event.url)
    if (url?.origin === site.origin) return
    event.preventDefault()
    if (url) openExternal(url)
  })
  contents.on('will-redirect', event => {
    if (serviceUrl(event.url)?.origin !== site.origin) event.preventDefault()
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
  app.whenReady().then(async () => {
    try {
      if (safeStorage.isEncryptionAvailable()) {
        const config = safeStorage.decryptString(await readFile(configFile()))
        client = parseClient(JSON.parse(config)).installed
      }
    } catch {
      client = undefined
    }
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
