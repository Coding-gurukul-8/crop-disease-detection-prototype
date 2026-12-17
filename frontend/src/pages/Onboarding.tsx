import { AnimatePresence, motion } from 'framer-motion'
import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import Logo from '@/components/brand/Logo'
import Button from '@/components/ui/Button'
import Card from '@/components/ui/Card'
import ErrorBanner from '@/components/ui/ErrorBanner'
import ErrorState from '@/components/ui/ErrorState'
import Input from '@/components/ui/Input'
import SegmentedControl from '@/components/ui/SegmentedControl'
import Skeleton from '@/components/ui/Skeleton'
import ThemeToggle from '@/components/ui/ThemeToggle'
import { useAuth } from '@/hooks/useAuth'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import { useFetch } from '@/hooks/useFetch'
import { fetchDiseases, updateCurrentUser } from '@/services/api'
import { useAuthStore } from '@/store/authStore'
import { LANGUAGES, useLanguageStore } from '@/store/languageStore'
import { useThemeStore } from '@/store/themeStore'
import { useToastStore } from '@/store/toastStore'
import { useTourStore } from '@/store/tourStore'
import type { FarmSize, LanguageCode } from '@/types'
import { cn } from '@/utils/cn'
import { toFormError } from '@/utils/errors'
import { cropEmoji } from '@/utils/diseases'
import { slideInRight } from '@/utils/motion'
import { DEFAULT_SETTINGS } from '@/utils/settings'

const STEP_COUNT = 3

const FARM_SIZES: { value: FarmSize; label: string }[] = [
  { value: 'small', label: 'Under 2 acres' },
  { value: 'medium', label: '2–10 acres' },
  { value: 'large', label: '10–50 acres' },
  { value: 'commercial', label: '50+ acres' },
]

const STEP_COPY = [
  { title: 'Which crops do you grow?', hint: 'Pick any that apply. This is optional and you can change it later in Profile.' },
  { title: 'Tell us about your farm', hint: 'Both fields are optional. They help us tailor tips later.' },
  { title: 'Language and look', hint: 'Choose how CropCare should look. Translated text is coming in a later update, so the app stays in English for now.' },
] as const

const chip = (selected: boolean) =>
  cn('!justify-start gap-2 !rounded-pill border-line-strong', selected && '!border-primary-600 bg-primary-50 !text-primary-800 dark:bg-primary-500/20 dark:!text-primary-200')

// Module-level so useFetch sees a stable function.
const fetchCropNames = async () => [...new Set((await fetchDiseases()).map((d) => d.crop))]

/**
 * First-run wizard. Only users whose profile says onboarded === false see it (ProtectedRoute sends
 * them here); everyone else is bounced to the dashboard, so a refresh can never repeat it.
 */
export default function Onboarding() {
  useDocumentTitle('Welcome — CropCare')
  const { user } = useAuth()
  const navigate = useNavigate()
  const setUser = useAuthStore((state) => state.setUser)
  const showToast = useToastStore((state) => state.showToast)
  const startTour = useTourStore((state) => state.start)
  const themeMode = useThemeStore((state) => state.mode)
  const setThemeMode = useThemeStore((state) => state.setMode)
  const language = useLanguageStore((state) => state.language)
  const setLanguage = useLanguageStore((state) => state.setLanguage)
  const crops = useFetch(fetchCropNames)

  // What each step starts from, so "Skip" can put things back exactly as they were.
  const [initial] = useState(() => ({ crops: user?.preferred_crops ?? [], location: user?.location ?? '', farmSize: user?.farm_size ?? null, language, themeMode }))
  const [step, setStep] = useState(0)
  const [chosenCrops, setChosenCrops] = useState<string[]>(initial.crops)
  const [location, setLocation] = useState(initial.location)
  const [farmSize, setFarmSize] = useState<FarmSize | null>(initial.farmSize)
  const [chosenLanguage, setChosenLanguage] = useState<LanguageCode>(initial.language)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string>()

  if (!user || user.onboarded !== false) return <Navigate to="/dashboard" replace />

  const copy = STEP_COPY[step] as (typeof STEP_COPY)[number]
  const isLast = step === STEP_COUNT - 1

  const save = async (values: { crops: string[]; location: string; farmSize: FarmSize | null; language: LanguageCode; themeMode: typeof themeMode }) => {
    setSaving(true)
    setError(undefined)
    try {
      const updated = await updateCurrentUser({
        preferred_crops: values.crops,
        location: values.location.trim() || null,
        farm_size: values.farmSize,
        settings: { ...(user.settings ?? DEFAULT_SETTINGS), theme: values.themeMode, language: values.language },
        onboarded: true,
      })
      setLanguage(values.language)
      startTour() // runs once: does nothing if the tour was already seen
      setUser(updated)
      showToast({ type: 'success', message: 'You’re all set. Welcome to CropCare!' })
      navigate('/dashboard', { replace: true })
    } catch (caught) {
      setError(toFormError(caught).message)
      setSaving(false)
    }
  }

  const current = () => ({ crops: chosenCrops, location, farmSize, language: chosenLanguage, themeMode })

  const next = () => (isLast ? void save(current()) : setStep((s) => s + 1))

  const skip = () => {
    const start = initial
    if (step === 0) setChosenCrops(start.crops)
    if (step === 1) {
      setLocation(start.location)
      setFarmSize(start.farmSize)
    }
    if (step === 2) {
      setChosenLanguage(start.language)
      setThemeMode(start.themeMode)
    }
    if (isLast) {
      void save({ ...current(), language: start.language, themeMode: start.themeMode })
    } else {
      setStep((s) => s + 1)
    }
  }

  const toggleCrop = (crop: string) =>
    setChosenCrops((list) => (list.includes(crop) ? list.filter((c) => c !== crop) : [...list, crop]))

  return (
    <main className="flex min-h-screen flex-1 flex-col items-center bg-surface-muted px-4 py-8">
      <div className="w-full max-w-xl">
        <div className="mb-6 flex items-center justify-between">
          <Logo />
          <ThemeToggle />
        </div>

        <div className="mb-4 flex items-center justify-between">
          <ol aria-label="Progress" className="flex items-center gap-2">
            {Array.from({ length: STEP_COUNT }, (_, i) => (
              <li key={i} aria-current={i === step ? 'step' : undefined} className={cn('h-2.5 rounded-pill transition-all duration-200', i === step ? 'w-8 bg-primary-600' : i < step ? 'w-2.5 bg-primary-400' : 'w-2.5 bg-line-strong')}>
                <span className="sr-only">Step {i + 1}</span>
              </li>
            ))}
          </ol>
          <p className="text-sm text-ink-muted">
            Step {step + 1} of {STEP_COUNT}
          </p>
        </div>

        <Card className="overflow-hidden !transform-none">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={step} variants={slideInRight} initial="hidden" animate="visible" exit="exit" className="space-y-5">
              <div>
                <h1 className="text-2xl font-bold">{copy.title}</h1>
                <p className="mt-1 text-sm text-ink-muted">{copy.hint}</p>
              </div>

              {step === 0 && (
                <>
                  {crops.state.status === 'loading' && (
                    <div role="status" aria-label="Loading crops" className="flex flex-wrap gap-3">
                      {[0, 1, 2, 3].map((i) => (
                        <Skeleton key={i} className="h-11 w-28 rounded-pill" />
                      ))}
                    </div>
                  )}
                  {crops.state.status === 'error' && <ErrorState message={crops.state.message} onRetry={crops.reload} />}
                  {crops.state.status === 'success' && (
                    <div role="group" aria-label="Crops" className="flex flex-wrap gap-3">
                      {crops.state.data.map((crop) => (
                        <Button key={crop} variant="ghost" ariaPressed={chosenCrops.includes(crop)} className={chip(chosenCrops.includes(crop))} onClick={() => toggleCrop(crop)}>
                          <span aria-hidden="true" className="text-lg">
                            {cropEmoji(crop)}
                          </span>
                          {crop}
                        </Button>
                      ))}
                    </div>
                  )}
                </>
              )}

              {step === 1 && (
                <div className="space-y-5">
                  <Input label="Village, town or district" value={location} onChange={setLocation} autoComplete="address-level2" placeholder="e.g. Kolkata, West Bengal" />
                  <div role="group" aria-labelledby="farm-size-label">
                    <p id="farm-size-label" className="mb-2 text-sm font-medium text-ink-muted">
                      Farm size
                    </p>
                    <div className="flex flex-wrap gap-3">
                      {FARM_SIZES.map((size) => (
                        <Button key={size.value} variant="ghost" ariaPressed={farmSize === size.value} className={chip(farmSize === size.value)} onClick={() => setFarmSize(farmSize === size.value ? null : size.value)}>
                          {size.label}
                        </Button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {step === 2 && (
                <div className="space-y-5">
                  <div>
                    <p className="mb-2 text-sm font-medium text-ink-muted">Language</p>
                    <SegmentedControl label="Language" value={chosenLanguage} options={LANGUAGES} onChange={setChosenLanguage} />
                  </div>
                  <div>
                    <p className="mb-2 text-sm font-medium text-ink-muted">Theme</p>
                    <ThemeToggle variant="segmented" />
                  </div>
                </div>
              )}
            </motion.div>
          </AnimatePresence>

          {error && (
            <div className="mt-4">
              <ErrorBanner message={error} />
            </div>
          )}

          <div className="mt-6 flex items-center justify-between gap-3 border-t border-line pt-4">
            <Button variant="ghost" disabled={saving} onClick={skip}>
              {isLast ? 'Skip & finish' : 'Skip'}
            </Button>
            <div className="flex gap-3">
              <Button variant="secondary" disabled={step === 0 || saving} onClick={() => setStep((s) => s - 1)}>
                Back
              </Button>
              <Button loading={saving} onClick={next}>
                {isLast ? 'Finish' : 'Next'}
              </Button>
            </div>
          </div>
        </Card>
      </div>
    </main>
  )
}
