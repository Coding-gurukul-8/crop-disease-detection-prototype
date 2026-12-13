import Button from '@/components/ui/Button'
import Tooltip from '@/components/ui/Tooltip'

/** PLACEHOLDER: social login is not built. Disabled on purpose; the tooltip explains why. */
export default function GoogleButton() {
  return (
    <div className="mt-5">
      <div className="relative mb-4 flex items-center" role="separator" aria-label="or">
        <span className="h-px flex-1 bg-line" />
        <span className="px-3 text-xs uppercase tracking-wide text-ink-subtle">or</span>
        <span className="h-px flex-1 bg-line" />
      </div>
      <div className="[&>span]:w-full">
        <Tooltip content="Coming soon" focusable>
          <Button variant="secondary" fullWidth disabled>
            Continue with Google
          </Button>
        </Tooltip>
      </div>
    </div>
  )
}
