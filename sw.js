/* LUMIA shop — works offline with the last products seen, always fetches fresh data when online. */
const CACHE = 'lumia-v54';   // v54: the move to lumiaegypt.com · v42: headline free on wide screens · v41: light list first, own fonts, one saved copy of each file · v40: no zoom, no sideways movement · v39: customer reviews and product videos · v38: pictures stay saved when the website is updated; small copies of the photos · v37: groups of products slide on the first screen · v36: bundle pictures · v35: the Light design · v34: one podium, display only · v33: podium sets of similar products · v32: the living podium, shorter home page, honest checkout ·   // v31: footer links to all categories and brands ·   // v30: one way of writing sizes, names without the brand twice ·   // v29: the order is placed on the website, WhatsApp is an optional copy ·   // v28: variant row keeps its order ·   // v27: variants only of the same product ·   // v26: other scents & types · v25: shade dots aligned on the cards · v24: shades & sizes · v23: clean footer logo · v22: no welcome screen, Minova credit in the footer · v21: labelled install-the-app strip and welcome button · v20: welcome fits one phone screen, English first · v19: Minova WhatsApp link · v18: welcome page before the store · v17: filters start results from the top, similar products together · v16: bars hide on every scroll down · v15: roomier product browsing on phones · v14: saving bundles + their category photo · v12: sets from the app · v11: benefit lines, sets, our story · v10: new hero photo · v9: 2026 redesign (hero photo, tab bar) · v6: category & brand pages, filter chips, brand logos, poster banners
const CORE = ['./', 'index.html', 'logo-full.png', 'logo-mark.webp', 'logo-care.webp', 'icon-192.png', 'icon-512.png', 'manifest.webmanifest', 'moved.html'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});
/* pictures have a name of their own that never gets another picture, so they are kept in a separate box that survives every update of the website */
const PICS = 'lumia-pics', KEEP = 700, isPic = p => /\/(images|t|cats|media|stage\/c)\/[^?]+\.(png|jpe?g|webp)$/.test(p);
self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    const old = (await caches.keys()).filter(k => k !== CACHE && k !== PICS);
    if (old.length) { const box = await caches.open(PICS);
      for (const k of old) { try { const c = await caches.open(k); for (const r of (await c.keys()).filter(r => isPic(new URL(r.url).pathname)).slice(-250)) { const x = await c.match(r); if (x) await box.put(r, x); } } catch (err) { /* a full phone: they are simply loaded again */ } await caches.delete(k); } }
    await self.clients.claim();
  })());
});
const cacheFirst = async (req, name = CACHE) => {
  const hit = await caches.match(req);
  if (hit) return hit;
  const res = await fetch(req);
  if (res.ok || res.type === 'opaque') { const copy = res.clone(); caches.open(name).then(async c => { await c.put(req, copy);
    if (name === PICS && Math.random() < .03) { const ks = await c.keys(); for (const k of ks.slice(0, Math.max(0, ks.length - KEEP))) await c.delete(k); } }).catch(() => {}); }   // (the picture does not wait until it is saved)
  return res;
};
const networkFirst = async req => {
  try {
    const res = await fetch(req);
    if (res.ok) (await caches.open(CACHE)).put(new URL(req.url).origin + new URL(req.url).pathname, res.clone());   // one saved copy of each file, always the newest (before, every visit kept another copy of the list)
    return res;
  } catch (e) {
    const hit = await caches.match(req, { ignoreSearch: true });
    if (hit) return hit;
    throw e;
  }
};
/* the move to the shop's own domain: at the old address GitHub forwards everything. Customers who were here before see a short announcement
   that takes their basket along (moved.html). While the new address has no secure connection yet, they keep the shop as it was last seen here. */
const NEW_HOME = 'https://lumiaegypt.com', OLD = /\.github\.io$/.test(location.hostname);
const openPage = async req => {
  const res = await networkFirst(req);
  if (!OLD || res.type !== 'opaqueredirect') return res;
  try { const root = await fetch(new URL('/?moved=' + Date.now(), location.origin), { redirect: 'manual', cache: 'no-store' }); if (root.type !== 'opaqueredirect') return res; } catch (e) { return res; }   // only a missing “/” in the address: nothing moved
  let safe = true; try { await fetch(NEW_HOME + '/icon-192.png?t=' + Date.now(), { mode: 'no-cors', cache: 'no-store' }); } catch (e) { safe = false; }
  const page = await caches.match(safe ? '/moved.html' : new URL(req.url).pathname, { ignoreSearch: true });
  return page || res;
};
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const u = new URL(req.url);
  if (u.origin !== location.origin) {
    if (/fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)) e.respondWith(cacheFirst(req));
    return;
  }
  if (req.mode === 'navigate') { e.respondWith(openPage(req)); return; }
  if (/\.mp4$/.test(u.pathname)) return;   // a film is played straight from the website, never kept
  if (/\/fonts\/[^/]+\.woff2$/.test(u.pathname)) e.respondWith(cacheFirst(req));
  else if (isPic(u.pathname)) e.respondWith(cacheFirst(req, PICS));
  else if (/\.(png|jpg|jpeg|webp)$/.test(u.pathname)) e.respondWith(cacheFirst(req));
  else e.respondWith(networkFirst(req));
});
