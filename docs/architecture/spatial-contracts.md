# Phase 1 spatial contracts

The planner and API can share the same floor-plan data rules in
[the contracts package](../../packages/contracts/src/spatial.ts). The
[extracted living-room draft](../../apps/web/src/blueprint-extraction.ts) runs through
the floor schema when the planner loads it.

- Coordinates use whole millimetres. The living-room origin is the northwest
  corner. In the default plan view, positive x points right and positive z
  points down. Positive y points up from the floor.
- A wall joins two vertex IDs. Its direction runs from its start vertex to
  its end vertex. An opening's offset measures from the start vertex to
  the near edge of that opening, in the direction of the wall.
- Furniture position is the centre of the footprint at the bottom of the item.
  At zero degrees, width lies along x and depth along z. Positive rotation is
  clockwise in the plan view, so at 90 degrees the local positive x direction
  points along positive z. Store angles from 0 degrees up to, but excluding,
  360 degrees.

The schemas check field names and individual values. For example, the
wall height must be a positive integer and the opening offset must be zero
or more. A full floor validation step will also need to resolve IDs and check
the geometry, such as whether a door fits within its wall and whether adjacent openings overlap.
