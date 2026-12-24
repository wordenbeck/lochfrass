// Lochfrass! – Welt 3: Bauernhof (Höfe, Felder, Weiden, Dorf; Endboss Windmühle)
import { THREE, MAP, ROADS, BLOCKS, INK, R, pick, rnd, setSeed, P, GE, build, add, cBox, cCyl, cBall, cHull, flat, umland, roadNet, edgeRing, hecke,
  person, bench, building, satteldach, scatter, freeSpot, canvasTex, kante, shade, laneOf, MAT, ROOF_MAT, C, TEX, walkState, blocked, bush, lamp, blaetter,
  wheels, addBoss, tube, teich, extrudeXY, lathe, ringGeo, bogen, ruderboot, LR, lpick, chance, geparkt, strassenOrdnen, neig, kreis,
  gl, leucht, nass, zart, stripes, sway, spin, legs, nickZ, wedel, kuerbisRippe } from './kit.js';

export const env = { sky: ['#5ec2ff', '#e6f7ff'], fog: 0xe6f7ff, hemi: [0xffffff, 0xc8dd9a, 1.6], sun: [0xfff1d6, 2.2], gravity: -30, dust: 0xd9c49a,
  // Stufen: wie viele XP jede Stufe braucht (eingemessen, siehe PLAN.md) und was ab Stufe 2, 3, 4 … neu hineinpasst
  xp: [13, 23, 30, 55, 85, 110, 210, 360],
  passt: ['Schafe und Bänke', 'Kühe und Heuballen', 'Traktoren', 'Apfelbäume', 'Silos und Brunnen', 'Bauernhäuser', 'Scheunen'],
  erde: { rand: '#58b53a', schichten: ['#7a4a2a', '#98633a', '#80685a', '#565060'], stein: ['#c9b79c', '#a39a90', '#8b8894'], fund: 'gemuese' } };

const HI = Math.PI / 2, WOOD = '#c98a52', DARK = '#8a5634', STROH = '#e8c35a';
const zuf = (a, b) => a + Math.random() * (b - a);
// Feldweg (Kachel 14 × 7 m): ausgefahrene Spuren mit Reifenprofil, Grasstreifen in der Mitte, unregelmäßiger Rand. quer = für Wege in z-Richtung
const WEG = quer => kante(canvasTex(quer ? 512 : 1024, x => {
  const L = 1024, B = 512, w = (a, p) => Math.sin(a / L * 6.28319 * p), rand = (a, k) => 24 + 9 * w(a, 3 + k) + 5 * w(a + 90 * k, 7) + 3 * w(a, 17 + k);
  if (quer) { x.translate(B, 0); x.rotate(HI); }
  const flaeche = (e, c) => { x.fillStyle = c; x.beginPath(); for (let i = 0; i <= L; i += 8) x.lineTo(i, rand(i, 0) + e); for (let i = L; i >= 0; i -= 8) x.lineTo(i, B - rand(i, 2) - e); x.closePath(); x.fill(); };
  const rund = (a, fn) => { for (const o of [-L, 0, L]) if (a + o > -30 && a + o < L + 30) fn(a + o); };   // über den Kachelrand hinaus weiterzeichnen
  flaeche(0, '#8a6539'); flaeche(5, '#b88d56'); flaeche(15, '#caa36c');
  for (let i = 0; i < 260; i++) { const b = zuf(44, B - 44), r = zuf(2, 7), c = Math.random() < 0.5 ? 'rgba(146,106,62,.28)' : 'rgba(236,208,158,.4)'; rund(zuf(0, L), a => { x.fillStyle = c; x.beginPath(); x.ellipse(a, b, r * 1.6, r, 0, 0, 7); x.fill(); }); }
  for (const s of [-1, 1]) { const m = B / 2 + s * 70;   // Fahrspuren
    x.fillStyle = '#ad8450'; x.beginPath(); for (let i = 0; i <= L; i += 8) x.lineTo(i, m - 22 + 3 * w(i, 5 + s)); for (let i = L; i >= 0; i -= 8) x.lineTo(i, m + 22 + 3 * w(i, 6 - s)); x.closePath(); x.fill();
    x.fillStyle = 'rgba(92,62,32,.3)'; x.beginPath(); for (let i = 0; i <= L; i += 8) x.lineTo(i, m - 22 + 3 * w(i, 5 + s)); for (let i = L; i >= 0; i -= 8) x.lineTo(i, m - 16 + 3 * w(i, 5 + s)); x.closePath(); x.fill();
    x.strokeStyle = 'rgba(92,62,32,.34)'; x.lineWidth = 5; for (let i = 0; i < L; i += 16) { x.beginPath(); x.moveTo(i, m - 13); x.lineTo(i + 7, m - 1); x.moveTo(i + 8, m + 14); x.lineTo(i + 15, m + 2); x.stroke(); } }
  for (let i = 0; i < 46; i++) { const b = zuf(46, B - 46), r = zuf(2.5, 5); rund(zuf(0, L), a => { x.fillStyle = 'rgba(80,54,30,.35)'; x.beginPath(); x.ellipse(a + 1, b + 2, r * 1.2, r, 0, 0, 7); x.fill(); x.fillStyle = '#e9dcc3'; x.beginPath(); x.ellipse(a, b, r * 1.15, r * 0.85, 0, 0, 7); x.fill(); }); }
  x.lineCap = 'round'; x.lineWidth = 3;   // Grasbüschel: Mittelstreifen und Ränder
  for (let i = 0; i < 150; i++) { const px = zuf(0, L), m = i < 86, b = m ? B / 2 + zuf(-17, 17) : i % 2 ? rand(px, 0) + zuf(2, 14) : B - rand(px, 2) - zuf(2, 14), k = [zuf(-6, -2), zuf(-1, 1), zuf(2, 6)], c = ['#6cc04a', '#86d85f', '#579f3b'][i % 3];
    rund(px, a => { x.strokeStyle = c; for (const q of k) { x.beginPath(); x.moveTo(a, b + 5); x.quadraticCurveTo(a + q * 0.3, b - 3, a + q, b - 9); x.stroke(); } }); }
}, quer ? 1024 : 512));
// Acker und Hofplatz: ein Stück Boden mit unregelmäßiger, abgerundeter Kante (eck: groß = eher eckig, klein = eher rund)
const stueck = (eck, wackel, malen) => kante(canvasTex(1024, (x, s) => {
  x.beginPath(); for (let i = 0; i <= 300; i++) { const f = i / 300 * 6.28319, c = Math.cos(f), q = Math.sin(f), r = Math.pow(Math.pow(Math.abs(c), eck) + Math.pow(Math.abs(q), eck), -1 / eck) * (s / 2 - 22) * (1 - wackel + wackel * (0.5 * Math.sin(7 * f + 1) + 0.3 * Math.sin(17 * f) + 0.2 * Math.sin(41 * f)));
    x.lineTo(s / 2 + c * r, s / 2 + q * r); } x.closePath(); x.save(); x.clip(); malen(x, s); x.restore(); x.strokeStyle = 'rgba(74,46,22,.5)'; x.lineWidth = 9; x.lineJoin = 'round'; x.stroke(); }));
const SOIL = stueck(12, 0.012, (x, s) => {   // gepflügter Acker: Furchen mit Licht- und Schattenseite, Erdklumpen
  for (let i = 0; i < 16; i++) { const y = i * 64, g = x.createLinearGradient(0, y, 0, y + 64); for (const [p, c] of [[0, '#5f3b20'], [0.18, '#7d4f2d'], [0.45, '#a06b40'], [0.62, '#96633a'], [0.85, '#6d4526'], [1, '#5f3b20']]) g.addColorStop(p, c); x.fillStyle = g; x.fillRect(0, y, s, 65); }
  for (let i = 0; i < 900; i++) { const a = zuf(0, s), b = Math.floor(zuf(0, 16)) * 64 + zuf(8, 56), r = zuf(2.5, 7); x.fillStyle = 'rgba(52,30,14,.42)'; x.beginPath(); x.ellipse(a + 1.5, b + 2.5, r * 1.3, r * 0.8, 0, 0, 7); x.fill(); x.fillStyle = Math.random() < 0.5 ? '#a8744a' : '#8a5834'; x.beginPath(); x.ellipse(a, b, r * 1.2, r * 0.75, 0, 0, 7); x.fill(); } });
const WHEAT = stueck(12, 0.012, (x, s) => {   // Stoppelfeld: gemähte Bahnen, Stoppelreihen, loses Stroh
  for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? '#e6bf57' : '#efcd6e'; x.fillRect(0, i * 128, s, 128); x.fillStyle = 'rgba(150,105,35,.28)'; x.fillRect(0, i * 128, s, 7); }
  x.lineCap = 'round'; for (let y = 10; y < s; y += 16) for (let a = zuf(0, 9); a < s; a += zuf(8, 15)) { x.strokeStyle = Math.random() < 0.5 ? 'rgba(176,128,44,.75)' : 'rgba(255,238,170,.8)'; x.lineWidth = 2.4; x.beginPath(); x.moveTo(a, y + 5); x.lineTo(a + zuf(-2, 2), y - 4); x.stroke(); }
  for (let i = 0; i < 420; i++) { const a = zuf(0, s), b = zuf(0, s), f = zuf(-0.5, 0.5), l = zuf(9, 20); x.strokeStyle = i % 2 ? '#fbe59a' : '#c9973a'; x.lineWidth = 2.6; x.beginPath(); x.moveTo(a, b); x.lineTo(a + Math.cos(f) * l, b + Math.sin(f) * l); x.stroke(); } });
const HOFPLATZ = stueck(3.4, 0.05, (x, s) => {   // Hofplatz: festgetretener Boden mit Kies
  x.fillStyle = '#cfae7c'; x.fillRect(0, 0, s, s); for (let i = 0; i < 1500; i++) { const r = zuf(1.5, 5); x.fillStyle = ['rgba(150,114,70,.4)', '#e8d8b8', '#b9976a', '#f3e8d0'][i % 4]; x.beginPath(); x.ellipse(zuf(0, s), zuf(0, s), r * 0.8, r, 0, 0, 7); x.fill(); } });
const VIER = (dx, dz, fn) => { for (const [a, b] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) fn(a * dx, b * dz, a * b); };   // vier Beine, über Kreuz im gleichen Takt

// ---------- Tiere und Leute ----------
const STROHHUT = lathe([[0.37, 0.02], [0.3, 0], [0.19, 0.03], [0.175, 0.16], [0.12, 0.215], [0, 0.23]], 14), HUTBAND = new THREE.CylinderGeometry(0.193, 0.2, 0.05, 14, 1, true);
function farmer(x, z) {   // Bäuerin/Bauer: Strohhut mit Band, Latzhose mit Trägern und Knöpfen
  const shirt = pick(['#ff5a4e', '#4f8bff', '#3fae4b', '#ffd23f', '#ffffff']), pants = pick(['#3c5a9b', '#4f6bb0', '#6b5a48']);
  return person(x, z, { shirt, pants, extra: () => { const p = [P(STROHHUT, STROH, 0, 1.43, -0.01, 1, 1, 1, -0.08), P(HUTBAND, '#ff5a4e', 0, 1.488, -0.013, 1, 1, 1, -0.08), P(GE.box, pants, 0, 0.88, 0.155, 0.25, 0.24, 0.06), zart(P(GE.box, shade(pants, 0.8), 0, 0.9, 0.19, 0.13, 0.09, 0.012))];
    for (const s of [-1, 1]) p.push(P(GE.box, pants, s * 0.095, 1.03, 0.13, 0.045, 0.16, 0.06, -0.35, 0, 0), P(GE.box, pants, s * 0.095, 0.95, -0.15, 0.045, 0.34, 0.05), zart(P(GE.blob, '#ffd23f', s * 0.095, 0.98, 0.19, 0.02))); return p; } });
}
function chicken(x, z) {   // Huhn: Flügel, Schwanzfedern, Kamm und Kehllappen
  const c = pick(['#ffffff', '#ffffff', '#c98a52', '#8a5634']), d = shade(c, 0.84), h = '#ffb000', r = '#ff4136', K = t => nickZ(t, 0.42, 0.1);
  const parts = [P(GE.sphLo, c, 0, 0.32, -0.02, 0.2, 0.185, 0.26, -0.15), P(GE.sphLo, c, 0, 0.32, 0.1, 0.16, 0.17, 0.16), K(P(GE.frustLo, c, 0, 0.47, 0.17, 0.125, 0.22, 0.12, 0.2)), K(P(GE.sphLo, c, 0, 0.59, 0.2, 0.115)),
    K(P(GE.cone, h, 0, 0.58, 0.35, 0.04, 0.12, 0.05, HI)), K(P(GE.blob, r, 0, 0.49, 0.3, 0.03, 0.055, 0.03))];
  for (const [kz, ky, q] of [[0.27, 0.69, 0.045], [0.2, 0.72, 0.058], [0.12, 0.69, 0.045]]) parts.push(K(P(GE.blob, r, 0, ky, kz, 0.028, q, q)));
  for (const q of [-0.4, 0, 0.4]) parts.push(P(GE.blatt, q ? d : shade(c, 0.74), 0, 0.38, -0.19, 0.32, 0.55, 0.2, 0, HI + q, 0.95));
  for (const s of [-1, 1]) parts.push(K(P(GE.blob, INK, s * 0.092, 0.62, 0.265, 0.024)), P(GE.sphLo, d, s * 0.18, 0.34, -0.04, 0.05, 0.11, 0.18, 0.2, 0, s * 0.12), legs(P(GE.cylLo, h, s * 0.075, 0.1, 0, 0.018, 0.2, 0.018), s, 0.2), legs(P(GE.box, h, s * 0.075, 0.012, 0.035, 0.085, 0.024, 0.13), s, 0.2));
  return add(build(parts), x, z, { v: 1, cols: [cBox(0.2, 0.3, 0.28)], walk: walkState([0.7, 1.5], 0.08, { hop: 16 }) });
}
const RINGEL = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 9 }, (_, i) => new THREE.Vector3(Math.cos(i * 1.25) * 0.055, Math.sin(i * 1.25) * 0.055, -i * 0.017))), 14, 0.017, 4);
function pig(x, z) {   // Schwein: Rüssel mit Nasenlöchern, Schlappohren, Ringelschwanz, Klauen, manche mit Flecken
  const c = '#ffb3c7', d = '#ff8fb0', e = '#d9668d', K = t => nickZ(t, 0.48, 0.28);
  const parts = [P(GE.sph, c, 0, 0.43, 0, 0.29, 0.26, 0.42), P(GE.sphLo, c, 0, 0.44, -0.2, 0.27, 0.25, 0.24), K(P(GE.sph, c, 0, 0.5, 0.42, 0.215, 0.205, 0.2)), K(P(GE.cyl, d, 0, 0.46, 0.63, 0.105, 0.1, 0.085, HI)), K(P(GE.box, e, 0, 0.365, 0.585, 0.11, 0.016, 0.03)), wedel(P(RINGEL, d, 0, 0.55, -0.42), 0, -0.42)];
  for (const s of [-1, 1]) parts.push(K(P(GE.blob, e, s * 0.04, 0.465, 0.68, 0.022, 0.032, 0.012)), K(P(GE.blob, INK, s * 0.095, 0.57, 0.585, 0.028)), K(zart(P(GE.blob, '#ff9dbb', s * 0.165, 0.46, 0.55, 0.035, 0.03, 0.025))), K(P(GE.cone, d, s * 0.14, 0.68, 0.47, 0.085, 0.17, 0.035, 0.75, 0, -s * 0.3)));
  VIER(0.15, 0.22, (lx, lz, s) => parts.push(legs(P(GE.cylLo, c, lx, 0.15, lz, 0.068, 0.22, 0.068), s, 0.28), legs(P(GE.cylLo, e, lx, 0.03, lz, 0.07, 0.06, 0.07), s, 0.28)));
  if (chance(0.4)) { const f = lpick(['#7a5148', '#e58aa8', '#5b4a4a']); for (const [a, b, q, r] of [[0.17, 0.56, -0.06, 0.15], [-0.14, 0.6, -0.24, 0.13], [-0.19, 0.5, 0.12, 0.12]]) parts.push(zart(P(GE.sphLo, f, a, b, q, r))); }
  return add(build(parts), x, z, { v: 1, cols: [cBox(0.3, 0.38, 0.5)], walk: walkState([0.5, 1.1], 0.05, { hop: 12 }) });
}
function sheep(x, z) {   // Schaf: lockige Wolle, dunkles Gesicht, Schlappohren
  const w = '#ffffff', w2 = '#efece4', k = '#3a3a44', K = t => nickZ(t, 0.85, 0.42), parts = [P(GE.sph, w, 0, 0.75, 0, 0.42, 0.37, 0.56)];
  for (let i = 0; i < 6; i++) parts.push(P(GE.sphLo, i % 2 ? w : w2, R(-0.3, 0.3), 0.95 + R(0, 0.12), R(-0.4, 0.4), 0.22));
  for (let i = 0; i < 13; i++) { const a = i * 2.4, e = -0.5 + (i % 4) * 0.26, q = Math.cos(e); parts.push(P(GE.perle, i % 3 ? w : w2, Math.cos(a) * q * 0.39, 0.76 + Math.sin(e) * 0.35, Math.sin(a) * q * 0.53, 0.15)); }
  parts.push(K(P(GE.sphLo, k, 0, 0.83, 0.64, 0.165, 0.2, 0.21, 0.4)), K(P(GE.sphLo, '#565662', 0, 0.75, 0.79, 0.105, 0.085, 0.09)), K(P(GE.box, INK, 0, 0.77, 0.875, 0.07, 0.03, 0.02)), K(P(GE.sphLo, w, 0, 1.02, 0.54, 0.17, 0.12, 0.16)), K(P(GE.perle, w2, 0.09, 1.06, 0.6, 0.08)), K(P(GE.perle, w, -0.08, 1.05, 0.63, 0.08)), wedel(P(GE.sphLo, w, 0, 0.78, -0.58, 0.09, 0.13, 0.1), 0, -0.5));
  for (const s of [-1, 1]) parts.push(K(P(GE.sphLo, k, s * 0.25, 0.9, 0.55, 0.13, 0.045, 0.07, 0, 0, -s * 0.4)), K(P(GE.perle, '#ffffff', s * 0.08, 0.89, 0.805, 0.042)), K(P(GE.blob, INK, s * 0.08, 0.89, 0.845, 0.02)));
  VIER(0.2, 0.3, (lx, lz, s) => parts.push(legs(P(GE.cylLo, k, lx, 0.25, lz, 0.05, 0.42, 0.05), s, 0.5), legs(P(GE.cylLo, INK, lx, 0.035, lz, 0.06, 0.07, 0.065), s, 0.5)));
  return add(build(parts), x, z, { v: 2, cols: [cBox(0.42, 0.6, 0.65)], walk: walkState([0.3, 0.8], 0.04, { hop: 8 }) });
}
const HORN = bogen([[0, 0], [0.1, 0.02], [0.17, 0.12], [0.15, 0.26]], 0.03, 6, 5);
function cow(x, z) {   // Kuh: Flecken, Hörner, Ohrmarke, Glocke, Euter, Schwanzquaste
  const w = '#ffffff', f = lpick([INK, INK, '#8f5432']), rosa = '#ffb3c7', K = t => nickZ(t, 1.32, 0.78), fl = (a, b, q, l, m, n) => zart(P(GE.sphLo, f, a, b, q, l, m, n));
  const parts = [P(GE.rbox, w, 0, 1.15, 0, 0.84, 0.78, 1.68), P(GE.sphLo, w, 0, 0.92, 0, 0.36, 0.28, 0.66), fl(0.41, 1.2, 0.26, 0.04, 0.24, 0.32), fl(0.41, 1.02, -0.5, 0.04, 0.2, 0.2), fl(-0.41, 1.12, -0.36, 0.04, 0.27, 0.3), fl(-0.41, 1.28, 0.42, 0.04, 0.15, 0.2), fl(0.1, 1.53, -0.2, 0.26, 0.035, 0.36), fl(-0.16, 1.53, 0.5, 0.18, 0.035, 0.18), fl(0.12, 1.2, -0.83, 0.2, 0.2, 0.04),
    P(GE.sphLo, rosa, 0, 0.72, -0.42, 0.18, 0.13, 0.2), K(P(GE.frust, w, 0, 1.36, 0.86, 0.25, 0.5, 0.29, 0.95)), K(P(GE.rbox, w, 0, 1.5, 1.05, 0.44, 0.46, 0.5)), K(P(GE.rbox, rosa, 0, 1.33, 1.32, 0.4, 0.27, 0.18)), K(fl(0.13, 1.59, 1.3, 0.12, 0.13, 0.025)), K(fl(0.22, 1.58, 1.14, 0.025, 0.13, 0.16)), K(P(GE.box, '#d9668d', 0, 1.25, 1.415, 0.22, 0.018, 0.01)),
    K(P(GE.box, '#ff5a4e', 0, 1.12, 1.09, 0.07, 0.2, 0.03, -0.3)), K(gl(P(GE.frustLo, '#ffc93c', 0, 0.99, 1.12, 0.085, 0.15, 0.085))), K(P(GE.blob, '#b5842a', 0, 0.9, 1.12, 0.035)), wedel(P(GE.cylLo, w, 0, 1.17, -0.9, 0.026, 0.62, 0.026, 0.16), 0, -0.84), wedel(P(GE.sphLo, f, 0, 0.84, -0.95, 0.06, 0.13, 0.06), 0, -0.84)];
  for (const s of [-1, 1]) parts.push(K(P(HORN, '#f2ecd9', s * 0.13, 1.7, 0.98, 1, 1, 1, 0, s > 0 ? 0 : Math.PI, 0)), K(P(GE.sphLo, s > 0 ? f : w, s * 0.33, 1.63, 0.96, 0.15, 0.055, 0.09, 0, 0, -s * 0.2)), K(zart(P(GE.sphLo, rosa, s * 0.34, 1.625, 0.985, 0.1, 0.035, 0.075, 0, 0, -s * 0.2))),
    K(P(GE.sphLo, INK, s * 0.15, 1.58, 1.315, 0.042, 0.058, 0.03)), K(zart(P(GE.blob, '#ffffff', s * 0.14, 1.605, 1.345, 0.017))), K(zart(P(GE.blob, '#b9486f', s * 0.09, 1.38, 1.415, 0.035, 0.03, 0.012))), P(GE.cylLo, '#ff9dbb', s * 0.08, 0.6, -0.36, 0.022, 0.08, 0.022));
  parts.push(K(P(GE.box, '#ffd23f', 0.42, 1.56, 0.99, 0.07, 0.08, 0.02)));
  VIER(0.28, 0.6, (lx, lz, s) => parts.push(legs(P(GE.cylLo, w, lx, 0.46, lz, 0.095, 0.72, 0.1), s, 0.8), legs(P(GE.cylLo, INK, lx, 0.06, lz, 0.108, 0.12, 0.115), s, 0.8)));
  return add(build(parts), x, z, { v: 5, cols: [cBox(0.45, 0.85, 0.95, 0, 0.85, 0.15)], walk: walkState([0.25, 0.6], 0.03, { hop: 6 }) });
}
function dog(x, z) {   // Hofhund: Halsband mit Marke, Schlappohren, Zunge, wedelt mit dem Schwanz
  const c = pick(['#a0703f', '#3a3a44', '#e8c77d']), d = shade(c, 0.68), h = shade(c, 1.4), K = t => nickZ(t, 0.5, 0.24);
  const parts = [P(GE.sphLo, c, 0, 0.4, -0.04, 0.155, 0.16, 0.33), P(GE.sphLo, c, 0, 0.41, 0.17, 0.165, 0.175, 0.17), zart(P(GE.sphLo, d, 0, 0.46, -0.1, 0.13, 0.12, 0.2)), K(P(GE.wulst, '#ff5a4e', 0, 0.53, 0.27, 0.15, 0.16, 0.15, 0.7)), K(P(GE.blob, '#ffd23f', 0, 0.45, 0.4, 0.03)),
    K(P(GE.sphLo, c, 0, 0.65, 0.36, 0.16, 0.15, 0.165)), K(P(GE.sphLo, h, 0, 0.59, 0.51, 0.08, 0.068, 0.12)), K(P(GE.blob, INK, 0, 0.63, 0.625, 0.035, 0.028, 0.028)), K(P(GE.box, '#ff7a90', 0, 0.535, 0.6, 0.055, 0.016, 0.1, 0.25)), wedel(P(GE.frustLo, c, 0, 0.6, -0.42, 0.034, 0.34, 0.034, -0.65), 0, -0.34)];
  for (const s of [-1, 1]) parts.push(K(P(GE.sphLo, d, s * 0.155, 0.64, 0.33, 0.045, 0.14, 0.08, 0, 0, s * 0.22)), K(P(GE.blob, INK, s * 0.068, 0.7, 0.495, 0.026)));
  VIER(0.1, 0.2, (lx, lz, s) => parts.push(legs(P(GE.cylLo, c, lx, 0.18, lz, 0.044, 0.3, 0.044), s, 0.34), legs(P(GE.box, h, lx, 0.028, lz + 0.02, 0.09, 0.056, 0.13), s, 0.34)));
  return add(build(parts), x, z, { v: 1, cols: [cBox(0.2, 0.38, 0.45)], walk: walkState([1.2, 2.2], 0.07, { hop: 14 }) });
}
function duck(x, z) {   // Ente: Flügel, Bürzel, flacher Schnabel, Schwimmfüße
  const c = pick(['#ffffff', '#ffd23f']), d = shade(c, 0.87), o = '#ff8a3d', K = t => nickZ(t, 0.3, 0.1);
  const parts = [P(GE.sphLo, c, 0, 0.24, 0, 0.185, 0.155, 0.27), P(GE.cone, c, 0, 0.34, -0.27, 0.09, 0.17, 0.05, -0.75), K(P(GE.frustLo, c, 0, 0.37, 0.15, 0.095, 0.18, 0.09)), K(P(GE.sphLo, c, 0, 0.48, 0.18, 0.112)), K(P(GE.sphLo, o, 0, 0.455, 0.305, 0.062, 0.022, 0.09)), K(P(GE.box, shade(o, 0.8), 0, 0.435, 0.28, 0.07, 0.014, 0.08))];
  for (const s of [-1, 1]) parts.push(P(GE.sphLo, d, s * 0.165, 0.27, -0.03, 0.045, 0.1, 0.18, 0.2, 0, s * 0.15), K(P(GE.blob, INK, s * 0.078, 0.51, 0.262, 0.02)), legs(P(GE.cylLo, o, s * 0.07, 0.07, 0, 0.018, 0.14, 0.018), s, 0.15), legs(P(GE.box, o, s * 0.07, 0.012, 0.04, 0.09, 0.022, 0.13), s, 0.15));
  return add(build(parts), x, z, { v: 1, cols: [cBox(0.2, 0.28, 0.3)], walk: walkState([0.4, 0.9], 0.04, { hop: 9 }) });
}

// ---------- Kleinkram ----------
const STIEL = bogen([[0, 0], [0.01, 0.09], [0.07, 0.16], [0.14, 0.17]], 0.035, 5, 5), RANKE = bogen([[0, 0], [0.12, 0.07], [0.2, 0.0], [0.27, 0.05], [0.33, -0.02]], 0.012, 8, 3);
function pumpkin(x, z) {   // Kürbis: Rippen, krummer Stiel, Blatt und Ranke
  const k = R(0.8, 1.2), t = P(GE.kuerbis, '#ff8a3d', 0, 0.3 * k, 0, 0.44 * k, 0.32 * k, 0.44 * k), a = LR(0, 6.28);
  t.paint = kuerbisRippe;
  return add(build([t, P(STIEL, '#6d8a3a', 0, 0.5 * k, 0, 1.05, 1.05, 1.05, 0, a, 0), P(GE.blatt, '#4fae3f', 0, 0.56 * k, 0, 0.36 * k, 0.7, 0.4 * k, 0, a + 2, 0.12), zart(P(RANKE, '#5fb84a', 0, 0.55 * k, 0, 1, 1, 1, 0, a + 3.6, -0.3))]), x, z, { v: 1, cols: [cBall(0.33 * k)] });
}
function cabbage(x, z) {   // Kohl: heller Kopf in Lagen aus Blättern
  const parts = [P(GE.sph, '#a5ea78', 0, 0.27, 0, 0.23, 0.22, 0.23)], a = LR(0, 6.28);
  for (let i = 0; i < 4; i++) { const f = a + i * 1.57; parts.push(P(GE.sphLo, i % 2 ? '#86db5c' : '#93e36a', Math.cos(f) * 0.09, 0.25, Math.sin(f) * 0.09, 0.2, 0.215, 0.2)); }
  for (let i = 0; i < 6; i++) parts.push(P(GE.blatt, i % 2 ? '#4fb53c' : '#5fc748', Math.cos(a + i * 1.047) * 0.08, 0.05, Math.sin(a + i * 1.047) * 0.08, 0.46, 0.7, 0.44, 0, -a - i * 1.047, 0.55));
  return add(build(parts), x, z, { v: 1, cols: [cBall(0.3)] });
}
const KANNE = lathe([[0.2, 0], [0.22, 0.03], [0.22, 0.52], [0.2, 0.61], [0.13, 0.74], [0.125, 0.84], [0.165, 0.9], [0.165, 0.93], [0, 0.93]], 16);
function milkCan(x, z) {   // Milchkanne: Schulter, Hals, Deckel mit Griff, zwei Henkel
  const m = '#d9dde5', d = '#9aa3b5', parts = [gl(P(KANNE, m)), P(GE.cylLo, d, 0, 0.955, 0, 0.14, 0.05, 0.14), P(HENKEL, d, 0, 0.96, 0), P(GE.cyl, d, 0, 0.5, 0, 0.227, 0.035, 0.227), P(GE.cyl, d, 0, 0.08, 0, 0.227, 0.035, 0.227), zart(P(GE.box, '#4f8bff', 0, 0.3, 0.215, 0.16, 0.13, 0.02))];
  for (const s of [-1, 1]) parts.push(P(HENKEL, d, s * 0.17, 0.67, 0, 1, 1, 1, 0, 0, -s * 1.1));
  return add(build(parts), x, z, { v: 1, ry: LR(0, 6.28), cols: [cCyl(0.49, 0.22)] });
}
const HENKEL = bogen([[-0.08, 0], [-0.07, 0.07], [0.07, 0.07], [0.08, 0]], 0.018, 7, 4);
const frucht = (parts, c, x, y, z, r) => { parts.push(P(GE.perle, c, x, y, z, r)); parts.push(zart(P(GE.box, '#6b4a2e', x, y + r, z, 0.02, 0.06, 0.02, 0.2, 0, 0.2)));
  if (c !== '#3fae4b') parts.push(zart(P(GE.blatt, '#4fae3f', x, y + r * 0.95, z, 0.11, 0.5, 0.09, 0, x * 40, 0.3))); };
function kiste(parts, x, y, z, w, h, d) {   // Obstkiste aus Latten, innen dunkel
  parts.push(P(GE.box, '#5a3a22', x, y + h * 0.42, z, w - 0.06, h * 0.8, d - 0.06));
  for (let i = 0; i < 3; i++) { const q = y + h * (0.16 + i * 0.34), c = i % 2 ? shade(WOOD, 0.92) : WOOD; for (const s of [-1, 1]) parts.push(P(GE.box, c, x, q, z + s * (d / 2 - 0.02), w, h * 0.27, 0.04), P(GE.box, c, x + s * (w / 2 - 0.02), q, z, 0.04, h * 0.27, d - 0.08)); }
  for (const a of [-1, 1]) for (const b of [-1, 1]) parts.push(P(GE.box, DARK, x + a * (w / 2 - 0.05), y + h / 2, z + b * (d / 2 - 0.05), 0.08, h * 1.02, 0.08));
}
function crate(x, z) {   // Lattenkiste voller Obst
  const parts = [], c = pick(['#ff4136', '#3fae4b', '#ffd23f']); kiste(parts, 0, 0, 0, 0.8, 0.56, 0.6);
  for (const [a, b, q] of [[-0.24, 0.55, -0.13], [0.02, 0.57, -0.15], [0.26, 0.55, -0.1], [-0.17, 0.56, 0.12], [0.11, 0.55, 0.13], [0.28, 0.53, 0.14], [0.0, 0.67, 0.0]]) frucht(parts, c, a, b, q, 0.125);
  return add(build(parts), x, z, { v: 1, ry: R(0, 6.28), cols: [cBox(0.4, 0.33, 0.3)] });
}
const SONNE = extrudeXY(Array.from({ length: 56 }, (_, i) => { const f = (i >> 2) / 14 * 6.28319 + [0, 0.12, 0.224, 0.328][i % 4], r = [0.5, 0.88, 1, 0.88][i % 4]; return [Math.cos(f) * r, Math.sin(f) * r]; }));
function sunflower(x, z) {   // Sonnenblume: zwei Kränze Blütenblätter, Kerne in der Mitte, große Blätter
  const w = 0.045, g = '#4fae3f', q = -0.35, parts = [P(GE.cylLo, g, 0, 0.95, 0, 0.045, 1.9, 0.045), P(SONNE, '#f2a81d', 0, 1.9, 0.035, 0.43, 0.43, 0.03, q, 0, 0.22), P(SONNE, '#ffd23f', 0, 1.905, 0.065, 0.4, 0.4, 0.04, q), P(GE.sphLo, '#6b4226', 0, 1.925, 0.095, 0.2, 0.2, 0.07, q), zart(P(GE.cylLo, '#9a6236', 0, 1.945, 0.15, 0.1, 0.03, 0.1, HI + q)), P(GE.frustLo, g, 0, 1.87, -0.03, 0.17, 0.09, 0.17, HI + q)].map(t => sway(t, w));
  for (const [y, a, l] of [[0.55, 0.3, 0.5], [0.85, 2.6, 0.46], [1.2, 4.6, 0.38]]) parts.push(sway(P(GE.blatt, a > 2 && a < 3 ? '#3f9a35' : g, 0, y, 0, l, 0.8, l * 0.8, 0, a, 0.4), w));
  return add(build(parts), x, z, { v: 1, ry: R(-0.6, 0.6), cols: [cCyl(0.85, 0.06), cBox(0.42, 0.42, 0.08, 0, 1.9, 0.06)] });
}
// Strohballen-Teile: Halme auf den Flächen, abstehende Büschel, Schnüre
function ballen(parts, x, y, z, w, h, d, halme = 12) {
  parts.push(P(GE.rbox, STROH, x, y, z, w, h, d)); for (const s of [-0.26, 0.26]) parts.push(P(GE.box, '#a8763c', x + s * w, y, z, 0.035, h * 1.015, d * 1.015));
  for (let i = 0; i < halme; i++) { const c = i % 2 ? '#c9983a' : '#f8e08e', l = LR(0.16, 0.36), a = LR(-0.36, 0.36) * w, f = i % 4; if (f < 2) parts.push(zart(P(GE.box, c, x + a, y + h / 2 + 0.004, z + LR(-0.38, 0.38) * d, l, 0.012, 0.022, 0, LR(-0.4, 0.4), 0)));
    else parts.push(zart(P(GE.box, c, x + a, y + LR(-0.36, 0.36) * h, z + (f === 2 ? 1 : -1) * (d / 2 + 0.003), l, 0.022, 0.012, 0, 0, LR(-0.4, 0.4)))); }
}
function bale(x, z, ry = R(0, 6.28)) {   // eckiger Heuballen
  const parts = []; ballen(parts, 0, 0.35, 0, 1.3, 0.7, 0.8, 18);
  for (let i = 0; i < 7; i++) parts.push(zart(P(GE.box, i % 2 ? '#f8e08e' : '#d4a942', LR(-0.6, 0.6), LR(0.02, 0.1), (i % 2 ? 1 : -1) * 0.44, 0.02, 0.18, 0.02, (i % 2 ? 1 : -1) * LR(0.8, 1.3), 0, LR(-0.5, 0.5))));
  return add(build(parts), x, z, { v: 2, ry, cols: [cBox(0.65, 0.35, 0.4)] });
}
const ROLLE = new THREE.CylinderGeometry(1, 1, 1, 24, 7, true).rotateX(HI), SCHNECKE = new THREE.RingGeometry(0.001, 1, 22, 6);
function roundBale(x, z, ry = R(0, 6.28)) {   // Rundballen: liegt auf der Seite und rollt, die Enden zeigen die gewickelten Lagen
  const T = ['#e8c35a', '#dfb74d', '#efcf6c', '#e3bc52'], m = P(ROLLE, STROH, 0, 0.8, 0, 0.8, 0.8, 1.2), parts = [m]; m.paint = (px, py, pz) => T[(Math.floor((pz + 0.6) / 0.1715) * 5) % 4];
  for (const s of [-1, 1]) { const e = P(SCHNECKE, STROH, 0, 0.8, s * 0.6, 0.8, 0.8, 1, 0, s > 0 ? 0 : Math.PI, 0); e.paint = (px, py) => Math.floor(Math.hypot(px, py - 0.8) / 0.8 * 6) % 2 ? '#d2a43f' : '#f0d27a'; parts.push(e); }
  for (let i = 0; i < 9; i++) { const f = LR(0, 6.28); parts.push(zart(P(GE.box, i % 2 ? '#f8e08e' : '#c9983a', Math.cos(f) * 0.83, 0.8 + Math.sin(f) * 0.83, LR(-0.55, 0.55), 0.2, 0.02, 0.02, 0, LR(-0.7, 0.7), f + 0.9))); }
  return add(build(parts), x, z, { v: 4, ry, cols: [cCyl(0.6, 0.8, 0, 0.8, 0, Math.PI / 2)] });
}
const WANNE = extrudeXY([[-0.42, 0.4], [-0.66, 0.8], [0.66, 0.8], [0.4, 0.4]]);
function barrow(x, z, ry = R(0, 6.28)) {   // Schubkarre: Wanne mit Ladung, Holme mit Gummigriffen, Speichenrad
  const c = pick(['#3fae4b', '#ff4136', '#4f8bff']), d = shade(c, 0.78), k = '#2a2d36', erde = chance(0.5), l = erde ? '#7a4d2c' : STROH;
  const parts = [gl(P(WANNE, c, 0, 0, 0, 1, 1, 0.66), 0.5), P(GE.box, d, 0, 0.8, 0.33, 1.36, 0.05, 0.05), P(GE.box, d, 0, 0.8, -0.33, 1.36, 0.05, 0.05), P(GE.box, d, 0.66, 0.8, 0, 0.05, 0.05, 0.7), P(GE.box, d, -0.66, 0.8, 0, 0.05, 0.05, 0.7), P(GE.sphLo, l, 0, 0.8, 0, 0.6, erde ? 0.17 : 0.26, 0.3),
    P(GE.cyl, k, 0.74, 0.22, 0, 0.22, 0.1, 0.22, HI), P(GE.cyl, '#d9dde5', 0.74, 0.22, 0, 0.14, 0.11, 0.14, HI)];
  for (const f of [0, 1.047, 2.094]) parts.push(zart(P(GE.box, '#8a93a5', 0.74, 0.22, 0, 0.26, 0.03, 0.12, 0, 0, f)));
  for (let i = 0; i < 6; i++) parts.push(erde ? zart(P(GE.blob, '#5f3b20', LR(-0.4, 0.4), 0.93, LR(-0.16, 0.16), 0.06)) : zart(P(GE.box, i % 2 ? '#f8e08e' : '#c9983a', LR(-0.4, 0.4), 0.99, LR(-0.18, 0.18), 0.26, 0.02, 0.02, 0, LR(0, 3), LR(-0.4, 0.4))));
  for (const s of [-1, 1]) parts.push(P(GE.box, DARK, -0.17, 0.46, s * 0.25, 1.86, 0.06, 0.055, 0, s * 0.03, -0.27), P(GE.cylLo, k, -1.02, 0.7, s * 0.278, 0.042, 0.24, 0.042, 0, 0, HI - 0.27), P(GE.box, '#6d7686', -0.42, 0.24, s * 0.27, 0.05, 0.5, 0.05, 0, 0, 0.12), P(GE.box, '#6d7686', -0.45, 0.02, s * 0.27, 0.16, 0.04, 0.07));
  return add(build(parts), x, z, { v: 3, ry, cols: [cBox(0.7, 0.38, 0.4, -0.1, 0.38)] });
}
function trough(x, z, ry = R(0, 6.28)) {   // Tränke aus Stein: Rand, Wasser, Eisenbänder, Füße
  const st = '#a7afbf', d = '#8a93a5', parts = [P(GE.box, st, 0, 0.36, 0, 1.94, 0.56, 0.74), nass(P(GE.box, '#5cc8f5', 0, 0.63, 0, 1.76, 0.04, 0.56))];
  for (const s of [-1, 1]) parts.push(P(GE.box, '#b9c0cc', 0, 0.66, s * 0.34, 2.02, 0.12, 0.12), P(GE.box, '#b9c0cc', s * 0.95, 0.66, 0, 0.12, 0.12, 0.58), P(GE.box, d, s * 0.7, 0.05, 0, 0.3, 0.12, 0.8), P(GE.box, '#4d5566', s * 0.55, 0.36, 0, 0.08, 0.5, 0.77));
  for (const [a, b, l] of [[-0.2, 0.42, 0.3], [0.25, 0.26, 0.24], [0.85, 0.3, 0.16], [-0.8, 0.45, 0.16]]) for (const s of [-1, 1]) parts.push(zart(P(GE.box, d, a, b, s * 0.371, l, 0.025, 0.01)));
  return add(build(parts), x, z, { v: 3, ry, cols: [cBox(1.0, 0.35, 0.4)] });
}
function beehive(x, z) {   // Bienenstock: Zargen mit Griffmulden, Flugbrett, Blechdeckel. Drei Bienen kreisen
  const parts = [P(GE.box, WOOD, 0, 0.05, 0.02, 0.78, 0.1, 0.7), P(GE.box, WOOD, 0, 0.12, 0.38, 0.5, 0.03, 0.2, 0.15), P(GE.box, INK, 0, 0.17, 0.302, 0.32, 0.05, 0.02)];
  [['#ffffff', 0.32, 0.38], ['#ffd23f', 0.66, 0.28], ['#ffffff', 0.95, 0.28]].forEach(([c, y, h]) => { parts.push(P(GE.box, c, 0, y, 0, 0.7, h, 0.6), P(GE.box, shade(c, 0.86), 0, y - h / 2, 0, 0.72, 0.03, 0.62), zart(P(GE.box, shade(c, 0.6), 0, y + 0.03, 0.303, 0.17, 0.05, 0.01)));
    for (const s of [-1, 1]) parts.push(zart(P(GE.box, shade(c, 0.6), s * 0.353, y + 0.03, 0, 0.01, 0.05, 0.17))); });
  parts.push(gl(P(GE.box, '#aab2c0', 0, 1.14, 0, 0.8, 0.12, 0.7), 0.6), P(GE.box, '#c9ced8', 0, 1.21, 0, 0.74, 0.03, 0.64), P(GE.dodec, '#8a93a5', 0.05, 1.28, 0, 0.12, 0.08, 0.1));
  for (const [r, y, f] of [[0.66, 0.75, 0.4], [0.8, 1.15, 2.6], [0.58, 1.42, 4.6]]) { const a = Math.cos(f) * r, b = Math.sin(f) * r;   // Bienen
    parts.push(spin(P(GE.perle, '#ffc93c', a, y, b, 0.05, 0.045, 0.075, 0, -f, 0)), spin(P(GE.perle, INK, a, y, b, 0.053, 0.048, 0.02, 0, -f, 0)), spin(zart(P(GE.box, '#ffffff', a, y + 0.055, b, 0.15, 0.008, 0.045, 0, -f, 0)))); }
  return add(build(parts), x, z, { v: 2, ry: R(0, 6.28), turn: 1.5, cols: [cBox(0.36, 0.65, 0.31)] });
}
function reed(x, z) {   // Schilf: Rohrkolben und lange Blätter
  const parts = [], w = 0.06;
  for (let i = 0; i < 3; i++) { const ox = R(-0.15, 0.15), oz = R(-0.15, 0.15), h = R(1.2, 1.7), f = i * 2.1;
    parts.push(P(GE.cylLo, '#6fbf4a', ox, h / 2, oz, 0.022, h, 0.022), P(GE.cap, '#7a4a2a', ox, h, oz, 0.13, 0.17, 0.13), P(GE.cylLo, '#c9b27a', ox, h + 0.24, oz, 0.014, 0.16, 0.014),
      P(GE.blatt, '#5ccf3f', ox, 0.05, oz, h * 0.95, 1.2, 0.13, 0, f, 1.2), P(GE.blatt, '#45a83a', ox, 0.05, oz, h * 0.75, 1.0, 0.13, 0, f + 1.3, 1.0)); }
  return add(build(parts.map(t => sway(t, w))), x, z, { v: 1, cols: [cCyl(0.75, 0.15)] });
}
function small(x, z) {   // verstreuter Kleinkram
  const k = rnd();
  return (k < 0.3 ? pumpkin : k < 0.5 ? milkCan : k < 0.7 ? crate : k < 0.85 ? sunflower : bale)(x, z);
}
function fence(x, z, ry = 0, len = 3) {   // Zaunstück: Pfosten mit Spitze, krumme Latten mit Nägeln, Gras am Fuß. Kippt leicht um
  const parts = [], d = shade(WOOD, 0.82);
  for (const px of [-len / 2 + 0.1, 0, len / 2 - 0.1]) { const q = LR(-0.03, 0.03), a = LR(0, 6.28); parts.push(P(GE.box, d, px, 0.52, 0, 0.15, 1.04, 0.15, 0, 0, q), P(GE.prism, shade(d, 1.12), px - q, 1.03, 0, 0.15, 0.1, 0.15, 0, 0, q));
    for (const y of [0.78, 0.42]) parts.push(zart(P(GE.box, '#4d5566', px, y, 0.106, 0.03, 0.03, 0.01))); for (const f of [0, 2.3]) parts.push(zart(P(GE.blatt, f ? '#58a83c' : '#6cc04a', px, 0, 0.08, 0.3, 0.8, 0.09, 0, a + f, 1.1))); }
  for (const [y, c] of [[0.78, WOOD], [0.42, shade(WOOD, 0.93)]]) { const q = LR(-0.018, 0.018); parts.push(P(GE.box, c, 0, y, 0.075, len, 0.14, 0.055, 0, 0, q), zart(P(GE.box, shade(c, 0.8), LR(-0.9, 0.9), y + 0.02, 0.104, 0.5, 0.018, 0.006, 0, 0, q))); }
  return add(build(parts), x, z, { v: 2, ry, cols: [cBox(len / 2, 0.55, 0.1)] });
}
function scarecrow(x, z) {   // Vogelscheuche: geflicktes Hemd, Strohhände, Möhrennase, Hut. Auf manchen sitzt ein Rabe
  const c = pick(['#ff5a4e', '#4f8bff', '#9b6bff', '#3fae4b']), d = shade(c, 0.8), f2 = c === '#4f8bff' ? '#ffd23f' : '#4f8bff', parts = [P(GE.cylLo, DARK, 0, 1.1, 0, 0.055, 2.2, 0.055), P(GE.cylLo, DARK, 0, 1.6, 0, 0.045, 1.9, 0.045, 0, 0, HI), P(GE.rbox, c, 0, 1.4, 0, 0.6, 0.72, 0.3), P(GE.box, d, 0, 1.06, 0, 0.62, 0.06, 0.32),
    P(GE.box, '#ffd23f', -0.14, 1.27, 0.156, 0.17, 0.17, 0.015, 0, 0, 0.15), P(GE.box, f2, 0.17, 1.52, 0.156, 0.14, 0.14, 0.015, 0, 0, -0.2), P(GE.sph, '#e8c77d', 0, 2.08, 0, 0.25), P(GE.cone, '#ff8a3d', 0, 2.06, 0.33, 0.045, 0.22, 0.045, HI), P(GE.cylLo, '#ff5a4e', 0, 1.83, 0, 0.17, 0.09, 0.17), P(GE.box, '#ff5a4e', 0.12, 1.7, 0.16, 0.09, 0.24, 0.03, 0, 0, 0.25),
    P(GE.cyl, DARK, 0, 2.27, 0, 0.42, 0.04, 0.42, 0.06, 0, 0.05), P(GE.frustLo, DARK, 0, 2.4, 0, 0.24, 0.26, 0.24), P(GE.cone, DARK, 0.04, 2.62, 0, 0.165, 0.26, 0.165, 0, 0, -0.35), P(GE.cylLo, '#ffd23f', 0, 2.31, 0, 0.243, 0.05, 0.243)];
  for (const y of [1.6, 1.4, 1.2]) parts.push(zart(P(GE.blob, '#ffffff', 0, y, 0.156, 0.026))); for (let i = -2; i <= 2; i++) parts.push(zart(P(GE.box, INK, i * 0.045, 1.955 + Math.abs(i) * 0.012, 0.215, 0.012, 0.045, 0.02)));
  for (const s of [-1, 1]) { parts.push(P(GE.rbox, c, s * 0.55, 1.6, 0, 0.5, 0.22, 0.24), P(GE.box, d, s * 0.79, 1.6, 0, 0.05, 0.24, 0.26), P(GE.sphLo, INK, s * 0.09, 2.13, 0.215, 0.036, 0.045, 0.025)); for (let i = 0; i < 6; i++) parts.push(P(GE.box, i % 2 ? '#f3d679' : '#d4a942', s * 0.93, 1.6, 0, 0.3, 0.028, 0.028, 0, (i - 2.5) * 0.16, (i % 3 - 1) * 0.28)); }
  for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283; parts.push(P(GE.box, i % 2 ? '#f3d679' : '#d4a942', Math.cos(a) * 0.12, 1.0, Math.sin(a) * 0.08, 0.03, 0.2, 0.03, Math.sin(a) * 0.4, 0, -Math.cos(a) * 0.4)); }
  if (chance(0.6)) { const k = '#2b2f3a'; parts.push(P(GE.sphLo, k, 0.62, 1.84, 0, 0.09, 0.085, 0.15), nickZ(P(GE.sphLo, k, 0.62, 1.96, 0.11, 0.07), 1.9, 0.08), nickZ(P(GE.cone, '#ffb000', 0.62, 1.95, 0.21, 0.025, 0.1, 0.025, HI), 1.9, 0.08), P(GE.box, k, 0.62, 1.82, -0.17, 0.08, 0.02, 0.16, 0.3)); }   // Rabe
  return add(build(parts), x, z, { v: 3, ry: R(-0.5, 0.5), cols: [cCyl(1.1, 0.08), cBox(0.95, 0.35, 0.15, 0, 1.5), cBall(0.3, 0, 2.15)] });
}
function appleTree(x, z) {   // Apfelbaum: knorriger Stamm, Krone aus Ballen mit Blattbüscheln, Äpfel mit Stiel
  const s = R(1.2, 1.5), g = pick(['#4fb83a', '#5ccf3f']), cy = 1.8 + s, w = 0.02, d = shade(DARK, 0.8), balls = [[0, cy, 0, s * 0.98], [s * 0.6, cy - s * 0.28, s * 0.22, s * 0.62], [-s * 0.58, cy - s * 0.2, -s * 0.2, s * 0.62], [s * 0.05, cy - s * 0.18, -s * 0.62, s * 0.56], [-s * 0.18, cy - s * 0.3, s * 0.62, s * 0.54], [-s * 0.1, cy + s * 0.55, s * 0.1, s * 0.56]];
  const parts = [P(GE.frustLo, DARK, 0, 0.95, 0, 0.23, 1.9, 0.23), P(GE.box, d, 0.04, 0.7, 0.18, 0.035, 0.45, 0.03, 0.05, 0, 0.1), P(GE.box, d, -0.07, 1.15, 0.15, 0.03, 0.34, 0.03, 0.05, 0, -0.12), P(GE.cylLo, DARK, 0.34, cy - s * 0.62, 0.1, 0.07, 0.95, 0.07, 0.2, 0, -0.75), P(GE.cylLo, DARK, -0.32, cy - s * 0.66, -0.1, 0.06, 0.85, 0.06, -0.25, 0, 0.8)];
  for (const f of [0.6, 2.7, 4.8]) parts.push(P(GE.frustLo, DARK, Math.cos(f) * 0.2, 0.07, Math.sin(f) * 0.2, 0.12, 0.22, 0.1, Math.sin(f) * 0.6, 0, -Math.cos(f) * 0.6));
  balls.forEach(([a, b, c, r], i) => parts.push(sway(P(i ? GE.sphLo : GE.sph, shade(g, [1, 0.86, 0.9, 0.86, 0.94, 1.12][i]), a, b, c, r), w))); blaetter(parts, balls, g, 18, w, 0.22);
  for (let i = 0; i < 7; i++) { const a = R(0, 6.28), b = R(-0.5, 0.9), n = [Math.cos(a) * Math.cos(b), Math.sin(b), Math.sin(a) * Math.cos(b)], r = Math.max(...balls.map(([p, q, t, k]) => { const dx = p, dy = q - cy, dz = t, m = n[0] * dx + n[1] * dy + n[2] * dz, D = m * m - dx * dx - dy * dy - dz * dz + k * k; return D > 0 ? m + Math.sqrt(D) : 0; })) + 0.04;   // genau auf der Krone
    parts.push(sway(P(GE.perle, '#ff4136', n[0] * r, cy + n[1] * r, n[2] * r, 0.135), w), sway(zart(P(GE.box, '#6b4a2e', n[0] * r, cy + n[1] * r + 0.15, n[2] * r, 0.022, 0.09, 0.022)), w)); }
  return add(build(parts), x, z, { v: 9, ry: R(0, 6.28), cols: [cCyl(0.9, 0.22), cBall(s * 1.05, 0, 1.8 + s)] });
}
function boat(x, z, ry) {   // Ruderboot auf dem Teich
  return add(build(ruderboot('#3fae4b')), x, z, { v: 6, ry, amp: -0.5, cols: [cBox(1.5, 0.35, 0.65, 0, 0.35)] });
}
function coop(x, z, ry = 0) {   // Hühnerstall auf Stelzen: Bretterwände, Schindeldach, Leiter, Legekasten, ein Huhn schaut heraus
  const w2 = shade(WOOD, 0.86), dach = '#c8553d', parts = [P(GE.box, WOOD, 0, 1.15, 0, 2.2, 1.3, 1.6), P(GE.prism, WOOD, 0, 1.8, 0, 2.2, 0.72, 1.6), P(GE.box, w2, 0, 0.53, 0, 2.34, 0.1, 1.74)];
  for (let i = 0; i < 5; i++) { const y = 0.76 + i * 0.22; for (const s of [-1, 1]) parts.push(zart(P(GE.box, w2, s * 1.103, y, 0, 0.01, 0.025, 1.56)), zart(P(GE.box, w2, 0, y, -0.803, 2.16, 0.025, 0.01)), zart(P(GE.box, w2, s * 0.68, y, 0.803, 0.78, 0.025, 0.01))); }
  for (const [lx, lz] of [[0.9, 0.6], [-0.9, 0.6], [0.9, -0.6], [-0.9, -0.6]]) parts.push(P(GE.box, DARK, lx, 0.25, lz, 0.14, 0.5, 0.14), P(GE.box, '#ffffff', Math.sign(lx) * 1.1, 1.15, Math.sign(lz) * 0.8, 0.1, 1.3, 0.1));
  const a = Math.atan2(0.72, 1.1), L = Math.hypot(0.72, 1.1) + 0.24; for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const m = (i + 0.5) * L / 4; parts.push(P(GE.box, i % 2 ? dach : shade(dach, 0.9), s * m * Math.cos(a), 2.6 - m * Math.sin(a) + 0.02 * i, 0, L / 4 + 0.07, 0.07, 1.98, 0, 0, -s * (a - 0.06))); }
  parts.push(P(GE.box, shade(dach, 0.75), 0, 2.64, 0, 0.2, 0.09, 2.02), P(GE.box, '#ffffff', 0, 1.02, 0.81, 0.62, 0.76, 0.05), P(GE.box, '#2f221a', 0, 1.0, 0.83, 0.48, 0.64, 0.04), P(GE.cyl, '#ffffff', 0, 2.05, 0.8, 0.17, 0.06, 0.17, HI), P(GE.cyl, '#2f221a', 0, 2.05, 0.82, 0.11, 0.05, 0.11, HI));
  parts.push(P(GE.box, WOOD, 0, 0.33, 1.32, 0.42, 0.05, 1.22, 0.5)); for (let i = 0; i < 5; i++) parts.push(P(GE.box, DARK, 0, 0.6 - i * 0.12, 0.9 + i * 0.215, 0.42, 0.04, 0.05, 0.5));   // Leiter
  parts.push(P(GE.box, w2, 1.32, 1.0, 0, 0.44, 0.5, 1.2), P(GE.box, dach, 1.36, 1.3, 0, 0.58, 0.07, 1.32, 0, 0, -0.35));   // Legekasten
  for (const t of [P(GE.sphLo, '#ffffff', 0.04, 0.98, 0.9, 0.12), P(GE.cone, '#ffb000', 0.04, 0.97, 1.05, 0.035, 0.1, 0.04, HI), P(GE.blob, '#ff4136', 0.04, 1.11, 0.9, 0.03, 0.055, 0.07), P(GE.blob, INK, 0.115, 1.01, 0.97, 0.022), P(GE.blob, INK, -0.035, 1.01, 0.97, 0.022)]) parts.push(nickZ(t, 0.9, 0.8));
  return add(build(parts), x, z, { v: 6, ry, cols: [cBox(0.95, 0.25, 0.7), cBox(1.1, 0.65, 0.8, 0, 1.15), cBox(1.2, 0.4, 0.95, 0, 2.2)] });
}
function silo(x, z) {   // Silo: Wellblech in Ringen, Kuppel mit Rippen, Leiter mit Schutzkorb, Füllrohr (hoch und rund: kippt gern um)
  const c = pick(['#d9dde5', '#c8d0dc', '#4f8bff']), d = shade(c, 0.82), k = '#4d5566', parts = [P(GE.cylHi, '#a7afbf', 0, 0.15, 0, 1.75, 0.3, 1.75), gl(P(GE.cylHi, c, 0, 4.5, 0, 1.58, 9, 1.58), 0.5), gl(P(KUPPEL, shade(c, 0.9), 0, 8.95, 0), 0.6), P(GE.cylLo, k, 0, 10.15, 0, 0.3, 0.3, 0.3), P(GE.cone, k, 0, 10.38, 0, 0.42, 0.22, 0.42)];
  for (let y = 0.9; y < 9; y += 0.9) parts.push(P(BAND28, d, 0, y, 0, 1.63, 0.13, 1.63)); parts.push(P(BAND28, d, 0, 8.95, 0, 1.72, 0.16, 1.72));
  kreis(12, 1.6, (px, pz, f) => { parts.push(zart(P(GE.box, d, px * 0.993, 4.6, pz * 0.993, 0.05, 8.6, 0.05, 0, f, 0))); for (const [r, y, l, a] of [[1.4, 9.35, 0.72, 0.95], [0.86, 9.83, 0.72, 0.5]]) parts.push(P(GE.box, d, Math.sin(f) * r, y, Math.cos(f) * r, 0.06, 0.06, l, ...neig(f, a))); });
  for (const s of [-1, 1]) parts.push(P(GE.box, k, s * 0.22, 4.9, 1.78, 0.06, 9.2, 0.06)); for (let i = 0; i < 20; i++) parts.push(P(GE.box, k, 0, 0.6 + i * 0.44, 1.78, 0.44, 0.045, 0.045));
  for (let i = 0; i < 7; i++) parts.push(P(KORB, k, 0, 3.2 + i * 0.95, 1.78)); for (const [a, b] of [[-0.36, 0.28], [0, 0.42], [0.36, 0.28]]) parts.push(P(GE.box, k, a, 6.05, 1.78 + b, 0.035, 5.8, 0.035));
  parts.push(P(GE.cylLo, '#ffb000', 1.86, 4.9, 0, 0.13, 8.8, 0.13), P(GE.cylLo, '#ffb000', 1.2, 9.6, 0, 0.13, 1.55, 0.13, 0, 0, 1.05), P(GE.sphLo, '#ffb000', 1.86, 9.25, 0, 0.16), P(GE.frustLo, '#ffb000', 1.86, 0.6, 0, 0.3, 0.4, 0.3)); for (const y of [2, 4.5, 7]) parts.push(P(GE.box, k, 1.72, y, 0, 0.3, 0.1, 0.32));
  return add(build(parts), x, z, { v: 18, s: 2.8, cols: [cCyl(4.5, 1.6), cBall(1.55, 0, 9.0)] });
}
const KUPPEL = lathe([[1.66, 0], [1.5, 0.42], [1.05, 0.82], [0.5, 1.06], [0, 1.14]], 28), BAND28 = new THREE.CylinderGeometry(1, 1, 1, 28, 1, true), KORB = new THREE.TorusGeometry(0.42, 0.03, 4, 10, Math.PI).rotateX(HI);
const STEINE = new THREE.CylinderGeometry(1, 1, 1, 22, 3, true), ST = ['#a7afbf', '#b9c0cc', '#99a2b3', '#aeb6c4'];
function well(x, z) {   // Dorfbrunnen: Steinring, Wasser, Kurbel mit Seil und Eimer, Schindeldach
  const mauer = P(STEINE, ST[0], 0, 0.45, 0, 1.75, 0.9, 1.75), parts = [mauer, P(STEINE_IN, '#4d5566', 0, 0.7, 0), nass(P(GE.cylHi, '#2f86bd', 0, 0.62, 0, 1.4, 0.04, 1.4))], dach = '#c8553d';
  mauer.paint = (px, py, pz) => ST[(Math.floor((Math.atan2(pz, px) / 6.28319 + 1) * 22) * 7 + Math.floor(py / 0.3) * 5) % 4];
  for (const y of [0.3, 0.6]) parts.push(zart(P(BAND28, '#7d8699', 0, y, 0, 1.756, 0.035, 1.756)));
  kreis(14, 1.62, (px, pz, f, i) => parts.push(P(GE.box, ST[i % 4], px, 0.96 + (i % 2) * 0.012, pz, 0.7, 0.16, 0.44, 0, f, 0)));
  for (const s of [-1, 1]) { parts.push(P(GE.box, DARK, s * 1.6, 1.95, 0, 0.18, 2.3, 0.18), P(GE.box, DARK, s * 1.3, 2.85, 0, 0.75, 0.1, 0.1, 0, 0, -s * 0.75));
    const a = Math.atan2(1.2, 1.3), L = 2.0; for (let i = 0; i < 5; i++) { const m = (i + 0.5) * L / 5; parts.push(P(GE.box, i % 2 ? dach : shade(dach, 0.9), 0, 4.22 - m * Math.sin(a) + 0.02 * i, s * m * Math.cos(a), 3.9, 0.08, L / 5 + 0.09, s * (a - 0.07), 0, 0)); }
    parts.push(P(GE.prism, WOOD, s * 1.75, 3.05, 0, 2.35, 1.1, 0.08, 0, HI, 0)); }
  parts.push(P(GE.box, shade(dach, 0.75), 0, 4.27, 0, 3.96, 0.1, 0.2), P(GE.cylLo, '#6b4a2e', 0, 2.5, 0, 0.1, 3.3, 0.1, 0, 0, HI), P(GE.cyl, '#d9c08a', 0, 2.5, 0, 0.17, 0.7, 0.17, 0, 0, HI), P(GE.box, '#4d5566', 1.86, 2.36, 0, 0.06, 0.4, 0.06), P(GE.cylLo, WOOD, 2.0, 2.18, 0, 0.05, 0.3, 0.05, 0, 0, HI),
    P(GE.cylLo, '#d9c08a', 0, 2.05, 0.15, 0.022, 0.9, 0.022), P(GE.frust, WOOD, 0, 1.38, 0.15, 0.26, 0.38, 0.26, Math.PI), P(GE.cyl, '#4d5566', 0, 1.5, 0.15, 0.255, 0.05, 0.255), P(GE.cyl, '#4d5566', 0, 1.27, 0.15, 0.22, 0.05, 0.22), P(HENKEL, '#4d5566', 0, 1.56, 0.15, 2.8, 1.6, 1.5));
  return add(build(parts), x, z, { v: 18, cols: [cCyl(0.5, 1.8), cBox(0.1, 1.3, 0.1, 1.6, 1.8), cBox(0.1, 1.3, 0.1, -1.6, 1.8), cBox(2.0, 0.6, 1.2, 0, 3.65)] });
}
const STEINE_IN = new THREE.CylinderGeometry(1.45, 1.45, 0.6, 22, 1, true).scale(-1, 1, 1);
const WIND = 0.33, MAST = (() => { const g = new THREE.CylinderGeometry(0.1, 0.15, 10, 10, 60, true), p = g.attributes.position;   // in sich gedrehter Stamm: so laufen die Streifen als saubere Spirale
  for (let i = 0; i < p.count; i++) { const f = p.getY(i) * WIND * 6.28319, c = Math.cos(f), s = Math.sin(f), X = p.getX(i), Z = p.getZ(i); p.setXYZ(i, X * c - Z * s, p.getY(i), X * s + Z * c); } g.computeVertexNormals(); return g; })(), KRANZ = ringGeo(1.12, 0.17, 26, 7).rotateX(HI);
function maypole(x, z) {   // Maibaum: weiß-blau gewundener Stamm, Zunftschilder, Kranz mit Bändern (dreht sich), Tannenspitze
  const m = P(MAST, '#ffffff', 0, 5, 0), parts = [P(GE.cyl, '#8a93a5', 0, 0.15, 0, 0.5, 0.3, 0.5), P(GE.cyl, '#a7afbf', 0, 0.33, 0, 0.34, 0.1, 0.34), m, spin(P(KRANZ, '#3fae4b', 0, 8.6, 0))], B = [];
  m.paint = (px, py, pz) => (Math.atan2(pz, px) / 6.28319 - (py - 5) * WIND + 20.05) % 1 < 0.5 ? '#ffffff' : '#4f8bff';
  for (let i = 0; i < 6; i++) B.push(pick(['#ff5a4e', '#4f8bff', '#ffd23f', '#ffffff']));
  B.forEach((c, i) => { const a = i / 6 * 6.283, px = Math.cos(a), pz = Math.sin(a); for (let k = 0; k < 4; k++) parts.push(spin(P(GE.box, k % 2 ? shade(c, 0.88) : c, px * (1.14 + k * 0.05), 8.25 - k * 0.42, pz * (1.14 + k * 0.05), 0.03, 0.44, 0.17, 0, -a, (k % 2 ? 1 : -1) * 0.12)));   // flatternde Bänder
    parts.push(spin(P(GE.box, '#ffd23f', px * 0.56, 8.95, pz * 0.56, 1.3, 0.03, 0.03, 0, -a, -0.62)), spin(P(GE.perle, c, px * 1.14, 8.8, pz * 1.14, 0.13)), spin(P(GE.blob, '#2f8f3d', Math.cos(a + 0.5) * 1.14, 8.77, Math.sin(a + 0.5) * 1.14, 0.17, 0.12, 0.17))); });
  for (const [y, w, c] of [[6.6, 0.85, '#ff5a4e'], [5.2, 1.05, '#ffd23f'], [3.8, 1.25, '#3fae4b']]) { parts.push(P(GE.box, DARK, 0, y, 0, w * 2, 0.09, 0.09));   // Querbalken mit Schildern
    for (const s of [-1, 1]) parts.push(P(GE.box, '#ffffff', s * w * 0.72, y + 0.32, 0, 0.46, 0.5, 0.05), P(GE.box, c, s * w * 0.72, y + 0.32, 0, 0.36, 0.4, 0.07), P(GE.bluete, '#ffffff', s * w * 0.72, y + 0.32, 0.04, 0.12, 1, 0.12, HI)); }
  for (const [y, r, h] of [[10.2, 0.62, 0.8], [10.7, 0.5, 0.75], [11.15, 0.34, 0.7]]) parts.push(P(GE.tanne, y > 10.5 ? '#38a964' : '#2f9e5b', 0, y, 0, r, h, r, 0, y, 0));
  return add(build(parts), x, z, { v: 10, turn: 0.45, cols: [cCyl(0.15, 0.5), cCyl(5, 0.14, 0, 5), cCyl(0.3, 1.3, 0, 8.4)] });
}
function stall(x, z, ry = 0) {   // Marktstand: gestreifte Plane mit Volant, Tischtuch, Kisten voller Ware, Preisschilder
  const c = pick(['#ff5a4e', '#4f8bff', '#3fae4b', '#ff8a3d']), parts = [P(GE.box, WOOD, 0, 0.88, 0, 2.6, 0.08, 1.2), P(GE.box, shade(c, 0.8), 0, 0.44, -0.02, 2.4, 0.8, 1.04)];
  for (let i = 0; i < 9; i++) parts.push(P(GE.box, i % 2 ? '#ffffff' : c, -1.12 + i * 0.28, 0.52, 0.53, 0.28, 0.66, 0.04));   // Tischtuch
  for (const lx of [-1.2, 1.2]) parts.push(P(GE.cylLo, DARK, lx, 1.2, -0.62, 0.05, 2.4, 0.05), P(GE.cylLo, DARK, lx, 1.06, 0.6, 0.045, 2.12, 0.045));
  for (let i = 0; i < 9; i++) { const f = i % 2 ? '#ffffff' : c, a = -1.24 + i * 0.31; parts.push(P(GE.box, f, a, 2.35, -0.02, 0.31, 0.06, 1.5, 0.2, 0, 0), P(GE.box, f, a, 2.1, 0.72, 0.31, 0.16, 0.04), P(GE.cyl, f, a, 2.02, 0.72, 0.155, 0.04, 0.08, HI)); }
  for (let i = 0; i < 3; i++) { const vc = pick(['#ff4136', '#3fae4b', '#ffd23f', '#ff8a3d']), a = -0.82 + i * 0.82; kiste(parts, a, 0.92, 0.1, 0.72, 0.2, 0.62);
    for (const [b, q] of [[-0.21, -0.05], [0, -0.07], [0.21, -0.05], [-0.2, 0.18], [0.01, 0.2], [0.22, 0.18]]) frucht(parts, vc, a + b, 1.13, 0.06 + q, 0.11);
    parts.push(P(GE.box, '#ffffff', a, 1.06, 0.45, 0.26, 0.15, 0.02, -0.2), zart(P(GE.box, INK, a, 1.06, 0.463, 0.14, 0.025, 0.01, -0.2))); }
  parts.push(P(GE.box, '#aab2c0', -1.08, 1.0, -0.38, 0.24, 0.14, 0.24), P(GE.cylLo, '#d9dde5', -1.08, 1.12, -0.38, 0.17, 0.03, 0.17));   // Waage
  return add(build(parts), x, z, { v: 6, ry, cols: [cBox(1.3, 0.5, 0.6, 0, 0.5), cBox(1.3, 0.15, 0.7, 0, 2.35)] });
}
function barn(x, z) {   // rote Scheune: Bretterwände, Schiebetore mit Kreuz, Heuluke. Wände und Dach fallen getrennt
  const w = R(8.5, 9.5), d = R(11, 12.5), fh = 5.2, wall = pick(['#c8423a', '#b8392f', '#d24b3e']), fz = d / 2, W = '#ffffff', br = shade(wall, 0.84), dk = '#3a2a20';
  const parts = [P(GE.box, wall, 0, fh / 2, 0, w, fh, d), P(GE.box, '#8a93a5', 0, 0.18, 0, w + 0.16, 0.36, d + 0.16), P(GE.box, W, 0, fh - 0.11, 0, w + 0.18, 0.24, d + 0.18)];
  for (const s of [-1, 1]) { for (let i = 1; i < 13; i++) { const a = -w / 2 + i * w / 13; if (s < 0 || Math.abs(a) > 2.1) parts.push(zart(P(GE.box, br, a, 2.7, s * (fz + 0.005), 0.05, 4.7, 0.02))); } for (let i = 1; i < 17; i++) parts.push(zart(P(GE.box, br, s * (w / 2 + 0.005), 2.7, -d / 2 + i * d / 17, 0.02, 4.7, 0.05)));
    for (const e of [-1, 1]) parts.push(P(GE.box, W, s * w / 2, fh / 2, e * fz, 0.3, fh, 0.3));
    for (const q of [-0.3, 0, 0.3]) parts.push(P(GE.box, W, s * (w / 2 + 0.04), 2.7, q * d, 0.1, 1.5, 1.5), P(GE.box, '#5f8fb0', s * (w / 2 + 0.08), 2.7, q * d, 0.05, 1.2, 1.2), P(GE.box, W, s * (w / 2 + 0.11), 2.7, q * d, 0.03, 1.2, 0.09), P(GE.box, W, s * (w / 2 + 0.11), 2.7, q * d, 0.03, 0.09, 1.2));
    const tx = s * 0.98, A = Math.atan2(3.3, 1.6), L = Math.hypot(3.3, 1.6);   // Torflügel
    parts.push(P(GE.box, shade(wall, 0.74), tx, 2.0, fz + 0.1, 1.9, 3.9, 0.12), P(GE.box, W, tx, 0.24, fz + 0.18, 1.9, 0.2, 0.05), P(GE.box, W, tx, 3.8, fz + 0.18, 1.9, 0.2, 0.05), P(GE.box, W, tx - 0.86, 2.0, fz + 0.18, 0.18, 3.7, 0.05), P(GE.box, W, tx + 0.86, 2.0, fz + 0.18, 0.18, 3.7, 0.05), P(GE.box, W, tx, 2.02, fz + 0.17, L, 0.15, 0.04, 0, 0, A), P(GE.box, W, tx, 2.02, fz + 0.175, L, 0.15, 0.04, 0, 0, -A), P(GE.box, INK, s * 0.2, 2.0, fz + 0.23, 0.07, 0.42, 0.06)); }
  parts.push(P(GE.box, '#4d5566', 0, 4.02, fz + 0.16, 4.4, 0.12, 0.12), P(GE.box, dk, 0, 2.0, fz + 0.11, 0.1, 3.9, 0.13), P(GE.box, W, 0, fh - 0.62, fz + 0.05, 1.5, 0.96, 0.08), P(GE.box, dk, 0, fh - 0.62, fz + 0.08, 1.22, 0.7, 0.06), P(GE.sphLo, STROH, 0, fh - 0.86, fz + 0.1, 0.56, 0.24, 0.16));
  for (let i = 0; i < 8; i++) parts.push(zart(P(GE.box, i % 2 ? '#f8e08e' : '#c9983a', -0.45 + i * 0.13, fh - 0.86 + (i % 3) * 0.06, fz + 0.24, 0.02, 0.28, 0.02, 0.6, 0, (i - 4) * 0.12)));
  for (const s of [-1, 1]) parts.push(P(GE.box, '#3a4152', s * 2.45, 3.35, fz + 0.14, 0.1, 0.1, 0.3), leucht(P(GE.cylLo, '#fff3a8', s * 2.45, 3.22, fz + 0.28, 0.11, 0.18, 0.11)), P(GE.cone, '#3a4152', s * 2.45, 3.38, fz + 0.28, 0.2, 0.16, 0.2));
  const body = add(build(parts), x, z, { v: Math.round(w * d * fh / 10), cols: [cBox(w / 2, fh / 2, d / 2)], fade: true });
  const rh = w * 0.45, W2 = (w + 0.6) / 2, D2 = (d + 0.6) / 2, S = satteldach(w, d, rh, pick(['#5b4a3a', '#6d7686', '#3a4152']), wall), q = S.parts;
  for (const e of [-1, 1]) { const gz = e * (d / 2 + 0.01); for (let i = -5; i <= 5; i++) { const a = i * w / 13, h = rh * (1 - Math.abs(a) / (w / 2)) - 0.25; if (h > 0.3) q.push(zart(P(GE.box, br, a, h / 2, gz, 0.05, h, 0.02))); }
    q.push(P(GE.box, W, 0, 1.35, gz, 1.5, 1.5, 0.08), P(GE.box, wall, 0, 1.35, gz + e * 0.03, 1.24, 1.24, 0.06), P(GE.box, W, 0, 1.35, gz + e * 0.06, 1.72, 0.12, 0.04, 0, 0, HI / 2), P(GE.box, W, 0, 1.35, gz + e * 0.065, 1.72, 0.12, 0.04, 0, 0, -HI / 2)); }
  q.push(P(GE.box, DARK, 0, rh - 0.5, d / 2 + 0.55, 0.18, 0.18, 1.1), P(GE.cylLo, '#d9c08a', 0, rh - 1.0, d / 2 + 0.95, 0.03, 0.9, 0.03), P(GE.box, '#4d5566', 0, rh - 1.5, d / 2 + 0.95, 0.14, 0.18, 0.06));   // Balken mit Seil und Haken
  q.push(P(GE.box, W, 0, rh + 0.5, 0, 0.95, 0.9, 0.95), P(GE.prism, '#3a4152', 0, rh + 0.95, 0, 1.3, 0.5, 1.25), P(GE.cylLo, INK, 0, rh + 1.8, 0, 0.035, 0.8, 0.035), P(GE.box, INK, 0, rh + 1.95, 0, 0.8, 0.05, 0.05), P(GE.sphLo, '#ffc93c', 0.05, rh + 2.25, 0, 0.2, 0.13, 0.07), P(GE.sphLo, '#ffc93c', 0.22, rh + 2.4, 0, 0.09), P(GE.blatt, '#ffc93c', -0.1, rh + 2.25, 0, 0.36, 0.8, 0.12, 0, Math.PI, 0.9));   // Dachreiter mit Wetterhahn
  for (let i = 0; i < 4; i++) for (const s of [-1, 1]) q.push(zart(P(GE.box, '#6d7686', 0, rh + 0.4 + i * 0.13, s * 0.48, 0.6, 0.05, 0.02)));
  const roof = add(build(q, ROOF_MAT), x, z, { y: fh, v: Math.round(w * d * rh / 20), fade: true, cols: [cHull([-W2, 0, -D2, W2, 0, -D2, -W2, 0, D2, W2, 0, D2, 0, rh, -D2, 0, rh, D2])] });
  body.link = roof.link = [body, roof];
  blocked.push([x - w / 2 - 0.6, x + w / 2 + 0.6, z - d / 2 - 0.6, z + d / 2 + 1.2]);
}
const THAUBE = extrudeXY([[-0.2, 0.62], [-0.2, 1.22], [1.15, 1.13], [1.42, 1.03], [1.54, 0.86], [1.54, 0.62]]), TBUEGEL = bogen([[-0.4, 0], [-0.4, 0.95], [-0.28, 1.1], [0.28, 1.1], [0.4, 0.95], [0.4, 0]], 0.045, 12, 5), LENKRAD = ringGeo(0.17, 0.024, 12, 4).rotateX(HI);
const TKOT = extrudeXY([...Array(18)].map((_, i) => { const f = i < 9 ? 0.3 + i / 8 * 2.45 : 2.75 - (i - 9) / 8 * 2.45, r = i < 9 ? 0.8 : 0.7; return [Math.cos(f) * r, Math.sin(f) * r]; }));
export function tractor(x, z, ry, drive) {   // Traktor (vorne = +x), etwa so groß wie ein Auto: Haube, Kotflügel, Stollenreifen, Auspuff. Wer fährt, sitzt sichtbar am Steuer
  const c = pick(['#3fae4b', '#ff4136', '#4f8bff', '#ff8a3d']), k = '#3a4152', hell = '#ffe6a0', felge = '#ffd23f';
  const parts = [gl(P(THAUBE, c, 0, 0, 0, 1, 1, 0.64), 0.6), P(GE.box, k, 0.2, 0.58, 0, 2.5, 0.2, 0.44), P(GE.box, hell, 0.45, 1.06, 0, 1.24, 0.05, 0.655), P(GE.box, k, 1.55, 0.86, 0, 0.05, 0.4, 0.5), P(GE.box, '#d9dde5', 1.6, 0.62, 0, 0.12, 0.14, 0.9), P(GE.box, k, -0.5, 0.84, 0, 1.0, 0.08, 0.86),
    P(GE.cylLo, k, 0.82, 1.5, 0.17, 0.045, 0.72, 0.045), P(GE.cylLo, '#6d7686', 0.82, 1.4, 0.17, 0.075, 0.3, 0.075), P(GE.cylLo, k, 0.79, 1.87, 0.17, 0.065, 0.03, 0.065, 0, 0, 0.6), P(GE.box, k, -0.18, 1.12, 0, 0.12, 0.42, 0.56, 0, 0, 0.2), P(GE.cylLo, k, -0.28, 1.3, 0, 0.028, 0.34, 0.028, 0, 0, 0.75), P(LENKRAD, k, -0.4, 1.42, 0, 1, 1, 1, 0, 0, 0.75),
    P(GE.rbox, k, -0.78, 1.08, 0, 0.42, 0.13, 0.46), P(GE.rbox, k, -1.0, 1.3, 0, 0.1, 0.4, 0.44, 0, 0, 0.18), P(TBUEGEL, k, -1.22, 0.86, 0, 1, 1, 1, 0, HI, 0), P(GE.box, k, -1.12, 0.62, 0, 0.6, 0.2, 0.5), P(GE.box, '#6d7686', -1.52, 0.6, 0, 0.26, 0.09, 0.14)];
  for (let i = 0; i < 4; i++) parts.push(zart(P(GE.box, '#aab2c0', 1.585, 0.73 + i * 0.09, 0, 0.012, 0.03, 0.42)));
  for (const s of [-1, 1]) { parts.push(P(TKOT, c, -0.8, 0.62, s * 0.72, 1, 1, 0.4), P(GE.box, '#ff4136', -1.52, 0.95, s * 0.72, 0.05, 0.1, 0.16), P(GE.cylLo, '#d9dde5', 1.36, 0.98, s * 0.42, 0.115, 0.13, 0.115, 0, 0, HI), leucht(P(GE.cylLo, '#fff6c8', 1.435, 0.98, s * 0.42, 0.09, 0.02, 0.09, 0, 0, HI), 0.7), P(GE.box, k, 1.3, 0.92, s * 0.35, 0.05, 0.05, 0.12), P(GE.box, k, -0.1, 0.5, s * 0.55, 0.3, 0.05, 0.22));
    for (let i = 0; i < 4; i++) parts.push(zart(P(GE.box, shade(c, 0.6), 0.25 + i * 0.16, 0.88, s * 0.322, 0.06, 0.22, 0.01, 0, 0, -0.2))); }
  if (drive) { const hemd = lpick(['#ffffff', '#ffd23f', '#4f8bff', '#ff5a4e']), haut = lpick(C.skin); parts.push(P(GE.torso2, hemd, -0.8, 1.38, 0, 1, 0.95, 1), P(GE.sphLo, haut, -0.78, 1.82, 0, 0.19), P(STROHHUT, STROH, -0.79, 1.92, 0, 0.92, 0.92, 0.92), P(HUTBAND, '#ff5a4e', -0.79, 1.975, 0, 0.92, 0.92, 0.92), P(GE.rbox, '#3c5a9b', -0.58, 1.18, 0, 0.42, 0.16, 0.34));
    for (const s of [-1, 1]) parts.push(P(GE.cylLo, hemd, -0.62, 1.46, s * 0.19, 0.055, 0.4, 0.055, 0, 0, 1.25), P(GE.blob, haut, -0.42, 1.43, s * 0.16, 0.06), P(GE.blob, INK, -0.605, 1.85, s * 0.065, 0.024)); }
  wheels(parts, [[-0.8, 0.72], [-0.8, -0.72]], 0.62, 0.36, '#2a2d36', felge, 14);
  wheels(parts, [[1.05, 0.6], [1.05, -0.6]], 0.38, 0.28, '#2a2d36', felge);
  return add(build(parts), x, z, { v: 14, ry, cols: [cBox(1.45, 0.55, 0.82, 0.05, 0.55), cBox(0.6, 0.38, 0.6, -0.7, 1.45)], ...(drive ? { drive } : {}) });   // Formen etwas knapper: rutscht so leicht hinein wie ein Auto
}
function trailer(x, z, ry) {   // Anhänger: Bretterwände mit Rungen, Deichsel, oft mit Heuballen
  const b = '#a0703f', b2 = shade(b, 0.88), k = '#3a4152', parts = [P(GE.box, k, 0, 0.82, 0, 3.2, 0.14, 0.7), P(GE.box, k, 2.15, 0.78, 0, 1.2, 0.08, 0.1), P(GE.ring, k, 2.8, 0.78, 0, 0.1, 0.1, 0.12, HI), P(GE.cylLo, k, 1.95, 0.4, 0, 0.035, 0.8, 0.035)];
  for (let i = 0; i < 6; i++) parts.push(P(GE.box, i % 2 ? WOOD : shade(WOOD, 0.93), 0, 0.98, -0.75 + i * 0.3, 3.4, 0.1, 0.29));
  for (const s of [-1, 1]) { for (const [y, c] of [[1.17, b], [1.45, b2]]) parts.push(P(GE.box, c, 0, y, s * 0.87, 3.4, 0.24, 0.07), P(GE.box, c, s * 1.68, y, 0, 0.07, 0.24, 1.7)); for (const a of [-1.45, 0, 1.45]) parts.push(P(GE.box, DARK, a, 1.28, s * 0.93, 0.1, 0.72, 0.07)); parts.push(P(GE.box, '#ff4136', -1.73, 0.98, s * 0.6, 0.03, 0.1, 0.2)); }
  if (rnd() < 0.6) for (let i = 0; i < 3; i++) ballen(parts, -1.1 + i * 1.1, 1.55, 0, 1.02, 0.66, 1.5, 9);
  wheels(parts, [[0.9, 0.82], [-0.9, 0.82], [0.9, -0.82], [-0.9, -0.82]], 0.45, 0.25);
  return add(build(parts), x, z, { v: 10, ry, cols: [cBox(1.75, 0.55, 0.85, 0, 0.55), cBox(1.7, 0.35, 0.82, 0, 1.4)] });
}

// ---------- Endboss: Windmühle ----------
const ZIEGEL = new THREE.CylinderGeometry(7.6, 8.4, 6, 44, 12, true), HAUBE = lathe([[4.5, 0], [4.42, 0.7], [4.1, 1.6], [3.45, 2.5], [2.45, 3.2], [1.2, 3.65], [0, 3.8]], 32);
function windmill(x, z) {
  const g = new THREE.Group(), mats = [], k = '#3a4152', W = '#ffffff', cr = '#f2ecd9', ZF = ['#c8553d', '#bd4c35', '#d16248', '#b5452f'], mauer = P(ZIEGEL, ZF[0], 0, 3, 0), haube = P(HAUBE, '#6b4a2e', 0, 20.2, 0), parts = [mauer, haube];
  // Unterbau: Ziegelmauer mit hellen Fugen, Sockel, vier Bogenfenster, Tor mit Treppe
  mauer.paint = (px, py, pz) => ZF[(Math.floor((Math.atan2(pz, px) / 6.28319 + 1) * 44) * 7 + Math.floor(py / 0.5) * 5) % 4];
  for (let y = 0.5; y < 6; y += 0.5) { const r = 8.415 - y / 6 * 0.8; parts.push(zart(P(new THREE.CylinderGeometry(r, r + 0.007, 0.06, 44, 1, true), '#e6b8a0', 0, y, 0))); }
  parts.push(P(tube(8.65, 8.75, 0.6, 44), '#a7afbf', 0, 0.3, 0));
  for (const f of [HI, Math.PI, -HI]) { const s = Math.sin(f), c = Math.cos(f), n = 8.05; parts.push(P(GE.box, W, s * n, 3.2, c * n, 1.7, 1.9, 0.3, 0, f, 0), P(GE.cyl, W, s * n, 4.15, c * n, 0.85, 0.3, 0.85, HI, 0, -f), gl(P(GE.box, '#6fbbe8', s * (n + 0.13), 3.2, c * (n + 0.13), 1.3, 1.6, 0.08, 0, f, 0)), P(GE.box, W, s * (n + 0.18), 3.2, c * (n + 0.18), 0.1, 1.6, 0.05, 0, f, 0), P(GE.box, W, s * (n + 0.18), 3.3, c * (n + 0.18), 1.3, 0.1, 0.05, 0, f, 0), P(GE.box, '#a7afbf', s * (n + 0.12), 2.2, c * (n + 0.12), 2.0, 0.18, 0.4, 0, f, 0)); }
  parts.push(P(GE.box, W, 0, 1.75, 8.25, 2.9, 3.1, 0.4), P(GE.cyl, W, 0, 3.3, 8.2, 1.45, 0.4, 1.45, HI), P(GE.box, DARK, 0, 1.75, 8.45, 2.4, 2.9, 0.14), P(GE.cyl, DARK, 0, 3.2, 8.41, 1.2, 0.14, 1.2, HI), P(GE.box, INK, 0, 2.2, 8.53, 0.05, 3.9, 0.02));
  for (const s of [-1, 1]) { for (const q of [0.4, 0.8]) parts.push(P(GE.box, shade(DARK, 0.8), s * q, 2.0, 8.53, 0.05, 3.3, 0.02)); for (const y of [0.9, 2.7]) parts.push(P(GE.box, k, s * 0.66, y, 8.54, 0.95, 0.16, 0.04)); parts.push(P(GE.ring, '#ffd23f', s * 0.22, 1.7, 8.58, 0.12), P(GE.box, k, s * 1.9, 3.3, 8.3, 0.16, 0.5, 0.3), leucht(P(GE.rbox, '#fff3a8', s * 1.9, 3.2, 8.5, 0.3, 0.42, 0.3))); }
  for (let i = 0; i < 3; i++) parts.push(P(GE.box, '#c3c9d4', 0, 0.42 - i * 0.14, 8.9 + i * 0.4, 3.0 + i * 0.4, 0.14, 0.42));
  // Galerie: Bretterboden, Streben, Geländer
  parts.push(stripes(P(tube(9.4, 9.4, 0.35, 60), '#b5814a', 0, 6.2, 0), '#b5814a', '#a87540', 60), P(tube(9.5, 9.5, 0.16, 60), DARK, 0, 6.02, 0));
  kreis(20, 8.45, (px, pz, f) => parts.push(P(GE.box, DARK, px, 5.35, pz, 0.2, 0.2, 2.0, ...neig(f, -0.85))));
  kreis(28, 9.15, (px, pz, f) => parts.push(P(GE.box, '#7a5230', px, 6.95, pz, 0.12, 1.2, 0.12, 0, f, 0)));
  for (const [y, t] of [[7.55, 0.09], [7.0, 0.055]]) parts.push(P(ringGeo(9.15, t, 56, 5), '#7a5230', 0, y, 0, 1, 1, 1, HI));
  // Achteckiger Turm: Bretter, Eckleisten, Fenster auf den Seitenflächen
  parts.push(P(tube(3.8, 6.6, 14, 8), cr, 0, 13.4, 0, 1, 1, 1, 0, Math.PI / 8));
  const rad8 = y => 6.6 - (y - 6.4) / 5, fl = 0.924;
  for (let y = 7.2; y < 20.2; y += 0.8) { const r = rad8(y) + 0.015; parts.push(zart(P(new THREE.CylinderGeometry(r - 0.012, r, 0.06, 8, 1, true), '#d9d0b6', 0, y, 0, 1, 1, 1, 0, Math.PI / 8))); }
  kreis(8, 5.2, (px, pz, f) => parts.push(P(GE.box, '#8a5634', px, 13.4, pz, 0.34, 14.3, 0.34, ...neig(f, -0.197))), Math.PI / 8);
  for (const [f, ys] of [[0, [9.6, 13.4, 17.0]], [HI, [11.0, 15.4]], [Math.PI, [9.6, 13.4]], [-HI, [11.0, 15.4]]]) for (const y of ys) { const r = rad8(y) * fl, s = Math.sin(f), c = Math.cos(f), v = (q, dy) => [s * (r + q), y + dy, c * (r + q)];
    parts.push(P(GE.box, W, ...v(0.02, 0), 1.3, 1.7, 0.22, 0, f, 0), gl(P(GE.box, '#5f8fb0', ...v(0.12, 0), 0.96, 1.36, 0.08, 0, f, 0)), P(GE.box, W, ...v(0.17, 0), 0.08, 1.36, 0.05, 0, f, 0), P(GE.box, W, ...v(0.17, 0.15), 0.96, 0.08, 0.05, 0, f, 0), P(GE.box, W, ...v(0.12, -0.92), 1.6, 0.14, 0.4, 0, f, 0));
    for (const e of [-1, 1]) parts.push(P(GE.box, '#3fae4b', s * (r + 0.04) + c * e * 0.92, y, c * (r + 0.04) - s * e * 0.92, 0.5, 1.6, 0.12, 0, f, 0), P(GE.box, '#ffffff', s * (r + 0.11) + c * e * 0.92, y, c * (r + 0.11) - s * e * 0.92, 0.5, 0.12, 0.02, 0, f, e * 1.2)); }
  // Haube aus Schindeln, Achse, Steert (Balken zum Drehen) mit Streben
  haube.paint = (px, py, pz) => ['#6b4a2e', '#745236', '#624327'][(Math.floor((Math.atan2(pz, px) / 6.28319 + 1) * 32) + Math.floor((py - 20.2) * 1.9) * 2) % 3];
  parts.push(P(tube(4.7, 4.7, 0.4, 32), k, 0, 20.2, 0), P(GE.box, '#6b4a2e', 0, 22, 3.4, 2.0, 2.0, 2.0), P(GE.box, W, 0, 22, 4.42, 2.1, 2.1, 0.08), P(GE.cyl, k, 0, 22, 4.7, 0.42, 1.0, 0.42, HI), P(GE.sphLo, '#ffc93c', 0, 24.25, 0, 0.3), P(GE.cylLo, k, 0, 24.9, 0, 0.06, 1.3, 0.06), P(GE.box, '#ffc93c', 0, 25.2, 0, 1.5, 0.12, 0.08), P(GE.cone, '#ffc93c', 0.9, 25.2, 0, 0.2, 0.4, 0.08, 0, 0, -HI), P(GE.box, '#ffc93c', -0.7, 25.2, 0, 0.4, 0.5, 0.06),
    P(GE.box, DARK, 0, 14.4, -6.7, 0.32, 13.9, 0.32, 0.33), P(GE.box, DARK, 0, 20.6, -4.4, 5.0, 0.3, 0.3)); for (const s of [-1, 1]) parts.push(P(GE.box, DARK, s * 1.25, 14.6, -6.4, 0.2, 13.0, 0.2, 0.33, 0, s * 0.19));
  const cols = [cCyl(3, 8.4), cCyl(0.25, 9.4, 0, 6.2), cCyl(7, 5.6, 0, 13.4), cBall(4.0, 0, 21.5)];
  const em = MAT.clone(); mats.push(em); g.add(build(parts, em));
  // Flügel mit Gitter und Segeltuch, drehen sich um die Nabe
  const sp = [P(GE.cyl, k, 0, 0, 0, 0.8, 0.55, 0.8, HI), P(GE.cyl, '#ffc93c', 0, 0, 0.3, 0.42, 0.14, 0.42, HI), P(GE.sphLo, k, 0, 0, 0.38, 0.2)];
  for (let i = 0; i < 4; i++) { const a = i * HI, dx = -Math.sin(a), dy = Math.cos(a), nx = Math.cos(a), ny = Math.sin(a), q = (r, n, zz, l, b, t, c) => P(GE.box, c, dx * r + nx * n, dy * r + ny * n, zz, b, l, t, 0, 0, a);   // r: Abstand von der Nabe, n: seitlich
    sp.push(q(3.95, 0, 0.05, 7.1, 0.34, 0.28, '#6b4a2e')); for (let s = 0; s < 4; s++) sp.push(q(2.3 + s * 1.42, 1.12, 0.05, 1.36, 1.72, 0.05, s === 3 ? '#ff5a4e' : s % 2 ? '#fbf7ee' : '#efe8d8'));
    for (const n of [0.4, 1.14, 1.98]) sp.push(q(4.45, n, 0.13, 5.8, 0.1, 0.09, '#8a5634')); for (let s = 0; s <= 8; s++) sp.push(q(1.6 + s * 0.71, 1.12, 0.17, 0.1, 1.9, 0.07, '#8a5634')); }
  const sails = build(sp, em); sails.position.set(0, 22, 5.2); g.add(sails);
  const o = addBoss(g, x, z, cols, mats, 30, 9.4);
  o.anim = dt => { sails.rotation.z -= dt * 0.9; };
  return o;
}

// ---------- Welt bauen ----------
export function create() {
  setSeed(33);
  umland(TEX.grass, 9);
  roadNet({ walk: null, road: [WEG(false), WEG(true)], roadScale: [14, 7], marks: false, curbs: false });
  edgeRing(['#4fb83a', '#5ccf3f', '#3e9e35'], undefined, undefined, undefined, undefined, hecke);
  const PLAZAS = ['-15,15', '45,-15', '-75,45', '75,75', '15,-75'];
  const BOSS = '-45,-45';
  const KINDS = [...Array(10).fill('farm'), ...Array(4).fill('manor'), ...Array(6).fill('village'), ...Array(3).fill('field'), ...Array(3).fill('pasture'),
    'orchard', 'orchard', 'orchard', 'pond'];   // 30 Blöcke, fest gemischt
  for (let i = KINDS.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [KINDS[i], KINDS[j]] = [KINDS[j], KINDS[i]]; }
  let ki = 0;
  for (const bx of BLOCKS) for (const bz of BLOCKS) {
    const cd = Math.max(Math.abs(bx), Math.abs(bz)), key = bx + ',' + bz;
    if (key === BOSS) { windmill(bx, bz); for (const [ox, oz] of [[-11, -11], [11, -11], [-11, 11], [11, 11]]) appleTree(bx + ox, bz + oz); continue; }
    const kind = PLAZAS.includes(key) ? 'plaza' : KINDS[ki++];
    if (kind === 'farm') {   // Hof: Wohnhaus, Scheune, Silo, Stall, Traktor
      flat(19.5, 10, bx, bz + 4.8, 0.012, HOFPLATZ, [19.5, 10]);
      building(bx - 5, bz - 4, R(6.5, 7.5), R(6, 7), 2, { roof: 'pitched', wall: pick(['#fff6e6', '#f2e0c8', '#ffe8d6']), roofCol: pick(['#c8553d', '#b5674d', '#8a5634']),
        band: '#8a5634', awning: false });
      barn(bx + 5, bz - 2);
      silo(bx + 8, bz + 7.5);
      coop(bx - 6, bz + 6, R(-0.3, 0.3));
      tractor(bx + 1, bz + 7.5, 0);
      for (let i = 0; i < 3; i++) { const p = freeSpot(bx, bz, 9.5, 0.9); if (p) (rnd() < 0.5 ? bale : roundBale)(...p); }
      for (let i = 0; i < 3; i++) { const p = freeSpot(bx, bz, 9.5, 0.5); if (p) (rnd() < 0.5 ? milkCan : crate)(...p); }
      { const p = freeSpot(bx, bz, 9, 0.8); if (p) (rnd() < 0.5 ? barrow : trough)(...p); }
    } else if (kind === 'manor') {   // Gutshaus mit 3 bis 4 Etagen
      building(bx, bz - 1.5, R(11, 13), R(9.5, 11), Math.round(R(3, 4)), { roof: 'pitched', wall: pick(['#fff6e6', '#ffe8d6', '#f2e0c8']), roofCol: pick(['#8a5634', '#c8553d', '#6d7686']),
        band: '#8a5634', awning: false, chimney: true });
      for (const [ox, oz] of [[-8.5, 8.5], [8.5, 8.5]]) appleTree(bx + ox, bz + oz);
      bench(bx - 3.5, bz + 8.8, 0, WOOD); trough(bx + 3.5, bz + 8.8, 0);
      for (let i = 0; i < 2; i++) { const p = freeSpot(bx, bz, 9.5, 0.5); if (p) (rnd() < 0.5 ? milkCan : sunflower)(...p); }
    } else if (kind === 'field') {   // Acker: Gemüse in Reihen oder Weizen mit Rundballen
      scarecrow(bx + R(-2, 2), bz + 2.6);
      if (rnd() < 0.5) {
        flat(21, 21, bx, bz, 0.012, SOIL, 21);
        const veg = rnd() < 0.5 ? pumpkin : cabbage;
        for (let r = 0; r < 5; r++) for (let i = 0; i < 7; i++) veg(bx - 8.4 + i * 2.8 + R(-0.3, 0.3), bz - 8 + r * 4 + 0.6);
      } else {
        flat(21, 21, bx, bz, 0.012, WHEAT, 21);
        for (let i = 0; i < 6; i++) { const p = freeSpot(bx, bz, 9, 1.0); if (p) roundBale(...p); }
        for (let i = 0; i < 4; i++) { const p = freeSpot(bx, bz, 9, 0.8); if (p) bale(...p); }
        { const p = freeSpot(bx, bz, 7, 1.8); if (p) tractor(...p, R(0, 6.28)); }
      }
      { const p = freeSpot(bx, bz, 9, 0.8); if (p) barrow(...p); }
    } else if (kind === 'pasture') {   // Weide mit Zaun, Kühen und Schafen
      for (let i = 0; i < 6; i++) { const t = -7.5 + i * 3; fence(bx + t, bz - 9.3); fence(bx + t, bz + 9.3); fence(bx - 9.3, bz + t, Math.PI / 2); fence(bx + 9.3, bz + t, Math.PI / 2); }
      for (let i = 0; i < 4; i++) { const p = freeSpot(bx, bz, 7, 1.2); if (p) cow(...p); }
      for (let i = 0; i < 4; i++) { const p = freeSpot(bx, bz, 7, 0.8); if (p) sheep(...p); }
      for (let i = 0; i < 2; i++) { const p = freeSpot(bx, bz, 7, 1.0); if (p) roundBale(...p); }
      { const p = freeSpot(bx, bz, 6, 1.2); if (p) trough(...p); }
      { const p = freeSpot(bx, bz, 7, 1.5); if (p) appleTree(...p); }
    } else if (kind === 'orchard') {   // Obstwiese mit Bienenstöcken
      for (const ox of [-6.5, 0, 6.5]) for (const oz of [-6.5, 0, 6.5]) appleTree(bx + ox + R(-0.6, 0.6), bz + oz + R(-0.6, 0.6));
      for (let i = 0; i < 3; i++) { const p = freeSpot(bx, bz, 9, 0.5); if (p) beehive(...p); }
      for (let i = 0; i < 4; i++) { const p = freeSpot(bx, bz, 9, 0.5); if (p) crate(...p); }
      { const p = freeSpot(bx, bz, 9, 0.8); if (p) barrow(...p); }
    } else if (kind === 'pond') {   // Teich mit Enten und Schilf
      teich(bx, bz, 15, 11, { ufer: '#b98f5c', breit: 0.6 });
      for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; reed(bx + Math.cos(a) * 7.8, bz + Math.sin(a) * 5.8); }
      for (let i = 0; i < 6; i++) duck(bx + R(-5, 5), bz + R(-3.5, 3.5));
      boat(bx + 2, bz + 1, 0.4);
      bench(bx - 6, bz + 8.5, 0, WOOD); bench(bx + 5, bz + 8.5, 0, WOOD);
      for (const [ox, oz] of [[-8.5, -8], [8.5, -8]]) appleTree(bx + ox, bz + oz);
    } else if (kind === 'village') {   // Dorfhäuser mit Gärten
      for (const ox of [-5, 5]) for (const oz of [-5, 5]) {
        if (rnd() < 0.15) { coop(bx + ox, bz + oz, R(-0.3, 0.3)); continue; }
        const k = rnd() + (cd < 50 ? 0.2 : 0), fl = k < 0.4 ? 1 : k < 0.85 ? 2 : 3, sz = fl === 1 ? [4.5, 5.5] : fl === 2 ? [5.5, 7] : [6.5, 8];
        building(bx + ox, bz + oz, R(sz[0], sz[1]), R(sz[0], sz[1] - 0.3), fl, { roof: rnd() < 0.85 ? 'pitched' : 'flat',
          wall: pick(['#fff6e6', '#f2e0c8', '#ffe8d6', '#e8f0e0', '#fff09a']), roofCol: pick(['#c8553d', '#8a5634', '#b5674d', '#6d7686']), band: pick(['#8a5634', '#ece6da']) });
      }
      for (let i = 0; i < 5; i++) { const p = freeSpot(bx, bz); if (p) bush(...p); }
      for (let i = 0; i < 3; i++) { const p = freeSpot(bx, bz, 9.5, 1.4); if (p) appleTree(...p); }
      for (let i = 0; i < 2; i++) { const p = freeSpot(bx, bz, 9.5, 0.5); if (p) sunflower(...p); }
    } else {   // Dorfplatz: Brunnen, Maibaum, Marktstände
      flat(22, 22, bx, bz, 0.012, TEX.plaza, 4);
      well(bx, bz);
      maypole(bx - 6.5, bz - 6.5);
      stall(bx + 5, bz + 6.5, 0); stall(bx - 5, bz + 6.5, 0); stall(bx + 7, bz - 2, -Math.PI / 2);
      for (let i = 0; i < 3; i++) { const a = i * Math.PI / 2 + 0.4; bench(bx + Math.cos(a) * 5.0, bz + Math.sin(a) * 5.0, -a - Math.PI / 2, WOOD); }
      for (const [lx, lz] of [[-9, 1], [9, 8.5], [0, -9]]) lamp(bx + lx, bz + lz, '#5b4a3a');
      building(bx + 6.5, bz - 7.5, 4, 3.2, 1, { fh: 2.8, roof: 'pitched', base: false, rh: 0.45, wall: '#fff6e6', roofCol: '#c8553d', awnCol: '#3fae4b' });   // Hofladen
      for (let i = 0; i < 3; i++) { const p = freeSpot(bx, bz, 9, 0.5); if (p) (rnd() < 0.5 ? crate : pumpkin)(...p); }
    }
  }
  for (const rc of ROADS) {   // Feldwege: Zäune am Rand, Kleinkram, abgestellte Traktoren und Anhänger
    let step = 0;
    for (let t = -MAP + 3; t < MAP - 2; t += 10, step++) {
      if (ROADS.some(r => Math.abs(t - r) < 7)) continue;
      const s = step % 2 ? 1 : -1;
      fence(t, rc + s * 4.6); fence(rc + s * 4.6, t, Math.PI / 2);
      if (rnd() < 0.4) fence(t + 3.1, rc + s * 4.6); if (rnd() < 0.4) fence(rc + s * 4.6, t + 3.1, Math.PI / 2);
      if (rnd() < 0.35) small(t + 2, rc - s * 4.4); if (rnd() < 0.35) small(rc - s * 4.4, t + 2);
      if (rnd() < 0.25) (rnd() < 0.5 ? bale : roundBale)(t - 3, rc - s * 4.3); if (rnd() < 0.25) (rnd() < 0.5 ? bale : roundBale)(rc - s * 4.3, t - 3);
      if (rnd() < 0.45) appleTree(t - 5.5, rc + s * 4.4); if (rnd() < 0.45) appleTree(rc + s * 4.4, t - 5.5);   // Obstbäume am Weg
    }
    for (let t = -MAP + 6; t < MAP - 4; t += R(8, 13)) {
      if (ROADS.some(r => Math.abs(t - r) < 9)) continue;
      if (rnd() < 0.5) geparkt((rnd() < 0.6 ? tractor : trailer)(t, rc + pick([-1, 1]) * 2.4, 0), rc, 'x');
      if (rnd() < 0.5) geparkt((rnd() < 0.6 ? tractor : trailer)(rc + pick([-1, 1]) * 2.4, t, Math.PI / 2), rc, 'z');
    }
  }
  for (let i = 0; i < 40; i++) {   // fahrende Traktoren
    const ax = rnd() < 0.5 ? 'x' : 'z', rc = pick(ROADS), dir = pick([-1, 1]), t = R(-MAP + 8, MAP - 8);
    const drive = { ax, rc, dir, sp: R(2.6, 4.2), curve: null, pending: null, decided: null };
    if (ax === 'x') tractor(t, laneOf('x', rc, dir), dir > 0 ? 0 : Math.PI, drive);
    else tractor(laneOf('z', rc, dir), t, dir > 0 ? -Math.PI / 2 : Math.PI / 2, drive);
  }
  scatter(150, chicken, { r: 0.3 });
  scatter(85, farmer, { r: 0.3 });
  scatter(40, pig, { r: 0.35 });
  scatter(35, sheep, { r: 0.45 });
  scatter(15, dog, { r: 0.3 });
  scatter(170, small, { r: 0.4 });
  strassenOrdnen(0.95, 2.72);
}
