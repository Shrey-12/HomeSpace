import { useEffect, useState } from 'react'
import type { FloorGeometry, FloorPoint } from '@homespace/geometry'
import type { BlueprintPanel } from './blueprint-panels'
import {
  clampSofa, draftSofa, socketBlocked, wallLength, wallPoint,
} from './living-room-draft'
import { CanvasPanel, CanvasTools, ToolButton } from './CanvasTools'
import { ModelViewport } from './ModelViewport'
import { WallReferences } from './WallReferences'
import { WallSelect } from './WallSelect'

export function DraftPlanner({ initialFloor: floor, panels }: {
  initialFloor: FloorGeometry
  panels: BlueprintPanel[]
}) {
  const [scope, setScope] = useState(panels.length ? '0' : 'living')
  const [openTool, setOpenTool] = useState<'floor' | 'planning' | null>(null)
  const [mode, setMode] = useState<'view' | 'edit'>('edit')
  const [showFurniture, setShowFurniture] = useState(true)
  const [position, setPosition] = useState<FloorPoint>(draftSofa.positionMm)
  const [rotation, setRotation] = useState(0)
  const [socketWall, setSocketWall] = useState('')
  const [socketOffset, setSocketOffset] = useState(1200)
  const [socketHeight, setSocketHeight] = useState(300)
  const wall = floor.walls.find(({ id }) => id === socketWall)
  const socket = wall ? { ...wallPoint(floor, wall, socketOffset), height: socketHeight } : null
  const blocked = !!socket && socketBlocked(position, rotation, socket, socketHeight)
  const editing = mode === 'edit'
  const activePanel = scope !== 'living' ? panels[Number(scope)] : undefined
  const onUpperFloor = scope === '1'
  const movingFurniture = editing && showFurniture && !onUpperFloor

  useEffect(() => {
    function onEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') setMode('view')
    }
    window.addEventListener('keydown', onEscape)
    return () => window.removeEventListener('keydown', onEscape)
  }, [])

  function move(next: FloorPoint) {
    setPosition(clampSofa(floor, next, rotation))
  }

  function rotate() {
    const next = (rotation + 90) % 360
    setRotation(next)
    setPosition(clampSofa(floor, position, next))
  }

  return (
    <>
      <CanvasTools>
        {panels.length > 0 && <ToolButton icon="floors" name="Choose floor"
          panel={{ id: 'floor-tools', open: openTool === 'floor' }}
          onClick={() => setOpenTool((tool) => tool === 'floor' ? null : 'floor')} />}
        {!onUpperFloor && <>
          <ToolButton icon="hand" name="View only" pressed={!editing} onClick={() => setMode('view')} />
          <ToolButton icon="pointer" name="Edit furniture" pressed={editing} onClick={() => setMode('edit')} />
          <ToolButton icon="furniture" name="Show furniture" pressed={showFurniture}
            onClick={() => setShowFurniture((visible) => !visible)} />
          <ToolButton icon="sliders" name="Planning tools"
            panel={{ id: 'planning-tools', open: openTool === 'planning' }}
            onClick={() => setOpenTool((tool) => tool === 'planning' ? null : 'planning')} />
        </>}
      </CanvasTools>
      {panels.length > 0 && (
        <CanvasPanel id="floor-tools" title="Floor" open={openTool === 'floor'}>
          <div className="draft-tools">
            <label>Show <select value={scope} onChange={(event) => {
              setScope(event.currentTarget.value)
              setOpenTool(null)
            }}>
              {panels.map(({ name }, index) => <option key={name} value={index}>{name}</option>)}
              <option value="living">Living room detail</option>
            </select></label>
          </div>
        </CanvasPanel>
      )}
      <ModelViewport key={scope} floor={floor} panel={activePanel} position={position} rotation={rotation}
        showFurniture={showFurniture && !onUpperFloor} editing={editing && !onUpperFloor}
        socket={onUpperFloor ? null : socket} blocked={blocked} onMove={move} onRotate={rotate} />
      <CanvasPanel id="planning-tools" title="Planning tools" open={openTool === 'planning' && !onUpperFloor}>
        <p className="draft-hint">
          {movingFurniture && 'Drag the sofa to place it. '}
          Drag the background to orbit. Scroll or pinch to zoom.
        </p>
        {movingFurniture && (
          <div className="draft-fields">
            <span>Sofa · {position.x} mm across, {position.z} mm down</span>
          </div>
        )}
        {!onUpperFloor && <div className="draft-fields">
          <WallSelect walls={floor.walls} label="Test socket" emptyLabel="None" value={socketWall} onChange={(id) => {
            setSocketWall(id)
            setSocketOffset(1200)
          }} />
          {wall && <>
            <label>Offset · {socketOffset} mm <input type="range" min={0} max={wallLength(floor, wall)} value={socketOffset}
              onChange={(event) => setSocketOffset(event.currentTarget.valueAsNumber)} /></label>
            <label>Height · {socketHeight} mm <input type="range" min={0} max={wall.heightMm} step={50} value={socketHeight}
              onChange={(event) => setSocketHeight(event.currentTarget.valueAsNumber)} /></label>
            <p role="status" className={blocked ? 'alert' : undefined}>
              {blocked ? 'Sofa blocks access to the test socket.' : 'Test socket is clear.'}
            </p>
          </>}
        </div>}
        <WallReferences walls={floor.walls} hidden={onUpperFloor} />
      </CanvasPanel>
    </>
  )
}
