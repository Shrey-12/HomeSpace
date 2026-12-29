import { useRef, useState } from 'react'
import { Cards, links, pinterest, type Idea, type Api } from './Ideas'


type Props = {
  name:string
  path:string
  ideas:Idea[]
  api?:Api
  assign:(idea:Idea,item:string)=>void
  update:(change:(prev:Idea[])=>Idea[])=>void
}

export function Moodboard({name,path,ideas,api,assign,update}:Props) {
  const [busy,setBusy]=useState(false)
  const [status,setStatus]=useState('')
  const picker = useRef<HTMLInputElement>(null)
  const [error,setError] = useState('')
  const [filter,setFilter] = useState('')
  const categories = [...new Set(ideas.map(idea => idea.item || 'Unlinked'))]
  const active = categories.includes(filter) ? filter : ''
  const visible = active ? ideas.filter(idea => (idea.item || 'Unlinked') === active) : ideas

  async function remove(idea: Idea) {
    if (!api || busy) return
    setBusy(true)
    setError('')
    try {
      const result = await api.request<{deleted:string}>(path+'/delete', {ideaId:idea.id})
      if (result.deleted !== idea.id) throw Error('Deletion could not be confirmed.')
      update(previous => previous.filter(entry => entry.id !== idea.id))
      setStatus('Removed from '+name)
    } catch (reason) {
      setError('Could not delete “'+idea.title+'”. '+String(reason))
    } finally {
      setBusy(false)
    }
  }

  async function save(source: File) {
    if(!api || busy)return
    setBusy(true)
    setStatus('')
    setError('')
    setFilter('')
    try {
      const entries=links(await source.text()).filter(entry => {
        if (!('url' in entry)) return false
        const url = new URL(entry.url)
        return !!pinterest(url) || url.hostname === 'pin.it' ||
          (/(^|[.])instagram[.]com$/.test(url.hostname) && /^\/(?:[\w.]+\/)?(?:p|reels?|tv)\//.test(url.pathname))
      })
      if(!entries.length)throw Error('No Pinterest boards, Pins or Instagram posts found in this file.')
      let count=0
      for(let i=0;i<entries.length;i+=50){
        const {added}=await api.request<{added:Idea[]}>(path,{entries:entries.slice(i,i+50)})
        update(prev=>[...added,...prev])
        count+=added.length
      }
      setStatus(count ? 'Added '+count+(count===1?' card':' cards')+' to '+name+'.' : 'Already on this board.')

    } catch(e){setError(String(e))} finally {setBusy(false)}
  }

  async function move(from:number,to:number){
    if (!api || busy || from<0 || from===to) return
    const sorted = [...ideas]
    const start = ideas.indexOf(visible[from])
    const end = ideas.indexOf(visible[to])
    sorted.splice(end,0,...sorted.splice(start,1))
    setBusy(true)
    try{
      const ids=sorted.map(i=>i.id)
      await api.request(path+'/order',{ids})
      const order=new Map(ids.map((id,index)=>[id,index]))
      update(prev=>[...prev].sort((a,b)=>(order.get(a.id)??-1)-(order.get(b.id)??-1)))
      setStatus('Arrangement saved.')
    }catch(e){setError(String(e))}finally{setBusy(false)}
  }

  async function edit(idea:Idea,title:string){
    if(!api)return
    try {
      const data=await api.request<{idea:Idea}>(path+'/edit',{ideaId:idea.id,title})
      update(prev=>prev.map(i=>i.id===idea.id?{...i,title:data.idea.title}:i))
      setStatus('Card updated.')
    }catch(e){setError(String(e))}
  }

  return <section className="mood">
    <div className="collection-head">
      <h1>Moodboard <small>{ideas.length}</small></h1>
      {api && <div className="collection-import">
        <button disabled={busy} onClick={()=>picker.current?.click()}>
          <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
            <path d="M4 15v5h16v-5M12 16V3m-6 6 6-6 6 6"/>
          </svg>
          Upload saved ideas
        </button>
        <input hidden ref={picker} type="file" accept=".json,.html,.htm,.txt,.csv" onChange={event=>{
          const file=event.target.files?.[0]
          event.target.value=''
          if(file) void save(file)
        }}/>
        <small>Pinterest or Instagram · JSON, HTML, CSV, TXT</small>
      </div>}
    </div>
    {categories.length>1 && <nav className="collection-tabs" aria-label="Filter by planner item">
      {['',...categories].map(category=>
        <button key={category} aria-pressed={category===active} onClick={()=>setFilter(category)}>{category || 'All ideas'}</button>
      )}
    </nav>}
    {error && <p role="alert">{error}</p>}
    {ideas.length ? <Cards ideas={visible} actions={api ? {assign,edit,move,remove,busy} : undefined}/> :
      <div className="collection-empty">
        <h2>{api ? 'What feels like home to you?' : name + ' has no saved ideas yet'}</h2>
        {api && <p>Upload a Pinterest board export or an Instagram saved list, then link your favourite finds to furniture in your plan.</p>}
      </div>}
    {(busy || status) && <p role="status" className="board-toast" onAnimationEnd={()=>setStatus('')} key={String(busy)+status}>{busy?'Saving…':status}</p>}
  </section>
}
