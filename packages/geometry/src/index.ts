import type { FloorPoint } from '@homespace/contracts'

export type { FloorGeometry, FloorPoint, Opening, Wall } from '@homespace/contracts'

export function wallLengthMm(start: FloorPoint, end: FloorPoint): number {
  return Math.hypot(end.x - start.x, end.z - start.z)
}

export function pointAlongWall(start: FloorPoint, end: FloorPoint, distanceMm: number): FloorPoint {
  const length = wallLengthMm(start, end)
  if (length === 0) return start
  const fraction = distanceMm / length
  return {
    x: start.x + fraction * (end.x - start.x),
    z: start.z + fraction * (end.z - start.z),
  }
}

export const millimetresToMetres = (mm: number) => mm / 1000

export function floorPointToMetres({ x, z }: FloorPoint, heightMm = 0) {
  return { x: millimetresToMetres(x), y: millimetresToMetres(heightMm), z: millimetresToMetres(z) }
}
