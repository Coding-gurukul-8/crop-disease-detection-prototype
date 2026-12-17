import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import Button from '@/components/ui/Button'
import Card from '@/components/ui/Card'
import EmptyState from '@/components/ui/EmptyState'
import ErrorState from '@/components/ui/ErrorState'
import { SkeletonCard } from '@/components/ui/Skeleton'
import { aboutDataset, aboutLimitations, aboutModel, aboutProject, hasPlaceholders, type AboutSection } from '@/content/aboutContent'
import { useFetch } from '@/hooks/useFetch'
import { fetchDiseases } from '@/services/api'
import { groupByCrop } from '@/utils/diseases'

function TextSection({ title, paragraphs, bullets }: AboutSection) {
  return (
    <section className="space-y-2">
      <h2 className="text-lg font-semibold">{title}</h2>
      {paragraphs?.map((text) => (
        <p key={text} className="text-ink-muted">{text}</p>
      ))}
      {bullets && (
        <ul className="list-disc space-y-1 break-words pl-5 text-ink-muted">
          {bullets.map((text) => (
            <li key={text}>{text}</li>
          ))}
        </ul>
      )}
    </section>
  )
}

function SupportedList() {
  const { state, reload } = useFetch(fetchDiseases)

  if (state.status === 'loading') {
    return (
      <div role="status" aria-label="Loading supported crops" className="grid gap-4 sm:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <SkeletonCard key={i} className="h-32" />
        ))}
      </div>
    )
  }
  if (state.status === 'error') return <ErrorState message={state.message} onRetry={reload} />
  if (state.data.length === 0) {
    return <EmptyState title="No supported crops listed yet" action={<Button variant="secondary" onClick={reload}>Refresh</Button>} />
  }

  return (
    <div className="grid gap-4 sm:grid-cols-3">
      {groupByCrop(state.data).map(([crop, items]) => (
        <Card key={crop}>
          <h3 className="font-semibold">{crop}</h3>
          <ul className="mt-2 space-y-2 text-sm text-ink-muted">
            {items.map((item) => (
              <li key={item.id} className="flex flex-wrap items-center gap-2">
                {item.disease}
                {item.is_healthy && (
                  <span className="rounded-full bg-primary-100 dark:bg-primary-500/20 px-2 py-0.5 text-xs font-medium text-primary-800 dark:text-primary-200">Healthy</span>
                )}
              </li>
            ))}
          </ul>
        </Card>
      ))}
    </div>
  )
}

/** Public page (PublicLayout): works logged in and logged out. */
export default function About() {
  useDocumentTitle('About — CropCare')
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <h1 className="text-2xl font-bold">About CropCare</h1>
      {hasPlaceholders && (
        <p role="note" className="rounded-lg border border-warning-500 bg-warning-50 dark:bg-warning-500/15 px-4 py-3 text-sm font-medium text-warning-700 dark:text-warning-500">
          Prototype — figures will be updated after model training
        </p>
      )}
      <TextSection {...aboutProject} />
      <TextSection {...aboutDataset} />
      <TextSection {...aboutModel} />
      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Supported Crops &amp; Diseases</h2>
        <SupportedList />
        <Button to="/library" variant="secondary">Explore the Disease Library</Button>
      </section>
      <TextSection {...aboutLimitations} />
      <section className="space-y-2">
        <h2 className="text-lg font-semibold">Need help?</h2>
        <p className="text-ink-muted">Find answers, photo tips and a contact form in the Help Center.</p>
        <Button to="/help" variant="secondary">
          Go to Help Center
        </Button>
      </section>
    </div>
  )
}
