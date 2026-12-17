import Button from '@/components/ui/Button'
import { cn } from '@/utils/cn'

export default function Switch({ label, checked, onChange }: { label: string; checked: boolean; onChange: (checked: boolean) => void }) {
  return (
    <Button variant="ghost" role="switch" ariaChecked={checked} onClick={() => onChange(!checked)} className="gap-3">
      <span aria-hidden="true" className={cn('flex h-6 w-11 rounded-pill p-0.5 transition-colors', checked ? 'bg-primary-600' : 'bg-line-strong')}>
        <span className={cn('h-5 w-5 rounded-full bg-primary-50 transition-transform', checked && 'translate-x-5')} />
      </span>
      {label}
    </Button>
  )
}
