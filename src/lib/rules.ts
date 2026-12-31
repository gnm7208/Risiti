import { EXEMPT, type Exempt, type Rule } from './book'

export const EXEMPT_LIST = Object.entries(EXEMPT) as [Exempt, string][]

/** What a payment is, for a list to pick from. */
export const RULES: [Exclude<Rule, 'unsorted'>, string][] = [
  ['invoice', 'A business cost that needs an invoice'],
  ['out', 'Not a business cost'],
  ...EXEMPT_LIST.map(([rule, label]): [Exempt, string] => [rule, `No invoice needed: ${label.charAt(0).toLowerCase()}${label.slice(1)}`]),
]

export const isRuleChoice = (value: string): value is Exclude<Rule, 'unsorted'> => RULES.some(([rule]) => rule === value)

export const count = (number: number, one: string, many: string): string => `${number.toLocaleString('en-KE')} ${number === 1 ? one : many}`
