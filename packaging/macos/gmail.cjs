const { createHash, randomBytes } = require('node:crypto')
const { createServer } = require('node:http')

const scope = 'https://www.googleapis.com/auth/gmail.metadata'

function parseClient(data) {
  const client = data?.installed
  if (typeof client?.client_id !== 'string' || !/^[\w-]{1,200}\.apps\.googleusercontent\.com$/.test(client.client_id)
    || (client.client_secret !== undefined && (typeof client.client_secret !== 'string' || client.client_secret.length > 200))) {
    throw new Error('Pilih JSON OAuth Client ID tipe Desktop app dari Google Cloud.')
  }
  return { installed: { client_id: client.client_id, client_secret: client.client_secret } }
}

function waitForGoogle(client, email, openBrowser) {
  const state = randomBytes(32).toString('base64url')
  const verifier = randomBytes(32).toString('base64url')
  const challenge = createHash('sha256').update(verifier).digest('base64url')

  return new Promise((resolve, reject) => {
    let redirect
    let completed = false
    const server = createServer((request, response) => {
      const headers = { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store', Connection: 'close' }
      if (!redirect || request.method !== 'GET' || request.headers.host !== redirect.host
        || !request.url?.startsWith('/google/callback?')) {
        response.writeHead(404, headers).end()
        return
      }
      const url = new URL(request.url, redirect)
      if (url.searchParams.get('state') !== state || completed) {
        response.writeHead(400, headers).end('Respons Google tidak cocok.')
        return
      }
      const code = url.searchParams.get('code')
      if (!code || url.searchParams.has('error')) {
        response.writeHead(200, headers).end('Akun belum terhubung. Kamu bisa kembali ke EZSPACE.')
        finish(new Error('Google tidak memberi izin. Coba lagi dari EZSPACE.'))
        return
      }
      response.writeHead(200, headers).end('Verifikasi selesai. Kamu bisa menutup tab ini dan kembali ke EZSPACE.')
      finish(null, { code, verifier, redirect: redirect.href })
    })

    function finish(error, result) {
      if (completed) return
      completed = true
      clearTimeout(timeout)
      server.close()
      if (error) reject(error)
      else resolve(result)
    }

    const timeout = setTimeout(() => finish(new Error('Waktu login habis. Coba lagi dari EZSPACE.')), 180_000)
    server.once('error', () => finish(new Error('Callback lokal tidak bisa dibuka.')))
    server.listen(0, '127.0.0.1', () => {
      if (completed) return
      redirect = new URL(`http://127.0.0.1:${server.address().port}/google/callback`)
      const url = new URL('https://accounts.google.com/o/oauth2/v2/auth')
      url.search = new URLSearchParams({
        client_id: client.client_id, redirect_uri: redirect.href,
        response_type: 'code', scope, state, code_challenge: challenge,
        code_challenge_method: 'S256', login_hint: email, prompt: 'select_account',
      })
      Promise.resolve().then(() => openBrowser(url.href)).catch(() => {
        finish(new Error('Browser sistem gagal dibuka.'))
      })
    })
  })
}

async function authorize(client, email, openBrowser) {
  const { code, verifier, redirect } = await waitForGoogle(client, email, openBrowser)
  const fields = new URLSearchParams({
    client_id: client.client_id, grant_type: 'authorization_code', code,
    code_verifier: verifier, redirect_uri: redirect,
  })
  if (client.client_secret) fields.set('client_secret', client.client_secret)
  const response = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST', body: fields, redirect: 'error', signal: AbortSignal.timeout(20_000),
  })
  if (!response.ok) throw new Error('Google gagal menyelesaikan login. Periksa konfigurasi OAuth Desktop dan akun uji.')
  const token = await response.json()
  if (typeof token.access_token !== 'string' || !Number.isFinite(token.expires_in)
    || token.expires_in < 1 || !token.scope?.split(' ').includes(scope)) {
    throw new Error('Google belum memberi izin metadata Gmail.')
  }
  return { token: token.access_token, expiresAt: Date.now() + token.expires_in * 1000 }
}

async function inbox(session, email) {
  async function get(path) {
    const response = await fetch(`https://gmail.googleapis.com/gmail/v1/users/me/${path}`, {
      headers: { Authorization: `Bearer ${session.token}` },
      redirect: 'error', signal: AbortSignal.timeout(20_000),
    })
    if (!response.ok) throw new Error('Inbox gagal dimuat. Pastikan Gmail API aktif atau hubungkan ulang akun.')
    return response.json()
  }
  const profile = await get('profile')
  if (profile.emailAddress?.toLowerCase() !== email.toLowerCase()) {
    throw new Error('Akun Google yang dipilih berbeda dari email yang dimasukkan.')
  }
  const list = await get('messages?labelIds=INBOX&maxResults=10')
  const messages = await Promise.all((list.messages ?? []).map(async ({ id }) => {
    const message = await get(`messages/${encodeURIComponent(id)}?format=metadata&metadataHeaders=Subject&metadataHeaders=From`)
    const headers = message.payload?.headers ?? []
    const field = name => headers.find(item => item.name.toLowerCase() === name)?.value
    return { id, subject: field('subject') || '(Tanpa subjek)', from: field('from') || '' }
  }))
  return { email: profile.emailAddress, messages, expiresAt: session.expiresAt }
}

module.exports = { authorize, inbox, parseClient, waitForGoogle }
