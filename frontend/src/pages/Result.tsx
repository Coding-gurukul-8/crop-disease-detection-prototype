// Rendered by BOTH /scan/result/:id (fresh scan, with router state) and /history/:id (past scan).
import { useParams, useLocation, useMatch, useNavigate } from 'react-router-dom'
import FeedbackControl from '@/components/FeedbackControl'
import PredictionDetail from '@/components/PredictionDetail'
import Button from '@/components/ui/Button'
import Card from '@/components/ui/Card'
import ErrorState from '@/components/ui/ErrorState'
import Skeleton, { SkeletonCard } from '@/components/ui/Skeleton'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import { usePrediction } from '@/hooks/usePrediction'
import { getRouterPrediction } from '@/utils/navigation'

function ResultError({ message, onRetry }: { message: string; onRetry?: () => void }) {
  useDocumentTitle(`${message} — CropCare`)
  return (
    <Card>
      <ErrorState message={message} onRetry={onRetry}>
        <Button to="/dashboard">Back to dashboard</Button>
      </ErrorState>
    </Card>
  )
}

function ResultView({ id }: { id: number }) {
  const location = useLocation()
  const navigate = useNavigate()
  const isHistoryRoute = useMatch('/history/:id') !== null
  const { prediction, loading, error, refetch } = usePrediction(id, getRouterPrediction(location.state))

  useDocumentTitle(prediction ? `${prediction.disease} (${prediction.crop}) — CropCare` : null)

  // "default" means this is the first entry in the session (e.g. a direct visit): nothing to go back to.
  const goBack = () => (location.key !== 'default' ? navigate(-1) : navigate('/history'))

  if (loading) {
    return (
      <div role="status" aria-label="Loading result" className="grid gap-6 md:grid-cols-result">
        <Skeleton className="h-64 w-full" />
        <SkeletonCard className="h-64" />
      </div>
    )
  }

  if (error || !prediction) {
    const message = error?.message ?? 'Prediction not found'
    // Retrying a 404 cannot help; other failures (network, server) can be retried.
    return <ResultError message={message} onRetry={error && error.status !== 404 ? refetch : undefined} />
  }

  return (
    <div className="space-y-6">
      <div className="no-print flex items-center justify-between gap-3">
        {isHistoryRoute ? (
          <Button variant="ghost" onClick={goBack}>
            ← Back to History
          </Button>
        ) : (
          <span />
        )}
        <Button variant="ghost" onClick={() => window.print()}>
          Print / Save as PDF
        </Button>
      </div>

      <PredictionDetail prediction={prediction} />
      <FeedbackControl key={prediction.id} predictionId={prediction.id} />

      <div className="no-print">
        <Button variant="secondary" to="/scan">
          Scan Another
        </Button>
      </div>
    </div>
  )
}

export default function Result() {
  const { id } = useParams<{ id: string }>()
  const numericId = Number(id)

  if (!Number.isInteger(numericId) || numericId < 1) return <ResultError message="Prediction not found" />
  // Keyed by id so moving between predictions never shows the previous one's state.
  return <ResultView key={numericId} id={numericId} />
}
