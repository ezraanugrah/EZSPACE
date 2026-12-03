import { useEffect, useRef, useState } from 'react'
import { profileLabels } from '../shared/layout'
import type { Profile } from '../shared/layout'

declare const __GOOGLE_CLIENT_ID__: string

const scope = 'https://www.googleapis.com/auth/gmail.metadata'
const clientId = __GOOGLE_CLIENT_ID__

type Token = { access_token?: string; expires_in?: number; scope?: string }
type GoogleOAuth = {
  initTokenClient(config: {
    client_id: string
    scope: string
    login_hint: string
    include_granted_scopes: boolean
    callback: (token: Token) => void
    error_callback: () => void
  }): { requestAccessToken(): void }
}
type GmailWindow = Window & { google?: { accounts?: { oauth2?: GoogleOAuth } } }
type Header = { name: string; value: string }
type Message = { id: string; payload?: { headers?: Header[] } }
type Inbox = { email: string; messages: Message[] }

let googleClient: Promise<GoogleOAuth> | undefined

function loadGoogleClient() {
  googleClient ??= new Promise<GoogleOAuth>((resolve, reject) => {
    const script = document.createElement('script')
    script.src = 'https://accounts.google.com/gsi/client'
    script.onload = () => {
      const oauth = (window as GmailWindow).google?.accounts?.oauth2
      if (oauth) resolve(oauth)
      else reject(new Error('Google Identity Services tidak tersedia.'))
    }
    script.onerror = () => reject(new Error('Google Identity Services gagal dimuat.'))
    document.head.append(script)
  })
  return googleClient
}

async function readInbox(token: string, email: string, signal: AbortSignal): Promise<Inbox> {
  async function get<T>(path: string): Promise<T> {
    const result = await fetch(`https://gmail.googleapis.com/gmail/v1/users/me/${path}`, {
      headers: { Authorization: `Bearer ${token}` }, signal, cache: 'no-store', redirect: 'error',
    })
    if (!result.ok) throw new Error('Gmail API gagal membaca inbox.')
    return result.json()
  }

  const profile = await get<{ emailAddress: string }>('profile')
  if (profile.emailAddress.toLowerCase() !== email.toLowerCase()) {
    throw new Error('Akun Google yang dipilih berbeda. Coba lagi dengan alamat akun yang sama.')
  }
  const result = await get<{ messages?: { id: string }[] }>('messages?labelIds=INBOX&maxResults=10')
  const messages = await Promise.all((result.messages ?? []).map(({ id }) =>
    get<Message>(`messages/${encodeURIComponent(id)}?format=metadata&metadataHeaders=Subject&metadataHeaders=From`),
  ))
  return { email: profile.emailAddress, messages }
}

function messageHeader(message: Message, name: string) {
  return message.payload?.headers?.find(header => header.name.toLowerCase() === name)?.value
}

export function GmailPanel({ profile }: { profile: Profile }) {
  const [oauth, setOAuth] = useState<GoogleOAuth>()
  const [email, setEmail] = useState('')
  const [inbox, setInbox] = useState<Inbox>()
  const [status, setStatus] = useState('')
  const [busy, setBusy] = useState(false)
  const request = useRef<AbortController | undefined>(undefined)
  const expiry = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  useEffect(() => {
    let active = true
    if (clientId) loadGoogleClient().then(client => {
      if (active) setOAuth(client)
    }).catch(() => {
      if (active) setStatus('Dialog Google gagal dimuat. Muat ulang halaman atau buka Gmail.')
    })
    return () => {
      active = false
      request.current?.abort()
      clearTimeout(expiry.current)
    }
  }, [])

  function connect() {
    if (!oauth || busy) return
    const address = email.trim()
    const controller = new AbortController()
    request.current?.abort()
    request.current = controller
    setBusy(true)
    setStatus('')
    const fail = (message: string) => {
      if (controller.signal.aborted) return
      setStatus(message)
      setBusy(false)
    }
    try {
      oauth.initTokenClient({
        client_id: clientId,
        scope,
        login_hint: address,
        include_granted_scopes: false,
        error_callback: () => fail('Dialog Google ditutup atau diblokir. Coba lagi.'),
        callback: async token => {
          if (controller.signal.aborted) return
          if (!token.access_token || !token.scope?.split(' ').includes(scope)) {
            fail('Google belum memberi izin untuk menampilkan inbox.')
            return
          }
          try {
            const result = await readInbox(token.access_token, address, controller.signal)
            if (controller.signal.aborted) return
            setInbox(result)
            setBusy(false)
            expiry.current = setTimeout(() => {
              setInbox(undefined)
              setStatus('Sesi berakhir. Hubungkan kembali akun Gmail.')
            }, Math.max(0, Number(token.expires_in) * 1000 || 0))
          } catch (error) {
            fail(error instanceof Error ? error.message : 'Inbox gagal dimuat.')
          }
        },
      }).requestAccessToken()
    } catch {
      fail('Dialog Google tidak dapat dibuka. Coba lagi.')
    }
  }

  const inputId = `gmail-email-${profile}`
  return <div className="gmail-panel">
    {inbox ? <>
      <p className="gmail-account">{inbox.email}</p>
      <button type="button" onClick={() => {
        request.current?.abort()
        clearTimeout(expiry.current)
        setInbox(undefined)
        setEmail('')
      }}>Lepas akun dari panel</button>
      <h3>Inbox</h3>
      {inbox.messages.length ? <ul className="gmail-messages">
        {inbox.messages.map(message => <li key={message.id}>
          <strong>{messageHeader(message, 'subject') || '(Tanpa subjek)'}</strong>
          <span>{messageHeader(message, 'from')}</span>
        </li>)}
      </ul> : <p>Inbox kosong.</p>}
    </> : <>
      {clientId ? <form onSubmit={event => { event.preventDefault(); connect() }}>
        <label htmlFor={inputId}>Email untuk {profileLabels[profile]}</label>
        <input id={inputId} type="email" required maxLength={254} autoComplete="email"
          value={email} onChange={event => setEmail(event.target.value)} placeholder="nama@gmail.com" />
        <button type="submit" disabled={!oauth || busy}>{busy ? 'Menghubungkan…' : 'Lanjut dengan email'}</button>
      </form> : <p>Login di panel menunggu konfigurasi Google.</p>}
      <a href="https://mail.google.com/" target="_blank" rel="noopener noreferrer">Buka Gmail</a>
    </>}
    {status && <p role="status">{status}</p>}
  </div>
}
