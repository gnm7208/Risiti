import { isDay } from './dates'
import { isRecord } from './json'
import { couldMatch, isFull, parsePhone, type PhoneDigits } from './phone'

/** Costs KRA accepts without an eTIMS invoice, from kra.go.ke, "What is eTIMS". Read there on 31 December 2026. */
export const EXEMPT = {
  wages: 'Salary or wages',
  bank: 'Bank and M-PESA fees',
  interest: 'Interest on a loan',
  import: 'Imported goods',
  air: 'Passenger air ticket',
  abroad: 'Service from abroad, by someone with no base in Kenya',
  final: 'Withholding tax already taken as the final tax',
} as const
export type Exempt = keyof typeof EXEMPT

/** `out` is money that is not a business cost at all, such as shopping for home, tax, or a loan paid back. */
export type Rule = 'unsorted' | 'invoice' | 'out' | Exempt

export interface Supplier {
  id: string
  name: string
  /** Every spelling seen in messages, so "NAIVAS LTD" and "Naivas Limited" stay one supplier. */
  names: string[]
  /** "254712345678", or empty. */
  phone: string
  /** The digits M-PESA showed, which tells two people of the same name apart. */
  seen?: PhoneDigits
  pin: string
  rule: Rule
}

export interface Payment {
  id: string
  supplierId: string
  day: string
  /** Cents. */
  amount: number
  /** M-PESA code. Empty for cash, bank and card. */
  code: string
  note: string
  /** Set only when this payment differs from what its supplier usually is. */
  rule?: Exclude<Rule, 'unsorted'>
  /** The day an invoice was last asked for. */
  asked?: string
  /** The invoice number. Present and empty means the invoice is there but its number was not written down. */
  invoice?: string
}

export interface Book {
  suppliers: Supplier[]
  payments: Payment[]
}

/** Records to write and ids to delete. Everything that changes the book is one of these. */
export interface Change {
  suppliers?: Supplier[]
  payments?: Payment[]
  dropSuppliers?: string[]
  dropPayments?: string[]
}

export const emptyBook: Book = { suppliers: [], payments: [] }
export const newId = (): string => crypto.randomUUID()

function put<T extends { id: string }>(list: T[], changed: T[] = [], dropped: string[] = []): T[] {
  if (changed.length === 0 && dropped.length === 0) return list
  const map = new Map(list.map((record) => [record.id, record]))
  for (const record of changed) map.set(record.id, record)
  for (const id of dropped) map.delete(id)
  return [...map.values()]
}

export const applyChange = (book: Book, change: Change): Book => ({
  suppliers: put(book.suppliers, change.suppliers, change.dropSuppliers),
  payments: put(book.payments, change.payments, change.dropPayments),
})

/** "NAIVAS LTD." and "Naivas Limited" are the same name. */
export const nameKey = (name: string): string =>
  name
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .replace(/\b(ltd|limited|plc)\b/g, ' ')
    .replace(/\s+/g, ' ')
    .trim() || name.toLowerCase().trim()

export function findSupplier(suppliers: Supplier[], name: string, seen?: PhoneDigits): Supplier | undefined {
  const key = nameKey(name)
  return suppliers.find(
    (supplier) =>
      supplier.names.some((known) => nameKey(known) === key) && (!seen || !supplier.seen || couldMatch(supplier.seen, seen)),
  )
}

export interface Found {
  code: string
  day: string
  amount: number
  name: string
  note: string
  phone?: PhoneDigits
}

/** Add payments read from messages, with a new supplier for each new name. A code already in the book is left out. */
export function addFound(book: Book, found: Found[]): Change & { payments: Payment[] } {
  const codes = new Set(book.payments.map(({ code }) => code).filter(Boolean))
  const suppliers = [...book.suppliers]
  const changed = new Map<string, Supplier>()
  const payments: Payment[] = []
  for (const { code, day, amount, name, note, phone } of found) {
    if (code && codes.has(code)) continue
    if (code) codes.add(code)
    let supplier = findSupplier(suppliers, name, phone)
    if (!supplier) {
      supplier = { id: newId(), name, names: [name], phone: phone && isFull(phone) ? phone.lead : '', pin: '', rule: 'unsorted', ...(phone && { seen: phone }) }
      suppliers.push(supplier)
      changed.set(supplier.id, supplier)
    } else if (phone && (!supplier.seen || (isFull(phone) && !isFull(supplier.seen)))) {
      const next = { ...supplier, seen: phone, phone: supplier.phone || (isFull(phone) ? phone.lead : '') }
      suppliers[suppliers.indexOf(supplier)] = next
      changed.set(next.id, next)
      supplier = next
    }
    payments.push({ id: newId(), supplierId: supplier.id, day, amount, code, note })
  }
  return { suppliers: [...changed.values()], payments }
}

/** One business under two names becomes one supplier. What the kept one says wins. */
export function mergeSuppliers(book: Book, fromId: string, intoId: string): Change {
  const from = book.suppliers.find(({ id }) => id === fromId)
  const into = book.suppliers.find(({ id }) => id === intoId)
  if (!from || !into || from === into) return {}
  const seen = into.seen ?? from.seen
  return {
    suppliers: [{ ...into, names: [...new Set([...into.names, ...from.names])], phone: into.phone || from.phone, pin: into.pin || from.pin, ...(seen && { seen }) }],
    payments: book.payments.filter(({ supplierId }) => supplierId === fromId).map((payment) => ({ ...payment, supplierId: intoId })),
    dropSuppliers: [fromId],
  }
}

/** "a123456789b" becomes "A123456789B". Undefined when it is not shaped like a KRA PIN. */
export function parsePin(text: string): string | undefined {
  const pin = text.replace(/\s/g, '').toUpperCase()
  return /^[A-Z]\d{9}[A-Z]$/.test(pin) ? pin : undefined
}

const text = (value: unknown, length: number) => (typeof value === 'string' ? value.slice(0, length) : '')
const isRule = (value: unknown): value is Rule =>
  value === 'unsorted' || value === 'invoice' || value === 'out' || (typeof value === 'string' && Object.hasOwn(EXEMPT, value))

function cleanSeen(value: unknown): PhoneDigits | undefined {
  if (!isRecord(value) || typeof value.lead !== 'string' || typeof value.tail !== 'string') return undefined
  return /^254\d{0,9}$/.test(value.lead) && /^\d{0,9}$/.test(value.tail) ? { lead: value.lead, tail: value.tail } : undefined
}

function cleanSupplier(value: unknown): Supplier | undefined {
  if (!isRecord(value) || !text(value.id, 60) || !text(value.name, 80).trim()) return undefined
  const name = text(value.name, 80)
  const names = Array.isArray(value.names) ? value.names.filter((item): item is string => typeof item === 'string' && item.trim() !== '') : []
  const seen = cleanSeen(value.seen)
  return {
    id: text(value.id, 60),
    name,
    names: names.length > 0 ? names.map((item) => item.slice(0, 80)) : [name],
    phone: parsePhone(text(value.phone, 20)) ?? '',
    pin: parsePin(text(value.pin, 20)) ?? '',
    rule: isRule(value.rule) ? value.rule : 'unsorted',
    ...(seen && { seen }),
  }
}

function cleanPayment(value: unknown): Payment | undefined {
  if (!isRecord(value) || !text(value.id, 60) || !text(value.supplierId, 60) || !isDay(value.day)) return undefined
  if (typeof value.amount !== 'number' || !Number.isSafeInteger(value.amount) || value.amount <= 0) return undefined
  return {
    id: text(value.id, 60),
    supplierId: text(value.supplierId, 60),
    day: value.day,
    amount: value.amount,
    code: text(value.code, 20),
    note: text(value.note, 120),
    ...(isRule(value.rule) && value.rule !== 'unsorted' && { rule: value.rule }),
    ...(isDay(value.asked) && { asked: value.asked }),
    ...(typeof value.invoice === 'string' && { invoice: value.invoice.slice(0, 60) }),
  }
}

const cleanList = <T>(value: unknown, clean: (item: unknown) => T | undefined): T[] =>
  (Array.isArray(value) ? value : []).map(clean).filter((item) => item !== undefined)

/** Saved data from the device or a backup. Anything that does not make sense is left out. */
export function cleanBook(value: unknown): Book {
  const { suppliers, payments } = isRecord(value) ? value : {}
  const good = cleanList(suppliers, cleanSupplier)
  const ids = new Set(good.map(({ id }) => id))
  return { suppliers: good, payments: cleanList(payments, cleanPayment).filter(({ supplierId }) => ids.has(supplierId)) }
}
