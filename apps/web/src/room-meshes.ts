import * as THREE from 'three'
import { millimetresToMetres as metres } from '@homespace/geometry'
import type { FloorGeometry } from '@homespace/geometry'
import type { BlueprintPanel } from './blueprint-panels'
import { draftSofa, wallPoint, wallSections } from './living-room-draft'

type Vector = [x: number, y: number, z: number]

function addBox(parent: THREE.Object3D, dimensions: Vector, position: Vector, material: THREE.Material) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(...dimensions), material)
  mesh.position.set(...position)
  mesh.castShadow = true
  mesh.receiveShadow = true
  parent.add(mesh)
}

function disposeGeometry(root: THREE.Object3D) {
  root.traverse((object) => {
    if (object instanceof THREE.Mesh) object.geometry.dispose()
  })
}

function populatePanel(parent: THREE.Group, panel: BlueprintPanel, plaster: THREE.Material, glass: THREE.Material) {
  for (const wall of panel.walls) {
    addBox(parent, [metres(wall.width), 3, metres(wall.depth)],
      [metres(wall.x + wall.width / 2), 1.5, metres(wall.z + wall.depth / 2)], plaster)
  }
  for (const window of panel.windows) {
    const x = metres(window.x + window.width / 2)
    const z = metres(window.z + window.depth / 2)
    const width = metres(window.width)
    const depth = metres(window.depth)
    addBox(parent, [width, 0.9, depth], [x, 0.45, z], plaster)
    addBox(parent, [width, 1.15, depth], [x, 1.475, z], glass)
    addBox(parent, [width, 0.95, depth], [x, 2.525, z], plaster)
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
      segment.rotation.y = -Math.atan2(b.z - a.z, b.x - a.x)
      segment.position.set(metres((a.x + b.x) / 2), metres((low + high) / 2), metres((a.z + b.z) / 2))
      addBox(segment, [metres(end - start), metres(high - low), metres(wall.thicknessMm)], [0, 0, 0], plaster)
      group.add(segment)
    }
    parent.add(group)
  }
}

function createSofa(upholstery: THREE.Material, cushion: THREE.Material, wood: THREE.Material) {
  const sofa = new THREE.Group()
  const { width, depth, height } = draftSofa.dimensionsMm
  const w = metres(width), d = metres(depth), h = metres(height)
  addBox(sofa, [w, 0.32, d], [0, 0.25, 0], upholstery)
  addBox(sofa, [w, 0.42, 0.18], [0, h - 0.21, -d / 2 + 0.09], upholstery)
  for (const sign of [-1, 1]) {
    addBox(sofa, [0.15, 0.23, d - 0.12], [sign * (w / 2 - 0.075), 0.49, 0], upholstery)
    addBox(sofa, [0.85, 0.12, 0.65], [sign * 0.45, 0.45, 0.04], cushion)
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
  const limestone = material('#dacbb2')
  const plaster = material('#e4dcc9')
  const upholstery = material('#687858')
  const cushion = material('#7e8c6a')
  const wood = material('#856a53')
  const socketFinish = material('#77907a')
  const glass = new THREE.MeshStandardMaterial({ color: '#799b91', roughness: 0.3, transparent: true, opacity: 0.54 })
  const grid = new THREE.GridHelper(panel ? span * 1.65 : 12, panel ? 48 : 24, '#c1b6a4', '#d8d0c2')
  grid.position.set(center.x, -0.055, center.z)
  const walls = new THREE.Group()
  const { sofa, rotateAnchor } = createSofa(upholstery, cushion, wood)
  const socket = new THREE.Mesh(new THREE.SphereGeometry(0.065, 16, 12), socketFinish)

  if (!panel?.provisionalWidthMm) {
    addBox(scene, [metres(size.width), 0.06, metres(size.depth)], [center.x, -0.031, center.z], limestone)
  }
  if (panel) populatePanel(walls, panel, plaster, glass)
  scene.add(grid, walls, sofa, socket)

  return {
    walls, sofa, socket, rotateAnchor,
    setDetailedWalls: (floor: FloorGeometry) => populateDetailedWalls(walls, floor, plaster),
    dispose() {
      disposeGeometry(scene)
      grid.geometry.dispose()
      grid.material.dispose()
      for (const finish of [limestone, plaster, upholstery, cushion, wood, socketFinish, glass]) finish.dispose()
    },
  }
}
