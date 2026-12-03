export const profiles = ['A', 'B', 'C'] as const
export type Profile = typeof profiles[number]
export const profileLabels: Record<Profile, string> = { A: 'Gmail 1', B: 'Gmail 2', C: 'Gmail 3' }
export type Mode = 'single' | 'dual' | 'triple'
export type Workspace = { mode: Mode; active: Profile; ratio: number }
export const initialWorkspace: Workspace = { mode: 'triple', active: 'A', ratio: 0.5 }
export const sidebar = 180
export const toolbar = 64
export const header = 42
export const inset = 16
export const gutter = 12
const minPanel = 250
const minTriplePanel = 220

export function validWorkspace(value: unknown): value is Workspace {
  if (!value || typeof value !== 'object') return false
  const { mode, active, ratio } = value as Workspace
  return (mode === 'single' || mode === 'dual' || mode === 'triple') && profiles.includes(active)
    && Number.isFinite(ratio) && ratio >= 0.2 && ratio <= 0.8
}

export function getLayout(width: number, height: number, state: Workspace) {
  const x = sidebar + inset
  const y = toolbar + inset + header
  const available = Math.max(0, width - x - inset)
  const panelHeight = Math.max(0, height - y - inset)
  const splitWidth = available - gutter
  const tripleWidth = available - 2 * gutter
  if (state.mode === 'triple' && tripleWidth >= 3 * minTriplePanel) {
    return profiles.map((profile, index) => {
      const left = Math.round(index * tripleWidth / 3)
      const right = Math.round((index + 1) * tripleWidth / 3)
      return { profile, x: x + left + index * gutter, y, width: right - left, height: panelHeight }
    })
  }
  if (state.mode !== 'dual' || splitWidth < minPanel * 2) {
    return [{ profile: state.active, x, y, width: available, height: panelHeight }]
  }
  const first = Math.min(splitWidth - minPanel, Math.max(minPanel, Math.round(splitWidth * state.ratio)))
  return [
    { profile: 'A' as const, x, y, width: first, height: panelHeight },
    { profile: state.active === 'C' ? 'C' as const : 'B' as const, x: x + first + gutter, y, width: splitWidth - first, height: panelHeight },
  ]
}

export function resizeRatio(pointerX: number, width: number): number {
  return Math.min(0.8, Math.max(0.2, (pointerX - sidebar - inset - gutter / 2) / (width - sidebar - inset * 2 - gutter)))
}
