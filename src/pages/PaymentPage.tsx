import { useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { BackLink } from '../components/BackLink'
import { Button } from '../components/Button'
import { ConfirmButton } from '../components/ConfirmButton'
import { Field, Select } from '../components/Field'
import { page } from '../components/Layout'
import { Pills } from '../components/Pills'
import { useForm } from '../components/useForm'
import { changeBook, useBook } from '../hooks/useBook'
import { useNow } from '../hooks/useNow'
import { useTitle } from '../hooks/useTitle'
import { findSupplier, newId, type Payment, type Supplier } from '../lib/book'
import { dayKey, dayName, isDay } from '../lib/dates'
import { ksh, moneyInput, parseMoney } from '../lib/money'
import { isRuleChoice, RULES } from '../lib/rules'

/** Write in a payment, or change one. The amount and day of an M-PESA payment come from the message and stay as they are. */
export function PaymentPage() {
  const { paymentId } = useParams()
  const book = useBook()
  const navigate = useNavigate()
  const payment = book.payments.find(({ id }) => id === paymentId)
  const owner = book.suppliers.find(({ id }) => id === payment?.supplierId)
  const [have, setHave] = useState(payment?.invoice !== undefined)
  /** The payment goes before the next page opens. Without this, the page would send people home instead. */
  const [leaving, setLeaving] = useState(false)
  const today = dayKey(useNow())
  useTitle(payment ? 'Payment' : 'Write in a payment')
  const fixed = Boolean(payment?.code)

  const { errors, onSubmit } = useForm((read) => {
    const name = read('supplier')
    const amount = fixed ? payment!.amount : parseMoney(read('amount'))
    const day = fixed ? payment!.day : read('day')
    const wrong = {
      supplier: name ? undefined : 'Write who you paid',
      amount: amount ? undefined : 'Write an amount, such as 1,200',
      day: !isDay(day) ? 'Choose a day' : day > today ? 'This day has not come yet' : undefined,
    }
    if (Object.values(wrong).some(Boolean)) return wrong
    const known = owner && name === owner.name ? owner : findSupplier(book.suppliers, name)
    // Someone who writes a payment in by hand is writing in a business cost.
    const supplier: Supplier = known ?? { id: newId(), name, names: [name], phone: '', pin: '', rule: 'invoice' }
    const rule = read('rule')
    const next: Payment = {
      id: payment?.id ?? newId(),
      supplierId: supplier.id,
      day,
      amount: amount!,
      code: payment?.code ?? '',
      note: read('note'),
      ...(isRuleChoice(rule) && { rule }),
      ...(payment?.asked && { asked: payment.asked }),
      ...(have && { invoice: read('invoice') }),
    }
    changeBook(() => ({ payments: [next], ...(!known && { suppliers: [supplier] }) }))
    navigate(`/suppliers/${supplier.id}`, { replace: Boolean(payment) })
  })
  if (paymentId && (!payment || !owner)) return leaving ? null : <Navigate to="/" replace />

  return (
    <main className={page} data-sheet={have ? 'have' : payment?.asked ? 'asked' : 'missing'}>
      {owner ? <BackLink to={`/suppliers/${owner.id}`}>{owner.name}</BackLink> : <BackLink to="/add">Add</BackLink>}
      <h1 className="mt-1 text-4xl font-bold">{payment ? ksh(payment.amount) : 'Write in a payment'}</h1>
      {fixed && <p className="mt-1 text-lg text-muted">{dayName(payment!.day)}, M-PESA {payment!.code}</p>}
      <form noValidate onSubmit={onSubmit} className="mt-6 max-w-xl space-y-5">
        <Field label="Who you paid" name="supplier" list="suppliers" defaultValue={owner?.name} maxLength={80} autoComplete="off" error={errors.supplier} />
        <datalist id="suppliers">{book.suppliers.map(({ id, name }) => <option key={id} value={name} />)}</datalist>
        {!fixed && (
          <>
            <Field label="Amount in shillings" name="amount" inputMode="decimal" defaultValue={payment && moneyInput(payment.amount)} autoComplete="off" error={errors.amount} />
            <Field label="Day" name="day" type="date" max={today} defaultValue={payment?.day ?? today} error={errors.day} />
          </>
        )}
        <Pills legend="Do you have the eTIMS invoice?" name="have" value={have ? 'yes' : 'no'} options={[{ value: 'yes', label: 'Yes' }, { value: 'no', label: 'Not yet' }]} onChange={(value) => setHave(value === 'yes')} />
        {have && <Field label="Invoice number" hint="Leave it empty if you do not have it with you." name="invoice" defaultValue={payment?.invoice} maxLength={60} autoComplete="off" />}
        <Field label="Note" hint="What you bought, if you want to remember it." name="note" defaultValue={payment?.note} maxLength={120} autoComplete="off" />
        {payment && (
          <Select label="This payment is" name="rule" defaultValue={payment.rule ?? ''}>
            <option value="">The same as the rest from this supplier</option>
            {RULES.map(([rule, label]) => <option key={rule} value={rule}>{label}</option>)}
          </Select>
        )}
        <Button type="submit">Save</Button>
      </form>
      {payment && owner && (
        <section className="mt-10 border-t border-line pt-6">
          <ConfirmButton
            label="Delete this payment"
            title="Delete this payment?"
            text={`${ksh(payment.amount)} to ${owner.name} will be deleted. If it was only for yourself, choose “Not a business cost” instead.`}
            confirm="Delete"
            onConfirm={() => {
              setLeaving(true)
              changeBook(() => ({ dropPayments: [payment.id] }))
              navigate(`/suppliers/${owner.id}`, { replace: true })
            }}
          />
        </section>
      )}
    </main>
  )
}
