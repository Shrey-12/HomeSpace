import { useEffect, useState } from 'react'
import { acceptsBlueprint, isBlueprintImage } from './blueprint'
import type { Blueprint } from './blueprint'
import { scanBlueprint } from './blueprint-extraction'
import type { BlueprintDraft } from './blueprint-extraction'

type Source = { kind: 'device'; file: File } | { kind: 'project'; blueprint: Blueprint }
export type WorkspaceView = 'blueprint' | 'model'

export function useBlueprintWorkspace() {
  const [source, setSource] = useState<Source | null>(null)
  const [objectUrl, setObjectUrl] = useState('')
  const [view, setView] = useState<WorkspaceView>('blueprint')
  const [scope, setScope] = useState('0')
  const [draft, setDraft] = useState<BlueprintDraft | null>(null)
  const [checking, setChecking] = useState(false)
  const [fileError, setFileError] = useState('')
  const blueprint = source?.kind === 'project' ? source.blueprint
    : source && objectUrl ? { name: source.file.name, contentType: source.file.type, url: objectUrl } : null

  useEffect(() => {
    if (!source) return
    const controller = new AbortController()
    const local = source.kind === 'device' ? source.file : null
    const contentType = source.kind === 'device' ? source.file.type : source.blueprint.contentType
    const url = local ? URL.createObjectURL(local) : null
    if (url) setObjectUrl(url)

    async function generateDraft() {
      try {
        let file: Blob | null = local
        if (source?.kind === 'project') {
          const response = await fetch(source.blueprint.url, { signal: controller.signal })
          if (!response.ok) return
          file = await response.blob()
        }
        const result = file && await scanBlueprint(file)
        if (controller.signal.aborted || !result) return
        setDraft(result)
        setView('model')
      } catch {
        // Image decoding can fail. Keep the source available for inspection.
      } finally {
        if (!controller.signal.aborted) setChecking(false)
      }
    }

    if (isBlueprintImage(contentType)) void generateDraft()
    return () => {
      controller.abort()
      if (url) URL.revokeObjectURL(url)
    }
  }, [source])

  function open(next: Source | null) {
    const contentType = next?.kind === 'device' ? next.file.type : next?.blueprint.contentType
    setFileError('')
    setDraft(null)
    setScope('0')
    setObjectUrl('')
    setChecking(!!contentType && isBlueprintImage(contentType))
    setView('blueprint')
    setSource(next)
  }

  function openLocal(file: File) {
    if (!acceptsBlueprint(file.type) || file.size === 0) {
      setFileError('Choose a nonempty JPG, PNG, WebP, or PDF file.')
      return
    }
    open({ kind: 'device', file })
  }

  return {
    scope, setScope, blueprint, draft, checking, fileError, view, setView, openLocal,
    isProjectFile: source?.kind === 'project',
    openProject: (blueprint: Blueprint) => open({ kind: 'project', blueprint }),
    clearProject: () => { if (source?.kind === 'project') open(null) },
  }
}
