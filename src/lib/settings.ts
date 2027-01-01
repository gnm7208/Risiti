import { parsePin } from './book'
import { isDay } from './dates'
import { isRecord, parseJson } from './json'
import { createStore } from './store'

export type Theme = 'system' | 'light' | 'dark'
/** The app's own look, or the second one in looks.css. */
export type Look = 'classic' | 'carbon'
export type Language = 'en' | 'sw'

export interface Settings {
  theme: Theme
  look: Look
  /** Written in the messages, so suppliers know whose invoice to make. */
  businessName: string
  /** The owner's own KRA PIN, which suppliers put on the invoice. */
  pin: string
  language: Language
  /** The year on screen. 0 for the newest one with payments. */
  year: number
  /** The day a backup was last saved. Empty for never. */
  backedUp: string
}

export const defaultSettings: Settings = { theme: 'system', look: 'classic', businessName: '', pin: '', language: 'en', year: 0, backedUp: '' }

const short = (value: unknown, length: number) => (typeof value === 'string' ? value.slice(0, length) : '')

export function cleanSettings(value: unknown): Settings {
  const { theme, look, businessName, pin, language, year, backedUp } = isRecord(value) ? value : {}
  return {
    theme: theme === 'light' || theme === 'dark' ? theme : 'system',
    look: look === 'carbon' ? look : 'classic',
    businessName: short(businessName, 60),
    pin: parsePin(short(pin, 20)) ?? '',
    language: language === 'sw' ? 'sw' : 'en',
    year: Number.isInteger(year) ? (year as number) : 0,
    backedUp: isDay(backedUp) ? backedUp : '',
  }
}

export const settingsStore = createStore('risiti.settings', (raw) => cleanSettings(parseJson(raw)))
export const useSettings = settingsStore.use
export const changeSettings = (change: Partial<Settings>): boolean =>
  settingsStore.update((settings) => ({ ...settings, ...change }))
