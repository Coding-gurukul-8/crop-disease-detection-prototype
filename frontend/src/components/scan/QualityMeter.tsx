import { useTranslation } from 'react-i18next'
import type { ImageQuality } from '@/utils/imageQuality'

export default function QualityMeter({ quality }: { quality: ImageQuality | null }) {
  const { t } = useTranslation('scan')
  if (!quality) {
    return <p className="text-sm text-ink-muted">{t('quality.checking')}</p>
  }

  return (
    <section
      aria-live="polite"
      className="rounded-xl border border-line bg-surface-secondary p-4"
    >
      <div className="flex items-center justify-between gap-3">
        <h3 className="font-semibold text-ink">{t('quality.title')}</h3>
        <span className={`rounded-full px-3 py-1 text-xs font-semibold ${
          quality.warnings.length ? 'bg-warning-50 text-warning-800 dark:bg-warning-800/40 dark:text-warning-300' :
          'bg-primary-100 text-primary-800 dark:bg-primary-900/40 dark:text-primary-200'
        }`}>
          {quality.warnings.length ? t('quality.suggestions') : t('quality.good')}
        </span>
      </div>

      <p className="mt-2 text-xs text-ink-muted">
        {quality.width} × {quality.height}px · Brightness {Math.round(quality.brightness)}/255
      </p>

      {quality.warnings.length > 0 ? (
        <ul className="mt-3 space-y-2 text-sm text-ink">
          {quality.warnings.map((warning) => (
            <li key={warning} className="flex gap-2">
              <span aria-hidden="true">ⓘ</span>
              {warning}
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-3 text-sm text-ink-muted">
          {t('quality.noIssues')}
        </p>
      )}

      <p className="mt-2 text-xs text-ink-muted">
        {t('quality.disclaimer')}
      </p>
    </section>
  )
}
