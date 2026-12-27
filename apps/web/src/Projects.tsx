import { Auth0Provider, useAuth0 } from '@auth0/auth0-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { blueprintAccept } from './blueprint'
import type { ShowBlueprint } from './blueprint'
import { projectsApi } from './projects-api'
import type { Asset, Project } from './projects-api'

function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : 'The request failed.'
}

type BlueprintActions = { showBlueprint: ShowBlueprint; clearBlueprint: () => void }

function ProjectFiles({ project, api, showBlueprint }: {
  project: Project
  api: ReturnType<typeof projectsApi>
  showBlueprint: ShowBlueprint
}) {
  const [assets, setAssets] = useState<Asset[] | null>(null)
  const [error, setError] = useState('')
  const [uploading, setUploading] = useState(false)
  const [opening, setOpening] = useState(false)
  const mounted = useRef(false)

  useEffect(() => {
    mounted.current = true
    return () => { mounted.current = false }
  }, [])

  useEffect(() => {
    let active = true
    let timer: number | undefined

    async function refresh() {
      try {
        const nextAssets = await api.assets(project.id)
        if (!active) return
        setAssets(nextAssets)
        if (nextAssets.some((asset) => asset.status === 'processing')) {
          timer = window.setTimeout(refresh, 2000)
        }
      } catch (failure) {
        if (active) setError(errorMessage(failure))
      }
    }

    void refresh()
    return () => {
      active = false
      window.clearTimeout(timer)
    }
  }, [api, project.id, uploading])

  async function upload(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const file = new FormData(form).get('plan')
    if (!(file instanceof File) || !file.size) return
    setUploading(true)
    setError('')
    try {
      await api.upload(project.id, file)
      form.reset()
    } catch (failure) {
      setError(errorMessage(failure))
    } finally {
      setUploading(false)
    }
  }

  async function openBlueprint(asset: Asset) {
    setError('')
    setOpening(true)
    try {
      const { url } = await api.download(asset.id)
      if (mounted.current) showBlueprint({ name: asset.fileName, contentType: asset.contentType, url })
    } catch (failure) {
      setError(errorMessage(failure))
    } finally {
      setOpening(false)
    }
  }

  return (
    <>
      {project.role !== 'viewer' && (
        <form className="project-form" onSubmit={upload}>
          <label>Blueprint <input name="plan" type="file" accept={blueprintAccept} required /></label>
          <button disabled={uploading}>{uploading ? 'Uploading…' : 'Upload blueprint'}</button>
        </form>
      )}
      {error && <p role="alert">{error}</p>}
      {assets === null ? <p>{error ? 'Files unavailable.' : 'Loading files…'}</p> : assets.length > 0 ? (
        <ul className="project-files">
          {assets.map((asset) => (
            <li key={asset.id}>
              <span>{asset.fileName} · {asset.status.replaceAll('_', ' ')}</span>
              {asset.status === 'available' && (
                <button disabled={opening} onClick={() => void openBlueprint(asset)}>Preview</button>
              )}
            </li>
          ))}
        </ul>
      ) : <p>No files uploaded.</p>}
    </>
  )
}

function SignedInProjects({ showBlueprint, clearBlueprint }: BlueprintActions) {
  const { getAccessTokenSilently, logout } = useAuth0()
  const api = useMemo(() => projectsApi(async () => {
    const token = await getAccessTokenSilently()
    if (!token) throw new Error('Sign in again to access your projects.')
    return token
  }), [getAccessTokenSilently])
  const [projects, setProjects] = useState<Project[]>([])
  const [selected, setSelected] = useState('')
  const [loading, setLoading] = useState(true)
  const [creating, setCreating] = useState(false)
  const [error, setError] = useState('')
  const project = projects.find(({ id }) => id === selected)

  useEffect(() => {
    let active = true
    api.projects().then(
      (items) => {
        if (!active) return
        setProjects(items)
        setSelected(items[0]?.id ?? '')
        setLoading(false)
      },
      (failure) => {
        if (!active) return
        setError(errorMessage(failure))
        setLoading(false)
      },
    )
    return () => { active = false }
  }, [api])

  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const name = String(new FormData(form).get('name') ?? '').trim()
    if (!name) return
    setCreating(true)
    setError('')
    try {
      const { project: created } = await api.createProject(name)
      setProjects((items) => [{ id: created.id, name, role: 'owner' }, ...items])
      clearBlueprint()
      setSelected(created.id)
      form.reset()
    } catch (failure) {
      setError(errorMessage(failure))
    } finally {
      setCreating(false)
    }
  }

  return (
    <>
      <button type="button" onClick={() => {
        clearBlueprint()
        void logout({ logoutParams: { returnTo: window.location.origin } })
      }}>Sign out</button>
      <form className="project-form" onSubmit={create}>
        <label>Project name <input name="name" maxLength={120} required /></label>
        <button disabled={loading || creating}>{creating ? 'Creating…' : 'Create project'}</button>
      </form>
      {error && <p role="alert">{error}</p>}
      {loading && <p>Loading projects…</p>}
      {projects.length > 0 && (
        <label>Project <select value={selected} disabled={creating} onChange={(event) => {
          clearBlueprint()
          setSelected(event.target.value)
        }}>
          {projects.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
        </select></label>
      )}
      {project && <ProjectFiles key={project.id} project={project} api={api} showBlueprint={showBlueprint} />}
    </>
  )
}

function AccountProjects(actions: BlueprintActions) {
  const { isLoading, isAuthenticated, error, loginWithRedirect } = useAuth0()
  const [signInError, setSignInError] = useState('')
  if (isLoading) return <p>Checking sign-in…</p>
  if (isAuthenticated) return <SignedInProjects {...actions} />
  return (
    <>
      {(error || signInError) && <p role="alert">{error?.message || signInError}</p>}
      <button onClick={() => void loginWithRedirect().catch((failure) => setSignInError(errorMessage(failure)))}>
        Sign in to manage projects and plan files
      </button>
    </>
  )
}

export function Projects(actions: BlueprintActions) {
  const auth = __HOMESPACE_AUTH__
  return (
    <section className="inspector projects" aria-labelledby="projects">
      <h2 id="projects">Projects</h2>
      {auth ? (
        <Auth0Provider
          domain={auth.domain}
          clientId={auth.clientId}
          cacheLocation="memory"
          useRefreshTokens
          authorizationParams={{
            redirect_uri: window.location.origin,
            audience: auth.audience,
            scope: 'openid profile email offline_access',
          }}
        >
          <AccountProjects {...actions} />
        </Auth0Provider>
      ) : <p>Sign-in needs an Auth0 connection. You can still preview a blueprint from this device.</p>}
    </section>
  )
}
