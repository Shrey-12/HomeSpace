import { blueprintAccept } from './blueprint'
import type { WorkspaceView } from './useBlueprintWorkspace'

export function WorkspaceNav({ view, hasDraft, projectsOpen, changeView, toggleProjects, openFile }: {
  view: WorkspaceView
  hasDraft: boolean
  projectsOpen: boolean
  changeView: (view: WorkspaceView) => void
  toggleProjects: () => void
  openFile: (file: File) => void
}) {
  return (
    <nav className="floating-nav glass" aria-label="Workspace navigation">
      <div className="brand">
        <img className="brand-mark" src="/homespace-mark.svg" alt="" width={36} height={36} />
        <span className="brand-wordmark">Home<span>Space</span></span>
      </div>
      {hasDraft && (
        <div className="nav-views modes" role="group" aria-label="Plan view">
          <button aria-pressed={view === 'blueprint'} onClick={() => changeView('blueprint')}>Blueprint</button>
          <button aria-pressed={view === 'model'} onClick={() => changeView('model')}>3D planner</button>
        </div>
      )}
      <div className="nav-actions">
        <button type="button" className="nav-projects" aria-expanded={projectsOpen}
          aria-controls="workspace-projects" onClick={toggleProjects}>Projects</button>
        <label className="file-picker">
          <span>Open a blueprint</span>
          <input type="file" accept={blueprintAccept} onChange={(event) => {
            const file = event.currentTarget.files?.[0]
            event.currentTarget.value = ''
            if (file) openFile(file)
          }} />
        </label>
      </div>
    </nav>
  )
}
