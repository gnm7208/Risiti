import { useSyncExternalStore } from 'react'

type State = 'unavailable' | 'preparing' | 'ready' | 'updated'

let state: State = 'unavailable'
const listeners = new Set<() => void>()

function set(next: State) {
  state = next
  listeners.forEach((listener) => listener())
}

export const useOffline = (): State =>
  useSyncExternalStore((listener) => {
    listeners.add(listener)
    return () => listeners.delete(listener)
  }, () => state)

export function startOffline() {
  if (!('serviceWorker' in navigator)) return
  const worker = navigator.serviceWorker
  const wasControlled = worker.controller !== null
  set(wasControlled ? 'ready' : 'preparing')
  // The first worker makes the app work offline. Any later one brings a new version.
  worker.addEventListener('controllerchange', () => set(wasControlled || state === 'ready' ? 'updated' : 'ready'))
  window.addEventListener('load', () => {
    worker.register('/sw.js').then(
      (registration) => {
        // Registering succeeds even when the files then fail to download, as on a dropped connection.
        const installing = registration.installing
        installing?.addEventListener('statechange', () => {
          if (installing.state === 'redundant' && state === 'preparing') set('unavailable')
        })
        // An installed app can stay open for days, so look again whenever the owner comes back.
        document.addEventListener('visibilitychange', () => {
          if (document.visibilityState === 'visible') registration.update().catch(() => undefined)
        })
      },
      (error: unknown) => {
        console.warn('Offline mode is not available:', error)
        if (!wasControlled) set('unavailable')
      },
    )
  })
}
