import { useState } from 'react'
import { Link } from 'react-router-dom'
import { box } from '../components/Field'
import { page } from '../components/Layout'
import { Receipt, ReceiptRow } from '../components/Receipt'
import { StateTag } from '../components/States'
import { YearPicker } from '../components/YearPicker'
import { useBook } from '../hooks/useBook'
import { useTitle } from '../hooks/useTitle'
import { useYear } from '../hooks/useYear'
import { nameKey } from '../lib/book'
import { accountsIn, type Account, type State } from '../lib/ledger'
import { ksh } from '../lib/money'
import { count } from '../lib/rules'

/** The one word that sums a supplier up: whatever still needs work comes first. */
const ORDER: State[] = ['unsorted', 'missing', 'asked', 'have', 'exempt', 'out']
const stateOfAll = ({ sums }: Account) => ORDER.find((state) => sums[state] > 0)
const paid = ({ sums }: Account) => Object.values(sums).reduce((a, b) => a + b, 0)

export function SuppliersPage() {
  useTitle('Suppliers')
  const year = useYear()
  const accounts = accountsIn(useBook(), year)
  const [search, setSearch] = useState('')
  const words = nameKey(search)
  const shown = accounts
    .filter(({ supplier }) => !words || supplier.names.concat(supplier.name).some((name) => nameKey(name).includes(words)))
    .sort((a, b) => a.supplier.name.localeCompare(b.supplier.name))

  return (
    <main className={page}>
      <h1 className="text-4xl font-bold">Suppliers</h1>
      <div className="mt-4"><YearPicker /></div>
      {accounts.length === 0 ? (
        <p className="mt-3 text-lg text-muted">Everyone you pay is listed here. <Link to="/add" className="font-semibold text-accent-text underline">Add your payments</Link> to start.</p>
      ) : (
        <>
          <input type="search" aria-label="Find a supplier" placeholder="Find a supplier" value={search} onChange={(event) => setSearch(event.target.value)} className={`${box} mt-4 mb-5`} />
          {shown.length > 0 ? (
            <Receipt label="Suppliers">
              {shown.map((account) => {
                const state = stateOfAll(account)
                return (
                  <ReceiptRow
                    key={account.supplier.id}
                    to={`/suppliers/${account.supplier.id}`}
                    title={account.supplier.name}
                    note={account.lines.length > 0 ? count(account.lines.length, 'payment', 'payments') : `Nothing paid in ${year}`}
                    amount={ksh(paid(account))}
                    tag={state && <StateTag state={state} />}
                  />
                )
              })}
            </Receipt>
          ) : (
            <p className="text-lg text-muted">No supplier has that name.</p>
          )}
        </>
      )}
    </main>
  )
}
