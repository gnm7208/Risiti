import { settingsStore } from './settings'

/** index.html does the same before the first paint. Keep the two in step. */
export function applyTheme() {
  const { theme } = settingsStore.get()
  const dark = theme === 'dark' || (theme === 'system' && matchMedia('(prefers-color-scheme: dark)').matches)
  document.documentElement.dataset.theme = dark ? 'dark' : 'light'
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#12141c' : '#eef0f3')
}
