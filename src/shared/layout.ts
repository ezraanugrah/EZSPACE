import { validServices } from './services'
import type { Service } from './services'

export const profiles = ['A', 'B', 'C'] as const
export type Profile = typeof profiles[number]
export const profileLabels: Record<Profile, string> = { A: 'Gmail 1', B: 'Gmail 2', C: 'Gmail 3' }
export type Mode = 'single' | 'dual' | 'triple'
export type Workspace = { mode: Mode; active: Profile; ratio: number; links?: Service[]; hiddenProfiles?: Profile[] }
export const initialWorkspace: Workspace = { mode: 'triple', active: 'A', ratio: 0.5 }
export const sidebar = 200
export const toolbar = 64
export const header = 42
export const inset = 16
export const gutter = 12
const minPanel = 250
const minTriplePanel = 220

export function validWorkspace(value: unknown): value is Workspace {
  if (!value || typeof value !== 'object') return false
  const { mode, active, ratio, links, hiddenProfiles } = value as Workspace
  return (mode === 'single' || mode === 'dual' || mode === 'triple') && profiles.includes(active)
    && Number.isFinite(ratio) && ratio >= 0.2 && ratio <= 0.8
    && (links === undefined || validServices(links))
    && (hiddenProfiles === undefined || (Array.isArray(hiddenProfiles) && hiddenProfiles.length <= profiles.length
      && new Set(hiddenProfiles).size === hiddenProfiles.length && hiddenProfiles.every(profile => profiles.includes(profile))))
}

export function getLayout(width: number, height: number, state: Workspace) {
  const x = sidebar + inset
  const y = toolbar + inset + header
  const available = Math.max(0, width - x - inset)
  const panelHeight = Math.max(0, height - y - inset)
  const splitWidth = available - gutter
  const visible = profiles.filter(profile => !state.hiddenProfiles?.includes(profile))
  const active = visible.includes(state.active) ? state.active : visible[0]
  if (!active) return []
  const tripleWidth = available - (visible.length - 1) * gutter
  if (state.mode === 'triple' && tripleWidth >= visible.length * minTriplePanel) {
    return visible.map((profile, index) => {
      const left = Math.round(index * tripleWidth / visible.length)
      const right = Math.round((index + 1) * tripleWidth / visible.length)
      return { profile, x: x + left + index * gutter, y, width: right - left, height: panelHeight }
    })
  }
  if (state.mode !== 'dual' || splitWidth < minPanel * 2 || visible.length < 2) {
    return [{ profile: active, x, y, width: available, height: panelHeight }]
  }
  const first = Math.min(splitWidth - minPanel, Math.max(minPanel, Math.round(splitWidth * state.ratio)))
  const second = active === visible[0] ? visible[1] : active
  return [
    { profile: visible[0], x, y, width: first, height: panelHeight },
    { profile: second, x: x + first + gutter, y, width: splitWidth - first, height: panelHeight },
  ]
}

export function resizeRatio(pointerX: number, width: number): number {
  return Math.min(0.8, Math.max(0.2, (pointerX - sidebar - inset - gutter / 2) / (width - sidebar - inset * 2 - gutter)))
}
