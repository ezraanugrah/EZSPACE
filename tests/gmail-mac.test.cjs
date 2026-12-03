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
