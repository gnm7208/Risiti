import { useSyncExternalStore } from 'react'

interface InstallPrompt extends Event {
  prompt: () => Promise<unknown>
}

type State = 'installed' | 'ready' | 'ios' | 'manual'

let prompt: InstallPrompt | undefined
let installed = false
const listeners = new Set<() => void>()
const notify = () => listeners.forEach((listener) => listener())

window.addEventListener('beforeinstallprompt', (event) => {
  event.preventDefault()
  prompt = event as InstallPrompt
  notify()
})
window.addEventListener('appinstalled', () => {
  installed = true
  prompt = undefined
  notify()
})

function state(): State {
  if (installed || window.matchMedia?.('(display-mode: standalone)').matches) return 'installed'
  if (prompt) return 'ready'
  // Newer iPads call themselves Macs, but no Mac has a touch screen.
  const { userAgent, maxTouchPoints } = navigator
  return /iPhone|iPad/.test(userAgent) || (/Macintosh/.test(userAgent) && maxTouchPoints > 1) ? 'ios' : 'manual'
}

export const useInstallState = (): State =>
  useSyncExternalStore((listener) => {
    listeners.add(listener)
    return () => listeners.delete(listener)
  }, state)

export async function install() {
  const event = prompt
  // The browser lets each prompt be shown once.
  prompt = undefined
  await event?.prompt()
  notify()
}
