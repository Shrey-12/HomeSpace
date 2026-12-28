import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Group, Mesh, MeshStandardMaterial } from 'three'
import { applyWallView, type WallView } from '../src/wall-view'

test('wall views affect only rendering and restore solid materials', () => {
  const walls = new Group(), exterior = new Group()
  const plaster = new MeshStandardMaterial(), glass = new MeshStandardMaterial()
  const partition = new Mesh(), lintel = new Group()
  lintel.userData.aboveOpening = true
  walls.add(partition, lintel)
  const show = (mode: WallView) => applyWallView(mode, walls, exterior, plaster, glass)
  show('transparent')
  assert.ok(plaster.transparent && !plaster.depthWrite && plaster.opacity < 0.3)
  assert.equal(partition.castShadow, false)
  show('outline')
  assert.equal(lintel.visible, false)
  assert.equal(walls.scale.y, 0.04)
  assert.equal(exterior.scale.y, 0.04)
  show('cutaway')
  assert.equal(exterior.visible, false)
  assert.equal(walls.scale.y, 1)
  assert.ok(partition.visible && lintel.visible)
  show('solid')
  assert.ok(exterior.visible && plaster.depthWrite && !plaster.transparent && partition.castShadow)
  assert.equal(plaster.opacity, 1)
  assert.equal(glass.opacity, 0.54)
})
