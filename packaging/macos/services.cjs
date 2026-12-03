const { WebContentsView, session } = require('electron')
const { createHash } = require('node:crypto')

function serviceUrl(input) {
  if (typeof input !== 'string' || input.length > 2048) return
  try {
    const url = new URL(input)
    if (url.protocol === 'https:' && !url.username && !url.password) return url
  } catch {
    return
  }
}

function googleLogin(host) {
  return host === 'accounts.google.com' || host === 'mail.google.com'
}

// Preset sign-in origins a service may move its panel to, such as ChatGPT's email login.
// Google sign-in stays out because it has to go through the system browser.
const loginOrigins = new Map([
  ['https://chatgpt.com', ['https://auth.openai.com']],
])

function panelNavigation(service, input) {
  const target = serviceUrl(input)
  if (!target || googleLogin(target.hostname)) return false
  return target.origin === service.origin || Boolean(loginOrigins.get(service.origin)?.includes(target.origin))
}

const accounts = ['A', 'B', 'C']

// Account A keeps the partition name used before accounts existed, so existing logins survive.
function servicePartition(id, account, origin) {
  const seed = account === 'A' ? `${id}:${origin}` : `${id}:${account}:${origin}`
  return `persist:workspace-service-${createHash('sha256').update(seed).digest('hex')}`
}

function serviceBounds(bounds, [width, height]) {
  if (!bounds || !['x', 'y', 'width', 'height'].every(key => Number.isFinite(bounds[key]))) return
  const x = Math.max(0, Math.min(width, Math.round(bounds.x)))
  const y = Math.max(0, Math.min(height, Math.round(bounds.y)))
  const right = Math.max(x, Math.min(width, Math.round(bounds.x + bounds.width)))
  const bottom = Math.max(y, Math.min(height, Math.round(bounds.y + bounds.height)))
  return { x, y, width: right - x, height: bottom - y }
}

function installServiceViews(window, register) {
  const views = new Map()
  const configured = new WeakSet()

  function close(slot) {
    const record = views.get(slot)
    if (!record) return
    views.delete(slot)
    window.contentView.removeChildView(record.view)
    if (!record.view.webContents.isDestroyed()) record.view.webContents.close()
  }

  // `host` names the site the panel refused to open, so the user knows which step needs the browser.
  function notify(slot, status, host) {
    if (!window.webContents.isDestroyed()) window.webContents.send('service:status', slot, status, host)
  }

  function attach(slot, id, url, bounds, account) {
    const key = `${id}:${account}:${url.href}`
    const existing = views.get(slot)
    if (existing?.key === key) {
      existing.view.setBounds(bounds)
      return
    }
    close(slot)
    if (googleLogin(url.hostname)) {
      notify(slot, 'external', url.host)
      return
    }

    const isolated = session.fromPartition(servicePartition(id, account, url.origin))
    if (!configured.has(isolated)) {
      configured.add(isolated)
      isolated.setPermissionCheckHandler(() => false)
      isolated.setPermissionRequestHandler((_contents, _permission, callback) => callback(false))
      isolated.on('will-download', event => event.preventDefault())
      isolated.webRequest.onBeforeRequest({ urls: ['https://accounts.google.com/*', 'https://mail.google.com/*'] },
        (details, callback) => callback({ cancel: ['mainFrame', 'subFrame'].includes(details.resourceType) }))
    }

    if (url.hostname === 'web.whatsapp.com') {
      // WhatsApp Web checks the Chromium product token in the user agent.
      const chromiumAgent = isolated.getUserAgent().replace(/\s+(?:Electron|EZSPACE|ezspace-web)\/[^\s]+/gi, '')
      isolated.setUserAgent(chromiumAgent)
    }
    const view = new WebContentsView({
      webPreferences: {
        session: isolated,
        sandbox: true,
        contextIsolation: true,
        nodeIntegration: false,
        webSecurity: true,
      },
    })
    const record = { key, view }
    views.set(slot, record)
    window.contentView.addChildView(view)
    view.setBounds(bounds)
    view.setVisible(false)
    notify(slot, 'loading')

    const contents = view.webContents
    let externalRequired = false
    let externalHost
    function showStatus(status) {
      if (views.get(slot) !== record) return
      view.setVisible(status === 'ready')
      notify(slot, status, status === 'external' ? externalHost : undefined)
    }
    function requireBrowser(target) {
      externalRequired = true
      externalHost = serviceUrl(target)?.host
      showStatus('external')
    }
    function allowNavigation(event) {
      if (panelNavigation(url, event.url)) return
      event.preventDefault()
      requireBrowser(event.url)
    }
    contents.setWindowOpenHandler(details => {
      requireBrowser(details.url)
      return { action: 'deny' }
    })
    contents.on('will-navigate', allowNavigation)
    contents.on('will-redirect', event => {
      if (event.isMainFrame) allowNavigation(event)
    })
    // did-start-loading also fires for subframes, while did-finish-load only fires for the main frame.
    // Tracking subframes hid a loaded panel for good, e.g. WhatsApp after the QR is scanned.
    contents.on('did-start-navigation', event => {
      if (event.isMainFrame && !event.isSameDocument) showStatus('loading')
    })
    contents.on('did-finish-load', () => showStatus(externalRequired ? 'external' : 'ready'))
    contents.on('render-process-gone', () => showStatus('failed'))
    void contents.loadURL(url.href).catch(() => {
      if (views.get(slot) !== record || contents.isDestroyed()) return
      showStatus(externalRequired ? 'external' : 'failed')
    })
  }

  register('service:show', (slot, id, value, requested, account = 'A') => {
    if (!accounts.includes(slot) || !accounts.includes(account)
      || typeof id !== 'string' || !/^[a-z0-9-]{1,48}$/.test(id)) {
      throw new Error('Layanan workspace tidak valid.')
    }
    const url = serviceUrl(value)
    const bounds = serviceBounds(requested, window.getContentSize())
    if (!url || !bounds) throw new Error('URL atau ukuran panel tidak valid.')
    attach(slot, id, url, bounds, account)
  })
  register('service:close', slot => {
    if (!accounts.includes(slot)) throw new Error('Panel workspace tidak valid.')
    close(slot)
  })

  function closeAll() {
    for (const slot of views.keys()) close(slot)
  }
  window.webContents.on('did-start-navigation', event => {
    if (event.isMainFrame && !event.isSameDocument) closeAll()
  })
  window.on('close', closeAll)
}

module.exports = { installServiceViews, panelNavigation, serviceBounds, servicePartition, serviceUrl }
