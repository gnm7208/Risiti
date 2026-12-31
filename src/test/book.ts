import type { Payment, Supplier } from '../lib/book'

export const supplier = (change: Partial<Supplier> = {}): Supplier => ({
  id: 'dairy', name: 'Kilele Dairy Ltd', names: ['Kilele Dairy Ltd'], phone: '', pin: '', rule: 'invoice', ...change,
})
export const payment = (change: Partial<Payment> = {}): Payment => ({
  id: 'p1', supplierId: 'dairy', day: '2026-08-03', amount: 1_200_00, code: 'TCO7A1B2C3', note: '', ...change,
})
