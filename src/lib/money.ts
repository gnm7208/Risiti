/** Money is kept in whole cents, never fractions of a shilling. */
export function ksh(cents: number): string {
  const amount = Math.abs(cents) / 100
  const text = amount.toLocaleString('en-KE', {
    minimumFractionDigits: Number.isInteger(amount) ? 0 : 2,
    maximumFractionDigits: 2,
  })
  return `${cents < 0 ? '−' : ''}KSh ${text}`
}

/** "12,500", "KSh 12500.50" and "12 500" all work. Undefined when it is not an amount of money. */
export function parseMoney(text: string): number | undefined {
  const digits = text.replace(/^\s*(ksh|kes)\.?/i, '').replace(/[,\s]/g, '')
  if (!/^\d{1,9}(\.\d{1,2})?$/.test(digits)) return undefined
  return Math.round(Number(digits) * 100)
}

/** How an amount looks in a box where someone can change it. */
export const moneyInput = (cents: number): string => (cents ? String(cents / 100) : '')
