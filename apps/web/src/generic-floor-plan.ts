import { makeBlueprintPanel } from './blueprint-panels'
import type { BlueprintPanel } from './blueprint-panels'
import { analysisSize, findBands, hasRasterSize } from './raster-lines'
import type { PixelBox } from './raster-lines'
import { findWindowTraces } from './window-traces'

const page = { x: 0, y: 0, width: analysisSize, height: analysisSize }
export const provisionalWidthMm = 10000

function touch(a: PixelBox, b: PixelBox, distance: number) {
  return a.x <= b.x + b.width + distance && b.x <= a.x + a.width + distance &&
    a.y <= b.y + b.height + distance && b.y <= a.y + a.height + distance
}

function pairOutlines(bands: PixelBox[], horizontal: boolean) {
  const axis = (box: PixelBox) => horizontal ? box.y : box.x
  const along = (box: PixelBox) => horizontal ? box.x : box.y
  const length = (box: PixelBox) => horizontal ? box.width : box.height
  const thickness = (box: PixelBox) => horizontal ? box.height : box.width
  const sorted = [...bands].sort((a, b) => axis(a) - axis(b))
  const walls: PixelBox[] = []
  for (const [index, a] of sorted.entries()) {
    for (let i = index + 1; i < sorted.length; i++) {
      const b = sorted[i]
      const separation = axis(b) - axis(a)
      if (separation > 40) break
      if (separation - thickness(a) < 5) continue
      const start = Math.max(along(a), along(b))
      const end = Math.min(along(a) + length(a), along(b) + length(b))
      if (end - start < 55 || end - start < 0.64 * Math.min(length(a), length(b))) continue
      const bandThickness = separation + thickness(b)
      walls.push(horizontal
        ? { x: start, y: a.y, width: end - start, height: bandThickness }
        : { x: a.x, y: start, width: bandThickness, height: end - start })
      break
    }
  }
  return walls
}

function components(walls: PixelBox[]) {
  const remaining = new Set(walls)
  const groups: PixelBox[][] = []
  for (const seed of remaining) {
    remaining.delete(seed)
    const group = [seed]
    for (const wall of group) {
      for (const candidate of remaining) {
        if (touch(wall, candidate, 70)) {
          remaining.delete(candidate)
          group.push(candidate)
        }
      }
    }
    if (group.length >= 3) groups.push(group)
  }
  return groups
}

function boundsOf(walls: PixelBox[]): PixelBox {
  const x = Math.min(...walls.map((wall) => wall.x))
  const y = Math.min(...walls.map((wall) => wall.y))
  return {
    x, y,
    width: Math.max(...walls.map((wall) => wall.x + wall.width)) - x,
    height: Math.max(...walls.map((wall) => wall.y + wall.height)) - y,
  }
}

export function genericBlueprintPanels(pixels: Uint8ClampedArray, aspect: number): BlueprintPanel[] {
  if (!hasRasterSize(pixels) || !Number.isFinite(aspect) || aspect <= 0) return []

  const colorBins = new Map<number, number>()
  let darkBorder = 0
  let border = 0
  for (let y = 0; y < analysisSize; y += 4) for (let x = 0; x < analysisSize; x += 4) {
    const i = (y * analysisSize + x) * 4
    const r = pixels[i], g = pixels[i + 1], b = pixels[i + 2]
    if (x <= 12 || y <= 12 || x >= analysisSize - 16 || y >= analysisSize - 16) {
      border++
      if (Math.max(r, g, b) < 65) darkBorder++
    }
    if (r >= 65 && r <= 169 && Math.max(r, g, b) - Math.min(r, g, b) < 30) {
      const bin = (r >> 4) * 256 + (g >> 4) * 16 + (b >> 4)
      colorBins.set(bin, (colorBins.get(bin) ?? 0) + 1)
    }
  }
  // Dark-background renders are outside this light-background raster detector.
  if (darkBorder > border * 0.6) return []
  const prominent = [...colorBins].sort((a, b) => b[1] - a[1])[0]
  const wallColor = prominent && prominent[1] >= (analysisSize / 4) ** 2 * 0.018
    ? [(prominent[0] >> 8) * 16 + 8, ((prominent[0] >> 4) & 15) * 16 + 8, (prominent[0] & 15) * 16 + 8]
    : null

  const ink = (x: number, y: number) => {
    const i = (y * analysisSize + x) * 4
    const r = pixels[i], g = pixels[i + 1], b = pixels[i + 2]
    return wallColor
      ? Math.max(Math.abs(r - wallColor[0]), Math.abs(g - wallColor[1]), Math.abs(b - wallColor[2])) < 20
      : Math.max(r, g, b) < 148
  }

  function hasDarkCore({ x, y, width, height }: PixelBox) {
    let core = 0
    for (let row = y; row < y + height; row++) for (let column = x; column < x + width; column++) {
      const i = (row * analysisSize + column) * 4
      if (Math.max(pixels[i], pixels[i + 1], pixels[i + 2]) < 85) core++
    }
    return core >= width * height * 0.35
  }

  const filled = [
    ...findBands(page, ink, true, 30, 4),
    ...findBands(page, ink, false, 30, 4),
  ]
  const wallSignal = filled.reduce((sum, wall) => sum + Math.max(wall.width, wall.height), 0)
  const strongFilled = filled.filter((wall) => wallColor || hasDarkCore(wall))
  const noisyFilled = !wallColor && wallSignal >= 2700 && strongFilled.length < filled.length * 0.85
  let candidates = noisyFilled ? [
    ...findBands(page, ink, true, 26, 3, 3),
    ...findBands(page, ink, false, 26, 3, 3),
  ].filter((wall) => hasDarkCore(wall) && Math.max(wall.width, wall.height) >= 4 * Math.min(wall.width, wall.height)) : strongFilled
  if (wallSignal < 2700 && !wallColor) {
    const horizontal = findBands(page, ink, true, 48, 1)
    const vertical = findBands(page, ink, false, 48, 1)
    const outlines = [...pairOutlines(horizontal, true), ...pairOutlines(vertical, false)]
    const structuralStrokes = [...horizontal, ...vertical].filter((wall) =>
      Math.max(wall.width, wall.height) >= 110 && outlines.some((outline) => touch(wall, outline, 14)),
    ).map((wall) => ({ ...wall, width: Math.max(4, wall.width), height: Math.max(4, wall.height) }))
    candidates = [...strongFilled, ...outlines, ...structuralStrokes]
  }

  const windows = noisyFilled ? findWindowTraces(pixels, candidates) : []
  const groups = components([...candidates, ...windows])
    .map((walls) => ({ walls, bounds: boundsOf(walls) }))
    .filter(({ bounds }) => bounds.width >= 110 && bounds.height >= 110)
    .sort((a, b) => b.bounds.width * b.bounds.height - a.bounds.width * a.bounds.height)
  const primary = groups[0]
  if (!primary || primary.walls.length < 6 || primary.bounds.width * primary.bounds.height < 75000) return []

  // Windows and wide passages can separate major sections of the same plan.
  const main = groups.filter((group) => touch(primary.bounds, group.bounds, 112))
    .flatMap((group) => group.walls)
  const walls = candidates.filter((wall) => main.includes(wall) || main.some((part) => touch(part, wall, 28)))
  const glazing = windows.filter((window) => main.includes(window) || walls.some((wall) => touch(wall, window, 8)))
  const bounds = boundsOf([...walls, ...glazing])
  const xScale = provisionalWidthMm / bounds.width
  const zScale = xScale / aspect
  return [makeBlueprintPanel({
    name: 'Detected floor', bounds, walls, windows: glazing,
    origin: { x: bounds.x, z: bounds.y }, xScale, zScale, provisionalWidthMm,
  })]
}
