const assert = require('node:assert/strict')
const { mkdtemp, rm } = require('node:fs/promises')
const { tmpdir } = require('node:os')
const { join } = require('node:path')
const test = require('node:test')
const { _electron: electron } = require('playwright')
const { getLayout, initialWorkspace, validWorkspace } = require('../dist/electron/shared/layout.js')

test('layout memenuhi batas panel dan beralih ke profil aktif pada ukuran sempit', () => {
  const [a, b] = getLayout(800, 500, { ...initialWorkspace, mode: 'dual', ratio: 0.8 })
  assert.ok(a.width >= 250 && b.width >= 250)
  assert.equal(a.x + a.width + 12, b.x)
  assert.equal(b.x + b.width, 784)
  assert.deepEqual(getLayout(550, 500, { ...initialWorkspace, active: 'B' }).map(panel => panel.profile), ['B'])
  const triple = getLayout(1060, 680, initialWorkspace)
  assert.deepEqual(triple.map(panel => panel.profile), ['A', 'B', 'C'])
  assert.ok(triple.every(panel => panel.width >= 220))
  assert.equal(triple[0].x + triple[0].width + 12, triple[1].x)
  assert.equal(triple[1].x + triple[1].width + 12, triple[2].x)
  assert.equal(triple[2].x + triple[2].width, 1044)
  assert.equal(validWorkspace({ ...initialWorkspace, ratio: Infinity }), false)
})

test('versi web tidak memakai iframe untuk layanan yang menolak frame', () => {
  const { blocksFraming, services } = require('../dist/electron/shared/services.js')
  assert.ok(services.every(service => blocksFraming(service.url)))
  assert.equal(blocksFraming('https://example.com/'), false)
  assert.equal(blocksFraming('bukan url'), false)
})

test('akun 1–3 tersedia untuk layanan selain Google', () => {
  const { multiAccount, services } = require('../dist/electron/shared/services.js')
  assert.deepEqual(services.filter(service => multiAccount(service.url)).map(service => service.id),
    ['whatsapp', 'claude', 'chatgpt'])
  assert.equal(multiAccount('https://docs.google.com/'), false)
  assert.equal(multiAccount('https://example.com/'), true)
  assert.equal(multiAccount('bukan url'), false)
})

test('layanan bawaan mengikuti urutan Gmail, Drive, WhatsApp walau daftar sudah tersimpan', () => {
  const { orderServices, services } = require('../dist/electron/shared/services.js')
  assert.deepEqual(services.map(service => service.id), ['drive', 'whatsapp', 'claude', 'chatgpt'])
  const [drive, whatsapp, , chatgpt] = services
  const custom = { id: '6f1c2a40-0000-4000-8000-000000000000', name: 'Kantor', url: 'https://example.com/' }
  assert.deepEqual(orderServices([whatsapp, custom, chatgpt, drive]).map(service => service.id),
    ['drive', 'whatsapp', 'chatgpt', custom.id])
})

async function panels(app, expectedCount) {
  return app.evaluate(async ({ BrowserWindow }, count) => {
    const window = BrowserWindow.getAllWindows()[0]
    const views = window.contentView.children.filter(view => view.webContents !== window.webContents)
    if (count !== undefined && views.length !== count) return []
    return Promise.all(views.map(async view => ({
      bounds: view.getBounds(),
      session: await view.webContents.executeJavaScript(`({
        origin: location.origin,
        cookie: document.querySelector('#cookie')?.textContent,
        storage: document.querySelector('#storage')?.textContent,
        bridge: typeof window.ezspace,
        node: typeof window.require,
      })`),
    })))
  }, expectedCount)
}

async function waitForPanels(app, count) {
  for (let retry = 0; retry < 60; retry++) {
    const current = await panels(app, count)
    if (current.length === count && current.every(panel => panel.session.cookie)) return current
    await new Promise(resolve => setTimeout(resolve, 100))
  }
  throw new Error(`Gagal memuat ${count} panel fixture`)
}

async function setIdentities(app) {
  await app.evaluate(async ({ BrowserWindow }) => {
    const window = BrowserWindow.getAllWindows()[0]
    const views = window.contentView.children.filter(view => view.webContents !== window.webContents)
    await Promise.all(views.map((view, index) => view.webContents.executeJavaScript(`
      document.querySelector('#identity').value = 'Profil-${index}'
      document.querySelector('form').requestSubmit()
    `)))
  })
}

test('Electron memisahkan tiga sesi, mengubah layout, melepas view dan memulihkan workspace', { timeout: 60_000 }, async t => {
  const data = await mkdtemp(join(tmpdir(), 'ezspace-poc-'))
  let app
  t.after(async () => {
    if (app) await app.close()
    await rm(data, { recursive: true, force: true })
  })
  function launch(port = '0') {
    return electron.launch({
      args: [join(__dirname, '..')],
      env: { ...process.env, EZSPACE_TEST_DATA: data, EZSPACE_TEST_PORT: port },
      timeout: 15_000,
    })
  }

  app = await launch()
  const shell = await app.firstWindow()
  const layout = shell.getByRole('group', { name: 'Layout', exact: true })
  const triple = await waitForPanels(app, 3)
  const origin = triple[0].session.origin
  const port = new URL(origin).port
  const empty = { origin, cookie: 'Kosong', storage: 'Kosong', bridge: 'undefined', node: 'undefined' }
  assert.deepEqual(triple.map(panel => panel.session), [empty, empty, empty])
  await setIdentities(app)
  const identities = (await panels(app)).map(panel => panel.session)
  assert.deepEqual(identities.map(item => [item.cookie, item.storage]),
    [['Profil-0', 'Profil-0'], ['Profil-1', 'Profil-1'], ['Profil-2', 'Profil-2']])

  await layout.getByRole('button', { name: 'Layout 2' }).click()
  const first = await waitForPanels(app, 2)
  const saved = identities.slice(0, 2)
  assert.deepEqual(first.map(panel => panel.session), saved)

  const separator = shell.getByRole('separator')
  await separator.press('ArrowRight')
  await shell.waitForFunction(() => document.querySelector('[role="separator"]')?.getAttribute('aria-valuenow') === '55')
  const keyboardWidth = (await panels(app))[0].bounds.width
  assert.ok(keyboardWidth > first[0].bounds.width)
  const bounds = await separator.boundingBox()
  assert.ok(bounds)
  const x = bounds.x + bounds.width / 2
  const y = bounds.y + 15
  await shell.mouse.move(x, y)
  await shell.mouse.down()
  await shell.mouse.move(x + 30, y, { steps: 5 })
  await shell.mouse.up()
  await shell.waitForFunction(() => Number(document.querySelector('[role="separator"]')?.getAttribute('aria-valuenow')) > 55)
  const restoredRatio = await separator.getAttribute('aria-valuenow')
  assert.ok((await panels(app))[0].bounds.width > keyboardWidth)

  await assert.rejects(shell.evaluate(() => window.ezspace.setWorkspace({
    mode: 'dual', active: 'Z', ratio: 0.5,
  })), /Workspace tidak valid/)

  const originalSize = await app.evaluate(({ BrowserWindow }) => {
    const window = BrowserWindow.getAllWindows()[0]
    const size = window.getContentSize()
    window.setContentSize(550, size[1])
    return size
  })
  await waitForPanels(app, 1)
  await shell.getByRole('button', { name: 'Gmail 2' }).click()
  await shell.getByRole('heading', { name: 'Gmail 2' }).waitFor()
  assert.equal((await waitForPanels(app, 1))[0].session.cookie, 'Profil-1')
  await shell.getByRole('button', { name: 'Gmail 1' }).click()
  await shell.getByRole('heading', { name: 'Gmail 1' }).waitFor()
  assert.equal((await waitForPanels(app, 1))[0].session.cookie, 'Profil-0')
  await app.evaluate(({ BrowserWindow }, [width, height]) => {
    BrowserWindow.getAllWindows()[0].setContentSize(width, height)
  }, originalSize)
  await waitForPanels(app, 2)

  const baseline = await app.evaluate(({ webContents }) => webContents.getAllWebContents().length)
  for (let cycle = 0; cycle < 20; cycle++) {
    await layout.getByRole('button', { name: 'Layout 1' }).click()
    await waitForPanels(app, 1)
    assert.equal(await app.evaluate(({ webContents }) => webContents.getAllWebContents().length), baseline - 1)
    await layout.getByRole('button', { name: 'Layout 2' }).click()
    await waitForPanels(app, 2)
  }

  await app.evaluate(({ BrowserWindow }) => {
    const window = BrowserWindow.getAllWindows()[0]
    const view = window.contentView.children.find(view => view.webContents !== window.webContents)
    view.webContents.forcefullyCrashRenderer()
  })
  assert.equal((await waitForPanels(app, 1))[0].session.cookie, 'Profil-1')
  await shell.getByRole('button', { name: 'Muat ulang Profil A' }).click()
  const recovered = await waitForPanels(app, 2)
  assert.deepEqual(recovered.map(panel => panel.session.cookie).sort(), ['Profil-0', 'Profil-1'])

  await shell.getByRole('button', { name: 'Settings' }).click()
  await shell.getByLabel('Nama layanan').fill('Example')
  await shell.getByLabel('URL HTTPS').fill('http://example.com')
  await shell.getByRole('button', { name: 'Tambah layanan' }).click()
  await shell.getByRole('status').getByText('Masukkan nama dan URL HTTPS yang valid.').waitFor()
  await shell.getByLabel('URL HTTPS').fill('https://example.com')
  await shell.getByRole('button', { name: 'Tambah layanan' }).click()
  await shell.getByRole('button', { name: 'Example', exact: true }).waitFor()
  await shell.getByRole('button', { name: 'Hapus Drive', exact: true }).click()
  await shell.getByRole('button', { name: 'Drive', exact: true }).waitFor({ state: 'detached' })

  await app.close()
  app = undefined
  app = await launch(port)
  const relaunched = await app.firstWindow()
  assert.deepEqual((await waitForPanels(app, 2)).map(panel => panel.session), saved)
  assert.equal(await relaunched.getByRole('separator').getAttribute('aria-valuenow'), restoredRatio)
  await relaunched.getByRole('button', { name: 'Layout 3' }).click()
  assert.deepEqual((await waitForPanels(app, 3)).map(panel => panel.session), identities)
  await relaunched.getByRole('button', { name: 'Example', exact: true }).waitFor()
  assert.equal(await relaunched.getByRole('button', { name: 'Drive', exact: true }).count(), 0)
  await relaunched.getByRole('button', { name: 'Settings' }).click()
  await relaunched.getByRole('checkbox', { name: 'Gmail 3' }).click()
  assert.deepEqual((await waitForPanels(app, 2)).map(panel => panel.session), identities.slice(0, 2))
  await relaunched.getByRole('checkbox', { name: 'Gmail 3' }).click()
  assert.deepEqual((await waitForPanels(app, 3)).map(panel => panel.session), identities)
})
