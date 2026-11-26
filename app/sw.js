/* Pocket Portuguese - service worker. Suba CACHE a cada mudanca. */
const CACHE = 'pp-v6';
const SHELL = ['./', 'index.html', 'manifest.json', 'css/app.css', 'js/config.js', 'js/access.js', 'js/app.js',
  'data/places.json', 'data/packs.json', 'data/audio.json',
  'fonts/bricolage-700.woff2', 'fonts/bricolage-800.woff2', 'fonts/inter-400.woff2', 'fonts/inter-500.woff2', 'fonts/inter-600.woff2', 'fonts/inter-700.woff2',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png', 'icons/apple-touch-icon.png'];

async function putAll(cache, urls) {
  await Promise.all(urls.map(async (u) => {
    try { if (!(await cache.match(u))) { const r = await fetch(u); if (r.ok) await cache.put(u, r); } } catch (e) {}
  }));
}
async function audioList(ids) {
  const man = await (await fetch('data/audio.json', { cache: 'no-cache' })).json();
  return ids.flatMap((id) => (man[id] || []).map((f) => `audio/${id}/${f}`));
}
self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll(SHELL.map((u) => new Request(u, { cache: 'reload' })));
    try {
      const places = await (await fetch('data/places.json')).json();
      const packs = await (await fetch('data/packs.json')).json();
      let urls = await audioList(places.topics.map((t) => t.id));
      // previa (3 primeiras frases) de cada pacote
      const prev = packs.packs.flatMap((p) => [1, 2, 3].map((n) => `audio/${p.id}/say-0${n}.mp3`));
      await putAll(cache, urls.concat(prev));
    } catch (err) {}
    self.skipWaiting();
  })());
});
self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== CACHE) await caches.delete(k);
    await self.clients.claim();
  })());
});
self.addEventListener('message', (e) => {
  const d = e.data || {};
  if (d.type === 'cache-audio' && Array.isArray(d.ids)) {
    e.waitUntil((async () => { const c = await caches.open(CACHE); await putAll(c, await audioList(d.ids)); })());
  }
});
async function rangeResponse(req, res) {
  const buf = await res.arrayBuffer();
  const m = /bytes=(\d*)-(\d*)/.exec(req.headers.get('range'));
  const size = buf.byteLength;
  let start = m[1] ? parseInt(m[1], 10) : 0;
  let end = m[2] ? parseInt(m[2], 10) : size - 1;
  if (!m[1] && m[2]) { start = size - parseInt(m[2], 10); end = size - 1; }
  end = Math.min(end, size - 1);
  return new Response(buf.slice(start, end + 1), { status: 206, statusText: 'Partial Content', headers: {
    'Content-Type': res.headers.get('Content-Type') || 'audio/mpeg', 'Content-Range': `bytes ${start}-${end}/${size}`, 'Content-Length': String(end - start + 1), 'Accept-Ranges': 'bytes' } });
}
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  if (/\/(api|_mock)\//.test(url.pathname)) return; // API e mock nunca passam pelo cache
  const isAudio = /\.(mp3|woff2|png)$/.test(url.pathname);
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    if (req.mode === 'navigate') {
      try { const r = await fetch(req); if (r.ok) return r; } catch (err) {}
      return (await cache.match('index.html')) || (await cache.match('./')) || Response.error();
    }
    if (isAudio) {
      let hit = await cache.match(req.url);
      if (!hit) {
        try {
          const full = await fetch(new Request(req.url)); // sem Range
          if (full.ok) { await cache.put(req.url, full.clone()); hit = full; }
        } catch (err) { return Response.error(); }
      }
      if (req.headers.get('range') && hit.status === 200) return rangeResponse(req, hit);
      return hit;
    }
    // html/js/css/json: rede primeiro, cache como reserva
    try {
      const r = await fetch(req);
      if (r.ok) cache.put(req, r.clone());
      return r;
    } catch (err) {
      return (await cache.match(req, { ignoreSearch: true })) || Response.error();
    }
  })());
});
