import { useState } from 'react'
import { Workspace } from './Projects'
import './welcome.css'

type Props = { signIn?: () => Promise<void>; error?: Error; loading?: boolean }

export function Welcome({ signIn, error, loading }: Props) {
  const [preview, setPreview] = useState(false)
  const [pending, setPending] = useState(false)
  const [failed, setFailed] = useState(false)

  async function connect() {
    if (!signIn) return
    setPending(true)
    setFailed(false)
    try {
      await signIn()
    } catch {
      setFailed(true)
      setPending(false)
    }
  }

  if (preview) return <Workspace project={{ id: 'local', name: 'Local preview', role: 'viewer' }}
    back={() => setPreview(false)} />

  return (
    <main className="entry">
      <div className="entry-brand"><img src="/homespace-mark.svg" width="36" height="36" alt="" />Homespace</div>
      <div className="entry-art" aria-hidden="true" />
      <section className="entry-content">
        <h1>Build your dream home</h1>
        <p>See your rooms in 3D, try out layouts and find a place for the ideas you love.</p>
        {(failed || error) && <p role="alert">We couldn’t sign you in. Please try again.</p>}
        {signIn ? <>
          <button className="entry-signin" disabled={pending || loading} onClick={connect}>
            {loading ? 'Checking sign-in…' : pending ? 'Opening sign-in…' : 'Sign in'}
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
              <path d="M2 10h15m-6-6 6 6-6 6"/>
            </svg>
          </button>
          <div className="entry-divider">or</div>
        </> : <p>Sign-in is unavailable. You can still open a floor plan on this device.</p>}
        <button className="entry-preview" onClick={() => setPreview(true)}>
          <svg width="19" height="19" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
            <path d="M3 16V4h14v12H3Zm6-12v5m0 4v3m0-7h4"/>
          </svg>
          Try your floor plan
        </button>
        <small>No account needed</small>
      </section>
    </main>
  )
}
