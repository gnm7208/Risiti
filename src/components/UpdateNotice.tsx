import { useOffline } from '../lib/offline'
import { Button } from './Button'

export function UpdateNotice() {
  if (useOffline() !== 'updated') return null
  return (
    <div role="status" className="enter sticky bottom-0 border-t border-line bg-surface px-5 py-3">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3">
        <p className="font-medium">A new version of Risiti is ready.</p>
        <Button onClick={() => window.location.reload()}>Reload</Button>
      </div>
    </div>
  )
}
