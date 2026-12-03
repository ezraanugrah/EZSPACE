import { createServer } from 'node:http'

const page = `<!doctype html>
<html lang="id"><head><meta charset="utf-8"><title>Sesi Uji EZSPACE</title><link rel="stylesheet" href="/style.css"></head>
<body><main><h1>Sesi uji lokal</h1><p>Atur label untuk memeriksa apakah sesi profil tersimpan secara terpisah.</p>
<form><label for="identity">Label sesi</label><input id="identity" required maxlength="40" autocomplete="off"><button>Simpan</button></form>
<dl><dt>Cookie</dt><dd id="cookie"></dd><dt>Local storage</dt><dd id="storage"></dd></dl>
</main><script src="/fixture.js"></script></body></html>`

const script = `
const identity = document.querySelector('#identity')
function render() {
  const cookie = document.cookie.match(/(?:^|; )identity=([^;]*)/)
  document.querySelector('#cookie').textContent = cookie ? decodeURIComponent(cookie[1]) : 'Kosong'
  document.querySelector('#storage').textContent = localStorage.getItem('identity') ?? 'Kosong'
}
document.querySelector('form').addEventListener('submit', event => {
  event.preventDefault()
  document.cookie = 'identity=' + encodeURIComponent(identity.value) + '; Max-Age=2592000; Path=/; SameSite=Strict'
  localStorage.setItem('identity', identity.value)
  render()
})
render()
`

const css = `
:root{color-scheme:dark;font:15px system-ui;background:#20202b;color:#f4f4f5}
body{margin:0}main{padding:26px}h1{font-size:20px;margin:0 0 12px}p,dt{color:#a1a1aa;line-height:1.5}
form{display:grid;gap:8px;margin:24px 0}input,button{font:inherit;border:1px solid #554777;border-radius:6px;padding:8px}
button{background:#6d28d9;color:white;cursor:pointer}dl{margin:0}dd{margin:0 0 12px;overflow-wrap:anywhere}
`

const assets = new Map([
  ['/', ['text/html; charset=utf-8', page]],
  ['/fixture.js', ['text/javascript; charset=utf-8', script]],
  ['/style.css', ['text/css; charset=utf-8', css]],
])

export function startFixture(port: number) {
  const server = createServer((request, response) => {
    const address = server.address()
    if (!address || typeof address === 'string' || request.headers.host !== `127.0.0.1:${address.port}`) {
      response.writeHead(403).end()
      return
    }
    const asset = request.method === 'GET' && assets.get(request.url ?? '')
    if (!asset) {
      response.writeHead(404).end()
      return
    }
    response.writeHead(200, {
      'Content-Type': asset[0],
      'Content-Security-Policy': "default-src 'none'; script-src 'self'; style-src 'self'; form-action 'none'; frame-ancestors 'none'",
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'no-store',
    }).end(asset[1])
  })
  return new Promise<{ origin: string; close: () => void }>((resolve, reject) => {
    server.once('error', reject)
    server.listen(port, '127.0.0.1', () => {
      const address = server.address()
      if (!address || typeof address === 'string') {
        server.close()
        reject(new Error('Fixture tidak memiliki port loopback'))
        return
      }
      resolve({ origin: `http://127.0.0.1:${address.port}`, close: () => server.close() })
    })
  })
}
