// Lochfrass! – Offline-Helfer (Service Worker)
// Er legt das ganze Spiel auf dem Gerät ab. Danach startet es schnell und auch ohne Internet.
//
// Eine Versionsnummer zum Hochzählen gibt es nicht: Nach jedem Start vergleicht er die gespeicherten Dateien mit dem Server.
// Hat sich etwas geändert, lädt er alles in ein neues Fach und schaltet erst um, wenn jede Datei da ist. Alte und neue Dateien mischen sich so nie.
const VOR = 'lochfrass-';   // Alle Projekte auf wordenbeck.github.io teilen sich einen Speicher: Hier werden nur Fächer mit diesem Anfang angefasst
const START = new URL('./', location).href, MARKE = START + 'fertig';   // die Marke liegt nur in vollständigen Fächern
const DATEIEN = ['./', 'manifest.json', 'icon-180.png', 'icon-192.png',
  ...['main', 'kit', 'render', 'loch', 'mund', 'gesicht', 'effekte', 'leben', 'physics', 'props', 'avatars', 'kamera'].map(n => `js/${n}.js`),
  ...['vorstadt', 'bucht', 'hof', 'rummel', 'mond'].flatMap(w => [`js/world-${w}.js`, `bilder/${w}.webp`, `bilder/${w}-klein.webp`]),
  'vendor/three/three.module.js', 'vendor/three/addons/geometries/RoundedBoxGeometry.js', 'vendor/rapier/rapier.mjs',
].map(u => new URL(u, START).href);

// Das gültige Fach: das neueste, das vollständig ist. nr = seine Nummer (Zeitpunkt des Speicherns)
let offen = null, nr = '';
async function fach() {
  if (offen) return offen;
  for (const n of (await caches.keys()).filter(k => k.startsWith(VOR)).sort().reverse()) {
    const c = await caches.open(n); if (await c.match(MARKE)) { nr = n.slice(VOR.length); return offen = c; }
  }
  return null;
}

// Mit dem Server vergleichen und bei Bedarf alles neu speichern
async function abgleich() {
  offen = null;   // neu nachsehen: Ein anderes Projekt könnte den gemeinsamen Speicher leergeräumt haben
  const alt = await fach(), liste = [...new Set([...DATEIEN, ...(alt ? await alt.keys() : []).map(r => r.url)])].filter(u => u !== MARKE);
  let L;   // je Datei: Adresse, Antwort, Lage
  try {
    L = await Promise.all(liste.map(async u => {
      const a = alt && await alt.match(u), tag = a && a.headers.get('etag');   // etag = Kennung der gespeicherten Datei. Passt sie noch, antwortet der Server nur „304, unverändert“
      const r = await fetch(u, tag ? { cache: 'no-store', headers: { 'If-None-Match': tag } } : { cache: 'no-cache' });
      if (r.status === 304) return [u, a, 'gleich'];
      if (r.status === 404) return [u, r, 'weg'];
      if (!r.ok) throw new Error(u);
      return [u, r, !a ? 'fehlt' : await gleich(a, r.clone()) ? 'neue Kennung' : 'anders'];
    }));
  } catch { return; }   // kein Internet oder Schluckauf beim Server: Alles bleibt, wie es ist
  if (L.some(([u, , l]) => u === START && l === 'weg')) return;
  if (alt && !L.some(([, , l]) => l === 'anders')) { await Promise.all(L.filter(([, , l]) => l === 'fehlt' || l === 'neue Kennung').map(([u, r]) => alt.put(u, r))); return; }
  const jetzt = String(Date.now()), name = VOR + jetzt, neu = await caches.open(name);
  await Promise.all(L.filter(([, , l]) => l !== 'weg').map(([u, r]) => neu.put(u, r)));
  await neu.put(MARKE, new Response('ja'));
  offen = neu; nr = jetzt;
  for (const k of await caches.keys()) if (k.startsWith(VOR) && k < name) await caches.delete(k);
}
async function gleich(a, b) {
  const [x, y] = (await Promise.all([a.arrayBuffer(), b.arrayBuffer()])).map(p => new Uint8Array(p));
  return x.length === y.length && x.every((v, i) => v === y[i]);
}

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(clients.claim()));
let laeuft = null;
self.addEventListener('message', e => {   // Das Spiel fragt nach, sobald es fertig geladen ist. Die Antwort nennt die Nummer der gespeicherten Version
  if (e.data !== 'pruefen') return;
  laeuft ??= abgleich().catch(() => {}).finally(() => laeuft = null);
  e.waitUntil(laeuft.then(async () => { const c = await fach(), s = c && await c.match(START); if (s) e.source.postMessage({ nr, stand: s.headers.get('last-modified') }); }));
});
self.addEventListener('fetch', e => {
  const r = e.request, seite = r.mode === 'navigate', u = r.url.split(/[?#]/)[0].replace(/\/~\d+\//, '/');
  if (r.method !== 'GET' || !u.startsWith(START) || (seite && u !== START && u !== START + 'index.html')) return;
  e.respondWith(antwort(r, seite ? START : u, seite));
});
async function antwort(r, u, seite) {
  const c = await fach(); let a = c && await c.match(u);
  if (!a) {
    a = await fetch(seite ? r : u);
    if (c && a.ok) c.put(u, a.clone()).catch(() => {});   // Datei fehlt in der Liste oben: trotzdem mitspeichern
  }
  if (!c || !a.ok) return a;
  // Jede Version bekommt eigene Adressen (~Nummer/js/…). Sonst nimmt der Browser beim Neuladen die alten Programmdateien aus seinem Arbeitsspeicher.
  // Dafür muss die Antwort neu verpackt werden: Die gespeicherte bringt ihre ursprüngliche Adresse mit, und daran hängen die Adressen aller weiteren Module.
  const inhalt = seite ? (await a.text()).replace('src="js/', `src="~${nr}/js/`).replaceAll('"./vendor/', `"./~${nr}/vendor/`) : a.body;
  return new Response(inhalt, { headers: { 'content-type': a.headers.get('content-type') || 'application/octet-stream' } });
}
