import { newId, type Book, type Change, type Payment, type Supplier } from './book'
import { dayKey } from './dates'

const MARK = 'SAMPLE'
const isSample = ({ code }: Payment) => code.startsWith(MARK)

export const hasSample = (book: Book): boolean => book.payments.some(isSample)

/** Take the sample out and leave anything the owner added. */
export function clearSample(book: Book): Change {
  const kept = new Set(book.payments.filter((payment) => !isSample(payment)).map(({ supplierId }) => supplierId))
  const sample = book.payments.filter(isSample)
  return {
    dropPayments: sample.map(({ id }) => id),
    dropSuppliers: [...new Set(sample.map(({ supplierId }) => supplierId))].filter((id) => !kept.has(id)),
  }
}

/** A made-up café's year, to look around in. */
export function sampleBook(now: Date): Book {
  const day = (ago: number) => dayKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() - ago))
  const suppliers: Supplier[] = []
  const payments: Payment[] = []
  const add = (name: string, about: Partial<Supplier>, paid: [ago: number, shillings: number, more?: Partial<Payment>][]) => {
    const supplier: Supplier = { id: newId(), name, names: [name], phone: '', pin: '', rule: 'invoice', ...about }
    suppliers.push(supplier)
    for (const [ago, shillings, more] of paid) {
      payments.push({ id: newId(), supplierId: supplier.id, day: day(ago), amount: shillings * 100, code: `${MARK}${String(payments.length + 1).padStart(4, '0')}`, note: '', ...more })
    }
  }
  add('Kilele Dairy Ltd', {}, [[3, 18_400], [10, 17_250], [17, 18_900], [24, 16_800, { invoice: 'KRAMW001/118' }]])
  add('Mama Njeri Vegetables', {}, [[1, 3_200], [4, 2_850], [8, 3_100]])
  add('Jua Kali Welders', {}, [[20, 24_000, { asked: day(12) }]])
  add('Bora Bakers Ltd', { pin: 'P000000001A' }, [[2, 9_600, { invoice: 'KRAMW014/77' }], [9, 9_600, { invoice: 'KRAMW014/61' }]])
  add('KPLC Prepaid', {}, [[6, 5_000, { invoice: '' }], [21, 5_000, { invoice: '' }]])
  add('Faith Achieng', { rule: 'wages' }, [[5, 22_000]])
  add('Naivas', { rule: 'out' }, [[7, 4_310], [14, 3_890]])
  add('Peter Mwangi', { rule: 'unsorted' }, [[11, 6_500]])
  add('Tuma Riders', { rule: 'unsorted' }, [[2, 450], [5, 600], [13, 450]])
  return { suppliers, payments }
}
