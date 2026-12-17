import { useTranslation } from 'react-i18next'
import { useEffect, useState } from 'react'
import Spinner from '@/components/ui/Spinner'

const SUB_MESSAGES = ['analyzing.messages.texture', 'analyzing.messages.compare', 'analyzing.messages.recommendations']
const ROTATE_MS = 2000

/**
 * Full content-area loading state shown for the real duration of POST /predict.
 * It has no controls on purpose: nothing to click while the request is in flight.
 */
export default function Analyzing() {
  const { t } = useTranslation('scan')
  const [index, setIndex] = useState(0)

  useEffect(() => {
    const timer = window.setInterval(() => setIndex((i) => (i + 1) % SUB_MESSAGES.length), ROTATE_MS)
    return () => window.clearInterval(timer)
  }, [])

  return (
    <div className="flex min-h-half flex-col items-center justify-center text-center">
      <Spinner size="lg" />
      <h1 className="mt-6 text-2xl font-bold">{t("analyzing.title")}</h1>
      <p aria-live="polite" className="mt-2 text-ink-muted">
        {t(SUB_MESSAGES[index] ?? SUB_MESSAGES[0]!)}
      </p>
    </div>
  )
}
