import { useSyncExternalStore } from 'react'

export interface Store<T> {
  use: () => T
  get: () => T
  /** Returns false when the browser refused to store it. The change still counts until the page closes. */
  update: (change: (current: T) => T) => boolean
}

const read = (key: string): string | null => {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

/** One localStorage key, shared by every component and kept in step between tabs. */
export function createStore<T>(key: string, parse: (raw: string | null) => T): Store<T> {
  let current = parse(read(key))
  let unsaved = false
  const listeners = new Set<() => void>()
  const notify = () => listeners.forEach((listener) => listener())

  window.addEventListener('storage', (event) => {
    if (event.key !== key && event.key !== null) return
    current = parse(read(key))
    notify()
  })

  return {
    use: () =>
      useSyncExternalStore(
        (listener) => {
          listeners.add(listener)
          return () => listeners.delete(listener)
        },
        () => current,
      ),
    get: () => current,
    update(change) {
      // Another tab may have saved since this one last read, unless this one holds changes it could not save.
      const latest = unsaved ? null : read(key)
      current = change(latest === null ? current : parse(latest))
      try {
        localStorage.setItem(key, JSON.stringify(current))
        unsaved = false
      } catch {
        unsaved = true
      }
      notify()
      return !unsaved
    },
  }
}
