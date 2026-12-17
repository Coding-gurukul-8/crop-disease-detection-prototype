import { useTranslation } from 'react-i18next'
import { useAssistantStore } from '@/store/assistantStore'
import { useAuthStore } from '@/store/authStore'
import { useEffect, useState } from 'react'
import { useParams, useLocation, useMatch, useNavigate } from 'react-router-dom'
import {
  ScanLine, Bookmark, Printer, MessageCircle,
  Trash2, ArrowLeft,
} from 'lucide-react'
import FeedbackControl from '@/components/FeedbackControl'
import PredictionDetail from '@/components/PredictionDetail'
import ScanOrganizer from '@/components/result/ScanOrganizer'
import PredictionFieldLink from '@/components/fields/PredictionFieldLink'
import ReportView from '@/components/result/ReportView'
import ShareMenu from '@/components/result/ShareMenu'
import { fetchHistory, deletePrediction, fetchDiseases } from '@/services/api'
import Button from '@/components/ui/Button'
import Card from '@/components/ui/Card'
import ErrorState from '@/components/ui/ErrorState'
import Skeleton, { SkeletonCard } from '@/components/ui/Skeleton'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import { usePrediction } from '@/hooks/usePrediction'
import { useAuth } from '@/hooks/useAuth'
import { getRouterPrediction } from '@/utils/navigation'

function ResultError({ message, onRetry }: { message: string; onRetry?: () => void }) {
  const { t } = useTranslation('result')
  useDocumentTitle(`${message} - CropCare`)
  return (
    <Card>
      <ErrorState message={message} onRetry={onRetry}>
        <Button to="/dashboard">{t("backDashboard")}</Button>
      </ErrorState>
    </Card>
  )
}

function PreviousScanCompare({ prediction }: { prediction: import('@/types').Prediction }) {
  const { t } = useTranslation("result");
  const [previousId, setPreviousId] = useState<number | null>(null)

  useEffect(() => {
    let active = true
    fetchHistory({
      page: 1,
      page_size: 50,
      crop: prediction.crop,
      sort_by: 'created_at',
      sort_order: 'desc',
    }).then((result) => {
      const previous = result.items.find((item) => item.id !== prediction.id)
      if (active) setPreviousId(previous?.id ?? null)
    }).catch(() => {
      if (active) setPreviousId(null)
    })
    return () => { active = false }
  }, [prediction.id, prediction.crop])

  if (previousId === null) return null

  return (
    <div className="no-print rounded-xl border border-line bg-surface p-4">
      <p className="mb-2 text-sm text-ink-muted">{t("compare.prompt")}</p>
      <Button variant="secondary" to={`/compare?a=${previousId}&b=${prediction.id}`}>
        Compare with previous scan of this crop
      </Button>
    </div>
  )
}

function LearnDiseaseLink({ prediction }: { prediction: import('@/types').Prediction }) {
  const [diseaseId, setDiseaseId] = useState<number | null>(null)

  useEffect(() => {
    let active = true
    fetchDiseases()
      .then((diseases) => {
        const match = diseases.find((disease) =>
          disease.crop.toLowerCase() === prediction.crop.toLowerCase() &&
          disease.disease.toLowerCase() === prediction.disease.toLowerCase()
        )
        if (active) setDiseaseId(match?.id ?? null)
      })
      .catch(() => {
        if (active) setDiseaseId(null)
      })

    return () => { active = false }
  }, [prediction.crop, prediction.disease])

  if (diseaseId === null) return null

  return (
    <div className="no-print">
      <Button to={`/library/${diseaseId}`} variant="secondary">
        Learn more about this disease
      </Button>
    </div>
  )
}

function ResultView({ id }: { id: number }) {
  const { t } = useTranslation("result");
  const location = useLocation()
  const navigate = useNavigate()
  const isHistoryRoute = useMatch('/history/:id') !== null
  const { user } = useAuth()
  const { prediction, loading, error, refetch } = usePrediction(id, getRouterPrediction(location.state))
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)
  const [shareMessage, setShareMessage] = useState('')

  const handleDelete = async () => {
    if (deleting) return
    const confirmed = window.confirm(t("confirmDelete"))
    if (!confirmed) return
    setDeleting(true)
    setDeleteError(null)
    try {
      await deletePrediction(id)
      navigate('/history', { replace: true })
    } catch (caught) {
      setDeleteError(caught instanceof Error ? caught.message : t('deleteFailed'))
      setDeleting(false)
    }
  }

  const handlePrint = () => {
    window.print()
  }

  useDocumentTitle(prediction ? `${prediction.disease} (${prediction.crop}) - CropCare` : null)
  const goBack = () => location.key !== 'default' ? navigate(-1) : navigate('/history')

  if (loading) {
    return <div role="status" aria-label={t("loading")} className="grid gap-6 md:grid-cols-result"><Skeleton className="h-64 w-full" /><SkeletonCard className="h-64" /></div>
  }

  if (error || !prediction) {
    const message = error?.message ?? t('notFound')
    return <ResultError message={message} onRetry={error && error.status !== 404 ? refetch : undefined} />
  }

  const actionClass = 'flex min-h-11 items-center justify-center gap-2 rounded-lg border border-line px-3 py-2 text-sm font-medium text-ink-muted transition hover:bg-surface-muted focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary-500'

  return (
    <div className="space-y-6 pb-20">
      <div className="no-print flex items-center justify-between gap-3">
        {isHistoryRoute ? (
          <Button variant="ghost" onClick={goBack}><ArrowLeft size={16} /> Back to History</Button>
        ) : <span />}
        <Button variant="secondary" disabled={deleting} onClick={() => void handleDelete()}>
          <Trash2 size={16} /> {deleting ? t('deleting') : t('deleteScan')}
        </Button>
      </div>

      {deleteError && <ErrorState message={deleteError} />}
      <PredictionDetail prediction={prediction} />
      <ScanOrganizer key={`organizer-${prediction.id}`} prediction={prediction} />
      <PredictionFieldLink prediction={prediction} />
      <LearnDiseaseLink prediction={prediction} />
      <PreviousScanCompare prediction={prediction} />

      <FeedbackControl key={`feedback-${prediction.id}`} predictionId={prediction.id} />

      {shareMessage && (
        <p role="status" aria-live="polite" className="no-print text-center text-sm text-ink-muted">
          {shareMessage}
        </p>
      )}

      <ReportView
        prediction={prediction}
        userName={user?.name || user?.email || t('defaultUser')}
      />

      <nav aria-label={t("actions")} className="no-print fixed inset-x-0 bottom-0 z-bar border-t border-line bg-surface/95 p-2 shadow-lg backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-around gap-1">
          <Button to="/scan" size="sm" className="!min-w-0 !px-3">
            <ScanLine size={17} /><span className="hidden sm:inline">{t("scanAnother")}</span><span className="sm:hidden">{t("scan")}</span>
          </Button>
          <Button variant="bare" type="button" className={actionClass} onClick={handlePrint} ariaLabel={t("savePrint")}>
            <Bookmark size={17} /><span className="hidden sm:inline">{t("savePrint")}</span>
          </Button>
          <ShareMenu
            prediction={prediction}
            onToast={setShareMessage}
            onPrint={handlePrint}
            actionClass={actionClass}
          />
          <Button variant="bare" type="button" className={actionClass} onClick={handlePrint} ariaLabel={t("print")}>
            <Printer size={17} /><span className="hidden sm:inline">{t("print")}</span>
          </Button>
          <Button variant="bare" type="button" className={actionClass} onClick={() => useAssistantStore.getState().openAssistant(String(useAuthStore.getState().user?.id ?? ''), prediction)} ariaLabel={t("askAgriBot")}>
            <MessageCircle size={17} /><span className="hidden sm:inline">{t("askAgriBot")}</span>
          </Button>
        </div>
      </nav>
    </div>
  )
}

export default function Result() {
  const { id } = useParams<{ id: string }>()
  const numericId = Number(id)
  if (!Number.isInteger(numericId) || numericId < 1) return <ResultError message="Prediction not found" />
  return <ResultView key={numericId} id={numericId} />
}
