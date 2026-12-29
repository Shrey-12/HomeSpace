import { DeleteAction } from './ProjectDialogs'
import { useEffect, useRef, useState } from 'react'
import { blueprintAccept, acceptsBlueprint, type ShowBlueprint } from './blueprint'
import type { Api } from './Ideas'
import type { Asset, Project } from './projects-api'

export function ProjectFiles({ project, api, showBlueprint, openLocal, clearProject }: {
  project: Project
  api?: Api
  clearProject: () => void
  showBlueprint: ShowBlueprint
  openLocal: (file: File) => void
}) {
  const [assets, setAssets] = useState<Asset[] | null>(null)
  const [error, setError] = useState('')
  const [uploading, setUploading] = useState(false)
  const [opening, setOpening] = useState('')
  const [file, setFile] = useState<File>()
  const [notice, setNotice] = useState('')
  const chooser = useRef<HTMLInputElement>(null)
  const currentAsset = useRef('')
  const removed = useRef(new Set<string>())
  const mounted = useRef(true)
  useEffect(() => {
    mounted.current = true
    return () => { mounted.current = false }
  }, [])

  useEffect(() => {
    if (!api || uploading) return
    let active = true
    let timer: number | undefined
    const refresh = async () => {
      try {
        const next = await api.assets(project.id)
        if (!active) return
        setAssets(next.filter(row=>!removed.current.has(row.id)))
        if (next.some(a => a.status === 'processing' && !removed.current.has(a.id))) timer = window.setTimeout(refresh, 2000)
      } catch (failure) {
        if (active) setError(String(failure))
      }
    }
    void refresh()
    return () => { active = false; window.clearTimeout(timer) }
  }, [api, project.id, uploading])

  function choose(next?: File) {
    if (!next || uploading) return
    setNotice('')
    if (!next.size || !acceptsBlueprint(next.type)) {
      setError('Choose a nonempty JPG, PNG, WebP or PDF.')
      return
    }
    setError('')
    setFile(next)
    currentAsset.current = ''
    openLocal(next)
  }

  async function upload() {
    if (!api || !file || uploading) return
    setUploading(true)
    setError('')
    try {
      await api.upload(project.id, file)
      setNotice('Uploaded to this project.')
      setFile(undefined)
    } catch (failure) {
      setError(String(failure))
    } finally { setUploading(false) }
  }

  async function open(asset: Asset) {
    if (!api) return
    setError('')
    setOpening(asset.id)
    try {
      const { url } = await api.download(asset.id)
      if (mounted.current) {
        currentAsset.current = asset.id
        showBlueprint({ name: asset.fileName, contentType: asset.contentType, url })
        setFile(undefined)
        setNotice('')
      }
    } catch (failure) {
      setError(String(failure))
    } finally { setOpening('') }
  }

  const seen = new Map<string, number>()
  return <>
    <div className="upload-area" onDragOver={e => e.preventDefault()}
      onDrop={e => { e.preventDefault(); if (!opening) choose(e.dataTransfer.files[0]) }}>
      <input hidden ref={chooser} type="file" accept={blueprintAccept}
        onChange={e => { choose(e.currentTarget.files?.[0]); e.currentTarget.value = '' }} />
      <svg viewBox="0 0 32 32" width="32" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
        <path d="M5 8v20h22V8h-5M10 10l6-6 6 6m-6-6v15M6 22h20"/>
      </svg>
      <strong>{file?.name || 'Drop a floor plan here'}</strong>
      <small>{file ? 'Previewing on this device' : 'JPG, PNG, WebP or PDF'}</small>
      <button disabled={uploading || !!opening} onClick={() => chooser.current?.click()}>{file ? 'Choose another' : 'Choose file'}</button>
    </div>
    {file && api && project.role !== 'viewer' &&
      <button className="save-plan" disabled={uploading || !!opening} onClick={upload}>{uploading ? 'Saving…' : 'Save to project'}</button>}
    {error && <p role="alert">{error}</p>}
    {notice && <p role="status">{notice}</p>}
    {api && <>
      <h3>Project files</h3>
      {assets === null ? <p>{error ? 'Files unavailable.' : 'Loading files…'}</p> : assets.length ? (
        <ul className="file-list">{assets.map(asset => {
          const index = (seen.get(asset.fileName) ?? 0) + 1
          seen.set(asset.fileName, index)
          const ready = asset.status === 'available'
          return <li key={asset.id}>
            <button disabled={!ready || !!opening || uploading} onClick={() => open(asset)} title={asset.fileName}>
              <svg width="20" height="22" viewBox="0 0 20 22" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true">
                <path d="M3 2h9l5 5v13H3zM12 2v6h5M6 12h8m-8 4h6"/>
              </svg>
              <span>{asset.fileName}{index > 1 ? ' (' + index + ')' : ''}</span>
              <small>{opening === asset.id ? 'Opening…' : ready ? 'Open' : asset.status.replaceAll('_',' ')}</small>
            </button>
            {project.role !== 'viewer' && <DeleteAction api={api} project={project} asset={asset}
              disabled={uploading || !!opening} deleted={()=>{
                removed.current.add(asset.id)
                setAssets(rows=>rows?.filter(row=>row.id!==asset.id) ?? null)
                if (currentAsset.current === asset.id) {
                  currentAsset.current = ''
                  clearProject()
                }
                setError('')
                setNotice('Blueprint deleted.')
              }}/>}
          </li>
        })}</ul>
      ) : <p>No blueprints saved yet.</p>}
    </>}
  </>
}
