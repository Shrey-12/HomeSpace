import { applyWallView, type WallView } from './wall-view'
import { isExterior } from './exterior'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { oakFloor } from './finishes'
import * as THREE from 'three'
import { millimetresToMetres as metres } from '@homespace/geometry'
import type { FloorGeometry } from '@homespace/geometry'
import type { BlueprintPanel } from './blueprint-panels'
import { draftSofa, wallPoint, wallSections } from './living-room-draft'

type Vector = [x: number, y: number, z: number]

function addBox(parent: THREE.Object3D, dimensions: Vector, position: Vector, material: THREE.Material, radius = 0) {
  const geometry = radius ? new RoundedBoxGeometry(...dimensions, 3, radius) : new THREE.BoxGeometry(...dimensions)
  const mesh = new THREE.Mesh(geometry, material)
  mesh.position.set(...position)
  mesh.castShadow = true
  mesh.receiveShadow = true
  parent.add(mesh)
  return mesh
}

function disposeGeometry(root: THREE.Object3D) {
  root.traverse((object) => {
    if (object instanceof THREE.Mesh) object.geometry.dispose()
  })
}

function populatePanel(parent: THREE.Group, exterior: THREE.Group, panel: BlueprintPanel, plaster: THREE.Material, glass: THREE.Material) {
  for (const wall of panel.walls) {
    addBox(isExterior(wall, panel.bounds) ? exterior : parent, [metres(wall.width), 3, metres(wall.depth)],
      [metres(wall.x + wall.width / 2), 1.5, metres(wall.z + wall.depth / 2)], plaster)
  }
  for (const window of panel.windows) {
    const target = isExterior(window, panel.bounds) ? exterior : parent
    const x = metres(window.x + window.width / 2)
    const z = metres(window.z + window.depth / 2)
    const width = metres(window.width)
    const depth = metres(window.depth)
    addBox(target, [width, 0.9, depth], [x, 0.45, z], plaster)
    addBox(target, [width, 1.15, depth], [x, 1.475, z], glass)
    addBox(target, [width, 0.95, depth], [x, 2.525, z], plaster)
  }
}

function populateDetailedWalls(parent: THREE.Group, floor: FloorGeometry, plaster: THREE.Material) {
  disposeGeometry(parent)
  parent.clear()
  for (const wall of floor.walls) {
    const group = new THREE.Group()
    group.name = wall.id
    for (const { start, end, low, high } of wallSections(floor, wall)) {
      const a = wallPoint(floor, wall, start)
      const b = wallPoint(floor, wall, end)
      const segment = new THREE.Group()
      segment.userData.aboveOpening = low > 0
      segment.rotation.y = -Math.atan2(b.z - a.z, b.x - a.x)
      segment.position.set(metres((a.x + b.x) / 2), metres((low + high) / 2), metres((a.z + b.z) / 2))
      addBox(segment, [metres(end - start), metres(high - low), metres(wall.thicknessMm)], [0, 0, 0], plaster)
      group.add(segment)
    }
    parent.add(group)
  }
}

function createSofa(upholstery: THREE.Material, cushion: THREE.Material, wood: THREE.Material, pillow: THREE.Material, accent: THREE.Material) {
  const sofa = new THREE.Group()
  const { width, depth, height } = draftSofa.dimensionsMm
  const w = metres(width), d = metres(depth), h = metres(height)
  addBox(sofa, [w, 0.21, d], [0, 0.2, 0], upholstery, 0.045)
  addBox(sofa, [w, 0.49, 0.14], [0, h - 0.3, -d / 2 + 0.07], upholstery, 0.05)
  for (const sign of [-1, 1]) {
    addBox(sofa, [0.16, 0.38, d], [sign * (w / 2 - 0.08), 0.405, 0], upholstery, 0.06)
    addBox(sofa, [0.884, 0.17, 0.69], [sign * 0.446, 0.38, 0.09], cushion, 0.055)
    const back = addBox(sofa, [0.885, 0.45, 0.21], [sign * 0.446, 0.61, -0.18], cushion, 0.085)
    back.rotation.x = -0.13
    const throwPillow = addBox(sofa, [0.37, 0.36, 0.17], [sign * 0.64, 0.635, 0.025],
      sign === 1 ? pillow : accent, 0.08)
    throwPillow.rotation.set(-0.2, -sign * 0.3, sign * 0.19)
    for (const side of [-1, 1]) {
      addBox(sofa, [0.08, 0.10, 0.08], [sign * (w / 2 - 0.1), 0.05, side * (d / 2 - 0.09)], wood)
    }
  }
  const rotateAnchor: Vector = [w / 2 - 0.16, h, -d / 2 + 0.12]
  return { sofa, rotateAnchor }
}

export function createRoomMeshes(scene: THREE.Scene, center: THREE.Vector3,
  size: { width: number; depth: number }, span: number, panel?: BlueprintPanel) {
  const material = (color: string) => new THREE.MeshStandardMaterial({ color, roughness: 0.86 })
  const oak = oakFloor(metres(size.width), metres(size.depth))
  const pillow = material('#e9cda6')
  const accent = material('#76835f')
  const plaster = material('#eee9df')
  const upholstery = material('#9f5139')
  const cushion = material('#c16e4b')
  const wood = material('#856a53')
  const socketFinish = material('#77907a')
  const glass = new THREE.MeshStandardMaterial({ color: '#799b91', roughness: 0.3, transparent: true, opacity: 0.54 })
  const grid = new THREE.GridHelper(panel ? span * 1.65 : 12, panel ? 48 : 24, '#c1b6a4', '#d8d0c2')
  grid.position.set(center.x, -0.055, center.z)
  const walls = new THREE.Group()
  const exterior = new THREE.Group()
  const { sofa, rotateAnchor } = createSofa(upholstery, cushion, wood, pillow, accent)
  const socket = new THREE.Mesh(new THREE.SphereGeometry(0.065, 16, 12), socketFinish)

  const slab = addBox(scene, [metres(size.width), 0.06, metres(size.depth)], [center.x, -0.031, center.z], oak)
  slab.castShadow = false
  if (panel) populatePanel(walls, exterior, panel, plaster, glass)
  scene.add(walls, exterior, sofa, socket)
  if (panel?.provisionalWidthMm) scene.add(grid)

  let applied: WallView | undefined
  return {
    setWallView(mode: WallView) {
      if (mode === applied) return
      applyWallView(mode, walls, exterior, plaster, glass)
      applied = mode
    },
    walls, exterior, sofa, socket, rotateAnchor,
    setDetailedWalls(floor: FloorGeometry) {
      populateDetailedWalls(walls, floor, plaster)
      applied = undefined
    },
    dispose() {
      disposeGeometry(scene)
      grid.geometry.dispose()
      grid.material.dispose()
      oak.map?.dispose()
      for (const finish of [oak, pillow, accent, plaster, upholstery, cushion, wood, socketFinish, glass]) finish.dispose()
    },
  }
}
