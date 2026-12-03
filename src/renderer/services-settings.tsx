import { useState } from 'react'
import { profileLabels, profiles } from '../shared/layout'
import type { Profile, Workspace } from '../shared/layout'
import { maxServices, normalizeServiceUrl } from '../shared/services'
import type { Service } from '../shared/services'

type Props = {
  links: Service[]
  hiddenProfiles: Profile[]
  save: (update: Partial<Workspace>) => Promise<boolean>
}

export function ServicesSettings({ links, hiddenProfiles, save }: Props) {
  const [name, setName] = useState('')
  const [url, setUrl] = useState('')
  const [message, setMessage] = useState('')

  return <>
    <form className="add-service" noValidate onSubmit={async event => {
      event.preventDefault()
      const label = name.trim()
      const address = normalizeServiceUrl(url.trim())
      if (!label || !address) {
        setMessage('Masukkan nama dan URL HTTPS yang valid.')
        return
      }
      if (links.length >= maxServices) {
        setMessage(`Maksimal ${maxServices} tautan.`)
        return
      }
      if (await save({ links: [...links, { id: crypto.randomUUID(), name: label, url: address }] })) {
        setName('')
        setUrl('')
        setMessage(`${label} ditambahkan.`)
      }
    }}>
      <label htmlFor="service-name">Nama layanan</label>
      <input id="service-name" maxLength={48} value={name} onChange={event => setName(event.target.value)} required />
      <label htmlFor="service-url">URL HTTPS</label>
      <input id="service-url" type="url" maxLength={2048} placeholder="https://…" value={url}
        onChange={event => setUrl(event.target.value)} required />
      <button type="submit">Tambah layanan</button>
      {message && <span role="status">{message}</span>}
    </form>
    <ul className="service-list" aria-label="Tautan tersimpan">
      {links.map(link => <li key={link.id}>
        <span title={link.url}>{link.name}</span>
        <button type="button" aria-label={`Hapus ${link.name}`} onClick={async () => {
          if (await save({ links: links.filter(item => item.id !== link.id) })) setMessage(`${link.name} dihapus.`)
        }}>Hapus</button>
      </li>)}
    </ul>
    <fieldset className="profile-settings">
      <legend>Profil demo</legend>
      {profiles.map(profile => <label key={profile}>
        <input type="checkbox" checked={!hiddenProfiles.includes(profile)} onChange={event => {
          const next = event.target.checked ? hiddenProfiles.filter(item => item !== profile) : [...hiddenProfiles, profile]
          void save({ hiddenProfiles: next })
        }} /> {profileLabels[profile]}
      </label>)}
    </fieldset>
  </>
}
