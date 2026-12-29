import { useState } from 'react'
import { isBlueprintImage } from './blueprint'
import type { Blueprint } from './blueprint'
import { analysisSize } from './blueprint-extraction'
import type { BlueprintDraft } from './blueprint-extraction'

export function BlueprintPreview({ blueprint, draft, checking }: {
  blueprint: Blueprint | null
  draft: BlueprintDraft | null
  checking: boolean
}) {
  const [showDetection, setShowDetection] = useState(true)
  if (!blueprint) {
    return (
      <div className="drawing drawing-blueprint">
        <div className="blueprint-empty">
          <h1>See your home take shape</h1>
          <p>Open a floor plan image to explore your layout in 3D.</p>
        </div>
      </div>
    )
  }

  const isImage = isBlueprintImage(blueprint.contentType)
  const walls = draft?.panels.length ? draft.panels.flatMap(({ evidence }) => evidence.walls) : draft?.evidence.walls ?? []
  const openings = draft ? [...draft.panels.flatMap(({ evidence }) => evidence.openings), ...draft.evidence.openings] : []
  return (
    <div className="drawing drawing-blueprint">
      <div className="blueprint-view">
        {isImage && (
          <div className="blueprint-evidence">
            <img key={blueprint.url} src={blueprint.url} alt={blueprint.name} />
            {draft && showDetection && (
              <svg viewBox={`0 0 ${analysisSize} ${analysisSize}`} preserveAspectRatio="none"
                aria-label="Detected walls and openings on the uploaded blueprint" role="img">
                {walls.map((segment, index) => <line key={index} className="detected-wall" {...segment} />)}
                {openings.map((segment, index) => <line key={index} className="detected-opening" {...segment} />)}
              </svg>
            )}
          </div>
        )}
        <div className="blueprint-actions glass">
          {checking && <p role="status">Reading blueprint walls and openings…</p>}
          {!checking && !draft && isImage &&
            <p>No floor plan could be extracted. Try a clear, top-down drawing with a light background.</p>}
          {draft && <label className="detection-toggle"><input type="checkbox" checked={showDetection}
            onChange={(event) => setShowDetection(event.target.checked)} /> Show detected lines</label>}
          <a href={blueprint.url} target="_blank" rel="noreferrer">Open original</a>
        </div>
      </div>
    </div>
  )
}
