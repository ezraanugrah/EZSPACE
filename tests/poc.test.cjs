const assert = require('node:assert/strict')
const { mkdtemp, rm } = require('node:fs/promises')
const { tmpdir } = require('node:os')
const { join } = require('node:path')
const test = require('node:test')
const { _electron: electron } = require('playwright')
const { getLayout, initialWorkspace, validWorkspace } = require('../dist/electron/shared/layout.js')

test('layout memenuhi batas panel dan beralih ke profil aktif pada ukuran sempit', () => {
  const [a, b] = getLayout(800, 500, { ...initialWorkspace, ratio: 0.8 })
  assert.ok(a.width >= 250 && b.width >= 250)
  assert.equal(a.x + a.width + 12, b.x)
  assert.equal(b.x + b.width, 784)
  assert.deepEqual(getLayout(550, 500, { ...initialWorkspace, active: 'B' }).map(panel => panel.profile), ['B'])
  assert.equal(validWorkspace({ ...initialWorkspace, ratio: Infinity }), false)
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

test('Electron memisahkan dua sesi, mengubah layout, melepas view dan memulihkan workspace', { timeout: 60_000 }, async t => {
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
  const first = await waitForPanels(app, 2)
  const origin = first[0].session.origin
  const port = new URL(origin).port
  const empty = { origin, cookie: 'Kosong', storage: 'Kosong', bridge: 'undefined', node: 'undefined' }
  assert.deepEqual(first.map(panel => panel.session), [empty, empty])
  await setIdentities(app)
  const saved = (await panels(app)).map(panel => panel.session)
  assert.deepEqual(saved.map(item => [item.cookie, item.storage]), [['Profil-0', 'Profil-0'], ['Profil-1', 'Profil-1']])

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
  await shell.getByRole('button', { name: 'Profil B' }).click()
  await shell.getByRole('heading', { name: 'Profil B' }).waitFor()
  assert.equal((await waitForPanels(app, 1))[0].session.cookie, 'Profil-1')
  await shell.getByRole('button', { name: 'Profil A' }).click()
  await shell.getByRole('heading', { name: 'Profil A' }).waitFor()
  assert.equal((await waitForPanels(app, 1))[0].session.cookie, 'Profil-0')
  await app.evaluate(({ BrowserWindow }, [width, height]) => {
    BrowserWindow.getAllWindows()[0].setContentSize(width, height)
  }, originalSize)
  await waitForPanels(app, 2)

  const baseline = await app.evaluate(({ webContents }) => webContents.getAllWebContents().length)
  const single = shell.getByRole('button', { name: 'Single panel' })
  const dual = shell.getByRole('button', { name: 'Dual panel' })
  for (let cycle = 0; cycle < 20; cycle++) {
    await single.click()
    await waitForPanels(app, 1)
    assert.equal(await app.evaluate(({ webContents }) => webContents.getAllWebContents().length), baseline - 1)
    await dual.click()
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

  await app.close()
  app = undefined
  app = await launch(port)
  const relaunched = await app.firstWindow()
  assert.deepEqual((await waitForPanels(app, 2)).map(panel => panel.session), saved)
  assert.equal(await relaunched.getByRole('separator').getAttribute('aria-valuenow'), restoredRatio)
})
