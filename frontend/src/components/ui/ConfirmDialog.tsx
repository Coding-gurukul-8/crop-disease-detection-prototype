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
}

export default function ConfirmDialog({ open, onClose, title, message, tone = 'default', confirmLabel = 'Confirm', onConfirm }: ConfirmDialogProps) {
  const [busy, setBusy] = useState(false)
  const showToast = useToastStore((s) => s.showToast)

  const confirm = async () => {
    setBusy(true)
    try {
      await onConfirm()
      onClose()
    } catch {
      showToast({ type: 'error', message: 'That didn’t work. Please try again.' })
    } finally {
      setBusy(false)
    }
  }
  const close = () => {
    if (!busy) onClose()
  }

  return (
    <Modal open={open} onClose={close} title={title} size="sm">
      <p className="text-sm text-ink-muted">{message}</p>
      <div className="mt-5 flex justify-end gap-2">
        <Button variant="ghost" onClick={close} disabled={busy}>Cancel</Button>
        <Button loading={busy} onClick={() => void confirm()} className={tone === 'danger' ? '!bg-danger-700' : ''}>
          {confirmLabel}
        </Button>
      </div>
    </Modal>
  )
}
