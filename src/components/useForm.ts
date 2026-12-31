import { useState, type SyntheticEvent } from 'react'

export type Errors = Record<string, string | undefined>
type Read = (name: string) => string

/** Read a plain form, show what is wrong next to each box, and move to the first problem. */
export function useForm(save: (read: Read) => Errors | void) {
  const [errors, setErrors] = useState<Errors>({})
  const onSubmit = (event: SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault()
    const form = event.currentTarget
    const data = new FormData(form)
    const found = save((name) => String(data.get(name) ?? '').trim()) ?? {}
    setErrors(found)
    const first = Object.keys(found).find((name) => found[name])
    const input = first ? form.elements.namedItem(first) : null
    if (input instanceof HTMLElement) input.focus()
  }
  return { errors, onSubmit }
}
