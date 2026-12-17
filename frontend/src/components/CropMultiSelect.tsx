import Button from '@/components/ui/Button'
import EmptyState from '@/components/ui/EmptyState'
import ErrorState from '@/components/ui/ErrorState'
import Spinner from '@/components/ui/Spinner'
import { useFetch } from '@/hooks/useFetch'
import { fetchDiseases } from '@/services/api'
import { groupByCrop } from '@/utils/diseases'

interface CropMultiSelectProps {
  selected: string[]
  onChange: (crops: string[]) => void
}

/** Tag-style picker; the only choices are the crops listed by GET /diseases (no free text). */
export default function CropMultiSelect({ selected, onChange }: CropMultiSelectProps) {
  const { state, reload } = useFetch(fetchDiseases)
  const available = state.status === 'success' ? groupByCrop(state.data).map(([crop]) => crop).filter((c) => !selected.includes(c)) : []

  return (
    <fieldset className="space-y-2">
      <legend className="mb-1 text-sm font-medium text-ink-muted">Preferred crops</legend>
      <div className="flex flex-wrap gap-2">
        {selected.length === 0 && <p className="text-sm text-ink-muted">None selected</p>}
        {selected.map((crop) => (
          <Button key={crop} size="sm" ariaLabel={`Remove ${crop}`} onClick={() => onChange(selected.filter((c) => c !== crop))}>
            {crop} <span aria-hidden="true" className="ml-2">×</span>
          </Button>
        ))}
      </div>
      {state.status === 'loading' && <Spinner size="sm" />}
      {state.status === 'error' && <ErrorState message={state.message} onRetry={reload} />}
      {state.status === 'success' && state.data.length === 0 && <EmptyState title="No crops available yet" />}
      <div className="flex flex-wrap gap-2">
        {available.map((crop) => (
          <Button key={crop} variant="secondary" size="sm" ariaLabel={`Add ${crop}`} onClick={() => onChange([...selected, crop])}>
            + {crop}
          </Button>
        ))}
      </div>
    </fieldset>
  )
}
