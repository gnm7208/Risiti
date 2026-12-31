import { Check, Copy, MessageCircle, MessageSquare, Pencil } from 'lucide-react'
import { useState } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { BackLink } from '../components/BackLink'
import { primary, secondary } from '../components/Button'
import { page } from '../components/Layout'
import { Pills } from '../components/Pills'
import { Receipt, ReceiptRow } from '../components/Receipt'
import { StateTag } from '../components/States'
import { YearPicker } from '../components/YearPicker'
import { changeBook, useBook } from '../hooks/useBook'
import { useNow } from '../hooks/useNow'
import { useTitle } from '../hooks/useTitle'
import { useYear } from '../hooks/useYear'
import type { Payment, Supplier } from '../lib/book'
import { dayKey, dayName, shortDay } from '../lib/dates'
import { accountsIn, openLines, openSum } from '../lib/ledger'
import { askFor, smsLink, whatsAppLink } from '../lib/messages'
import { ksh } from '../lib/money'
import { showPhone } from '../lib/phone'
import { count, RULES } from '../lib/rules'
import { changeSettings, useSettings } from '../lib/settings'

const changePayments = (ids: string[], change: Partial<Payment>) =>
  changeBook((book) => ({ payments: book.payments.filter(({ id }) => ids.includes(id)).map((payment) => ({ ...payment, ...change })) }))

function Ask({ supplier, payments }: { supplier: Supplier; payments: Payment[] }) {
  const settings = useSettings()
  const today = dayKey(useNow())
  const [copied, setCopied] = useState<boolean>()
  const text = askFor(payments, settings)
  const askedToday = payments.every(({ asked }) => asked === today)
  return (
    <section className="mt-9">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-2xl font-bold">Ask for {payments.length === 1 ? 'the invoice' : 'the invoices'}</h2>
        <Pills legend="Language of the message" hideLegend name="language" value={settings.language} options={[{ value: 'en', label: 'English' }, { value: 'sw', label: 'Kiswahili' }]} onChange={(language) => changeSettings({ language })} />
      </div>
      {!settings.pin && (
        <p className="mt-3 rounded-xl bg-asked-bg px-4 py-3 font-medium text-asked">
          The supplier needs your KRA PIN to make the invoice. <Link to="/settings" className="underline">Add it in Settings</Link>.
        </p>
      )}
      <p className="mt-3 max-h-80 overflow-y-auto rounded-xl bg-surface px-4 py-3 whitespace-pre-line">{text}</p>
      <div className="mt-4 flex flex-wrap gap-3">
        <a href={whatsAppLink(text, supplier.phone)} target="_blank" rel="noreferrer" className={primary}><MessageCircle aria-hidden className="size-5" /> WhatsApp</a>
        <a href={smsLink(supplier.phone, text)} className={secondary}><MessageSquare aria-hidden className="size-5" /> SMS</a>
        <button
          type="button"
          className={secondary}
          onClick={() => {
            const failed = () => setCopied(false)
            if (navigator.clipboard) navigator.clipboard.writeText(text).then(() => setCopied(true), failed)
            else failed()
          }}
        >
          <Copy aria-hidden className="size-5" /> Copy
        </button>
      </div>
      <p role="status" className="mt-2 text-muted">
        {copied === true && 'Copied. '}
        {copied === false && 'Your browser would not copy it. Select the text above instead. '}
        {!supplier.phone && 'No number is saved for them, so choose the person in WhatsApp or SMS.'}
      </p>
      {askedToday ? (
        <p className="mt-3 font-medium text-good">Marked as asked today.</p>
      ) : (
        <button type="button" className={`${secondary} mt-3`} onClick={() => changePayments(payments.map(({ id }) => id), { asked: today })}>I have asked them</button>
      )}
      <details className="mt-5 rounded-xl border border-line px-4 py-3">
        <summary className="min-h-7 cursor-pointer font-semibold">They say they cannot make eTIMS invoices</summary>
        <div className="mt-2 space-y-2 text-muted">
          <p>
            A seller who is not registered for VAT and sells KSh 5 million a year or less does not have to. You make the invoice for
            them, and they approve it on their phone:
          </p>
          <ol className="list-decimal space-y-1 pl-5">
            <li>Dial *222#, choose KRA services, then buyer initiated invoicing. It is also on eCitizen.</li>
            <li>Enter the seller’s KRA PIN, what you bought and the price.</li>
            <li>The seller gets an SMS and has 30 days to accept. After that the invoice is cancelled.</li>
          </ol>
          <p>
            <a href="https://www.kra.go.ke/business/etims-electronic-tax-invoice-management-system/learn-about-etims/buyer-initiated-invoicing" target="_blank" rel="noreferrer" className="font-semibold text-accent-text underline">KRA’s page about this</a>
          </p>
        </div>
      </details>
    </section>
  )
}

export function SupplierPage() {
  const { supplierId } = useParams()
  const book = useBook()
  const year = useYear()
  const account = accountsIn(book, year).find(({ supplier }) => supplier.id === supplierId)
  useTitle(account?.supplier.name ?? 'Supplier')
  if (!account) return <Navigate to="/suppliers" replace />
  const { supplier, lines } = account
  const open = openLines(account)
  const facts = [supplier.phone && showPhone(supplier.phone), supplier.pin && `PIN ${supplier.pin}`].filter(Boolean)

  return (
    <main className={page}>
      <BackLink to="/suppliers">Suppliers</BackLink>
      <div className="mt-1 flex items-start justify-between gap-3">
        <h1 className="min-w-0 text-4xl font-bold break-words">{supplier.name}</h1>
        <Link to={`/suppliers/${supplier.id}/edit`} className={`${secondary} shrink-0`}><Pencil aria-hidden className="size-5" /> Edit</Link>
      </div>
      <p className="mt-1 text-lg text-muted">
        {supplier.rule === 'unsorted' ? <Link to="/sort" className="font-semibold text-accent-text underline">Say what these payments are for</Link> : RULES.find(([rule]) => rule === supplier.rule)?.[1]}
      </p>
      {facts.length > 0 && <p className="text-muted">{facts.join(', ')}</p>}
      <div className="mt-4"><YearPicker /></div>
      {open.length > 0 && <p className="mt-5 text-2xl font-bold text-missing">{ksh(openSum(account))} has no invoice</p>}

      <section className="mt-6">
        <h2 className="mb-3 text-2xl font-bold">{lines.length > 0 ? `${count(lines.length, 'payment', 'payments')} in ${year}` : `Nothing paid in ${year}`}</h2>
        {lines.length > 0 && (
          <Receipt label="Payments">
            {lines.map(({ payment, state }) => (
              <ReceiptRow
                key={payment.id}
                to={`/payments/${payment.id}`}
                title={shortDay(payment.day)}
                note={[payment.code, payment.note, payment.invoice && `Invoice ${payment.invoice}`].filter(Boolean).join(', ')}
                amount={ksh(payment.amount)}
                tag={<StateTag state={state} />}
              >
                {(state === 'missing' || state === 'asked') && (
                  <button
                    type="button"
                    aria-label={`The invoice for ${ksh(payment.amount)} on ${dayName(payment.day)} has come`}
                    onClick={() => changePayments([payment.id], { invoice: '' })}
                    className="press hover-tint mr-3 inline-flex min-h-11 items-center gap-1.5 rounded-full border-2 border-line px-3.5 font-semibold"
                  >
                    <Check aria-hidden className="size-5" /> Got it
                  </button>
                )}
              </ReceiptRow>
            ))}
          </Receipt>
        )}
        {open.length > 1 && (
          <button type="button" onClick={() => changePayments(open.map(({ id }) => id), { invoice: '' })} className={`${secondary} mt-4`}>All {open.length} invoices have come</button>
        )}
      </section>
      {open.length > 0 && <Ask supplier={supplier} payments={open} />}
    </main>
  )
}
