import { expect, it } from 'vitest'
import { readMpesa } from './mpesa'

const TAIL = 'New M-PESA balance is Ksh4,000.00. Transaction cost, Ksh23.00.'

it('reads money sent, paid to a till and paid to a paybill', () => {
  const { found, unread, other } = readMpesa(`
    TCO7A1B2C3 Confirmed. Ksh1,500.00 sent to JOHN DOE 0712345678 on 3/8/26 at 1:00 PM. ${TAIL}
    TCO7A1B2C4 Confirmed. Ksh620.50 paid to NAIVAS LTD. on 4/8/26 at 6:12 PM.${TAIL}
    TCO7A1B2C5 Confirmed. Ksh2,000.00 sent to KPLC PREPAID for account 14141414141 on 5/8/26 at 7:00 AM ${TAIL}
    TCO7A1B2C6 confirmed.You bought Ksh100.00 of airtime on 6/8/26 at 8:00 AM.${TAIL}`)
  expect(found).toEqual([
    { code: 'TCO7A1B2C3', day: '2026-08-03', amount: 1_500_00, name: 'John Doe', note: '', phone: { lead: '254712345678', tail: '' } },
    { code: 'TCO7A1B2C4', day: '2026-08-04', amount: 620_50, name: 'Naivas Ltd', note: '' },
    { code: 'TCO7A1B2C5', day: '2026-08-05', amount: 2_000_00, name: 'KPLC Prepaid', note: 'Account 14141414141' },
    { code: 'TCO7A1B2C6', day: '2026-08-06', amount: 100_00, name: 'Safaricom Airtime', note: '' },
  ])
  expect(unread).toEqual([])
  expect(other).toBe(0)
})

it('reads a partly hidden number', () => {
  const { found } = readMpesa(`TCO7A1B2C3 Confirmed. Ksh50.00 sent to MARY W. OTIENO 0722***000 on 3/8/26 at 1:00 PM. ${TAIL}`)
  expect(found[0]).toMatchObject({ name: 'Mary W. Otieno', phone: { lead: '254722', tail: '000' } })
})

it('leaves out money received, cash withdrawn and Fuliza notices', () => {
  const { found, other, unread } = readMpesa(`
    TCO7A1B2C3 Confirmed.You have received Ksh500.00 from JANE DOE 0712***678 on 3/8/26 at 1:00 PM ${TAIL}
    TCO7A1B2C4 Confirmed.on 3/8/26 at 1:00 PMWithdraw Ksh2,000.00 from 12345 - DUKA AGENT ${TAIL}
    TCO7A1B2C5 Confirmed. Fuliza M-PESA amount is Ksh 100.00. Access Fee charged Ksh 1.00.`)
  expect([found.length, other, unread.length]).toEqual([0, 3, 0])
})

it('shows a payment it cannot read', () => {
  expect(readMpesa('TCO7A1B2C3 Confirmed. Ksh500.00 sent to JOHN DOE yesterday').unread).toHaveLength(1)
  expect(readMpesa(`TCO7A1B2C3 Confirmed. Ksh500.00 sent to JOHN DOE on 31/2/26 at 1:00 PM. ${TAIL}`).unread).toHaveLength(1)
})

it('takes back a payment that was reversed', () => {
  const result = readMpesa(`
    TCO7A1B2C3 Confirmed. Ksh1,500.00 sent to JOHN DOE 0712345678 on 3/8/26 at 1:00 PM. ${TAIL}
    TCO7A1B2C9 Confirmed. Reversal of transaction TCO7A1B2C3 has been successfully reversed on 3/8/26 at 2:00 PM and Ksh1,500.00 is credited to your M-PESA account.`)
  expect(result).toMatchObject({ found: [], reversed: ['TCO7A1B2C3'] })
})

it('reads lines copied from a statement, whichever way it writes money out', () => {
  const { found, other, unread } = readMpesa(`
    Receipt No. Completion Time Details Transaction Status Paid In Withdrawn Balance
    TCO7A1B2C3 2026-08-03 13:00:01 Merchant Payment Online to 512345 - NAIVAS LTD
      Completed -1,200.00 3,000.00
    TCO7A1B2C4 2026-08-04 13:00:01 Pay Bill Online to 888880 - KPLC PREPAID Acc. 1414 Completed 0.00 500.00 2,500.00
    TCO7A1B2C4 2026-08-04 13:00:01 Pay Bill Charge Completed -5.00 2,495.00
    TCO7A1B2C5 2026-08-05 09:00:01 Customer Transfer to - 2547******678 JOHN DOE Completed -300.00 2,195.00
    TCO7A1B2C6 2026-08-06 09:00:01 Customer Payment to Small Business to - 2547******111 MAMA NJERI Completed -80.00 2,115.00
    TCO7A1B2C7 2026-08-07 09:00:01 Funds received from - 2547******222 JANE DOE Completed 900.00 3,015.00
    TCO7A1B2C8 2026-08-08 09:00:01 Airtime Purchase Completed -20.00 2,995.00`)
  expect(found.map(({ code, amount, name, note }) => [code.slice(-1), amount / 100, name, note])).toEqual([
    ['3', 1200, 'Naivas Ltd', ''],
    ['4', 500, 'KPLC Prepaid', 'Account 1414'],
    ['5', 300, 'John Doe', ''],
    ['6', 80, 'Mama Njeri', ''],
    ['8', 20, 'Safaricom Airtime', ''],
  ])
  expect([other, unread.length]).toEqual([2, 0])
})
