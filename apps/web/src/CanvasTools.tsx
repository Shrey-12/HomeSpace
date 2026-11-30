import type { ReactNode } from 'react'

const icons = {
  floors: 'm3 7 9-4 9 4-9 4-9-4Zm0 5 9 4 9-4M3 17l9 4 9-4',
  hand: 'M8 12V7a1.5 1.5 0 0 1 3 0v4-6a1.5 1.5 0 0 1 3 0v6-4a1.5 1.5 0 0 1 3 0v5-2a1.5 1.5 0 0 1 3 0v4a7 7 0 0 1-7 7h-1a5 5 0 0 1-4-2l-4-5a1.6 1.6 0 0 1 2.4-2l1.6 1.6',
  pointer: 'm5 3 14 10-6 1.5-3 5L5 3Zm8 11 4 6',
  furniture: 'M6 11V8a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v3M4 11a2 2 0 0 1 4 0v2h8v-2a2 2 0 0 1 4 0v5H4v-5Zm2 5v2m12-2v2',
  sliders: 'M4 6h16M4 12h16M4 18h16M8 3v6m8 0v6M10 15v6',
  measure: 'm3 16 13-13 5 5L8 21l-5-5Zm5-5 2 2m2-6 2 2m2-6 2 2',
} as const

export function CanvasTools({ children }: { children: ReactNode }) {
  return <div className="canvas-tool-rail glass" role="group" aria-label="Canvas tools">{children}</div>
}

export function ToolButton({ icon, name, onClick, pressed, panel }: {
  icon: keyof typeof icons
  name: string
  onClick: () => void
  pressed?: boolean
  panel?: { id: string; open: boolean }
}) {
  return (
    <button className="canvas-tool" type="button" aria-label={name} title={name}
      aria-pressed={pressed} aria-controls={panel?.id} aria-expanded={panel?.open} onClick={onClick}>
      <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor"
        strokeWidth="1.55" strokeLinecap="round" strokeLinejoin="round">
        <path d={icons[icon]} />
      </svg>
    </button>
  )
}

export function CanvasPanel({ id, title, open, children }: {
  id: string
  title: string
  open: boolean
  children: ReactNode
}) {
  return (
    <section id={id} className="canvas-settings glass" aria-labelledby={`${id}-title`} hidden={!open}>
      <h2 id={`${id}-title`}>{title}</h2>
      <div className="draft-controls">{children}</div>
    </section>
  )
}
