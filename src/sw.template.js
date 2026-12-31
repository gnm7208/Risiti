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
      .then((keys) => {
        const older = keys.filter((key) => key.startsWith('risiti-') && key !== CACHE)
        // A page of the version before may still be loading its files, and would be blank without them.
        return Promise.all(older.slice(0, -1).map((key) => caches.delete(key)))
      })
      .then(() => self.clients.claim()),
  )
})

// These files are the same for everyone. Some servers say they vary, and the saved copy would then be passed over.
const ANY = { ignoreVary: true }

/** This version first, then the one before. */
const saved = (request) =>
  caches
    .open(CACHE)
    .then((cache) => cache.match(request, ANY))
    .then((found) => found ?? caches.match(request, ANY))

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return
  // Every route is the same saved page. Asking the network first would leave a weak signal staring at a blank
  // screen. New versions arrive through the browser's own check of this file, and the app then offers a reload.
  if (request.mode === 'navigate') {
    event.respondWith(saved('/').then((cached) => cached ?? fetch(request)))
    return
  }
  event.respondWith(saved(request).then((cached) => cached ?? fetch(request)))
})
