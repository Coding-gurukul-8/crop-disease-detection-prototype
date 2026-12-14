import { useState } from 'react'
import { getInitials } from '@/utils/format'

interface AvatarProps {
  photoUrl?: string | null
  name: string
  size?: 'sm' | 'md' | 'lg'
}

const sizes: Record<NonNullable<AvatarProps['size']>, string> = {
  sm: 'h-8 w-8 text-xs',
  md: 'h-12 w-12 text-base',
  lg: 'h-20 w-20 text-2xl',
}

export default function Avatar({ photoUrl, name, size = 'md' }: AvatarProps) {
  // Remember which URL failed so a broken image falls back to initials (and a new URL retries).
  const [failedUrl, setFailedUrl] = useState<string | null>(null)
  const showImage = Boolean(photoUrl) && photoUrl !== failedUrl

  if (showImage && photoUrl) {
    return (
      <img
        src={photoUrl}
        alt={name}
        onError={() => setFailedUrl(photoUrl)}
        className={`${sizes[size]} rounded-full object-cover`}
      />
    )
  }
  return (
    <span
      role="img"
      aria-label={name.trim() || 'User'}
      className={`${sizes[size]} inline-flex select-none items-center justify-center rounded-full bg-primary-700 font-semibold text-white`}
    >
      {getInitials(name)}
    </span>
  )
}
