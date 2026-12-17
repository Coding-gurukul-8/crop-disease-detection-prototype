import { MailCheck } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import AuthShell from '@/components/auth/AuthShell'
import Button from '@/components/ui/Button'
import ErrorBanner from '@/components/ui/ErrorBanner'
import Icon from '@/components/ui/Icon'
import Input from '@/components/ui/Input'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import { requestPasswordReset } from '@/services/api'
import { toFormError } from '@/utils/errors'
import { validateEmail } from '@/utils/validation'

/**
 * MOCK ONLY: no email is ever sent. The success text is identical whether or not the address
 * belongs to an account, so the page cannot be used to find out who is registered.
 */
export default function ForgotPassword() {
  const { t } = useTranslation('auth')
  useDocumentTitle(t('forgot.documentTitle'))

  const [email, setEmail] = useState('')
  const [error, setError] = useState<string>()
  const [serverError, setServerError] = useState<string>()
  const [submitting, setSubmitting] = useState(false)
  const [sent, setSent] = useState(false)

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (submitting) return

    const found = validateEmail(email)
    setError(found)
    if (found) return

    setSubmitting(true)
    setServerError(undefined)
    try {
      await requestPasswordReset(email.trim())
      setSent(true)
    } catch (caught) {
      setServerError(toFormError(caught).message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthShell
      title={t('forgot.title')}
      subtitle={sent ? undefined : t('forgot.subtitle')}
    >
      {sent ? (
        <div role="status" className="space-y-4 text-center">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-primary-50 text-primary-700 dark:bg-primary-500/15 dark:text-primary-300">
            <Icon icon={MailCheck} size="lg" />
          </span>
          <p className="font-medium text-ink">{t('forgot.sent')}</p>
          <p className="text-sm text-ink-muted">{t('forgot.prototype')}</p>
          <Button to="/login" fullWidth>
            {t('forgot.back')}
          </Button>
        </div>
      ) : (
        <form onSubmit={(event) => void handleSubmit(event)} noValidate className="space-y-4">
          <Input
            label={t('forgot.email')}
            type="email"
            name="email"
            value={email}
            onChange={(value) => {
              setEmail(value)
              setError(undefined)
              setServerError(undefined)
            }}
            error={error ? t(error) : undefined}
            placeholder="you@example.com"
            autoComplete="email"
            required
          />
          {serverError && <ErrorBanner message={serverError} />}
          <Button type="submit" fullWidth loading={submitting}>
            {t('forgot.send')}
          </Button>
          <p className="text-center text-sm text-ink-muted">
            <Link to="/login" className="inline-flex min-h-11 items-center px-1 font-medium text-primary-700 underline dark:text-primary-300">
              {t('forgot.back')}
            </Link>
          </p>
        </form>
      )}
    </AuthShell>
  )
}
