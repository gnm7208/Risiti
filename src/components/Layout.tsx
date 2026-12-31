import { ListChecks, Plus, Settings, Store } from 'lucide-react'
import { NavLink, Outlet } from 'react-router-dom'
import { useSaveFailed, useStatus } from '../hooks/useBook'
import { UpdateNotice } from './UpdateNotice'

const PAGES = [
  { to: '/', label: 'To do', icon: ListChecks },
  { to: '/suppliers', label: 'Suppliers', icon: Store },
  { to: '/add', label: 'Add', icon: Plus },
  { to: '/settings', label: 'Settings', icon: Settings },
]

/** Along the bottom on a phone, within reach of a thumb. Along the top on anything wider. */
export function Layout() {
  const failed = useSaveFailed()
  const unreadable = useStatus() === 'unreadable'
  return (
    <div className="flex min-h-dvh flex-col sm:flex-col-reverse sm:justify-end">
      <div className="flex-1 sm:flex-none">
        {failed && (
          <p role="alert" className="bg-bad-bg px-5 py-3 font-medium text-bad">
            Your browser would not save the last change. Its storage may be full. Save a backup in Settings before you close
            this page.
          </p>
        )}
        {unreadable && (
          <p role="alert" className="bg-bad-bg px-5 py-3 font-medium text-bad">
            Your browser would not open your records. Anything you add now may be lost. Close this page and open it again,
            outside a private window.
          </p>
        )}
        <Outlet />
        <UpdateNotice />
      </div>
      <nav aria-label="Main" className="sticky bottom-0 z-10 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] sm:static sm:border-t-0 sm:border-b">
        <ul className="mx-auto flex max-w-3xl items-center sm:gap-2 sm:px-5">
          <li className="mr-auto hidden items-center gap-2 text-xl font-bold sm:flex">
            <img src="/icon.svg" alt="" className="size-8 rounded-lg" /> Risiti
          </li>
          {PAGES.map(({ to, label, icon: Icon }) => (
            <li key={to} className="flex-1 sm:flex-none">
              <NavLink
                to={to}
                end={to === '/'}
                className="flex min-h-14 flex-col items-center justify-center gap-0.5 text-sm font-medium text-muted aria-[current=page]:font-bold aria-[current=page]:text-accent-text sm:flex-row sm:gap-2 sm:px-3 sm:text-base"
              >
                <Icon aria-hidden className="size-5" /> {label}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  )
}

export const page = 'mx-auto max-w-3xl px-5 pt-7 pb-14'
