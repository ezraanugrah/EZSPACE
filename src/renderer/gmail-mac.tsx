import { useEffect, useState } from 'react'
import { profileLabels } from '../shared/layout'
import type { Profile } from '../shared/layout'

type Mailbox = {
  email: string
  expiresAt: number
  messages: { id: string; subject: string; from: string }[]
}

declare global {
  interface Window {
    ezspaceMacGmail?: {
      configured: () => Promise<boolean>
      importClient: () => Promise<boolean>
      connect: (panel: Profile, email: string) => Promise<Mailbox>
      read: (panel: Profile) => Promise<Mailbox | null>
      disconnect: (panel: Profile) => Promise<void>
    }
  }
}

const clientUpdated = 'ezspace:desktop-gmail-client-updated'

export function MacGmailPanel({ profile }: { profile: Profile }) {
  const api = window.ezspaceMacGmail!
  const [configured, setConfigured] = useState(false)
  const [email, setEmail] = useState('')
  const [mailbox, setMailbox] = useState<Mailbox | null>(null)
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState('')
  const id = `gmail-mac-email-${profile}`

  useEffect(() => {
    let active = true
    function read() {
      void Promise.all([api.configured(), api.read(profile)]).then(([ready, saved]) => {
        if (!active) return
        setConfigured(ready)
        setMailbox(saved)
      }).catch(() => {
        if (active) setStatus('Gmail desktop gagal dimuat.')
      })
    }
    read()
    window.addEventListener(clientUpdated, read)
    return () => {
      active = false
      window.removeEventListener(clientUpdated, read)
    }
  }, [api, profile])

  useEffect(() => {
    if (!mailbox) return
    const timeout = setTimeout(() => {
      setMailbox(null)
      setStatus('Sesi berakhir. Hubungkan kembali akun Gmail.')
    }, Math.max(0, mailbox.expiresAt - Date.now()))
    return () => clearTimeout(timeout)
  }, [mailbox])

  function run(action: () => Promise<void>) {
    setBusy(true)
    setStatus('')
    void action().catch((error: unknown) => {
      const message = error instanceof Error ? error.message.replace(/^Error invoking remote method '[^']+': Error: /, '') : 'Gmail gagal dimuat.'
      setStatus(message)
    }).finally(() => setBusy(false))
  }

  return <div className="gmail-panel">
    {mailbox ? <>
      <p className="gmail-account">{mailbox.email}</p>
      <button type="button" disabled={busy} onClick={() => run(async () => {
        await api.disconnect(profile)
        setMailbox(null)
      })}>Lepas akun dari panel</button>
      <h3>Inbox</h3>
      {mailbox.messages.length ? <ul className="gmail-messages">
        {mailbox.messages.map(message => <li key={message.id}>
          <strong>{message.subject}</strong>
          <span>{message.from}</span>
        </li>)}
      </ul> : <p>Inbox kosong.</p>}
    </> : <>
      <form onSubmit={event => {
        event.preventDefault()
        run(async () => {
          setMailbox(await api.connect(profile, email.trim()))
          setStatus('')
        })
        setStatus('Selesaikan verifikasi Google di browser. EZSPACE akan kembali ke panel ini.')
      }}>
        <label htmlFor={id}>Email untuk {profileLabels[profile]}</label>
        <input id={id} type="email" required maxLength={254} autoComplete="email"
          value={email} onChange={event => setEmail(event.target.value)} placeholder="nama@gmail.com" />
        <button type="submit" disabled={!configured || busy}>{busy ? 'Menunggu…' : 'Hubungkan Gmail'}</button>
      </form>
      {!configured && <>
        <p>Untuk pengaturan pertama, pilih file JSON OAuth Desktop dari Google Cloud.</p>
        <button type="button" disabled={busy} onClick={() => run(async () => {
          if (await api.importClient()) window.dispatchEvent(new Event(clientUpdated))
        })}>Impor konfigurasi Google</button>
      </>}
    </>}
    {status && <p role="status">{status}</p>}
  </div>
}
