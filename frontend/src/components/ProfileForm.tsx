import { useState, type FormEvent } from 'react'
import CropMultiSelect from '@/components/CropMultiSelect'
import Button from '@/components/ui/Button'
import ErrorBanner from '@/components/ui/ErrorBanner'
import Input from '@/components/ui/Input'
import { updateCurrentUser } from '@/services/api'
import { useAuthStore } from '@/store/authStore'
import { useToastStore } from '@/store/toastStore'
import type { UserProfile } from '@/types'
import { toFormError } from '@/utils/errors'
import { validateName, validatePhone } from '@/utils/validation'

interface ProfileFormProps {
  user: UserProfile
  /** True while a photo upload is running: saving waits so neither change overwrites the other. */
  blocked: boolean
  saving: boolean
  onSavingChange: (saving: boolean) => void
  onClose: () => void
}

/**
 * DECISION: name is required; phone and location are optional (clearing a field removes it).
 * A non-empty phone must match the simple pattern in validatePhone.
 */
export default function ProfileForm({ user, blocked, saving, onSavingChange, onClose }: ProfileFormProps) {
  const setUser = useAuthStore((state) => state.setUser)
  const showToast = useToastStore((state) => state.showToast)
  const [name, setName] = useState(user.name)
  const [phone, setPhone] = useState(user.phone ?? '')
  const [location, setLocation] = useState(user.location ?? '')
  const [crops, setCrops] = useState(user.preferred_crops)
  const [errors, setErrors] = useState<{ name?: string; phone?: string }>({})
  const [serverError, setServerError] = useState<string>()

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (saving || blocked) return
    const found = { name: validateName(name), phone: validatePhone(phone) }
    setErrors(found)
    if (found.name || found.phone) return

    onSavingChange(true)
    setServerError(undefined)
    try {
      setUser(
        await updateCurrentUser({
          name: name.trim(),
          phone: phone.trim() || null,
          location: location.trim() || null,
          preferred_crops: crops,
        }),
      )
      showToast({ type: 'success', message: 'Profile saved' })
      onClose()
    } catch (caught) {
      setServerError(toFormError(caught).message)
    } finally {
      onSavingChange(false)
    }
  }

  return (
    <form onSubmit={(event) => void handleSubmit(event)} noValidate className="space-y-4">
      <Input label="Name" value={name} onChange={setName} error={errors.name} autoComplete="name" required />
      <Input label="Phone (optional)" type="tel" value={phone} onChange={setPhone} error={errors.phone} autoComplete="tel" />
      <Input label="Location (optional)" value={location} onChange={setLocation} autoComplete="address-level2" />
      <CropMultiSelect selected={crops} onChange={setCrops} />
      {serverError && <ErrorBanner message={serverError} />}
      <div className="flex gap-3">
        <Button type="submit" loading={saving} disabled={blocked}>
          Save
        </Button>
        <Button variant="ghost" disabled={saving} onClick={onClose}>
          Cancel
        </Button>
      </div>
    </form>
  )
}
