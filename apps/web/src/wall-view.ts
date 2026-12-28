import type { Group, MeshStandardMaterial } from 'three'

export const wallViews = {
  solid: 'Solid walls',
  transparent: 'See-through walls',
  outline: 'Low outlines',
  cutaway: 'Hide outer walls',
} as const
export type WallView = keyof typeof wallViews

// Only visual groups change. The collision geometry stays in blueprint coordinates.
export function applyWallView(mode: WallView, walls: Group, exterior: Group,
  plaster: MeshStandardMaterial, glass: MeshStandardMaterial) {
  const seeThrough = mode === 'transparent'
  const outline = mode === 'outline'
  exterior.visible = mode !== 'cutaway'
  plaster.color.set(outline ? '#675a4b' : '#eee9df')
  plaster.transparent = seeThrough
  plaster.opacity = seeThrough ? 0.21 : 1
  plaster.depthWrite = !seeThrough
  plaster.needsUpdate = true
  glass.opacity = seeThrough ? 0.12 : 0.54

  for (const group of [walls, exterior]) {
    group.scale.y = outline ? 0.04 : 1
    group.traverse(part => {
      if (part.userData.aboveOpening) part.visible = !outline
      if ('isMesh' in part) part.castShadow = !seeThrough
    })
  }
}
