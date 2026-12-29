import * as THREE from 'three'

// A repeating two-metre sample. Keep the plank scale consistent across differently sized plans.
export function oakFloor(width: number, depth: number) {
  const tile = document.createElement('canvas')
  tile.width = tile.height = 1024
  const ctx = tile.getContext('2d')!
  let seed = 41
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647
  for (let y = 0; y < 1024; y += 64) {
    const offset = Math.floor(random() * 512)
    for (let x = offset - 512; x < 1024; x += 512) {
      ctx.fillStyle = 'hsl(' + (29 + random()*5) + ' 44% ' + (66 + random()*12) + '%)'
      ctx.fillRect(x, y, 512, 64)
      ctx.strokeStyle = '#72472666'
      ctx.strokeRect(x, y, 512, 64)
      for (let i = 0; i < 80; i++) {
        const start = x + random()*320
        const base = y + 3 + random()*58
        ctx.strokeStyle = random() < 0.5 ? '#74452819' : '#fff4dc38'
        ctx.beginPath()
        ctx.moveTo(start, base)
        ctx.quadraticCurveTo(start+100, base+random()*7-3, start+190, base)
        ctx.stroke()
      }
    }
  }
  const map = new THREE.CanvasTexture(tile)
  map.wrapS = map.wrapT = THREE.RepeatWrapping
  map.repeat.set(width/2.6, depth/2.6)
  map.colorSpace = THREE.SRGBColorSpace
  map.anisotropy = 4
  return new THREE.MeshStandardMaterial({ map, roughness: 0.72 })
}
