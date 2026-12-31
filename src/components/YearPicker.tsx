import { useBook } from '../hooks/useBook'
import { useYear } from '../hooks/useYear'
import { yearsIn } from '../lib/ledger'
import { changeSettings } from '../lib/settings'
import { Pills } from './Pills'

export function YearPicker() {
  const years = yearsIn(useBook())
  const year = useYear()
  if (years.length < 2) return null
  return <Pills legend="Year" hideLegend name="year" value={year} options={years.map((value) => ({ value, label: String(value) }))} onChange={(value) => changeSettings({ year: value })} />
}
