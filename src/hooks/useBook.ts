import { useSyncExternalStore } from 'react'
import { applyChange, emptyBook, type Book, type Change } from '../lib/book'
import { readBook, replaceBook, writeChange } from '../lib/db'

type Status = 'loading' | 'ready' | 'unreadable'
type Write = { change: Change } | { replace: Book }

let book = emptyBook
let status: Status = 'loading'
let failed = false
/** Not in the database yet, oldest first. Kept after a failure and tried again with the next change. */
let waiting: Write[] = []
let writing: Promise<void> | undefined

const listeners = new Set<() => void>()
const notify = () => listeners.forEach((listener) => listener())
const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

const tabs = typeof BroadcastChannel === 'undefined' ? undefined : new BroadcastChannel('risiti')
const show = (write: Write) => {
  book = 'change' in write ? applyChange(book, write.change) : write.replace
}
tabs?.addEventListener('message', ({ data }: MessageEvent<Write>) => {
  show(data)
  notify()
})

export async function loadBook() {
  try {
    book = await readBook()
    status = 'ready'
  } catch (error) {
    console.warn('The book could not be opened:', error)
    status = 'unreadable'
  }
  notify()
}

async function flush() {
  while (waiting.length > 0) {
    const [next] = waiting
    try {
      await ('change' in next ? writeChange(next.change) : replaceBook(next.replace))
    } catch (error) {
      console.warn('The book could not be saved:', error)
      failed = true
      return
    }
    waiting = waiting.slice(1)
    failed = false
    tabs?.postMessage(next)
  }
}

function queue(write: Write) {
  show(write)
  waiting = [...waiting, write]
  notify()
  // Ask the browser not to clear this app's data when the phone runs low on space.
  void navigator.storage?.persist?.().catch(() => undefined)
  writing ??= flush().finally(() => {
    writing = undefined
    notify()
  })
}

/** Write in the book. It shows at once and is saved behind. If saving fails, a warning stays until it works. */
export const changeBook = (make: (book: Book) => Change) => queue({ change: make(book) })
export const openBook = (next: Book) => queue({ replace: next })
/** Wait until everything written so far has been saved or has failed. */
export const saved = async () => {
  await writing
}

export const getBook = () => book
export const useBook = (): Book => useSyncExternalStore(subscribe, getBook)
export const useStatus = (): Status => useSyncExternalStore(subscribe, () => status)
export const useSaveFailed = (): boolean => useSyncExternalStore(subscribe, () => failed)
