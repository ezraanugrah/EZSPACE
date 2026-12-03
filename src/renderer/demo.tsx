import { useState } from 'react'
import { initialWorkspace, validWorkspace } from '../shared/layout'
import type { Profile, Workspace } from '../shared/layout'

const workspaceKey = 'ezspace-demo:workspace'

export const browserWorkspace = {
  async readWorkspace(): Promise<Workspace> {
    try {
      const raw = localStorage.getItem(workspaceKey)
      const value: unknown = raw ? JSON.parse(raw) : null
      if (validWorkspace(value)) return value
    } catch {
      // Corrupt or unavailable storage starts the demo with the default layout.
    }
    return initialWorkspace
  },
  async setWorkspace(workspace: Workspace) {
    localStorage.setItem(workspaceKey, JSON.stringify(workspace))
    return workspace
  },
}

export function DemoPanel({ profile }: { profile: Profile }) {
  const key = `ezspace-demo:label:${profile}`
  const [label, setLabel] = useState(() => {
    try {
      return localStorage.getItem(key) ?? ''
    } catch {
      return ''
    }
  })
  const [draft, setDraft] = useState(label)
  const [status, setStatus] = useState('')

  return <div className="demo-panel">
    <h3>Sesi demo</h3>
    <p>Coba simpan label berbeda untuk tiap profil. Label demo tersimpan di browser ini.</p>
    <form onSubmit={event => {
      event.preventDefault()
      const value = draft.trim()
      if (!value) return
      try {
        localStorage.setItem(key, value)
        setLabel(value)
        setStatus('Label disimpan.')
      } catch {
        setStatus('Penyimpanan browser tidak tersedia.')
      }
    }}>
      <label htmlFor={`label-${profile}`}>Label Profil {profile}</label>
      <input id={`label-${profile}`} value={draft} maxLength={40} required autoComplete="off"
        onChange={event => { setDraft(event.target.value); setStatus('') }} />
      <button type="submit">Simpan</button>
    </form>
    <dl><dt>Label tersimpan</dt><dd>{label || 'Kosong'}</dd></dl>
    <p role="status">{status}</p>
  </div>
}
