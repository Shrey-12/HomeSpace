import { analysisSize } from './raster-lines'
import type { PixelBox } from './raster-lines'

// A light gap between dark, aligned wall ends is a possible window only
// when parallel linework in the source spans most of that gap.
export function findWindowTraces(pixels: Uint8ClampedArray, walls: PixelBox[]) {
  const windows: PixelBox[] = []
  for (const horizontal of [true, false]) {
    const along = (box: PixelBox) => horizontal ? box.x : box.y
    const across = (box: PixelBox) => horizontal ? box.y : box.x
    const length = (box: PixelBox) => horizontal ? box.width : box.height
    const thickness = (box: PixelBox) => horizontal ? box.height : box.width
    const center = (box: PixelBox) => across(box) + thickness(box) / 2
    const anchors = walls.filter((wall) => length(wall) / thickness(wall) >= 4)
      .sort((a, b) => along(a) - along(b))
    for (const a of anchors) {
      const start = along(a) + length(a)
      const sameLine = (wall: PixelBox) => Math.abs(center(wall) - center(a)) <= 4.5
      const b = anchors.find((wall) => along(wall) >= start && sameLine(wall))
      if (!b) continue
      const gap = along(b) - start
      if (gap < 24 || gap > 370) continue
      const axis = Math.round((center(a) + center(b)) / 2)
      const band = Math.max(6, Math.round((thickness(a) + thickness(b)) / 2))
      const min = Math.max(0, axis - Math.ceil(band / 2) - 2)
      const max = Math.min(analysisSize, axis + Math.ceil(band / 2) + 2)

      let withInk = 0
      let withParallelInk = 0
      let withDarkCore = 0
      for (let column = start; column < start + gap; column++) {
        let ink = 0
        let dark = 0
        for (let row = min; row < max; row++) {
          const i = (horizontal ? row * analysisSize + column : column * analysisSize + row) * 4
          const value = Math.max(pixels[i], pixels[i + 1], pixels[i + 2])
          if (value < 178) ink++
          if (value < 90) dark++
        }
        if (ink) withInk++
        if (ink >= 2) withParallelInk++
        if (dark >= Math.max(3, band / 2)) withDarkCore++
      }

      if (withInk < gap * 0.88 || withParallelInk < gap * 0.75 || withDarkCore > gap * 0.45) continue
      const edge = axis - Math.floor(band / 2)
      const candidate = horizontal ? { x: start, y: edge, width: gap, height: band }
        : { x: edge, y: start, width: band, height: gap }
      if (windows.some((window) => Math.abs(center(window) - axis) < 4 &&
        Math.abs(along(window) - start) < 8 && Math.abs(length(window) - gap) < 12)) continue
      windows.push(candidate)
    }
  }
  return windows
}
