export interface ImageQuality {
  blur: number
  brightness: number
  width: number
  height: number
  warnings: string[]
}

export async function checkImageQuality(file: File): Promise<ImageQuality> {
  const url = URL.createObjectURL(file)

  try {
    const image = new Image()
    image.src = url
    await new Promise<void>((resolve, reject) => {
      image.onload = () => resolve()
      image.onerror = () => reject(new Error('Unable to inspect image'))
    })

    const scale = Math.min(1, 320 / Math.max(image.naturalWidth, image.naturalHeight))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale))
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale))

    const context = canvas.getContext('2d')
    if (!context) throw new Error('Canvas is unavailable')

    context.drawImage(image, 0, 0, canvas.width, canvas.height)
    const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data
    const gray = new Float32Array(canvas.width * canvas.height)

    let brightness = 0
    for (let i = 0, p = 0; i < pixels.length; i += 4, p++) {
      const value = 0.299 * pixels[i]! + 0.587 * pixels[i + 1]! + 0.114 * pixels[i + 2]!
      gray[p] = value
      brightness += value
    }

    brightness /= gray.length

    let laplacianSum = 0
    let laplacianSquared = 0
    let count = 0

    for (let y = 1; y < canvas.height - 1; y++) {
      for (let x = 1; x < canvas.width - 1; x++) {
        const i = y * canvas.width + x
        const value =
          gray[i - canvas.width]! +
          gray[i + canvas.width]! +
          gray[i - 1]! +
          gray[i + 1]! -
          4 * gray[i]!

        laplacianSum += value
        laplacianSquared += value * value
        count++
      }
    }

    const mean = count ? laplacianSum / count : 0
    const blur = count ? laplacianSquared / count - mean * mean : 0
    const warnings: string[] = []

    if (blur < 45) warnings.push('Image looks blurry — hold steady and tap to focus.')
    if (brightness < 55) warnings.push('Image is quite dark — try taking the photo in better light.')
    if (brightness > 220) warnings.push('Image may be overexposed — avoid harsh direct sunlight.')
    if (image.naturalWidth < 400 || image.naturalHeight < 400) {
      warnings.push('Image resolution is low — a larger photo may give better results.')
    }

    return {
      blur: Math.max(0, blur),
      brightness,
      width: image.naturalWidth,
      height: image.naturalHeight,
      warnings,
    }
  } finally {
    URL.revokeObjectURL(url)
  }
}
