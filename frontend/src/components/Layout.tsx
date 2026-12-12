import type { ReactNode } from 'react'
import { Outlet } from 'react-router-dom'
import Navbar from '@/components/Navbar'

interface LayoutProps {
  /** Defaults to the authenticated Navbar; PublicLayout swaps it for the logged-out bar. */
  header?: ReactNode
}

/**
 * Shared page frame: header + centered content. Nested INSIDE ProtectedRoute so pages never
 * render their own navbar or <main>:  ProtectedRoute -> Layout -> page.
 */
export default function Layout({ header = <Navbar /> }: LayoutProps) {
  return (
    <div className="min-h-screen bg-neutral-50">
      {header}
      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
        <Outlet />
      </main>
    </div>
  )
}
