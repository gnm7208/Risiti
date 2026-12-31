import type { Found } from './book'
import { isDay } from './dates'
import { parseMoney } from './money'
import { readDigits } from './phone'

export interface MpesaResult {
  found: Found[]
  /** Payments that could not be read. Shown, never dropped in silence. */
  unread: string[]
  /** How many were about something else, such as money received or cash withdrawn. */
  other: number
  /** Codes of payments that were later sent back. */
  reversed: string[]
}

const CODE = String.raw`(?=[A-Z0-9]*[A-Z])[A-Z0-9]{10}`
const MONEY = String.raw`(?:Kshs?|KES)\.?\s*(\d[\d,]*(?:\.\d{1,2})?)`
const NEW_MESSAGE = new RegExp(String.raw`(?=\b${CODE}\s+Confirmed)`, 'i')
const MESSAGE = new RegExp(String.raw`^(${CODE})\s+Confirmed`, 'i')
const PAID = new RegExp(String.raw`${MONEY}\s+(?:sent|paid)\s+to\s+(.{2,90}?)(?:\s+for\s+account\s+(.{1,40}?))?\s*\.?\s+on\s+(?=\d)`, 'i')
const AIRTIME = new RegExp(String.raw`bought\s+${MONEY}\s+of\s+airtime`, 'i')
const DATE = /\bon\s+(\d{1,2})\/(\d{1,2})\/(\d{2,4})\b/i
const REVERSED = new RegExp(String.raw`transaction\s+(${CODE})\s+has\s+been\s+(?:successfully\s+)?reversed`, 'i')
const PHONE = String.raw`(?:\+?254|0)\d{9}|\+?\d{3,6}[*x•]+\d{0,6}`
const LAST_PHONE = new RegExp(String.raw`^(.*?\S)\s+(${PHONE})$`, 'i')

/** A line of an M-PESA statement starts with the code, then the date and time. */
const ROW = String.raw`\b${CODE}\s+\d{4}-\d{2}-\d{2}\s+\d{2}:\d{2}`
const NEW_ROW = new RegExp(`(?=${ROW})`, 'i')
const ROW_START = new RegExp(String.raw`^(${CODE})\s+(\d{4}-\d{2}-\d{2})\s+\d{2}:\d{2}(?::\d{2})?\s+(.*)$`, 'i')
const ROW_END = /^(.*?)\s*\bCompleted\b\s*(.*)$/i
const PAID_TO = /^(?:Pay ?bill|Merchant Payment|Buy Goods|Customer (?:Transfer|Payment|Send Money))\b.*?\bto\b[\s-]*(\S.*)$/i
const NOT_A_COST = /\bcharge\b|\breversal\b|\bfuliza\b|\boverdraft\b/i
const NUMBER_FIRST = new RegExp(String.raw`^(${PHONE}|\d{4,9})\s*-?\s*(\S.*)$`, 'i')
const ACCOUNT = /^(.*?\S)\s+Acc(?:ount)?\.?\s*(?:No\.?)?\s*(\S.*)$/i

const AIRTIME_NAME = 'Safaricom Airtime'

/** "NAIVAS LTD." becomes "Naivas Ltd". Short words with no vowels are initials, such as KPLC, and stay as they are. */
const tidyName = (name: string) =>
  name
    .replace(/[\s.,-]+$/, '')
    .toLowerCase()
    .replace(/[\p{L}\p{N}']+/gu, (word) =>
      /^[^aeiouy\d]{2,4}$/.test(word) && word !== 'ltd' ? word.toUpperCase() : word.charAt(0).toUpperCase() + word.slice(1))
    .slice(0, 80)

function readDay(text: string): string | undefined {
  const parts = DATE.exec(text)
  if (!parts) return undefined
  const [, day, month, year] = parts
  const key = `${year.length === 2 ? `20${year}` : year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`
  return isDay(key) ? key : undefined
}

function make(code: string, day: string | undefined, money: string, name: string, phone?: string, account?: string): Found | undefined {
  const amount = parseMoney(money)
  const digits = phone ? readDigits(phone) : undefined
  if (!amount || !day || !name.trim()) return undefined
  return { code, day, amount, name: tidyName(name), note: account ? `Account ${account.trim()}` : '', ...(digits && { phone: digits }) }
}

/** `undefined` for something else, `null` for a payment that could not be read. */
function readMessage(code: string, message: string): Found | null | undefined {
  const airtime = AIRTIME.exec(message)
  if (airtime) return make(code, readDay(message), airtime[1], AIRTIME_NAME) ?? null
  if (!/\b(?:sent|paid)\s+to\b/i.test(message)) return undefined
  const paid = PAID.exec(message)
  if (!paid) return null
  const [, money, who, account] = paid
  const person = LAST_PHONE.exec(who)
  return make(code, readDay(message), money, person?.[1] ?? who, person?.[2], account) ?? null
}

function readRow(row: string): Found | null | undefined {
  const start = ROW_START.exec(row)
  if (!start) return null
  const [, code, day, rest] = start
  if (NOT_A_COST.test(rest)) return undefined
  const airtime = /^Airtime Purchase/i.test(rest)
  if (!airtime && !PAID_TO.test(rest)) return undefined
  const end = ROW_END.exec(rest)
  if (!end) return null
  const numbers = end[2].match(/-?\d[\d,]*\.\d{2}/g) ?? []
  // Some statements write money out with a minus sign. Others give money in, money out and the balance.
  const money = numbers.find((number) => number.startsWith('-'))?.slice(1) ?? (numbers.length >= 3 ? numbers[1] : numbers[0])
  const when = isDay(day) ? day : undefined
  if (!money) return null
  if (airtime) return make(code.toUpperCase(), when, money, AIRTIME_NAME) ?? null
  const who = (PAID_TO.exec(end[1])?.[1] ?? '').replace(/^Small Business to[\s-]*/i, '')
  const numbered = NUMBER_FIRST.exec(who)
  const named = numbered?.[2] ?? who
  const account = ACCOUNT.exec(named)
  return make(code.toUpperCase(), when, money, account?.[1] ?? named, numbered?.[1], account?.[2]) ?? null
}

/** Read M-PESA messages, or lines copied from an M-PESA statement. Only money paid out counts. */
export function readMpesa(text: string): MpesaResult {
  const found = new Map<string, Found>()
  const unread: string[] = []
  const reversed = new Set<string>()
  let other = 0
  const take = (result: Found | null | undefined, source: string) => {
    if (result === undefined) other += 1
    else if (result === null) unread.push(source)
    else if (!found.has(result.code)) found.set(result.code, result)
  }
  for (const part of text.replace(/\s+/g, ' ').split(NEW_MESSAGE)) {
    const code = MESSAGE.exec(part)?.[1].toUpperCase()
    if (code) {
      const message = part.split(NEW_ROW)[0].trim()
      const back = REVERSED.exec(message)?.[1].toUpperCase()
      if (back) reversed.add(back)
      else take(readMessage(code, message), message)
    }
    for (const row of part.split(NEW_ROW)) if (ROW_START.test(row)) take(readRow(row.trim()), row.trim())
  }
  for (const code of reversed) found.delete(code)
  return { found: [...found.values()], unread, other, reversed: [...reversed] }
}
