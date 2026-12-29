import type { PanelElement } from './blueprint-panels'

// Raster detectors return rectangles, not wall roles. Test the long face only:
// a partition that ends at the facade must stay visible.
export function isExterior(part: PanelElement, bounds: PanelElement) {
  const horizontal = part.width >= part.depth
  const start = horizontal ? part.z - bounds.z : part.x - bounds.x
  const span = horizontal ? bounds.depth : bounds.width
  const thickness = horizontal ? part.depth : part.width
  const gap = Math.min(start, span - start - thickness)
  // Allow for inset glazing, double outlines and slightly uneven scan edges.
  return gap <= Math.min(span * 0.045, Math.max(thickness, span * 0.018))
}
