import type { Payment } from './book'
import { dayName } from './dates'
import { ksh } from './money'
import type { Settings } from './settings'

const oldestFirst = (payments: Payment[]) => [...payments].sort((a, b) => a.day.localeCompare(b.day))

/** Ask a supplier for the invoices that are missing. The buyer's PIN has to be on them. */
export function askFor(payments: Payment[], settings: Settings): string {
  const sw = settings.language === 'sw'
  const list = oldestFirst(payments).map(({ day, amount, code }) => `• ${dayName(day)}: ${ksh(amount)}${code ? ` (M-PESA ${code})` : ''}`)
  const name = settings.businessName.trim()
  const lines = sw
    ? [
        `Habari. Tafadhali tunaomba ankara ya eTIMS kwa ${payments.length === 1 ? 'malipo haya' : 'kila moja ya malipo haya'}:`,
        ...list,
        ...(name ? [`Jina la mnunuzi: ${name}`] : []),
        ...(settings.pin ? [`KRA PIN ya mnunuzi: ${settings.pin}`] : []),
        'Tunaihitaji kwa hesabu zetu za kodi. Asante.',
      ]
    : [
        `Hello. Please send us an eTIMS invoice for ${payments.length === 1 ? 'this payment' : 'each of these payments'}:`,
        ...list,
        ...(name ? [`Buyer: ${name}`] : []),
        ...(settings.pin ? [`Buyer's KRA PIN: ${settings.pin}`] : []),
        'We need it for our tax return. Thank you.',
      ]
  return lines.join('\n')
}

/** These open the phone's own app with the text filled in. Nothing is sent until the owner sends it. */
export const whatsAppLink = (text: string, phone = ''): string => `https://wa.me/${phone}?text=${encodeURIComponent(text)}`
export const smsLink = (phone: string, text: string): string => `sms:${phone ? `+${phone}` : ''}?body=${encodeURIComponent(text)}`
