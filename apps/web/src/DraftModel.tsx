import type { FloorGeometry, FloorPoint } from '@homespace/geometry'
import { draftSofa, sofaBounds, wallPoint, wallSections } from './living-room-draft'

type Point3 = [x: number, y: number, z: number]

function project([x, y, z]: Point3) {
  return `${(x - z) * 0.82},${(x + z) * 0.41 - y}`
}

function polygon(points: Point3[]) {
  return points.map(project).join(' ')
}

export function DraftModel({ floor, position, rotation, showFurniture, socket, blocked }: {
  floor: FloorGeometry
  position: FloorPoint
  rotation: number
  showFurniture: boolean
  socket: (FloorPoint & { height: number }) | null
  blocked: boolean
}) {
  const corners = floor.rooms[0].vertexIds.map((id): Point3 => {
    const { x, z } = floor.vertices[id]
    return [x, 0, z]
  })
  const { left, right, top, bottom } = sofaBounds(position, rotation)
  const height = draftSofa.dimensionsMm.height

  return (
    <svg className="plan" viewBox="-3800 -3200 7500 6900" role="img" aria-label="3D cutaway of the living room draft">
      <polygon className="model-floor" points={polygon(corners)} />
      {floor.walls.filter(({ id }) => id === 'north' || id === 'west').flatMap((wall) =>
        wallSections(floor, wall).map(({ start, end, low, high }) => {
          const a = wallPoint(floor, wall, start)
          const b = wallPoint(floor, wall, end)
          return <polygon key={`${wall.id}-${start}-${low}`} className={`model-wall ${wall.id}`}
            points={polygon([[a.x, low, a.z], [b.x, low, b.z], [b.x, high, b.z], [a.x, high, a.z]])} />
        }),
      )}
      {showFurniture && (
        <g>
          <polygon className="model-sofa-side" points={polygon([[left, 0, bottom], [right, 0, bottom], [right, height, bottom], [left, height, bottom]])} />
          <polygon className="model-sofa-end" points={polygon([[right, 0, bottom], [right, 0, top], [right, height, top], [right, height, bottom]])} />
          <polygon className="model-sofa-top" points={polygon([[left, height, top], [right, height, top], [right, height, bottom], [left, height, bottom]])} />
        </g>
      )}
      {socket && (
        <g transform={`translate(${project([socket.x, socket.height, socket.z])})`}>
          <circle className={`test-socket ${blocked ? 'blocked' : ''}`} r="90" />
        </g>
      )}
    </svg>
  )
}
