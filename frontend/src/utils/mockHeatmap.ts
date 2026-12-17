const heatmapCache = new Map<number, Promise<string>>()

function scheduleIdle(callback: () => void) {
  const idleWindow = window as typeof window & {
    requestIdleCallback?: (callback: () => void, options?: { timeout: number }) => number
  }

  if (idleWindow.requestIdleCallback) {
    idleWindow.requestIdleCallback(callback, { timeout: 1200 })
  } else {
    window.setTimeout(callback, 80)
  }
}

function seededRandom(seed: number) {
  let value = seed >>> 0
  return () => {
    value = (value * 1664525 + 1013904223) >>> 0
    return value / 4294967296
  }
}

function drawBlobs(
  context: CanvasRenderingContext2D,
  points: Array<{ x: number; y: number; strength: number }>,
  random: () => number,
) {
  const width = context.canvas.width
  const height = context.canvas.height

  const centers = points.length
    ? points
    : Array.from({ length: 4 }, () => ({
        x: width * (0.3 + random() * 0.4),
        y: height * (0.3 + random() * 0.4),
        strength: 0.7 + random() * 0.3,
      }))

  centers.slice(0, 12).forEach((point) => {
    const radius = 15 + random() * 18
    const gradient = context.createRadialGradient(
      point.x, point.y, 1,
      point.x, point.y, radius,
    )

    gradient.addColorStop(0, `rgba(255, 20, 20, ${0.48 * point.strength})`)
    gradient.addColorStop(0.35, `rgba(255, 210, 0, ${0.35 * point.strength})`)
    gradient.addColorStop(1, 'rgba(0, 180, 80, 0)')

    context.fillStyle = gradient
    context.fillRect(
      point.x - radius,
      point.y - radius,
      radius * 2,
      radius * 2,
    )
  })
}

function createHeatmap(predictionId: number, imageUrl: string): Promise<string> {
  return new Promise((resolve) => {
    scheduleIdle(() => {
      const canvas = document.createElement('canvas')
      canvas.width = 128
      canvas.height = 128

      const context = canvas.getContext('2d')
      if (!context) {
        resolve('')
        return
      }

      const random = seededRandom(predictionId * 7919 + 104729)
      const image = new Image()

      const finishWithFallback = () => {
        context.clearRect(0, 0, 128, 128)
        drawBlobs(context, [], random)
        resolve(canvas.toDataURL('image/png'))
      }

      image.onload = () => {
        try {
          context.drawImage(image, 0, 0, 128, 128)
          const pixels = context.getImageData(0, 0, 128, 128).data
          const candidates: Array<{ x: number; y: number; strength: number }> = []

          for (let y = 4; y < 124; y += 5) {
            for (let x = 4; x < 124; x += 5) {
              const index = (y * 128 + x) * 4
              const red = pixels[index]
              const green = pixels[index + 1]
              const blue = pixels[index + 2]
              const brightness = (red + green + blue) / 3

              const yellowish = red > 125 && green > 105 &&
                red > blue * 1.25 && green > blue * 1.15

              const darker = brightness < 105

              if (yellowish || darker) {
                candidates.push({
                  x,
                  y,
                  strength: yellowish ? 0.9 : 0.65,
                })
              }
            }
          }

          const selected: typeof candidates = []
          while (candidates.length && selected.length < 7) {
            const index = Math.floor(random() * candidates.length)
            selected.push(candidates.splice(index, 1)[0])
          }

          context.clearRect(0, 0, 128, 128)
          drawBlobs(context, selected, random)
          resolve(canvas.toDataURL('image/png'))
        } catch {
          finishWithFallback()
        }
      }

      image.onerror = finishWithFallback
      image.src = imageUrl
    })
  })
}

/**
 * Generates a deterministic illustrative heatmap for a prediction.
 * When a real backend heatmap_url is available, use that URL instead
 * and bypass this mock generator entirely.
 */
export function getMockHeatmap(
  predictionId: number,
  imageUrl: string,
): Promise<string> {
  const cached = heatmapCache.get(predictionId)
  if (cached) return cached

  const generated = createHeatmap(predictionId, imageUrl)
  heatmapCache.set(predictionId, generated)

  return generated
}
