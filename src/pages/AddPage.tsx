import { PenLine } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Button, primary, secondary } from '../components/Button'
import { box } from '../components/Field'
import { page } from '../components/Layout'
import { changeBook, getBook } from '../hooks/useBook'
import { useTitle } from '../hooks/useTitle'
import { addFound } from '../lib/book'
import { readMpesa } from '../lib/mpesa'
import { ksh } from '../lib/money'
import { count } from '../lib/rules'

interface Done {
  added: number
  sum: number
  already: number
  other: number
  removed: number
  unread: string[]
  toSort: number
}

function addText(text: string): Done {
  const { found, unread, other, reversed } = readMpesa(text)
  const book = getBook()
  const change = addFound(book, found)
  const back = book.payments.filter(({ code }) => reversed.includes(code)).map(({ id }) => id)
  if (change.payments.length > 0 || back.length > 0) changeBook(() => ({ ...change, dropPayments: back }))
  return {
    added: change.payments.length,
    sum: change.payments.reduce((sum, { amount }) => sum + amount, 0),
    already: found.length - change.payments.length,
    other,
    removed: back.length,
    unread,
    toSort: getBook().suppliers.filter(({ rule }) => rule === 'unsorted').length,
  }
}

const Result = ({ done, onMore }: { done: Done; onMore: () => void }) => (
  <main className={page}>
    <h1 className="text-4xl font-bold" role="status">{done.added > 0 ? `${count(done.added, 'payment', 'payments')} added` : 'Nothing new to add'}</h1>
    <ul className="mt-3 space-y-1 text-lg text-muted">
      {done.added > 0 && <li>They add up to {ksh(done.sum)}.</li>}
      {done.already > 0 && <li>{count(done.already, 'payment was', 'payments were')} already here.</li>}
      {done.removed > 0 && <li>{count(done.removed, 'payment was', 'payments were')} sent back to you, and removed.</li>}
      {done.other > 0 && <li>{count(done.other, 'message', 'messages')} about something else, such as money received or cash withdrawn, {done.other === 1 ? 'was' : 'were'} left out.</li>}
    </ul>
    {done.unread.length > 0 && (
      <section className="mt-7">
        <h2 className="text-xl font-bold">Could not read these</h2>
        <p className="text-muted">If one is a business cost, <Link to="/payments/new" className="font-semibold text-accent-text underline">write it in yourself</Link>.</p>
        <ul className="mt-3 space-y-2">
          {done.unread.map((message) => <li key={message} className="rounded-xl bg-surface px-4 py-3 text-sm break-words">{message}</li>)}
        </ul>
      </section>
    )}
    <div className="mt-7 flex flex-wrap gap-3">
      {done.toSort > 0 ? <Link to="/sort" className={primary}>Sort {count(done.toSort, 'name', 'names')}</Link> : <Link to="/" className={primary}>See who to ask</Link>}
      <button type="button" onClick={onMore} className={secondary}>Paste more</button>
    </div>
  </main>
)

export function AddPage() {
  useTitle('Add payments')
  const [text, setText] = useState('')
  const [done, setDone] = useState<Done>()
  const [nothing, setNothing] = useState(false)
  if (done) return <Result done={done} onMore={() => { setDone(undefined); setText('') }} />

  return (
    <main className={page}>
      <h1 className="text-4xl font-bold">Add payments</h1>
      <p className="mt-2 max-w-xl text-lg text-muted">
        Paste the M-PESA messages you got when you paid, as many as you like. Lines copied out of an M-PESA statement work too.
      </p>
      <form
        onSubmit={(event) => {
          event.preventDefault()
          const result = addText(text)
          const empty = result.added + result.already + result.other + result.removed + result.unread.length === 0
          setNothing(empty)
          if (!empty) setDone(result)
        }}
      >
        <label htmlFor="messages" className="mt-6 block font-semibold">Messages or statement lines</label>
        <textarea
          id="messages"
          value={text}
          onChange={(event) => setText(event.target.value)}
          rows={9}
          placeholder="TCO7A1B2C3 Confirmed. Ksh1,200.00 paid to …"
          aria-invalid={nothing}
          aria-describedby={nothing ? 'messages-error' : undefined}
          className={`${box} mt-1.5 py-3`}
        />
        {nothing && <p id="messages-error" role="alert" className="mt-1.5 font-medium text-bad">No M-PESA messages were found. Paste the whole message, from the code at the start.</p>}
        <Button type="submit" disabled={!text.trim()} className="mt-4">Find the payments</Button>
      </form>
      <section className="mt-10 border-t border-line pt-6">
        <h2 className="text-2xl font-bold">Paid some other way?</h2>
        <p className="mt-1 text-muted">Write in what you paid by cash, bank or card.</p>
        <Link to="/payments/new" className={`${secondary} mt-4`}><PenLine aria-hidden className="size-5" /> Write in a payment</Link>
      </section>
    </main>
  )
}
