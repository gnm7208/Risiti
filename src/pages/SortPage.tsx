import { useState } from 'react'
import { Link } from 'react-router-dom'
import { BackLink } from '../components/BackLink'
import { primary, secondary } from '../components/Button'
import { page } from '../components/Layout'
import { changeBook, useBook } from '../hooks/useBook'
import { useTitle } from '../hooks/useTitle'
import { useYear } from '../hooks/useYear'
import type { Rule, Supplier } from '../lib/book'
import { dayName } from '../lib/dates'
import { accountsIn } from '../lib/ledger'
import { ksh } from '../lib/money'
import { showPhone } from '../lib/phone'
import { count, EXEMPT_LIST } from '../lib/rules'

const setRule = (supplier: Supplier, rule: Rule) =>
  changeBook((book) => ({ suppliers: book.suppliers.filter(({ id }) => id === supplier.id).map((found) => ({ ...found, rule })) }))

/** One question for each new name. The answer covers every payment to them, now and later. */
export function SortPage() {
  useTitle('Sort')
  const year = useYear()
  const accounts = accountsIn(useBook(), year)
    .filter(({ sums }) => sums.unsorted > 0)
    .sort((a, b) => b.sums.unsorted - a.sums.unsorted)
  const [why, setWhy] = useState('')
  const [last, setLast] = useState<Supplier>()

  const choose = (supplier: Supplier, rule: Rule) => {
    setRule(supplier, rule)
    setWhy('')
    setLast(supplier)
  }

  return (
    <main className={page}>
      <BackLink to="/">To do</BackLink>
      <h1 className="mt-1 text-4xl font-bold">{accounts.length > 0 ? 'What were these for?' : 'All sorted'}</h1>
      {accounts.length > 0 && (
        <p className="mt-2 max-w-xl text-lg text-muted">Your answer covers every payment to that name. You can change a single payment later.</p>
      )}
      <p role="status" className={last ? 'mt-4 mb-2' : 'mt-6'}>
        {last && (
          <>
            <strong>{last.name}</strong> is sorted.{' '}
            <button type="button" className="min-h-11 px-2 font-semibold text-accent-text underline" onClick={() => { setRule(last, 'unsorted'); setLast(undefined) }}>Undo</button>
          </>
        )}
      </p>
      {accounts.length > 0 ? (
        <ul className="divide-y divide-line border-y border-line">
          {accounts.map(({ supplier, lines, sums }) => (
            <li key={supplier.id} className="py-5">
              <div className="flex items-baseline justify-between gap-4">
                <h2 className="text-xl font-bold break-words">{supplier.name}</h2>
                <p className="font-bold whitespace-nowrap tabular-nums">{ksh(sums.unsorted)}</p>
              </div>
              <p className="text-muted">
                {count(lines.length, 'payment', 'payments')}, the last on {dayName(lines[0].payment.day)}
                {supplier.phone && `, ${showPhone(supplier.phone)}`}
                {lines[0].payment.note && `, ${lines[0].payment.note}`}
              </p>
              <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label={`What was ${supplier.name} for?`}>
                <button type="button" onClick={() => choose(supplier, 'invoice')} className={secondary}>Business cost</button>
                <button type="button" aria-expanded={why === supplier.id} onClick={() => setWhy(why === supplier.id ? '' : supplier.id)} className={secondary}>Business, no invoice needed</button>
                <button type="button" onClick={() => choose(supplier, 'out')} className={secondary}>Not business</button>
              </div>
              {why === supplier.id && (
                <div className="enter mt-3 rounded-xl bg-surface p-4">
                  <p className="font-semibold">Why is no invoice needed?</p>
                  <p className="text-sm text-muted">KRA accepts these without one. Anything else needs an invoice.</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {EXEMPT_LIST.map(([rule, label]) => (
                      <button key={rule} type="button" onClick={() => choose(supplier, rule)} className="press hover-tint min-h-11 rounded-full border-2 border-line px-4 py-1.5 text-left font-medium">{label}</button>
                    ))}
                  </div>
                </div>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <Link to="/" className={primary}>See who to ask</Link>
      )}
    </main>
  )
}
