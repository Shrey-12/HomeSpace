export type Project = { ideaCount?: number; fileCount?: number; id: string; name: string; role: 'owner' | 'editor' | 'viewer' }
export type Asset = { id: string; fileName: string; contentType: string; status: string }

export function projectsApi(getToken: () => Promise<string>) {
  async function request<T>(path: string, body?: object): Promise<T> {
    const headers: Record<string, string> = { Authorization: `Bearer ${await getToken()}` }
    if (body) headers['Content-Type'] = 'application/json'
    const response = await fetch(`/api${path}`, {
      headers,
      method: body ? 'POST' : 'GET',
      body: body ? JSON.stringify(body) : undefined,
    })
    const data = await response.json().catch(() => null)
    if (!response.ok || !data) {
      throw new Error(data?.error?.message || `HomeSpace API unavailable or request failed (${response.status}).`)
    }
    return data as T
  }

  async function list<T>(path: string, key: 'projects' | 'assets'): Promise<T[]> {
    const items: T[] = []
    let nextCursor: string | null = null
    do {
      const query = new URLSearchParams({ limit: '100' })
      if (nextCursor) query.set('cursor', nextCursor)
      const page: Record<typeof key, T[]> & { nextCursor: string | null } =
        await request(`${path}?${query}`)
      items.push(...page[key])
      nextCursor = page.nextCursor
    } while (nextCursor)
    return items
  }

  return {
    request,
    projects: () => list<Project>('/projects', 'projects'),
    createProject: (name: string) => request<{ project: { id: string } }>('/projects', { name }),
    assets: (projectId: string) => list<Asset>(`/projects/${projectId}/assets`, 'assets'),
    async upload(projectId: string, file: File) {
      const { asset, upload } = await request<{
        asset: Asset
        upload: { method: 'POST'; url: string; fields: Record<string, string> }
      }>(`/projects/${projectId}/assets/upload-url`, {
        fileName: file.name,
        contentType: file.type,
        sizeBytes: file.size,
      })
      const form = new FormData()
      for (const [key, value] of Object.entries(upload.fields)) form.append(key, value)
      form.append('file', file)
      const response = await fetch(upload.url, { method: upload.method, body: form })
      if (!response.ok) throw new Error(`File storage rejected the upload (${response.status}).`)
      await request<{ asset: Asset }>(`/assets/${asset.id}/complete`, {})
    },
    download: (id: string) => request<{ url: string }>(`/assets/${id}/download-url`),
  }
}
