import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import { motion } from 'framer-motion'
import { useRef, useState, type FormEvent } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import AuthShell from '@/components/auth/AuthShell'
import GoogleButton from '@/components/auth/GoogleButton'
import PasswordStrengthMeter from '@/components/auth/PasswordStrengthMeter'
import Stagger from '@/components/motion/Stagger'
import Button from '@/components/ui/Button'
import ErrorBanner from '@/components/ui/ErrorBanner'
import Input from '@/components/ui/Input'
import { useCelebration } from '@/hooks/useCelebration'
import { useCompleteAuth } from '@/hooks/useCompleteAuth'
import { useShake } from '@/hooks/useShake'
import { loginUser, registerUser } from '@/services/api'
import type { RegisterRequest } from '@/types'
import { toFormError, type FormError } from '@/utils/errors'
import { validateConfirmPassword, validateEmail, validateName, validatePassword } from '@/utils/validation'

interface SignupValues {
  name: string
  email: string
  password: string
  confirmPassword: string
  phone: string
  location: string
}

type SignupErrors = Partial<Record<'name' | 'email' | 'password' | 'confirmPassword', string>>

const EMPTY_VALUES: SignupValues = { name: '', email: '', password: '', confirmPassword: '', phone: '', location: '' }

function validate(values: SignupValues): SignupErrors {
  return {
    name: validateName(values.name),
    email: validateEmail(values.email),
    password: validatePassword(values.password),
    confirmPassword: validateConfirmPassword(values.password, values.confirmPassword),
  }
}

export default function Signup() {
  const { t } = useTranslation('auth')
  useDocumentTitle(t('signup.documentTitle'))
  const location = useLocation()
  const completeAuth = useCompleteAuth()
  const { celebrating, celebrate } = useCelebration()
  const { controls, shake } = useShake()

  const [values, setValues] = useState<SignupValues>(EMPTY_VALUES)
  const [errors, setErrors] = useState<SignupErrors>({})
  const [serverError, setServerError] = useState<FormError | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const createdEmail = useRef<string | null>(null)

  const edit = (field: keyof SignupValues) => (value: string) => {
    setValues((current) => ({ ...current, [field]: value }))
    setServerError(null)
    setErrors((current) => ({ ...current, [field]: undefined }))
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (submitting) return

    const found = validate(values)
    setErrors(found)
    if (Object.values(found).some(Boolean)) {
      shake()
      return
    }

    const email = values.email.trim()
    const request: RegisterRequest = { name: values.name.trim(), email, password: values.password }
    const phone = values.phone.trim()
    const place = values.location.trim()
    if (phone) request.phone = phone
    if (place) request.location = place

    setSubmitting(true)
    setServerError(null)

    let token: string
    try {
      if (createdEmail.current === email) {
        token = (await loginUser({ email, password: values.password })).access_token
      } else {
        token = (await registerUser(request)).access_token
        createdEmail.current = email
      }
    } catch (error) {
      setServerError(toFormError(error))
      shake()
      setSubmitting(false)
      return
    }

    try {
      await completeAuth(token, t('signup.success'), { beforeCommit: celebrate })
    } catch {
      setServerError({
        message: t('signup.profileError'),
        code: null,
        status: null,
      })
      setSubmitting(false)
    }
  }

  return (
    <AuthShell
      title={t('signup.title')}
      subtitle={t('signup.subtitle')}
      celebrating={celebrating}
      celebrationMessage={t('signup.welcome')}
    >
      <motion.div animate={controls}>
        <form onSubmit={(event) => void handleSubmit(event)} noValidate>
          <Stagger className="space-y-4">
            <Input
              label={t('signup.name')}
              name="name"
              value={values.name}
              onChange={edit('name')}
              error={errors.name ? t(errors.name) : undefined}
              autoComplete="name"
              required
            />
            <Input
              label={t('signup.email')}
              type="email"
              name="email"
              value={values.email}
              onChange={edit('email')}
              error={errors.email ? t(errors.email) : undefined}
              placeholder="you@example.com"
              autoComplete="email"
              required
            />
            <div>
              <Input
                label={t('signup.password')}
                type="password"
                name="password"
                value={values.password}
                onChange={edit('password')}
                error={errors.password ? t(errors.password) : undefined}
                placeholder={t('signup.passwordHint')}
                autoComplete="new-password"
                required
              />
              <PasswordStrengthMeter password={values.password} />
            </div>
            <Input
              label={t('signup.confirmPassword')}
              type="password"
              name="confirmPassword"
              value={values.confirmPassword}
              onChange={edit('confirmPassword')}
              error={errors.confirmPassword ? t(errors.confirmPassword) : undefined}
              autoComplete="new-password"
              required
            />
            <Input
              label={t('signup.phone')}
              type="tel"
              name="phone"
              value={values.phone}
              onChange={edit('phone')}
              autoComplete="tel"
            />
            <Input
              label={t('signup.location')}
              name="location"
              value={values.location}
              onChange={edit('location')}
              autoComplete="address-level2"
            />
            <div className="space-y-4">
              {serverError && (
                <ErrorBanner message={serverError.message}>
                  {serverError.code === 'EMAIL_ALREADY_EXISTS' && (
                    <Link to="/login" state={location.state} className="mt-1 inline-flex min-h-11 items-center font-medium underline">
                      {t('signup.loginInstead')}
                    </Link>
                  )}
                </ErrorBanner>
              )}
              <Button type="submit" fullWidth loading={submitting}>
                {t('signup.title')}
              </Button>
            </div>
          </Stagger>
        </form>
      </motion.div>

      <GoogleButton />

      <p className="mt-5 text-center text-sm text-ink-muted">
        {t('signup.alreadyAccount')}{' '}
        <Link to="/login" state={location.state} className="inline-flex min-h-11 items-center px-1 font-medium text-primary-700 dark:text-primary-300 underline">
          {t('signup.loginLink')}
        </Link>
      </p>
    </AuthShell>
  )
}
