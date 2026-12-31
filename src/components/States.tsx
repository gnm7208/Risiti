import type { State } from '../lib/ledger'

const LOOK: Record<State, { label: string; shape: string }> = {
  missing: { label: 'No invoice', shape: 'bg-missing-bg text-missing' },
  asked: { label: 'Asked', shape: 'bg-asked-bg text-asked' },
  have: { label: 'Got it', shape: 'bg-good-bg text-good' },
  exempt: { label: 'Not needed', shape: 'bg-good-bg text-good' },
  unsorted: { label: 'To sort', shape: 'border border-line text-muted' },
  out: { label: 'Not business', shape: 'border border-line text-muted' },
}

export const StateTag = ({ state }: { state: State }) => (
  <span className={`inline-block rounded-md px-2 py-0.5 text-sm font-semibold whitespace-nowrap ${LOOK[state].shape}`}>{LOOK[state].label}</span>
)
