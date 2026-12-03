import { RotateCw, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { getLayout, gutter, header, initialWorkspace, profileLabels, profiles, resizeRatio } from '../shared/layout'
import { orderServices, serviceAccounts, services } from '../shared/services'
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

// A panel shows Gmail for `account` unless `service` names a sidebar link.
// A service with one account (see serviceAccounts) always uses account A.
type PanelContent = { service?: string; account: Profile }
const panelNumber = (profile: Profile) => profiles.indexOf(profile) + 1
const sameContent = (a?: PanelContent, b?: PanelContent) =>
  Boolean(a && b && a.service === b.service && a.account === b.account)

function App() {
  const [workspace, setWorkspace] = useState(initialWorkspace)
  const [size, setSize] = useState({ width: innerWidth, height: innerHeight })
  const [ready, setReady] = useState(false)
  const [error, setError] = useState('')
  const [settings, setSettings] = useState(false)
  const [demoLabels, setDemoLabels] = useState(false)
  const [contents, setContents] = useState<Partial<Record<Profile, PanelContent>>>({})
  const [focus, setFocus] = useState<Profile>()
  const [dragRatio, setDragRatio] = useState<number>()
  const saving = useRef(false)
  const links = orderServices(workspace.links ?? services)
  const hiddenProfiles = workspace.hiddenProfiles ?? []
  const visibleProfiles = profiles.filter(profile => !hiddenProfiles.includes(profile))
  const activeProfile = visibleProfiles.includes(workspace.active) ? workspace.active : visibleProfiles[0]
  const visibleLayout = getLayout(size.width, size.height, workspace)
  const panels = !visibleLayout.length && links.some(link => link.id === contents.A?.service)
    ? getLayout(size.width, size.height, { ...initialWorkspace, mode: 'single' })
    : visibleLayout
  const shownPanels = panels.map(panel => panel.profile)
  // Sidebar clicks go to the panel the user picked, else an empty panel, else one that shows Gmail.
  const target: Profile = (focus && shownPanels.includes(focus) ? focus : undefined)
    ?? shownPanels.find(profile => !contentOf(profile))
    ?? shownPanels.find(profile => !contentOf(profile)?.service)
    ?? (activeProfile && shownPanels.includes(activeProfile) ? activeProfile : shownPanels[0]) ?? 'A'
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

  function contentOf(profile: Profile): PanelContent | undefined {
    const explicit = contents[profile]
    if (explicit) return explicit
    // Leave the panel free rather than showing a Gmail account that another panel already shows.
    const shownElsewhere = panels.some(panel => panel.profile !== profile
      && !contents[panel.profile]?.service && contents[panel.profile]?.account === profile)
    return shownElsewhere ? undefined : { account: profile }
  }

  const isShown = (content: PanelContent) => shownPanels.some(profile => sameContent(contentOf(profile), content))

  function open(content: PanelContent) {
    const shownIn = shownPanels.find(profile => sameContent(contentOf(profile), content))
    if (shownIn && (!focus || focus === shownIn || !shownPanels.includes(focus))) return
    setContents(current => {
      const next = { ...current, [target]: content }
      // Two views of one session fight over it, and WhatsApp Web allows a single window.
      if (content.service) for (const profile of profiles) {
        if (profile !== target && sameContent(next[profile], content)) delete next[profile]
      }
      return next
    })
  }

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
        {!desktop && ready && panels.length > 1 && <p className="target-hint" role="status">Buka di panel {panelNumber(target)}</p>}
        {visibleProfiles.length > 0 && <div className="account-picker" role="group" aria-label="Profil Gmail">
          <span>Gmail</span>
          {visibleProfiles.map(profile => <button key={profile} type="button"
            aria-label={profileLabels[profile]} disabled={!ready}
            aria-pressed={desktop ? activeProfile === profile : isShown({ account: profile })}
            onClick={() => desktop ? void save({ active: profile }) : open({ account: profile })}>
            {panelNumber(profile)}
          </button>)}
        </div>}
        {links.map(({ id, name }) => desktop
          ? <button key={id} className="profile" onClick={() => {
            void desktop.openService(id).catch(() => setError('Layanan gagal dibuka.'))
          }}>{name}</button>
          : serviceAccounts(id) > 1
            ? <div key={id} className="account-picker" role="group" aria-label={name}>
                <span title={name}>{name}</span>
                {profiles.slice(0, serviceAccounts(id)).map(account => <button key={account} type="button" disabled={!ready}
                  aria-label={`${name} ${panelNumber(account)}`} title={`Akun ${panelNumber(account)}`}
                  aria-pressed={isShown({ service: id, account })}
                  onClick={() => open({ service: id, account })}>{panelNumber(account)}</button>)}
              </div>
            : <button key={id} className="profile" disabled={!ready}
                aria-pressed={isShown({ service: id, account: 'A' })}
                onClick={() => open({ service: id, account: 'A' })}>{name}</button>)}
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
        const content = desktop ? undefined : contentOf(panel.profile)
        const selected = links.find(link => link.id === content?.service)
        const gmail = content && !content.service ? content.account : undefined
        const title = desktop ? profileLabels[panel.profile]
          : selected && content ? serviceAccounts(selected.id) > 1 ? `${selected.name} ${panelNumber(content.account)}` : selected.name
          : gmail ? profileLabels[gmail] : `Panel ${panelNumber(panel.profile)}`
        const choosable = !desktop && panels.length > 1
        const isTarget = choosable && panel.profile === target
        return <section key={panel.profile} className={['panel', selected && 'panel-service', isTarget && 'panel-target'].filter(Boolean).join(' ')}
          style={{ left: panel.x, top: panel.y - header, width: panel.width, height: panel.height + header }}>
          <div className="panel-header">
            <h2>{choosable
              ? <button type="button" className="panel-select" aria-pressed={isTarget}
                  title="Buka layanan berikutnya di panel ini" onClick={() => setFocus(panel.profile)}>{title}</button>
              : title}</h2>
            {selected && <button type="button" aria-label={`Tutup ${title}`}
              onClick={() => setContents(current => ({ ...current, [panel.profile]: undefined }))}>
              <X size={16} />
            </button>}
            {desktop && <button aria-label={`Muat ulang Profil ${panel.profile}`}
              onClick={() => desktop.reload(panel.profile).catch(() => setError('Panel gagal dimuat ulang.'))}>
              <RotateCw size={15} />
            </button>}
          </div>
          {selected && content ? <WorkspaceService key={`${selected.id}:${content.account}:${selected.url}`}
              slot={panel.profile} service={selected} account={content.account} />
            : desktop || !webDemo ? <p className="panel-title">{profileLabels[panel.profile]}</p>
            : gmail ? demoLabels ? <DemoPanel profile={gmail} />
                : window.ezspaceMacGmail ? <MacGmailPanel profile={gmail} /> : <GmailPanel profile={gmail} />
            : <p className="panel-empty">Pilih layanan di sidebar untuk panel ini.</p>}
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
