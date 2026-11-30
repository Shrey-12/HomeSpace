import { z } from "zod";

const id = z.string().regex(/^\S+$/);
const positiveMm = z.number().int().positive();
const nonnegativeMm = z.number().int().nonnegative();

export const floorPointSchema = z.object({
  x: z.number().int(),
  z: z.number().int(),
});

export const wallSchema = z.object({
  id,
  startVertexId: id,
  endVertexId: id,
  thicknessMm: positiveMm,
  heightMm: positiveMm,
});

export const openingSchema = z.object({
  id,
  wallId: id,
  type: z.enum(["door", "window", "slider"]),
  distanceAlongWallMm: nonnegativeMm,
  widthMm: positiveMm,
  heightMm: positiveMm,
  sillHeightMm: nonnegativeMm,
});

export const roomSchema = z.object({
  id,
  name: z.string().trim().min(1),
  vertexIds: z.array(id).min(3),
});

export const floorGeometrySchema = z.object({
  vertices: z.record(id, floorPointSchema),
  walls: z.array(wallSchema),
  openings: z.array(openingSchema),
  rooms: z.array(roomSchema),
});

export const furnitureTransformSchema = z.object({
  positionMm: floorPointSchema.extend({ y: nonnegativeMm }),
  rotationDeg: z.number().finite().min(0).lt(360),
  dimensionsMm: z.object({
    width: positiveMm,
    height: positiveMm,
    depth: positiveMm,
  }),
});

export type FloorPoint = z.infer<typeof floorPointSchema>;
export type Wall = z.infer<typeof wallSchema>;
export type Opening = z.infer<typeof openingSchema>;
export type Room = z.infer<typeof roomSchema>;
export type FloorGeometry = z.infer<typeof floorGeometrySchema>;
export type FurnitureTransform = z.infer<typeof furnitureTransformSchema>;
