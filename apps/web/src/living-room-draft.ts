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

export function clampSofa(floor: FloorGeometry, position: FloorPoint, rotation: number): FloorPoint {
  const { width, depth } = roomSize(floor)
  const origin = sofaBounds({ x: 0, z: 0 }, rotation)
  return {
    x: Math.round(Math.max(origin.right, Math.min(width - origin.right, position.x))),
    z: Math.round(Math.max(origin.bottom, Math.min(depth - origin.bottom, position.z))),
  }
}

export function socketBlocked(position: FloorPoint, rotation: number, socket: FloorPoint, heightMm: number) {
  const { left, right, top, bottom } = sofaBounds(position, rotation)
  return heightMm <= draftSofa.dimensionsMm.height &&
    Math.hypot(Math.max(left - socket.x, 0, socket.x - right),
      Math.max(top - socket.z, 0, socket.z - bottom)) <= 150
}
