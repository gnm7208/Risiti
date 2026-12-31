/**
 * The digits of a number that can be seen. Since March 2026 M-PESA hides the middle of a sender's number, as in
 * 0722***000. A full number has all twelve digits in `lead` and an empty `tail`.
 */
export interface PhoneDigits {
  lead: string
  tail: string
}

const FULL = 12
/** Fewer digits than this after the country code and too many people fit. */
const ENOUGH = 5

/** "0722 111 222" or "+254722111222" becomes "254722111222". Undefined when it is not a Kenyan mobile number. */
export function parsePhone(text: string): string | undefined {
  const digits = text.replace(/\D/g, '')
  const full = digits.startsWith('0') ? `254${digits.slice(1)}` : digits.length === 9 ? `254${digits}` : digits
  return /^254[17]\d{8}$/.test(full) ? full : undefined
}

export function readDigits(text: string): PhoneDigits | undefined {
  const full = parsePhone(text)
  if (full && !/[*x•]/i.test(text)) return { lead: full, tail: '' }
  const parts = /^\+?(\d+)[*x•]+(\d*)$/i.exec(text.trim())
  if (!parts) return undefined
  const lead = parts[1].startsWith('0') ? `254${parts[1].slice(1)}` : parts[1]
  const visible = lead.length - 3 + parts[2].length
  if (!lead.startsWith('254') || visible < ENOUGH || lead.length + parts[2].length >= FULL) return undefined
  return { lead, tail: parts[2] }
}

export const isFull = (digits: PhoneDigits): boolean => digits.lead.length === FULL

/** Whether two numbers could be the same one, going by the digits that show. */
export function couldMatch(a: PhoneDigits, b: PhoneDigits): boolean {
  if (isFull(a) && !isFull(b)) return a.lead.startsWith(b.lead) && a.lead.endsWith(b.tail)
  if (isFull(b) && !isFull(a)) return couldMatch(b, a)
  return a.lead === b.lead && a.tail === b.tail
}

export const showPhone = (phone: string): string =>
  phone.replace(/^254(\d{3})(\d{3})(\d{3})$/, '0$1 $2 $3')
