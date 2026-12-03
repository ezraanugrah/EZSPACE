const assert = require('node:assert/strict')
const { createHash } = require('node:crypto')
const test = require('node:test')
const { parseClient, waitForGoogle } = require('../packaging/macos/gmail.cjs')

const desktop = { client_id: 'test.apps.googleusercontent.com' }

test('impor menerima konfigurasi Desktop app dan menolak client Web', () => {
  assert.equal(parseClient({ installed: desktop }).installed.client_id, desktop.client_id)
  assert.throws(() => parseClient({ web: desktop }), /Desktop app/)
})

test('OAuth desktop menggunakan PKCE dan memvalidasi state callback', { timeout: 5000 }, async () => {
  let challenge
  const callback = await waitForGoogle(desktop, 'test@example.com', async address => {
    const google = new URL(address)
    assert.equal(google.origin, 'https://accounts.google.com')
    assert.equal(google.searchParams.get('login_hint'), 'test@example.com')
    assert.equal(google.searchParams.get('code_challenge_method'), 'S256')
    challenge = google.searchParams.get('code_challenge')
    const redirect = new URL(google.searchParams.get('redirect_uri'))
    assert.equal(redirect.hostname, '127.0.0.1')
    redirect.search = new URLSearchParams({ state: 'wrong', code: 'fake-code' })
    assert.equal((await fetch(redirect)).status, 400)
    redirect.searchParams.set('state', google.searchParams.get('state'))
    assert.equal((await fetch(redirect)).status, 200)
  })
  assert.equal(callback.code, 'fake-code')
  assert.equal(createHash('sha256').update(callback.verifier).digest('base64url'), challenge)
})

test('panel layanan hanya menerima HTTPS dan tetap dalam ukuran jendela', () => {
  const { serviceBounds, serviceUrl } = require('../packaging/macos/services.cjs')
  assert.equal(serviceUrl('https://example.com').href, 'https://example.com/')
  for (const value of ['http://example.com', 'file:///etc/hosts', 'https://user:pass@example.com', null]) {
    assert.equal(serviceUrl(value), undefined)
  }
  assert.deepEqual(serviceBounds({ x: -30, y: 10, width: 500, height: 1000 }, [250, 600]),
    { x: 0, y: 10, width: 250, height: 590 })
  assert.equal(serviceBounds({ x: 0, y: 0, width: Infinity, height: 100 }, [250, 600]), undefined)
})

test('akun 1 memakai sesi lama, akun 2 dan 3 memakai sesi sendiri', () => {
  const { servicePartition } = require('../packaging/macos/services.cjs')
  const origin = 'https://web.whatsapp.com'
  const legacy = 'persist:workspace-service-' + createHash('sha256').update(`whatsapp:${origin}`).digest('hex')
  assert.equal(servicePartition('whatsapp', 'A', origin), legacy)
  const names = ['A', 'B', 'C'].map(account => servicePartition('whatsapp', account, origin))
  assert.equal(new Set(names).size, 3)
  assert.notEqual(servicePartition('claude', 'B', 'https://claude.ai'), servicePartition('chatgpt', 'B', 'https://claude.ai'))
})

test('panel ChatGPT boleh pindah ke login email OpenAI, bukan ke domain lain', () => {
  const { panelNavigation } = require('../packaging/macos/services.cjs')
  const chatgpt = new URL('https://chatgpt.com/')
  assert.equal(panelNavigation(chatgpt, 'https://chatgpt.com/auth/login'), true)
  assert.equal(panelNavigation(chatgpt, 'https://auth.openai.com/log-in'), true)
  assert.equal(panelNavigation(chatgpt, 'https://accounts.google.com/o/oauth2/auth'), false)
  assert.equal(panelNavigation(chatgpt, 'https://login.microsoftonline.com/'), false)
  assert.equal(panelNavigation(chatgpt, 'http://auth.openai.com/log-in'), false)
  assert.equal(panelNavigation(new URL('https://claude.ai/'), 'https://auth.openai.com/log-in'), false)
})
