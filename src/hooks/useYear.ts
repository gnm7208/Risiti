import { yearsIn } from '../lib/ledger'
import { useSettings } from '../lib/settings'
import { useBook } from './useBook'
import { useNow } from './useNow'

/** The year on screen, on every page. The newest one with payments until another is chosen. */
export function useYear(): number {
  const now = useNow()
  const { year } = useSettings()
  const years = yearsIn(useBook())
  return years.includes(year) ? year : (years[0] ?? now.getFullYear())
}
