import { useRef, useState } from 'react'
import './moodboard.css'
import type { projectsApi } from './projects-api'

export type Api = ReturnType<typeof projectsApi>
export type Idea = { kind?: 'reference' | 'note' | 'swatch'; color?: string; id: string; projectId: string; url: string; title: string; image?: string; item: string | null }
export type Entry = Pick<Idea, 'url' | 'title' | 'image'>
  | { kind: 'note'; title: string }
  | { kind: 'swatch'; title: string; color: string }
export const items = ['Sofa','Armchair','Bed','Table','Wardrobe','Desk','Lamp','Rug','Kitchen unit','Bath']

export function links(text: string): Entry[] {
  const found = text.replaceAll('\\/', '/').match(/https?:\/\/[^\s<>"'\\]+/gi) ?? []
  const entries = new Map<string,Entry>()
  for (const raw of found) {
    try {
      const url = new URL(raw.replaceAll('&amp;', '&'))
      if (url.username || url.password || url.href.length > 2048) continue
      const part = url.pathname.split('/').filter(Boolean).pop()
      const title = pinterest(url)?.action === 'embedPin' ? 'Saved Pin' : part ? decodeURIComponent(part).replace(/[-_]/g,' ') : url.hostname
      entries.set(url.href, { url: url.href, title: title.slice(0,160) || url.hostname })
    } catch { continue }
  }
  return [...entries.values()]
}

export async function photo(file: File): Promise<Entry> {
  const bitmap = await createImageBitmap(file)
  const scale = Math.min(1, 480 / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(bitmap.width * scale))
  canvas.height = Math.max(1, Math.round(bitmap.height * scale))
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()
  const image = canvas.toDataURL('image/jpeg', 0.76)
  if (image.length > 180000) throw Error('Choose a smaller photo.')
  return { image, title: file.name.slice(0,160), url: 'urn:uuid:' + crypto.randomUUID() }
}

export function isSource(idea: Idea) {
  return /^https?:\/\//i.test(idea.url)
}

export function pinterest(url: URL) {
  if (!/^(?:[a-z]{2,3}\.)?pinterest\.(?:com|in|ca|co\.uk|de|fr|es|com\.au)$/.test(url.hostname)) return
  const pin = /^\/pin\/(?:[\w-]+--)?(\d+)\/?$/.exec(url.pathname)
  const board = /^\/([\w-]+)\/([\w%-]+)\/?$/.exec(url.pathname)
  if (pin) return { action: 'embedPin', path: '/pin/'+pin[1]+'/' }
  if (board && !['pin','search','ideas','explore'].includes(board[1])) return { action: 'embedBoard', path: '/'+board[1]+'/'+board[2]+'/' }
}

export function Tile({ idea, interactive = false, previews = true }: {idea: Idea; interactive?: boolean; previews?: boolean}) {
  const [expanded, setExpanded] = useState(false)
  const [failed, setFailed] = useState(false)
  const url = new URL(idea.url)
  const widget = pinterest(url)
  const direct = /\.(png|jpe?g|webp)$/i.test(url.pathname)
  const image = idea.image || (direct && previews && !failed ? idea.url : '')
  if (idea.kind === 'swatch') return <div className="thumb paint" style={{ backgroundColor: idea.color }}><span>{idea.color}</span></div>
  if (idea.kind === 'note') return <div className="thumb memo">{idea.title}</div>
  const instagram = /(^|[.])instagram[.]com$/.test(url.hostname) &&
    /^\/(?:[\w.]+\/)?(p|reels?|tv)\/([\w-]+)/.exec(url.pathname)
  if (instagram && interactive && previews) {
    return <iframe className="pin-widget" loading="lazy" title={idea.title}
      referrerPolicy="no-referrer" sandbox="allow-scripts allow-same-origin allow-popups"
      src={'https://www.instagram.com/p/'+instagram[2]+'/embed/'}/>
  }
  if (widget && interactive && previews) {
    // Only the validated public Pinterest path enters this isolated document.
    const board = widget.action === 'embedBoard'
    const srcDoc = '<meta name="referrer" content="no-referrer"><style>body{margin:0;text-align:center}</style>' +
      '<a data-pin-do="'+widget.action+'" data-pin-board-width="'+(expanded?850:245)+'" data-pin-scale-width="115" data-pin-scale-height="'+(expanded?560:230)+'" ' +
      'href="https://www.pinterest.com'+widget.path+'">View on Pinterest</a>' +
      '<script async src="https://assets.pinterest.com/js/pinit.js"></script>'
    return <div className={expanded?'pin-embed expanded':'pin-embed'}>
      {board && <button className="expand-board" onClick={()=>setExpanded(!expanded)}>{expanded?'Collapse board':'Expand board'}</button>}
      <iframe loading="lazy" className="pin-widget" title={idea.title} sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox"
      referrerPolicy="no-referrer" srcDoc={srcDoc}/>
    </div>
  }
  return <div className="thumb">{image
    ? <img loading="lazy" referrerPolicy="no-referrer" src={image} alt={idea.title} onError={()=>setFailed(true)}/>
    : <span>{url.hostname.replace(/^www\./,'')}</span>}</div>
}

type CardActions = {
  busy: boolean
  assign: (idea:Idea,item:string)=>void
  move: (from:number,to:number)=>void
  edit: (idea:Idea,title:string)=>Promise<void>
  remove: (idea:Idea)=>Promise<void>
}

function IdeaControls({idea, actions, index, total}: {
  idea: Idea
  actions: CardActions
  index: number
  total: number
}) {
  const panel = useRef<HTMLDialogElement>(null)
  const [deleting,setDeleting] = useState(false)
  function show(remove:boolean) {
    setDeleting(remove)
    panel.current?.showModal()
  }
  return <>
    <button className="idea-name" onClick={()=>show(false)} aria-label={'Edit or link '+idea.title}>
      <strong>{idea.title}</strong>
      <small>{idea.item || 'Link to planner'}</small>
    </button>
    <button className="idea-trash" disabled={actions.busy} title="Delete idea"
      aria-label={'Delete '+idea.title} onClick={()=>show(true)}>
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7"/>
      </svg>
    </button>
    <dialog ref={panel} onClose={()=>panel.current?.querySelector("form")?.reset()} className="idea-panel" aria-label={deleting?'Delete idea':'Edit idea'}>
      {deleting ? <>
        <h2>Delete “{idea.title}”?</h2>
        <p>This removes the idea from this project, its planner and its shared board.</p>
        <div>
          <button onClick={()=>panel.current?.close()}>Cancel</button>
          <button className="danger" disabled={actions.busy} onClick={()=>{
            panel.current?.close()
            void actions.remove(idea)
          }}>Delete</button>
        </div>
      </> : <>
        <h2>Edit idea</h2>
        <form method="dialog" key={JSON.stringify([idea.title,idea.item])} onSubmit={event=>{
          const values = new FormData(event.currentTarget)
          const title = String(values.get('title')).trim()
          const item = String(values.get('item'))
          if (title && title!==idea.title) void actions.edit(idea,title)
          if (item!==(idea.item || '')) actions.assign(idea,item)
        }}>
          <label>Title<input required pattern=".*\S.*" name="title" defaultValue={idea.title} maxLength={160}/></label>
          <label>Planner item<select name="item" defaultValue={idea.item || ''}>
            <option value="">Unlinked</option>
            {items.map(item=><option key={item}>{item}</option>)}
          </select></label>
          <div>
            <button type="button" disabled={!index || actions.busy} onClick={()=>{panel.current?.close();actions.move(index,index-1)}}>Move earlier</button>
            <button type="button" disabled={index===total-1 || actions.busy} onClick={()=>{panel.current?.close();actions.move(index,index+1)}}>Move later</button>
          </div>
          <div>
            <button type="button" onClick={()=>panel.current?.close()}>Cancel</button>
            <button className="save" disabled={actions.busy}>Save</button>
          </div>
        </form>
      </>}
    </dialog>
  </>
}

export function Cards({ideas, actions, previews = true}: { ideas:Idea[]; actions?:CardActions; previews?:boolean }) {
  if (!ideas.length) return <p>Your moodboard is empty.</p>
  return <div className="collection-grid">{ideas.map((idea,index)=>
    <article key={idea.id}>
      <Tile idea={idea} interactive previews={previews}/>
      <div className="idea-caption">
        {actions ? <IdeaControls idea={idea} actions={actions} index={index} total={ideas.length}/> :
          <div><strong>{idea.title}</strong><small>{idea.item}</small></div>}
        {isSource(idea) && <a href={idea.url} target="_blank" rel="noreferrer" title="Open original" aria-label={'Open original for '+idea.title}>↗</a>}
      </div>
    </article>
  )}</div>
}
