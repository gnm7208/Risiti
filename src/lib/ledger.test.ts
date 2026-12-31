import { expect, it } from 'vitest'
import { payment, supplier } from '../test/book'
import { createBackup, readBackup, paymentsCsv } from './files'
import { accountsIn, openLines, openSum, stateOf, totalsOf, yearsIn } from './ledger'
import { askFor } from './messages'
import { defaultSettings } from './settings'

it('works out what each payment still needs', () => {
  const states = [
    stateOf(payment(), supplier()),
    stateOf(payment({ asked: '2026-08-09' }), supplier()),
    stateOf(payment({ asked: '2026-08-09', invoice: '' }), supplier()),
    stateOf(payment(), supplier({ rule: 'wages' })),
    stateOf(payment({ rule: 'invoice' }), supplier({ rule: 'wages' })),
    stateOf(payment({ rule: 'out', invoice: '1' }), supplier()),
    stateOf(payment(), supplier({ rule: 'unsorted' })),
    stateOf(payment({ invoice: '1' }), supplier({ rule: 'unsorted' })),
  ]
  expect(states).toEqual(['missing', 'asked', 'have', 'exempt', 'missing', 'out', 'unsorted', 'have'])
})

const book = {
  suppliers: [supplier(), supplier({ id: 'faith', name: 'Faith', rule: 'wages' })],
  payments: [
    payment(),
    payment({ id: 'p2', amount: 300_00, day: '2026-09-01', code: '', asked: '2026-09-05' }),
    payment({ id: 'p3', amount: 700_00, invoice: 'KRA1/2' }),
    payment({ id: 'p4', supplierId: 'faith', amount: 900_00 }),
    payment({ id: 'p5', day: '2025-12-31' }),
  ],
}

it('adds up one year', () => {
  const accounts = accountsIn(book, 2026)
  expect(yearsIn(book)).toEqual([2026, 2025])
  expect(totalsOf(accounts)).toEqual({ unsorted: 0, missing: 1_200_00, asked: 300_00, have: 700_00, exempt: 900_00, out: 0 })
  expect(openSum(accounts[0])).toBe(1_500_00)
  expect(openLines(accounts[0]).map(({ id }) => id)).toEqual(['p2', 'p1'])
  expect(accounts[0].asked).toBe('2026-09-05')
})

it('writes the message, oldest first, with the PIN', () => {
  const lines = openLines(accountsIn(book, 2026)[0])
  const settings = { ...defaultSettings, businessName: 'Kilele Café', pin: 'P051234567X' }
  expect(askFor(lines, settings)).toBe(
    "Hello. Please send us an eTIMS invoice for each of these payments:\n• 3 Aug 2026: KSh 1,200 (M-PESA TCO7A1B2C3)\n• 1 Sept 2026: KSh 300\nBuyer: Kilele Café\nBuyer's KRA PIN: P051234567X\nWe need it for our tax return. Thank you.",
  )
  expect(askFor(lines.slice(0, 1), { ...defaultSettings, language: 'sw' })).toContain('malipo haya')
})

it('makes a spreadsheet that says why an invoice is not needed', () => {
  const csv = paymentsCsv(accountsIn({ ...book, suppliers: [supplier({ name: '=cmd, Ltd' }), book.suppliers[1]] }, 2026))
  expect(csv.split('\r\n')).toHaveLength(5)
  expect(csv).toContain(`"'=cmd, Ltd"`)
  expect(csv).toContain('Not needed: Salary or wages')
})

it('opens its own backups and nothing else', () => {
  const text = createBackup({ book, settings: defaultSettings }, new Date())
  expect(readBackup(text)).toEqual({ book, settings: defaultSettings })
  expect(readBackup(text.replace('risiti', 'daftari'))).toBeUndefined()
  expect(readBackup('no')).toBeUndefined()
})
