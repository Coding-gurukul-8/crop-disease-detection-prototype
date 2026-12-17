import { useTranslation } from 'react-i18next'
import {
  BrainCircuit,
  Check,
  Clock3,
  Image as ImageIcon,
  LoaderCircle,
  Sparkles,
  Upload,
  X,
} from 'lucide-react'
import Button from '@/components/ui/Button'

export type ScanStage =
  | 'uploading'
  | 'preprocessing'
  | 'running-model'
  | 'preparing-recommendations'

interface Props {
  imageUrl: string
  stage: ScanStage
  elapsedMs: number
  fact: string
  onCancel: () => void
}

const stages: {
  id: ScanStage
  label: string
  Icon: typeof Upload
}[] = [
  { id: 'uploading', label: 'uploading', Icon: Upload },
  { id: 'preprocessing', label: 'preprocessing', Icon: ImageIcon },
  { id: 'running-model', label: 'running', Icon: BrainCircuit },
  { id: 'preparing-recommendations', label: 'recommendations', Icon: Sparkles },
]

const formatTime = (ms: number) => {
  const seconds = Math.floor(ms / 1000)
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
}

export default function ScanOverlay({
  imageUrl,
  stage,
  elapsedMs,
  fact,
  onCancel,
}: Props) {
  const { t } = useTranslation('scan')
  const activeIndex = stages.findIndex((item) => item.id === stage)

  return (
    <div
      className="fixed inset-0 z-modal overflow-y-auto bg-primary-900/75 p-3 backdrop-blur-sm sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={t("overlay.dialog")}
    >
      <div className="mx-auto flex min-h-full max-w-3xl items-center justify-center py-4">
        <div className="w-full overflow-hidden rounded-2xl border border-white/10 bg-surface-raised shadow-lift">
          <div className="flex items-center justify-between border-b border-line px-4 py-3 sm:px-6">
            <div>
              <p className="font-semibold text-ink dark:text-white">{t('overlay.analyzing')}</p>
              <p className="text-xs text-ink-muted">
                {t('overlay.subtitle')}
              </p>
            </div>
            <div className="flex items-center gap-2 text-sm text-ink-muted">
              <Clock3 className="h-4 w-4" />
              <span className="tabular-nums">{formatTime(elapsedMs)}</span>
            </div>
          </div>

          <div className="grid gap-5 p-4 sm:p-6 md:grid-cols-2">
            <div className="min-w-0">
              <div className="relative mx-auto flex aspect-photo max-h-72 items-center justify-center overflow-hidden rounded-xl bg-primary-900">
                {imageUrl ? (
                  <img
                    src={imageUrl}
                    alt={t("overlay.imageAlt")}
                    className="h-full w-full object-contain"
                  />
                ) : null}

                <div className="pointer-events-none absolute inset-0 opacity-20">
                  <div
                    className="h-full w-full"
                    style={{
                      backgroundImage:
                        'linear-gradient(to right, rgb(var(--primary-300)) 1px, transparent 1px), linear-gradient(to bottom, rgb(var(--primary-300)) 1px, transparent 1px)',
                      backgroundSize: '32px 32px',
                    }}
                  />
                </div>

                <div className="pointer-events-none absolute inset-4 border border-primary-300/30">
                  <span className="absolute -left-px -top-px h-6 w-6 border-l-2 border-t-2 border-primary-300" />
                  <span className="absolute -right-px -top-px h-6 w-6 border-r-2 border-t-2 border-primary-300" />
                  <span className="absolute -bottom-px -left-px h-6 w-6 border-b-2 border-l-2 border-primary-300" />
                  <span className="absolute -bottom-px -right-px h-6 w-6 border-b-2 border-r-2 border-primary-300" />
                </div>

                <span className="pointer-events-none absolute left-1/3 top-1/3 h-3 w-3 rounded-full border-2 border-primary-300 bg-primary-400/30 shadow-scan-dot motion-safe:animate-pulse motion-reduce:animate-none" />
                <span className="pointer-events-none absolute right-1/4 top-1/2 h-2.5 w-2.5 rounded-full border-2 border-primary-300 bg-primary-400/30 shadow-scan-dot motion-safe:animate-pulse motion-reduce:animate-none" />
                <span className="pointer-events-none absolute bottom-1/4 left-1/2 h-2 w-2 rounded-full bg-primary-300 shadow-scan-dot motion-safe:animate-pulse motion-reduce:animate-none" />

                <div className="scan-line pointer-events-none absolute inset-x-4 top-0 h-0.5 bg-primary-300 shadow-scan-dot motion-reduce:hidden" />
              </div>

              <p className="mt-3 text-center text-xs text-ink-muted">
                {t('overlay.detecting')}
              </p>
            </div>

            <div className="min-w-0">
              <h2 className="text-sm font-semibold text-ink dark:text-white">
                {t('overlay.timeline')}
              </h2>

              <ol className="mt-4 space-y-4">
                {stages.map(({ id, label, Icon }, index) => {
                  const done = index < activeIndex
                  const active = index === activeIndex

                  return (
                    <li key={id} className="flex items-start gap-3">
                      <span
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${
                          done
                            ? 'bg-primary-100 text-primary-700 dark:bg-primary-900/40 dark:text-primary-300'
                            : active
                              ? 'bg-primary-100 text-primary-700 dark:bg-primary-900/40 dark:text-primary-300'
                              : 'bg-surface-muted text-ink-muted'
                        }`}
                      >
                        {done ? (
                          <Check className="h-4 w-4" />
                        ) : active ? (
                          <LoaderCircle className="h-4 w-4 motion-safe:animate-spin motion-reduce:animate-none" />
                        ) : (
                          <Icon className="h-4 w-4" />
                        )}
                      </span>

                      <div className="min-w-0 flex-1 pt-1">
                        <p className="text-sm font-medium text-ink dark:text-white">
                          {t(`overlay.${label}`)}
                        </p>
                        <p className="text-xs text-ink-muted">
                          {done ? t('overlay.done') : active ? t('overlay.progress') : t('overlay.pending')}
                        </p>
                      </div>

                      <span className="pt-1 text-xs text-ink-muted">
                        {done ? '✓' : active ? '•••' : '—'}
                      </span>
                    </li>
                  )
                })}
              </ol>

              <div className="mt-5 rounded-xl border border-primary-100 bg-primary-50 p-3 dark:border-primary-900/50 dark:bg-primary-900/30">
                <div className="flex items-center gap-2 text-xs font-semibold text-primary-800 dark:text-primary-300">
                  <Sparkles className="h-4 w-4" />
                  {t('overlay.didYouKnow')}
                </div>
                <p className="mt-2 text-sm text-primary-900 dark:text-primary-100">
                  {fact}
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-col-reverse gap-3 border-t border-line p-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <p className="text-xs text-ink-muted">
              {t('overlay.duration')}
            </p>
            <Button variant="bare"
              type="button"
              onClick={onCancel}
              className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-line-strong px-4 py-2 text-sm font-medium text-ink-muted transition-colors hover:bg-surface-muted focus:outline-none focus:ring-2 focus:ring-primary-500"
            >
              <X className="h-4 w-4" />
              {t('overlay.cancel')}
            </Button>
          </div>
        </div>
      </div>

      <style>{`
        @keyframes cropcare-scan {
          0% { transform: translateY(0); opacity: .35; }
          50% { opacity: 1; }
          100% { transform: translateY(250px); opacity: .35; }
        }
        .scan-line {
          animation: cropcare-scan 2.8s ease-in-out infinite alternate;
        }
        @media (prefers-reduced-motion: reduce) {
          .scan-line { animation: none; }
        }
      `}</style>
    </div>
  )
}
