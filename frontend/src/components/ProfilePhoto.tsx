import { useRef, type ChangeEvent } from 'react'
import Avatar from '@/components/ui/Avatar'
import Button from '@/components/ui/Button'
import Spinner from '@/components/ui/Spinner'
import { uploadProfilePhoto } from '@/services/api'
import { useAuthStore } from '@/store/authStore'
import { toast, useToastStore } from '@/store/toastStore'
import type { UserProfile } from '@/types'
import { toFormError } from '@/utils/errors'
import { ALLOWED_IMAGE_TYPES, validateImageFile } from '@/utils/fileValidation'

interface ProfilePhotoProps {
  user: UserProfile
  disabled: boolean
  uploading: boolean
  onUploadingChange: (uploading: boolean) => void
}

export default function ProfilePhoto({ user, disabled, uploading, onUploadingChange }: ProfilePhotoProps) {
  const setUser = useAuthStore((state) => state.setUser)
  const showToast = useToastStore((state) => state.showToast)
  const inputRef = useRef<HTMLInputElement>(null)

  const handleChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = '' // lets the same file be picked again
    if (!file) return

    const invalid = validateImageFile(file)
    if (invalid) {
      showToast({ type: 'error', message: invalid })
      return // rejected client-side: no request
    }

    onUploadingChange(true)
    try {
      setUser(await toast.promise(() => uploadProfilePhoto(file), { loading: 'Uploading photo…', success: 'Photo updated', error: (caught) => toFormError(caught).message }))
    } catch {
      // toast.promise has already shown the message.
    } finally {
      onUploadingChange(false)
    }
  }

  return (
    <div className="flex flex-col items-center gap-2">
      <div className="relative">
        <Avatar photoUrl={user.profile_photo_url} name={user.name} size="lg" />
        {uploading && (
          <span className="absolute inset-0 flex items-center justify-center rounded-full bg-surface/70">
            <Spinner />
          </span>
        )}
      </div>
      <input ref={inputRef} type="file" aria-label="Choose a profile photo" tabIndex={-1} accept={ALLOWED_IMAGE_TYPES.join(',')} onChange={(event) => void handleChange(event)} className="hidden" />
      <Button variant="ghost" size="sm" disabled={disabled || uploading} onClick={() => inputRef.current?.click()}>
        Change photo
      </Button>
    </div>
  )
}
