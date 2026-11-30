export const analysisSize = 1080
export type Run = { start: number; end: number }
export type Segment = { x1: number; y1: number; x2: number; y2: number }

export function runs(start: number, end: number, includes: (value: number) => boolean) {
  const matches: Run[] = []
  let runStart: number | null = null
  for (let index = start; index <= end; index++) {
    if (index < end && includes(index)) {
      if (runStart === null) runStart = index
    } else if (runStart !== null) {
      matches.push({ start: runStart, end: index })
      runStart = null
    }
  }
  return matches
}


export type PixelTest = (x: number, y: number) => boolean
export type PixelBox = { x: number; y: number; width: number; height: number }
export function findBands(bounds: PixelBox, test: PixelTest, alongX: boolean, minLength: number, thickness: number, maxGap = 0) {
  const across = alongX ? bounds.y : bounds.x
  const along = alongX ? bounds.x : bounds.y
  const acrossEnd = across + (alongX ? bounds.height : bounds.width)
  const alongEnd = along + (alongX ? bounds.width : bounds.height)
  const bands: { start: number; end: number; first: number; last: number }[] = []
  let active: typeof bands = []

  for (let row = across; row < acrossEnd; row++) {
    const rowRuns: Run[] = []
    for (const run of runs(along, alongEnd, (column) => alongX ? test(column, row) : test(row, column))) {
      const previous = rowRuns.at(-1)
      if (previous && run.start - previous.end <= maxGap) previous.end = run.end
      else rowRuns.push(run)
    }
    const next: typeof bands = []
    for (const { start, end } of rowRuns) {
      if (end - start < minLength) continue
      const band = active.find((candidate) => !next.includes(candidate) &&
        Math.abs(candidate.start - start) <= 5 && Math.abs(candidate.end - end) <= 5)
      if (band) {
        band.last = row + 1
        next.push(band)
      } else {
        const newBand = { start, end, first: row, last: row + 1 }
        bands.push(newBand)
        next.push(newBand)
      }
    }
    active = next
  }

  return bands.filter(({ first, last }) => last - first >= thickness).map(({ start, end, first, last }) =>
    alongX ? { x: start, y: first, width: end - start, height: last - first }
      : { x: first, y: start, width: last - first, height: end - start },
  )
}

export function evidenceLine(box: PixelBox): Segment {
  const { x, y, width, height } = box
  if (width > height) return { x1: x, y1: y + height / 2, x2: x + width, y2: y + height / 2 }
  return { x1: x + width / 2, y1: y, x2: x + width / 2, y2: y + height }
}

export function hasRasterSize(pixels: Uint8ClampedArray) {
  return pixels.length === analysisSize * analysisSize * 4
}

export function rasterColors(pixels: Uint8ClampedArray) {
  function gray(min: number, max: number, tolerance: number): PixelTest {
    return (x, y) => {
      const i = (y * analysisSize + x) * 4
      const r = pixels[i], g = pixels[i + 1], b = pixels[i + 2]
      return r >= min && r < max && Math.max(r, g, b) - Math.min(r, g, b) < tolerance
    }
  }

  const blue: PixelTest = (x, y) => {
    const i = (y * analysisSize + x) * 4
    const r = pixels[i], g = pixels[i + 1], b = pixels[i + 2]
    return r < 205 && b > r + 20 && b > g + 13
  }

  return { gray, blue }
}
