const imageTypes = ['image/jpeg', 'image/png', 'image/webp']
const blueprintTypes = [...imageTypes, 'application/pdf']

export const blueprintAccept = blueprintTypes.join(',')
export const referenceImageAccept = imageTypes.join(',')
export const acceptsBlueprint = (type: string) => blueprintTypes.includes(type)
export const isBlueprintImage = (type: string) => imageTypes.includes(type)

export type Blueprint = { name: string; contentType: string; url: string }
export type ShowBlueprint = (blueprint: Blueprint) => void
