import { Component, type ReactNode } from 'react'
import Button from '@/components/ui/Button'

/** Last line of defence: a render error shows this screen instead of a blank page. */
export default class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  render() {
    if (!this.state.failed) return this.props.children
    return (
      <main role="alert" className="flex min-h-screen flex-col items-center justify-center gap-4 px-4 text-center">
        <h1 className="text-2xl font-bold">Something went wrong</h1>
        <p className="text-ink-muted">Reload the page to try again.</p>
        <Button onClick={() => window.location.reload()}>Reload</Button>
      </main>
    )
  }
}
