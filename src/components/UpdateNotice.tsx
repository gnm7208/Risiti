import { useOffline } from '../lib/offline'
import { Button } from './Button'

export function UpdateNotice() {
  if (useOffline() !== 'updated') return null
  return (
    // On a phone the menu is stuck to the bottom too, so this sits on top of it.
    <div role="status" className="enter sticky bottom-0 z-5 border-t border-line bg-surface px-5 py-3 max-sm:[body:has(nav.sticky)_&]:bottom-[calc(3.5625rem+env(safe-area-inset-bottom))]">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-3">
        <p className="font-medium">A new version of Risiti is ready.</p>
        <Button onClick={() => window.location.reload()}>Reload</Button>
      </div>
    </div>
  )
}
