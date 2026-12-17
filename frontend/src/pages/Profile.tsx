import { useTranslation } from 'react-i18next'
import DemoTools from '@/components/DemoTools'
import { USE_MOCK } from '@/services/api'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import { useReplayTour } from '@/hooks/useReplayTour'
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
      <dt className="text-sm text-ink-muted">{label}</dt>
      <dd className="mt-1 break-words text-ink">{children}</dd>
    </div>
  )
}

const notSet = <span className="italic text-ink-muted">{/* translated in component */}</span>

/** Reads from authStore.user, so saves and uploads show here and in the Navbar at once. */
export default function Profile() {
  const { t } = useTranslation('profile')
  useDocumentTitle(`${t('title')} — CropCare`)
  const { user } = useAuth()
  const [editing, setEditing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)
  const replayTour = useReplayTour()

  if (!user) return null

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <h1 className="text-2xl font-bold">{t("title")}</h1>
      <Card className="space-y-6">
        <div className="flex flex-col items-center gap-4 sm:flex-row">
          <ProfilePhoto user={user} disabled={saving} uploading={uploading} onUploadingChange={setUploading} />
          <div className="min-w-0 text-center sm:text-left">
            <p className="break-words text-xl font-semibold text-ink">{user.name}</p>
            <p className="break-all text-ink-muted">{user.email}</p>
            <p className="text-xs text-ink-muted">{t("emailCannotChange")}</p>
          </div>
        </div>

        {editing ? (
          <ProfileForm user={user} blocked={uploading} saving={saving} onSavingChange={setSaving} onClose={() => setEditing(false)} />
        ) : (
          <>
            <dl className="grid gap-4 sm:grid-cols-2">
              <Field label={t("phone")}>{user.phone || notSet}</Field>
              <Field label={t("location")}>{user.location || notSet}</Field>
              <Field label={t("preferredCrops")}>
                {user.preferred_crops.length === 0 ? (
                  notSet
                ) : (
                  <span className="flex flex-wrap gap-2">
                    {user.preferred_crops.map((crop) => (
                      <span key={crop} className="rounded-full bg-primary-100 dark:bg-primary-500/20 px-3 py-1 text-sm font-medium text-primary-800 dark:text-primary-200">
                        {crop}
                      </span>
                    ))}
                  </span>
                )}
              </Field>
            </dl>
            <div className="flex flex-wrap gap-3">
              <Button variant="secondary" onClick={() => setEditing(true)}>
                Edit Profile
              </Button>
              <Button variant="ghost" onClick={replayTour}>
                Replay tour
              </Button>
            </div>
          </>
        )}

        <div className="border-t border-line pt-4 text-sm text-ink-muted">
          <p>{t("memberSince", { date: formatDate(user.created_at) })}</p>
          <p>{user.last_login_at ? t("lastLogin", { date: formatDate(user.last_login_at) }) : t("firstLogin")}</p>
        </div>
      </Card>
      {USE_MOCK && <DemoTools />}
    </div>
  )
}
