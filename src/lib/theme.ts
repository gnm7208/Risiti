import { settingsStore } from './settings'

/** index.html does the same before the first paint. Keep the two in step. */
export function applyTheme() {
  const { theme, look } = settingsStore.get()
  const dark = theme === 'dark' || (theme === 'system' && matchMedia('(prefers-color-scheme: dark)').matches)
  const paper = look === 'carbon' ? { light: '#fad7df', dark: '#2b1620' } : { light: '#eef0f3', dark: '#12141c' }
  document.documentElement.dataset.look = look
  document.documentElement.dataset.theme = dark ? 'dark' : 'light'
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', paper[dark ? 'dark' : 'light'])
}
