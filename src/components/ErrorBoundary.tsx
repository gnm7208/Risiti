import { Component, type ReactNode } from 'react'
import { Button } from './Button'

/** Shown instead of a blank page if the app breaks. The records are left alone. */
export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  render() {
    if (!this.state.failed) return this.props.children
    return (
      <main className="mx-auto max-w-xl px-5 py-16">
        <h1 className="text-4xl font-bold">Risiti stopped working</h1>
        <p className="mt-3 text-lg text-muted">Your records are still saved on this device.</p>
        <Button onClick={() => window.location.assign('/')} className="mt-8">Open the app again</Button>
      </main>
    )
  }
}
