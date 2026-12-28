import { test } from 'node:test'
import assert from 'node:assert/strict'
import { sofaLimits, sofaBounds } from '../src/living-room-draft'
import { isExterior } from '../src/exterior'
import type { FloorGeometry } from '@homespace/geometry'
import type { BlueprintPanel } from '../src/blueprint-panels'

const floor = {
  vertices: { se: { x: 6000, z: 4400 } },
  walls: ['west','east','north','south'].map((id,i) => ({ id, thicknessMm: 201 + 20*i })),
} as FloorGeometry
const panel: BlueprintPanel = {
  name: 'Ground floor', bounds: {x: 0, z: 0, width: 6000, depth: 4400},
  walls: [{x: 3000, z: 0, width: 100, depth: 4400}],
  windows: [{x: 0, z: 4200, width: 3000, depth: 200}],
  evidence: {walls: [], openings: []},
}

test('wall toggle preserves partitions perpendicular to the perimeter', () => {
  assert.equal(isExterior(panel.walls[0],panel.bounds),false)
  assert.equal(isExterior(panel.windows[0],panel.bounds),true)
})

test('drag, keyboard-sized steps and rotation keep the whole sofa inside wall faces', () => {
  let pos = {x: 1250, z: 2050}
  for (const rotation of [0,90,180,270]) {
    const limits = sofaLimits(floor,panel,rotation)
    pos = limits.fit(pos)!
    assert.ok(pos)
    for (const x of [10000,-5000,1260,1310,1360,1410]) {
      for (const z of [-10000,10000,2200]) {
        pos = limits.move(pos,{x,z})
        const box = sofaBounds(pos, rotation)
        assert.ok(box.left > 100.5 && box.right < 3000)
        assert.ok(box.top > 120.5 && box.bottom < 4200)
      }
    }
  }
})

test('rotation against room edges clears asymmetric walls and impossible placements are rejected', () => {
  for (const angle of [0,90]) {
    const limits = sofaLimits(floor,undefined,angle)
    const p = limits.fit({x:6000,z:4400})!
    const box = sofaBounds(p,angle)
    assert.ok(box.right < 6000-110.5 && box.bottom < 4400-130.5)
    assert.equal(sofaLimits(floor,{...panel,walls:[panel.bounds]},angle).fit(p),null)
  }
})
