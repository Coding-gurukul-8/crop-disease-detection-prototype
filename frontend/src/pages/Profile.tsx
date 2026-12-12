import { useState, type ReactNode } from 'react'
import ProfileForm from '@/components/ProfileForm'
import ProfilePhoto from '@/components/ProfilePhoto'
import Button from '@/components/ui/Button'
import Card from '@/components/ui/Card'
import { useAuth } from '@/hooks/useAuth'
import { formatDate } from '@/utils/format'

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-sm text-neutral-600">{label}</dt>
      <dd className="mt-1 break-words text-neutral-900">{children}</dd>
    </div>
  )
}

const notSet = <span className="italic text-neutral-500">Not set</span>

/** Reads from authStore.user, so saves and uploads show here and in the Navbar at once. */
export default function Profile() {
  const { user } = useAuth()
  const [editing, setEditing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)

  if (!user) return null

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <h1 className="text-2xl font-bold">Profile</h1>
      <Card className="space-y-6">
        <div className="flex flex-col items-center gap-4 sm:flex-row">
          <ProfilePhoto user={user} disabled={saving} uploading={uploading} onUploadingChange={setUploading} />
          <div className="min-w-0 text-center sm:text-left">
            <p className="break-words text-xl font-semibold text-neutral-900">{user.name}</p>
            <p className="break-all text-neutral-700">{user.email}</p>
            <p className="text-xs text-neutral-500">Email cannot be changed</p>
          </div>
        </div>

        {editing ? (
          <ProfileForm user={user} blocked={uploading} saving={saving} onSavingChange={setSaving} onClose={() => setEditing(false)} />
        ) : (
          <>
            <dl className="grid gap-4 sm:grid-cols-2">
              <Field label="Phone">{user.phone || notSet}</Field>
              <Field label="Location">{user.location || notSet}</Field>
              <Field label="Preferred crops">
                {user.preferred_crops.length === 0 ? (
                  notSet
                ) : (
                  <span className="flex flex-wrap gap-2">
                    {user.preferred_crops.map((crop) => (
                      <span key={crop} className="rounded-full bg-primary-100 px-3 py-1 text-sm font-medium text-primary-800">
                        {crop}
                      </span>
                    ))}
                  </span>
                )}
              </Field>
            </dl>
            <Button variant="secondary" onClick={() => setEditing(true)}>
              Edit Profile
            </Button>
          </>
        )}

        <div className="border-t border-neutral-200 pt-4 text-sm text-neutral-500">
          <p>Member since {formatDate(user.created_at)}</p>
          <p>{user.last_login_at ? `Last login: ${formatDate(user.last_login_at)}` : 'This is your first login'}</p>
        </div>
      </Card>
    </div>
  )
}
