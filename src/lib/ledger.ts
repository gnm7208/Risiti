import type { Book, Payment, Supplier } from './book'

/** `have` and `exempt` are safe to claim, `missing` and `asked` are not yet, `out` is not a business cost. */
export type State = 'unsorted' | 'missing' | 'asked' | 'have' | 'exempt' | 'out'

export function stateOf(payment: Payment, supplier: Supplier): State {
  const rule = payment.rule ?? supplier.rule
  if (rule === 'out') return 'out'
  if (payment.invoice !== undefined) return 'have'
  if (rule === 'unsorted') return 'unsorted'
  if (rule !== 'invoice') return 'exempt'
  return payment.asked ? 'asked' : 'missing'
}

export interface Line {
  payment: Payment
  state: State
}

export interface Account {
  supplier: Supplier
  /** Newest first. */
  lines: Line[]
  sums: Record<State, number>
  /** The latest day an invoice was asked for and has not come. */
  asked?: string
}

const noSums = (): Record<State, number> => ({ unsorted: 0, missing: 0, asked: 0, have: 0, exempt: 0, out: 0 })

export const yearOf = (payment: Payment): number => Number(payment.day.slice(0, 4))

/** Years with payments, newest first. */
export const yearsIn = (book: Book): number[] => [...new Set(book.payments.map(yearOf))].sort((a, b) => b - a)

/** Every supplier with its payments in one year. Suppliers with none that year are there with no lines. */
export function accountsIn(book: Book, year: number): Account[] {
  const accounts = new Map<string, Account>(book.suppliers.map((supplier) => [supplier.id, { supplier, lines: [], sums: noSums() }]))
  for (const payment of book.payments) {
    const account = accounts.get(payment.supplierId)
    if (!account || yearOf(payment) !== year) continue
    const state = stateOf(payment, account.supplier)
    account.lines.push({ payment, state })
    account.sums[state] += payment.amount
    if (state === 'asked' && payment.asked! > (account.asked ?? '')) account.asked = payment.asked
  }
  for (const { lines } of accounts.values()) lines.sort((a, b) => b.payment.day.localeCompare(a.payment.day))
  return [...accounts.values()]
}

export function totalsOf(accounts: Account[]): Record<State, number> {
  const totals = noSums()
  for (const { sums } of accounts) for (const state of Object.keys(sums) as State[]) totals[state] += sums[state]
  return totals
}

/** Money at risk with one supplier. */
export const openSum = ({ sums }: Account): number => sums.missing + sums.asked
export const openLines = ({ lines }: Account): Payment[] =>
  lines.filter(({ state }) => state === 'missing' || state === 'asked').map(({ payment }) => payment)
