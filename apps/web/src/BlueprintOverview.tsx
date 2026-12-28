import type { WallView } from './wall-view'
import { useState } from 'react'
import type { BlueprintPanel, PanelElement } from './blueprint-panels'

import { CanvasPanel, CanvasTools, ToolButton } from './CanvasTools'
import { ModelViewport } from './ModelViewport'

function resizeElement(element: PanelElement, ratio: number): PanelElement {
  return {
    x: Math.round(element.x * ratio),
    z: Math.round(element.z * ratio),
    width: Math.max(1, Math.round(element.width * ratio)),
    depth: Math.max(1, Math.round(element.depth * ratio)),
  }
}

export function BlueprintOverview({ panel, wallView, onWallView }: {
  panel: BlueprintPanel
  wallView: WallView
  onWallView: (mode: WallView) => void
}) {
  const startingWidth = panel.bounds.width
  const [width, setWidth] = useState(startingWidth)
  const [hasScale, setHasScale] = useState(false)
  const [scaleOpen, setScaleOpen] = useState(false)
  const ratio = width / startingWidth
  const model = {
    ...panel,
    bounds: resizeElement(panel.bounds, ratio),
    walls: panel.walls.map((wall) => resizeElement(wall, ratio)),
    windows: panel.windows.map((window) => resizeElement(window, ratio)),
  }

  return (
    <>
      <ModelViewport wallView={wallView} key={width} panel={model} position={{ x: 0, z: 0 }} rotation={0} showFurniture={false}
        editing={false} socket={null} blocked={false} onMove={() => {}} onRotate={() => {}} />
      <CanvasTools wallView={wallView} onWallView={onWallView} onOpenWalls={() => setScaleOpen(false)}>
        <ToolButton icon="measure" name="Model scale" panel={{ id: 'model-scale', open: scaleOpen }}
          onClick={() => setScaleOpen((open) => !open)} />
      </CanvasTools>
      <CanvasPanel id="model-scale" title="Model scale" open={scaleOpen}>
        <form className="draft-fields" onSubmit={(event) => {
          event.preventDefault()
          const metres = Number(new FormData(event.currentTarget).get('width'))
          if (!Number.isFinite(metres) || metres < .5 || metres > 100) return
          setWidth(Math.round(metres * 1000))
          setHasScale(true)
        }}>
          <label>Overall model width (m)
            <input type="number" name="width" min=".5" max="100" step=".01"
              defaultValue={startingWidth / 1000} required />
          </label>
          <button type="submit">Set scale</button>
          <span role="status">{hasScale ? 'Scale uses your measurement.' : 'Provisional scale. Enter the measured overall width.'}</span>
        </form>
      </CanvasPanel>
    </>
  )
}
