import { expect, it } from 'vitest'
import { payment, supplier } from '../test/book'
import { addFound, applyChange, cleanBook, emptyBook, findSupplier, mergeSuppliers, nameKey, parsePin, type Found } from './book'

const found = (change: Partial<Found> = {}): Found => ({ code: 'TCO7A1B2C9', day: '2026-08-03', amount: 500_00, name: 'KILELE DAIRY LIMITED', note: '', ...change })

it('knows one name in several spellings', () => {
  expect(nameKey('NAIVAS LTD.')).toBe(nameKey('Naivas Limited'))
  expect(nameKey('Limited')).toBe('limited')
})

it('puts payments with the supplier already there, and makes new ones once', () => {
  const book = { suppliers: [supplier()], payments: [payment()] }
  const change = addFound(book, [found(), found({ code: 'X2', name: 'JUA KALI' }), found({ code: 'X3', name: 'Jua Kali' }), found({ code: 'TCO7A1B2C3' }), found()])
  expect(change.payments).toHaveLength(3)
  expect(change.payments[0].supplierId).toBe('dairy')
  expect(change.suppliers).toMatchObject([{ name: 'JUA KALI', rule: 'unsorted' }])
})

it('keeps two people of one name apart by their numbers', () => {
  const john = supplier({ id: 'john', name: 'John Doe', names: ['John Doe'], seen: { lead: '254712', tail: '678' } })
  expect(findSupplier([john], 'JOHN DOE', { lead: '254712345678', tail: '' })?.id).toBe('john')
  expect(findSupplier([john], 'JOHN DOE', { lead: '254722', tail: '000' })).toBeUndefined()
  const { suppliers } = addFound({ suppliers: [john], payments: [] }, [found({ name: 'JOHN DOE', phone: { lead: '254712345678', tail: '' } })])
  expect(suppliers).toMatchObject([{ id: 'john', phone: '254712345678' }])
})

it('merges two suppliers and remembers both names', () => {
  const other = supplier({ id: 'kd', name: 'K Dairy', names: ['K Dairy'], pin: 'P000000001A', rule: 'unsorted' })
  const book = { suppliers: [supplier(), other], payments: [payment(), payment({ id: 'p2', supplierId: 'kd' })] }
  const merged = applyChange(book, mergeSuppliers(book, 'kd', 'dairy'))
  expect(merged.suppliers).toMatchObject([{ id: 'dairy', names: ['Kilele Dairy Ltd', 'K Dairy'], pin: 'P000000001A', rule: 'invoice' }])
  expect(merged.payments.every(({ supplierId }) => supplierId === 'dairy')).toBe(true)
  expect(mergeSuppliers(book, 'dairy', 'dairy')).toEqual({})
})

it('reads a KRA PIN', () => {
  expect(parsePin(' p051 234567 x')).toBe('P051234567X')
  expect(parsePin('P05123456X')).toBeUndefined()
})

it('drops saved records that make no sense', () => {
  const good = { suppliers: [supplier()], payments: [payment({ invoice: '' })] }
  expect(cleanBook(JSON.parse(JSON.stringify(good)))).toEqual(good)
  expect(cleanBook({ suppliers: [supplier({ rule: 'toString' as never }), 3], payments: [payment({ supplierId: 'gone' }), payment({ amount: -1 }), payment({ day: '2026-02-31' })] }))
    .toEqual({ suppliers: [supplier({ rule: 'unsorted' })], payments: [] })
  expect(cleanBook(null)).toEqual(emptyBook)
})
