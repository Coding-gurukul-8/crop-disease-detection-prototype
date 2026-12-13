import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import { motion } from 'framer-motion'
import { useRef, useState, type FormEvent } from 'react'
import { Link, useLocation } from 'react-router-dom'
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

const PROFILE_LOAD_ERROR: FormError = {
  message: 'Your account was created, but we could not finish signing you in. Please try again.',
  code: null,
  status: null,
}

function validate(values: SignupValues): SignupErrors {
  return {
    name: validateName(values.name),
    email: validateEmail(values.email),
    password: validatePassword(values.password),
    confirmPassword: validateConfirmPassword(values.password, values.confirmPassword),
  }
}

export default function Signup() {
  useDocumentTitle('Sign up — CropCare')
  const location = useLocation()
  const completeAuth = useCompleteAuth()
  const { celebrating, celebrate } = useCelebration()
  const { controls, shake } = useShake()

  const [values, setValues] = useState<SignupValues>(EMPTY_VALUES)
  const [errors, setErrors] = useState<SignupErrors>({})
  const [serverError, setServerError] = useState<FormError | null>(null)
  const [submitting, setSubmitting] = useState(false)
  // Email of an account we already created whose sign-in step failed. Retrying must log in
  // instead of registering again (which would fail with EMAIL_ALREADY_EXISTS).
  const createdEmail = useRef<string | null>(null)

  // Editing any field clears the server error (and that field's own validation error).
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
      return // invalid: no network request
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
      await completeAuth(token, 'Account created. Welcome to CropCare!', { beforeCommit: celebrate })
    } catch {
      setServerError(PROFILE_LOAD_ERROR) // nothing was stored; submitting again retries
      setSubmitting(false)
    }
  }

  return (
    <AuthShell title="Create your account" subtitle="Free to try. It takes under a minute." celebrating={celebrating} celebrationMessage="Account created!">
      <motion.div animate={controls}>
        <form onSubmit={(event) => void handleSubmit(event)} noValidate>
          <Stagger className="space-y-4">
            <Input label="Name" name="name" value={values.name} onChange={edit('name')} error={errors.name} autoComplete="name" required />
            <Input
              label="Email"
              type="email"
              name="email"
              value={values.email}
              onChange={edit('email')}
              error={errors.email}
              placeholder="you@example.com"
              autoComplete="email"
              required
            />
            <div>
              <Input
                label="Password"
                type="password"
                name="password"
                value={values.password}
                onChange={edit('password')}
                error={errors.password}
                placeholder="8+ characters, letters and numbers"
                autoComplete="new-password"
                required
              />
              <PasswordStrengthMeter password={values.password} />
            </div>
            <Input
              label="Confirm password"
              type="password"
              name="confirmPassword"
              value={values.confirmPassword}
              onChange={edit('confirmPassword')}
              error={errors.confirmPassword}
              autoComplete="new-password"
              required
            />
            <Input label="Phone (optional)" type="tel" name="phone" value={values.phone} onChange={edit('phone')} autoComplete="tel" />
            <Input label="Location (optional)" name="location" value={values.location} onChange={edit('location')} autoComplete="address-level2" />
            <div className="space-y-4">
              {serverError && (
                <ErrorBanner message={serverError.message}>
                  {serverError.code === 'EMAIL_ALREADY_EXISTS' && (
                    <Link to="/login" state={location.state} className="mt-1 inline-flex min-h-11 items-center font-medium underline">
                      Log in instead
                    </Link>
                  )}
                </ErrorBanner>
              )}
              <Button type="submit" fullWidth loading={submitting}>
                Sign up
              </Button>
            </div>
          </Stagger>
        </form>
      </motion.div>

      <GoogleButton />

      <p className="mt-5 text-center text-sm text-ink-muted">
        Already have an account?{' '}
        <Link to="/login" state={location.state} className="inline-flex min-h-11 items-center px-1 font-medium text-primary-700 dark:text-primary-300 underline">
          Log in
        </Link>
      </p>
    </AuthShell>
  )
}
