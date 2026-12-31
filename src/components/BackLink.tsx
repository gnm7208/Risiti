import { ArrowLeft } from 'lucide-react'
import { Link } from 'react-router-dom'

export const BackLink = ({ to, children }: { to: string; children: string }) => (
  <Link to={to} className="inline-flex min-h-11 items-center gap-2 font-medium text-muted">
    <ArrowLeft aria-hidden className="size-5" /> {children}
  </Link>
)
