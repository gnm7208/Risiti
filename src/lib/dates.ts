/** Days are "2026-03-24", in the phone's own time zone, so plain text sorts them. */
const two = (value: number) => String(value).padStart(2, '0')

export const dayKey = (date: Date): string => `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`

const asDate = (day: string) => {
  const [year, month, date] = day.split('-').map(Number)
  return new Date(year, month - 1, date)
}

export const isDay = (value: unknown): value is string =>
  typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && dayKey(asDate(value)) === value

export const daysApart = (from: string, to: string): number =>
  Math.round((asDate(to).getTime() - asDate(from).getTime()) / 86_400_000)

const show = (options: Intl.DateTimeFormatOptions) => (day: string) => asDate(day).toLocaleDateString('en-GB', options)
export const dayName = show({ day: 'numeric', month: 'short', year: 'numeric' })
export const shortDay = show({ day: 'numeric', month: 'short' })
