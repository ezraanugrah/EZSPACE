export type Service = { id: string; name: string; url: string }
export const maxServices = 50

export const services: Service[] = [
  { id: 'drive', name: 'Drive', url: 'https://drive.google.com/' },
  { id: 'whatsapp', name: 'WhatsApp', url: 'https://web.whatsapp.com/' },
  { id: 'claude', name: 'Claude', url: 'https://claude.ai/' },
  { id: 'chatgpt', name: 'ChatGPT', url: 'https://chatgpt.com/' },
]

// Settings cannot reorder links, so a saved list keeps built-in services in the current default order,
// followed by added links in the order they were added.
export function orderServices(list: Service[]) {
  const rank = (service: Service) => {
    const index = services.findIndex(item => item.id === service.id)
    return index === -1 ? services.length : index
  }
  return list.map((service, index) => ({ service, index }))
    .sort((a, b) => rank(a.service) - rank(b.service) || a.index - b.index)
    .map(item => item.service)
}

// These sites send X-Frame-Options DENY or SAMEORIGIN, so an iframe in the web version stays blank.
const frameBlockedHosts = new Set(['web.whatsapp.com', 'drive.google.com', 'claude.ai', 'chatgpt.com'])

export function blocksFraming(input: string) {
  try {
    return frameBlockedHosts.has(new URL(input).hostname)
  } catch {
    return false
  }
}

// Google sign-in is blocked inside panels, so a second or third Google account could never sign in there.
export function multiAccount(input: string) {
  try {
    const host = new URL(input).hostname
    return host !== 'google.com' && !host.endsWith('.google.com')
  } catch {
    return false
  }
}

export function normalizeServiceUrl(input: string): string | undefined {
  if (input.length > 2048) return
  try {
    const url = new URL(input)
    if (url.protocol === 'https:' && !url.username && !url.password && url.href.length <= 2048) return url.href
  } catch {
    return
  }
}

export function validServices(value: unknown): value is Service[] {
  if (!Array.isArray(value) || value.length > maxServices) return false
  const ids = new Set()
  for (const item of value) {
    if (!item || typeof item !== 'object') return false
    const { id, name, url } = item
    if (typeof id !== 'string' || !/^[a-z0-9-]{1,48}$/.test(id) || ids.has(id)) return false
    if (typeof name !== 'string' || !name.trim() || name.length > 48) return false
    if (typeof url !== 'string' || normalizeServiceUrl(url) !== url) return false
    ids.add(id)
  }
  return true
}
