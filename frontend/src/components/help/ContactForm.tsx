import { CheckCircle2 } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import Button from '@/components/ui/Button'
import Card from '@/components/ui/Card'
import ErrorBanner from '@/components/ui/ErrorBanner'
import Icon from '@/components/ui/Icon'
import Input from '@/components/ui/Input'
import Textarea from '@/components/ui/Textarea'
import { useAuth } from '@/hooks/useAuth'
import { submitContact } from '@/services/api'
import { toFormError } from '@/utils/errors'
import { validateEmail, validateName } from '@/utils/validation'

type Errors = Partial<Record<'name' | 'email' | 'message', string>>

const validateMessage = (message: string): string | undefined =>
  message.trim().length < 10 ? 'Please write at least 10 characters' : undefined

/** Mock POST /support/contact. Nothing is stored or emailed in the prototype. */
export default function ContactForm() {
  const { user } = useAuth()
  const [name, setName] = useState(user?.name ?? '')
  const [email, setEmail] = useState(user?.email ?? '')
  const [message, setMessage] = useState('')
  const [errors, setErrors] = useState<Errors>({})
  const [serverError, setServerError] = useState<string>()
  const [submitting, setSubmitting] = useState(false)
  const [sent, setSent] = useState(false)

  const clear = (field: keyof Errors) => {
    setErrors((current) => ({ ...current, [field]: undefined }))
    setServerError(undefined)
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (submitting) return
    const found: Errors = { name: validateName(name), email: validateEmail(email), message: validateMessage(message) }
    setErrors(found)
    if (found.name || found.email || found.message) return

    setSubmitting(true)
    setServerError(undefined)
    try {
      await submitContact({ name: name.trim(), email: email.trim(), message: message.trim() })
      setSent(true)
    } catch (caught) {
      setServerError(toFormError(caught).message)
    } finally {
      setSubmitting(false)
    }
  }

  if (sent) {
    return (
      <Card>
        <div role="status" className="flex flex-col items-center gap-3 py-4 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-primary-50 text-primary-700 dark:bg-primary-500/15 dark:text-primary-300">
            <Icon icon={CheckCircle2} size="lg" />
          </span>
          <p className="text-lg font-semibold">Message sent</p>
          <p className="max-w-sm text-sm text-ink-muted">Thanks for getting in touch. Prototype note: nothing is actually delivered.</p>
          <Button
            variant="secondary"
            onClick={() => {
              setMessage('')
              setSent(false)
            }}
          >
            Send another message
          </Button>
        </div>
      </Card>
    )
  }

  return (
    <Card>
      <form onSubmit={(event) => void handleSubmit(event)} noValidate className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="Name" name="name" value={name} onChange={(v) => { setName(v); clear('name') }} error={errors.name} autoComplete="name" required />
          <Input label="Email" type="email" name="email" value={email} onChange={(v) => { setEmail(v); clear('email') }} error={errors.email} autoComplete="email" required />
        </div>
        <Textarea label="Message" name="message" value={message} onChange={(v) => { setMessage(v); clear('message') }} error={errors.message} placeholder="How can we help?" required />
        {serverError && <ErrorBanner message={serverError} />}
        <Button type="submit" loading={submitting}>
          Send message
        </Button>
      </form>
    </Card>
  )
}
