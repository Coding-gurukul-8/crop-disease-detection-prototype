import type { Prediction } from '@/types'

const DISCLAIMER = 'AI-assisted suggestion; not a substitute for professional agronomic advice.'

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image()
    if (/^https?:\/\//i.test(src)) image.crossOrigin = 'anonymous'
    image.onload = () => resolve(image)
    image.onerror = reject
    image.src = src
  })
}

function roundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
) {
  ctx.beginPath()
  ctx.roundRect(x, y, width, height, radius)
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1500)
}

export async function downloadShareCard(prediction: Prediction): Promise<void> {
  const canvas = document.createElement('canvas')
  canvas.width = 1200
  canvas.height = 630

  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Your browser could not create the share card.')

  // Fixed light theme, independent of the app's current theme.
  ctx.fillStyle = '#f4f8f4'
  ctx.fillRect(0, 0, 1200, 630)

  ctx.fillStyle = '#166534'
  roundedRect(ctx, 40, 35, 1120, 560, 28)
  ctx.fill()

  ctx.fillStyle = '#ffffff'
  ctx.font = 'bold 38px Arial'
  ctx.fillText('CropCare', 82, 100)

  ctx.font = '18px Arial'
  ctx.fillStyle = '#dcfce7'
  ctx.fillText('CROP DISEASE DETECTION REPORT', 84, 135)

  // Scan image area.
  const imageX = 82
  const imageY = 175
  const imageW = 430
  const imageH = 330

  ctx.fillStyle = '#e5eee6'
  roundedRect(ctx, imageX, imageY, imageW, imageH, 18)
  ctx.fill()

  if (prediction.image_url) {
    try {
      const image = await loadImage(prediction.image_url)
      const scale = Math.max(imageW / image.width, imageH / image.height)
      const width = image.width * scale
      const height = image.height * scale

      ctx.save()
      roundedRect(ctx, imageX, imageY, imageW, imageH, 18)
      ctx.clip()
      ctx.drawImage(
        image,
        imageX + (imageW - width) / 2,
        imageY + (imageH - height) / 2,
        width,
        height,
      )
      ctx.restore()
    } catch {
      ctx.fillStyle = '#365b40'
      ctx.font = '22px Arial'
      ctx.fillText('Scan image unavailable', imageX + 35, imageY + 170)
    }
  } else {
    ctx.fillStyle = '#365b40'
    ctx.font = '22px Arial'
    ctx.fillText('No scan image available', imageX + 35, imageY + 170)
  }

  const textX = 565
  ctx.fillStyle = '#bbf7d0'
  ctx.font = 'bold 19px Arial'
  ctx.fillText(prediction.crop.toUpperCase(), textX, 205)

  ctx.fillStyle = '#ffffff'
  ctx.font = 'bold 35px Arial'
  const disease = prediction.disease
  ctx.fillText(
    disease.length > 25 ? `${disease.slice(0, 24)}â€¦` : disease,
    textX,
    260,
    520,
  )

  const confidence = Math.max(0, Math.min(1, prediction.confidence))
  const percent = Math.round(confidence * 100)

  ctx.fillStyle = '#dcfce7'
  ctx.font = '22px Arial'
  ctx.fillText('Model confidence', textX, 325)

  ctx.fillStyle = '#31533b'
  roundedRect(ctx, textX, 350, 500, 24, 12)
  ctx.fill()

  ctx.fillStyle = '#86efac'
  roundedRect(ctx, textX, 350, 500 * confidence, 24, 12)
  ctx.fill()

  ctx.fillStyle = '#ffffff'
  ctx.font = 'bold 30px Arial'
  ctx.fillText(`${percent}%`, textX, 420)

  ctx.fillStyle = '#dcfce7'
  ctx.font = '19px Arial'
  const date = new Date(prediction.created_at)
  ctx.fillText(
    `Scanned: ${Number.isNaN(date.getTime()) ? 'Date unavailable' : date.toLocaleDateString()}`,
    textX,
    465,
  )

  ctx.fillStyle = '#ffffff'
  ctx.font = 'bold 17px Arial'
  ctx.fillText('PROTOTYPE', 82, 555)

  ctx.fillStyle = '#dcfce7'
  ctx.font = '15px Arial'
  ctx.fillText(DISCLAIMER, 565, 555, 520)

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((result) => {
      if (result) resolve(result)
      else reject(new Error('Could not export the share card as PNG.'))
    }, 'image/png')
  })

  downloadBlob(blob, `cropcare-share-${prediction.id}.png`)
}