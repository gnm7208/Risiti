/* Built from src/sw.template.js by the plugin in vite.config.ts. */
const CACHE = '__VERSION__'
const FILES = __FILES__

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(FILES.map((file) => new Request(file, { cache: 'reload' }))))
      .then(() => self.skipWaiting()),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((key) => key.startsWith('risiti-') && key !== CACHE).map((key) => caches.delete(key))),
      )
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return
  // Every route is the same saved page. Asking the network first would leave a weak signal staring at a blank
  // screen. New versions arrive through the browser's own check of this file, and the app then offers a reload.
  if (request.mode === 'navigate') {
    event.respondWith(caches.match('/').then((cached) => cached ?? fetch(request)))
    return
  }
  event.respondWith(caches.match(request).then((cached) => cached ?? fetch(request)))
})
