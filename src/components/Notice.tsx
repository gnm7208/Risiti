import type { ReactNode } from 'react'

export const Notice = ({ ok, children }: { ok: boolean; children: ReactNode }) => (
  <p role={ok ? 'status' : 'alert'} className={`rounded-xl px-4 py-3 font-medium ${ok ? 'bg-good-bg text-good' : 'bg-bad-bg text-bad'}`}>{children}</p>
)
