// Shows /offline.html when a page can't be reached. It stores only that page,
// never anything from your account.
// Change the version whenever offline.html changes, so phones fetch it again.
const PREFIX = "zvikolabz-offline-"
const CACHE = `${PREFIX}v1`
const PAGE = "/offline.html"
const TIMEOUT_MS = 20000

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.add(new Request(PAGE, { cache: "reload" })))
      .then(() => self.skipWaiting())
  )
})

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys()) if (key.startsWith(PREFIX) && key !== CACHE) await caches.delete(key)
      // Lets the page request start without waiting for this script to wake up.
      if (self.registration.navigationPreload) await self.registration.navigationPreload.enable()
      await self.clients.claim()
    })()
  )
})

self.addEventListener("fetch", (event) => {
  if (event.request.mode !== "navigate" || event.request.method !== "GET") return
  event.respondWith(
    (async () => {
      let timer
      const network = (async () => (await event.preloadResponse) || fetch(event.request))()
      const timeout = new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error("timeout")), TIMEOUT_MS)
      })
      try {
        return await Promise.race([network, timeout])
      } catch (error) {
        network.catch(() => {})
        const page = await caches.match(PAGE)
        if (!page) return Response.error()
        // Phones often claim to be online when they aren't, so tell the page
        // what actually happened instead of letting it guess.
        const slow = error instanceof Error && error.message === "timeout"
        const html = await page.text()
        return new Response(slow ? html.replace("<html", '<html data-slow="true"') : html, {
          headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" },
        })
      } finally {
        clearTimeout(timer)
      }
    })()
  )
})
