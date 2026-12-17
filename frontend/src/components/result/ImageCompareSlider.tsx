import { useRef, useState } from 'react'

interface ImageCompareSliderProps {
  imageA: string | null
  imageB: string | null
  dateA: string
  dateB: string
}

export default function ImageCompareSlider({
  imageA,
  imageB,
  dateA,
  dateB,
}: ImageCompareSliderProps) {
  const [position, setPosition] = useState(50)
  const frameRef = useRef<HTMLDivElement>(null)

  function updatePosition(clientX: number) {
    const frame = frameRef.current
    if (!frame) return
    const rect = frame.getBoundingClientRect()
    const next = ((clientX - rect.left) / rect.width) * 100
    setPosition(Math.max(0, Math.min(100, next)))
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    if (event.key === 'ArrowLeft') {
      event.preventDefault()
      setPosition((value) => Math.max(0, value - 2))
    } else if (event.key === 'ArrowRight') {
      event.preventDefault()
      setPosition((value) => Math.min(100, value + 2))
    } else if (event.key === 'Home') {
      event.preventDefault()
      setPosition(0)
    } else if (event.key === 'End') {
      event.preventDefault()
      setPosition(100)
    }
  }

  return (
    <section className="space-y-3">
      <div
        ref={frameRef}
        role="slider"
        tabIndex={0}
        aria-label="Image comparison handle"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(position)}
        aria-valuetext={`${Math.round(position)}% of scan B visible`}
        onKeyDown={handleKeyDown}
        onPointerDown={(event) => {
          event.currentTarget.setPointerCapture(event.pointerId)
          updatePosition(event.clientX)
        }}
        onPointerMove={(event) => {
          if (event.buttons === 1 || event.pointerType === 'touch') {
            updatePosition(event.clientX)
          }
        }}
        className="relative aspect-photo w-full touch-pan-y select-none overflow-hidden rounded-xl border border-line bg-black outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
      >
        {imageA ? (
          <img
            src={imageA}
            alt={`Scan A, ${dateA}`}
            decoding="async"
            className="absolute inset-0 h-full w-full object-contain"
            draggable={false}
          />
        ) : (
          <div className="absolute inset-0 grid place-items-center text-sm text-white">
            Image A unavailable
          </div>
        )}

        <div
          className="absolute inset-0 overflow-hidden"
          style={{ clipPath: `inset(0 ${100 - position}% 0 0)` }}
        >
          {imageB ? (
            <img
              src={imageB}
              alt={`Scan B, ${dateB}`}
              decoding="async"
              className="absolute inset-0 h-full w-full object-contain"
              draggable={false}
            />
          ) : (
            <div className="absolute inset-0 grid place-items-center bg-black text-sm text-white">
              Image B unavailable
            </div>
          )}
        </div>

        <div
          className="pointer-events-none absolute inset-y-0 z-raised w-0.5 bg-surface shadow-lift"
          style={{ left: `${position}%` }}
        >
          <div className="absolute left-1/2 top-1/2 grid h-10 w-10 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-2 border-white bg-primary-600 text-xl text-white shadow-lg">
            â†”
          </div>
        </div>

        <span className="pointer-events-none absolute left-3 top-3 rounded-md bg-black/75 px-2 py-1 text-xs font-semibold text-white">
          B · {dateB}
        </span>
        <span className="pointer-events-none absolute right-3 top-3 rounded-md bg-black/75 px-2 py-1 text-xs font-semibold text-white">
          A · {dateA}
        </span>
      </div>

      <div className="flex justify-between text-xs text-ink-muted">
        <span>Scan B (left)</span>
        <span>Scan A (right)</span>
      </div>
      <p className="text-xs text-ink-muted">
        Drag the image handle, tap the image, or focus it and use â† / â†’. Home and End move to either side.
      </p>
    </section>
  )
}
