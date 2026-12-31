import { useId, useRef, type ReactNode } from 'react'
import { Button, secondary } from './Button'

interface Props {
  /** Shows only this. The label is then read out instead of shown. */
  icon?: ReactNode
  label: string
  title: string
  text: string
  confirm: string
  onConfirm: () => void
}

/** A button for something that cannot be undone. It asks first, and the safe answer has the focus. */
export function ConfirmButton({ icon, label, title, text, confirm, onConfirm }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const id = useId()
  return (
    <>
      <button
        type="button"
        onClick={() => dialog.current?.showModal()}
        aria-label={icon ? label : undefined}
        className={icon ? 'press hover-tint grid size-11 place-items-center rounded-full text-muted' : secondary}
      >
        {icon ?? label}
      </button>
      <dialog
        ref={dialog}
        aria-labelledby={id}
        className="m-auto w-[min(26rem,calc(100vw-2.5rem))] rounded-3xl bg-surface p-6 text-ink backdrop:bg-black/50"
      >
        <h2 id={id} className="text-2xl font-bold">{title}</h2>
        <p className="mt-2 text-muted">{text}</p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Button onClick={() => dialog.current?.close()} className="flex-auto">Keep it</Button>
          <button
            type="button"
            onClick={() => {
              dialog.current?.close()
              onConfirm()
            }}
            className={`${secondary} flex-auto text-bad`}
          >
            {confirm}
          </button>
        </div>
      </dialog>
    </>
  )
}
