import Modal from '@/components/ui/Modal'
import Kbd from '@/components/ui/Kbd'

interface Props {
  open: boolean
  onClose: () => void
}

const shortcuts = [
  { keys: ['Ctrl', 'K'], label: 'Open command palette' },
  { keys: ['/'], label: 'Open command palette' },
  { keys: ['G', 'D'], label: 'Go to Dashboard' },
  { keys: ['G', 'S'], label: 'Go to Scan' },
  { keys: ['G', 'H'], label: 'Go to History' },
  { keys: ['N'], label: 'New scan' },
  { keys: ['T'], label: 'Toggle theme' },
  { keys: ['?'], label: 'Show shortcuts' },
  { keys: ['Esc'], label: 'Close dialog' },
]

export default function ShortcutsSheet({ open, onClose }: Props) {
  return (
    <Modal open={open} onClose={onClose} title="Keyboard shortcuts">
      <div className="divide-y divide-line">
        {shortcuts.map((item) => (
          <div key={item.label} className="flex items-center justify-between gap-4 py-3">
            <span className="text-sm text-ink">{item.label}</span>
            <span className="flex gap-1">
              {item.keys.map((key) => <Kbd key={key}>{key}</Kbd>)}
            </span>
          </div>
        ))}
      </div>
      <p className="mt-4 text-xs text-ink-muted">
        On Mac, use Command instead of Ctrl. Shortcuts are paused while typing.
      </p>
    </Modal>
  )
}
