import { useState } from 'react'
import { Copy, FileText, Share2, Image as ImageIcon } from 'lucide-react'
import type { Prediction } from '@/types'
import { downloadShareCard } from '@/utils/shareCard'
import Button from '@/components/ui/Button'

interface ShareMenuProps {
  prediction: Prediction
  onToast: (message: string) => void
  onPrint: () => void
  actionClass: string
}

export default function ShareMenu({
  prediction,
  onToast,
  onPrint,
  actionClass,
}: ShareMenuProps) {
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)

  const url = `${window.location.origin}/history/${prediction.id}`

  const copyLink = async () => {
    try {
      if (!navigator.clipboard?.writeText) throw new Error('Clipboard unavailable')
      await navigator.clipboard.writeText(url)
      onToast('Result link copied successfully.')
    } catch {
      window.prompt('Copy your authenticated result link:', url)
    }
  }

  const shareResult = async () => {
    if (typeof navigator.share !== 'function') {
      await copyLink()
      return
    }

    try {
      await navigator.share({
        title: `${prediction.disease} - CropCare`,
        text: `CropCare scan result for ${prediction.crop}.`,
        url,
      })
      onToast('Share action completed.')
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') return
      onToast(`Sharing unavailable. Result link: ${url}`)
    }
  }

  const saveCard = async () => {
    if (busy) return
    setBusy(true)
    try {
      await downloadShareCard(prediction)
      onToast('PNG share card downloaded.')
    } catch (error) {
      onToast(error instanceof Error ? error.message : 'PNG creation failed.')
    } finally {
      setBusy(false)
    }
  }

  const menuItem =
    'flex w-full items-center gap-3 rounded-lg px-3 py-3 text-left text-sm text-ink hover:bg-surface-muted'

  return (
    <div className="relative">
      <Button variant="bare"
        type="button"
        className={actionClass}
        onClick={() => setOpen(value => !value)}
        ariaLabel="Share scan result"
        ariaExpanded={open}
      >
        <Share2 size={17} />
        <span className="hidden sm:inline">Share</span>
      </Button>

      {open && (
        <>
          <div
            className="fixed inset-0 z-dropdown"
            onClick={() => setOpen(false)}
            aria-hidden="true"
          />
          <div className="absolute bottom-full right-0 z-dropdown mb-3 w-72 max-w-menu rounded-xl border border-line bg-surface p-3 text-ink shadow-xl">
            <Button variant="bare" type="button" className={menuItem} onClick={() => void copyLink()}>
              <Copy size={17} /> Copy result link
            </Button>
            <Button variant="bare" type="button" className={menuItem} onClick={() => void shareResult()}>
              <Share2 size={17} /> Share result
            </Button>
            <Button variant="bare" type="button" className={menuItem} onClick={() => void saveCard()} disabled={busy}>
              <ImageIcon size={17} />
              {busy ? 'Creating PNG...' : 'Download share card (PNG)'}
            </Button>
            <Button variant="bare"
              type="button"
              className={menuItem}
              onClick={() => {
                setOpen(false)
                onPrint()
              }}
            >
              <FileText size={17} /> Download report / Save as PDF
            </Button>
            <p className="mt-2 border-t border-line px-3 pt-3 text-xs text-ink-muted">
              Only signed-in users with access to this scan can open its link.
              Public sharing is not available in this prototype.
            </p>
          </div>
        </>
      )}
    </div>
  )
}
