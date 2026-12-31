import { ClipboardPaste, Download } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Balance } from '../components/Balance'
import { primary, secondary } from '../components/Button'
import { page } from '../components/Layout'
import { Receipt, ReceiptRow } from '../components/Receipt'
import { StateTag } from '../components/States'
import { YearPicker } from '../components/YearPicker'
import { changeBook, openBook, useBook } from '../hooks/useBook'
import { useNow } from '../hooks/useNow'
import { useTitle } from '../hooks/useTitle'
import { useYear } from '../hooks/useYear'
import { dayKey, daysApart } from '../lib/dates'
import { downloadFile, paymentsCsv } from '../lib/files'
import { accountsIn, openLines, openSum, totalsOf, type Account } from '../lib/ledger'
import { ksh } from '../lib/money'
import { count } from '../lib/rules'
import { clearSample, hasSample, sampleBook } from '../lib/sample'
import { useSettings } from '../lib/settings'

const Welcome = () => (
  <main className={page}>
    <h1 className="max-w-xl text-4xl font-bold sm:text-5xl">Which of your costs have no eTIMS invoice?</h1>
    <p className="mt-4 max-w-xl text-lg text-muted">
      KRA now checks the costs on your tax return against eTIMS. Paste your M-PESA messages, and Risiti lists the suppliers who
      still owe you an invoice and writes the message asking for it.
    </p>
    <div className="mt-7 flex flex-wrap gap-3">
      <Link to="/add" className={primary}><ClipboardPaste aria-hidden className="size-5" /> Paste M-PESA messages</Link>
      <button type="button" onClick={() => openBook(sampleBook(new Date()))} className={secondary}>Look around a sample business</button>
    </div>
    <p className="mt-6 max-w-xl text-muted">It all stays on this device. Risiti does not sign in to KRA, M-PESA or anything else.</p>
  </main>
)

function askedAgo(day: string, today: string): string {
  const days = daysApart(day, today)
  return days <= 0 ? 'asked today' : days === 1 ? 'asked yesterday' : `asked ${days} days ago`
}

const List = ({ title, accounts, today }: { title: string; accounts: Account[]; today: string }) =>
  accounts.length === 0 ? null : (
    <section className="mt-9">
      <h2 className="mb-3 text-2xl font-bold">{title}</h2>
      <Receipt label={title}>
        {accounts.map((account) => {
          const state = account.sums.missing > 0 ? 'missing' : 'asked'
          return (
            <ReceiptRow
              key={account.supplier.id}
              to={`/suppliers/${account.supplier.id}`}
              title={account.supplier.name}
              note={[count(openLines(account).length, 'payment', 'payments'), account.asked && askedAgo(account.asked, today)].filter(Boolean).join(', ')}
              amount={ksh(openSum(account))}
              tag={<StateTag state={state} />}
            />
          )
        })}
      </Receipt>
    </section>
  )

export function HomePage() {
  useTitle('To do')
  const book = useBook()
  const settings = useSettings()
  const year = useYear()
  const today = dayKey(useNow())
  if (book.payments.length === 0) return <Welcome />

  const accounts = accountsIn(book, year)
  const totals = totalsOf(accounts)
  const open = totals.missing + totals.asked
  const covered = totals.have + totals.exempt
  const bySum = accounts.filter((account) => openSum(account) > 0).sort((a, b) => openSum(b) - openSum(a))
  const toAsk = bySum.filter(({ sums }) => sums.missing > 0)
  const waiting = bySum.filter(({ sums }) => sums.missing === 0).sort((a, b) => (a.asked ?? '').localeCompare(b.asked ?? ''))
  const unsorted = accounts.filter(({ sums }) => sums.unsorted > 0).length

  return (
    <main className={page}>
      {hasSample(book) && (
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-asked-bg py-2 pr-2 pl-4 text-asked">
          <p className="font-medium">This is a made-up café, to look around in.</p>
          <button type="button" onClick={() => changeBook(clearSample)} className="press min-h-11 rounded-full border-2 border-current px-4 font-semibold">Clear it and start mine</button>
        </div>
      )}
      <YearPicker />
      <h1 className="mt-4 text-4xl font-bold">
        {open > 0 ? <>{ksh(open)} has no invoice</> : covered > 0 ? 'Every cost sorted so far is covered' : 'Nothing to ask for yet'}
      </h1>
      <p className="mt-2 max-w-xl text-lg text-muted">
        {open > 0
          ? `KRA may refuse these ${year} costs unless ${bySum.length === 1 ? 'the supplier sends' : `the ${bySum.length} suppliers send`} eTIMS invoices.`
          : `These are your costs for ${year}.`}
      </p>
      {open + covered > 0 && <Balance missing={totals.missing} asked={totals.asked} covered={covered} />}

      {unsorted > 0 && (
        <div className="mt-7 flex flex-wrap items-center justify-between gap-3 rounded-xl border-2 border-accent-text px-4 py-3">
          <p><strong>{count(unsorted, 'name', 'names')} to sort.</strong> Say which are business costs. They add up to {ksh(totals.unsorted)}.</p>
          <Link to="/sort" className={primary}>Sort them</Link>
        </div>
      )}

      <List title="Ask for these" accounts={toAsk} today={today} />
      <List title="Waiting for an answer" accounts={waiting} today={today} />

      <section className="mt-9 border-t border-line pt-6">
        <h2 className="text-2xl font-bold">For your accountant</h2>
        <p className="mt-1 text-muted">Every payment of {year}, with its invoice number or the reason it needs none. Opens in Excel or Google Sheets.</p>
        <button
          type="button"
          className={`${secondary} mt-4`}
          // The mark at the front makes Excel read names with accents correctly.
          onClick={() => downloadFile(`risiti-${year}.csv`, `\uFEFF${paymentsCsv(accounts)}`, 'text/csv')}
        >
          <Download aria-hidden className="size-5" /> Download the {year} list
        </button>
        {!settings.backedUp && book.payments.length >= 20 && (
          <p className="mt-4 text-muted">You have not saved a backup yet. <Link to="/settings" className="font-semibold text-accent-text underline">Save one in Settings</Link>.</p>
        )}
      </section>
    </main>
  )
}
