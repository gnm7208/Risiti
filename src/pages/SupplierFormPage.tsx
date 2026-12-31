import { useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { BackLink } from '../components/BackLink'
import { Button, secondary } from '../components/Button'
import { ConfirmButton } from '../components/ConfirmButton'
import { Field, Select } from '../components/Field'
import { page } from '../components/Layout'
import { useForm } from '../components/useForm'
import { changeBook, useBook } from '../hooks/useBook'
import { useTitle } from '../hooks/useTitle'
import { mergeSuppliers, parsePin } from '../lib/book'
import { parsePhone, showPhone } from '../lib/phone'
import { isRuleChoice, RULES } from '../lib/rules'

export function SupplierFormPage() {
  const { supplierId } = useParams()
  const book = useBook()
  const navigate = useNavigate()
  const supplier = book.suppliers.find(({ id }) => id === supplierId)
  const [into, setInto] = useState('')
  /** The supplier goes before the next page opens. Without this, the page would send people to the list instead. */
  const [leaving, setLeaving] = useState(false)
  useTitle(supplier ? `Edit ${supplier.name}` : 'Supplier')
  const { errors, onSubmit } = useForm((read) => {
    if (!supplier) return
    const name = read('name')
    const phone = read('phone') ? parsePhone(read('phone')) : ''
    const pin = read('pin') ? parsePin(read('pin')) : ''
    if (!name || phone === undefined || pin === undefined) {
      return {
        name: name ? undefined : 'Write a name',
        phone: phone === undefined ? 'Write a Kenyan mobile number, such as 0712 345 678' : undefined,
        pin: pin === undefined ? 'A KRA PIN is a letter, nine digits and a letter' : undefined,
      }
    }
    const rule = read('rule')
    changeBook(() => ({
      suppliers: [{ ...supplier, name, names: [...new Set([...supplier.names, name])], phone, pin, rule: isRuleChoice(rule) ? rule : 'unsorted' }],
    }))
    navigate(`/suppliers/${supplier.id}`)
  })
  if (!supplier) return leaving ? null : <Navigate to="/suppliers" replace />
  const others = book.suppliers.filter(({ id }) => id !== supplier.id).sort((a, b) => a.name.localeCompare(b.name))
  const kept = others.find(({ id }) => id === into)

  return (
    <main className={page}>
      <BackLink to={`/suppliers/${supplier.id}`}>{supplier.name}</BackLink>
      <h1 className="mt-1 text-4xl font-bold">Edit supplier</h1>
      <form noValidate onSubmit={onSubmit} className="mt-6 max-w-xl space-y-5">
        <Field label="Name" name="name" defaultValue={supplier.name} maxLength={80} autoComplete="off" error={errors.name} />
        <Select label="Payments to them are usually" name="rule" defaultValue={supplier.rule}>
          {supplier.rule === 'unsorted' && <option value="unsorted">Not sorted yet</option>}
          {RULES.map(([rule, label]) => <option key={rule} value={rule}>{label}</option>)}
        </Select>
        <Field label="Phone number" hint="So the message opens to them." name="phone" type="tel" defaultValue={showPhone(supplier.phone)} autoComplete="off" error={errors.phone} />
        <Field label="Their KRA PIN" hint="Needed if you make the invoice for them." name="pin" defaultValue={supplier.pin} autoComplete="off" autoCapitalize="characters" error={errors.pin} />
        <Button type="submit">Save</Button>
      </form>
      {others.length > 0 && (
        <section className="mt-10 max-w-xl border-t border-line pt-6">
          <h2 className="text-2xl font-bold">Same as another supplier?</h2>
          <p className="mt-1 mb-4 text-muted">M-PESA sometimes writes one business in two ways. Putting them together moves the payments, and new ones under either name go to the same place.</p>
          <Select label="It is the same as" value={into} onChange={(event) => setInto(event.target.value)}>
            <option value="">Choose a supplier</option>
            {others.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
          </Select>
          {kept && (
            <div className="mt-4">
              <ConfirmButton
                label={`Put them together as ${kept.name}`}
                title="Put them together?"
                text={`Every payment to ${supplier.name} moves to ${kept.name}. They cannot be pulled apart again.`}
                confirm="Put together"
                onConfirm={() => {
                  setLeaving(true)
                  changeBook((latest) => mergeSuppliers(latest, supplier.id, kept.id))
                  navigate(`/suppliers/${kept.id}`, { replace: true })
                }}
              />
            </div>
          )}
        </section>
      )}
      {!book.payments.some((payment) => payment.supplierId === supplier.id) && (
        <section className="mt-10 border-t border-line pt-6">
          <button type="button" className={`${secondary} text-bad`} onClick={() => { changeBook(() => ({ dropSuppliers: [supplier.id] })); navigate('/suppliers', { replace: true }) }}>Remove this supplier</button>
        </section>
      )}
    </main>
  )
}
