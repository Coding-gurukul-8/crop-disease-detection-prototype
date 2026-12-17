import { useCallback, useEffect, useRef, useState } from 'react'
import { apiPostFormData } from '@/services/api'
import { useAuthStore } from '@/store/authStore'
import { useToastStore } from '@/store/toastStore'
import { useOnlineStatus } from '@/hooks/useOnlineStatus'
import {
  getOfflineScans,
  removeOfflineScan,
  updateOfflineScan,
  type OfflineScanRecord,
} from '@/services/offlineScanQueue'
import Button from '@/components/ui/Button'

export default function OfflineQueueManager() {
  const userId = useAuthStore((state) => state.user?.id)
  const isOnline = useOnlineStatus()
  const [records, setRecords] = useState<OfflineScanRecord[]>([])
  const [revision, setRevision] = useState(0)
  const busy = useRef(false)
  const mounted = useRef(false)

  const refresh = useCallback(async (id: string) => {
    const data = await getOfflineScans(id)
    if (mounted.current && String(useAuthStore.getState().user?.id) === id) {
      setRecords(data)
    }
  }, [])

  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
    }
  }, [])

  useEffect(() => {
    let cancelled = false

    const processQueue = async () => {
      if (userId === undefined || userId === null) {
        setRecords([])
        return
      }

      const id = String(userId)

      try {
        const initial = await getOfflineScans(id)
        if (cancelled) return

        setRecords(initial)

        if (!isOnline || busy.current) return

        busy.current = true

        try {
          for (const record of initial) {
            if (!navigator.onLine || cancelled) break
            if (String(useAuthStore.getState().user?.id) !== id) break
            if (record.status === 'failed') continue

            await updateOfflineScan(record.id, {
              status: 'processing',
              error: undefined,
            })

            try {
              const formData = new FormData()
              formData.append('file', record.file)

              if (record.cropHint) formData.append('crop_hint', record.cropHint)
              if (record.fieldId) formData.append('field_id', record.fieldId)

              await apiPostFormData('/predict', formData)

              if (String(useAuthStore.getState().user?.id) !== id) break

              await removeOfflineScan(record.id)
              useToastStore.getState().showToast({
                type: 'success',
                message: `${record.file.name} analyzed successfully.`,
              })
            } catch (error) {
              if (String(useAuthStore.getState().user?.id) !== id) break

              const message = error instanceof Error
                ? error.message
                : 'Analysis failed. Please retry.'

              await updateOfflineScan(record.id, {
                status: 'failed',
                error: message,
              })

              useToastStore.getState().showToast({
                type: 'error',
                message: `Could not analyze ${record.file.name}. You can retry it from the offline queue.`,
              })
            }
          }
        } finally {
          busy.current = false

          if (
            mounted.current &&
            String(useAuthStore.getState().user?.id) === id
          ) {
            setRevision((value) => value + 1)
          }
        }

        if (!cancelled && String(useAuthStore.getState().user?.id) === id) {
          await refresh(id)
        }
      } catch (error) {
        console.error('Offline scan queue:', error)
      }
    }

    void processQueue()

    return () => {
      cancelled = true
    }
  }, [userId, isOnline, revision, refresh])

  const retry = async (record: OfflineScanRecord) => {
    await updateOfflineScan(record.id, {
      status: 'pending',
      error: undefined,
    })

    useToastStore.getState().showToast({
      type: 'info',
      message: `Retrying ${record.file.name} when online.`,
    })

    setRevision((value) => value + 1)
  }

  const remove = async (record: OfflineScanRecord) => {
    await removeOfflineScan(record.id)

    if (userId !== undefined && userId !== null) {
      await refresh(String(userId))
    }

    useToastStore.getState().showToast({
      type: 'info',
      message: 'Offline scan removed.',
    })
  }

  if (!records.length) return null

  return (
    <section
      aria-label="Offline scan queue"
      className="mx-auto mb-4 w-full max-w-6xl px-4 sm:px-6"
    >
      <div className="rounded-xl border border-line bg-surface p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-semibold text-ink">
              Saved offline scans ({records.length}/10)
            </h2>
            <p className="text-sm text-ink-muted">
              {isOnline
                ? 'Waiting scans are processed automatically.'
                : 'Scans will be analyzed when your connection returns.'}
            </p>
          </div>
        </div>

        <div className="space-y-2">
          {records.map((record) => (
            <div
              key={record.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-line p-3"
            >
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-ink">
                  {record.file.name}
                </p>
                <p className="text-xs text-ink-muted">
                  {record.status === 'processing'
                    ? 'Analyzing...'
                    : record.status === 'failed'
                      ? record.error || 'Analysis failed'
                      : 'Waiting for connection'}
                </p>
              </div>

              <div className="flex items-center gap-2">
                {record.status === 'failed' && (
                  <Button variant="bare"
                    type="button"
                    onClick={() => void retry(record)}
                    className="rounded-lg bg-primary-800 px-3 py-2 text-xs font-semibold text-white"
                  >
                    Retry
                  </Button>
                )}

                <Button variant="bare"
                  type="button"
                  onClick={() => void remove(record)}
                  className="rounded-lg border border-line px-3 py-2 text-xs font-medium text-ink"
                >
                  Remove
                </Button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}