import { useState, useEffect } from 'react'
import { createRoot } from 'react-dom/client'
import { Auth0Provider, useAuth0 } from '@auth0/auth0-react'
import { Projects } from './Projects'
import { Welcome } from './Welcome'
import { Cards, type Idea } from './Ideas'
import './styles.css'
import './projects.css'

function Shared({token}:{token:string}) {
  const [data,setData]=useState<{name:string;ideas:Idea[]}>()
  const [error,setError]=useState('')
  useEffect(()=>{
    fetch('/api/shared',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({token}),credentials:'omit'})
      .then(async response=>{
        if(!response.ok)throw Error('This link is invalid, expired or turned off.')
        setData(await response.json())
      }).catch(e=>setError(String(e)))
  },[token])
  return <main className="page">{data?<><h1>{data.name}</h1><h2>Moodboard · View only</h2><Cards ideas={data.ideas}/></>:error||'Loading…'}</main>
}

function Home() {
  const { isLoading, isAuthenticated, loginWithRedirect, error } = useAuth0()
  if (isAuthenticated) return <Projects />
  return <Welcome signIn={() => loginWithRedirect()} error={error} loading={isLoading} />
}

const auth=__HOMESPACE_AUTH__
const root=createRoot(document.getElementById('root')!)
function render(){
  const hash=location.hash
  root.render(hash.startsWith('#share/')?<Shared key={hash} token={hash.slice(7)}/>:
    auth?<Auth0Provider {...auth} cacheLocation="memory" useRefreshTokens
      authorizationParams={{audience:auth.audience,redirect_uri:location.origin,scope:'openid profile email offline_access'}}>
      <Home/>
    </Auth0Provider>:<Welcome/>)
}
window.addEventListener('hashchange',render)
render()
