import { useLayoutEffect, useRef, useState } from 'react'
import { profiles } from '../shared/layout'
import type { Profile } from '../shared/layout'
import { blocksFraming } from '../shared/services'
import type { Service } from '../shared/services'

type Status = 'loading' | 'ready' | 'external' | 'failed'
type Bounds = { x: number; y: number; width: number; height: number }

declare global {
  interface Window {
    ezspaceMacServices?: {
      accounts?: boolean
      show: (slot: Profile, id: string, url: string, bounds: Bounds, account: Profile) => Promise<void>
      close: (slot: Profile) => Promise<void>
      // Mac apps from 0.4.2 add the host the panel refused to open.
      onStatus: (listener: (slot: Profile, status: Status, host?: string) => void) => () => void
    }
  }
}

const statusText: Record<Exclude<Status, 'ready'>, string> = {
  loading: 'Memuat layanan…',
  external: 'Langkah ini perlu dibuka di browser.',
  failed: 'Layanan gagal dimuat. Coba buka di browser.',
}

export function WorkspaceService({ slot, service, account }: { slot: Profile; service: Service; account: Profile }) {
  // Mac apps before 0.4.0 would open accounts 2 and 3 in the account 1 session.
  const needsUpdate = Boolean(window.ezspaceMacServices) && !window.ezspaceMacServices?.accounts && account !== 'A'
  const native = needsUpdate ? undefined : window.ezspaceMacServices
  const area = useRef<HTMLDivElement>(null)
  const [status, setStatus] = useState<Status>('loading')
  const [blockedHost, setBlockedHost] = useState<string>()

  useLayoutEffect(() => {
    const target = area.current
    if (!native || !target) return
    let active = true
    let frame = 0
    const unsubscribe = native.onStatus((panel, next, host) => {
      if (panel !== slot) return
      setStatus(next)
      setBlockedHost(typeof host === 'string' ? host : undefined)
    })
    function sync() {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        if (!active || !target) return
        const { x, y, width, height } = target.getBoundingClientRect()
        void native?.show(slot, service.id, service.url, { x, y, width, height }, account).catch(() => {
          if (active) setStatus('failed')
        })
      })
    }
    const observer = new ResizeObserver(sync)
    observer.observe(target)
    window.addEventListener('resize', sync)
    window.addEventListener('scroll', sync)
    sync()
    return () => {
      active = false
      cancelAnimationFrame(frame)
      observer.disconnect()
      window.removeEventListener('resize', sync)
      window.removeEventListener('scroll', sync)
      unsubscribe()
      void native.close(slot).catch(() => {})
    }
  }, [native, service.id, service.url, slot, account])

  const url = new URL(service.url)
  const onlyExternal = url.hostname === 'accounts.google.com' || url.hostname === 'mail.google.com'
  const currentStatus = onlyExternal ? 'external' : status
  const noFrame = needsUpdate || (!native && !onlyExternal && blocksFraming(service.url))
  // Mac apps before 0.3.0 expose the Gmail bridge but not the service bridge.
  const noFrameText = needsUpdate
    ? `Perbarui EZSPACE untuk Mac ke versi 0.4.0 atau lebih baru untuk memakai akun ${profiles.indexOf(account) + 1}.`
    : window.ezspaceMacGmail
    ? `Perbarui EZSPACE untuk Mac ke versi 0.3.2 atau lebih baru agar ${service.name} tampil di panel ini.`
    : `${service.name} tidak mengizinkan tampil di versi web. Buka lewat aplikasi EZSPACE untuk Mac atau di browser.`
  return <>
    <div className="service-toolbar">
      <a href={service.url} target="_blank" rel="noopener noreferrer">Buka di browser</a>
      {!native && !noFrame && <span>Jika situs menolak tampil di panel, buka di browser.</span>}
    </div>
    <div className="service-area" ref={area}>
      {noFrame ? <p role="status">{noFrameText}</p>
        : native || onlyExternal
        ? currentStatus !== 'ready' && <p role="status">{currentStatus === 'external' && blockedHost && !onlyExternal
            ? `Langkah berikutnya membuka ${blockedHost}, jadi perlu dibuka di browser.`
            : statusText[currentStatus]}</p>
        : <iframe title={service.name} src={service.url} sandbox="allow-scripts allow-forms"
            referrerPolicy="no-referrer" />}
    </div>
  </>
}
