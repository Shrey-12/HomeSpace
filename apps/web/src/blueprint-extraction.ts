import { floorGeometrySchema } from '@homespace/contracts'
import { extractPanels } from './blueprint-panels'
import type { BlueprintPanel } from './blueprint-panels'
import { analysisSize, hasRasterSize, rasterColors, runs } from './raster-lines'
import type { Run, Segment } from './raster-lines'
import { genericBlueprintPanels } from './generic-floor-plan'
import type { FloorGeometry } from '@homespace/geometry'

export { analysisSize } from './raster-lines'
// This first detector uses the page layout of the user's two-panel drawing.
// Search zones locate features. The wall and opening coordinates come from pixels.
const exteriorWidthMm = 19 * 304.8
const assumedCeilingMm = 3000

export type BlueprintDraft = {
  floor: FloorGeometry | null
  panels: BlueprintPanel[]
  evidence: { walls: Segment[]; openings: Segment[] }
}


const width = (run: Run) => run.end - run.start
const midpoint = (run: Run) => (run.start + run.end) / 2

function longest(matches: Run[], minWidth: number) {
  return matches.reduce<Run | undefined>((best, item) =>
    width(item) >= minWidth && (!best || width(item) > width(best)) ? item : best, undefined)
}

export function extractLivingRoom(pixels: Uint8ClampedArray): BlueprintDraft | null {
  if (!hasRasterSize(pixels)) return null
  const colors = rasterColors(pixels)
  const gray = colors.gray(62, 178, 17)
  const { blue } = colors

  function coverage(start: number, end: number, test: (index: number) => boolean) {
    let count = 0
    for (let i = start; i < end; i++) if (test(i)) count++
    return count / (end - start)
  }

  const west = longest(runs(135, 181, (x) => coverage(620, 833, (y) => gray(x, y)) > 0.86), 8)
  const exteriorEast = longest(runs(480, 526, (x) => coverage(635, 815, (y) => gray(x, y)) > 0.86), 8)
  const north = longest(runs(566, 620, (y) => coverage(175, 411, (x) => gray(x, y)) > 0.9), 8)
  const east = longest(runs(394, 444, (x) => coverage(786, 823, (y) => gray(x, y)) > 0.86), 5)
  const south = longest(runs(826, 875, (y) => coverage(326, 337, (x) => gray(x, y)) > 0.85), 8)
  if (!west || !exteriorEast || !north || !east || !south) return null

  const x0 = midpoint(west)
  const x1 = midpoint(east)
  const y0 = midpoint(north)
  const y1 = midpoint(south)
  const eastStart = longest(runs(Math.round(y0), Math.round(y1), (y) =>
    coverage(east.start, east.start + Math.min(7, width(east)), (x) => gray(x, y)) > 0.7,
  ), 90)
  const window = longest(runs(Math.round(x0) + 15, Math.round(x1) - 12, (x) =>
    coverage(south.start - 4, south.end, (y) => blue(x, y)) > 0.22,
  ), 45)
  if (!eastStart || !window) return null
  const entryPier = longest(runs(window.end, Math.round(x1) - 12, (x) =>
    coverage(south.start, south.end, (y) => gray(x, y)) > 0.76,
  ), 12)
  if (!entryPier || entryPier.end > x1 - 28 || eastStart.start < y0 + 30) return null

  const mmPerPixel = exteriorWidthMm / (exteriorEast.end - west.start)
  const mm = (pixels: number) => Math.round(pixels * mmPerPixel)
  const roomWidth = mm(x1 - x0)
  const roomDepth = mm(y1 - y0)
  if (roomWidth < 3300 || roomWidth > 4900 || roomDepth < 3400 || roomDepth > 5000) return null

  const opening = (id: string, wallId: string, type: 'door' | 'window', start: number, end: number, origin: number) => ({
    id, wallId, type, distanceAlongWallMm: mm(start - origin), widthMm: mm(end - origin) - mm(start - origin),
    heightMm: type === 'window' ? 1150 : 2200, sillHeightMm: type === 'window' ? 900 : 0,
  })
  const floor = floorGeometrySchema.parse({
    vertices: { nw: { x: 0, z: 0 }, ne: { x: roomWidth, z: 0 }, se: { x: roomWidth, z: roomDepth }, sw: { x: 0, z: roomDepth } },
    walls: [
      { id: 'north', startVertexId: 'nw', endVertexId: 'ne', thicknessMm: mm(width(north)), heightMm: assumedCeilingMm },
      { id: 'east', startVertexId: 'ne', endVertexId: 'se', thicknessMm: mm(width(east)), heightMm: assumedCeilingMm },
      { id: 'south', startVertexId: 'sw', endVertexId: 'se', thicknessMm: mm(width(south)), heightMm: assumedCeilingMm },
      { id: 'west', startVertexId: 'nw', endVertexId: 'sw', thicknessMm: mm(width(west)), heightMm: assumedCeilingMm },
    ],
    rooms: [{ id: 'living', name: 'Living room', vertexIds: ['nw', 'ne', 'se', 'sw'] }],
    openings: [
      opening('stair-passage', 'east', 'door', y0, eastStart.start, y0),
      opening('front-window', 'south', 'window', window.start, window.end, x0),
      opening('entry-gap', 'south', 'door', entryPier.end, x1, x0),
    ],
  })
  return {
    floor,
    panels: extractPanels(pixels, { x: x0, z: y0 }),
    evidence: {
      walls: [
        { x1: x0, y1: y0, x2: x1, y2: y0 },
        { x1: x0, y1: y0, x2: x0, y2: y1 },
        { x1, y1: eastStart.start, x2: x1, y2: y1 },
        { x1: x0, y1, x2: window.start, y2: y1 },
        { x1: window.end, y1, x2: entryPier.end, y2: y1 },
      ],
      openings: [
        { x1, y1: y0, x2: x1, y2: eastStart.start },
        { x1: window.start, y1, x2: window.end, y2: y1 },
        { x1: entryPier.end, y1, x2: x1, y2: y1 },
      ],
    },
  }
}

export async function scanBlueprint(file: Blob) {
  const image = await createImageBitmap(file)
  try {
    const aspect = image.width / image.height
    const canvas = document.createElement('canvas')
    canvas.width = analysisSize
    canvas.height = analysisSize
    const context = canvas.getContext('2d', { willReadFrequently: true })
    if (!context) return null
    context.fillStyle = '#fff'
    context.fillRect(0, 0, analysisSize, analysisSize)
    context.drawImage(image, 0, 0, analysisSize, analysisSize)
    const pixels = context.getImageData(0, 0, analysisSize, analysisSize).data
    const detailed = Math.abs(aspect - 1) < 0.04 ? extractLivingRoom(pixels) : null
    if (detailed) return detailed
    return extractGenericBlueprint(pixels, aspect)
  } finally {
    image.close()
  }
}

export function extractGenericBlueprint(pixels: Uint8ClampedArray, aspect: number): BlueprintDraft | null {
  const panels = genericBlueprintPanels(pixels, aspect)
  return panels.length ? { floor: null, panels, evidence: { walls: [], openings: [] } } : null
}
