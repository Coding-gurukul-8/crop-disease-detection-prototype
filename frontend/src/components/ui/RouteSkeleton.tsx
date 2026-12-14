import type { ReactNode } from 'react'

export type SkeletonVariant =
  | 'landing'
  | 'dashboard'
  | 'form'
  | 'table'
  | 'detail'
  | 'default'

interface RouteSkeletonProps {
  variant?: SkeletonVariant
}

function SkeletonBlock({ className = '' }: { className?: string }) {
  return (
    <div
      className={`animate-pulse rounded-xl bg-gray-200/80 dark:bg-gray-700/60 ${className}`}
    />
  )
}

export default function RouteSkeleton({
  variant = 'default',
}: RouteSkeletonProps) {
  if (variant === 'landing') {
    return (
      <main
        role="status"
        aria-label="Loading page"
        aria-busy="true"
        className="min-h-[60vh] w-full"
      >
        <div className="mx-auto grid max-w-7xl gap-10 px-5 py-16 md:grid-cols-2 md:items-center">
          <div className="space-y-5">
            <SkeletonBlock className="h-5 w-32" />
            <SkeletonBlock className="h-12 w-full max-w-xl" />
            <SkeletonBlock className="h-12 w-4/5 max-w-lg" />
            <SkeletonBlock className="h-4 w-full max-w-md" />
            <SkeletonBlock className="h-4 w-3/4 max-w-md" />
            <SkeletonBlock className="h-12 w-40" />
          </div>
          <SkeletonBlock className="min-h-64 w-full rounded-3xl" />
        </div>
        <span className="sr-only">Loading page content…</span>
      </main>
    )
  }

  if (variant === 'form') {
    return (
      <main
        role="status"
        aria-label="Loading form"
        aria-busy="true"
        className="mx-auto w-full max-w-4xl space-y-6 px-5 py-10"
      >
        <SkeletonBlock className="h-8 w-56" />
        <SkeletonBlock className="h-4 w-80 max-w-full" />
        <div className="space-y-4 rounded-2xl border border-gray-200 p-6 dark:border-gray-700">
          <SkeletonBlock className="h-5 w-40" />
          <SkeletonBlock className="h-12 w-full" />
          <SkeletonBlock className="h-12 w-full" />
          <SkeletonBlock className="h-32 w-full" />
          <SkeletonBlock className="h-11 w-36" />
        </div>
        <span className="sr-only">Loading form…</span>
      </main>
    )
  }

  if (variant === 'table') {
    return (
      <main
        role="status"
        aria-label="Loading list"
        aria-busy="true"
        className="mx-auto w-full max-w-7xl space-y-6 px-5 py-8"
      >
        <SkeletonBlock className="h-8 w-56" />
        <SkeletonBlock className="h-4 w-72 max-w-full" />
        <SkeletonBlock className="h-12 w-full" />
        {Array.from({ length: 6 }, (_, index) => (
          <SkeletonBlock key={index} className="h-16 w-full" />
        ))}
        <span className="sr-only">Loading list…</span>
      </main>
    )
  }

  if (variant === 'detail') {
    return (
      <main
        role="status"
        aria-label="Loading details"
        aria-busy="true"
        className="mx-auto w-full max-w-7xl space-y-6 px-5 py-8"
      >
        <SkeletonBlock className="h-8 w-64" />
        <div className="grid gap-6 md:grid-cols-2">
          <SkeletonBlock className="min-h-64 w-full rounded-2xl" />
          <div className="space-y-4">
            <SkeletonBlock className="h-7 w-3/4" />
            <SkeletonBlock className="h-4 w-full" />
            <SkeletonBlock className="h-4 w-5/6" />
            <SkeletonBlock className="h-24 w-full" />
          </div>
        </div>
        <span className="sr-only">Loading details…</span>
      </main>
    )
  }

  return (
    <main
      role="status"
      aria-label="Loading page"
      aria-busy="true"
      className="mx-auto w-full max-w-7xl space-y-6 px-5 py-8"
    >
      <SkeletonBlock className="h-8 w-56" />
      <SkeletonBlock className="h-4 w-72 max-w-full" />
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 3 }, (_, index) => (
          <SkeletonBlock key={index} className="h-40 w-full rounded-2xl" />
        ))}
      </div>
      <SkeletonBlock className="h-48 w-full rounded-2xl" />
      <span className="sr-only">Loading page content…</span>
    </main>
  )
}

export function PageSuspense({
  children,
  variant = 'default',
}: {
  children: ReactNode
  variant?: SkeletonVariant
}) {
  const Fallback = <RouteSkeleton variant={variant} />

  return (
    <div className="min-h-[50vh] w-full">
      {/*
        Suspense is scoped to each route so the existing Layout and
        Framer Motion page-transition components remain mounted.
      */}
      <RouteSuspenseBoundary fallback={Fallback}>
        {children}
      </RouteSuspenseBoundary>
    </div>
  )
}

import { Suspense } from 'react'

function RouteSuspenseBoundary({
  children,
  fallback,
}: {
  children: ReactNode
  fallback: ReactNode
}) {
  return <Suspense fallback={fallback}>{children}</Suspense>
}
