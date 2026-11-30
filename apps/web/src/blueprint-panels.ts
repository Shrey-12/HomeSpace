import type { FloorPoint } from '@homespace/geometry'
import { analysisSize, evidenceLine, findBands, hasRasterSize, rasterColors } from './raster-lines'
import type { PixelBox, Segment } from './raster-lines'

export type PanelElement = { x: number; z: number; width: number; depth: number }
export type BlueprintPanel = {
  name: string
  provisionalWidthMm?: number
  bounds: PanelElement
  walls: PanelElement[]
  windows: PanelElement[]
  evidence: { walls: Segment[]; openings: Segment[] }
}

export function extractPanels(pixels: Uint8ClampedArray, livingOrigin: FloorPoint): BlueprintPanel[] {
  if (!hasRasterSize(pixels)) return []
  const colors = rasterColors(pixels)
  const gray = colors.gray(45, 178, 17)
  const { blue } = colors
  const page = { x: 0, y: 0, width: analysisSize, height: analysisSize }
  const sides = findBands(page, gray, false, 690, 6).sort((a, b) => a.x - b.x)
  if (sides.length !== 4) return []

  const names = ['Ground floor', 'Upper floor']
  return names.flatMap((name, i) => {
    const a = sides[i * 2]
    const b = sides[i * 2 + 1]
    const bounds = {
      x: a.x,
      y: Math.min(a.y, b.y),
      width: b.x + b.width - a.x,
      height: Math.max(a.y + a.height, b.y + b.height) - Math.min(a.y, b.y),
    }
    if (bounds.width < 250 || bounds.height < 700) return []
    const wallBoxes = [
      ...findBands(bounds, gray, true, 24, 4),
      ...findBands(bounds, gray, false, 30, 4),
    ]
    const windowBoxes = [
      ...findBands(bounds, blue, true, 25, 2),
      ...findBands(bounds, blue, false, 21, 2),
    ].filter((item) => wallBoxes.some((wall) => {
      const line = evidenceLine(item)
      return [line.x1, line.x2].some((x, index) => {
        const y = index === 0 ? line.y1 : line.y2
        return x >= wall.x - 8 && x <= wall.x + wall.width + 8 &&
          y >= wall.y - 8 && y <= wall.y + wall.height + 8
      })
    }))

    // The source marks both panels as 19 feet wide. The ground floor shares
    // the coordinate origin of the detailed living-room editor.
    const scale = (19 * 304.8) / bounds.width
    const offset = i === 0 ? livingOrigin : { x: bounds.x, z: bounds.y }
    return [makeBlueprintPanel({
      name, bounds, walls: wallBoxes, windows: windowBoxes, origin: offset, xScale: scale, zScale: scale,
    })]
  })
}

export function makeBlueprintPanel({ name, bounds, walls, windows, origin, xScale, zScale, provisionalWidthMm }: {
  name: string
  bounds: PixelBox
  walls: PixelBox[]
  windows: PixelBox[]
  origin: FloorPoint
  xScale: number
  zScale: number
  provisionalWidthMm?: number
}): BlueprintPanel {
  function toModel(box: PixelBox): PanelElement {
    return {
      x: Math.round((box.x - origin.x) * xScale),
      z: Math.round((box.y - origin.z) * zScale),
      width: Math.max(1, Math.round(box.width * xScale)),
      depth: Math.max(1, Math.round(box.height * zScale)),
    }
  }

  return {
    name,
    bounds: toModel(bounds),
    walls: walls.map(toModel),
    windows: windows.map(toModel),
    evidence: { walls: walls.map(evidenceLine), openings: windows.map(evidenceLine) },
    provisionalWidthMm,
  }
}
