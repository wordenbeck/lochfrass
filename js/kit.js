// Lochfrass! – Baukasten: alles, was die Welten zum Bauen brauchen
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
export { THREE };

// ================= Karte =================
export const MAP = 90;                          // Karte geht von -90 bis +90
export const ROADS = [-60, -30, 0, 30, 60];     // Straßen bzw. Wege, in beide Richtungen
export const BLOCKS = [-75, -45, -15, 15, 45, 75];
export const INK = '#1d2433';                   // Konturfarbe
export const FH = 3;                            // Höhe einer Etage
export let LANE = 0.9;                          // Abstand der Fahrspur von der Straßenmitte
export let HALT = 5;                            // Haltelinie: so weit vor der Kreuzungsmitte (mit Zebrastreifen 7,6)
// Ganz am Ende des Weltbaus: geparkte Fahrzeuge an den Rand rücken und die Spuren so breit machen, dass alle aneinander vorbeikommen.
// Erst zum Schluss, damit die übrige Anordnung der Welt gleich bleibt.
const PARKER = [];
export const geparkt = (o, rc, ax) => { PARKER.push([o, rc, ax]); return o; };
export function strassenOrdnen(spur, rand) { LANE = spur;
  for (const [o, rc, ax] of PARKER) { const p = o.g.position, k = ax === 'x' ? 'z' : 'x'; p[k] = rc + Math.sign(p[k] - rc) * rand; } PARKER.length = 0;
  // Bäume, Kristalle und Felsen, die mitten auf der Fahrbahn stehen, rücken an die nächste freie Stelle neben der Straße
  for (const o of objects) { if (o.walk || o.drive || o === BOSS || o.rad < 0.6) continue; const p = o.g.position;
    for (const [k, l] of [['x', 'z'], ['z', 'x']]) { const rc = ROADS.find(r => Math.abs(p[k] - r) < 2); if (rc === undefined) continue;
      const s = Math.sign(p[k] - rc) || 1, weg = Math.sign(p[l] - ROADS.reduce((a, r) => Math.abs(r - p[l]) < Math.abs(a - p[l]) ? r : a)) || 1; let ziel = null;
      for (const d of [4.9, 5.6, 6.3, 7]) for (const v of [0, 1.2, 2.4]) for (const u of [s, -s]) { if (ziel) break; const q = { x: 0, z: 0 }; q[k] = rc + u * d; q[l] = p[l] + weg * v; if (!inBlocked(q.x, q.z) && isFree(q.x, q.z, o.rad * 0.7)) ziel = q; }
      if (ziel) { p.x = ziel.x; p.z = ziel.z; gridAdd(o); } } }
  // Fahrende Fahrzeuge: beim Start steht keins in einem anderen und jedes vor seiner Haltelinie
  const F = objects.filter(o => o.drive);
  F.forEach((o, i) => { const c = o.drive, p = o.g.position, [k, l] = c.ax === 'x' ? ['x', 'z'] : ['z', 'x']; p[l] = laneOf(c.ax, c.rc, c.dir);
    const eng = () => ROADS.some(r => Math.abs(p[k] - r) < HALT + o.hl + 0.4) || F.some((q, j) => j < i && q.drive.ax === c.ax && q.drive.rc === c.rc && q.drive.dir === c.dir && Math.abs(q.g.position[k] - p[k]) < o.hl + q.hl + 1.5);
    for (let n = 0; n < 90 && eng(); n++) { p[k] += 1.9; if (p[k] > MAP - 8) p[k] = 8 - MAP; } }); }
export const laneOf = (ax, rc, dir) => ax === 'x' ? rc + dir * LANE : rc - dir * LANE;

// ================= Zufall mit festem Startwert: jede Welt sieht immer gleich aus =================
let seed = 7, lseed = 99;
export const setSeed = s => { seed = s; lseed = s * 7919 + 13; };
export const rnd = () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
  t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export const R = (a, b) => a + rnd() * (b - a);
export const pick = a => a[Math.floor(rnd() * a.length)];
// Zweiter Zufall nur fürs Aussehen (Frisur, Fensterläden, Rucksack …). Er ändert nichts an der Anordnung der Welt:
// Häuser, Autos und Leute stehen weiter an denselben Stellen.
const lrnd = () => { lseed |= 0; lseed = lseed + 0x6D2B79F5 | 0; let t = Math.imul(lseed ^ lseed >>> 15, 1 | lseed);
  t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export const LR = (a, b) => a + lrnd() * (b - a);
export const lpick = a => a[Math.floor(lrnd() * a.length)];
export const chance = p => lrnd() < p;
export const rand = (a, b) => a + Math.random() * (b - a);
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// ================= Szene, Materialien =================
export const scene = new THREE.Scene();
export const NO_OUTLINE = { outlineParameters: { visible: false } };
export function canvasTex(size, draw, h = size) {
  const c = document.createElement('canvas'); c.width = size; c.height = h; const x = c.getContext('2d'); draw(x, size, h);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
// Cel-Shading: Licht in 3 harten Stufen statt weichem Verlauf
export const gradMap = (() => { const t = new THREE.DataTexture(new Uint8Array([110, 190, 255]), 3, 1, THREE.RedFormat);
  t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
export const toon = (o = {}) => new THREE.MeshToonMaterial({ gradientMap: gradMap, ...o });
// Weiches, nahtloses Rauschen (Wolkenschatten, Flecken im Rasen): zwei Schichten Zufallswerte, dazwischen sanft überblendet
export const RAUSCH = (() => {
  const n = 128, d = new Uint8Array(n * n), layer = c => { const g = Array.from({ length: c * c }, () => Math.random()), sm = t => t * t * (3 - 2 * t);
    return (x, y) => { const i = Math.floor(x * c), j = Math.floor(y * c), a = sm(x * c - i), b = sm(y * c - j), G = (p, q) => g[(p % c) + (q % c) * c];
      return (G(i, j) * (1 - a) + G(i + 1, j) * a) * (1 - b) + (G(i, j + 1) * (1 - a) + G(i + 1, j + 1) * a) * b; }; };
  const L = [layer(5), layer(11), layer(23)];
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) d[y * n + x] = 255 * (L[0](x / n, y / n) * 0.55 + L[1](x / n, y / n) * 0.3 + L[2](x / n, y / n) * 0.15);
  const t = new THREE.DataTexture(d, n, n, THREE.RedFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter;
  t.generateMipmaps = true; t.needsUpdate = true; return t;
})();
// Werte, die alle Shader gemeinsam benutzen: Zeit, Rauschen, Stärke der Wolkenschatten, Dunst außerhalb der Karte
export const U = { uT: { value: 0 }, uAmpel: { value: 0 }, uRausch: { value: RAUSCH }, uWolken: { value: 1 }, uPx: { value: 1500 }, uSink: { value: 0.2 }, uDeck: { value: 1 } };
export const shade = (hex, f) => '#' + new THREE.Color(hex).multiplyScalar(f).getHexString();

// Ein gemeinsames Material für alle Objekte: Die Farbe steckt in den Ecken (Vertex-Farben),
// Fenster kommen aus einer weißen Textur-Kachel. Alles andere nutzt eine weiße Stelle der Kachel.
// Jede Kachel ist eine Fensterachse × eine Etage (256 px). WICHTIG: Rund um die Stelle (0.06 | 0.5),
// also links in der Mitte, bleibt jede Kachel rein weiß. Dort holen sich alle anderen Teile ihre Farbe (siehe P()).
const ink = (x, w, a = 1) => { x.strokeStyle = INK; x.lineWidth = w; x.lineJoin = 'round'; x.globalAlpha = a; };
function winBase(x, s, floor = '#e9e4da') { x.fillStyle = '#ffffff'; x.fillRect(0, 0, s, s); x.fillStyle = floor; x.fillRect(0, s - 10, s, 10); }
function glassFill(x, x0, y0, w, h, top = '#4fa6e3', bot = '#bfe9ff') {
  const g = x.createLinearGradient(0, y0, 0, y0 + h); g.addColorStop(0, top); g.addColorStop(1, bot); x.fillStyle = g; x.fillRect(x0, y0, w, h);
}
function shine(x, x0, y0, w, h) {   // zwei schräge Lichtstreifen auf dem Glas
  x.save(); x.beginPath(); x.rect(x0, y0, w, h); x.clip(); x.fillStyle = 'rgba(255,255,255,.55)';
  for (const [o, b] of [[0.28, 0.12], [0.5, 0.05]]) { const a = x0 + w * o; x.beginPath(); x.moveTo(a, y0 + h); x.lineTo(a + h * 0.45, y0); x.lineTo(a + h * 0.45 + w * b, y0); x.lineTo(a + w * b, y0 + h); x.fill(); }
  x.restore();
}
// Wohnhaus: Fenster mit Faschen, Sturz, Gardinen, Sprossen und Fensterbank
const WIN = canvasTex(256, (x, s) => {
  winBase(x, s);
  x.fillStyle = '#e9e2d5'; x.fillRect(66, 44, 124, 134); ink(x, 2.5, 0.3); x.strokeRect(66, 44, 124, 134); x.globalAlpha = 1;   // Faschen
  x.fillStyle = '#ddd3c2'; x.fillRect(60, 32, 136, 15); ink(x, 3); x.strokeRect(60, 32, 136, 15); x.globalAlpha = 1;   // Sturz
  x.fillStyle = '#ffffff'; x.fillRect(76, 52, 104, 126);                                                                // Rahmen
  glassFill(x, 84, 60, 88, 110);
  x.fillStyle = '#fff3df';                                                                                              // Gardinen
  x.beginPath(); x.moveTo(84, 60); x.lineTo(106, 60); x.quadraticCurveTo(102, 112, 93, 126); x.lineTo(100, 170); x.lineTo(84, 170); x.fill();
  x.beginPath(); x.moveTo(172, 60); x.lineTo(150, 60); x.quadraticCurveTo(154, 112, 163, 126); x.lineTo(156, 170); x.lineTo(172, 170); x.fill();
  x.fillRect(84, 60, 88, 9);
  x.strokeStyle = 'rgba(170,130,80,.35)'; x.lineWidth = 1.5;
  for (const fx of [89, 96, 160, 167]) { x.beginPath(); x.moveTo(fx, 70); x.lineTo(fx, 168); x.stroke(); }
  shine(x, 100, 69, 56, 101);
  x.fillStyle = 'rgba(20,40,70,.22)'; x.fillRect(84, 60, 88, 6); x.fillRect(84, 60, 6, 110);                         // Laibung (Schatten)
  x.fillStyle = '#ffffff'; x.fillRect(125, 60, 6, 110); x.fillRect(84, 100, 88, 6);                                   // Sprossen
  ink(x, 2); x.strokeRect(84, 60, 88, 110); ink(x, 3.5); x.strokeRect(76, 52, 104, 126);
  x.globalAlpha = 1; x.fillStyle = 'rgba(0,0,0,.13)'; x.fillRect(72, 190, 112, 7);                                   // Schatten unter der Bank
  x.fillStyle = '#ffffff'; x.fillRect(70, 178, 116, 12); ink(x, 3); x.strokeRect(70, 178, 116, 12); x.globalAlpha = 1;   // Fensterbank
});
// Wohnblock: breite Fenster mit dunklem Rahmen, Oberlicht, halb heruntergelassener Jalousie und Geschossband
const WIN_FLAT = canvasTex(256, (x, s) => {
  winBase(x, s, '#dcdfe5'); x.fillStyle = '#e8ebf0'; x.fillRect(0, s - 30, s, 20);
  x.fillStyle = '#5b6474'; x.fillRect(56, 38, 144, 164);
  glassFill(x, 63, 45, 130, 150, '#4a9fdc', '#c6ecff');
  x.fillStyle = '#f3f0e9'; x.fillRect(63, 45, 64, 58);                                                                 // Jalousie
  x.strokeStyle = 'rgba(120,110,95,.45)'; x.lineWidth = 1.5;
  for (let ly = 51; ly < 103; ly += 6) { x.beginPath(); x.moveTo(63, ly); x.lineTo(127, ly); x.stroke(); }
  x.fillStyle = '#fff3df'; x.fillRect(176, 45, 17, 150);                                                               // Vorhang
  shine(x, 131, 45, 45, 150); shine(x, 63, 103, 64, 47);
  x.fillStyle = 'rgba(20,40,70,.25)'; x.fillRect(63, 45, 130, 6);
  x.fillStyle = '#5b6474'; x.fillRect(125, 45, 6, 150); x.fillRect(63, 150, 130, 6);                                  // Pfosten + Kämpfer
  ink(x, 3.5); x.strokeRect(56, 38, 144, 164); x.globalAlpha = 1;
  x.fillStyle = '#cfd5de'; x.fillRect(50, 202, 156, 9); ink(x, 2.5); x.strokeRect(50, 202, 156, 9); x.globalAlpha = 1;   // Blech-Fensterbank
});
// Laden im Erdgeschoss: Schaufenster mit Regalen voller bunter Waren
const WIN_SHOP = canvasTex(256, (x, s) => {
  winBase(x, s); x.fillStyle = '#d6cebf'; x.fillRect(0, 212, s, 34);                                                  // Sockel
  x.fillStyle = '#3a4152'; x.fillRect(40, 58, 200, 154);
  glassFill(x, 47, 65, 186, 140, '#2f5d86', '#86c6ea');
  const GOODS = ['#ff5a4e', '#ffd23f', '#3fae6b', '#4f8bff', '#ff7ac6', '#ff8a3d', '#ffffff', '#9b6bff'];
  for (const sy of [112, 158, 200]) {
    for (let gx = 52; gx < 226;) { const gw = 9 + Math.floor(Math.random() * 3) * 4, gh = 12 + Math.random() * 14;
      x.fillStyle = GOODS[Math.floor(Math.random() * GOODS.length)]; x.fillRect(gx, sy - gh, gw, gh); gx += gw + 3; }
    x.fillStyle = '#efe4cf'; x.fillRect(47, sy, 186, 5);
  }
  shine(x, 47, 65, 186, 140);
  x.fillStyle = '#3a4152'; x.fillRect(137, 65, 6, 140);
  ink(x, 3.5); x.strokeRect(40, 58, 200, 154); x.globalAlpha = 1;
});
// Mondbasis: Wandplatten mit Fugen und Nieten, abgerundete Fenster, dahinter Lampe, Regal und eine Zimmerpflanze
const WIN_MOND = canvasTex(256, (x, s) => {
  winBase(x, s, '#d3d9e4'); x.fillStyle = '#dde2ec'; x.fillRect(0, 26, s, 4); x.fillRect(0, 214, s, 4); x.fillRect(238, 0, 4, s);
  x.fillStyle = '#c2cad8'; for (const a of [36, 92, 164, 220]) for (const b of [15, 229]) { x.beginPath(); x.arc(a, b, 3.4, 0, 7); x.fill(); }
  rrect(x, 46, 52, 164, 140, 42); x.fillStyle = '#aeb7c8'; x.fill(); ink(x, 3.5); x.stroke(); x.globalAlpha = 1;
  rrect(x, 57, 63, 142, 118, 33); x.fillStyle = '#3a4152'; x.fill();
  x.save(); rrect(x, 63, 69, 130, 106, 28); x.clip(); glassFill(x, 63, 69, 130, 106, '#3f86c9', '#bdf1ff');
  const g = x.createRadialGradient(128, 72, 4, 128, 72, 78); g.addColorStop(0, 'rgba(255,240,170,.95)'); g.addColorStop(1, 'rgba(255,240,170,0)'); x.fillStyle = g; x.fillRect(63, 69, 130, 106);
  x.fillStyle = '#fffbe0'; x.fillRect(100, 69, 56, 7);                                                                 // Deckenlampe
  x.fillStyle = 'rgba(40,60,100,.55)'; x.fillRect(63, 128, 52, 5); x.fillRect(70, 112, 9, 16); x.fillRect(82, 106, 8, 22); x.fillRect(93, 116, 12, 12);   // Regal
  x.fillStyle = '#d9774a'; x.fillRect(158, 152, 24, 24); x.fillStyle = '#3fae4b'; for (const [a, b, r] of [[170, 140, 15], [158, 146, 9], [182, 145, 10], [170, 126, 9]]) { x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); }
  shine(x, 63, 69, 130, 106); x.fillStyle = 'rgba(20,40,70,.28)'; x.fillRect(63, 69, 130, 5); x.restore();
  ink(x, 2.5, 0.8); rrect(x, 63, 69, 130, 106, 28); x.stroke(); x.globalAlpha = 1;
});
// Dachziegel: zwei versetzte Reihen. Oben in jeder Reihe ein heller Streifen, unten eine Schattenkante.
// Der helle Streifen der zweiten Reihe liegt genau auf v = 0.5, dort holen sich Schornstein, Giebel usw. ihre Farbe.
const ROOF = canvasTex(128, (x, s) => {
  x.fillStyle = '#ffffff'; x.fillRect(0, 0, s, s);
  const row = (y0, off) => {
    const g = x.createLinearGradient(0, y0 + 12, 0, y0 + 58); g.addColorStop(0, '#f2f2f2'); g.addColorStop(1, '#cdcdcd');
    x.fillStyle = g; x.fillRect(0, y0 + 12, s, 46);
    x.fillStyle = '#8a8a8a'; x.fillRect(0, y0 + 57, s, 7);
    for (let k = -1; k < 3; k++) { const jx = off + k * 64; x.fillStyle = '#a9a9a9'; x.fillRect(jx - 2, y0 + 12, 4, 46); x.fillStyle = 'rgba(255,255,255,.5)'; x.fillRect(jx + 2, y0 + 12, 3, 46); }
  };
  row(-6, 0); row(58, 32); row(122, 0);
});
export const MAT = toon({ map: WIN, vertexColors: true });
export const MAT_FLAT = toon({ map: WIN_FLAT, vertexColors: true });
export const MAT_SHOP = toon({ map: WIN_SHOP, vertexColors: true });
export const MAT_MOND = toon({ map: WIN_MOND, vertexColors: true });
export const ROOF_MAT = toon({ map: ROOF, vertexColors: true });

// ================= Grundformen =================
function prismGeo() { const s = new THREE.Shape(); s.moveTo(-0.5, 0); s.lineTo(0.5, 0); s.lineTo(0, 1); s.closePath();
  return new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false }).translate(0, 0, -0.5); }
// Fläche aus Punkten (x | y), 1 tief in z (mittig): Autoprofile, Fensterformen …
export function extrudeXY(pts) { const s = new THREE.Shape(); pts.forEach(([a, b], i) => i ? s.lineTo(a, b) : s.moveTo(a, b)); s.closePath();
  return new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false }).translate(0, 0, -0.5); }
function finGeo() { const s = new THREE.Shape(); s.moveTo(-0.5, 0); s.lineTo(0.5, 0); s.quadraticCurveTo(0.05, 0.4, -0.25, 1); s.closePath();
  return new THREE.ExtrudeGeometry(s, { depth: 0.12, bevelEnabled: false }).translate(0, 0, -0.06); }
// Etage einer Tanne: Kegel mit gezacktem Rand, abwechselnd lange und kurze Zweige. Von oben sieht er aus wie ein Stern.
function tannenGeo(n = 9) {
  const pos = [], tri = (a, b, c) => pos.push(...a, ...b, ...c), ring = Array.from({ length: 2 * n }, (_, i) => { const f = i / n * Math.PI, r = i % 2 ? 0.74 : 1; return [Math.cos(f) * r, i % 2 ? -0.4 : -0.5, Math.sin(f) * r]; });
  for (let i = 0; i < 2 * n; i++) { const a = ring[i], b = ring[(i + 1) % (2 * n)]; tri([0, 0.5, 0], b, a); tri([0, -0.36, 0], a, b); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); return g;
}
// Blüte von oben: fünf runde Blätter, flach
function bluetenGeo() { const s = new THREE.Shape(), n = 30; for (let i = 0; i < n; i++) { const f = i / n * 6.28319, r = 0.5 + 0.5 * Math.sqrt(Math.abs(Math.cos(2.5 * f))); i ? s.lineTo(Math.cos(f) * r, Math.sin(f) * r) : s.moveTo(r, 0); } s.closePath();
  return new THREE.ShapeGeometry(s).rotateX(-Math.PI / 2); }
// Blatt: spitz zulaufend, in der Mitte leicht geknickt (Länge 1 in +x, Breite 1). Von beiden Seiten sichtbar
function blattGeo() { const pos = [], L = [[0, 0.1], [0.3, 0.5], [0.65, 0.38], [1, 0]];
  for (let i = 0; i < 3; i++) { const [a, w] = L[i], [b, v] = L[i + 1], ya = -a * a * 0.35, yb = -b * b * 0.35;
    for (const q of [-1, 1]) for (const T of [[[a, ya, 0], [b, yb, 0], [b, yb - v * 0.25, q * v]], [[a, ya, 0], [b, yb - v * 0.25, q * v], [a, ya - w * 0.25, q * w]]]) { const [A, B, C] = T; pos.push(...A, ...B, ...C, ...A, ...C, ...B); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); return g; }
// Palmwedel: gebogen, gezackter Rand, wie ein flaches Dach geknickt (Länge 1 in +x). Geschlossene Form, damit die Konturlinie stimmt
function palmGeo() {
  const n = 7, pos = [], mitte = [], rand = [], tri = (a, b, c) => pos.push(...a, ...b, ...c), Y = t => 0.16 * Math.sin(t * 2.2) - 0.42 * t * t;
  for (let i = 0; i <= n; i++) { const t = i / n, w = i === n ? 0 : (0.05 + 0.17 * Math.sin(Math.PI * Math.min(1, t * 0.8 + 0.16))) * (i % 2 ? 1 : 0.62); mitte.push([t, Y(t)]); rand.push([Math.min(1, t + (i % 2 ? 0.06 : 0)), Y(t) - w * 0.5, w]); }
  for (let i = 0; i < n; i++) for (const s of [-1, 1]) {
    const a = [mitte[i][0], mitte[i][1] + 0.012, 0], b = [mitte[i + 1][0], mitte[i + 1][1] + 0.012, 0], c = [rand[i + 1][0], rand[i + 1][1], s * rand[i + 1][2]], d = [rand[i][0], rand[i][1], s * rand[i][2]], u = [a[0], a[1] - 0.05, 0], v = [b[0], b[1] - 0.05, 0];
    if (s > 0) { tri(a, d, c); tri(a, c, b); tri(u, c, d); tri(u, v, c); } else { tri(a, c, d); tri(a, b, c); tri(u, d, c); tri(u, c, v); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); return g;
}
// Kürbis: Kugel mit acht Rippen und Delle oben. kuerbisRippe färbt die Rippen oben heller
function kuerbisGeo() { const g = new THREE.SphereGeometry(1, 24, 7), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const X = p.getX(i), Y = p.getY(i), Z = p.getZ(i), k = 1 - 0.3 * Math.max(0, Math.abs(Math.cos(4 * Math.atan2(Z, X))) - 0.5); p.setXYZ(i, X * k, Y - 0.24 * Math.pow(Math.abs(Y), 6) * Math.sign(Y), Z * k); }
  g.computeVertexNormals(); return g; }
export const kuerbisRippe = (x, y, z) => Math.floor((Math.atan2(z, x) / 6.28319 + 1) * 24) % 3 === 1 ? '#ff9a47' : '#f57f2e';
// Bootsrumpf: x von -1 (gerades Heck) bis 1 (spitzer Bug), z ±1, y von 0 bis etwa 1. innen: Boden und Innenwände als eigene Form (andere Farbe)
function rumpfGeo(innen) {
  const n = 10, pos = [], tri = (a, b, c) => pos.push(...a, ...b, ...c), quad = (a, b, c, d) => { tri(a, b, c); tri(a, c, d); }, R0 = [];
  for (let i = 0; i <= n; i++) { const t = i / n, x = -1 + 2 * t, w = t < 0.42 ? 0.74 + 0.26 * Math.sin(t / 0.42 * 1.5708) : Math.pow(Math.max(0, 1 - Math.pow((t - 0.42) / 0.58, 2.3)), 0.7), o = 0.82 + 0.26 * t * t, u = 0.5 * Math.pow(Math.max(0, (t - 0.55) / 0.45), 2);
    const wi = Math.max(0, w - 0.14), xi = Math.min(x, 0.86) + (i ? 0 : 0.08);
    R0.push({ kiel: [x, u, 0], bug: s => [x, u + (o - u) * 0.34, s * w * 0.72], bord: s => [x, o, s * w], in: s => [xi, o, s * wi], tief: s => [xi, Math.min(o - 0.1, u + 0.34), s * wi * 0.72] }); }
  for (let i = 0; i < n; i++) for (const s of [-1, 1]) { const a = R0[i], b = R0[i + 1], q = (p1, p2, p3, p4) => s > 0 ? quad(p1, p2, p3, p4) : quad(p4, p3, p2, p1);
    if (!innen) { q(a.kiel, b.kiel, b.bug(s), a.bug(s)); q(a.bug(s), b.bug(s), b.bord(s), a.bord(s)); q(a.bord(s), b.bord(s), b.in(s), a.in(s)); }
    else { q(a.in(s), b.in(s), b.tief(s), a.tief(s)); q(a.tief(s), b.tief(s), [b.tief(1)[0], b.tief(1)[1], 0], [a.tief(1)[0], a.tief(1)[1], 0]); } }
  const h = R0[0]; if (!innen) { quad(h.bord(-1), h.bug(-1), h.bug(1), h.bord(1)); tri(h.bug(-1), h.kiel, h.bug(1)); quad(h.in(-1), h.bord(-1), h.bord(1), h.in(1)); } else { quad(h.tief(-1), h.in(-1), h.in(1), h.tief(1)); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); return g;
}
// Schlauch entlang von Punkten [[x, y], …] in der x-y-Ebene: Wasserstrahlen, Griffe, Überrollbügel, Geländer
export const bogen = (pts, r, seg = 8, rund = 5) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(([a, b]) => new THREE.Vector3(a, b, 0))), seg, r, rund);
// Kegelstumpf mit beliebigen Radien (für Türme, Silos, Raketen …)
export const tube = (rTop, rBot, h, seg = 28) => new THREE.CylinderGeometry(rTop, rBot, h, seg);
// Drehkörper aus einem Profil [[Radius, Höhe], …] von unten nach oben (Glocken, Kuppeln, Vasen, Ballons …)
export const lathe = (pts, seg = 20) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg);
export const ringGeo = (r, t, seg = 24, ts = 6) => new THREE.TorusGeometry(r, t, ts, seg);
export const GE = {
  sph: new THREE.SphereGeometry(1, 14, 10),
  sphLo: new THREE.SphereGeometry(1, 9, 7),
  hemi: new THREE.SphereGeometry(1, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2),
  cyl: new THREE.CylinderGeometry(1, 1, 1, 16),
  cylLo: new THREE.CylinderGeometry(1, 1, 1, 8),
  cylHi: new THREE.CylinderGeometry(1, 1, 1, 28),
  cone: new THREE.ConeGeometry(1, 1, 12),
  coneHi: new THREE.ConeGeometry(1, 1, 24),
  frust: new THREE.CylinderGeometry(0.72, 1, 1, 24),
  frustLo: new THREE.CylinderGeometry(0.65, 1, 1, 8),
  perle: new THREE.SphereGeometry(1, 8, 6),       // kleine glatte Kugel (Äpfel, Locken, Perlen): 80 Dreiecke
  blob: new THREE.IcosahedronGeometry(1, 0),      // kleine runde Dinge (Blüten, Hände, Früchte): nur 20 Dreiecke
  box: new THREE.BoxGeometry(1, 1, 1),
  platte: new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),   // dünne Fläche am Boden (Oberseite)
  rbox: new RoundedBoxGeometry(1, 1, 1, 1, 0.16),
  torus: new THREE.TorusGeometry(1, 0.18, 8, 24),
  dodec: new THREE.DodecahedronGeometry(1),
  oct: new THREE.OctahedronGeometry(1),
  legs: new THREE.CapsuleGeometry(0.15, 0.3, 3, 8),
  torso: new THREE.CapsuleGeometry(0.23, 0.32, 3, 10),
  torso2: new THREE.CapsuleGeometry(0.2, 0.3, 3, 10),
  cap: new THREE.CapsuleGeometry(0.5, 1, 3, 10),
  carBody: new RoundedBoxGeometry(3.4, 0.8, 1.7, 2, 0.32),
  carCab: new RoundedBoxGeometry(1.9, 0.78, 1.5, 2, 0.3),
  carTop: extrudeXY([[-1.25, 0], [0.95, 0], [0.35, 0.68], [-0.95, 0.68]]),             // Fahrgastzelle (Seitenansicht), vorne = +x
  carWinF: extrudeXY([[0, 0.12], [0.744, 0.12], [0.32, 0.6], [0, 0.6]]),               // Seitenfenster vorne
  carWinR: extrudeXY([[-1.097, 0.12], [-0.12, 0.12], [-0.12, 0.6], [-0.885, 0.6]]),    // Seitenfenster hinten
  prism: prismGeo(),
  fin: finGeo(),
  tanne: tannenGeo(),
  bluete: bluetenGeo(),
  blatt: blattGeo(),
  ring: new THREE.TorusGeometry(1, 0.09, 6, 20),                // dünner Ring (Fahrradreifen, Geländer, Griffe)
  wulst: new THREE.TorusGeometry(0.8, 0.2, 8, 20).rotateX(Math.PI / 2),   // liegender dicker Ring, außen Radius 1
  sockel: new THREE.CylinderGeometry(0.86, 1, 1, 16),
  kuerbis: kuerbisGeo(),
  palme: palmGeo(),
  rumpf: rumpfGeo(false), rumpfIn: rumpfGeo(true),
};
// Drehung, die ein Teil mit seiner Oberseite in Richtung (nx | ny | nz) stellt: P(form, farbe, x, y, z, sx, sy, sz, ...auf(nx, ny, nz))
export const auf = (nx, ny, nz) => { const l = Math.hypot(nx, ny, nz) || 1; return [Math.atan2(nz, ny), 0, -Math.asin(clamp(nx / l, -1, 1))]; };

// Drehung für ein Teil, das zuerst um a nach vorn kippt und dann in die Richtung f schaut (f = 0: +z, f = 90°: +x)
const _qa = new THREE.Quaternion(), _qb = new THREE.Quaternion(), _eu = new THREE.Euler(), AX = new THREE.Vector3(1, 0, 0), AY = new THREE.Vector3(0, 1, 0);
export const neig = (f, a) => { _eu.setFromQuaternion(_qa.setFromAxisAngle(AY, f).multiply(_qb.setFromAxisAngle(AX, a))); return [_eu.x, _eu.y, _eu.z]; };
// Stange von Punkt a nach Punkt b, t dick
export const stab = (geo, hex, [x0, y0, z0], [x1, y1, z1], t) => { const a = x1 - x0, b = y1 - y0, c = z1 - z0; return P(geo, hex, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, t, Math.hypot(a, b, c), t, ...auf(a, b, c)); };
// Eine Baugruppe (Liste von Teilen) an eine Stelle setzen: um ry drehen, mit s vergrößern
export function gruppe(teile, x, y, z, ry = 0, s = 1) {
  const c = Math.cos(ry), n = Math.sin(ry);
  for (const t of teile) { const a = t.x * s, b = t.z * s; t.x = x + a * c + b * n; t.z = z - a * n + b * c; t.y = y + t.y * s; t.sx *= s; t.sy *= s; t.sz *= s;
    if (ry) { _qb.setFromEuler(_eu.set(t.rx, t.ry, t.rz)); _eu.setFromQuaternion(_qa.setFromAxisAngle(AY, ry).multiply(_qb)); t.rx = _eu.x; t.ry = _eu.y; t.rz = _eu.z; } }
  return teile;
}
// Eine Baugruppe um die Querachse (x) kippen, a > 0: Oberseite nach vorn (+z), und an die Stelle (x | y | z) setzen
export function kippen(teile, a, x = 0, y = 0, z = 0) {
  const c = Math.cos(a), n = Math.sin(a);
  for (const t of teile) { const v = t.y, w = t.z; t.x += x; t.y = y + v * c - w * n; t.z = z + v * n + w * c;
    _qb.setFromEuler(_eu.set(t.rx, t.ry, t.rz)); _eu.setFromQuaternion(_qa.setFromAxisAngle(AX, a).multiply(_qb)); t.rx = _eu.x; t.ry = _eu.y; t.rz = _eu.z; }
  return teile;
}
// n Stellen auf einem Kreis mit Radius r: fn(x, z, Richtung nach außen, Nummer)
export const kreis = (n, r, fn, f0 = 0) => { for (let i = 0; i < n; i++) { const f = f0 + i / n * 6.28319; fn(Math.sin(f) * r, Math.cos(f) * r, f, i); } };

// Jede Form wird einmal vorbereitet: Ecken, die gleich liegen und gleich schauen, gibt es nur einmal.
// dir = Richtung, in die die Konturlinie nach außen rückt. An harten Kanten zeigt sie schräg heraus, so bleibt die Linie geschlossen.
const BASES = new WeakMap();
export function baseOf(geo) {
  let b = BASES.get(geo); if (b) return b;
  const P0 = geo.attributes.position, N0 = geo.attributes.normal, ix = geo.index, n = ix ? ix.count : P0.count;
  const seen = new Map(), at = new Map(), pos = [], nor = [], raw = [], r = v => Math.round(v * 5000);
  for (let i = 0; i < n; i++) {
    const j = ix ? ix.getX(i) : i, px = P0.getX(j), py = P0.getY(j), pz = P0.getZ(j), nx = N0.getX(j), ny = N0.getY(j), nz = N0.getZ(j);
    const kp = r(px) + ',' + r(py) + ',' + r(pz), k = kp + '|' + r(nx) + ',' + r(ny) + ',' + r(nz);
    let q = seen.get(k);
    if (q === undefined) {
      q = pos.length / 3; seen.set(k, q); pos.push(px, py, pz); nor.push(nx, ny, nz);
      let a = at.get(kp); if (!a) at.set(kp, a = { x: 0, y: 0, z: 0, v: [] });
      a.x += nx; a.y += ny; a.z += nz; a.v.push(q);
    }
    raw.push(q);
  }
  const idx = [];   // Dreiecke ohne Fläche weglassen
  for (let i = 0; i < n; i += 3) { const [a, c, d] = [raw[i] * 3, raw[i + 1] * 3, raw[i + 2] * 3];
    const ux = pos[c] - pos[a], uy = pos[c + 1] - pos[a + 1], uz = pos[c + 2] - pos[a + 2], wx = pos[d] - pos[a], wy = pos[d + 1] - pos[a + 1], wz = pos[d + 2] - pos[a + 2];
    if (Math.hypot(uy * wz - uz * wy, uz * wx - ux * wz, ux * wy - uy * wx) > 1e-9) idx.push(raw[i], raw[i + 1], raw[i + 2]); }
  const nv = pos.length / 3, dir = new Float32Array(nv * 3);
  for (const a of at.values()) {
    const l = Math.hypot(a.x, a.y, a.z) || 1, x = a.x / l, y = a.y / l, z = a.z / l; let k = 1;   // an Kanten weiter heraus, damit die Ecken geschlossen sind (sehr spitze Kanten nur wenig, sonst wird der Strich dort zu fett)
    for (const q of a.v) k = Math.min(k, x * nor[q * 3] + y * nor[q * 3 + 1] + z * nor[q * 3 + 2]);
    k = k < 0.55 ? 1.25 : 1 / k; for (const q of a.v) { dir[q * 3] = x * k; dir[q * 3 + 1] = y * k; dir[q * 3 + 2] = z * k; }
  }
  b = finishBase(new Float32Array(pos), new Float32Array(nor), dir, new Uint16Array(idx), null);
  BASES.set(geo, b); return b;
}
function finishBase(pos, nor, dir, idx, uv) {
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
  for (let i = 0; i < pos.length; i++) { const k = i % 3; if (pos[i] < lo[k]) lo[k] = pos[i]; if (pos[i] > hi[k]) hi[k] = pos[i]; }
  return { pos, nor, dir, idx, uv, nv: pos.length / 3, ni: idx.length, ext: [hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]] };
}

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3();
const _one = new THREE.Vector3(1, 1, 1);
// Ein Teil = Grundform + Farbe + Position/Größe/Drehung. Es ist nur eine kleine Notiz. Gerechnet wird erst ganz am Ende,
// wenn alle Dinge der Welt in wenige große Speicherblöcke geschrieben werden (render.js).
class Teil {
  constructor(b, hex, x, y, z, sx, sy, sz, rx, ry, rz) {
    this.b = b; this.hex = hex; this.x = x; this.y = y; this.z = z; this.sx = sx; this.sy = sy; this.sz = sz; this.rx = rx; this.ry = ry; this.rz = rz;
    this.cls = this.q = 0;   // Bewegungsklasse (Bein, Laub, Drehteil …) und Zusatzwert, siehe unten
    this.gl = 0;         // > 0 glänzt, < 0 leuchtet von selbst
    this.line = -1;      // Dicke der Konturlinie in Metern, -1 = automatisch nach Größe
    this.paint = null;   // Farbe je Dreieck: (x, y, z der Dreiecksmitte) => Farbe
  }
}
export function P(geo, hex, x = 0, y = 0, z = 0, sx = 1, sy = sx, sz = sx, rx = 0, ry = 0, rz = 0) {
  return new Teil(baseOf(geo), hex, x, y, z, sx, sy, sz, rx, ry, rz);
}
// ---------- Eigenschaften von Teilen ----------
// Bewegung: wird im Grafikchip gerechnet und kostet fast nichts. Nummer der Klasse + zwei Zusatzwerte (Drehpunkt, Stärke …), siehe render.js
const zahl = (v, a, b) => Math.max(a, Math.min(b, Math.round(v)));
const mov = (t, c, q = 0, e = 0) => { t.cls = c + 32 * zahl(e, 0, 2047); t.q = zahl(q, -32767, 32767); return t; };
export const legs = (t, s, y = 0.6) => mov(t, s > 0 ? 1 : 2, y * 1024);               // Bein (Figur schaut nach +z): schwingt um die Hüfte auf Höhe y
export const arms = (t, s, y = 1.08) => mov(t, s > 0 ? 4 : 3, y * 1024);              // Arm: gegengleich zum Bein
export const legsX = (t, s, y = 0.6) => mov(t, s > 0 ? 11 : 12, y * 1024);            // Bein von Tieren, die nach +x schauen
export const nick = (t, x, y) => mov(t, 15, x * 1024, y * 256);                       // Kopf (Tier schaut nach +x): nickt um den Punkt (x | y)
export const nickZ = (t, y, z) => mov(t, 17, z * 1024, y * 256);                      // Kopf (Tier schaut nach +z)
export const wedel = (t, x, z) => mov(t, 19, x * 1024, z * 64 + 1024);                // Schwanz: wedelt um den Punkt (x | z)
export const sway = (t, k = 0.03) => mov(t, 5, k * 10000);                            // Laub, Halme: wiegt sich im Wind, oben mehr als unten
export const spin = (t, i = -1) => mov(t, 6, i < 0 ? 0 : i % 3 + 1);                  // dreht sich um die Hochachse des Dings (Karussell). i ≥ 0: Lämpchen, das dabei blinkt
export const spinZ = (t, y, x = 0) => mov(t, 7, x * 1024, y * 64);                    // dreht sich wie ein Rad um den Punkt (x | y) (Riesenrad)
export const funkel = (t, y, i) => mov(t, 21, i % 3, y * 64);                         // Lämpchen i am Riesenrad mit Nabe auf Höhe y: dreht mit und blinkt
export const gondel = (t, gx, gy) => mov(t, 8, gx * 1024, gy * 32 + 1024);            // Gondel, aufgehängt bei (gx | gy) neben der Nabe: fährt im Kreis, bleibt aufrecht
export const flagge = (t, x = 0) => mov(t, 9, x * 1024);                              // Fahne: flattert, Mast bei x
export const hopp = (t, i = 0) => mov(t, 10, i);                                      // Karussellpferd i: dreht mit und geht auf und ab
export const blink = (t, i = 0) => mov(t, 13, i);                                     // Lämpchen i: blinkt im Wechsel
export const ampel = (t, i) => mov(t, 14, i);                                         // Ampellicht: 0 rot, 1 gelb, 2 grün
export const rad = (t, x, y) => mov(t, 16, x * 1024, y * 256);                        // Rad mit Nabe bei (x | y): rollt beim Fahren
export const schaukel = (t, y, i = 0) => mov(t, 18, y * 1024, i);                     // schwingt um die Querstange auf Höhe y
export const wurf = (t, h, i = 0) => mov(t, 20, h * 1024, i);                         // springt h Meter hoch und fällt zurück, dann kurze Pause (Hau den Lukas, Popcorn)
export const gl = (t, k = 0.8) => { t.gl = Math.min(k, 0.95); return t; };      // Lack, Glas, Metall: Glanzpunkt (genau 1 heißt Wasser, siehe nass)
export const nass = t => { t.gl = 1; t.line = 0; return t; };                   // Wasserfläche: wandernde Lichtlinien, ohne Kontur
export const leucht = (t, k = 0.8) => { t.gl = -k; return t; };                 // Lampe, Kristall: hell, auch im Schatten
export const zart = (t, d = 0) => { t.line = d; return t; };                    // eigene Liniendicke, 0 = ohne Linie
// Streifen nach Winkel um die Hochachse des Teils (Zelte, Dächer, Plattformen)
export const stripes = (t, c1, c2, n) => { t.paint = (x, y, z) => Math.floor(((Math.atan2(z - t.z, x - t.x) / 6.2832 + 1) % 1) * n) % 2 ? c2 : c1; return t; };

const UVW = [0.06, 0.5];   // weiße Stelle der Texturen
// Eigene Form mit Textur-Koordinaten (Wände, Ziegelflächen)
function uvPart(P3, N3, D3, U2, I, hex, cx = 0, cy = 0, cz = 0, rz = 0) {
  return new Teil(finishBase(new Float32Array(P3), new Float32Array(N3), new Float32Array(D3), new Uint16Array(I), new Float32Array(U2)), hex, cx, cy, cz, 1, 1, 1, 0, 0, rz);
}
// Wand mit Fenstern: eine Box, auf deren Seiten sich die Fenster-Kachel wiederholt.
// gap > 0: Auf der Vorderseite (+z) bleibt in der Mitte ein Streifen dieser Breite ohne Fenster (dort kommt die Haustür hin).
export function PWall(w, h, d, x, y, z, hex, tile = 2.7, fh = FH, gap = 0) {
  const nx = Math.max(1, Math.round(w / tile)), nz = Math.max(1, Math.round(d / tile)), ny = Math.max(1, Math.round(h / fh));
  const X = w / 2, Y = h / 2, Z = d / 2, P3 = [], N3 = [], D3 = [], U2 = [], I = [];
  const quad = (pts, n, uv) => { const o = P3.length / 3;
    pts.forEach(([a, b, c], i) => { P3.push(a, b, c); N3.push(...n); U2.push(...uv[i]);
      const ed = Math.abs(Math.abs(a) - X) < 1e-6 && Math.abs(Math.abs(c) - Z) < 1e-6; D3.push(ed ? Math.sign(a) : n[0], Math.sign(b), ed ? Math.sign(c) : n[2]); });
    I.push(o, o + 1, o + 2, o, o + 2, o + 3); };
  const front = (x0, x1, u0, u1, v1, s) => quad([[x0, -Y, s * Z], [x1, -Y, s * Z], [x1, Y, s * Z], [x0, Y, s * Z]], [0, 0, s], [[u0, 0], [u1, 0], [u1, v1], [u0, v1]]);
  quad([[X, -Y, Z], [X, -Y, -Z], [X, Y, -Z], [X, Y, Z]], [1, 0, 0], [[0, 0], [nz, 0], [nz, ny], [0, ny]]);
  quad([[-X, -Y, -Z], [-X, -Y, Z], [-X, Y, Z], [-X, Y, -Z]], [-1, 0, 0], [[0, 0], [nz, 0], [nz, ny], [0, ny]]);
  quad([[-X, Y, Z], [X, Y, Z], [X, Y, -Z], [-X, Y, -Z]], [0, 1, 0], [UVW, UVW, UVW, UVW]);
  quad([[-X, -Y, -Z], [X, -Y, -Z], [X, -Y, Z], [-X, -Y, Z]], [0, -1, 0], [UVW, UVW, UVW, UVW]);
  quad([[X, -Y, -Z], [-X, -Y, -Z], [-X, Y, -Z], [X, Y, -Z]], [0, 0, -1], [[0, 0], [nx, 0], [nx, ny], [0, ny]]);
  if (gap) {   // drei Streifen: links Fenster, in der Mitte nur Wand, rechts Fenster
    const side = Math.max(0, Math.round((w - gap) / 2 / (w / nx)));
    if (side > 0) front(-X, -gap / 2, 0, side, ny, 1);
    front(-gap / 2, gap / 2, 0.02, 0.1, ny, 1);   // schmaler weißer Streifen der Kachel, gestreckt: glatte Wand
    if (side > 0) front(gap / 2, X, 0, side, ny, 1);
  } else front(-X, X, 0, nx, ny, 1);
  return uvPart(P3, N3, D3, U2, I, hex, x, y, z);
}
// Platte mit gekachelter Oberseite (Dachziegel): Box len × t × dep. Die Oberseite (+y) bekommt Kachel-UVs
// (u entlang z alle uT Meter, v entlang x alle vT Meter; flip: v wächst Richtung -x). Die anderen Seiten nehmen die weiße Stelle.
export function PTiled(len, t, dep, hex, uT, vT, flip, x, y, z, rz) {
  const b = baseOf(GE.box), P3 = [], U2 = [], S = [len, t, dep];
  for (let i = 0; i < b.nv; i++) {
    for (let k = 0; k < 3; k++) P3.push(b.pos[i * 3 + k] * S[k]);
    if (b.nor[i * 3 + 1] > 0.5) U2.push((P3[i * 3 + 2] + dep / 2) / uT, (flip ? len / 2 - P3[i * 3] : P3[i * 3] + len / 2) / vT); else U2.push(...UVW);
  }
  return uvPart(P3, b.nor, b.dir, U2, b.idx, hex, x, y, z, rz);
}

// ---------- Teile ausrechnen ----------
const RGB = new Map();
export const rgbOf = hex => { let c = RGB.get(hex); if (!c) { const k = new THREE.Color(hex); RGB.set(hex, c = [k.r, k.g, k.b]); } return c; };
export const scr = { p: new Float32Array(9000), n: new Float32Array(9000), d: new Float32Array(9000) };   // Zwischenspeicher
// Punkte, Normalen und Linien-Richtungen eines Teils in Objekt-Koordinaten → scr
export function loadPart(t) {
  const { pos, nor, dir, nv } = t.b;
  if (nv * 3 > scr.p.length) for (const k in scr) scr[k] = new Float32Array(nv * 3);
  const { p, n, d } = scr, e = _m.compose(_p.set(t.x, t.y, t.z), _q.setFromEuler(_e.set(t.rx, t.ry, t.rz)), _s.set(t.sx, t.sy, t.sz)).elements;
  const ax = 1 / (t.sx * t.sx || 1e-9), ay = 1 / (t.sy * t.sy || 1e-9), az = 1 / (t.sz * t.sz || 1e-9);
  const ux = 1 / Math.abs(t.sx || 1e-9), uy = 1 / Math.abs(t.sy || 1e-9), uz = 1 / Math.abs(t.sz || 1e-9);
  for (let i = 0; i < nv; i++) {
    const j = i * 3; let a = pos[j], b = pos[j + 1], c = pos[j + 2];
    p[j] = e[0] * a + e[4] * b + e[8] * c + e[12]; p[j + 1] = e[1] * a + e[5] * b + e[9] * c + e[13]; p[j + 2] = e[2] * a + e[6] * b + e[10] * c + e[14];
    a = nor[j] * ax; b = nor[j + 1] * ay; c = nor[j + 2] * az;
    let x = e[0] * a + e[4] * b + e[8] * c, y = e[1] * a + e[5] * b + e[9] * c, z = e[2] * a + e[6] * b + e[10] * c, l = 1 / (Math.hypot(x, y, z) || 1);
    n[j] = x * l; n[j + 1] = y * l; n[j + 2] = z * l;
    a = dir[j] * ux; b = dir[j + 1] * uy; c = dir[j + 2] * uz;   // nur drehen, nicht strecken: Linie überall gleich breit
    d[j] = e[0] * a + e[4] * b + e[8] * c; d[j + 1] = e[1] * a + e[5] * b + e[9] * c; d[j + 2] = e[2] * a + e[6] * b + e[10] * c;
  }
  return scr;
}
// Größe eines Teils: längste, kürzeste und mittlere Seite (für Liniendicke und Detailstufe)
export const partSize = t => { const a = t.b.ext[0] * Math.abs(t.sx), b = t.b.ext[1] * Math.abs(t.sy), c = t.b.ext[2] * Math.abs(t.sz), x = Math.max(a, b, c), m = Math.min(a, b, c); return [x, m, a + b + c - x - m]; };
// Linie in Metern: Winziges und dünne Aufkleber bekommen keine, Großes eine kräftigere, Latten und Stangen eine feine
export function lineOf(t) {
  if (t.line >= 0) return t.line;
  const [e, m, q] = partSize(t);
  return e < 0.13 || m < 0.036 ? 0 : Math.min(0.15, 0.016 + 0.032 * Math.sqrt(e), 0.012 + 0.25 * q);
}
// Aus Teilen ein echtes Mesh machen (Endbosse, Avatare, Boden-Schmuck). Die normalen Dinge der Welt laufen über render.js.
export function mergeParts(parts) {
  let nv = 0, ni = 0; for (const t of parts) { nv += t.paint ? t.b.ni : t.b.nv; ni += t.b.ni; }
  const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), col = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), dir = new Float32Array(nv * 4), th = new Float32Array(nv), idx = new Uint32Array(ni);
  let v = 0, q = 0;
  for (const t of parts) {
    const { p, n, d } = loadPart(t), b = t.b, T = lineOf(t), c = rgbOf(t.hex);
    const put = (i, k) => { const s = i * 3, o = v * 3; for (let m = 0; m < 3; m++) { pos[o + m] = p[s + m]; nor[o + m] = n[s + m]; col[o + m] = k[m]; dir[v * 4 + m] = d[s + m]; }
      dir[v * 4 + 3] = t.gl; th[v] = T; if (b.uv) { uv[v * 2] = b.uv[i * 2]; uv[v * 2 + 1] = b.uv[i * 2 + 1]; } else { uv[v * 2] = 0.06; uv[v * 2 + 1] = 0.5; } v++; };
    if (t.paint) for (let i = 0; i < b.ni; i += 3) { const k = triColor(t, i, p); for (let m = 0; m < 3; m++) { idx[q++] = v; put(b.idx[i + m], k); } }
    else { const o = v; for (let i = 0; i < b.nv; i++) put(i, c); for (let i = 0; i < b.ni; i++) idx[q++] = o + b.idx[i]; }
  }
  const g = new THREE.BufferGeometry(), A = THREE.BufferAttribute;
  g.setAttribute('position', new A(pos, 3)); g.setAttribute('normal', new A(nor, 3)); g.setAttribute('color', new A(col, 3)); g.setAttribute('uv', new A(uv, 2));
  g.setAttribute('aDir', new A(dir, 4)); g.setAttribute('aT', new A(th, 1)); g.setIndex(new A(idx, 1));
  return g;
}
export function triColor(t, i, p, hex = false) {   // Farbe des Dreiecks ab Index i
  const [a, b, c] = [t.b.idx[i] * 3, t.b.idx[i + 1] * 3, t.b.idx[i + 2] * 3];
  const h = t.paint((p[a] + p[b] + p[c]) / 3, (p[a + 1] + p[b + 1] + p[c + 1]) / 3, (p[a + 2] + p[b + 2] + p[c + 2]) / 3); return hex ? h : rgbOf(h);
}
const LEER = new THREE.BufferGeometry();
// Ein Ding aus Teilen. Mit add() angemeldet landet es in den großen Speicherblöcken, sonst macht real() ein eigenes Mesh daraus.
export class Ding extends THREE.Mesh {
  constructor(parts, mat) { super(LEER, mat); this.parts = parts; this.castShadow = this.receiveShadow = true; }
  real() { if (this.parts) { this.geometry = mergeParts(this.parts); this.parts = null; } return this; }
}
export const build = (parts, mat = MAT) => new Ding(parts, mat);

// ================= Physik-Formen (Collider), in Objekt-Koordinaten (Ursprung = Mitte der Grundfläche) =================
export const cBox = (hx, hy, hz, x = 0, y = hy, z = 0, ry = 0) => ({ t: 'box', a: [hx, hy, hz], p: [x, y, z], r: ry ? [0, ry, 0] : null });
export const cCyl = (hh, r, x = 0, y = hh, z = 0, rx = 0, rz = 0) => ({ t: 'cyl', a: [hh, r], p: [x, y, z], r: rx || rz ? [rx, 0, rz] : null });
export const cBall = (r, x = 0, y = r, z = 0) => ({ t: 'ball', a: [r], p: [x, y, z], r: null });
export const cCone = (hh, r, x = 0, y = hh, z = 0) => ({ t: 'cone', a: [hh, r], p: [x, y, z], r: null });
export const cHull = pts => ({ t: 'hull', a: pts, p: [0, 0, 0], r: null });
const _b = new THREE.Box3(), _b2 = new THREE.Box3();
function colBox(c, out) {   // umgebende Box eines Colliders
  if (c.t === 'hull') return out.setFromArray(c.a);
  const [a0, a1, a2] = c.a;
  const [hx, hy, hz] = c.t === 'box' ? [a0, a1, a2] : c.t === 'ball' ? [a0, a0, a0] : [a1, a0, a1];
  out.min.set(-hx, -hy, -hz); out.max.set(hx, hy, hz);
  return out.applyMatrix4(_m.compose(_p.set(c.p[0], c.p[1], c.p[2]), c.r ? _q.setFromEuler(_e.set(c.r[0], c.r[1], c.r[2])) : _q.identity(), _one));
}

// ================= Objekte =================
export const objects = [];
export const blocked = [];          // Rechtecke [x0, x1, z0, z1], in denen nichts verstreut wird (Häuser …)
let BOSS = null;
export const setBoss = o => { BOSS = o; };
export const getBoss = () => BOSS;
const GRID = new Map(), CELL = 4;   // Raster, um beim Verteilen nichts übereinander zu stellen
const gk = (i, j) => i * 1000 + j;
function gridAdd(o) {
  const { x, z } = o.g.position, r = o.rad;
  for (let i = Math.floor((x - r) / CELL); i <= Math.floor((x + r) / CELL); i++)
    for (let j = Math.floor((z - r) / CELL); j <= Math.floor((z + r) / CELL); j++) { let a = GRID.get(gk(i, j)); if (!a) GRID.set(gk(i, j), a = []); a.push(o); }
}
export function isFree(x, z, r) {
  for (let i = Math.floor((x - r) / CELL); i <= Math.floor((x + r) / CELL); i++)
    for (let j = Math.floor((z - r) / CELL); j <= Math.floor((z + r) / CELL); j++) {
      const a = GRID.get(gk(i, j)); if (!a) continue;
      for (const o of a) { const p = o.g.position; if (Math.hypot(p.x - x, p.z - z) < r + o.rad * 0.7) return false; }
    }
  return true;
}
export const inBlocked = (x, z) => blocked.some(([a, b, c, d]) => x > a && x < b && z > c && z < d);
export const onRoad = (x, z, pad = 5.2) => ROADS.some(r => Math.abs(x - r) < pad || Math.abs(z - r) < pad);

// Kippt ein Haus ins Loch, sieht man es kurz von unten. Dort klebt Erde in der Farbe der Welt, mit ein paar Brocken. Solange es steht, liegt das im Boden
export const ERDFARBE = ['#8d5a33', '#a96c3c'];   // stellt main.js je Welt ein
function unterseite(parts, cols) {
  const [e1, e2] = ERDFARBE;
  for (const c of cols) { const box = c.t === 'box', [a, b, d] = c.a, hoch = box ? b : a; if (c.r || !(box || c.t === 'cyl') || c.p[1] - hoch > 0.05) continue;
    const x = box ? a : b, z = box ? d : b; parts.push(zart(P(box ? GE.box : GE.cyl, e1, c.p[0], 0.02, c.p[2], box ? 2 * x + 0.12 : x + 0.05, 0.08, box ? 2 * z + 0.12 : z + 0.05)));
    for (let i = 0; i < 5; i++) { const g = LR(0.12, 0.26) * Math.min(x, z); parts.push(zart(P(GE.blob, i % 2 ? shade(e1, 0.82) : e2, c.p[0] + LR(-0.62, 0.62) * x, -0.02, c.p[2] + LR(-0.62, 0.62) * z, g, g * 0.45, g))); } }
}
// Objekt anmelden. o: v (Punkte/XP), y, ry (Drehung), cols (Physik-Formen, Pflicht), walk/drive (bewegt sich), fade (darf durchsichtig werden),
// turn (Drehtempo für Fahrgeschäfte, siehe spin/spinZ/gondel/hopp)
export function add(mesh, x, z, o = {}) {
  mesh.position.set(x, o.y || 0, z); if (o.ry) mesh.rotation.y = o.ry;
  if (o.boss) scene.add(mesh);   // alle anderen Dinge zeichnet render.js aus den großen Speicherblöcken
  const cols = o.cols;
  _b.makeEmpty(); for (const c of cols) _b.union(colBox(c, _b2));
  const ex = _b.max.x - _b.min.x, ey = _b.max.y - _b.min.y, ez = _b.max.z - _b.min.z, dims = [ex, ey, ez].sort((a, b) => a - b);
  const ob = { v: 1, ...o, g: mesh, cols, ph: 0, body: null, gone: false, ang: o.ang || 0, amp: o.amp || 0,
    hl: ex / 2, hw: ez / 2, hh: ey / 2,                                             // halbe Länge, Breite und Höhe (Fahrzeuge schauen nach +x)
    sohle: _b.min.y,                                                                // so hoch liegt die Unterkante der Physik-Körper über dem Fußpunkt
    rad: Math.hypot(Math.max(-_b.min.x, _b.max.x), Math.max(-_b.min.z, _b.max.z)),   // Radius der Grundfläche
    h: (o.y || 0) + _b.max.y,                                                       // Oberkante
    size: dims[2],
    s: o.s ?? 0.5 * Math.hypot(dims[0], dims[1]) * 1.05 };                           // „Schluckgröße“: Geteilt durch 1,06 ist das der Lochradius, ab dem es hineinpasst. Mit s: … von Hand gesetzt, wenn ein Ding zu einer bestimmten Stufe gehören soll
  ob.fk = 1;   // Deckkraft beim Durchsichtig-Werden
  if (mesh.parts) { if (o.fade && !o.y) unterseite(mesh.parts, cols); ob.parts = mesh.parts; ob.mat = mesh.material; mesh.parts = null; }
  objects.push(ob); gridAdd(ob); return ob;
}
// n Dinge zufällig verteilen (nicht auf Straßen, nicht in Häusern, nicht aufeinander)
export function scatter(n, fn, { pad = 3.6, r = 0.45, x0 = -MAP + 2, x1 = MAP - 2, z0 = -MAP + 2, z1 = MAP - 2, ok = null } = {}) {
  let k = 0;
  for (let tries = 0; k < n && tries < n * 40; tries++) {
    const x = R(x0, x1), z = R(z0, z1);
    if ((pad && onRoad(x, z, pad)) || inBlocked(x, z) || !isFree(x, z, r) || (ok && !ok(x, z))) continue;
    fn(x, z); k++;
  }
  return k;
}
// freier Platz in einem Block
export function freeSpot(bx, bz, spread = 9.5, r = 0.8) {
  for (let i = 0; i < 16; i++) { const x = bx + R(-spread, spread), z = bz + R(-spread, spread); if (!inBlocked(x, z) && isFree(x, z, r)) return [x, z]; }
  return null;
}

// ================= Boden =================
function speckle(x, w, col, alpha, n, size = 3) {
  for (let i = 0; i < n; i++) { x.fillStyle = `rgba(${col},${Math.random() * alpha})`; const r = Math.random() * size + 1; x.fillRect(Math.random() * w, Math.random() * w, r, r); }
}
export { speckle };
// nahtlose Kacheln: was über den Rand ragt, wird auf der gegenüberliegenden Seite noch einmal gezeichnet
function wrap(s, px, py, r, fn) {
  for (const dx of [-s, 0, s]) for (const dy of [-s, 0, s]) { const qx = px + dx, qy = py + dy; if (qx > -r && qx < s + r && qy > -r && qy < s + r) fn(qx, qy); }
}
function rrect(x, x0, y0, w, h, r) { x.beginPath(); x.moveTo(x0 + r, y0); x.arcTo(x0 + w, y0, x0 + w, y0 + h, r); x.arcTo(x0 + w, y0 + h, x0, y0 + h, r);
  x.arcTo(x0, y0 + h, x0, y0, r); x.arcTo(x0, y0, x0 + w, y0, r); x.closePath(); }
// Asphalt: feine Körnung, ausgebesserte Flicken, ein paar Haarrisse
export function asphaltTex(grund, dunkel, hell) { return canvasTex(512, (x, s) => { x.fillStyle = grund; x.fillRect(0, 0, s, s);
    speckle(x, s, dunkel, .45, 1600, 2.5); speckle(x, s, hell, .35, 1100, 2.5);
    for (let i = 0; i < 3; i++) { const w = 50 + Math.random() * 90, h = 36 + Math.random() * 60, px = Math.random() * s, py = Math.random() * s;
      wrap(s, px, py, Math.max(w, h) + 4, (qx, qy) => { x.fillStyle = 'rgba(28,32,42,.08)'; x.fillRect(qx, qy, w, h); x.strokeStyle = 'rgba(22,25,33,.14)'; x.lineWidth = 1.5; x.strokeRect(qx, qy, w, h); }); }
    x.strokeStyle = 'rgba(24,27,35,.42)'; x.lineWidth = 1.6; x.lineJoin = 'round';
    for (let i = 0; i < 6; i++) { let px = Math.random() * s, py = Math.random() * s, a = Math.random() * 6.3; const pts = [[px, py]];
      for (let k = 0; k < 7; k++) { a += (Math.random() - 0.5) * 1.3; px += Math.cos(a) * 11; py += Math.sin(a) * 11; pts.push([px, py]); }
      wrap(s, pts[0][0], pts[0][1], 90, (qx, qy) => { const dx = qx - pts[0][0], dy = qy - pts[0][1]; x.beginPath();
        pts.forEach(([a1, b1], k) => k ? x.lineTo(a1 + dx, b1 + dy) : x.moveTo(a1 + dx, b1 + dy)); x.stroke(); }); } }); }
const rgb = (r, g, b) => `rgb(${Math.round(r)},${Math.round(g)},${Math.round(b)})`;
export const TEX = {
  // Rasen: weiche hellere/dunklere Flecken, Grasbüschel in vier Tönen, ganz selten ein Gänseblümchen
  grass: canvasTex(512, (x, s) => { x.fillStyle = '#7ed957'; x.fillRect(0, 0, s, s);
    for (let i = 0; i < 22; i++) { const px = Math.random() * s, py = Math.random() * s, r = 40 + Math.random() * 70, light = i % 2;
      wrap(s, px, py, r, (qx, qy) => { const g = x.createRadialGradient(qx, qy, 0, qx, qy, r);
        g.addColorStop(0, light ? 'rgba(170,240,120,.2)' : 'rgba(70,160,45,.14)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(qx - r, qy - r, 2 * r, 2 * r); }); }
    x.lineCap = 'round'; x.lineWidth = 2.6;
    for (let i = 0; i < 520; i++) { const px = Math.random() * s, py = Math.random() * s, h = 7 + Math.random() * 6;
      x.strokeStyle = ['#62c444', '#56b53b', '#93e56a', '#6dcc4a'][i % 4];
      wrap(s, px, py, 14, (qx, qy) => { x.beginPath(); x.moveTo(qx - 4, qy - h * 0.9); x.lineTo(qx, qy); x.lineTo(qx + 4, qy - h * 0.9); x.moveTo(qx, qy); x.lineTo(qx + 0.6, qy - h); x.stroke(); }); }
    for (let i = 0; i < 9; i++) { const px = Math.random() * s, py = Math.random() * s, col = ['#ffffff', '#fff6b0', '#ffe0f0'][i % 3];
      wrap(s, px, py, 8, (qx, qy) => { x.fillStyle = col; for (let k = 0; k < 5; k++) { x.beginPath(); x.arc(qx + Math.cos(k * 1.26) * 3, qy + Math.sin(k * 1.26) * 3, 2.2, 0, 6.3); x.fill(); }
        x.fillStyle = '#ffc93c'; x.beginPath(); x.arc(qx, qy, 1.8, 0, 6.3); x.fill(); }); } }),
  asphalt: asphaltTex('#4e5566', '30,34,44', '128,136,152'),
  // Gehweg: 4×4 Platten, jede etwas anders getönt, mit heller Ober- und dunkler Unterkante
  walk: canvasTex(256, (x, s) => { x.fillStyle = '#d3c5a8'; x.fillRect(0, 0, s, s);
    const ts = s / 4;
    for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) {
      const v = Math.random() * 14 - 7, x0 = c * ts + 2, y0 = r * ts + 2, w = ts - 4;
      x.fillStyle = rgb(242 + v, 233 + v, 214 + v); x.fillRect(x0, y0, w, w);
      x.fillStyle = 'rgba(255,255,255,.6)'; x.fillRect(x0, y0, w, 3); x.fillRect(x0, y0, 3, w);
      x.fillStyle = 'rgba(150,125,90,.28)'; x.fillRect(x0, y0 + w - 3, w, 3); x.fillRect(x0 + w - 3, y0, 3, w);
    }
    speckle(x, s, '150,128,96', .28, 300, 2); }),
  // Platz: Pflastersteine in versetzten Reihen, warme Sandtöne, jeder Stein mit Licht und Schatten
  plaza: canvasTex(256, (x, s) => { x.fillStyle = '#d4b47c'; x.fillRect(0, 0, s, s);
    const rh = 32, n = 7, COLS = [[246, 223, 180], [241, 214, 164], [249, 231, 198], [236, 208, 156], [244, 220, 174]];
    for (let r = 0; r < s / rh; r++) {
      const ws = Array.from({ length: n }, () => 0.75 + Math.random() * 0.5), sum = ws.reduce((a, b) => a + b, 0);
      let cx = Math.random() * s;
      for (const wf of ws) { const cw = wf / sum * s, c = COLS[Math.floor(Math.random() * COLS.length)];
        for (const off of [-s, 0]) { const x0 = cx + off + 2, y0 = r * rh + 2, w = cw - 4, h = rh - 4;
          rrect(x, x0, y0, w, h, 6); x.fillStyle = rgb(...c); x.fill();
          x.save(); x.clip(); x.fillStyle = 'rgba(255,255,255,.45)'; x.fillRect(x0, y0, w, 4); x.fillStyle = 'rgba(140,100,50,.22)'; x.fillRect(x0, y0 + h - 4, w, 4); x.restore(); }
        cx += cw; }
    } }),
  water: canvasTex(128, (x, s) => { x.fillStyle = '#5cc8f5'; x.fillRect(0, 0, s, s); x.strokeStyle = '#a9e6ff'; x.lineWidth = 4; x.lineCap = 'round';
    for (let i = 0; i < 6; i++) { const a = Math.random() * s, b = Math.random() * s; x.beginPath(); x.arc(a, b, 10, Math.PI * 1.1, Math.PI * 1.9); x.stroke(); } }),
};
// Boden-Material: wird dort NICHT gezeichnet, wo ein Loch ist (Stencil-Trick).
// natur: Rasen, Sand, Mondstaub. Dort wechselt sich die Kachel mit einer gedrehten Kopie ab, so fällt die Wiederholung kaum auf.
export function groundMat(tex, rx = 1, rz = 1, color = 0xffffff, natur = false) {
  let map = null; if (tex) { map = tex.clone(); map.needsUpdate = true; map.repeat.set(rx, rz); }
  const m = toon({ map, color, stencilWrite: true, stencilRef: 1, stencilFunc: THREE.NotEqualStencilFunc,
    stencilFail: THREE.KeepStencilOp, stencilZFail: THREE.KeepStencilOp, stencilZPass: THREE.KeepStencilOp });
  return bodenShader(m, natur);
}
export function bodenShader(m, natur = false) {
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = 'varying vec3 vW;\n' + sh.vertexShader.replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\n vW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    let f = 'varying vec3 vW; uniform float uT, uWolken; uniform sampler2D uRausch;\n' + sh.fragmentShader;
    if (natur) f = f.replace('#include <map_fragment>', `
      float fl = texture2D(uRausch, vW.xz / 71.0).r, fl2 = texture2D(uRausch, vW.zx / 23.0 + 0.37).r;
      #ifdef USE_MAP
        vec2 g2 = mat2(0.8, 0.6, -0.6, 0.8) * vMapUv * 0.87 + 0.37;
        vec4 bo = mix(texture2D(map, vMapUv), texture2D(map, g2), smoothstep(0.47, 0.53, fl2));
        diffuseColor *= bo;
      #endif
      diffuseColor.rgb *= mix(vec3(0.86, 0.93, 0.9), vec3(1.07, 1.03, 0.92), smoothstep(0.25, 0.75, fl));`);
    f = f.replace('#include <opaque_fragment>', `
      float wo = smoothstep(0.5, 0.64, texture2D(uRausch, vW.xz / 190.0 + uT * vec2(0.0045, 0.0026)).r) * uWolken;
      outgoingLight *= 1.0 - wo * 0.17 * (1.0 - clamp((max(abs(vW.x), abs(vW.z)) - 100.0) / 40.0, 0.0, 1.0));
      #include <opaque_fragment>`)
      .replace('#include <fog_fragment>', `
      #ifdef USE_FOG
        float aus = length(max(abs(vW.xz) - ${(MAP + 3).toFixed(1)}, 0.0));   // Abstand zur Karte: Weiter draußen löst sich der Boden in Dunst auf
        gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, clamp(aus / 150.0, 0.0, 1.0) * 0.9 + smoothstep(0.0, 3.0, aus) * 0.1);
      #endif
      #include <fog_fragment>`);
    sh.fragmentShader = f;
  };
  m.customProgramCacheKey = () => 'boden' + natur; return m;
}
const NATUR = new Set();   // Kacheln, die natürlich aussehen sollen (Rasen, Sand …), siehe natur()
export const natur = tex => { NATUR.add(tex); return tex; };
natur(TEX.grass);
const KANTE = new Set();   // Kacheln mit eigener, unregelmäßiger Kante: Wo sie durchsichtig sind, sieht man den Boden darunter
export const kante = tex => { KANTE.add(tex); return tex; };
// Riesige Fläche aus 3 × 3 Feldern. Das mittlere Feld mit der Karte bleibt klein, sonst reicht die Rechengenauigkeit
// des Grafikchips für die hauchdünnen Schichten am Boden nicht aus (Sand, Meer, Gehweg, Straße liegen nur Millimeter auseinander).
function riesig(w) {
  const g = new THREE.PlaneGeometry(w, w, 3, 3), p = g.attributes.position, k = v => Math.abs(v) > w / 4 ? v : Math.sign(v) * 150;
  for (let i = 0; i < p.count; i++) { const x = k(p.getX(i)), y = k(p.getY(i)); p.setXY(i, x, y); g.attributes.uv.setXY(i, x / w + 0.5, y / w + 0.5); }
  return g;
}
export function flat(w, d, x, z, y, tex, scale, color = 0xffffff) {   // scale = Kachelgröße in Metern, auch [in x, in z]
  const [su, sv] = Array.isArray(scale) ? scale : [scale, scale], m = new THREE.Mesh(w > 500 ? riesig(w) : new THREE.PlaneGeometry(w, d), groundMat(tex, w / su, d / sv, color, NATUR.has(tex)));
  if (KANTE.has(tex)) m.material.alphaTest = 0.5;
  m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); m.receiveShadow = true; scene.add(m); return m;
}
// Boden rund um die Karte: reicht weiter, als die Kamera beim größten Loch sehen kann. So kommt nie eine Kante ins Bild.
export const umland = (tex, kachel) => flat(kachel * 240, kachel * 240, 0, 0, 0, tex, kachel);
export function disc(r, x, z, y, tex, scale, color = 0xffffff) {
  const m = new THREE.Mesh(new THREE.CircleGeometry(r, r > 60 ? 200 : 40), groundMat(tex, 2 * r / scale, 2 * r / scale, color, NATUR.has(tex)));
  m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); m.receiveShadow = true; scene.add(m); return m;
}
// ================= Wasser =================
// Farbe nach Entfernung zum Ufer (vD in Metern): Uferstreifen, Tuschelinie, Schaumkante, flaches und tiefes Wasser, wandernde Lichtlinien
export const LINIEN_GLSL = `float linien(vec2 p) { float a = texture2D(uRausch, p * 0.085 + uT * vec2(0.011, 0.007)).r, b = texture2D(uRausch, p.yx * 0.107 - uT * vec2(0.009, 0.012)).r;
  return 1.0 - smoothstep(0.012, 0.04, abs(a - b)); }\n`;
function wasserMat({ seicht = '#8be6f0', tief = '#38a9e6', ufer = '#d8c08c', meer = 0, breit = 0.45 }) {
  const m = toon({ stencilWrite: true, stencilRef: 1, stencilFunc: THREE.NotEqualStencilFunc,
    stencilFail: THREE.KeepStencilOp, stencilZFail: THREE.KeepStencilOp, stencilZPass: THREE.KeepStencilOp });
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, U, { cS: { value: new THREE.Color(seicht) }, cT: { value: new THREE.Color(tief) }, cU: { value: new THREE.Color(ufer) } });
    sh.vertexShader = 'attribute float aD; varying float vD; varying vec3 vW;\n' + sh.vertexShader.replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\n vW = (modelMatrix * vec4(transformed, 1.0)).xyz; vD = aD;');
    sh.fragmentShader = `varying vec3 vW; varying float vD; uniform float uT, uWolken; uniform sampler2D uRausch; uniform vec3 cS, cT, cU;\n` + LINIEN_GLSL + sh.fragmentShader
      .replace('#include <map_fragment>', `
        { vec2 q = vW.xz; float r1 = texture2D(uRausch, q / 41.0).r, d = vD;
        ${meer ? `vec2 bo = abs(q) - ${(meer - 9).toFixed(1)}; d = length(max(bo, 0.0)) + min(max(bo.x, bo.y), 0.0) - 9.0 + (r1 - 0.5) * 7.0;   // Küste: abgerundetes Quadrat mit Buchten
        float lauf = 0.55 * sin(uT * 0.75 + r1 * 14.0); d += lauf; if (d < ${(-breit).toFixed(2)} - lauf * 0.6) discard;` : ''}
        float w = fwidth(d) * 1.2 + 0.004, tiefe = smoothstep(0.2, ${meer ? '13.0' : '2.0'}, d + (r1 - 0.5) * ${meer ? '4.0' : '1.0'});
        vec3 c = mix(cS, cT, tiefe);
        c = mix(c, vec3(1.0), linien(q ${meer ? '* 0.55' : ''}) * mix(0.55, ${meer ? '0.22' : '0.4'}, tiefe) * smoothstep(0.2, 0.9, d));
        float k1 = ${meer ? '0.5' : '0.13'} + ${meer ? '0.25' : '0.05'} * sin(uT * 1.6 + q.x * 1.3 + q.y * 1.7), k2 = ${meer ? '2.0 + 0.6' : '0.42 + 0.1'} * sin(uT * 1.1 + q.x * 0.9 - q.y * 0.7);
        c = mix(vec3(1.0), c, smoothstep(0.0, w, d - k1)); c = mix(mix(c, vec3(1.0), 0.75), c, smoothstep(0.0, w, abs(d - k2) - ${meer ? '0.1' : '0.028'}));
        vec3 u = cU * mix(0.88, 1.08, texture2D(uRausch, q / 5.0).r);
        ${meer ? '' : `u = mix(u, vec3(0.012, 0.018, 0.033), 0.7 * (1.0 - smoothstep(0.025, 0.025 + w, abs(d + 0.03)))); u *= mix(0.72, 1.0, smoothstep(-${breit.toFixed(2)}, -${(breit - 0.1).toFixed(2)}, d));`}
        diffuseColor.rgb = mix(u, c, smoothstep(-w * 0.5, w * 0.5, d)); }`)
      .replace('#include <opaque_fragment>', `
        float wo = smoothstep(0.5, 0.64, texture2D(uRausch, vW.xz / 190.0 + uT * vec2(0.0045, 0.0026)).r) * uWolken;
        outgoingLight *= 1.0 - wo * 0.17;
        #include <opaque_fragment>`)
      .replace('#include <fog_fragment>', (meer ? `
        #ifdef USE_FOG
          gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, clamp(length(max(abs(vW.xz) - 100.0, 0.0)) / 260.0, 0.0, 0.75));
        #endif` : '') + `
        #include <fog_fragment>`);
  };
  m.customProgramCacheKey = () => 'wasser' + meer; return m;
}
// Teich mit rundlichem Ufer, passt in ein Rechteck w × d
export function teich(x, z, w, d, farben = {}) {
  const breit = farben.breit || 0.45, n = 72, a = w / 2 - breit, b = d / 2 - breit, ph = x * 0.7 + z, F = [0, 0.45, 0.7, 0.86, 1], pos = [], nor = [], aD = [], idx = [];
  const rad = f => Math.pow(Math.pow(Math.abs(Math.cos(f)) / a, 2.7) + Math.pow(Math.abs(Math.sin(f)) / b, 2.7), -1 / 2.7) * (0.955 + 0.03 * Math.sin(3 * f + ph) + 0.015 * Math.sin(5 * f + ph * 2));
  for (let j = 0; j <= F.length; j++) for (let i = 0; i <= n; i++) { const f = i / n * 6.28319, r = rad(f), q = j < F.length ? r * F[j] : r + breit;
    pos.push(Math.cos(f) * q, 0, Math.sin(f) * q); nor.push(0, 1, 0); aD.push(r - q); }
  for (let j = 0; j < F.length; j++) for (let i = 0; i < n; i++) { const p = j * (n + 1) + i, q = p + n + 1; idx.push(p, p + 1, q, p + 1, q + 1, q); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('aD', new THREE.Float32BufferAttribute(aD, 1)); g.setIndex(idx);
  const m = new THREE.Mesh(g, wasserMat({ ...farben, breit })); m.position.set(x, 0.013, z); m.receiveShadow = true; scene.add(m); return m;
}
// Meer rund um eine Insel (Küste etwa bei ±rand), liegt knapp über dem Sand und lässt die Insel frei
export function meer(rand, farben = {}) {
  const g = riesig(2400).rotateX(-Math.PI / 2); g.setAttribute('aD', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count), 1));
  const m = new THREE.Mesh(g, wasserMat({ ...farben, meer: rand, breit: farben.breit || 1.6 })); m.position.y = 0.006; m.receiveShadow = true; scene.add(m); return m;
}
// Bemalung und Schmuck am Boden (Markierungen, Bordsteine, Beete, Wege): viele Teile, EIN Mesh, verschwindet über dem Loch wie der Boden
export function bodenTeile(parts) {
  const m = bodenShader(toon({ vertexColors: true, stencilWrite: true, stencilRef: 1, stencilFunc: THREE.NotEqualStencilFunc,
    stencilFail: THREE.KeepStencilOp, stencilZFail: THREE.KeepStencilOp, stencilZPass: THREE.KeepStencilOp }));
  const mesh = new THREE.Mesh(mergeParts(parts), m); mesh.receiveShadow = true; scene.add(mesh); return mesh;
}
// Straßennetz: Gehweg + Fahrbahn, optional mit Markierungen, Zebrastreifen und Bordsteinen.
// road darf ein Paar sein: [Kachel für x-Straßen, Kachel für z-Straßen], roadScale dann [längs, quer]
export function roadNet({ walk = TEX.walk, road = TEX.asphalt, walkScale = 2.5, roadScale = 8, marks = true, curbs = true,
  curbColor = '#d8cdb6', markColor = '#ffffff', walkW = 10, roadW = 7 } = {}) {
  const W = 2 * MAP + 10, [rx, rz] = Array.isArray(road) ? road : [road, road], rs = Array.isArray(roadScale) ? roadScale : [roadScale, roadScale];
  for (const rc of ROADS) { if (walk) { flat(W, walkW, 0, rc, 0.01, walk, walkScale); flat(walkW, W, rc, 0, 0.011, walk, walkScale); }
    flat(W, roadW, 0, rc, 0.02, rx, rs); flat(roadW, W, rc, 0, 0.021, rz, [rs[1], rs[0]]); }
  const mark = [], curb = []; HALT = marks ? 7.6 : 5;
  const pg = (w, d, x, z) => P(GE.platte, markColor, x, 0.03, z, w, 1, d);
  for (const rc of ROADS) {
    if (marks) {
      for (let t = -MAP; t < MAP; t += 4) {
        if (ROADS.some(r => Math.abs(t - r) < 9)) continue;
        mark.push(pg(1.8, 0.22, t, rc), pg(0.22, 1.8, rc, t));
      }
      for (const r of ROADS) for (const s of [-1, 1]) for (let i = 0; i < 6; i++) {
        const off = -2.75 + i * 1.1;
        mark.push(pg(2.0, 0.55, r + s * 6.3, rc + off), pg(0.55, 2.0, rc + off, r + s * 6.3));
      }
    }
    if (curbs) {
      let prev = -MAP - 5;
      for (const r of [...ROADS, MAP + 5 + 4.6]) {
        const a = prev, b = r - 4.6, len = b - a, mid = (a + b) / 2;
        if (len > 0) for (const s of [-1, 1]) {
          curb.push(P(GE.box, curbColor, mid, 0.08, rc + s * 3.6, len, 0.16, 0.35), P(GE.box, curbColor, rc + s * 3.6, 0.08, mid, 0.35, 0.16, len));
        }
        prev = r + 4.6;
      }
    }
  }
  if (mark.length || curb.length) bodenTeile([...mark, ...curb]);
}
// Deko-Rand aus Kugeln (Hecke, Felsen …), gehört nicht zum Futter
export const RAND = [];
export function edgeRing(cols, size = [1.3, 1.7], geo = GE.sph, step = 2.6, off = 3.5, fein = null) {   // fein(x, z, k, farbe) => Teile statt einer einfachen Kugel
  const parts = [], eins = (g, x, z, k) => { if (fein) parts.push(...fein(x, z, k, g)); else parts.push(P(geo, g, x, k * 0.8, z, k)); };
  for (let t = -MAP - 4; t <= MAP + 4; t += step) for (const s of [-1, 1]) {
    const g = pick(cols), k = R(size[0], size[1]);
    eins(g, t, s * (MAP + off), k); eins(g, s * (MAP + off), t, k);
  }
  RAND.push(...parts);   // zeichnet render.js mit: gehört nicht zum Futter
}
// Heckenballen mit Blattbüscheln, unten dunkler, ab und zu Blüten
export function hecke(x, z, k, g) {
  const parts = [P(GE.sph, g, x, k * 0.8, z, k), P(GE.sphLo, shade(g, 0.82), x + LR(-0.4, 0.4) * k, k * 0.42, z + LR(-0.4, 0.4) * k, k * 0.86, k * 0.55, k * 0.86)].map(t => sway(t, 0.012));
  blaetter(parts, [[x, k * 0.8, z, k]], g, 8, 0.012, 0.24);
  if (chance(0.16)) { const c = lpick(['#ffffff', '#ff7ac6', '#ffd23f']); for (let i = 0; i < 5; i++) { const a = LR(0, 6.28), e = LR(0.3, 1.2); parts.push(sway(P(GE.blob, c, x + Math.cos(a) * Math.cos(e) * k * 1.02, k * 0.8 + Math.sin(e) * k * 1.02, z + Math.sin(a) * Math.cos(e) * k * 1.02, 0.11), 0.012)); } }
  return parts;
}

// ================= Farben =================
export const C = {
  skin: ['#ffd7b0', '#e8a878', '#a86f48', '#ffe6cc'], hair: ['#3b2a20', '#7a4a2a', '#f2c94c', '#1d1d24', '#c0553a'],
  shirt: ['#ff5a4e', '#4f8bff', '#ffd23f', '#9b6bff', '#2fd3b9', '#ff7ac6', '#ff8a3d'], pants: ['#3c4a6b', '#2d3240', '#6b5a48'],
  leaf: ['#5ccf3f', '#45b83a', '#8ee05a'], car: ['#ff5a4e', '#4f8bff', '#ffd23f', '#ffffff', '#2fd3b9', '#9b6bff', '#ff8a3d'],
  roof: ['#ff6b4a', '#c8553d', '#5b6fd8', '#ff9f1c', '#3fae6b'], bin: ['#3fae6b', '#6d7686', '#4f8bff'],
  wall: ['#fff1d6', '#ffd6c9', '#d4ecff', '#fff09a', '#e6dcff', '#ffffff', '#d2f5dd', '#ffc9a3'],
};

// ================= Allgemeine Objekte (mehrere Welten nutzen sie) =================
// Wer läuft: walk = Richtung, Tempo, Zeit bis zum Richtungswechsel, Wackel-Phase
export const walkState = (sp = [0.8, 1.6], bob = 0.08, extra = {}) => { const a = R(0, 6.28);
  return { dx: Math.cos(a), dz: Math.sin(a), sp: R(sp[0], sp[1]), t: R(1, 4), ph: R(0, 6), bob, ...extra }; };
// Mensch (vorne = +z): zwei Beine mit Schuhen, Arme mit Händen, Augen, verschiedene Frisuren, manchmal Kappe oder Rucksack.
// Die Welt-Zufallszahlen (Hose, Shirt, Haut, Haare) werden in derselben Reihenfolge gezogen wie früher.
const SHOES = ['#2a2d36', '#ffffff', '#8a5634', '#ff5a4e', '#3a4152', '#4f8bff'];
const BAGS = ['#ff5a4e', '#4f8bff', '#ffd23f', '#2fd3b9', '#9b6bff', '#3a4152', '#ff8a3d'];
export function person(x, z, o = {}) {
  const pants = o.pants || pick(C.pants), shirt = o.shirt || pick(C.shirt), skin = pick(C.skin), hair = o.hair || pick(C.hair);
  const shoe = lpick(SHOES), sleeve = chance(0.5) ? skin : shirt, style = LR(0, 1), kleid = !o.extra && chance(0.2), hose = kleid ? skin : pants, sd = shade(shirt, 0.82), parts = [];
  for (const s of [-1, 1]) parts.push(legs(P(GE.box, shoe, s * 0.09, 0.05, 0.035, 0.12, 0.1, 0.23), s),    // Schuh
    legs(P(GE.cylLo, hose, s * 0.09, 0.34, 0, 0.075, 0.52, 0.075), s),                                       // Bein
    arms(P(GE.cylLo, shirt, s * 0.27, 0.97, 0, 0.07, 0.27, 0.07, 0, 0, s * 0.12), s),                        // Oberarm (Ärmel)
    arms(P(GE.cylLo, sleeve, s * 0.3, 0.73, 0, 0.058, 0.26, 0.058, 0, 0, s * 0.12), s),                     // Unterarm
    arms(P(GE.blob, skin, s * 0.32, 0.57, 0, 0.07), s),                                                       // Hand
    P(GE.blob, skin, s * 0.205, 1.29, 0, 0.05, 0.06, 0.04),                                                   // Ohr
    P(GE.box, INK, s * 0.075, 1.33, 0.2, 0.045, 0.07, 0.03));                                                 // Auge
  parts.push(P(GE.torso2, shirt, 0, 0.86, 0, 1.08, 1, 0.82), P(GE.sph, skin, 0, 1.3, 0, 0.21), P(GE.box, shade(skin, 0.62), 0, 1.225, 0.2, 0.08, 0.02, 0.02));   // Rumpf, Kopf, Mund
  if (kleid) parts.push(P(GE.frustLo, shirt, 0, 0.56, 0, 0.25, 0.34, 0.22), P(GE.cylLo, sd, 0, 0.72, 0, 0.19, 0.04, 0.155));                                        // Kleid mit Gürtel
  else parts.push(P(GE.cylLo, pants, 0, 0.62, 0, 0.17, 0.14, 0.13), P(GE.cylLo, sd, 0, 0.7, 0, 0.185, 0.03, 0.145), P(GE.box, sd, 0, 1.05, 0.13, 0.16, 0.03, 0.09));   // Hose, Saum, Kragen
  if (o.haar === false) { /* bringt eigene Haare mit */ }
  else if (style < 0.12) { const cc = lpick(BAGS); parts.push(P(GE.sphLo, cc, 0, 1.4, -0.01, 0.228, 0.15, 0.228), P(GE.box, cc, 0, 1.4, 0.2, 0.28, 0.035, 0.2), P(GE.blob, shade(cc, 0.75), 0, 1.55, -0.01, 0.03)); }   // Kappe
  else {
    parts.push(P(GE.sphLo, hair, 0, 1.37, -0.03, 0.226, 0.16, 0.226), P(GE.sphLo, hair, 0.07, 1.43, 0.12, 0.13, 0.07, 0.09, 0.3, 0, -0.25));                               // Haare mit Pony
    if (style < 0.42) parts.push(P(GE.sphLo, hair, 0, 1.2, -0.12, 0.2, 0.26, 0.12));      // lange Haare
    else if (style < 0.55) parts.push(P(GE.sphLo, hair, 0, 1.48, -0.15, 0.09));           // Dutt
    else if (style < 0.66) for (const s of [-1, 1]) parts.push(P(GE.sphLo, hair, s * 0.2, 1.22, -0.1, 0.07, 0.15, 0.07, 0, 0, s * 0.3));   // zwei Zöpfe
  }
  if (chance(0.22)) { const bc = lpick(BAGS); parts.push(P(GE.rbox, bc, 0, 0.92, -0.21, 0.3, 0.34, 0.15), P(GE.box, shade(bc, 0.78), 0, 0.82, -0.29, 0.22, 0.12, 0.03));   // Rucksack mit Riemen
    for (const s of [-1, 1]) parts.push(P(GE.box, shade(bc, 0.78), s * 0.11, 0.95, 0.165, 0.04, 0.26, 0.03)); }
  if (o.extra) parts.push(...o.extra());
  return add(build(parts), x, z, { v: 1, cols: [cCyl(0.72, 0.24)], walk: walkState(o.sp, 0.08) });
}
// Kleine sitzende Figur (Fahrgäste, Lokführer): schaut nach +z, sitzt bei y = 0. Mit gruppe() an ihren Platz setzen
export function sitzer(hemd = lpick(C.shirt)) {
  const haut = lpick(C.skin), haar = lpick(C.hair), hose = lpick(C.pants), p = [P(GE.frustLo, hemd, 0, 0.25, 0, 0.17, 0.46, 0.14), P(GE.perle, haut, 0, 0.6, 0, 0.155), P(GE.perle, haar, 0, 0.665, -0.035, 0.168, 0.12, 0.165)];
  for (const s of [-1, 1]) p.push(P(GE.box, hemd, s * 0.17, 0.34, 0.09, 0.075, 0.075, 0.28, 0.25), P(GE.box, hose, s * 0.075, 0.06, 0.16, 0.115, 0.11, 0.34), P(GE.blob, INK, s * 0.058, 0.62, 0.138, 0.022));
  return p;
}
// Schrift aus geraden Strichen (Raster: 2 breit, 4 hoch) für Schilder. x = Mitte, y = Unterkante, h = Höhe, schaut nach +z. Gibt die Breite zurück
const ABC = { A: '0004 0424 2420 0222', B: '0004 0414 1423 2312 0212 1221 2110 1000', C: '2404 0400 0020', D: '0004 0414 1423 2321 2110 1000', E: '2404 0400 0222 0020', F: '2404 0400 0212',
  G: '2404 0400 0020 2022 2212', H: '0004 2420 0222', I: '0004', K: '0004 0224 0220', L: '0400 0020', M: '0004 0412 1224 2420', N: '0004 0420 2024', O: '0004 0424 2420 2000', P: '0004 0424 2422 2202',
  R: '0004 0424 2422 2202 1220', S: '2404 0402 0222 2220 2000', T: '0424 1410', U: '0400 0020 2024', W: '0400 0012 1220 2024', Z: '0424 2400 0020' };
export function schrift(parts, text, x, y, z, h, farbe) {
  const u = h * 0.2, B = b => (b === 'I' ? 0 : 2 * u) + u, luft = h * 0.13, breite = [...text].reduce((s, b) => s + B(b) + luft, -luft); let cx = x - breite / 2 + u / 2;
  for (const b of text) { for (const s of (ABC[b] || '').split(' ')) { if (!s) continue; const [a0, b0, a1, b1] = [...s].map(v => v * u), l = Math.hypot(a1 - a0, b1 - b0);
      parts.push(zart(P(GE.box, farbe, cx + (a0 + a1) / 2, y + u / 2 + (b0 + b1) / 2, z, l + (a0 !== a1 && b0 !== b1 ? 0.15 * u : u), u, 0.03, 0, 0, Math.atan2(b1 - b0, a1 - a0)))); }
    cx += B(b) + luft; }
  return breite;
}
// Schirm: gewölbtes Streifentuch mit Volant und Knauf (ohne Mast)
const SCHIRM = lathe([[1.0, 0], [0.93, 0.1], [0.62, 0.29], [0.3, 0.4], [0, 0.45]], 16);
export function schirm(parts, x, y, z, r, c1, c2) {
  const t = P(SCHIRM, c1, x, y, z, r); t.paint = (px, py, pz) => Math.floor(((Math.atan2(pz - z, px - x) / 6.2832 + 1) % 1) * 8) % 2 ? c2 : c1; parts.push(t, P(GE.blob, c1, x, y + r * 0.49, z, 0.07));
  for (let i = 0; i < 16; i++) { const f = (i + 0.5) / 16 * 6.28319; parts.push(P(GE.box, i >> 1 & 1 ? c2 : c1, x + Math.cos(f) * 0.975 * r, y - 0.05 * r, z + Math.sin(f) * 0.975 * r, 0.03, 0.13 * r, 0.385 * r, 0, -f, 0)); }
}
// Mülleimer: rund (mit Deckelrand, Ringen, Aufkleber) oder eckig (mit Einwurf-Schlitz und Rillen)
export function bin(x, z, cols = C.bin) {
  const c = pick(cols), round = rnd() < 0.5, dk = shade(c, 0.6), mid = shade(c, 0.8);
  const parts = round
    ? [P(GE.cyl, c, 0, 0.42, 0, 0.3, 0.84, 0.3), P(GE.cylLo, dk, 0, 0.87, 0, 0.35, 0.08, 0.35), P(GE.cylLo, '#2a2d36', 0, 0.915, 0, 0.25, 0.02, 0.25),
      P(GE.cylLo, mid, 0, 0.6, 0, 0.312, 0.05, 0.312), P(GE.cylLo, mid, 0, 0.2, 0, 0.312, 0.05, 0.312), P(GE.box, '#ffffff', 0, 0.4, 0.3, 0.18, 0.14, 0.02)]
    : [P(GE.box, c, 0, 0.45, 0, 0.6, 0.86, 0.6), P(GE.box, dk, 0, 0.93, 0, 0.68, 0.12, 0.68), P(GE.box, '#2a2d36', 0, 0.78, 0.305, 0.34, 0.07, 0.02),
      P(GE.box, mid, -0.15, 0.38, 0.305, 0.04, 0.56, 0.02), P(GE.box, mid, 0.15, 0.38, 0.305, 0.04, 0.56, 0.02), P(GE.box, dk, 0, 0.03, 0, 0.64, 0.06, 0.64)];
  return add(build(parts), x, z, { v: 1, ry: LR(0, 6.28), cols: [round ? cCyl(0.46, 0.34) : cBox(0.33, 0.49, 0.33)] });
}
// Laterne: Sockel mit Ring, Mast, Arm mit Strebe, Leuchte mit Schirm und Glas (lang und dünn: kippt gern über die Kante)
export function lamp(x, z, col = '#3a4152', light = '#fff3a8') {
  const hi = shade(col, 1.45);
  const m = build([P(GE.cylLo, col, 0, 0.16, 0, 0.2, 0.32, 0.2), P(GE.cylLo, hi, 0, 0.35, 0, 0.13, 0.08, 0.13),
    P(GE.cylLo, col, 0, 1.85, 0, 0.065, 3.0, 0.065), P(GE.cylLo, hi, 0, 2.7, 0, 0.09, 0.06, 0.09), P(GE.blob, col, 0, 3.38, 0, 0.09),
    P(GE.box, col, 0.3, 3.38, 0, 0.62, 0.08, 0.08), P(GE.box, col, 0.13, 3.21, 0, 0.36, 0.06, 0.06, 0, 0, 0.75),
    P(GE.cone, col, 0.58, 3.42, 0, 0.31, 0.2, 0.31), leucht(P(GE.cylLo, light, 0.58, 3.25, 0, 0.19, 0.16, 0.19)), P(GE.cylLo, col, 0.58, 3.15, 0, 0.1, 0.05, 0.1)]);
  return add(m, x, z, { v: 3, ry: R(0, 6.28), cols: [cCyl(0.18, 0.17), cCyl(1.75, 0.08, 0, 1.75), cBox(0.38, 0.15, 0.16, 0.36, 3.35, 0)] });
}
// Parkbank: Sitz- und Lehnenlatten aus Holz, Gestell mit Armlehnen aus Gusseisen
export function bench(x, z, ry = 0, wood = '#d98c45') {
  const iron = '#3a4152', w2 = shade(wood, 0.88), parts = [];
  for (const [i, sz] of [[0, -0.17], [1, 0], [2, 0.17]]) parts.push(P(GE.box, i % 2 ? w2 : wood, 0, 0.45, sz, 1.6, 0.06, 0.15));
  parts.push(P(GE.box, wood, 0, 0.66, -0.27, 1.6, 0.13, 0.05, -0.18, 0, 0), P(GE.box, w2, 0, 0.85, -0.305, 1.6, 0.13, 0.05, -0.18, 0, 0));
  for (const sx of [-0.66, 0.66]) parts.push(P(GE.box, iron, sx, 0.32, 0.2, 0.07, 0.64, 0.07), P(GE.box, iron, sx, 0.47, -0.25, 0.07, 0.94, 0.07, -0.18, 0, 0),
    P(GE.box, iron, sx, 0.41, -0.02, 0.07, 0.05, 0.46), P(GE.box, iron, sx, 0.64, 0.0, 0.08, 0.05, 0.5));
  return add(build(parts), x, z, { v: 3, ry, s: 0.73, cols: [cBox(0.8, 0.26, 0.26, 0, 0.26), cBox(0.8, 0.22, 0.06, 0, 0.75, -0.22)] });
}
// Laubbaum: schlanker Stamm mit zwei Ästen, Krone aus sechs Ballen in drei Grüntönen (oben heller), manchmal mit Früchten oder Blüten
// Kleine Blattbüschel auf der Krone: oben hell, unten dunkel. balls = [[x, y, z, Radius], …]
export function blaetter(parts, balls, g, n, k, r = 0.2) {
  const hell = shade(g, 1.24), dunkel = shade(g, 0.8);
  for (let i = 0, t = 0; i < n && t < n * 5; t++) { const [bx, by, bz, br] = balls[t % balls.length], a = LR(0, 6.28), e = i % 3 ? LR(0.2, 1.25) : LR(-0.4, 0.1), nx = Math.cos(a) * Math.cos(e), ny = Math.sin(e), nz = Math.sin(a) * Math.cos(e), q = r * LR(0.75, 1.25);
    const x = bx + nx * br, y = by + ny * br, z = bz + nz * br; if (balls.some(b => b[3] !== br && Math.hypot(x - b[0], y - b[1], z - b[2]) < b[3] * 1.02)) continue;   // liegt in einem anderen Ballen
    parts.push(sway(zart(P(GE.blob, i % 3 ? hell : dunkel, x, y, z, q, q * 0.34, q * 0.6, ...auf(nx, ny, nz))), k)); i++; }
}
export function tree(x, z, leaf = C.leaf, trunk = '#9a6236') {
  const s = R(1, 1.5), g = pick(leaf), g2 = shade(g, 0.84), g3 = shade(g, 1.13), g4 = shade(g, 0.93), cy = 1.6 + s, w = 0.022, td = shade(trunk, 0.78);
  const parts = [P(GE.frustLo, trunk, 0, 0.85, 0, 0.21, 1.7, 0.21), P(GE.box, td, 0.03, 0.62, 0.165, 0.03, 0.4, 0.03, 0.05, 0, 0.1), P(GE.box, td, -0.08, 1.02, 0.14, 0.03, 0.3, 0.03, 0.05, 0, -0.1),
    P(GE.cylLo, trunk, 0.3, cy - s * 0.55, 0.08, 0.055, 0.75, 0.055, 0.2, 0, -0.8), P(GE.cylLo, trunk, -0.27, cy - s * 0.6, -0.1, 0.05, 0.65, 0.05, -0.25, 0, 0.85)];
  for (const f of [0.3, 2.3, 4.4]) parts.push(P(GE.frustLo, trunk, Math.cos(f) * 0.19, 0.07, Math.sin(f) * 0.19, 0.11, 0.2, 0.09, Math.sin(f) * 0.6, 0, -Math.cos(f) * 0.6));   // Wurzelansätze
  const balls = [[0, cy, 0, s], [s * 0.62, cy - s * 0.3, s * 0.2, s * 0.66], [-s * 0.58, cy - s * 0.27, -s * 0.25, s * 0.6], [s * 0.1, cy - s * 0.12, -s * 0.64, s * 0.56], [-s * 0.16, cy - s * 0.34, s * 0.6, s * 0.52], [-s * 0.12, cy + s * 0.62, s * 0.08, s * 0.58]];
  balls.forEach(([a, b, c, r], i) => parts.push(sway(P(i ? GE.sphLo : GE.sph, [g, g2, g2, g4, g4, g3][i], a, b, c, r), w)));
  blaetter(parts, balls, g, 20, w, 0.21);
  if (chance(0.2)) { const fc = lpick(['#ff4136', '#ff7ac6', '#ffffff', '#ffb02e']);
    for (let i = 0; i < 9; i++) { const a = LR(0, 6.28), e = LR(-0.2, 0.9); parts.push(sway(P(GE.blob, fc, Math.cos(a) * Math.cos(e) * s * 1.03, cy + Math.sin(e) * s * 1.03, Math.sin(a) * Math.cos(e) * s * 1.03, 0.1), w)); } }
  return add(build(parts), x, z, { v: 9, ry: R(0, 6.28), cols: [cCyl(0.8, 0.2), cBall(s * 1.05, 0, 1.6 + s)] });
}
// Tanne: fünf Etagen gezackter Zweige im Wechsel heller und dunkler, jede etwas gedreht
export function pine(x, z, g = '#2f9e5b') {
  const s = R(0.9, 1.3), parts = [P(GE.frustLo, '#9a6236', 0, 0.55, 0, 0.18, 1.1, 0.18)];
  [[1.42, 1.15, 1.2, 0.9], [1.2, 1.1, 1.85, 1.06], [0.97, 1.05, 2.45, 0.95], [0.74, 1.0, 3.05, 1.14], [0.48, 0.95, 3.62, 1.28]].forEach(([r, h, y, f], i) =>
    parts.push(sway(P(GE.tanne, shade(g, f), 0, y * s, 0, r * s, h * s, r * s, 0, i * 0.9 + x, 0), 0.012)));
  return add(build(parts), x, z, { v: 9, cols: [cCyl(0.5, 0.18), cCone(1.55 * s, 1.25 * s, 0, 2.35 * s)] });
}
// Busch: vier Ballen in verschiedenen Grüntönen mit Blattbüscheln, manchmal mit Blüten
export function bush(x, z, leaf = C.leaf, flowers = ['#ff7ac6', '#fff', '#ffd23f']) {
  const s = R(0.5, 0.8), g = pick(leaf), w = 0.03;
  const parts = [P(GE.sph, g, 0, s * 0.7, 0, s, s * 0.85, s), P(GE.sphLo, shade(g, 0.85), s * 0.72, s * 0.48, 0.1, s * 0.68, s * 0.58, s * 0.68),
    P(GE.sphLo, shade(g, 0.92), -s * 0.66, s * 0.45, -s * 0.18, s * 0.6, s * 0.52, s * 0.6), P(GE.sphLo, shade(g, 1.12), -s * 0.2, s * 1.05, -s * 0.3, s * 0.5, s * 0.4, s * 0.5)].map(t => sway(t, w));
  if (flowers && rnd() < 0.4) for (let i = 0; i < 3; i++) {
    const fc = pick(flowers), fx = R(-s, s) * 0.7, fz = R(-s, s) * 0.6, top = s * 0.7 + s * 0.85 * Math.sqrt(Math.max(0, 1 - (fx * fx + fz * fz) / (s * s)));
    parts.push(sway(P(GE.blob, fc, fx, top, fz, 0.12), w), sway(P(GE.blob, fc, -fx * 0.7, top - s * 0.25, fz * 0.4 + s * 0.65, 0.1), w));
  } else blaetter(parts, [[0, s * 0.62, 0, s * 0.93], [-s * 0.2, s * 0.98, -s * 0.3, s * 0.44], [s * 0.72, s * 0.42, 0.1, s * 0.63]], g, 11, w, 0.13);
  return add(build(parts), x, z, { v: 3, ry: R(0, 6.28), cols: [cBall(s * 0.9, 0, s * 0.75)] });
}

// Satteldach: Ziegelflächen mit Überstand, Giebel in Wandfarbe, First, Ortgang, Regenrinnen (Material: ROOF_MAT)
export function satteldach(w, d, rh, rc, wall) {
  const Wr = w / 2 + 0.05, a = Math.atan2(rh, Wr), ca = Math.cos(a), sa = Math.sin(a), L = Math.hypot(Wr, rh), t = 0.14, len = L + 0.42, D = d + 0.6;
  const on = (s, m, o) => [s * (m * ca + o * sa), rh - m * sa + o * ca];   // Punkt auf der Dachseite s: m Meter vom First abwärts, o Meter über der Fläche
  const wood = '#fbf8f2', parts = [P(GE.prism, wall, 0, 0, 0, 2 * Wr, rh, d)];
  for (const s of [-1, 1]) {
    parts.push(PTiled(len, t, D, rc, 1, 0.9, s > 0, ...on(s, len / 2 - 0.05, t / 2), 0, -s * a));
    for (const e of [-1, 1]) parts.push(P(GE.box, wood, ...on(s, len / 2 - 0.05, t / 2 + 0.03), e * (D / 2 + 0.035), len + 0.04, t + 0.12, 0.07, 0, 0, -s * a));
    parts.push(P(GE.cylLo, '#c9ced8', ...on(s, len - 0.1, -0.05), 0, 0.075, D, 0.075, Math.PI / 2, 0, 0));
  }
  parts.push(P(GE.cylLo, shade(rc, 0.72), 0, rh + t / ca, 0, 0.15, D + 0.08, 0.15, Math.PI / 2, 0, 0));
  return { parts, on, a, ca, L, t, len, D, Wr };
}
// Gebäude aus Etagen: Jede Etage und das Dach sind eigene Objekte. Beim Fressen fällt das Haus Stück für Stück auseinander.
// st: wall (Farbe), roof ('pitched' | 'flat' | 'none'), roofCol, fh (Etagenhöhe), door, awning, balcony, band, base, ry, vk (Wert-Faktor), tile,
//     flowers (Blumenkästen vorne), solar (Anteil 0–1: Solarzellen auf dem Satteldach), shops (Farbe: gestreifte Markise über dem Erdgeschoss),
//     extra (Funktion (etage, teile, w, d, fh) für eigene Teile je Etage, beim Dach ist etage = 'dach'), shutters (Farbe der Fensterläden), win ('house' | 'flat' | 'mond': Fensterart, ab 5 Etagen 'flat'), trim (Farbe der Eckkanten),
//     sockel (Farbe des Sockels), tank ([Farbe, Farbe der Ringe] des Wassertanks)
const BOX_FLOWERS = ['#ff7ac6', '#ffd23f', '#ff5a4e', '#ffffff', '#9b6bff'];
const lum = hex => { const c = new THREE.Color(hex); return 0.3 * c.r + 0.59 * c.g + 0.11 * c.b; };
// Haustür: Rahmen, Türblatt mit Glaseinsatz und Füllungen, Klinke, Stufe und Wandlampe. Steht ein Stück vor der Wand (vor dem Sockel).
function doorParts(fz, fh, col, trim) {
  const dh = Math.min(2.05, fh - 0.55), dk = shade(col, 0.75);
  return [P(GE.box, trim, 0, (dh + 0.16) / 2, fz + 0.08, 1.34, dh + 0.16, 0.2), P(GE.box, col, 0, dh / 2, fz + 0.19, 1.06, dh, 0.04),
    P(GE.box, '#a8dcf5', 0, dh * 0.76, fz + 0.215, 0.6, dh * 0.24, 0.02), P(GE.box, dk, -0.23, dh * 0.3, fz + 0.215, 0.34, dh * 0.36, 0.02),
    P(GE.box, dk, 0.23, dh * 0.3, fz + 0.215, 0.34, dh * 0.36, 0.02), P(GE.blob, '#ffd23f', 0.38, dh * 0.48, fz + 0.23, 0.05),
    P(GE.box, '#cfc8bc', 0, 0.07, fz + 0.42, 1.7, 0.14, 0.56),
    P(GE.box, '#3a4152', 0.86, dh - 0.05, fz + 0.06, 0.14, 0.24, 0.12), P(GE.box, '#fff3a8', 0.86, dh - 0.07, fz + 0.125, 0.1, 0.15, 0.02)];
}
export function building(x, z, w, d, floors, st = {}) {
  const wall = st.wall || pick(C.wall), fh = st.fh || FH, ry = st.ry || 0, rc = st.roofCol || pick(C.roof), vk = st.vk || 1, tile = st.tile || 2.7;
  const win = st.win || (floors >= 5 ? 'flat' : 'house'), trim = st.trim || (lum(wall) > 0.93 ? '#dde2ea' : '#fdfaf3');
  const nx = Math.max(1, Math.round(w / tile)), tw = w / nx, nz = Math.max(1, Math.round(d / tile)), tz = d / nz, fz = d / 2, door = st.door !== false;
  const gap = door && nx % 2 ? tw : 0;   // ungerade Fensterzahl: An der mittleren Fensterachse sitzt unten die Haustür statt eines Fensters
  const pieces = [];
  for (let k = 0; k < floors; k++) {
    const shop = k === 0 && st.shops, mat = shop ? MAT_SHOP : win === 'flat' ? MAT_FLAT : win === 'mond' ? MAT_MOND : MAT;
    const parts = [PWall(w, fh, d, 0, fh / 2, 0, wall, tile, fh, k === 0 ? gap : 0)];
    parts.push(P(GE.box, st.band || '#ece6da', 0, fh - 0.09, 0, w + 0.25, 0.2, d + 0.25));   // 1 cm höher als die Wand: Lägen beide gleich hoch, flimmerte die Decke, sobald das Dach weg ist
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) parts.push(P(GE.box, trim, sx * w / 2, fh / 2 - 0.05, sz * d / 2, 0.26, fh - 0.1, 0.26));   // Eckkanten
    if (k === 0) {
      if (st.base !== false) parts.push(P(GE.box, st.sockel || '#a39a8c', 0, 0.18, 0, w + 0.2, 0.36, d + 0.2));
      if (door) parts.push(...doorParts(fz, fh, st.doorCol || '#8a5634', trim));
      if (st.awning !== false && fh >= 2.8) { const ac = st.awnCol || rc, ay = Math.min(fh - 0.4, 2.42);   // Vordach über der Tür
        parts.push(P(GE.box, ac, 0, ay, fz + 0.48, 1.8, 0.1, 0.84, 0.12, 0, 0), P(GE.box, shade(ac, 0.8), 0, ay - 0.1, fz + 0.89, 1.8, 0.16, 0.05)); }
      if (st.shops) {   // Läden im Erdgeschoss: gestreifte Markise über die ganze Breite, vorne mit Volant
        const n = Math.max(4, Math.round(w / 0.6)), sw = (w - 0.4) / n;
        for (let i = 0; i < n; i++) { const c = i % 2 ? '#ffffff' : st.shops, cx = -w / 2 + 0.2 + (i + 0.5) * sw;
          parts.push(P(GE.box, c, cx, 2.35, fz + 0.45, sw, 0.1, 0.95, 0.35, 0, 0), P(GE.box, c, cx, 2.08, fz + 0.92, sw, 0.18, 0.04)); }
      }
    } else if (st.balcony) {   // Balkon: Platte, Brüstung mit Handlauf, Seitenteile, manchmal eine Pflanze
      const bw = w * 0.7, bc = st.balcony;
      parts.push(P(GE.box, '#ffffff', 0, 0.1, fz + 0.5, bw, 0.18, 1.0), P(GE.box, bc, 0, 0.5, fz + 0.965, bw, 0.62, 0.07),
        P(GE.box, bc, -bw / 2 + 0.035, 0.5, fz + 0.5, 0.07, 0.62, 0.93), P(GE.box, bc, bw / 2 - 0.035, 0.5, fz + 0.5, 0.07, 0.62, 0.93),
        P(GE.box, '#ffffff', 0, 0.84, fz + 0.965, bw + 0.08, 0.07, 0.14));
      if (chance(0.55)) { const px = LR(-bw * 0.38, bw * 0.38); parts.push(P(GE.box, '#d9774a', px, 0.33, fz + 0.62, 0.32, 0.28, 0.32), P(GE.blob, lpick(C.leaf), px, 0.62, fz + 0.62, 0.26)); }
    }
    if (st.latten) { const lc = shade(wall, 0.86);   // senkrechte Holzlatten rundherum (Hütten)
      for (const s of [-1, 1]) { for (let i = 1; i < 10; i++) { const a = -w / 2 + i * w / 10; if (s < 0 || Math.abs(a) > 0.72) parts.push(zart(P(GE.box, lc, a, fh / 2, s * (d / 2 + 0.005), 0.035, fh - 0.3, 0.02))); }
        for (let i = 1; i < 9; i++) parts.push(zart(P(GE.box, lc, s * (w / 2 + 0.005), fh / 2, -d / 2 + i * d / 9, 0.02, fh - 0.3, 0.035))); } }
    if (st.shutters && win === 'house' && !shop) {   // Fensterläden links und rechts jedes Fensters, auf allen vier Seiten
      const sh = fh * 0.47, sy = fh * 0.545, sd = shade(st.shutters, 0.78);
      for (const [len, n, t, alongX] of [[w, nx, tw, true], [d, nz, tz, false]]) {
        const sw = t * 0.18, off = t * 0.25 + sw / 2 + 0.03;
        for (const side of [-1, 1]) for (let i = 0; i < n; i++) for (const s of [-1, 1]) {
          const c = -len / 2 + (i + 0.5) * t + s * off;
          if (alongX && k === 0 && side === 1 && door && Math.abs(c) - sw / 2 < 0.8) continue;   // nicht an der Haustür
          if (alongX) parts.push(P(GE.box, st.shutters, c, sy, side * (fz + 0.04), sw, sh, 0.07), P(GE.box, sd, c, sy, side * (fz + 0.08), sw * 0.55, sh * 0.8, 0.02));
          else parts.push(P(GE.box, st.shutters, side * (w / 2 + 0.04), sy, c, 0.07, sh, sw), P(GE.box, sd, side * (w / 2 + 0.08), sy, c, 0.02, sh * 0.8, sw * 0.55));
        }
      }
    }
    if (st.flowers && fh >= 2.4) {   // Blumenkästen unter den Fenstern der Vorderseite (Zufallszahlen wie bisher, damit die Welt gleich bleibt)
      const fy = fh * 0.29 + 0.02;
      for (let i = 0; i < nx; i++) {
        const cx = -w / 2 + (i + 0.5) * tw, bw = tw * 0.44;
        if ((k === 0 && Math.abs(cx) < 0.9) || rnd() < 0.3) continue;   // nicht vor der Tür, nicht überall
        const fl = [pick(BOX_FLOWERS), pick(BOX_FLOWERS), pick(BOX_FLOWERS)];
        if (shop || win !== 'house') continue;
        parts.push(P(GE.box, '#9a6236', cx, fy, fz + 0.17, bw, 0.2, 0.26), P(GE.box, '#5a3a22', cx, fy + 0.1, fz + 0.17, bw * 0.9, 0.02, 0.2));
        for (let j = 0; j < 5; j++) parts.push(P(GE.blob, j % 2 ? lpick(C.leaf) : fl[j >> 1], cx + (j - 2) * bw / 5.2, fy + 0.17 + LR(0, 0.05), fz + 0.19 + LR(-0.04, 0.04), LR(0.085, 0.115)));
      }
    }
    if (st.extra) st.extra(k, parts, w, d, fh);
    const cols = [cBox(w / 2, fh / 2, d / 2)];
    pieces.push(add(build(parts, mat), x, z, { y: k * fh, ry, v: Math.max(3, Math.round(w * d * fh / 10 * vk)), cols, fade: true }));
  }
  const top = floors * fh, roof = st.roof || 'flat';
  if (roof === 'pitched') {   // Satteldach: Ziegelflächen mit Überstand, Giebel in Wandfarbe, First, Ortgang, Regenrinnen
    const rh = Math.min(w, d) * (st.rh || R(0.35, 0.5)), W2 = (w + 0.6) / 2, D2 = (d + 0.6) / 2;
    const { parts, on, a, ca, L, t, len, D, Wr } = satteldach(w, d, rh, rc, wall), wood = '#fbf8f2';
    if (rh > 1.5) for (const e of [-1, 1]) { const gy = rh * 0.36, gz = e * (d / 2 + 0.03);   // rundes Giebelfenster
      parts.push(P(GE.cyl, wood, 0, gy, gz, 0.34, 0.06, 0.34, Math.PI / 2, 0, 0), P(GE.cyl, '#7fc4ee', 0, gy, gz + e * 0.025, 0.25, 0.04, 0.25, Math.PI / 2, 0, 0),
        P(GE.box, wood, 0, gy, gz + e * 0.05, 0.5, 0.05, 0.02), P(GE.box, wood, 0, gy, gz + e * 0.05, 0.05, 0.5, 0.02)); }
    if (st.chimney !== false && rnd() < 0.6) {   // Schornstein mit Abdeckplatte
      const cx = w * 0.25, cz = d * 0.12, sy = rh * (1 - cx / Wr) + t / ca, ct = Math.max(sy + 0.7, rh + 0.25);
      parts.push(P(GE.box, '#b5674d', cx, (sy - 0.3 + ct) / 2, cz, 0.55, ct - sy + 0.3, 0.55), P(GE.box, '#a2593f', cx, ct - 0.3, cz, 0.57, 0.06, 0.57),
        P(GE.box, '#8e4f3b', cx, ct + 0.06, cz, 0.72, 0.12, 0.72), P(GE.box, '#2a2d36', cx, ct + 0.125, cz, 0.36, 0.01, 0.36));
    }
    if (st.solar && rnd() < st.solar) {   // Solarzellen auf der linken Dachseite (rechts steht der Schornstein), mit Raster
      const m = len * 0.48, pw = L * 0.62, pd = D * 0.6;
      parts.push(P(GE.box, '#26355e', ...on(-1, m, t + 0.04), 0, pw, 0.07, pd, 0, 0, a), P(GE.box, '#6f8fd8', ...on(-1, m, t + 0.08), 0, pw, 0.02, 0.035, 0, 0, a));
      for (const q of [-1, 1]) parts.push(P(GE.box, '#6f8fd8', ...on(-1, m + q * pw / 6, t + 0.08), 0, 0.035, 0.02, pd, 0, 0, a));
    }
    if (st.extra) st.extra('dach', parts, w, d, rh);
    pieces.push(add(build(parts, ROOF_MAT), x, z, { y: top, ry, v: Math.max(2, Math.round(w * d * rh / 20 * vk)), fade: true,
      cols: [cHull([-W2, 0, -D2, W2, 0, -D2, -W2, 0, D2, W2, 0, D2, 0, rh, -D2, 0, rh, D2])] }));
  } else if (roof === 'flat') {   // Flachdach: Attika, Kiesfläche, Klimagerät mit Lüfter, Lüftungsrohre, große Häuser mit Wassertank und Treppenhaus
    const sl = st.slab || '#b9c0cc', W = w + 0.15, Dd = d + 0.15, pc = shade(sl, 1.12), ax = w * 0.2, az = -d * 0.15;
    const parts = [P(GE.box, sl, 0, 0.155, 0, W, 0.38, Dd), P(GE.box, shade(sl, 0.88), 0, 0.355, 0, W - 0.5, 0.02, Dd - 0.5),
      P(GE.box, pc, 0, 0.5, Dd / 2 - 0.1, W, 0.32, 0.2), P(GE.box, pc, 0, 0.5, -Dd / 2 + 0.1, W, 0.32, 0.2),
      P(GE.box, pc, W / 2 - 0.1, 0.5, 0, 0.2, 0.32, Dd - 0.4), P(GE.box, pc, -W / 2 + 0.1, 0.5, 0, 0.2, 0.32, Dd - 0.4),
      P(GE.rbox, '#e3e7ee', ax, 0.7, az, 1.3, 0.8, 1.0), P(GE.cylLo, '#3a4152', ax + 0.22, 1.105, az, 0.33, 0.02, 0.33),
      P(GE.box, '#b9c0cc', ax + 0.22, 1.12, az, 0.62, 0.02, 0.07), P(GE.box, '#b9c0cc', ax + 0.22, 1.12, az, 0.07, 0.02, 0.62),
      P(GE.box, '#aab2c0', ax - 0.38, 0.72, az + 0.505, 0.38, 0.5, 0.02)];
    for (const [vx, vz] of [[-w * 0.3, -d * 0.28], [w * 0.05, d * 0.3]]) parts.push(P(GE.cylLo, '#9aa3b5', vx, 0.62, vz, 0.08, 0.55, 0.08), P(GE.cylLo, '#6d7686', vx, 0.91, vz, 0.13, 0.06, 0.13));
    const cols = [cBox(w / 2 + 0.07, 0.17, d / 2 + 0.07, 0, 0.17), cBox(0.65, 0.4, 0.5, w * 0.2, 0.7, -d * 0.15)];
    if (floors >= 4 && rnd() < 0.6) { const tx = -w * 0.22, tq = d * 0.15, [t1, t2] = st.tank || ['#c98a52', '#8a5634'];   // Wassertank mit Ringen
      parts.push(P(GE.cyl, t1, tx, 1.55, tq, 0.8, 1.6, 0.8), P(GE.cone, t2, tx, 2.75, tq, 0.95, 0.8, 0.95),
        P(GE.cyl, t2, tx, 1.15, tq, 0.83, 0.07, 0.83), P(GE.cyl, t2, tx, 1.95, tq, 0.83, 0.07, 0.83));
      cols.push(cCyl(0.8, 0.8, tx, 1.55, tq)); }
    if (floors >= 5) { const hx = w * 0.26, hz = d * 0.22;   // Treppenhaus-Aufbau mit Tür
      parts.push(P(GE.box, wall, hx, 1.45, hz, 2.4, 2.2, 2.2), P(GE.box, sl, hx, 2.62, hz, 2.6, 0.14, 2.4), P(GE.box, '#3a4152', hx, 1.2, hz + 1.11, 0.9, 1.7, 0.03)); }
    if (st.extra) st.extra('dach', parts, w, d, 0.34);
    pieces.push(add(build(parts), x, z, { y: top, ry, v: Math.max(2, Math.round(w * d / 12 * vk)), fade: true, cols }));
  }
  for (const p of pieces) p.link = pieces;
  const rw = Math.abs(Math.sin(ry)) > 0.7 ? d : w, rd = Math.abs(Math.sin(ry)) > 0.7 ? w : d;
  const vx = Math.round(Math.sin(ry)), vz = Math.round(Math.cos(ry));   // Vorderseite (dort ist die Tür): etwas mehr Platz lassen
  blocked.push([x - rw / 2 - 0.6 - (vx < 0 ? 0.6 : 0), x + rw / 2 + 0.6 + (vx > 0 ? 0.6 : 0), z - rd / 2 - 0.6 - (vz < 0 ? 0.6 : 0), z + rd / 2 + 0.6 + (vz > 0 ? 0.6 : 0)]);
  return pieces;
}

// ================= Fahrzeuge und Endboss =================
// Ruderboot (Bug = +x): Rumpf mit Scheuerleiste, Innenraum, Sitzbänke, Ruder, Ring am Bug
export function ruderboot(c) {
  const h = '#8a5634', w = '#c98a52', c2 = lum(c) > 0.8 ? '#4f8bff' : '#ffffff', parts = [gl(P(GE.rumpf, c, 0, 0.02, 0, 1.6, 0.66, 0.68), 0.5), P(GE.rumpfIn, h, 0, 0.02, 0, 1.6, 0.66, 0.68), zart(P(GE.box, shade(h, 0.8), -0.1, 0.25, 0, 2.2, 0.01, 0.03)), zart(P(GE.box, shade(h, 0.8), -0.1, 0.25, 0.18, 2.0, 0.01, 0.03)), zart(P(GE.box, shade(h, 0.8), -0.1, 0.25, -0.18, 2.0, 0.01, 0.03))];
  for (const [x, b] of [[-0.95, 1.05], [-0.1, 1.2], [0.72, 0.98]]) parts.push(P(GE.box, w, x, 0.46, 0, 0.24, 0.05, b));
  for (const s of [-1, 1]) parts.push(P(GE.cylLo, w, -0.35, 0.6, s * 0.34, 0.03, 2.1, 0.03, 0, s * 0.06, Math.PI / 2), P(GE.rbox, c2, 0.86, 0.6, s * 0.4, 0.5, 0.04, 0.17, 0, s * 0.06, 0), P(GE.cylLo, '#6d7686', -0.1, 0.6, s * 0.64, 0.035, 0.14, 0.035));   // Ruder und Dollen
  parts.push(P(GE.ring, '#6d7686', 1.5, 0.62, 0, 0.07, 0.07, 0.09, Math.PI / 2)); return parts;
}
// Räder an die Teile-Liste hängen: list = [[x, z], …] (vorne = +x). Reifen, Felge mit Speichen und Nabe rollen beim Fahren. stollen: Zahl der Profilklötze
export function wheels(parts, list, r = 0.4, w = 0.3, tire = '#2a2d36', rim = '#d9dde5', stollen = 0) {
  const dk = shade(rim, 0.62);
  for (const [x, z] of list) { const s = Math.sign(z), a = z + s * w / 2, d = Math.PI / 2;   // a = Außenseite
    parts.push(rad(P(GE.cyl, tire, x, r, z, r, w, r, d), x, r), rad(P(GE.cyl, rim, x, r, a, r * 0.62, 0.05, r * 0.62, d), x, r));
    for (const f of [0, 1.0472, 2.0944]) parts.push(rad(zart(P(GE.box, dk, x, r, a + s * 0.03, r * 1.1, r * 0.13, 0.02, 0, 0, f)), x, r));
    parts.push(rad(P(GE.cylLo, tire, x, r, a + s * 0.035, r * 0.18, 0.04, r * 0.18, d), x, r));
    for (let i = 0; i < stollen; i++) { const f = i / stollen * 6.28319; parts.push(rad(zart(P(GE.box, shade(tire, 1.7), x + Math.cos(f) * r, r + Math.sin(f) * r, z, r * 0.09, r * 0.13, w * 0.98, 0, 0, f)), x, r)); } }
}
// Endboss anmelden: passt erst ins Loch, wenn das Loch die ganze Grundfläche (Radius footR) umschließt
export function addBoss(g, x, z, cols, mats, h, footR = 9.5) {
  const o = add(g, x, z, { v: 1500, boss: true, cols, s: 10, mats });
  o.h = h; o.footR = footR; o.need = footR + 1; o.fk = 1;
  setBoss(o); return o;
}
