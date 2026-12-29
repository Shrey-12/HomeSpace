import { useEffect, useRef, useState, type ReactNode } from 'react'
import type { Project } from './projects-api'
import type { Api } from './Ideas'

type DialogProps = { title: string; busy: boolean; close: () => void; children: ReactNode }

function ProjectDialog({ title, busy, close, children }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current!
    dialog.showModal()
    dialog.querySelector<HTMLInputElement>('input[name="name"]')?.focus()
    return () => dialog.close()
  }, [])

  return (
    <dialog ref={ref} className="project-dialog" aria-labelledby="dialog-title"
      onCancel={event => {
        event.preventDefault()
        if (!busy) close()
      }}>
      <div className="dialog-heading">
        <h2 id="dialog-title">{title}</h2>
        <button className="dismiss" aria-label="Close dialog" disabled={busy} onClick={close}>×</button>
      </div>
      {children}
    </dialog>
  )
}

export function CreateProject({ api, close, created }: {
  api: Api; close: () => void; created: (project: Project) => void
}) {
  const [name, setName] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function submit() {
    if (!name.trim() || busy) return
    setBusy(true)
    try {
      const { project } = await api.createProject(name.trim())
      created({ id: project.id, name: name.trim(), role: 'owner', fileCount: 0, ideaCount: 0 })
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not create the project.')
      setBusy(false)
    }
  }

  return <ProjectDialog title="New project" busy={busy} close={close}>
    <form onSubmit={event => { event.preventDefault(); void submit() }}>
      <label>Project name
        <input name="name" placeholder="e.g. Our new home" required maxLength={120}
          value={name} onChange={event => setName(event.target.value)} disabled={busy}/>
      </label>
      {error && <p role="alert">{error}</p>}
      <footer>
        <button type="button" className="secondary" disabled={busy} onClick={close}>Cancel</button>
        <button disabled={busy || !name.trim()}>{busy ? 'Creating…' : 'Create project'}</button>
      </footer>
    </form>
  </ProjectDialog>
}

export function Share({ api, project, close }: { api: Api; project: Project; close: () => void }) {
  const [days, setDays] = useState(30)
  const [url, setUrl] = useState('')
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)

  async function change(duration: number) {
    setBusy(true)
    try {
      const { token } = await api.request<{token: string | null}>('/projects/'+project.id+'/share', {days: duration})
      setUrl(token ? location.origin+'/#share/'+token : '')
      setMessage(token ? 'Link ready. Previous links are off.' : 'Link turned off.')
    } catch (e) { setMessage(String(e)) } finally { setBusy(false) }
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(url)
      setMessage('Link copied.')
    } catch { setMessage('Select and copy the link above.') }
  }

  return <ProjectDialog title={'Share “'+project.name+'”'} busy={busy} close={close}>
    <p>Anyone with the link can view this project’s moodboard, including notes and colours and future additions.</p>
    {url ? <label>View-only link
      <input readOnly value={url} onFocus={event => event.target.select()} />
    </label> : <label>Link expires
      <select value={days} disabled={busy} onChange={event => setDays(Number(event.target.value))}>
        <option value="7">In 7 days</option><option value="30">In 30 days</option>
      </select>
    </label>}
    {message && <p role="status">{message}</p>}
    <footer>
      <button className="secondary" disabled={busy} onClick={() => change(0)}>Turn off link</button>
      <button disabled={busy} onClick={() => url ? copy() : change(days)}>
        {url ? 'Copy link' : 'Create or replace link'}
      </button>
    </footer>
  </ProjectDialog>
}

export function DeleteAction({api,project,asset,disabled,deleted}: {
  api: Api
  project: Project
  asset?: {id:string; fileName:string}
  disabled?: boolean
  deleted: () => void
}) {
  const [open,setOpen] = useState(false)
  const [busy,setBusy] = useState(false)
  const [error,setError] = useState('')
  const kind = asset ? 'blueprint' : 'project'
  const name = asset?.fileName ?? project.name
  async function remove() {
    setBusy(true)
    setError('')
    try {
      const path = '/projects/'+project.id+(asset ? '/assets/delete' : '/delete')
      const result = await api.request<{deleted:string}>(path, asset ? {assetId:asset.id} : {})
      if (result.deleted !== (asset?.id ?? project.id)) throw Error('Could not confirm deletion.')
      setOpen(false)
      deleted()
    } catch (reason) {
      setError(String(reason))
    } finally {
      setBusy(false)
    }
  }
  return <>
    <button className="delete-action" disabled={disabled} title={'Delete '+kind}
      aria-label={'Delete '+kind+' '+name} onClick={()=>{setError('');setOpen(true)}}>
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7"/>
      </svg>
    </button>
    {open && <ProjectDialog title={'Delete '+kind+'?'} busy={busy} close={()=>setOpen(false)}>
      <p><strong>{name}</strong></p>
      <p>{asset ? 'This permanently removes this upload from '+project.name+' for everyone with access.' :
        'This permanently deletes the project, all its blueprints and moodboard ideas, and disables its share link for everyone.'}</p>
      {error && <p role="alert">{error}</p>}
      <footer>
        <button className="secondary" disabled={busy} onClick={()=>setOpen(false)}>Cancel</button>
        <button className="confirm-delete" disabled={busy || disabled} onClick={remove}>{busy?'Deleting…':'Delete '+kind}</button>
      </footer>
    </ProjectDialog>}
  </>
}
