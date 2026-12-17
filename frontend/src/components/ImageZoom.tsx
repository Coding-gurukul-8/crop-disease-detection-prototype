import { useRef, useState, type ReactNode } from 'react'
import { ZoomIn, ZoomOut, RotateCcw } from 'lucide-react'
import Button from '@/components/ui/Button'

interface ImageZoomProps {
  src: string | null
  alt: string
  overlay?: ReactNode
}

export default function ImageZoom({ src, alt, overlay }: ImageZoomProps) {
  const [failed, setFailed] = useState(false)
  const [scale, setScale] = useState(1)
  const [position, setPosition] = useState({ x: 0, y: 0 })
  const [dragging, setDragging] = useState(false)
  const dragStart = useRef({ x: 0, y: 0 })
  const lastTouchDistance = useRef<number | null>(null)

  const reset = () => {
    setScale(1)
    setPosition({ x: 0, y: 0 })
  }

  const zoom = (amount: number) => {
    setScale((current) => Math.min(4, Math.max(1, current + amount)))
  }

  const handleWheel = (event: React.WheelEvent<HTMLDivElement>) => {
    event.preventDefault()
    zoom(event.deltaY < 0 ? 0.2 : -0.2)
  }

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (scale <= 1) return
    event.currentTarget.setPointerCapture(event.pointerId)
    dragStart.current = { x: event.clientX - position.x, y: event.clientY - position.y }
    setDragging(true)
  }

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging) return
    setPosition({ x: event.clientX - dragStart.current.x, y: event.clientY - dragStart.current.y })
  }

  const handleTouchMove = (event: React.TouchEvent<HTMLDivElement>) => {
    if (event.touches.length !== 2) return
    const a = event.touches[0]
    const b = event.touches[1]
    const distance = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY)

    if (lastTouchDistance.current !== null) {
      const difference = distance - lastTouchDistance.current
      setScale((current) => Math.min(4, Math.max(1, current + difference * 0.005)))
    }
    lastTouchDistance.current = distance
  }

  if (!src || failed) {
    return (
      <div className="flex aspect-square w-full flex-col items-center justify-center gap-2 rounded-xl bg-surface-muted text-ink-muted">
        <span className="text-5xl" aria-hidden="true">🌿</span>
        <p className="text-sm">No image available</p>
      </div>
    )
  }

  return (
    <div className="space-y-2">
      <div
        className="relative aspect-square w-full overflow-hidden rounded-xl bg-surface-muted touch-none"
        onWheel={handleWheel}
        onDoubleClick={() => scale > 1 ? reset() : zoom(1)}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={() => setDragging(false)}
        onPointerCancel={() => setDragging(false)}
        onTouchMove={handleTouchMove}
        onTouchEnd={() => { lastTouchDistance.current = null }}
      >
        <div
          className="absolute inset-0"
          style={{
            transform: `translate(${position.x}px, ${position.y}px) scale(${scale})`,
            transition: dragging ? 'none' : 'transform 150ms ease-out',
          }}
        >
          <img
            src={src}
            alt={alt}
            onError={() => setFailed(true)}
            draggable={false}
            className="h-full w-full select-none object-contain"
          />
          {overlay}
        </div>
      </div>
      <div className="flex items-center justify-center gap-2">
        <Button variant="bare" type="button" onClick={() => zoom(-0.25)} disabled={scale <= 1} ariaLabel="Zoom out" className="rounded-lg border border-line p-2 disabled:opacity-40">
          <ZoomOut size={18} />
        </Button>
        <span className="min-w-12 text-center text-xs text-ink-muted">{Math.round(scale * 100)}%</span>
        <Button variant="bare" type="button" onClick={() => zoom(0.25)} disabled={scale >= 4} ariaLabel="Zoom in" className="rounded-lg border border-line p-2 disabled:opacity-40">
          <ZoomIn size={18} />
        </Button>
        <Button variant="bare" type="button" onClick={reset} ariaLabel="Reset zoom" className="rounded-lg border border-line p-2">
          <RotateCcw size={18} />
        </Button>
      </div>
    </div>
  )
}
