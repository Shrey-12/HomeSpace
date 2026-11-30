import { lazy, Suspense } from 'react'
import type { Room3DProps } from './Room3D'

const Room3D = lazy(async () => ({ default: (await import('./Room3D')).Room3D }))

export function ModelViewport(props: Room3DProps) {
  return (
    <div className="drawing drawing-3d">
      <Suspense fallback={<p role="status">Loading the 3D model…</p>}>
        <Room3D {...props} />
      </Suspense>
    </div>
  )
}
