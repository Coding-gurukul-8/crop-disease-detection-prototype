import { useState } from 'react'
import Button from '@/components/ui/Button'
import Modal from '@/components/ui/Modal'
import { useToastStore } from '@/store/toastStore'

interface ConfirmDialogProps {
  open: boolean
  onClose: () => void
  title: string
  message: string
  tone?: 'default' | 'danger'
  confirmLabel?: string
  onConfirm: () => Promise<void>
  requiredConfirmationText?: string
}

export default function ConfirmDialog({ open, onClose, title, message, tone = 'default', confirmLabel = 'Confirm', onConfirm, requiredConfirmationText }: ConfirmDialogProps) {
  const [busy, setBusy] = useState(false)
  const [typed, setTyped] = useState('')
  const showToast = useToastStore((s) => s.showToast)

  const confirm = async () => {
    if (requiredConfirmationText && typed !== requiredConfirmationText) return
    setBusy(true)
    try {
      await onConfirm()
      setTyped('')
      onClose()
    } catch {
      showToast({ type: 'error', message: 'That didn’t work. Please try again.' })
    } finally {
      setBusy(false)
    }
  }
  const close = () => {
    if (!busy) { setTyped(''); onClose() }
  }

  return (
    <Modal open={open} onClose={close} title={title} size="sm">
      <p className="text-sm text-ink-muted">{message}</p>
      {requiredConfirmationText && (
        <label className="mt-4 block text-sm font-medium text-ink">
          Type <span className="font-bold">{requiredConfirmationText}</span> to confirm
          <input aria-label="Type confirmation text" className="mt-2 min-h-11 w-full rounded-lg border border-line bg-surface px-3 text-ink" value={typed} onChange={(event) => setTyped(event.target.value)} />
        </label>
      )}
      <div className="mt-5 flex justify-end gap-2">
        <Button variant="ghost" onClick={close} disabled={busy}>Cancel</Button>
        <Button loading={busy} disabled={Boolean(requiredConfirmationText && typed !== requiredConfirmationText)} onClick={() => void confirm()} className={tone === 'danger' ? '!bg-danger-700' : ''}>
          {confirmLabel}
        </Button>
      </div>
    </Modal>
  )
}
