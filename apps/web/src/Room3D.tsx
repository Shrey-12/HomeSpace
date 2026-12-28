import type { WallView } from './wall-view'
import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { millimetresToMetres as metres } from '@homespace/geometry'
import type { FloorGeometry, FloorPoint } from '@homespace/geometry'
import type { BlueprintPanel } from './blueprint-panels'
import { DraftModel } from './DraftModel'
import { roomSize } from './living-room-draft'
import { createRoomMeshes } from './room-meshes'

export type Room3DProps = {
  wallView: WallView
  floor?: FloorGeometry
  panel?: BlueprintPanel
  position: FloorPoint
  rotation: number
  showFurniture: boolean
  editing: boolean
  socket: (FloorPoint & { height: number }) | null
  blocked: boolean
  onMove: (position: FloorPoint) => void
  onRotate: () => void
}

export function Room3D(props: Room3DProps) {
  const surface = useRef<HTMLDivElement>(null)
  const rotateButton = useRef<HTMLButtonElement>(null)
  const current = useRef(props)
  const sync = useRef<() => void>(() => {})
  const [unavailable, setUnavailable] = useState(false)

  useEffect(() => {
    const host = surface.current!
    let renderer: THREE.WebGLRenderer
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true })
    } catch {
      setUnavailable(true)
      return
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = THREE.PCFSoftShadowMap
    renderer.domElement.tabIndex = 0
    renderer.domElement.setAttribute('aria-label', '3D floor plan. Drag the background to orbit.')
    host.prepend(renderer.domElement)

    const scene = new THREE.Scene()
    scene.background = new THREE.Color('#f3efe9')
    const panel = current.current.panel
    const size = panel?.bounds ?? { x: 0, z: 0, ...roomSize(current.current.floor!) }
    const center = new THREE.Vector3(metres(size.x + size.width / 2), 0.65, metres(size.z + size.depth / 2))
    const span = metres(Math.max(size.width, size.depth))
    const camera = new THREE.PerspectiveCamera(42, 1, 0.05, Math.max(70, span * 5))
    if (panel) camera.position.set(center.x + span * .52, span * 1.24, center.z + span * .72)
    else camera.position.set(center.x + 5.8, 6.2, center.z + 6.8)
    const controls = new OrbitControls(camera, renderer.domElement)
    controls.target.copy(center)
    controls.minDistance = panel ? Math.min(3, span / 3) : 3
    controls.maxDistance = panel ? Math.max(16, span * 2.7) : 16
    controls.maxPolarAngle = Math.PI * 0.49
    controls.enablePan = !!panel
    controls.update()

    scene.add(new THREE.HemisphereLight('#fffbf6', '#c4bcb4', 1.85))
    const sun = new THREE.DirectionalLight('#fff5de', 2.3)
    sun.target.position.copy(center)
    sun.position.copy(center).add(new THREE.Vector3(-0.65, 1.45, 0.5).multiplyScalar(span + 4))
    const extent = Math.max(5, span * 0.87)
    Object.assign(sun.shadow.camera, { left: -extent, right: extent, top: extent, bottom: -extent, far: span * 4 + 20 })
    sun.shadow.camera.updateProjectionMatrix()
    sun.shadow.normalBias = 0.012
    sun.castShadow = true
    sun.shadow.mapSize.set(2048, 2048)
    sun.shadow.bias = -0.0003
    scene.add(sun, sun.target)

    const { walls, exterior, sofa, socket, rotateAnchor, setDetailedWalls, setWallView, dispose } = createRoomMeshes(scene, center, size, span, panel)
    const ray = new THREE.Raycaster()
    const ndc = new THREE.Vector2()
    const floorPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0)
    const dragPoint = new THREE.Vector3()
    const turnPoint = new THREE.Vector3()
    let drag: { id: number; x: number; z: number } | null = null
    let previousFloor: FloorGeometry | null = null

    function draw() {
      // The detail view models a single room, with only perimeter walls.
      for (const wall of panel ? [] : walls.children) {
        const isBack = wall.name === 'north' ? camera.position.z >= center.z
          : wall.name === 'south' ? camera.position.z < center.z
          : wall.name === 'west' ? camera.position.x >= center.x
          : camera.position.x < center.x
        const mode = current.current.wallView
        wall.visible = mode === 'solid' ? isBack : mode !== 'cutaway'
      }
      renderer.render(scene, camera)
      const button = rotateButton.current
      if (!button) return
      turnPoint.set(...rotateAnchor).applyMatrix4(sofa.matrixWorld).project(camera)
      button.style.left = `${(turnPoint.x + 1) * 50}%`
      button.style.top = `${(1 - turnPoint.y) * 50}%`
    }

    sync.current = () => {
      const state = current.current
      if (!panel && state.floor && state.floor !== previousFloor) {
        setDetailedWalls(state.floor)
        previousFloor = state.floor
      }
      setWallView(state.wallView)
      renderer.domElement.setAttribute('aria-label', state.showFurniture && state.editing
        ? '3D floor plan. Arrow keys move the sofa. R rotates it. Drag the background to orbit.'
        : '3D floor plan. Drag the background to orbit.')
      sofa.visible = state.showFurniture
      sofa.position.set(metres(state.position.x), 0, metres(state.position.z))
      sofa.rotation.y = -THREE.MathUtils.degToRad(state.rotation)
      socket.visible = !!state.socket
      if (state.socket) {
        socket.position.set(metres(state.socket.x), metres(state.socket.height), metres(state.socket.z))
        socket.material.color.set(state.blocked ? '#ae4940' : '#698a70')
      }
      draw()
    }

    function pointRay(event: PointerEvent) {
      const rect = renderer.domElement.getBoundingClientRect()
      ndc.set(((event.clientX - rect.left) / rect.width) * 2 - 1, 1 - ((event.clientY - rect.top) / rect.height) * 2)
      ray.setFromCamera(ndc, camera)
    }

    function hitSofa() {
      if (!current.current.editing || !sofa.visible) return false
      const hit = ray.intersectObject(sofa, true)[0]
      if (!hit) return false
      if (current.current.wallView === 'transparent') return true
      const solids = walls.children.filter(part => part.visible)
      if (exterior.visible) solids.push(exterior)
      const wall = ray.intersectObjects(solids, true)[0]
      return !wall || hit.distance < wall.distance
    }

    const canvas = renderer.domElement
    function startDrag(event: PointerEvent) {
      if (event.button !== 0 || drag) return
      pointRay(event)
      if (!hitSofa() || !ray.ray.intersectPlane(floorPlane, dragPoint)) return
      event.stopImmediatePropagation()
      canvas.focus({ preventScroll: true })
      canvas.setPointerCapture(event.pointerId)
      drag = { id: event.pointerId, x: sofa.position.x - dragPoint.x, z: sofa.position.z - dragPoint.z }
      host.dataset.sofaHover = 'true'
      canvas.style.cursor = 'grabbing'
    }

    function dragPointer(event: PointerEvent) {
      if (drag?.id !== event.pointerId) return
      pointRay(event)
      if (current.current.editing && ray.ray.intersectPlane(floorPlane, dragPoint)) {
        current.current.onMove({ x: (dragPoint.x + drag.x) * 1000, z: (dragPoint.z + drag.z) * 1000 })
      }
    }

    function movePointer(event: PointerEvent) {
      if (drag) return
      pointRay(event)
      const hovered = hitSofa()
      host.dataset.sofaHover = String(hovered)
      canvas.style.cursor = hovered ? 'grab' : ''
    }

    function resetDrag() {
      drag = null
      canvas.style.cursor = ''
    }

    function stopDrag(event: PointerEvent) {
      if (event.pointerId === drag?.id) resetDrag()
    }

    function clearHover(event: PointerEvent) {
      if (event.relatedTarget instanceof Node && host.contains(event.relatedTarget)) return
      host.dataset.sofaHover = 'false'
    }

    function keyMove(event: KeyboardEvent) {
      const state = current.current
      if (!state.editing || !state.showFurniture) return
      if (event.key.toLowerCase() === 'r') {
        event.preventDefault()
        state.onRotate()
        return
      }
      const steps: Record<string, FloorPoint> = {
        ArrowLeft: { x: -50, z: 0 }, ArrowRight: { x: 50, z: 0 },
        ArrowUp: { x: 0, z: -50 }, ArrowDown: { x: 0, z: 50 },
      }
      if (!Object.hasOwn(steps, event.key)) return
      event.preventDefault()
      const delta = steps[event.key]
      state.onMove({ x: state.position.x + delta.x, z: state.position.z + delta.z })
    }

    const resize = new ResizeObserver(() => {
      const { clientWidth, clientHeight } = host
      if (!clientWidth || !clientHeight) return
      renderer.setSize(clientWidth, clientHeight, false)
      camera.aspect = clientWidth / clientHeight
      camera.updateProjectionMatrix()
      draw()
    })
    resize.observe(host)
    canvas.addEventListener('pointerdown', startDrag, true)
    canvas.addEventListener('pointermove', movePointer)
    window.addEventListener('pointermove', dragPointer)
    window.addEventListener('pointerup', stopDrag)
    window.addEventListener('pointercancel', stopDrag)
    window.addEventListener('blur', resetDrag)
    host.addEventListener('pointerleave', clearHover)
    canvas.addEventListener('keydown', keyMove)
    controls.addEventListener('change', draw)
    sync.current()

    return () => {
      resize.disconnect()
      canvas.removeEventListener('pointerdown', startDrag, true)
      canvas.removeEventListener('pointermove', movePointer)
      window.removeEventListener('pointermove', dragPointer)
      window.removeEventListener('pointerup', stopDrag)
      window.removeEventListener('pointercancel', stopDrag)
      window.removeEventListener('blur', resetDrag)
      host.removeEventListener('pointerleave', clearHover)
      canvas.removeEventListener('keydown', keyMove)
      controls.dispose()
      dispose()
      sun.shadow.dispose()
      renderer.dispose()
      canvas.remove()
      sync.current = () => {}
    }
  }, [])

  useEffect(() => {
    current.current = props
    sync.current()
  }, [props])

  return (
    <>
      <div ref={surface} hidden={unavailable} className="room-3d">
        {props.editing && props.showFurniture && (
          <button ref={rotateButton} className="room-rotate" type="button" onClick={props.onRotate}
            aria-label="Rotate sofa 90 degrees" title="Rotate sofa 90°">↻</button>
        )}
      </div>
      {unavailable && <>
        <p role="status">Interactive 3D needs WebGL. You can still inspect the original drawing in Blueprint.</p>
        {!props.panel && props.floor && <DraftModel {...props} floor={props.floor} />}
      </>}
    </>
  )
}
