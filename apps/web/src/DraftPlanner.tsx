import type { WallView } from './wall-view'
import { useEffect, useMemo, useState } from 'react'
import type { FloorGeometry, FloorPoint } from '@homespace/geometry'
import type { BlueprintPanel } from './blueprint-panels'
import { sofaLimits, draftSofa } from './living-room-draft'
import { CanvasTools, ToolButton } from './CanvasTools'
import { ModelViewport } from './ModelViewport'

export function DraftPlanner({ initialFloor: floor, panels, scope, wallView, onWallView }: {
  wallView: WallView
  onWallView: (mode: WallView) => void
  initialFloor: FloorGeometry
  panels: BlueprintPanel[]
  scope: string
}) {
  const [mode, setMode] = useState<'view' | 'edit'>('edit')
  const [showFurniture, setShowFurniture] = useState(true)
  const limits = useMemo(() => [sofaLimits(floor, panels[0], 0), sofaLimits(floor, panels[0], 90)], [floor, panels])
  const [placement, setPlacement] = useState(() => {
    const position = limits[0].fit(draftSofa.positionMm)
    return position ? { position, rotation: 0 } : { position: limits[1].fit(draftSofa.positionMm), rotation: 90 }
  })
  const { position, rotation } = placement
  const editing = mode === 'edit'
  const activePanel = scope !== 'living' ? panels[Number(scope)] : undefined
  const onUpperFloor = scope === '1'

  useEffect(() => {
    function onEscape(event: KeyboardEvent) {
      if (event.key === 'Escape' && !event.defaultPrevented) setMode('view')
    }
    window.addEventListener('keydown', onEscape)
    return () => window.removeEventListener('keydown', onEscape)
  }, [])

  function move(next: FloorPoint) {
    setPlacement(prev => prev.position ? {
      ...prev, position: limits[(prev.rotation % 180) / 90].move(prev.position, next),
    } : prev)
  }

  function rotate() {
    setPlacement(prev => {
      if (!prev.position) return prev
      const angle = (prev.rotation + 90) % 360
      const next = limits[(angle % 180) / 90].fit(prev.position)
      return next ? { rotation: angle, position: next } : prev
    })
  }

  return (
    <>
      <CanvasTools wallView={wallView} onWallView={onWallView}>
        {position && !onUpperFloor && <>
          <ToolButton icon="hand" name="View only" pressed={!editing} onClick={() => setMode('view')} />
          <ToolButton icon="pointer" name="Edit furniture" pressed={editing} onClick={() => setMode('edit')} />
          <ToolButton icon="furniture" name={showFurniture ? 'Hide furniture' : 'Show furniture'} pressed={showFurniture}
            onClick={() => setShowFurniture(visible => !visible)} />
        </>}
      </CanvasTools>
      <ModelViewport wallView={wallView} key={scope} floor={floor} panel={activePanel} position={position ?? draftSofa.positionMm} rotation={rotation}
        showFurniture={!!position && showFurniture && !onUpperFloor} editing={editing && !onUpperFloor}
        socket={null} blocked={false} onMove={move} onRotate={rotate} />
    </>
  )
}
