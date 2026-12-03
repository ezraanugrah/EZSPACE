export const profiles = ['A', 'B'] as const
export type Profile = typeof profiles[number]
export type Mode = 'single' | 'dual'
export type Workspace = { mode: Mode; active: Profile; ratio: number }
export const initialWorkspace: Workspace = { mode: 'dual', active: 'A', ratio: 0.5 }
export const sidebar = 180
export const toolbar = 64
export const header = 42
export const inset = 16
export const gutter = 12
const minPanel = 250

export function validWorkspace(value: unknown): value is Workspace {
  if (!value || typeof value !== 'object') return false
  const { mode, active, ratio } = value as Workspace
  return (mode === 'single' || mode === 'dual') && profiles.includes(active)
    && Number.isFinite(ratio) && ratio >= 0.2 && ratio <= 0.8
}

export function getLayout(width: number, height: number, state: Workspace) {
  const x = sidebar + inset
  const y = toolbar + inset + header
  const available = Math.max(0, width - x - inset)
  const panelHeight = Math.max(0, height - y - inset)
  const splitWidth = available - gutter
  if (state.mode === 'single' || splitWidth < minPanel * 2) {
    return [{ profile: state.active, x, y, width: available, height: panelHeight }]
  }
  const first = Math.min(splitWidth - minPanel, Math.max(minPanel, Math.round(splitWidth * state.ratio)))
  return [
    { profile: 'A' as const, x, y, width: first, height: panelHeight },
    { profile: 'B' as const, x: x + first + gutter, y, width: splitWidth - first, height: panelHeight },
  ]
}

export function resizeRatio(pointerX: number, width: number): number {
  return Math.min(0.8, Math.max(0.2, (pointerX - sidebar - inset - gutter / 2) / (width - sidebar - inset * 2 - gutter)))
}
