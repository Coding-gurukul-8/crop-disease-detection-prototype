import { useState } from 'react'
import { LeafIcon } from '@/components/icons'

interface ScanThumbnailProps {
  imageUrl: string | null
  alt: string
}

/** Small scan photo; a leaf placeholder when there is no image or it fails to load. */
export default function ScanThumbnail({ imageUrl, alt }: ScanThumbnailProps) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null)

  if (imageUrl && imageUrl !== failedUrl) {
    return (
      <img
        src={imageUrl}
        alt={alt}
        loading="lazy"
        decoding="async"
        width={40}
        height={40}
        onError={() => setFailedUrl(imageUrl)}
        className="h-10 w-10 rounded-lg object-cover"
      />
    )
  }

  return (
    <span role="img" aria-label="No photo" className="flex h-10 w-10 items-center justify-center rounded-lg bg-surface-muted text-ink-subtle">
      <LeafIcon className="h-5 w-5" />
    </span>
  )
}
