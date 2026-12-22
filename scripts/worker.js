// scripts/offline.mjs prepends the build's files and version.
const scope = self.registration.scope
const prefix = 'little-sparks:' + scope + ':'
const cacheName = prefix + version
const resources = new Set(files.map(file => new URL(file, scope).href))

self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName).then(cache =>
    cache.addAll([...resources].map(url => new Request(url, { cache: 'reload' })))))
})
// Only adopt a waiting release when a player explicitly chooses Update now.
self.addEventListener('message', event => {
  if (event.data?.type === 'LITTLE_SPARKS_ACTIVATE') event.waitUntil(self.skipWaiting())
})
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    await self.clients.claim()
    // Old cache cleanup must not prevent a downloaded game taking over.
    try {
      const keys = await caches.keys()
      await Promise.all(keys.filter(key => key.startsWith(prefix) && key !== cacheName)
        .map(key => caches.delete(key)))
    } catch { /* Retry leftover caches on the next activation. */ }
  })())
})
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return
  const url = new URL(event.request.url)
  url.search = url.hash = ''
  const file = url.href === scope ? scope + 'index.html' : url.href
  if (!resources.has(file)) return
  event.respondWith(caches.open(cacheName).then(async cache =>
    (await cache.match(file)) ?? fetch(event.request)))
})
