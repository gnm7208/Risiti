import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'

export const Receipt = ({ label, children }: { label: string; children: ReactNode }) => (
  <ul aria-label={label} className="receipt divide-y divide-dashed divide-line rounded-t-lg">{children}</ul>
)

interface Props {
  title: ReactNode
  note?: ReactNode
  amount: ReactNode
  tag?: ReactNode
  to: string
  /** Buttons after the amount. */
  children?: ReactNode
}

export const ReceiptRow = ({ title, note, amount, tag, to, children }: Props) => (
  <li className="flex flex-wrap items-center sm:flex-nowrap">
    <Link to={to} className="hover-tint flex min-h-16 min-w-0 flex-1 items-center gap-3 px-4 py-2.5 outline-offset-[-3px]!">
      <span className="min-w-0 flex-1">
        <span className="block font-semibold break-words">{title}</span>
        {note && <span className="block text-sm break-words text-muted">{note}</span>}
      </span>
      <span className="shrink-0 text-right">
        <span className="block font-bold whitespace-nowrap tabular-nums">{amount}</span>
        {tag}
      </span>
    </Link>
    {children}
  </li>
)
