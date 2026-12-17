import { useState } from 'react'
import Button from '@/components/ui/Button'
import ConfirmDialog from '@/components/ui/ConfirmDialog'
import Drawer from '@/components/ui/Drawer'
import Modal from '@/components/ui/Modal'
import Popover from '@/components/ui/Popover'
import Tabs from '@/components/ui/Tabs'
import Tooltip from '@/components/ui/Tooltip'

export default function OverlayShowcase() {
  const [open, setOpen] = useState<'modal' | 'confirm' | 'left' | 'right' | 'bottom' | null>(null)
  const close = () => setOpen(null)
  const side = open === 'left' || open === 'bottom' ? open : 'right'

  return (
    <section className="space-y-3">
      <h2 className="text-lg font-semibold">Overlays</h2>
      <div className="flex flex-wrap gap-2">
        {(['modal', 'confirm', 'left', 'right', 'bottom'] as const).map((kind) => (
          <Button key={kind} variant="secondary" onClick={() => setOpen(kind)}>{kind}</Button>
        ))}
        <Tooltip content="Shown on hover and focus"><Button variant="ghost">Tooltip</Button></Tooltip>
        <Popover trigger="Popover" arrow>Click outside or press Escape to close.</Popover>
      </div>
      <Tabs label="Example" urlKey="tab" tabs={[{ id: 'one', label: 'One', content: 'First panel' }, { id: 'two', label: 'Two', content: 'Second panel' }]} />
      <Modal open={open === 'modal'} onClose={close} title="Modal"><Button onClick={close}>Done</Button></Modal>
      <ConfirmDialog open={open === 'confirm'} onClose={close} title="Delete item?" message="This is only a demo." tone="danger" onConfirm={() => Promise.resolve()} />
      <Drawer open={open === 'left' || open === 'right' || open === 'bottom'} onClose={close} side={side} title="Drawer">Drawer content</Drawer>
    </section>
  )
}
