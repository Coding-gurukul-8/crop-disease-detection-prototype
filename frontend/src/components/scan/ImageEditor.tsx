import { useTranslation } from 'react-i18next'
import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import Button from '@/components/ui/Button'

type Aspect = 'free' | '1:1' | '4:3'

interface Props {
  file: File
  originalFile: File
  onApply: (file: File) => void
}

interface Rect {
  x: number
  y: number
  w: number
  h: number
}

interface Point {
  x: number
  y: number
}

type Gesture = {
  mode: 'new' | 'move' | 'resize'
  start: Point
  initial: Rect | null
  anchor?: Point
}

const MIN_CROP = 12
const HANDLE_RADIUS = 24

export default function ImageEditor({ file, originalFile, onApply }: Props) {
  const { t } = useTranslation('scan')
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const imageRef = useRef<HTMLImageElement | null>(null)
  const gestureRef = useRef<Gesture | null>(null)
  const undoRef = useRef<File[]>([])

  const [rotation, setRotation] = useState(0)
  const [flip, setFlip] = useState(false)
  const [brightness, setBrightness] = useState(100)
  const [contrast, setContrast] = useState(100)
  const [aspect, setAspect] = useState<Aspect>('free')
  const [crop, setCrop] = useState<Rect | null>(null)
  const [undoAvailable, setUndoAvailable] = useState(false)

  const getRatio = (value: Aspect): number | null => {
    if (value === '1:1') return 1
    if (value === '4:3') return 4 / 3
    return null
  }

  function draw() {
    const canvas = canvasRef.current
    const image = imageRef.current
    const context = canvas?.getContext('2d')

    if (!canvas || !context || !image) return

    const sideways = Math.abs(rotation % 180) === 90
    canvas.width = sideways ? image.naturalHeight : image.naturalWidth
    canvas.height = sideways ? image.naturalWidth : image.naturalHeight

    context.clearRect(0, 0, canvas.width, canvas.height)
    context.save()
    context.translate(canvas.width / 2, canvas.height / 2)
    context.rotate((rotation * Math.PI) / 180)
    context.scale(flip ? -1 : 1, 1)
    context.filter = `brightness(${brightness}%) contrast(${contrast}%)`
    context.drawImage(
      image,
      -image.naturalWidth / 2,
      -image.naturalHeight / 2,
    )
    context.restore()
  }

  useEffect(() => {
    const url = URL.createObjectURL(file)
    const image = new Image()

    image.onload = () => {
      imageRef.current = image
      draw()
      setCrop(null)
    }

    image.onerror = () => {
      imageRef.current = null
    }

    image.src = url

    return () => {
      URL.revokeObjectURL(url)
      imageRef.current = null
    }
  }, [file])

  useEffect(() => {
    draw()
  }, [rotation, flip, brightness, contrast])

  function getPoint(event: ReactPointerEvent<HTMLDivElement>): Point {
    const canvas = canvasRef.current!
    const bounds = canvas.getBoundingClientRect()

    return {
      x: Math.max(
        0,
        Math.min(
          canvas.width,
          ((event.clientX - bounds.left) * canvas.width) / bounds.width,
        ),
      ),
      y: Math.max(
        0,
        Math.min(
          canvas.height,
          ((event.clientY - bounds.top) * canvas.height) / bounds.height,
        ),
      ),
    }
  }

  function clampRect(rect: Rect): Rect {
    const canvas = canvasRef.current
    if (!canvas) return rect

    const x = Math.max(0, Math.min(canvas.width, rect.x))
    const y = Math.max(0, Math.min(canvas.height, rect.y))
    const w = Math.max(0, Math.min(canvas.width - x, rect.w))
    const h = Math.max(0, Math.min(canvas.height - y, rect.h))

    return { x, y, w, h }
  }

  function rectangleFromAnchor(
    anchor: Point,
    point: Point,
    ratio: number | null,
  ): Rect {
    const canvas = canvasRef.current
    if (!canvas) return { x: 0, y: 0, w: 0, h: 0 }

    const dx = point.x - anchor.x
    const dy = point.y - anchor.y
    const signX = dx < 0 ? -1 : 1
    const signY = dy < 0 ? -1 : 1

    let width = Math.abs(dx)
    let height = Math.abs(dy)

    if (ratio) {
      width = Math.max(width, height * ratio)

      const maxWidth = signX > 0
        ? canvas.width - anchor.x
        : anchor.x

      const maxHeight = signY > 0
        ? canvas.height - anchor.y
        : anchor.y

      width = Math.min(width, maxWidth, maxHeight * ratio)
      height = width / ratio
    }

    return clampRect({
      x: signX > 0 ? anchor.x : anchor.x - width,
      y: signY > 0 ? anchor.y : anchor.y - height,
      w: width,
      h: height,
    })
  }

  function centeredCrop(value: Aspect): Rect | null {
    const canvas = canvasRef.current
    if (!canvas) return null

    const ratio = getRatio(value)
    let width = canvas.width * 0.8
    let height = canvas.height * 0.8

    if (ratio) {
      if (width / height > ratio) {
        width = height * ratio
      } else {
        height = width / ratio
      }
    }

    return {
      x: (canvas.width - width) / 2,
      y: (canvas.height - height) / 2,
      w: width,
      h: height,
    }
  }

  function startCrop(event: ReactPointerEvent<HTMLDivElement>) {
    if (event.button !== 0) return

    const canvas = canvasRef.current
    if (!canvas) return

    const point = getPoint(event)
    const current = crop
    let gesture: Gesture

    if (current) {
      const corners: { point: Point; anchor: Point }[] = [
        {
          point: { x: current.x, y: current.y },
          anchor: { x: current.x + current.w, y: current.y + current.h },
        },
        {
          point: { x: current.x + current.w, y: current.y },
          anchor: { x: current.x, y: current.y + current.h },
        },
        {
          point: { x: current.x, y: current.y + current.h },
          anchor: { x: current.x + current.w, y: current.y },
        },
        {
          point: { x: current.x + current.w, y: current.y + current.h },
          anchor: { x: current.x, y: current.y },
        },
      ]

      const handle = corners.find(({ point: corner }) =>
        Math.hypot(point.x - corner.x, point.y - corner.y) < HANDLE_RADIUS,
      )

      if (handle) {
        gesture = {
          mode: 'resize',
          start: point,
          initial: current,
          anchor: handle.anchor,
        }
      } else if (
        point.x >= current.x &&
        point.x <= current.x + current.w &&
        point.y >= current.y &&
        point.y <= current.y + current.h
      ) {
        gesture = {
          mode: 'move',
          start: point,
          initial: current,
        }
      } else {
        gesture = {
          mode: 'new',
          start: point,
          initial: null,
        }
      }
    } else {
      gesture = {
        mode: 'new',
        start: point,
        initial: null,
      }
    }

    gestureRef.current = gesture
    event.currentTarget.setPointerCapture(event.pointerId)

    if (gesture.mode === 'new') {
      setCrop({ x: point.x, y: point.y, w: 0, h: 0 })
    }
  }

  function moveCrop(event: ReactPointerEvent<HTMLDivElement>) {
    const gesture = gestureRef.current
    if (!gesture) return

    const point = getPoint(event)
    const canvas = canvasRef.current
    if (!canvas) return

    if (gesture.mode === 'new') {
      setCrop(rectangleFromAnchor(
        gesture.start,
        point,
        getRatio(aspect),
      ))
      return
    }

    if (gesture.mode === 'resize' && gesture.anchor) {
      setCrop(rectangleFromAnchor(
        gesture.anchor,
        point,
        getRatio(aspect),
      ))
      return
    }

    if (gesture.mode === 'move' && gesture.initial) {
      const dx = point.x - gesture.start.x
      const dy = point.y - gesture.start.y
      const initial = gesture.initial

      setCrop({
        x: Math.max(0, Math.min(canvas.width - initial.w, initial.x + dx)),
        y: Math.max(0, Math.min(canvas.height - initial.h, initial.y + dy)),
        w: initial.w,
        h: initial.h,
      })
    }
  }

  function endCrop(event: ReactPointerEvent<HTMLDivElement>) {
    gestureRef.current = null

    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId)
    }
  }

  function changeAspect(value: Aspect) {
    setAspect(value)
    setCrop(centeredCrop(value))
  }

  function resetControls() {
    setRotation(0)
    setFlip(false)
    setBrightness(100)
    setContrast(100)
    setAspect('free')
    setCrop(null)
  }

  function resetOriginal() {
    undoRef.current = []
    setUndoAvailable(false)
    resetControls()
    onApply(originalFile)
  }

  function undo() {
    const previous = undoRef.current.pop()
    if (!previous) return

    setUndoAvailable(undoRef.current.length > 0)
    resetControls()
    onApply(previous)
  }

  function apply() {
    const source = canvasRef.current
    if (!source) return

    const validCrop = crop && crop.w >= MIN_CROP && crop.h >= MIN_CROP
    const x = validCrop ? crop.x : 0
    const y = validCrop ? crop.y : 0
    const width = validCrop ? crop.w : source.width
    const height = validCrop ? crop.h : source.height

    const output = document.createElement('canvas')
    output.width = Math.max(1, Math.round(width))
    output.height = Math.max(1, Math.round(height))

    const context = output.getContext('2d')
    if (!context) return

    context.drawImage(
      source,
      x,
      y,
      width,
      height,
      0,
      0,
      output.width,
      output.height,
    )

    output.toBlob((blob) => {
      if (!blob) return

      const edited = new File(
        [blob],
        `${file.name.replace(/\.[^.]+$/, '')}-edited.jpg`,
        { type: 'image/jpeg', lastModified: Date.now() },
      )

      undoRef.current.push(file)
      setUndoAvailable(true)
      resetControls()
      onApply(edited)
    }, 'image/jpeg', 0.92)
  }

  const canvas = canvasRef.current
  const cropIsValid = crop && crop.w >= MIN_CROP && crop.h >= MIN_CROP

  return (
    <section className="space-y-4 rounded-xl border border-line bg-surface p-4">
      <div>
        <h3 className="font-semibold text-ink">{t('editor.title')}</h3>
        <p className="mt-1 text-xs text-ink-muted">
          {t('editor.instructions')}
        </p>
      </div>

      <div className="overflow-hidden rounded-lg bg-black/10 p-2">
        <div
          className="relative mx-auto w-fit max-w-full touch-none"
          onPointerDown={startCrop}
          onPointerMove={moveCrop}
          onPointerUp={endCrop}
          onPointerCancel={endCrop}
          style={{ cursor: cropIsValid ? 'move' : 'crosshair' }}
        >
          <canvas
            ref={canvasRef}
            aria-label={t("editor.canvasLabel")}
            className="block h-auto max-h-[420px] max-w-full w-auto select-none"
          />

          {canvas && canvas.width > 0 && crop && (
            <svg
              className="pointer-events-none absolute inset-0 h-full w-full"
              viewBox={`0 0 ${canvas.width} ${canvas.height}`}
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              <path
                d={`M0 0H${canvas.width}V${canvas.height}H0Z M${crop.x} ${crop.y}H${crop.x + crop.w}V${crop.y + crop.h}H${crop.x}Z`}
                fill="rgba(0,0,0,0.58)"
                fillRule="evenodd"
              />

              <rect
                x={crop.x}
                y={crop.y}
                width={crop.w}
                height={crop.h}
                fill="none"
                stroke="white"
                strokeWidth={Math.max(2, canvas.width / 500)}
              />

              {[
                [crop.x, crop.y],
                [crop.x + crop.w, crop.y],
                [crop.x, crop.y + crop.h],
                [crop.x + crop.w, crop.y + crop.h],
              ].map(([cx, cy], index) => (
                <g key={index}>
                  <circle
                    cx={cx}
                    cy={cy}
                    r={Math.max(8, canvas.width / 90)}
                    fill="rgb(var(--surface))"
                    stroke="rgb(var(--primary-600))"
                    strokeWidth={Math.max(2, canvas.width / 400)}
                  />
                </g>
              ))}
            </svg>
          )}
        </div>
      </div>

      {cropIsValid && (
        <p className="text-xs text-ink-muted">
          {t('editor.selectedArea', { width: Math.round(crop.w), height: Math.round(crop.h) })}
        </p>
      )}

      <div className="flex flex-wrap gap-2">
        <Button
          size="sm"
          variant="secondary"
          onClick={() => {
            setRotation((value) => (value + 270) % 360)
            setCrop(null)
          }}
        >
          {t('editor.rotateLeft')}
        </Button>

        <Button
          size="sm"
          variant="secondary"
          onClick={() => {
            setRotation((value) => (value + 90) % 360)
            setCrop(null)
          }}
        >
          {t('editor.rotateRight')}
        </Button>

        <Button
          size="sm"
          variant="secondary"
          onClick={() => setFlip((value) => !value)}
        >
          {t('editor.flip')}
        </Button>
      </div>

      <div>
        <label className="text-sm font-medium text-ink">
          {t('editor.aspect')}
        </label>

        <div className="mt-2 flex flex-wrap gap-2">
          {(['free', '1:1', '4:3'] as Aspect[]).map((value) => (
            <Button
              key={value}
              size="sm"
              variant={aspect === value ? 'primary' : 'secondary'}
              onClick={() => changeAspect(value)}
            >
              {value === 'free' ? t('editor.free') : value}
            </Button>
          ))}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="text-sm text-ink">
          {t('editor.brightness', { value: brightness })}
          <input
            type="range"
            min="50"
            max="150"
            value={brightness}
            onChange={(event) => setBrightness(Number(event.target.value))}
            className="mt-2 block min-h-11 w-full accent-primary-600"
          />
        </label>

        <label className="text-sm text-ink">
          {t('editor.contrast', { value: contrast })}
          <input
            type="range"
            min="50"
            max="150"
            value={contrast}
            onChange={(event) => setContrast(Number(event.target.value))}
            className="mt-2 block min-h-11 w-full accent-primary-600"
          />
        </label>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button
          variant="secondary"
          disabled={!undoAvailable}
          onClick={undo}
        >
          {t('editor.undo')}
        </Button>

        <Button variant="secondary" onClick={resetOriginal}>
          {t('editor.reset')}
        </Button>

        <Button onClick={apply}>
          {t('editor.apply')}
        </Button>
      </div>
    </section>
  )
}
