import { RotateCw, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { getLayout, gutter, header, initialWorkspace, profileLabels, profiles, resizeRatio } from '../shared/layout'
import { services } from '../shared/services'
import type { Profile, Workspace } from '../shared/layout'
import '@fontsource/inter/latin-400.css'
import '@fontsource/inter/latin-600.css'
import './theme.css'
import { browserWorkspace, DemoPanel } from './demo'
import { ServicesSettings } from './services-settings'
import { GmailPanel } from './gmail'
import { MacGmailPanel } from './gmail-mac'
import { WorkspaceService } from './workspace-service'

declare global {
  interface Window {
    ezspace: {
      readWorkspace: () => Promise<Workspace>
      setWorkspace: (workspace: Workspace) => Promise<Workspace>
      openService: (id: string) => Promise<void>
      reload: (profile: Profile) => Promise<void>
    }
  }
}

const desktop = window.ezspace
const webDemo = !desktop && (location.protocol === 'http:' || location.protocol === 'https:')
const workspaceApi = desktop ?? (webDemo ? browserWorkspace : undefined)

function App() {
  const [workspace, setWorkspace] = useState(initialWorkspace)
  const [size, setSize] = useState({ width: innerWidth, height: innerHeight })
  const [ready, setReady] = useState(false)
  const [error, setError] = useState('')
  const [settings, setSettings] = useState(false)
  const [demoLabels, setDemoLabels] = useState(false)
  const [selectedServices, setSelectedServices] = useState<Partial<Record<Profile, string>>>({})
  const [dragRatio, setDragRatio] = useState<number>()
  const saving = useRef(false)
  const links = workspace.links ?? services
  const hiddenProfiles = workspace.hiddenProfiles ?? []
  const visibleProfiles = profiles.filter(profile => !hiddenProfiles.includes(profile))
  const activeProfile = visibleProfiles.includes(workspace.active) ? workspace.active : visibleProfiles[0]
  const visibleLayout = getLayout(size.width, size.height, workspace)
  const panels = !visibleLayout.length && links.some(link => link.id === selectedServices.A)
    ? getLayout(size.width, size.height, { ...initialWorkspace, mode: 'single' })
    : visibleLayout
  const divider = getLayout(size.width, size.height, { ...workspace, ratio: dragRatio ?? workspace.ratio })[0]

  useEffect(() => {
    if (!workspaceApi) {
      setError('Workspace desktop gagal dimuat.')
      return
    }
    workspaceApi.readWorkspace().then(value => {
      setWorkspace(value)
      setReady(true)
    }).catch(() => setError('Workspace gagal dimuat.'))
    function resize() { setSize({ width: innerWidth, height: innerHeight }) }
    window.addEventListener('resize', resize)
    return () => window.removeEventListener('resize', resize)
  }, [])

  async function save(update: Partial<Workspace>) {
    if (!workspaceApi || !ready || saving.current) return false
    saving.current = true
    try {
      setWorkspace(await workspaceApi.setWorkspace({ ...workspace, ...update }))
      setError('')
      return true
    } catch {
      setError('Workspace gagal disimpan.')
      return false
    } finally {
      saving.current = false
    }
  }

  return <div className={webDemo ? 'web-demo' : undefined}>
    <aside>
      <div className="brand">EZSPACE</div>
      <nav aria-label="Layanan workspace">
        {visibleProfiles.length > 0 && <div className="gmail-picker" role="group" aria-label="Profil Gmail">
          <span>Gmail</span>
          {visibleProfiles.map(profile => <button key={profile} type="button"
            aria-label={profileLabels[profile]} aria-pressed={activeProfile === profile && !selectedServices[profile]} disabled={!ready}
            onClick={() => {
              setSelectedServices(current => ({ ...current, [profile]: undefined }))
              void save({ active: profile })
            }}>
            {profiles.indexOf(profile) + 1}
          </button>)}
        </div>}
        {links.map(({ id, name }) => desktop
          ? <button key={id} className="profile" onClick={() => {
            void desktop.openService(id).catch(() => setError('Layanan gagal dibuka.'))
          }}>{name}</button>
          : <button key={id} className="profile" disabled={!ready}
              aria-pressed={panels.some(panel => selectedServices[panel.profile] === id)}
              onClick={() => setSelectedServices(current => ({ ...current, [activeProfile ?? 'A']: id }))}>{name}</button>)}
        <button className="profile" aria-expanded={settings} aria-controls="settings"
          onClick={() => setSettings(!settings)}>Settings</button>
      </nav>
      {settings && <div className="settings" id="settings">
        <ServicesSettings links={links} hiddenProfiles={hiddenProfiles} save={save} />
        {webDemo && <label><input type="checkbox" checked={demoLabels}
          onChange={event => setDemoLabels(event.target.checked)} /> Label demo</label>}
        <button onClick={() => void save(initialWorkspace)} disabled={!ready}>Reset layout</button>
      </div>}
    </aside>
    <header className="workspace">
      <div><h1>My Workspace</h1>{error && <span className="error" role="alert">{error}</span>}</div>
      <div className="layout-picker" role="group" aria-label="Layout">
        {(['single', 'dual', 'triple'] as const).map((mode, index) => (
          <button key={mode} type="button" aria-label={`Layout ${index + 1}`}
            aria-pressed={workspace.mode === mode} disabled={!ready}
            onClick={() => void save({ mode })}>
            {index + 1}
          </button>
        ))}
      </div>
    </header>
    <main aria-label="Panel workspace">
      {ready && panels.length === 0 && <p className="empty-workspace">Tampilkan profil demo melalui Settings.</p>}
      {ready && panels.map(panel => {
        const selected = links.find(link => link.id === selectedServices[panel.profile])
        return <section key={panel.profile} className={selected ? 'panel panel-service' : 'panel'}
          style={{ left: panel.x, top: panel.y - header, width: panel.width, height: panel.height + header }}>
          <div className="panel-header">
            <h2>{selected?.name ?? profileLabels[panel.profile]}</h2>
            {selected && <button type="button" aria-label={`Tutup ${selected.name}`}
              onClick={() => setSelectedServices(current => ({ ...current, [panel.profile]: undefined }))}>
              <X size={16} />
            </button>}
            {desktop && <button aria-label={`Muat ulang Profil ${panel.profile}`}
              onClick={() => desktop.reload(panel.profile).catch(() => setError('Panel gagal dimuat ulang.'))}>
              <RotateCw size={15} />
            </button>}
          </div>
          {selected ? <WorkspaceService key={selected.id + selected.url} slot={panel.profile} service={selected} />
            : webDemo
              ? demoLabels ? <DemoPanel profile={panel.profile} />
                : window.ezspaceMacGmail ? <MacGmailPanel profile={panel.profile} /> : <GmailPanel profile={panel.profile} />
              : <p className="panel-title">{profileLabels[panel.profile]}</p>}
        </section>
      })}
      {ready && workspace.mode === 'dual' && panels.length === 2 && divider && <div className="splitter" role="separator" tabIndex={0}
        aria-label="Ubah lebar panel" aria-orientation="vertical"
        aria-valuemin={20} aria-valuemax={80} aria-valuenow={Math.round(workspace.ratio * 100)}
        style={{ left: divider.x + divider.width, top: divider.y - header, width: gutter, height: divider.height + header }}
        onPointerDown={event => {
          if (event.button !== 0) return
          event.currentTarget.setPointerCapture(event.pointerId)
          setDragRatio(workspace.ratio)
        }}
        onPointerMove={event => {
          if (event.currentTarget.hasPointerCapture(event.pointerId)) setDragRatio(resizeRatio(event.clientX, size.width))
        }}
        onPointerUp={event => {
          if (!event.currentTarget.hasPointerCapture(event.pointerId)) return
          setDragRatio(undefined)
          if (dragRatio !== workspace.ratio) void save({ ratio: resizeRatio(event.clientX, size.width) })
        }}
        onLostPointerCapture={() => setDragRatio(undefined)}
        onKeyDown={event => {
          if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
          event.preventDefault()
          const step = event.key === 'ArrowLeft' ? -0.05 : 0.05
          void save({ ratio: Math.min(0.8, Math.max(0.2, workspace.ratio + step)) })
        }} />}
    </main>
  </div>
}

createRoot(document.getElementById('root')!).render(<App />)
