import type { Wall } from '@homespace/geometry'

export function WallSelect({ walls, label, emptyLabel, value, onChange }: {
  walls: readonly Wall[]
  label: string
  emptyLabel: string
  value: string
  onChange: (id: string) => void
}) {
  return (
    <label>{label} <select value={value} onChange={(event) => onChange(event.currentTarget.value)}>
      <option value="">{emptyLabel}</option>
      {walls.map(({ id }) => <option key={id} value={id}>{id[0].toUpperCase() + id.slice(1)} wall</option>)}
    </select></label>
  )
}
