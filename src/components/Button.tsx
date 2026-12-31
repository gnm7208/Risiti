import type { ButtonHTMLAttributes } from 'react'

const shape = 'press inline-flex min-h-12 items-center justify-center gap-2 rounded-full font-semibold whitespace-nowrap'

export const primary = `${shape} hover-deepen bg-accent px-6 text-white disabled:opacity-45`
export const secondary = `${shape} hover-tint border-2 border-line px-5`

export const Button = ({ className = '', ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { 'data-main'?: boolean }) => (
  <button type="button" {...props} className={`${primary} ${className}`} />
)
