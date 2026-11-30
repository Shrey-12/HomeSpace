import { useEffect, useRef, useState } from 'react'
import type { Wall } from '@homespace/geometry'
import { isBlueprintImage, referenceImageAccept } from './blueprint'
import { WallSelect } from './WallSelect'

type Reference = { name: string; url: string }

export function WallReferences({ walls, hidden }: { walls: readonly Wall[]; hidden: boolean }) {
  const [wallId, setWallId] = useState('')
  const [notes, setNotes] = useState<Record<string, string>>({})
  const [photos, setPhotos] = useState<Record<string, Reference>>({})
  const activeUrls = useRef(new Map<string, string>())
  const photo = photos[wallId]

  useEffect(() => {
    const urls = activeUrls.current
    return () => {
      for (const url of urls.values()) URL.revokeObjectURL(url)
      urls.clear()
    }
  }, [])

  function replacePhoto(file: File | null) {
    const previous = activeUrls.current.get(wallId)
    if (previous) URL.revokeObjectURL(previous)
    if (file) {
      const url = URL.createObjectURL(file)
      activeUrls.current.set(wallId, url)
      setPhotos((items) => ({ ...items, [wallId]: { url, name: file.name } }))
      return
    }
    activeUrls.current.delete(wallId)
    setPhotos((items) => {
      const next = { ...items }
      delete next[wallId]
      return next
    })
  }

  return (
    <details className="draft-references" hidden={hidden}>
      <summary>Wall references</summary>
      <div className="draft-fields">
        <WallSelect walls={walls} label="Pin to wall" emptyLabel="Choose a wall" value={wallId} onChange={setWallId} />
        {wallId && <label>Reference photo <input type="file" accept={referenceImageAccept}
          onChange={(event) => {
            const file = event.currentTarget.files?.[0]
            event.currentTarget.value = ''
            if (file && isBlueprintImage(file.type)) replacePhoto(file)
          }} /></label>}
      </div>
      {wallId && <>
        <label className="reference-note">What would you use here?
          <textarea value={notes[wallId] || ''} onChange={(event) =>
            setNotes((items) => ({ ...items, [wallId]: event.target.value }))
          } />
        </label>
        {photo && <>
          <img className="reference-photo" src={photo.url} alt={photo.name} />
          <button type="button" onClick={() => replacePhoto(null)}>Remove photo</button>
        </>}
      </>}
    </details>
  )
}
