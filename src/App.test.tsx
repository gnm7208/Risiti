import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import App from './App'
import { changeBook, getBook, loadBook, openBook, saved } from './hooks/useBook'
import { emptyBook } from './lib/book'
import { readBook } from './lib/db'
import { defaultSettings, settingsStore } from './lib/settings'
import { payment, supplier } from './test/book'

const open = (path = '/') => render(<MemoryRouter initialEntries={[path]}><App /></MemoryRouter>)
const TAIL = 'New M-PESA balance is Ksh4,000.00. Transaction cost, Ksh23.00.'

beforeEach(async () => {
  await loadBook()
  openBook(emptyBook)
  settingsStore.update(() => defaultSettings)
})
afterEach(cleanup)

it('goes from pasted messages to a message for the supplier', async () => {
  const user = userEvent.setup()
  open()
  await user.click(screen.getByRole('link', { name: 'Paste M-PESA messages' }))
  await user.click(screen.getByLabelText('Messages or statement lines'))
  await user.paste(`TCO7A1B2C3 Confirmed. Ksh1,500.00 paid to KILELE DAIRY LTD. on 3/8/26 at 1:00 PM. ${TAIL}
    TCO7A1B2C4 Confirmed. Ksh900.00 sent to FAITH ACHIENG 0712345678 on 4/8/26 at 1:00 PM. ${TAIL}`)
  await user.click(screen.getByRole('button', { name: 'Find the payments' }))
  expect(screen.getByRole('status')).toHaveTextContent('2 payments added')
  await user.click(screen.getByRole('link', { name: 'Sort 2 names' }))

  await user.click(within(screen.getByRole('group', { name: 'What was Kilele Dairy Ltd for?' })).getByRole('button', { name: 'Business cost' }))
  await user.click(screen.getByRole('button', { name: 'Business, no invoice needed' }))
  await user.click(screen.getByRole('button', { name: 'Salary or wages' }))
  await user.click(screen.getByRole('link', { name: 'See who to ask' }))

  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('KSh 1,500 has no invoice')
  await user.click(screen.getByRole('link', { name: /Kilele Dairy Ltd/ }))
  const link = screen.getByRole('link', { name: 'WhatsApp' }).getAttribute('href')!
  expect(decodeURIComponent(link)).toContain('KSh 1,500 (M-PESA TCO7A1B2C3)')

  await user.click(screen.getByRole('button', { name: 'I have asked them' }))
  expect(screen.getByText('Marked as asked today.')).toBeVisible()
  await user.click(screen.getByRole('button', { name: /has come$/ }))
  expect(screen.queryByRole('link', { name: 'WhatsApp' })).toBeNull()
  await saved()
  expect((await readBook()).payments.find(({ code }) => code === 'TCO7A1B2C3')?.invoice).toBe('')
})

it('says so when nothing in the text is an M-PESA message, and does not add one twice', async () => {
  const user = userEvent.setup()
  openBook({ suppliers: [supplier()], payments: [payment()] })
  open('/add')
  const box = screen.getByLabelText('Messages or statement lines')
  await user.type(box, 'hello')
  await user.click(screen.getByRole('button', { name: 'Find the payments' }))
  expect(screen.getByRole('alert')).toHaveTextContent('No M-PESA messages were found')
  await user.clear(box)
  await user.click(box)
  await user.paste(`TCO7A1B2C3 Confirmed. Ksh1,200.00 paid to KILELE DAIRY LTD. on 3/8/26 at 1:00 PM. ${TAIL}`)
  await user.click(screen.getByRole('button', { name: 'Find the payments' }))
  expect(screen.getByText('1 payment was already here.')).toBeVisible()
  expect(getBook().payments).toHaveLength(1)
})

it('undoes a sorting mistake', async () => {
  const user = userEvent.setup()
  openBook({ suppliers: [supplier({ rule: 'unsorted' })], payments: [payment()] })
  open('/sort')
  await user.click(screen.getByRole('button', { name: 'Not business' }))
  expect(getBook().suppliers[0].rule).toBe('out')
  await user.click(screen.getByRole('button', { name: 'Undo' }))
  expect(screen.getByRole('heading', { name: 'Kilele Dairy Ltd' })).toBeVisible()
})

it('writes in a cash payment, and checks it first', async () => {
  const user = userEvent.setup()
  open('/payments/new')
  await user.click(screen.getByRole('button', { name: 'Save' }))
  expect(screen.getByLabelText('Who you paid')).toHaveFocus()
  await user.type(screen.getByLabelText('Who you paid'), 'Bora Bakers')
  await user.type(screen.getByLabelText('Amount in shillings'), '1,250')
  await user.click(screen.getByLabelText('Yes'))
  await user.type(screen.getByLabelText('Invoice number'), 'KRA1/2')
  await user.click(screen.getByRole('button', { name: 'Save' }))
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Bora Bakers')
  expect(getBook().payments).toMatchObject([{ amount: 1_250_00, invoice: 'KRA1/2', code: '' }])
})

it('sets one payment apart from the rest of its supplier', async () => {
  const user = userEvent.setup()
  openBook({ suppliers: [supplier()], payments: [payment(), payment({ id: 'p2', code: 'X' })] })
  open('/payments/p2')
  await user.selectOptions(screen.getByLabelText('This payment is'), 'Not a business cost')
  await user.click(screen.getByRole('button', { name: 'Save' }))
  expect(screen.getByText('Not business')).toBeVisible()
  expect(screen.getByText('KSh 1,200 has no invoice')).toBeVisible()
})

it('goes back to the supplier after deleting a payment', async () => {
  const user = userEvent.setup()
  openBook({ suppliers: [supplier()], payments: [payment(), payment({ id: 'p2', code: 'X' })] })
  open('/payments/p2')
  await user.click(screen.getByRole('button', { name: 'Delete this payment' }))
  await user.click(screen.getByRole('button', { name: 'Delete' }))
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Kilele Dairy Ltd')
  expect(getBook().payments).toHaveLength(1)
})

it('puts two names of one business together', async () => {
  const user = userEvent.setup()
  openBook({ suppliers: [supplier(), supplier({ id: 'kd', name: 'K Dairy', names: ['K Dairy'] })], payments: [payment(), payment({ id: 'p2', supplierId: 'kd', code: 'X' })] })
  open('/suppliers/kd/edit')
  await user.selectOptions(screen.getByLabelText('It is the same as'), 'Kilele Dairy Ltd')
  await user.click(screen.getByRole('button', { name: 'Put them together as Kilele Dairy Ltd' }))
  await user.click(screen.getByRole('button', { name: 'Put together' }))
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Kilele Dairy Ltd')
  expect(getBook().suppliers).toHaveLength(1)
  expect(screen.getByText('2 payments in 2026')).toBeVisible()
})

it('saves a PIN only when it is whole', async () => {
  const user = userEvent.setup()
  open('/settings')
  const box = screen.getByLabelText('Your KRA PIN')
  await user.type(box, 'p05123')
  await user.tab()
  expect(screen.getByRole('alert')).toHaveTextContent('That is not a KRA PIN')
  await user.type(box, '4567x')
  expect(settingsStore.get().pin).toBe('P051234567X')
})

it('opens the sample, downloads the year, and clears only the sample', async () => {
  const user = userEvent.setup()
  URL.createObjectURL = vi.fn(() => 'blob:x')
  URL.revokeObjectURL = vi.fn()
  open()
  await user.click(screen.getByRole('button', { name: 'Look around a sample business' }))
  await user.click(screen.getByRole('button', { name: /^Download the/ }))
  expect(URL.createObjectURL).toHaveBeenCalledOnce()
  changeBook(() => ({ payments: [payment()], suppliers: [supplier()] }))
  await user.click(screen.getByRole('button', { name: 'Clear it and start mine' }))
  expect(getBook()).toEqual({ suppliers: [supplier()], payments: [payment()] })
})

it('puts on the second look, keeps it, and takes it off again', async () => {
  const user = userEvent.setup()
  open('/settings')
  expect(screen.getByRole('radio', { name: 'Classic' })).toBeChecked()
  await user.click(screen.getByRole('radio', { name: 'Carbon copy' }))
  expect(document.documentElement.dataset.look).toBe('carbon')
  expect(settingsStore.get().look).toBe('carbon')
  await user.click(screen.getByRole('radio', { name: 'Classic' }))
  expect(document.documentElement.dataset.look).toBe('classic')
})
