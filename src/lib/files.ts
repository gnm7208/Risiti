import { cleanBook, EXEMPT, type Book, type Exempt } from './book'
import { isRecord, parseJson } from './json'
import type { Account, State } from './ledger'
import { cleanSettings, type Settings } from './settings'

export interface Backup {
  book: Book
  settings: Settings
}

export const createBackup = (data: Backup, now: Date): string =>
  JSON.stringify({ app: 'risiti', kind: 'backup', version: 1, savedAt: now.toISOString(), ...data })

/** Undefined when the file is not a Risiti backup. */
export function readBackup(text: string): Backup | undefined {
  const data = parseJson(text)
  if (!isRecord(data) || data.app !== 'risiti' || data.kind !== 'backup' || data.version !== 1 || !isRecord(data.book)) return undefined
  return { book: cleanBook(data.book), settings: cleanSettings(data.settings) }
}

/** Quote a cell, and stop a spreadsheet from running a name that starts like a formula. */
const cell = (value: string | number): string => {
  const text = typeof value === 'string' && /^[=+\-@\t]/.test(value) ? `'${value}` : String(value)
  return /[",\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text
}

const HEADING = ['Date', 'Supplier', 'Supplier PIN', 'Amount (KSh)', 'M-PESA code', 'Note', 'eTIMS invoice', 'Invoice number', 'Asked on']

const STATE: Record<Exclude<State, 'exempt'>, string> = {
  unsorted: 'Not sorted yet', missing: 'Missing', asked: 'Missing, asked for', have: 'Yes', out: 'Not a business cost',
}

/** Every payment of the accounts given as a spreadsheet, oldest first. */
export function paymentsCsv(accounts: Account[]): string {
  const rows = accounts
    .flatMap(({ supplier, lines }) => lines.map((line) => ({ supplier, ...line })))
    .sort((a, b) => a.payment.day.localeCompare(b.payment.day) || a.supplier.name.localeCompare(b.supplier.name))
    .map(({ supplier, payment, state }) => {
      const rule = payment.rule ?? supplier.rule
      const why = state === 'exempt' ? `Not needed: ${EXEMPT[rule as Exempt]}` : STATE[state]
      return [payment.day, supplier.name, supplier.pin, payment.amount / 100, payment.code, payment.note, why, payment.invoice ?? '', payment.asked ?? '']
    })
  return [HEADING, ...rows].map((row) => row.map(cell).join(',')).join('\r\n')
}

export function downloadFile(name: string, text: string, type: string) {
  const url = URL.createObjectURL(new Blob([text], { type }))
  const link = document.createElement('a')
  link.href = url
  link.download = name
  link.click()
  // Some browsers read the file only after this function returns.
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}
