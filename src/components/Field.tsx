import { useId, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes } from 'react'

export const box =
  'min-h-12 w-full rounded-xl border-2 border-edge bg-surface px-3.5 text-base text-ink placeholder:text-muted aria-invalid:border-bad'

interface Shared {
  label: string
  hint?: ReactNode
  error?: string
}

function Wrap({ id, label, hint, error, children }: Shared & { id: string; children: ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="font-semibold">{label}</label>
      {hint && <p id={`${id}-hint`} className="text-sm text-muted">{hint}</p>}
      <div className="mt-1.5">{children}</div>
      {error && <p id={`${id}-error`} role="alert" className="mt-1.5 font-medium text-bad">{error}</p>}
    </div>
  )
}

const described = (id: string, hint: unknown, error: unknown) =>
  [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(' ') || undefined

export function Field({ label, hint, error, ...input }: Shared & InputHTMLAttributes<HTMLInputElement>) {
  const id = useId()
  return (
    <Wrap {...{ id, label, hint, error }}>
      <input {...input} id={id} aria-invalid={Boolean(error)} aria-describedby={described(id, hint, error)} className={box} />
    </Wrap>
  )
}

export function Select({ label, hint, error, ...select }: Shared & SelectHTMLAttributes<HTMLSelectElement>) {
  const id = useId()
  return (
    <Wrap {...{ id, label, hint, error }}>
      <select {...select} id={id} aria-invalid={Boolean(error)} aria-describedby={described(id, hint, error)} className={box} />
    </Wrap>
  )
}
