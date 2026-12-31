import { cleanBook, type Book, type Change } from './book'

/**
 * The book lives in IndexedDB, one record for each supplier and payment. Years of payments can outgrow
 * localStorage, and marking one invoice should not have to rewrite them all.
 */
const STORES = ['suppliers', 'payments'] as const

let database: Promise<IDBDatabase> | undefined

const settle = <T>(request: IDBRequest<T>): Promise<T> =>
  new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })

function open(): Promise<IDBDatabase> {
  database ??= new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open('risiti', 1)
    request.onupgradeneeded = () => STORES.forEach((name) => request.result.createObjectStore(name, { keyPath: 'id' }))
    request.onsuccess = () => {
      // Let another tab upgrade or delete the database.
      request.result.onversionchange = () => {
        request.result.close()
        database = undefined
      }
      // The browser can close it too, when the phone runs short of space.
      request.result.onclose = () => (database = undefined)
      resolve(request.result)
    }
    request.onerror = () => reject(request.error)
  })
  database.catch(() => (database = undefined))
  return database
}

/** Run some writes together. Either all of them are kept or none are. */
async function write(work: (table: (name: (typeof STORES)[number]) => IDBObjectStore) => void): Promise<void> {
  const transaction = (await open()).transaction(STORES, 'readwrite')
  const done = new Promise<void>((resolve, reject) => {
    transaction.oncomplete = () => resolve()
    transaction.onabort = () => reject(transaction.error)
  })
  work((name) => transaction.objectStore(name))
  await done
}

export async function readBook(): Promise<Book> {
  const transaction = (await open()).transaction(STORES, 'readonly')
  const [suppliers, payments] = await Promise.all(STORES.map((name) => settle(transaction.objectStore(name).getAll())))
  return cleanBook({ suppliers, payments })
}

export const writeChange = (change: Change): Promise<void> =>
  write((table) => {
    for (const name of STORES) for (const record of change[name] ?? []) table(name).put(record)
    for (const id of change.dropSuppliers ?? []) table('suppliers').delete(id)
    for (const id of change.dropPayments ?? []) table('payments').delete(id)
  })

export const replaceBook = (book: Book): Promise<void> =>
  write((table) => {
    for (const name of STORES) {
      table(name).clear()
      for (const record of book[name]) table(name).put(record)
    }
  })
