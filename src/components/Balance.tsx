import { ksh } from '../lib/money'

interface Part {
  label: string
  cents: number
  bar: string
}

/** How much of the year's costs is covered. The figures under it say the same as the colours. */
export function Balance({ covered, asked, missing }: { covered: number; asked: number; missing: number }) {
  const parts: Part[] = [
    { label: 'No invoice', cents: missing, bar: 'bg-missing-bar' },
    { label: 'Asked for', cents: asked, bar: 'bg-asked-bar' },
    { label: 'Covered', cents: covered, bar: 'bg-good-bar' },
  ]
  return (
    <div className="mt-6">
      <div aria-hidden className="flex h-4 gap-0.5 overflow-hidden rounded-full">
        {parts.filter(({ cents }) => cents > 0).map(({ label, cents, bar }) => <span key={label} className={`min-w-1.5 ${bar}`} style={{ flex: `${cents} 0 0` }} />)}
      </div>
      <dl className="mt-3 flex flex-wrap gap-x-10 gap-y-3">
        {parts.map(({ label, cents, bar }) => (
          <div key={label}>
            <dt className="flex items-center gap-2 text-muted"><span aria-hidden className={`size-3 rounded-sm ${bar}`} /> {label}</dt>
            <dd className="text-xl font-bold tabular-nums">{ksh(cents)}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}
