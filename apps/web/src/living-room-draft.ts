import type { BlueprintPanel } from './blueprint-panels'
import { furnitureTransformSchema } from '@homespace/contracts'
import { pointAlongWall, wallLengthMm } from '@homespace/geometry'
import type { FloorGeometry, FloorPoint, Wall } from '@homespace/geometry'

export const draftSofa = furnitureTransformSchema.parse({
  positionMm: { x: 1250, y: 0, z: 2050 },
  rotationDeg: 0,
  dimensionsMm: { width: 2100, height: 850, depth: 900 },
})

export function wallPoint(floor: FloorGeometry, wall: Wall, offsetMm: number): FloorPoint {
  const { vertices } = floor
  return pointAlongWall(vertices[wall.startVertexId], vertices[wall.endVertexId], offsetMm)
}

export function wallLength(floor: FloorGeometry, wall: Wall): number {
  const { vertices } = floor
  return wallLengthMm(vertices[wall.startVertexId], vertices[wall.endVertexId])
}

export function wallSections(floor: FloorGeometry, wall: Wall) {
  const wallOpenings = floor.openings.filter(({ wallId }) => wallId === wall.id)
    .sort((first, second) => first.distanceAlongWallMm - second.distanceAlongWallMm)
  const sections = []
  let position = 0
  for (const opening of wallOpenings) {
    const start = opening.distanceAlongWallMm
    const end = start + opening.widthMm
    sections.push({ start: position, end: start, low: 0, high: wall.heightMm })
    sections.push({ start, end, low: 0, high: opening.sillHeightMm })
    sections.push({ start, end, low: opening.sillHeightMm + opening.heightMm, high: wall.heightMm })
    position = end
  }
  sections.push({ start: position, end: wallLength(floor, wall), low: 0, high: wall.heightMm })
  return sections.filter(({ start, end, low, high }) => end > start && high > low)
}

export function sofaBounds(position: FloorPoint, rotation: number) {
  const { width, depth } = draftSofa.dimensionsMm
  const halfWidth = (rotation % 180 === 0 ? width : depth) / 2
  const halfDepth = (rotation % 180 === 0 ? depth : width) / 2
  return {
    left: position.x - halfWidth, right: position.x + halfWidth,
    top: position.z - halfDepth, bottom: position.z + halfDepth,
  }
}

export function roomSize(floor: FloorGeometry) {
  return { width: floor.vertices.se.x, depth: floor.vertices.se.z }
}

// Treat the sofa centre as a moving point. Expand each solid by the rotated
// half-extents so neither side of the sofa can enter the wall.
export function sofaLimits(floor: FloorGeometry, panel: BlueprintPanel | undefined, rotation: number) {
  const { width, depth } = roomSize(floor)
  const half = sofaBounds({ x: 0, z: 0 }, rotation)
  const inset = (id: string) => Math.ceil((floor.walls.find(w => w.id === id)?.thicknessMm ?? 0) / 2) + 1
  const minX = half.right + inset('west')
  const maxX = width - half.right - inset('east')
  const minZ = half.bottom + inset('north')
  const maxZ = depth - half.bottom - inset('south')
  // The ground floor and living room use the same origin. Respect both
  // representations, including window sills, regardless of visibility.
  const obstacles = [...(panel?.walls ?? []), ...(panel?.windows ?? [])].map(part => ({
    left: part.x - half.right - 1,
    right: part.x + part.width + half.right + 1,
    top: part.z - half.bottom - 1,
    bottom: part.z + part.depth + half.bottom + 1,
  })).filter(b => b.left < maxX && b.right > minX && b.top < maxZ && b.bottom > minZ)

  const inside = (p: FloorPoint) => p.x >= minX && p.x <= maxX && p.z >= minZ && p.z <= maxZ &&
    !obstacles.some(b => p.x > b.left && p.x < b.right && p.z > b.top && p.z < b.bottom)

  // At spawn or rotation the closest valid point lies on a boundary or
  // shares one coordinate with the requested centre.
  function fit(target: FloorPoint): FloorPoint | null {
    if (inside(target)) return { x: target.x, z: target.z }
    const xs = new Set([minX, maxX, target.x])
    const zs = new Set([minZ, maxZ, target.z])
    for (const b of obstacles) {
      xs.add(b.left).add(b.right)
      zs.add(b.top).add(b.bottom)
    }
    let best: FloorPoint | null = null
    let distance = Infinity
    for (const x of xs) for (const z of zs) {
      const d = (x - target.x) ** 2 + (z - target.z) ** 2
      if (d < distance && inside({ x, z })) {
        best = { x, z }
        distance = d
      }
    }
    return best
  }

  // Sweep both axes so a fast pointer cannot skip a thin wall. The other
  // axis stays free to slide along the face.
  function move(from: FloorPoint, target: FloorPoint): FloorPoint {
    let x = Math.max(minX, Math.min(maxX, Math.round(target.x)))
    let z = Math.max(minZ, Math.min(maxZ, Math.round(target.z)))
    for (const b of obstacles) {
      if (from.z <= b.top || from.z >= b.bottom) continue
      if (from.x <= b.left) x = Math.min(x, b.left)
      if (from.x >= b.right) x = Math.max(x, b.right)
    }
    for (const b of obstacles) {
      if (x <= b.left || x >= b.right) continue
      if (from.z <= b.top) z = Math.min(z, b.top)
      if (from.z >= b.bottom) z = Math.max(z, b.bottom)
    }
    return { x, z }
  }
  return { fit, move }
}

export function socketBlocked(position: FloorPoint, rotation: number, socket: FloorPoint, heightMm: number) {
  const { left, right, top, bottom } = sofaBounds(position, rotation)
  return heightMm <= draftSofa.dimensionsMm.height &&
    Math.hypot(Math.max(left - socket.x, 0, socket.x - right),
      Math.max(top - socket.z, 0, socket.z - bottom)) <= 150
}
