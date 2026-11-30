import { useState } from 'react'
import { createRoot } from 'react-dom/client'
import { BlueprintOverview } from './BlueprintOverview'
import { BlueprintPreview } from './BlueprintPreview'
import { DraftPlanner } from './DraftPlanner'
import { Projects } from './Projects'
import { WorkspaceNav } from './WorkspaceNav'
import { useBlueprintWorkspace } from './useBlueprintWorkspace'
import '@fontsource/barlow-condensed/latin-400.css'
import './styles.css'

function App() {
  const workspace = useBlueprintWorkspace()
  const { blueprint, draft, checking, fileError, view } = workspace
  const [projectsOpen, setProjectsOpen] = useState(false)

  return (
    <main className="studio" aria-label="HomeSpace floor plan studio">
      <WorkspaceNav view={view} hasDraft={!!draft} projectsOpen={projectsOpen}
        changeView={workspace.setView} toggleProjects={() => setProjectsOpen((open) => !open)}
        openFile={workspace.openLocal} />
      {fileError && <p className="file-alert glass" role="alert">{fileError}</p>}
      <section className="canvas-area" aria-label="Floor plan workspace">
        {draft && (
          <div className="model-layer" hidden={view !== 'model'}>
            {draft.floor
              ? <DraftPlanner initialFloor={draft.floor} panels={draft.panels} />
              : <BlueprintOverview panel={draft.panels[0]} />}
          </div>
        )}
        <div className="blueprint-layer" hidden={view !== 'blueprint'}>
          <BlueprintPreview blueprint={blueprint} draft={draft} checking={checking} />
        </div>
      </section>
      {blueprint && <div className="canvas-caption glass">
        <strong>{blueprint.name}</strong>
        <span>{view === 'model' ? 'Draft · assumed heights' : workspace.isProjectFile ? 'Project file' : 'Local file'}</span>
      </div>}
      <div id="workspace-projects" className="project-drawer glass" hidden={!projectsOpen}>
        <Projects showBlueprint={(file) => {
          workspace.openProject(file)
          setProjectsOpen(false)
        }} clearBlueprint={workspace.clearProject} />
        {view === 'model' && (
          <aside className="inspector">
            <h2>Review this draft</h2>
            {draft?.floor ? <>
              <p>Walls and visible window marks are read from both floor drawings. The living-room detail includes the detected passage and entry openings. Scale uses the printed 19 ft width. Heights are assumed.</p>
              <p>Use Blueprint to see which lines were detected. Test sockets are for trying clearance and have no walkthrough evidence.</p>
            </> : <p>Use Blueprint to compare the detected walls with your source. Wall heights are assumed. Review doors, windows, and any missing walls against the original.</p>}
          </aside>
        )}
      </div>
    </main>
  )
}

createRoot(document.getElementById('root')!).render(<App />)
