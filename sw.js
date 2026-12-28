/* LUMIA shop — works offline with the last products seen, always fetches fresh data when online. */
const CACHE = 'lumia-v37';   // v37: groups of products slide on the first screen · v36: bundle pictures · v35: the Light design · v34: one podium, display only · v33: podium sets of similar products · v32: the living podium, shorter home page, honest checkout ·   // v31: footer links to all categories and brands ·   // v30: one way of writing sizes, names without the brand twice ·   // v29: the order is placed on the website, WhatsApp is an optional copy ·   // v28: variant row keeps its order ·   // v27: variants only of the same product ·   // v26: other scents & types · v25: shade dots aligned on the cards · v24: shades & sizes · v23: clean footer logo · v22: no welcome screen, Minova credit in the footer · v21: labelled install-the-app strip and welcome button · v20: welcome fits one phone screen, English first · v19: Minova WhatsApp link · v18: welcome page before the store · v17: filters start results from the top, similar products together · v16: bars hide on every scroll down · v15: roomier product browsing on phones · v14: saving bundles + their category photo · v12: sets from the app · v11: benefit lines, sets, our story · v10: new hero photo · v9: 2026 redesign (hero photo, tab bar) · v6: category & brand pages, filter chips, brand logos, poster banners
const CORE = ['./', 'index.html', 'logo-full.png', 'logo-mark.webp', 'logo-care.webp', 'icon-192.png', 'icon-512.png', 'manifest.webmanifest'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
const cacheFirst = async req => {
  const hit = await caches.match(req);
  if (hit) return hit;
  const res = await fetch(req);
  if (res.ok || res.type === 'opaque') (await caches.open(CACHE)).put(req, res.clone());
  return res;
};
const networkFirst = async req => {
  try {
    const res = await fetch(req);
    if (res.ok) (await caches.open(CACHE)).put(req, res.clone());
    return res;
  } catch (e) {
    const hit = await caches.match(req, { ignoreSearch: true });
    if (hit) return hit;
    throw e;
  }
};
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const u = new URL(req.url);
  if (u.origin !== location.origin) {
    if (/fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)) e.respondWith(cacheFirst(req));
    return;
  }
  if (u.pathname.includes('/images/') || /\.(png|jpg|jpeg|webp)$/.test(u.pathname)) e.respondWith(cacheFirst(req));
  else e.respondWith(networkFirst(req));
});
