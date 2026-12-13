import type { ReactNode } from 'react'
import Footer from '@/components/Footer'
import PageTransition from '@/components/motion/PageTransition'
import Navbar from '@/components/Navbar'
import ProductTour from '@/components/tour/ProductTour'

interface LayoutProps {
  /** Defaults to the authenticated Navbar; PublicLayout swaps it for the logged-out bar. */
  header?: ReactNode
  /** Defaults to the compact footer; PublicLayout passes the full one for logged-out visitors. */
  footer?: ReactNode
}

/**
 * Shared page frame: header + centered content + footer. Nested INSIDE ProtectedRoute so pages
 * never render their own navbar or <main>:  ProtectedRoute -> Layout -> page.
 */
export default function Layout({ header = <Navbar />, footer = <Footer variant="compact" /> }: LayoutProps) {
  return (
    <div className="flex flex-1 flex-col bg-surface-muted">
      {header}
      {/* Reserved for the offline banner and status messages (P51). */}
      <div data-slot="status-bar" />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6">
        <PageTransition />
      </main>
      {footer}
      <ProductTour />
    </div>
  )
}
