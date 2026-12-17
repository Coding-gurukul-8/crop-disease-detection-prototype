import LeafPattern from '@/components/brand/LeafPattern'
import { NotFoundField } from '@/components/illustrations'
import Button from '@/components/ui/Button'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'

export default function NotFound() {
  useDocumentTitle('Page not found — CropCare')
  return (
    <main className="relative flex flex-1 flex-col items-center justify-center gap-4 p-6 text-center">
      <LeafPattern />
      <NotFoundField className="h-40 w-52" />
      <h1 className="text-2xl font-bold">Page not found</h1>
      <p className="text-ink-muted">The page you are looking for does not exist.</p>
      <Button to="/">Go to home</Button>
    </main>
  )
}
