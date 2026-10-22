// Retires the service worker that the old installable web version registered
// at /sw.js. A browser that still has it fetches this file on its next update
// check, installs it, and it removes itself and its caches and reloads open
// pages from the network. Without it those browsers would keep serving the old
// cached build indefinitely.
self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) await caches.delete(key)
    await self.registration.unregister()
    for (const client of await self.clients.matchAll({ type: 'window' })) client.navigate(client.url)
  })())
})
