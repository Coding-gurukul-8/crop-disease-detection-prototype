import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import { motion } from 'framer-motion'
import { useState, type FormEvent } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import AuthShell from '@/components/auth/AuthShell'
import GoogleButton from '@/components/auth/GoogleButton'
import Stagger from '@/components/motion/Stagger'
import DemoAccountHint from '@/components/DemoAccountHint'
import Button from '@/components/ui/Button'
import Checkbox from '@/components/ui/Checkbox'
import ErrorBanner from '@/components/ui/ErrorBanner'
import Input from '@/components/ui/Input'
import { useCelebration } from '@/hooks/useCelebration'
import { useCompleteAuth } from '@/hooks/useCompleteAuth'
import { useShake } from '@/hooks/useShake'
import { loginUser, USE_MOCK } from '@/services/api'
import { toFormError, type FormError } from '@/utils/errors'
import { validateEmail, validateLoginPassword } from '@/utils/validation'

interface LoginErrors {
  email?: string
  password?: string
}

export default function Login() {
  const { t } = useTranslation('auth')
  useDocumentTitle(t('login.documentTitle'))
  const location = useLocation()
  const completeAuth = useCompleteAuth()
  const { celebrating, celebrate } = useCelebration()
  const { controls, shake } = useShake()

  const [remember, setRemember] = useState(true)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState<LoginErrors>({})
  const [serverError, setServerError] = useState<FormError | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const edit = (field: keyof LoginErrors, setter: (value: string) => void) => (value: string) => {
    setter(value)
    setServerError(null)
    setErrors((current) => ({ ...current, [field]: undefined }))
  }

  const fillDemoAccount = (demoEmail: string, demoPassword: string) => {
    setEmail(demoEmail)
    setPassword(demoPassword)
    setErrors({})
    setServerError(null)
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (submitting) return

    const found: LoginErrors = {
      email: validateEmail(email),
      password: validateLoginPassword(password),
    }
    setErrors(found)
    if (found.email || found.password) {
      shake()
      return
    }

    setSubmitting(true)
    setServerError(null)

    let token: string
    try {
      token = (await loginUser({ email: email.trim(), password })).access_token
    } catch (error) {
      setServerError(toFormError(error))
      shake()
      setSubmitting(false)
      return
    }

    try {
      await completeAuth(token, t('login.welcome'), { remember, beforeCommit: celebrate })
    } catch {
      setServerError({
        message: t('shared.profileError'),
        code: null,
        status: null,
      })
      setSubmitting(false)
    }
  }

  return (
    <AuthShell
      title={t('login.title')}
      subtitle={t('login.subtitle')}
      celebrating={celebrating}
      celebrationMessage={t('login.welcome')}
    >
      <motion.div animate={controls}>
        <form onSubmit={(event) => void handleSubmit(event)} noValidate>
          <Stagger className="space-y-4">
            <Input
              label={t('shared.email')}
              type="email"
              name="email"
              value={email}
              onChange={edit('email', setEmail)}
              error={errors.email ? t(errors.email) : undefined}
              placeholder="you@example.com"
              autoComplete="email"
              required
            />
            <Input
              label={t('shared.password')}
              type="password"
              name="password"
              value={password}
              onChange={edit('password', setPassword)}
              error={errors.password ? t(errors.password) : undefined}
              autoComplete="current-password"
              required
            />
            <div className="flex flex-wrap items-center justify-between gap-x-4">
              <Checkbox label={t('login.remember')} name="remember" checked={remember} onChange={setRemember} />
              <Link to="/forgot-password" className="inline-flex min-h-11 items-center rounded px-1 text-sm font-medium text-primary-700 underline dark:text-primary-300">
                {t('login.forgotPassword')}
              </Link>
            </div>
            <div className="space-y-4">
              {serverError && <ErrorBanner message={serverError.message} />}
              <Button type="submit" fullWidth loading={submitting}>
                {t('login.title')}
              </Button>
            </div>
          </Stagger>
        </form>
      </motion.div>

      <GoogleButton />

      {USE_MOCK && <DemoAccountHint onUse={fillDemoAccount} />}

      <p className="mt-5 text-center text-sm text-ink-muted">
        {t('login.noAccount')}{' '}
        <Link to="/signup" state={location.state} className="inline-flex min-h-11 items-center px-1 font-medium text-primary-700 dark:text-primary-300 underline">
          {t('login.signupLink')}
        </Link>
      </p>
    </AuthShell>
  )
}
