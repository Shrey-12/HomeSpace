import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { wallViews, type WallView } from './wall-view'

const icons = {
  hand: 'M8 12V7a1.5 1.5 0 0 1 3 0v4-6a1.5 1.5 0 0 1 3 0v6-4a1.5 1.5 0 0 1 3 0v5-2a1.5 1.5 0 0 1 3 0v4a7 7 0 0 1-7 7h-1a5 5 0 0 1-4-2l-4-5a1.6 1.6 0 0 1 2.4-2l1.6 1.6',
  pointer: 'm5 3 14 10-6 1.5-3 5L5 3Zm8 11 4 6',
  furniture: 'M6 11V8a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v3M4 11a2 2 0 0 1 4 0v2h8v-2a2 2 0 0 1 4 0v5H4v-5Zm2 5v2m12-2v2',
  walls: 'M3 5h18v14H3zM3 10h18M3 14h18M9 5v5m6 0v4m-6 0v5',
  measure: 'm3 16 13-13 5 5L8 21l-5-5Zm5-5 2 2m2-6 2 2m2-6 2 2',
} as const

export function CanvasTools({ children, wallView, onWallView, onOpenWalls }: {
  children: ReactNode
  wallView: WallView
  onWallView: (mode: WallView) => void
  onOpenWalls?: () => void
}) {
  const panelId = useId()
  const tool = useRef<HTMLDivElement>(null)
  const [menu, setMenu] = useState<'closed' | 'hover' | 'open'>('closed')
  const visible = menu !== 'closed'

  useEffect(() => {
    if (!visible) return
    function outside(event: Event) {
      if (!tool.current?.contains(event.target as Node)) setMenu('closed')
    }
    function escape(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.preventDefault()
        setMenu('closed')
        tool.current?.querySelector('button')?.focus()
      }
    }
    document.addEventListener('pointerdown', outside)
    document.addEventListener('focusin', outside)
    document.addEventListener('keydown', escape)
    return () => {
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('focusin', outside)
      document.removeEventListener('keydown', escape)
    }
  }, [visible])

  return <div className="canvas-tool-rail glass" role="group" aria-label="Canvas tools">
    {children}
    <div ref={tool} className="wall-tool"
      onPointerEnter={event => {
        if (event.pointerType === 'mouse' && !visible) {
          onOpenWalls?.()
          setMenu('hover')
        }
      }}
      onPointerLeave={() => { if (menu === 'hover') setMenu('closed') }}>
      <ToolButton icon="walls" name="Wall view" panel={{id: panelId, open: visible}}
        onClick={() => {
          onOpenWalls?.()
          setMenu(menu === 'open' ? 'closed' : 'open')
        }}/>
      {visible && <fieldset className="wall-views" id={panelId}>
        <legend>Wall view</legend>
        {(Object.keys(wallViews) as WallView[]).map(mode =>
          <label key={mode}>
            <input type="radio" name={panelId} checked={wallView === mode}
              onChange={() => onWallView(mode)}/>
            {wallViews[mode]}
          </label>
        )}
      </fieldset>}
    </div>
  </div>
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
