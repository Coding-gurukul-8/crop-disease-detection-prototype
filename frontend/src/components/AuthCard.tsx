import type { ReactNode } from 'react'
import Card from '@/components/ui/Card'
import Logo from '@/components/brand/Logo'

interface AuthCardProps {
  title: string
  children: ReactNode
}

/** Centered card layout shared by Login and Signup. Renders no navbar. */
export default function AuthCard({ title, children }: AuthCardProps) {
  return (
    <main className="flex flex-1 items-center justify-center bg-surface-muted px-4 py-8">
      <div className="w-full max-w-md">
        <div className="mb-6 flex flex-col items-center text-center">
          <Logo size="lg" />
          <p className="mt-2 text-sm text-ink-muted">Spot crop diseases early and protect your harvest.</p>
        </div>
        <Card className="p-6 sm:p-8">
          <h1 className="mb-5 text-2xl font-bold">{title}</h1>
          {children}
        </Card>
      </div>
    </main>
  )
}
