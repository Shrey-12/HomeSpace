import type { WallView } from './wall-view'
import { Moodboard } from './Moodboard'
import { CreateProject, DeleteAction, Share } from './ProjectDialogs'
import { useState, useEffect, useMemo } from 'react'
import { useAuth0 } from '@auth0/auth0-react'
import { projectsApi, type Project } from './projects-api'
import { isSource, Tile, items, type Idea, type Api } from './Ideas'
import { ProjectFiles } from './ProjectFiles'
import { useBlueprintWorkspace } from './useBlueprintWorkspace'
import { BlueprintOverview } from './BlueprintOverview'
import { BlueprintPreview } from './BlueprintPreview'
import { DraftPlanner } from './DraftPlanner'
import { FurnitureIcon } from './FurnitureIcon'

function Brand() {
  return <b className="brand-lockup"><img src="/homespace-mark.svg" width="32" height="32" alt=""/>Homespace</b>
}

function PanelToggle({ side, open, toggle }: { side:'left'|'right'; open:boolean; toggle:()=>void }) {
  const name = side === 'left' ? 'tools' : 'item details'
  const label = (open ? 'Hide ' : 'Show ') + name
  return <button className={'panel-toggle '+side} aria-label={label} title={label}
    aria-expanded={open} aria-controls={side+'-panel'} onClick={toggle}>
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
      <rect x="2" y="3" width="16" height="14" rx="2"/>
      <path d={side==='left'?'M8 3v14':'M12 3v14'}/>
      <path strokeWidth="3" d={side==='left'?'M5 5v10':'M15 5v10'}/>
    </svg>
  </button>
}

export function Workspace({project,api,back}:{project:Project;api?:Api;back:()=>void}) {
  const [tab,setTab]=useState('Planner')
  const [all,setAll]=useState<Idea[]>([])
  const [error,setError]=useState('')
  const [item,setItem]=useState('Sofa')
  const [search,setSearch]=useState('')
  const [wallView, setWallView] = useState<WallView>('solid')
  const [files,setFiles]=useState(true)
  const [left,setLeft]=useState(true)
  const [right,setRight]=useState(false)
  const narrow = () => window.matchMedia('(max-width: 850px)').matches
  const matching = items.filter(i => i.toLowerCase().includes(search.trim().toLowerCase()))
  const w=useBlueprintWorkspace()
  const path='/projects/'+project.id+'/ideas'
  const editable=api && project.role!=='viewer'
  const ideas=all.filter(i=>i.projectId===project.id)
  const [loading,setLoading]=useState(!!api)
  useEffect(()=>{
    if(!api)return
    let live=true
    api.request<{ideas:Idea[]}>(path).then(data=>{if(live)setAll(data.ideas)},e=>{if(live)setError(String(e))})
      .finally(()=>{if(live)setLoading(false)})
    return ()=>{live=false}
  },[api,path])
  async function assign(idea:Idea,value:string) {
    if(!editable)return
    try {
      const data=await api.request<{idea:Idea}>(path+'/assign',{ideaId:idea.id,item:value||null})
      setAll(prev=>prev.map(i=>i.id===idea.id?{...i,item:data.idea.item}:i))
    } catch(e){setError(String(e))}
  }
  const [previewId,setPreviewId]=useState('')
  const gallery=ideas.filter(i=>i.item===item)
  const preview=gallery.find(i=>i.id===previewId) ?? gallery[0]
  return <>
    <header className="bar workspace-bar">
      <Brand/>
      <div className="project-identity">
        <button className="back" onClick={back}>
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M20 12H4m7-7-7 7 7 7"/>
          </svg>
          {api ? 'All projects' : 'Back'}
        </button>
        <strong title={project.name} dir="auto">{project.name}</strong>
      </div>
      <nav aria-label="Project views">
        {['Planner','Moodboard'].map(view =>
          <button key={view} aria-current={tab===view?'page':undefined} onClick={()=>setTab(view)}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true">
              {view==='Planner' ? <path d="M3 3h18v18H3zM3 13h5m4 0h9M12 3v5m0 5v8"/> :
                <path d="M3 3h7v10H3zM14 3h7v6h-7zM3 17h7v4H3zM14 13h7v8h-7z"/>}
            </svg>
            {view}
          </button>
        )}
      </nav>
    </header>
    {error && <p role="alert">{error}</p>}
    <div hidden={tab!=='Planner'}>
      <div className="plan-grid" data-left={left} data-right={right}>
        <aside id="left-panel" hidden={!left}>
          <div className="tool-tabs">
            <button aria-pressed={files} onClick={()=>setFiles(true)}>Blueprint</button>
            <button aria-pressed={!files} onClick={()=>setFiles(false)}>Catalogue</button>
          </div>
          {w.draft && w.draft.panels.length > 0 && (
            <label className="floor-picker">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                strokeWidth="1.6" strokeLinejoin="round" aria-hidden="true">
                <path d="m3 7 9-4 9 4-9 4-9-4Zm0 5 9 4 9-4M3 17l9 4 9-4"/>
              </svg>
              Floor
              <select value={w.scope} disabled={!w.draft.floor && w.draft.panels.length === 1}
                onChange={event => {
                  w.setScope(event.currentTarget.value)
                  w.setView('model')
                  if (narrow()) setLeft(false)
                }}>
                {w.draft.panels.map(({ name }, index) =>
                  <option key={index} value={index}>{name}</option>)}
                {w.draft.floor && <option value="living">Living room detail</option>}
              </select>
            </label>
          )}
          <div hidden={!files}>
            <h2>Blueprint</h2>
            <ProjectFiles project={project} api={api} openLocal={w.openLocal} clearProject={w.clearProject}
              showBlueprint={file=>{w.openProject(file);setFiles(false);setLeft(!narrow())}}/>
          </div>
          {!files && <>
            <h2>Item catalogue</h2>
            <input type="search" aria-label="Search items" placeholder="Search items" value={search} onChange={e=>setSearch(e.target.value)}/>
            <div className="catalogue">{matching.map(i=>
              <button key={i} aria-pressed={right && i===item} onClick={()=>{
                setItem(i);setRight(true);if(narrow())setLeft(false)
              }}><FurnitureIcon item={i}/>{i}</button>)}</div>
            {!matching.length && <p>No items match your search.</p>}
          </>}
        </aside>
        <main className="studio">
          <PanelToggle side="left" open={left} toggle={()=>{setLeft(!left);if(!left && narrow())setRight(false)}}/>
          <PanelToggle side="right" open={right} toggle={()=>{setRight(!right);if(!right && narrow())setLeft(false)}}/>
          {w.fileError && <p role="alert">{w.fileError}</p>}
          <section className="canvas-area">
            {w.draft && <div className="model-layer" hidden={w.view!=='model'}>{w.draft.floor
              ? <DraftPlanner wallView={wallView} onWallView={setWallView} initialFloor={w.draft.floor} panels={w.draft.panels} scope={w.draft.panels.length ? w.scope : 'living'}/>
              : <BlueprintOverview wallView={wallView} onWallView={setWallView} key={w.scope} panel={w.draft.panels[Number(w.scope)]}/>}</div>}
            <div className="blueprint-layer" hidden={w.view!=='blueprint'}><BlueprintPreview blueprint={w.blueprint} draft={w.draft} checking={w.checking}/></div>
          </section>
          {w.draft && <button className="switch" onClick={()=>w.setView(w.view==='model'?'blueprint':'model')}>{w.view==='model'?'View original blueprint':'View model'}</button>}
        </main>
        <aside id="right-panel" hidden={!right}>
          <h2>{item}</h2>
          <h3>Linked ideas · {gallery.length}</h3>
          {loading?'Loading…':preview?<div className="gallery">
            <Tile idea={preview} interactive key={preview.id}/><strong>{preview.title}</strong>
            {isSource(preview) && <a href={preview.url} target="_blank" rel="noreferrer">Open source ↗</a>}
            <div className="strip">{gallery.map(idea=><button key={idea.id} aria-label={idea.title}
              aria-pressed={idea.id===preview.id} onClick={()=>setPreviewId(idea.id)}><Tile idea={idea}/></button>)}</div>
          </div>:<div className="empty-item"><FurnitureIcon item={item}/><p>No ideas linked to this {item.toLowerCase()} yet.</p></div>}
          {api && <button className="browse" onClick={()=>setTab('Moodboard')}>Open moodboard →</button>}
        </aside>
      </div>
    </div>
    <main className="page" hidden={tab!=='Moodboard'}>
      {!api ? <p>Sign in to save the rooms you love and build a moodboard for your own space.</p> :
        loading ? 'Loading…' : <Moodboard ideas={ideas} name={project.name} path={path}
          api={editable ? api : undefined} key={path} assign={assign} update={setAll}/>}
    </main>
  </>
}

export function Projects() {
  const { getAccessTokenSilently, logout, user }=useAuth0()
  const api=useMemo(()=>projectsApi(async()=>{ const token=await getAccessTokenSilently(); if(!token) throw Error("Sign in again."); return token }),[getAccessTokenSilently])
  const [projects,setProjects]=useState<Project[]>([])
  const [selected,setSelected]=useState<Project>()
  const [sharing,setSharing]=useState<Project>()
  const [error,setError]=useState('')
  const [busy,setBusy]=useState(true)
  const [creating,setCreating]=useState(false)
  useEffect(() => {
    if (selected) return
    let active = true
    setError('')
    api.projects().then(
      rows => { if (active) setProjects(rows) },
      e => { if (active) setError(String(e)) },
    ).finally(() => { if (active) setBusy(false) })
    return () => { active = false }
  }, [api, selected])
  if(selected)return <Workspace key={selected.id} project={selected} api={api} back={()=>{setBusy(true);setSelected(undefined)}}/>
  return <>
    <header className="bar dashboard-bar">
      <Brand/>
      <div className="account">
        <span className="initial">{(user?.name || user?.email || 'H').slice(0,1).toUpperCase()}</span>
        <span className="account-name">{user?.name || user?.email}</span>
        <button onClick={()=>logout({logoutParams:{returnTo:location.origin}})}>
          Sign out
          <svg width="17" height="17" viewBox="0 0 20 20" stroke="currentColor" strokeWidth="1.6" fill="none" aria-hidden="true">
            <path d="M9 3H3v14h6m-2-7h11m-5-5 5 5-5 5"/>
          </svg>
        </button>
      </div>
    </header>
    <main className="page dashboard">
      <div className="dashboard-heading">
        <p className="greeting">{user?.given_name ? 'Welcome back, ' + user.given_name : 'Welcome back'}</p>
        <h1>Your projects</h1>
        <button disabled={busy} onClick={() => setCreating(true)}>
          <svg width="18" height="18" viewBox="0 0 18 18" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
            <path d="M2 9h14M9 2v14"/>
          </svg>
          New project
        </button>
      </div>
      {error && <p role="alert">{error}</p>}
      {busy ? <p role="status">Loading projects…</p> : !projects.length && !error &&
        <section className="empty-projects">
          <img src={new URL('./interiors/bedroom.jpg', import.meta.url).href} alt=""/>
          <h2>Which room do you imagine first?</h2>
          <p>Start a new project for a cosy reading nook, a kitchen made for company or your whole home.</p>
        </section>}
      <div className="project-grid">
        {projects.map(p => (
          <article key={p.id}>
            <button className="open" onClick={() => setSelected(p)} aria-label={'Open '+p.name}>
              <span aria-hidden="true" className="cover"/>
              <span className="card-title">{p.name}</span>
              <span className="card-meta">
                {p.fileCount === undefined || p.ideaCount === undefined ? p.role :
                  p.fileCount+' '+(p.fileCount===1?'file':'files')+' · '+p.ideaCount+' moodboard '+(p.ideaCount===1?'card':'cards')}
              </span>
            </button>
            {p.role === 'owner' && <DeleteAction api={api} project={p} disabled={busy}
              deleted={()=>setProjects(current=>current.filter(row=>row.id!==p.id))}/>}
            {p.role === 'owner' && <button className="share-action" onClick={() => setSharing(p)} aria-label={'Share '+p.name}>
              <svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
                <path d="M7 9 13 5M7 11l6 4"/><circle cx="5" cy="10" r="2.6"/><circle cx="15" cy="4" r="2.6"/><circle cx="15" cy="16" r="2.6"/>
              </svg>
              Share
            </button>}
          </article>
        ))}
      </div>
      {creating && <CreateProject api={api} close={() => setCreating(false)} created={project => {
        setProjects(prev => [project, ...prev])
        setCreating(false)
        setSelected(project)
      }}/>}
      {sharing && <Share project={sharing} api={api} close={() => setSharing(undefined)}/>}
    </main>
  </>
}
