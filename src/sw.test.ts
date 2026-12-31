import { expect, it } from 'vitest'
import source from './sw.template.js?raw'

type Handler = (event: Record<string, unknown>) => void

/** Runs the worker against a pretend cache: names in the order they were made, each with the addresses it holds. */
function start(version: string, stored: Record<string, string[]>) {
  const find = (name: string, key: unknown) => {
    const url = typeof key === 'string' ? key : new URL((key as Request).url).pathname
    return stored[name]?.includes(url) ? `${name}:${url}` : undefined
  }
  const caches = {
    open: async (name: string) => ({ match: async (key: unknown) => find(name, key) }),
    match: async (key: unknown) => Object.keys(stored).map((name) => find(name, key)).find(Boolean),
    keys: async () => Object.keys(stored),
    delete: async (name: string) => delete stored[name],
  }
  const handlers: Record<string, Handler> = {}
  const self = {
    addEventListener: (type: string, handler: Handler) => (handlers[type] = handler),
    clients: { claim: async () => undefined },
    location: { origin: 'https://app.test' },
  }
  new Function('self', 'caches', 'fetch', source.replace('__VERSION__', version).replace('__FILES__', '[]'))(self, caches, async () => 'network')
  return {
    activate: () => new Promise((resolve) => handlers.activate({ waitUntil: resolve })),
    get: (path: string, mode = 'cors') =>
      new Promise((resolve) => handlers.fetch({ request: { method: 'GET', url: `https://app.test${path}`, mode }, respondWith: resolve })),
  }
}

it('keeps the files of the version before, so a page that is still opening does not go blank', async () => {
  const stored = { 'other-1': ['/'], 'risiti-1': ['/', '/a.js'], 'risiti-2': ['/', '/b.js'], 'risiti-3': ['/', '/c.js'] }
  const worker = start('risiti-3', stored)
  await worker.activate()
  expect(Object.keys(stored)).toEqual(['other-1', 'risiti-2', 'risiti-3'])
  expect(await worker.get('/b.js')).toBe('risiti-2:/b.js')
  expect(await worker.get('/settings', 'navigate')).toBe('risiti-3:/')
  expect(await worker.get('/new.js')).toBe('network')
})
