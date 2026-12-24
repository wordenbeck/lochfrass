// Lochfrass! – Welt 4: Rummelplatz (Buden, Fahrgeschäfte, Zirkus; Endboss Freifallturm)
import { THREE, MAP, ROADS, BLOCKS, INK, R, pick, rnd, setSeed, P, GE, build, add, cBox, cCyl, cBall, cCone, cHull, flat, umland, roadNet, edgeRing, blocked, bodenTeile, natur,
  person, sitzer, gruppe, schirm, schrift, bin, lamp, bench, tree, bush, building, scatter, freeSpot, canvasTex, speckle, shade, laneOf, geparkt, strassenOrdnen, MAT, TEX, walkState, wheels, addBoss,
  tube, lathe, extrudeXY, stripes, stab, auf, neig, kreis, LR, lpick, chance, gl, leucht, zart, legs, sway, spin, spinZ, funkel, gondel, hopp, blink, flagge, wurf, kuerbisRippe } from './kit.js';

export const env = { sky: ['#5aa8ff', '#ffe3f1'], fog: 0xffe3f1, hemi: [0xffffff, 0xf0c8d8, 1.6], sun: [0xfff0e0, 2.2], gravity: -30, dust: 0xf6e2c0,
  // Stufen: wie viele XP jede Stufe braucht (eingemessen, siehe PLAN.md) und was ab Stufe 2, 3, 4 … neu hineinpasst
  xp: [16, 20, 28, 50, 90, 120, 170, 400],
  passt: ['Bänke und Büsche', 'Autoscooter und Ballons', 'Bimmelbahnen', 'Wohnwagen und Bäume', 'Buden', 'Karussells', 'Zirkuszelte und Riesenräder'],
  erde: { rand: '#e2cfa6', schichten: ['#bd8f5e', '#9c6b42', '#7d6a5e', '#544c60'], stein: ['#d9c7a8', '#a39a90', '#8b8894'], fund: 'muenze' } };

const HI = Math.PI / 2, GOLD = '#ffd23f', LICHT = '#fff3a8', GRAU = '#aab2c0', DUNKEL = '#3a4152', HOLZ = '#c98a52', CREME = '#fff6e6';
const BAL = ['#ff5a4e', '#ffd23f', '#4f8bff', '#2fd3b9', '#ff7ac6', '#9b6bff'];

// ---------- Boden ----------
// Festplatz: festgetretener Sand mit Holzschnitzeln, Kieseln und ein paar Schnipseln Konfetti
const PLATZ = natur(canvasTex(512, (x, s) => { x.fillStyle = '#ecdcb8'; x.fillRect(0, 0, s, s);
  speckle(x, s, '196,172,128', .5, 1500, 3); speckle(x, s, '255,250,236', .6, 900, 2.5); speckle(x, s, '150,128,96', .32, 240, 2.5);
  const q = () => Math.random() * s; x.lineCap = 'round'; x.lineWidth = 2.4;
  for (let i = 0; i < 80; i++) { const a = q(), b = q(), f = q(), l = 4 + Math.random() * 4; x.strokeStyle = ['#cfa56a', '#dcb880', '#bd9560'][i % 3]; x.beginPath(); x.moveTo(a, b); x.lineTo(a + Math.cos(f) * l, b + Math.sin(f) * l); x.stroke(); }
  for (let i = 0; i < 30; i++) { x.save(); x.translate(q(), q()); x.rotate(q()); x.globalAlpha = 0.8; x.fillStyle = BAL[i % 6]; x.fillRect(-3, -1.7, 6, 3.4); x.restore(); } }));
// Wege: Ziegel im Verband, jeder etwas anders gebrannt, oben mit Licht, unten mit Schatten
const PFLASTER = canvasTex(512, (x, s) => { const F = [[219, 132, 107], [210, 120, 96], [226, 145, 118], [203, 111, 88], [215, 127, 101]]; x.fillStyle = '#a65a45'; x.fillRect(0, 0, s, s);
  for (let r = 0; r < 16; r++) for (let c = 0; c < 8; c++) { const f = F[Math.floor(Math.random() * 5)], v = Math.random() * 12 - 6, x0 = c * 64 + (r % 2) * 32 + 1.5, y0 = r * 32 + 1.5;
    for (const o of [0, -s]) { x.fillStyle = `rgb(${f.map(k => Math.round(k + v)).join()})`; x.fillRect(x0 + o, y0, 61, 29); x.fillStyle = 'rgba(255,235,220,.24)'; x.fillRect(x0 + o, y0, 61, 3); x.fillStyle = 'rgba(96,32,20,.2)'; x.fillRect(x0 + o, y0 + 26, 61, 3); } }
  speckle(x, s, '120,50,36', .26, 460, 2.5); });
// Autoscooter-Fahrbahn: Stahlplatten mit Schrauben und Reifenspuren
const PLATTE = canvasTex(512, (x, s) => { x.fillStyle = '#6d7686'; x.fillRect(0, 0, s, s);
  for (let r = 0; r < 2; r++) for (let c = 0; c < 2; c++) { const v = (r + c) % 2 ? 6 : -4, a = c * 256, b = r * 256; x.fillStyle = `rgb(${109 + v},${118 + v},${134 + v})`; x.fillRect(a, b, 256, 256);
    x.fillStyle = 'rgba(255,255,255,.2)'; x.fillRect(a, b, 256, 4); x.fillRect(a, b, 4, 256); x.fillStyle = 'rgba(20,24,34,.35)'; x.fillRect(a, b + 251, 256, 5); x.fillRect(a + 251, b, 5, 256);
    for (const p of [22, 128, 234]) for (const q of [22, 234]) { x.fillStyle = '#4d5566'; x.beginPath(); x.arc(a + p, b + q, 6, 0, 7); x.fill(); x.fillStyle = '#a7afbf'; x.beginPath(); x.arc(a + p - 1.5, b + q - 1.5, 3, 0, 7); x.fill(); } }
  x.strokeStyle = 'rgba(30,33,44,.3)'; x.lineWidth = 9; for (let i = 0; i < 9; i++) { x.beginPath(); x.arc(Math.random() * s, Math.random() * s, 50 + Math.random() * 110, Math.random() * 6, Math.random() * 6 + 1.2); x.stroke(); } });
const BODEN = [];   // Kantsteine um Wiesen und Plätze, am Ende ein einziges Mesh
const einfassung = (x, z, b, hex) => { for (const s of [-1, 1]) BODEN.push(P(GE.box, hex, x, 0.06, z + s * b / 2, b + 0.3, 0.12, 0.3), P(GE.box, hex, x + s * b / 2, 0.06, z, 0.3, 0.12, b - 0.3)); };

// ---------- Formen ----------
const BALLON = lathe([[0, -1.3], [0.15, -1.3], [0.05, -1.16], [0.45, -0.92], [0.84, -0.46], [1, 0.1], [0.85, 0.65], [0.48, 0.97], [0, 1.08]], 12);
const STERN = extrudeXY(Array.from({ length: 10 }, (_, i) => { const f = HI + i / 10 * 6.28319, r = i % 2 ? 0.42 : 1; return [Math.cos(f) * r, Math.sin(f) * r]; }));
const HERZ = extrudeXY([[0, -0.9], [0.55, -0.35], [0.9, 0.15], [0.86, 0.56], [0.56, 0.76], [0.22, 0.68], [0, 0.4], [-0.22, 0.68], [-0.56, 0.76], [-0.86, 0.56], [-0.9, 0.15], [-0.55, -0.35]]);
const LAPPEN = extrudeXY([[-0.5, 0], [-0.43, -0.27], [-0.25, -0.44], [0, -0.5], [0.25, -0.44], [0.43, -0.27], [0.5, 0]]);   // Lappen eines Volants
const WIMPEL = extrudeXY([[-0.5, 0], [0.5, 0], [0, -1]]), GLOCKE = lathe([[1, 0], [0.86, 0.18], [0.72, 0.6], [0.5, 1.0], [0.18, 1.2], [0, 1.22]], 16);
const SCHEIBE = lathe([[1, 0], [0.7, 0], [0.35, 0], [0, 0]], 32);   // runde Fläche aus 32 Sektoren und drei Ringen (Oberseite)
const REIF = new THREE.TorusGeometry(1, 0.025, 6, 48), REIF2 = new THREE.TorusGeometry(1, 0.014, 4, 40), RING14 = new THREE.TorusGeometry(1, 0.07, 5, 14).rotateX(HI), RING32 = new THREE.TorusGeometry(1, 0.014, 5, 32).rotateX(HI);
const WAFFEL = new THREE.CylinderGeometry(1, 0.06, 1, 12, 4), EIMER = new THREE.CylinderGeometry(1, 0.74, 1, 16);
const waffel = (x, y, z, r, h, ...dreh) => { const t = P(WAFFEL, '#e0a95c', x, y, z, r, h, r, ...dreh); if (!dreh.length) t.paint = (a, b, c) => (Math.floor((Math.atan2(c - z, a - x) / 6.28319 + 1) * 12) + Math.floor((b - y) / h * 4 + 2)) % 2 ? '#ecb96c' : '#cf9147'; return t; };
const sektor = (x, z, n) => Math.floor(((Math.atan2(z, x) / 6.28319 + 1) % 1) * n);
// Volant rund um ein Dach, Lämpchen im Kreis
const volant = (parts, n, r, y, h, c1, c2, fn = t => t) => kreis(n, r, (x, z, f, i) => parts.push(fn(P(LAPPEN, i % 2 ? c2 : c1, x, y, z, 6.28319 * r / n, h, 0.05, 0, f, 0))));
const lichter = (parts, n, r, y, s, fn = blink) => kreis(n, r, (x, z, f, i) => parts.push(fn(leucht(P(GE.blob, i % 2 ? LICHT : '#ffffff', x, y, z, s)), i)));
// Schild mit Rahmen, Schrift und blinkenden Lämpchen. w, h = Tafel ohne Rahmen
function tafel(parts, text, x, y, z, w, h, grund, farbe, rahmen = GOLD, licht = true) {
  const sh = Math.min(h * 0.64, (w - 0.24) / (text.length * 0.73)), n = Math.max(3, Math.round(w / 0.36)), m = Math.max(1, Math.round(h / 0.36));
  parts.push(P(GE.box, rahmen, x, y, z, w + 0.2, h + 0.2, 0.1), P(GE.box, grund, x, y, z + 0.03, w, h, 0.08)); schrift(parts, text, x, y - sh / 2, z + 0.08, sh, farbe);
  if (!licht) return; let i = 0; const L = (a, b) => parts.push(blink(leucht(P(GE.blob, LICHT, x + a, y + b, z + 0.06, 0.055)), i++));
  for (let k = 0; k <= n; k++) L(-w / 2 - 0.05 + k * (w + 0.1) / n, h / 2 + 0.05); for (let k = 1; k < m; k++) L(w / 2 + 0.05, h / 2 - k * h / m);
  for (let k = n; k >= 0; k--) L(-w / 2 - 0.05 + k * (w + 0.1) / n, -h / 2 - 0.05); for (let k = m - 1; k > 0; k--) L(-w / 2 - 0.05, h / 2 - k * h / m);
}
// Luftballon mit Knoten, Glanz und Schnur bis zum Punkt „unten“, wiegt sich im Wind
function ballon(c, x, y, z, r, unten, k = 0.05) {
  const p = [sway(gl(P(BALLON, c, x, y, z, r), 0.9), k)]; if (unten) p.push(sway(zart(stab(GE.box, '#f4f1ea', unten, [x, y - r * 1.25, z], 0.014)), k)); return p;
}

// ---------- Leute ----------
function visitor(x, z) {   // manche mit Luftballon an der Schnur
  return person(x, z, { extra: rnd() < 0.25 ? () => ballon(pick(BAL), 0.31, 2.62, 0, 0.28, [0.31, 0.6, 0.02]) : null });
}
function clown(x, z) {   // Clown: Locken, rote Nase, Halskrause, Riesenschuhe, spitzer Hut
  const shirt = pick(['#ff5a4e', '#ffd23f', '#4f8bff']), pants = pick(['#2fd3b9', '#ff7ac6', '#9b6bff']), hair = pick(['#ff5a4e', '#2fd3b9', '#ff8a3d']);
  return person(x, z, { shirt, pants, hair, haar: false, extra: () => { const c = pick(BAL), p = [gl(P(GE.perle, '#ff4136', 0, 1.29, 0.225, 0.055)), P(GE.perle, '#ffffff', 0, 1.215, 0.155, 0.115, 0.06, 0.065), P(GE.box, '#ff4136', 0, 1.215, 0.222, 0.12, 0.025, 0.02),
      P(GE.cone, c, 0, 1.63, -0.03, 0.13, 0.34, 0.13, -0.12), P(GE.blob, '#ffffff', 0, 1.8, -0.05, 0.055), P(GE.blob, '#ffffff', 0.02, 1.6, 0.075, 0.03), P(GE.blob, GOLD, 0, 0.98, 0.17, 0.035), P(GE.blob, GOLD, 0, 0.83, 0.175, 0.035)];
    for (const s of [-1, 1]) { for (const [a, b, d, r] of [[0.2, 1.36, -0.02, 0.12], [0.245, 1.25, -0.05, 0.1], [0.15, 1.45, -0.05, 0.1]]) p.push(P(GE.perle, hair, s * a, b, d, r));
      p.push(legs(P(GE.perle, '#ff4136', s * 0.1, 0.07, 0.13, 0.1, 0.075, 0.2), s), P(GE.perle, '#ffffff', s * 0.075, 1.33, 0.165, 0.052, 0.075, 0.04)); }
    kreis(9, 0.16, (a, b, f, i) => p.push(P(GE.blob, i % 2 ? '#ffffff' : c, a, 1.08, b, 0.08, 0.05, 0.08))); return p; } });
}
const GEIST = (() => { const g = lathe([[0.47, 0], [0.45, 0.18], [0.42, 0.45], [0.4, 0.8], [0.35, 1.08], [0.23, 1.3], [0, 1.38]], 24).rotateY(Math.PI), p = g.attributes.position;   // Bettlaken mit welligem Saum
  for (let i = 0; i < p.count; i++) { const X = p.getX(i), Y = p.getY(i), Z = p.getZ(i), k = Math.max(0, 1 - Y / 0.55), w = Math.cos(6 * Math.atan2(Z, X)); p.setXYZ(i, X * (1 + 0.16 * k * w), Y + 0.1 * k * k * w, Z * (1 + 0.16 * k * w)); }
  g.computeVertexNormals(); return g; })();
function ghost(x, z) {   // Gespenst aus der Geisterbahn: schwebt herum
  const parts = [P(GEIST, '#ffffff', 0, 0.2, 0), P(GE.perle, INK, 0, 1.0, 0.375, 0.07, 0.1, 0.04)];
  for (const s of [-1, 1]) parts.push(P(GE.perle, INK, s * 0.13, 1.25, 0.325, 0.062, 0.095, 0.045), zart(P(GE.blob, '#ffffff', s * 0.13 + 0.02, 1.29, 0.365, 0.022)), zart(P(GE.blob, '#ffb3c7', s * 0.23, 1.1, 0.315, 0.05, 0.035, 0.02, 0, s * 0.6)), P(GE.perle, '#ffffff', s * 0.45, 1.0, 0.16, 0.1, 0.1, 0.18, -0.3));
  return add(build(parts.map(t => sway(t, 0.05))), x, z, { v: 1, cols: [cCyl(0.8, 0.42)], walk: walkState([0.4, 0.9], 0.35, { hop: 2.5 }) });
}

// ---------- Kleinkram ----------
const WIRBEL = (() => { const g = lathe([[0, -0.5], [0.5, -0.5], [0.9, -0.36], [1, 0], [0.9, 0.36], [0.5, 0.5], [0, 0.5]], 16), p = g.attributes.position;   // Lutscher: in sich gedreht, so wird aus geraden Feldern eine Spirale
  for (let i = 0; i < p.count; i++) { const X = p.getX(i), Z = p.getZ(i), f = -2.2 * Math.hypot(X, Z), c = Math.cos(f), s = Math.sin(f); p.setXYZ(i, X * c - Z * s, p.getY(i), X * s + Z * c); } g.computeVertexNormals(); return g; })();
function small(x, z) {   // Eis, Popcorn, Becher, Teddy, Lutscher, Quietscheente
  const k = rnd();
  if (k < 0.2) { const c = pick(['#ffd6e8', '#fff1b8', '#c98a52', '#b8f0c0']), parts = [waffel(0, 0.25, 0, 0.16, 0.5), gl(P(GE.sph, c, 0, 0.57, 0, 0.19), 0.4), gl(P(GE.perle, '#ff4136', 0.02, 0.78, 0, 0.055)), P(GE.box, '#3fae4b', 0.04, 0.85, 0, 0.014, 0.09, 0.014, 0, 0, -0.35), P(GE.box, '#b9783f', -0.12, 0.76, 0.03, 0.04, 0.22, 0.04, 0.1, 0, 0.4)];
    kreis(7, 0.15, (a, b, f, i) => parts.push(P(GE.blob, c, a, 0.5 - (i % 3) * 0.02, b, 0.058, 0.055 + (i % 2) * 0.03, 0.055), zart(P(GE.box, BAL[i % 6], a * 0.85, 0.71, b * 0.85, 0.05, 0.018, 0.018, 0, f * 3, 0))));   // Eis läuft über, Streusel
    return add(build(parts), x, z, { v: 1, cols: [cCone(0.25, 0.16), cBall(0.2, 0, 0.55)] }); }
  if (k < 0.4) { const parts = [stripes(P(EIMER, '#ffffff', 0, 0.28, 0, 0.25, 0.56, 0.25), '#ff5a4e', '#ffffff', 16), P(GE.sph, '#ffe9a0', 0, 0.55, 0, 0.22, 0.1, 0.22)];
    kreis(8, 0.165, (a, b, f, i) => parts.push(P(GE.blob, i % 2 ? '#fff6c8' : '#ffe08a', a, 0.6, b, 0.075, 0.065, 0.075, f, f, 0))); kreis(4, 0.075, (a, b, f, i) => parts.push(P(GE.blob, i % 2 ? '#ffe08a' : '#fffbe6', a, 0.67, b, 0.08, 0.07, 0.08, f, 1, 0)));
    return add(build(parts), x, z, { v: 1, cols: [cCyl(0.35, 0.25)] }); }
  if (k < 0.55) { const c = pick(BAL);
    return add(build([gl(P(EIMER, c, 0, 0.24, 0, 0.18, 0.48, 0.18), 0.4), P(GE.cyl, '#ffffff', 0, 0.49, 0, 0.195, 0.04, 0.195), P(GE.sockel, '#e3e7ee', 0, 0.53, 0, 0.165, 0.05, 0.165), P(STERN, '#ffffff', 0, 0.27, 0.16, 0.085, 0.085, 0.03, -0.1),
      P(GE.cylLo, '#ff4136', 0.05, 0.69, 0, 0.02, 0.32, 0.02, 0, 0, -0.1), P(GE.cylLo, '#ffffff', 0.05, 0.71, 0, 0.022, 0.06, 0.022, 0, 0, -0.1), P(GE.cylLo, '#ff4136', 0.115, 0.87, 0, 0.02, 0.13, 0.02, 0, 0, -1.1)]), x, z, { v: 1, cols: [cCyl(0.27, 0.18)] }); }
  if (k < 0.75) { const c = pick(['#c98a52', '#ffb3c7', '#fff1d6', '#a8dcf5']), h = c === '#fff1d6' ? '#e8cfa4' : '#fff3df', s2 = lpick(BAL), parts = [P(GE.sphLo, c, 0, 0.3, 0, 0.24, 0.27, 0.21), P(GE.perle, h, 0, 0.29, 0.1, 0.16, 0.19, 0.13), P(GE.sph, c, 0, 0.72, 0, 0.22, 0.2, 0.2),
      P(GE.perle, h, 0, 0.67, 0.16, 0.1, 0.08, 0.08), P(GE.blob, INK, 0, 0.7, 0.24, 0.035, 0.028, 0.025), P(GE.blob, s2, 0, 0.53, 0.18, 0.035)];   // sitzender Teddy mit Schleife
    for (const s of [-1, 1]) parts.push(P(GE.perle, c, s * 0.16, 0.9, -0.01, 0.08, 0.08, 0.05), P(GE.blob, h, s * 0.16, 0.9, 0.035, 0.045, 0.045, 0.02), P(GE.blob, INK, s * 0.085, 0.77, 0.175, 0.026), P(GE.perle, c, s * 0.24, 0.4, 0.08, 0.075, 0.075, 0.15, 0.7, s * 0.4), P(GE.perle, c, s * 0.15, 0.1, 0.2, 0.095, 0.1, 0.17), P(GE.blob, h, s * 0.15, 0.1, 0.35, 0.065, 0.065, 0.03), P(GE.cone, s2, s * 0.07, 0.53, 0.18, 0.05, 0.1, 0.03, 0, 0, s * HI));
    return add(build(parts), x, z, { v: 1, ry: R(0, 6.28), cols: [cBox(0.3, 0.5, 0.25)] }); }
  if (k < 0.9) { const c = pick(BAL), w = gl(P(WIRBEL, c, 0, 1.15, 0, 0.33, 0.11, 0.33, HI), 0.5); w.paint = (a, b) => { const p = a / 0.33, q = (1.15 - b) / 0.33; return Math.floor(((Math.atan2(q, p) + 2.2 * Math.hypot(p, q)) / 6.28319 + 4) * 8) % 2 ? '#ffffff' : c; };
    return add(build([P(GE.cylLo, '#ffffff', 0, 0.44, 0, 0.028, 0.88, 0.028), w, P(GE.cone, c, 0.06, 0.78, 0.02, 0.05, 0.1, 0.03, 0, 0, HI), P(GE.cone, c, -0.06, 0.78, 0.02, 0.05, 0.1, 0.03, 0, 0, -HI), P(GE.blob, c, 0, 0.78, 0.03, 0.03)]), x, z, { v: 1, ry: R(0, 6.28), cols: [cCyl(0.5, 0.05), cBox(0.32, 0.32, 0.05, 0, 1.15)] }); }
  const g2 = '#f2b92c', parts = [gl(P(GE.sph, GOLD, 0, 0.2, -0.03, 0.27, 0.2, 0.33), 0.6), gl(P(GE.sph, GOLD, 0, 0.5, 0.15, 0.18), 0.6), P(GE.cone, GOLD, 0, 0.33, -0.34, 0.1, 0.22, 0.07, -0.9), P(GE.perle, '#ff8a3d', 0, 0.48, 0.34, 0.095, 0.03, 0.1), P(GE.perle, '#e8702a', 0, 0.445, 0.32, 0.075, 0.025, 0.08), P(GE.blob, GOLD, 0, 0.68, 0.13, 0.04, 0.06, 0.05)];
  for (const s of [-1, 1]) parts.push(P(GE.perle, g2, s * 0.25, 0.24, -0.06, 0.06, 0.11, 0.18, 0.25), P(GE.perle, '#ffffff', s * 0.08, 0.55, 0.28, 0.045, 0.055, 0.035), P(GE.blob, INK, s * 0.082, 0.55, 0.315, 0.026));
  return add(build(parts), x, z, { v: 1, ry: R(0, 6.28), cols: [cBox(0.3, 0.33, 0.38)] });
}
function balloons(x, z) {   // Ballonstand: gestreifter Fuß, Stab, sieben Ballons an Schnüren. Kippt leicht um
  const parts = [stripes(P(GE.sockel, '#ffffff', 0, 0.1, 0, 0.36, 0.2, 0.36), '#ff5a4e', '#ffffff', 8), P(GE.cyl, GOLD, 0, 0.215, 0, 0.2, 0.05, 0.2), P(GE.cylLo, '#e3e7ee', 0, 1.05, 0, 0.035, 1.7, 0.035), P(GE.perle, GOLD, 0, 1.92, 0, 0.07)];
  for (const y of [0.55, 1.05, 1.55]) parts.push(P(GE.cylLo, '#ff5a4e', 0, y, 0, 0.042, 0.18, 0.042));
  for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283, rr = i ? 0.45 : 0; parts.push(...ballon(pick(BAL), Math.cos(a) * rr, 2.68 + (i ? LR(-0.08, 0.08) : 0.38), Math.sin(a) * rr, LR(0.27, 0.31), [0, 1.9, 0])); }
  return add(build(parts), x, z, { v: 3, cols: [cCyl(0.1, 0.35), cCyl(0.9, 0.05, 0, 1.0), cBall(0.75, 0, 2.7)] });
}
function striker(x, z) {   // Hau den Lukas: Podest mit Prellbock, Skala, springender Puck, Glocke, Hammer
  const parts = [P(GE.box, '#c8321f', 0, 0.07, 0, 1.1, 0.14, 1.1), P(GE.box, '#ff5a4e', 0, 0.33, 0, 1.0, 0.44, 1.0), P(GE.box, CREME, 0, 0.57, 0, 1.06, 0.06, 1.06), P(GE.cyl, DUNKEL, 0, 0.64, 0.3, 0.17, 0.1, 0.17), P(GE.cyl, GOLD, 0, 0.7, 0.3, 0.13, 0.05, 0.13),
    P(GE.box, '#ffffff', 0, 2.98, -0.02, 0.5, 4.8, 0.16), P(GE.box, DUNKEL, 0, 2.98, 0.07, 0.14, 4.6, 0.02), P(GE.box, '#ff5a4e', 0, 5.32, -0.02, 0.72, 0.16, 0.22), gl(P(GLOCKE, GOLD, 0, 5.5, 0, 0.27, 0.3, 0.27)), P(GE.perle, '#c98a00', 0, 5.5, 0, 0.07), P(STERN, GOLD, 0, 6.08, 0, 0.2, 0.2, 0.06),
    wurf(P(GE.cyl, '#ff4136', 0, 0.88, 0.12, 0.13, 0.08, 0.1, HI), 4.35), P(GE.cylLo, '#8a5634', 0.72, 0.62, 0.42, 0.045, 1.3, 0.045, 0.1, 0, 0.3), P(GE.cyl, HOLZ, 0.92, 0.2, 0.36, 0.17, 0.44, 0.17, HI), P(GE.cyl, DUNKEL, 0.92, 0.2, 0.52, 0.18, 0.05, 0.18, HI), P(GE.cyl, DUNKEL, 0.92, 0.2, 0.2, 0.18, 0.05, 0.18, HI)];
  for (const s of [-1, 1]) { parts.push(P(GE.box, GOLD, s * 0.26, 0.33, 0.505, 0.36, 0.3, 0.02), P(STERN, '#ff5a4e', s * 0.26, 0.33, 0.52, 0.12, 0.12, 0.02), P(GE.box, '#ff5a4e', s * 0.27, 1.05, -0.02, 0.09, 1.0, 0.12, 0, 0, s * 0.22));
    ['#3fae6b', '#3fae6b', '#a4d94a', '#ffd23f', '#ffd23f', '#ff8a3d', '#ff8a3d', '#ff4136'].forEach((c, i) => parts.push(P(GE.box, c, s * 0.155, 0.95 + i * 0.55, 0.075, 0.13, 0.48, 0.02)));
    for (let i = 0; i < 9; i++) parts.push(blink(leucht(P(GE.blob, LICHT, s * 0.265, 0.8 + i * 0.55, 0.03, 0.055)), 8 - i)); }
  return add(build(parts), x, z, { v: 4, ry: R(0, 6.28), cols: [cBox(0.5, 0.3, 0.5), cBox(0.18, 2.5, 0.1, 0, 3.0), cBall(0.35, 0, 5.7)] });
}
const SCHALE = lathe([[0.3, 0], [0.52, 0.2], [0.55, 0.32], [0.48, 0.32], [0.3, 0.1], [0, 0.08]], 18);
function cart(x, z, ry = R(0, 6.28)) {   // Popcorn-, Zuckerwatte- oder Eiswagen mit Speichenrädern, Griff und Streifenschirm
  const k = rnd(), c = k < 0.33 ? '#ff5a4e' : k < 0.66 ? '#ff7ac6' : '#4f8bff', d = shade(c, 0.8);
  const parts = [P(GE.box, c, 0, 0.82, 0, 1.56, 0.64, 0.86), P(GE.box, '#ffffff', 0, 1.17, 0, 1.68, 0.07, 0.98), P(GE.box, d, 0, 0.47, 0, 1.62, 0.08, 0.9), P(GE.cylLo, '#e3e7ee', 0.72, 2.02, 0, 0.032, 1.75, 0.032), P(GE.cylLo, d, -1.16, 1.02, 0, 0.035, 0.74, 0.035, HI)];
  for (const s of [-1, 1]) { parts.push(P(GE.box, '#ffffff', 0, 0.84, s * 0.435, 1.3, 0.42, 0.02), P(GE.box, d, 0, 0.84, s * 0.442, 1.22, 0.34, 0.02), P(GE.cylLo, GRAU, -0.98, 1.02, s * 0.3, 0.024, 0.38, 0.024, 0, 0, HI)); const g = [];
    if (k < 0.33) schrift(g, 'POPCORN', 0, 0.75, 0.455, 0.19, '#ffffff'); else if (k < 0.66) for (const a of [-0.36, 0, 0.36]) g.push(P(HERZ, a ? '#ffffff' : GOLD, a, 0.85, 0.46, 0.13, 0.13, 0.02)); else schrift(g, 'EIS', 0, 0.735, 0.455, 0.21, '#ffffff');
    parts.push(...gruppe(g, 0, 0, 0, s > 0 ? 0 : Math.PI)); }
  wheels(parts, [[0.46, 0.45], [-0.46, 0.45], [0.46, -0.45], [-0.46, -0.45]], 0.33, 0.07, '#8a5634', GOLD);
  if (k < 0.33) { parts.push(P(GE.box, '#d6f1ff', -0.12, 1.65, -0.32, 1.1, 0.84, 0.03), P(GE.box, c, -0.12, 2.1, 0, 1.3, 0.08, 0.82), P(GE.box, GOLD, -0.12, 2.16, 0, 1.0, 0.05, 0.56), P(GE.sph, '#ffe9a0', -0.12, 1.22, 0.02, 0.56, 0.24, 0.32), gl(P(GE.cyl, GRAU, 0.08, 1.88, -0.02, 0.16, 0.2, 0.16)), P(GE.cylLo, DUNKEL, 0.08, 2.0, -0.02, 0.03, 0.2, 0.03));
    for (const a of [-0.66, 0.42]) for (const b of [-0.3, 0.3]) parts.push(P(GE.box, '#ffffff', a, 1.65, b, 0.05, 0.9, 0.05));
    for (let i = 0; i < 12; i++) { const f = i * 2.4, r = 0.08 + i * 0.035; parts.push(P(GE.blob, i % 3 ? '#fff6c8' : '#ffd97a', -0.12 + Math.cos(f) * r, 1.47 - i * 0.016, 0.02 + Math.sin(f) * r * 0.6, 0.085, 0.075, 0.08, f)); }
    for (let i = 0; i < 4; i++) parts.push(wurf(P(GE.blob, '#fffbe6', -0.3 + i * 0.13, 1.42, 0.05, 0.055), 0.32, i * 2)); }
  else if (k < 0.66) { parts.push(gl(P(SCHALE, '#d9dde5', -0.12, 1.2, 0, 0.98, 1.0, 0.78)), P(GE.cylLo, GRAU, -0.12, 1.34, 0, 0.06, 0.2, 0.06));   // Zuckerwatte: Kessel und fertige Stiele
    kreis(6, 0.2, (a, b, f, i) => parts.push(P(GE.perle, i % 2 ? '#ffc2dc' : '#ffaed2', a - 0.12, 1.5 + (i % 2) * 0.05, b * 0.8, 0.2, 0.17, 0.18))); parts.push(P(GE.perle, '#ffd6e8', -0.12, 1.68, 0, 0.2, 0.16, 0.19));
    for (const [a, b, q] of [[-0.68, 0.25, '#ffaed2'], [-0.68, -0.25, '#a8dcf5'], [0.5, 0.28, '#fff1a8'], [0.5, -0.28, '#ffaed2']]) parts.push(P(GE.cylLo, '#ffffff', a, 1.42, b, 0.018, 0.5, 0.018), P(GE.perle, q, a, 1.78, b, 0.15, 0.19, 0.15), P(GE.perle, q, a + 0.05, 1.93, b, 0.1, 0.1, 0.1)); }
  else { parts.push(P(GE.box, '#ffffff', -0.1, 1.3, 0, 1.4, 0.2, 0.82), P(GE.box, '#d6f1ff', -0.1, 1.55, -0.3, 1.3, 0.36, 0.03, -0.25), P(GE.box, '#d6f1ff', -0.1, 1.62, 0.32, 1.3, 0.22, 0.03, 0.5));   // Eistheke: vier Sorten, Waffelstapel
    ['#ffd6e8', '#fff1b8', '#c98a52', '#b8f0c0'].forEach((q, i) => { const a = -0.6 + i * 0.32; parts.push(P(GE.cylLo, GRAU, a, 1.41, 0.02, 0.15, 0.05, 0.2), P(GE.perle, q, a, 1.45, 0.05, 0.13, 0.1, 0.14), P(GE.perle, q, a + 0.03, 1.53, -0.03, 0.09, 0.08, 0.09)); });
    for (let i = 0; i < 3; i++) parts.push(waffel(0.52, 1.56 + i * 0.09, -0.05, 0.09, 0.3)); parts.push(P(GE.perle, '#ffd6e8', 0.52, 1.92, -0.05, 0.1), P(GE.blob, '#ff4136', 0.52, 2.03, -0.05, 0.035)); }
  schirm(parts, 0.72, 2.86, 0, 0.94, k < 0.66 ? c : GOLD, '#ffffff');
  return add(build(parts), x, z, { v: 6, ry, cols: [cBox(0.8, 0.7, 0.48, 0, 0.7), cBox(0.6, 0.4, 0.38, 0, 1.75)] });
}
const GIEBEL = extrudeXY([[-1.3, -0.12], [1.3, -0.12], [1.3, 0.1], [-0.35, 0.66], [-1.3, 0.16]]);   // Seitenwand unter dem Budendach, x = Tiefe
const teddy = (parts, c, x, y, z, s) => { const h = '#fff3df', p = [P(GE.perle, c, 0, 0.3, 0, 0.24, 0.27, 0.21), P(GE.perle, h, 0, 0.29, 0.1, 0.16, 0.19, 0.13), P(GE.perle, c, 0, 0.72, 0, 0.22), P(GE.perle, h, 0, 0.68, 0.15, 0.1, 0.08, 0.08), P(GE.blob, INK, 0, 0.71, 0.23, 0.035)];
  for (const q of [-1, 1]) p.push(P(GE.blob, c, q * 0.17, 0.91, 0, 0.09), P(GE.blob, INK, q * 0.09, 0.78, 0.18, 0.03), P(GE.blob, c, q * 0.26, 0.38, 0.1, 0.1), P(GE.blob, c, q * 0.15, 0.08, 0.17, 0.12)); parts.push(...gruppe(p, x, y, z, 0, s)); };
function booth(x, z, ry = 0) {   // Bude: Dosenwerfen, Losbude oder Imbiss. Streifendach mit Volant, Leuchtschild, Tresen, jemand bedient
  const c = pick(['#ff5a4e', '#4f8bff', '#2fd3b9', '#ff7ac6', '#9b6bff', '#ff8a3d']), w = R(3.2, 4), d = 2.6, k = rnd(), d2 = shade(c, 0.78), sc = pick(['#ffd23f', '#ffffff', '#2fd3b9']);
  const parts = [P(GE.box, '#8a93a5', 0, 0.06, 0, w + 0.06, 0.12, d + 0.06), P(GE.box, d2, 0, 1.45, -d / 2 + 0.06, w - 0.02, 2.7, 0.12), P(GE.box, CREME, 0, 1.14, d / 2 - 0.2, w + 0.16, 0.09, 0.62), P(GE.box, GOLD, 0, 1.08, d / 2 + 0.09, w + 0.1, 0.05, 0.05), P(GE.box, '#5a4a6a', 0, 0.62, d / 2 - 0.24, w - 0.1, 1.0, 0.1)];
  for (let i = 0; i < 8; i++) { const a = -w / 2 + (i + 0.5) * w / 8, f = i % 2 ? '#ffffff' : c;
    parts.push(P(GE.box, f, a, 0.6, d / 2 - 0.16, w / 8, 0.96, 0.08), P(GE.box, f, a, 3.12, 0.72, w / 8 + 0.01, 0.07, 2.28, 0.355), P(GE.box, f, a, 3.2, -0.93, w / 8 + 0.01, 0.07, 1.36, -0.5), P(LAPPEN, f, a, 2.75, 1.78, w / 8, 0.44, 0.05)); }   // Tresen, Dachbahnen vorn und hinten, Volant
  for (let i = 1; i < 7; i++) parts.push(zart(P(GE.box, shade(d2, 0.82), -w / 2 + i * w / 7, 1.45, -d / 2 - 0.005, 0.035, 2.6, 0.02)));
  for (const s of [-1, 1]) parts.push(P(GE.box, c, s * (w / 2 - 0.05), 1.4, -0.12, 0.1, 2.6, d - 0.3), P(GE.box, '#ffffff', s * (w / 2 - 0.05), 1.95, d / 2 - 0.08, 0.13, 1.7, 0.13), P(GIEBEL, '#ffffff', s * (w / 2 - 0.05), 2.82, 0, 1, 1, 0.09, 0, -HI), P(STERN, '#ffffff', s * (w / 2 + 0.01), 1.6, -0.1, 0.42, 0.42, 0.04, 0, HI));
  parts.push(P(GE.cylLo, GOLD, 0, 3.53, -0.33, 0.07, w + 0.14, 0.07, 0, 0, HI)); for (let i = 0; i < 9; i++) parts.push(blink(leucht(P(GE.blob, LICHT, -w / 2 + 0.1 + i * (w - 0.2) / 8, 2.86, 1.79, 0.06)), i));
  const text = k < 0.33 ? 'DOSEN' : k < 0.66 ? 'LOSE' : lpick(['WURST', 'POMMES', 'WAFFELN', 'EIS']), tw = w * 0.74; for (const s of [-1, 1]) parts.push(P(GE.box, DUNKEL, s * tw * 0.36, 3.5, -0.33, 0.07, 0.5, 0.07));
  for (const r of [0, Math.PI]) { const g = []; tafel(g, text, 0, 3.98, 0.03, tw, 0.62, sc, sc === '#ffffff' ? '#ff4136' : INK, d2, !r); parts.push(...gruppe(g, 0, 0, -0.33, r)); }
  parts.push(...gruppe(sitzer(d2), w * 0.24, 0.78, 0.36)); const sz = -0.55;
  if (k < 0.33) { parts.push(P(GE.box, HOLZ, -w * 0.12, 1.28, sz, 1.5, 0.08, 0.5), P(GE.box, '#8a5634', -w * 0.12, 0.7, sz, 1.4, 1.1, 0.4));   // Dosenpyramide, Bälle
    for (let i = 0; i < 6; i++) { const f = pick(['#ff4136', '#4f8bff', '#ffd23f', '#3fae4b']), r = i < 3 ? 0 : i < 5 ? 1 : 2, a = -w * 0.12 + (i - [1, 3.5, 5][r]) * 0.33, y = 1.47 + r * 0.31; parts.push(P(GE.cylLo, f, a, y, sz, 0.14, 0.29, 0.14), P(GE.cylLo, '#e3e7ee', a, y, sz, 0.145, 0.1, 0.145)); }
    for (let i = 0; i < 3; i++) parts.push(P(GE.perle, i % 2 ? '#ffffff' : '#ff8a3d', -w * 0.3 + i * 0.22, 1.27, 1.1, 0.09)); }
  else if (k < 0.66) { for (let i = 0; i < 3; i++) teddy(parts, pick(['#c98a52', '#ff7ac6', '#ffd23f', '#a8dcf5']), -0.95 + i * 0.85, 1.55, -0.85, 1.05); parts.push(P(GE.box, HOLZ, 0, 1.5, -0.9, w - 0.3, 0.08, 0.6), P(EIMER, '#ff5a4e', -w * 0.25, 1.35, 1.05, 0.22, 0.32, 0.22), P(GE.cyl, '#ffffff', -w * 0.25, 1.48, 1.05, 0.2, 0.08, 0.2)); for (let i = 0; i < 6; i++) parts.push(P(GE.box, BAL[i], -w * 0.25 + Math.cos(i) * 0.1, 1.54, 1.05 + Math.sin(i * 2) * 0.1, 0.12, 0.05, 0.05, 0, i, 0.4)); }
  else { parts.push(P(GE.box, GRAU, -w * 0.2, 1.24, 0.95, 1.0, 0.1, 0.42), P(GE.box, DUNKEL, -w * 0.2, 1.3, 0.95, 0.92, 0.03, 0.36), P(GE.cylLo, '#ff4136', -w * 0.42, 1.34, 1.12, 0.055, 0.3, 0.055), P(GE.cylLo, GOLD, -w * 0.42 + 0.14, 1.34, 1.12, 0.055, 0.3, 0.055), P(GE.cone, '#ff4136', -w * 0.42, 1.53, 1.12, 0.04, 0.08, 0.04), P(GE.cone, GOLD, -w * 0.42 + 0.14, 1.53, 1.12, 0.04, 0.08, 0.04)); for (let i = 0; i < 5; i++) parts.push(P(GE.cylLo, i % 2 ? '#b5492e' : '#cc5f3c', -w * 0.2 - 0.36 + i * 0.18, 1.35, 0.95, 0.045, 0.3, 0.045, HI)); }
  return add(build(parts), x, z, { v: 11, ry, s: 2.8, cols: [cBox(w / 2, 1.6, d / 2, 0, 1.6)], fade: true });
}
const WANNE = lathe([[0.94, 0], [1, 0.22], [0.96, 0.6], [0.86, 0.84], [0.72, 0.88], [0.6, 0.7], [0.55, 0.3], [0, 0.24]], 20);
function bumperCar(x, z, ry = R(0, 6.28), o = {}) {   // Autoscooter (vorne = +z): Gummiring, Wanne mit Haube, Lenkrad, Stange mit Funken
  const c = pick(BAL), d = shade(c, 0.78), h = c === GOLD ? '#ff5a4e' : '#ffffff', parts = [P(GE.wulst, '#2a2d36', 0, 0.25, 0, 0.86, 0.8, 1.12), P(GE.cyl, d, 0, 0.16, 0, 0.7, 0.2, 0.95), gl(P(WANNE, c, 0, 0.3, 0, 0.76, 0.62, 1.02)), gl(P(GE.sph, c, 0, 0.62, 0.52, 0.55, 0.26, 0.42)), P(GE.box, h, 0, 0.875, 0.56, 0.17, 0.03, 0.44, 0.14),
    P(GE.rbox, DUNKEL, 0, 0.82, -0.5, 0.86, 0.5, 0.2, -0.15), P(GE.rbox, DUNKEL, 0, 0.56, -0.2, 0.8, 0.16, 0.5), P(GE.cylLo, DUNKEL, 0, 0.8, 0.22, 0.03, 0.34, 0.03, 0.9), P(GE.ring, INK, 0, 0.9, 0.1, 0.15, 0.15, 0.2, -0.65), P(GE.cylLo, '#e3e7ee', 0, 2.3, -0.72, 0.028, 3.4, 0.028), P(GE.box, GRAU, 0, 4.0, -0.72, 0.34, 0.04, 0.12), blink(leucht(P(GE.oct, '#bfe6ff', 0, 4.08, -0.72, 0.1)), LR(0, 3)), P(STERN, h, 0, 0.72, -0.985, 0.17, 0.17, 0.04)];
  for (const s of [-1, 1]) parts.push(leucht(P(GE.perle, LICHT, s * 0.3, 0.58, 0.9, 0.1, 0.1, 0.07)), P(GE.box, h, s * 0.745, 0.6, 0, 0.03, 0.12, 0.9));
  if (o.scoot && chance(0.85)) parts.push(...gruppe(sitzer(), 0, 0.62, -0.24));
  return add(build(parts), x, z, { v: 6, ry, cols: [cBox(0.8, 0.45, 1.05, 0, 0.45)], ...o });
}
const WAGEN = extrudeXY([[-2.12, 0.46], [2.05, 0.46], [2.2, 0.72], [2.16, 1.45], [1.86, 2.3], [1.6, 2.46], [-1.7, 2.46], [-2.0, 2.36], [-2.2, 1.95], [-2.2, 0.66]]);
// Fenster mit Rahmen, Gardinen und Lichtstreifen auf der Seite s (+1 vorn, -1 hinten)
function fenster(parts, x, y, z, w, h, s, rahmen = '#5b6474') { const g = [P(GE.box, rahmen, 0, 0, 0, w + 0.12, h + 0.12, 0.05), gl(P(GE.box, '#8fcdf0', 0, 0, 0.015, w, h, 0.05)), zart(P(GE.box, '#e4f6ff', w * 0.06, 0, 0.045, 0.07, h * 0.86, 0.01, 0, 0, -0.45))];
  for (const q of [-1, 1]) g.push(P(GE.box, '#fff3df', q * w * 0.39, 0, 0.03, w * 0.22, h, 0.045)); parts.push(...gruppe(g, x, y, z, s > 0 ? 0 : Math.PI)); }
function caravan(x, z, ry = 0) {   // Wohnwagen der Schausteller: Fenster mit Gardinen, Tür, Dachluke, Deichsel mit Gaskasten
  const c = pick(['#ffffff', '#fff1d6', '#d4f2ff']), s = pick(['#ff5a4e', '#4f8bff', '#2fd3b9', '#ff8a3d']), g = shade(c, 0.88), parts = [gl(P(WAGEN, c, 0, 0, 0, 1, 1, 1.94), 0.5), P(GE.box, DUNKEL, 0, 0.42, 0, 4.0, 0.1, 1.7)];
  for (const q of [-1, 1]) { parts.push(P(GE.box, s, 0, 0.86, q * 0.975, 4.32, 0.28, 0.03), P(GE.box, s, 0, 1.08, q * 0.975, 4.3, 0.05, 0.03), P(GE.box, s, -0.05, 2.47, q * 0.62, 3.2, 0.03, 0.14), P(GE.cyl, '#2f3542', 0, 0.42, q * 0.972, 0.47, 0.03, 0.47, HI), stab(GE.box, DUNKEL, [2.05, 0.5, q * 0.55], [2.95, 0.5, q * 0.04], 0.08), P(GE.box, '#ff4136', -2.21, 0.86, q * 0.72, 0.04, 0.26, 0.2), P(GE.box, '#ff8a3d', -2.21, 1.08, q * 0.72, 0.04, 0.12, 0.2)); }
  fenster(parts, 0.86, 1.74, 0.97, 1.5, 0.66, 1); fenster(parts, -1.72, 1.74, 0.97, 0.44, 0.6, 1); fenster(parts, 0.95, 1.74, -0.97, 1.2, 0.66, -1); fenster(parts, -0.95, 1.74, -0.97, 1.2, 0.66, -1);
  parts.push(P(GE.box, '#5b6474', -0.92, 1.42, 0.975, 0.82, 1.8, 0.03), P(GE.box, g, -0.92, 1.42, 0.985, 0.72, 1.7, 0.04), gl(P(GE.box, '#8fcdf0', -0.92, 1.86, 1.0, 0.44, 0.5, 0.03)), P(GE.box, INK, -0.65, 1.36, 1.02, 0.05, 0.16, 0.04), P(GE.box, GRAU, -0.92, 0.3, 1.1, 0.72, 0.07, 0.3),   // Tür und Trittstufe
    P(GE.box, '#5b6474', 2.03, 1.88, 0, 0.72, 0.03, 1.5, ...auf(0.94, 0.33, 0)), gl(P(GE.box, '#8fcdf0', 2.04, 1.885, 0, 0.62, 0.04, 1.4, ...auf(0.94, 0.33, 0))), P(GE.box, g, 0.7, 2.5, 0, 0.8, 0.1, 0.7), P(GE.box, '#8fcdf0', 0.7, 2.56, 0, 0.6, 0.02, 0.5), P(GE.box, g, -1.05, 2.5, 0, 0.6, 0.1, 0.6), P(GE.cylLo, GRAU, -1.05, 2.56, 0, 0.2, 0.03, 0.2),
    P(GE.cylLo, s, 0.15, 2.33, 1.03, 0.075, 3.3, 0.075, 0, 0, HI), P(GE.cylLo, GRAU, -1.7, 2.62, -0.3, 0.03, 0.36, 0.03), P(GE.perle, '#ffffff', -1.7, 2.84, -0.26, 0.24, 0.24, 0.09, -0.5), P(GE.box, '#e3e7ee', 2.42, 0.74, 0, 0.36, 0.44, 0.8), P(GE.box, GRAU, 2.42, 0.97, 0, 0.4, 0.05, 0.84), P(GE.perle, DUNKEL, 3.0, 0.55, 0, 0.09), P(GE.cylLo, GRAU, 2.75, 0.4, 0, 0.035, 0.6, 0.035), P(GE.cylLo, INK, 2.75, 0.12, 0, 0.12, 0.07, 0.12, HI), P(GE.box, '#ffffff', -2.215, 0.68, 0, 0.03, 0.14, 0.46));
  wheels(parts, [[0, 0.84], [0, -0.84]], 0.36, 0.22);
  return add(build(parts), x, z, { v: 14, ry, cols: [cBox(2.2, 1.05, 1.05, 0, 1.45), cBox(0.3, 0.2, 1.0, 0, 0.2)] });
}
const IMBISS = extrudeXY([[-1.9, 0.44], [1.95, 0.44], [2.04, 0.7], [1.98, 1.06], [1.62, 1.24], [1.2, 2.16], [0.98, 2.36], [0.7, 2.42], [-1.72, 2.42], [-1.9, 2.26]]);
function foodTruck(x, z, ry = 0) {   // Imbisswagen (vorne = +x): Klappe mit Markise, jemand am Tresen, Leckerei auf dem Dach
  const c = pick(['#ffd23f', '#ff7ac6', '#2fd3b9', '#ff8a3d']), d = shade(c, 0.8), a = c === '#ff7ac6' || c === '#ff8a3d' ? '#4f8bff' : '#ff5a4e', art = lpick([0, 1, 2]), G = '#8fcdf0', parts = [gl(P(IMBISS, c, 0, 0, 0, 1, 1, 1.84), 0.6), P(GE.box, DUNKEL, 0, 0.4, 0, 3.7, 0.1, 1.6), gl(P(GE.box, G, 1.42, 1.71, 0, 0.8, 0.03, 1.5, ...auf(0.92, 0.42, 0))), P(GE.box, '#e3e7ee', 2.03, 0.5, 0, 0.12, 0.16, 1.86), P(GE.box, '#e3e7ee', -1.93, 0.5, 0, 0.1, 0.16, 1.8), P(GE.box, '#ffffff', 2.1, 0.5, 0, 0.02, 0.12, 0.44)];
  for (const q of [-1, 1]) parts.push(P(GE.box, '#ffffff', 0, 0.68, q * 0.925, 3.86, 0.14, 0.02), gl(P(GE.box, G, 0.92, 1.68, q * 0.925, 0.36, 0.6, 0.02)), leucht(P(GE.perle, LICHT, 2.02, 0.88, q * 0.66, 0.06, 0.13, 0.13)), P(GE.box, '#ff4136', -1.92, 0.8, q * 0.74, 0.04, 0.2, 0.16), P(GE.box, d, 1.52, 1.5, q * 1.02, 0.05, 0.22, 0.16), P(GE.cyl, '#2f3542', 1.12, 0.43, q * 0.918, 0.46, 0.02, 0.46, HI), P(GE.cyl, '#2f3542', -1.2, 0.43, q * 0.918, 0.46, 0.02, 0.46, HI));
  for (const y of [0.78, 0.88, 0.98]) parts.push(P(GE.box, DUNKEL, 2.03, y, 0, 0.03, 0.04, 0.8));
  parts.push(P(GE.box, '#ffffff', -0.62, 1.6, 0.922, 2.06, 0.98, 0.03), P(GE.box, '#2f2a3a', -0.62, 1.6, 0.932, 1.9, 0.84, 0.03), P(GE.box, '#ffffff', -0.62, 1.15, 1.08, 2.1, 0.07, 0.34), ...gruppe([...sitzer('#ffffff'), P(GE.cylLo, '#ffffff', 0, 0.79, 0, 0.14, 0.13, 0.14), P(GE.perle, '#ffffff', 0, 0.88, 0, 0.18, 0.1, 0.18)], -0.42, 1.16, 0.83),
    P(GE.cylLo, '#ff4136', -1.42, 1.3, 1.12, 0.05, 0.24, 0.05), P(GE.cylLo, GOLD, -1.28, 1.3, 1.12, 0.05, 0.24, 0.05), P(GE.box, '#ffffff', 0.18, 1.24, 1.1, 0.2, 0.12, 0.16), P(GE.box, INK, 0.63, 1.5, 0.935, 0.3, 0.56, 0.03));
  for (let i = 0; i < 4; i++) parts.push(zart(P(GE.box, i ? '#ffffff' : GOLD, 0.63, 1.7 - i * 0.12, 0.955, i ? 0.18 : 0.22, 0.035, 0.01)));   // Speisekarte
  for (let i = 0; i < 7; i++) { const f = i % 2 ? '#ffffff' : a, q = -0.62 + (i - 3) * 0.31; parts.push(P(GE.box, f, q, 2.13, 1.26, 0.31, 0.05, 0.76, 0.42), P(LAPPEN, f, q, 1.98, 1.61, 0.31, 0.3, 0.04)); }
  fenster(parts, -1.2, 1.72, -0.92, 0.8, 0.5, -1); { const g = []; schrift(g, ['WURST', 'BURGER', 'POMMES'][art], 0, 0, 0, 0.3, '#ffffff'); parts.push(...gruppe(g, -0.3, 0.9, -0.93, Math.PI)); }
  parts.push(P(GE.cylLo, GRAU, -1.62, 2.6, -0.55, 0.09, 0.42, 0.09), P(GE.cone, GRAU, -1.62, 2.88, -0.55, 0.17, 0.14, 0.17), P(GE.box, d, -0.45, 2.45, 0, 2.0, 0.08, 1.1)); const X = -0.45;
  if (art === 0) { for (const q of [-1, 1]) parts.push(P(GE.cap, '#e0a050', X, 2.7, q * 0.19, 0.46, 0.82, 0.42, 0, 0, HI)); parts.push(gl(P(GE.cap, '#c4472f', X, 2.86, 0, 0.32, 0.98, 0.32, 0, 0, HI))); for (let i = 0; i < 8; i++) parts.push(P(GE.box, GOLD, X - 0.7 + i * 0.2, 3.02, 0, 0.24, 0.05, 0.06, 0, i % 2 ? 0.7 : -0.7, 0)); }   // Hotdog
  else if (art === 1) { parts.push(P(GE.sockel, '#e0a050', X, 2.58, 0, 0.6, 0.2, 0.6), P(GE.cyl, '#7a4326', X, 2.75, 0, 0.62, 0.16, 0.62), P(GE.box, '#ffc23f', X, 2.85, 0, 0.94, 0.04, 0.94, 0, 0.5, 0), P(GE.wulst, '#5ccf3f', X, 2.9, 0, 0.66, 0.35, 0.66), P(GE.hemi, '#e8a95a', X, 2.94, 0, 0.6, 0.42, 0.6)); kreis(7, 0.34, (p, q, f, i) => parts.push(P(GE.blob, CREME, X + p * (i % 2 ? 1 : 0.5), 3.29 + (i % 2 ? 0 : 0.045), q * (i % 2 ? 1 : 0.5), 0.05, 0.03, 0.03, 0, f, 0))); }   // Burger
  else { parts.push(stripes(P(EIMER, '#ffffff', X, 2.72, 0, 0.42, 0.5, 0.42), '#ff4136', '#ffffff', 16)); for (let i = 0; i < 14; i++) { const f = i * 2.4, r = 0.07 + i * 0.019; parts.push(P(GE.box, i % 3 ? '#ffd86b' : '#f5c044', X + Math.cos(f) * r, 3.05 + (i % 4) * 0.06, Math.sin(f) * r, 0.09, 0.62, 0.09, Math.sin(f) * 0.28, f, -Math.cos(f) * 0.28)); } }   // Pommestüte
  wheels(parts, [[1.12, 0.78], [-1.2, 0.78], [1.12, -0.78], [-1.2, -0.78]], 0.39, 0.24);
  return add(build(parts), x, z, { v: 16, ry, cols: [cBox(1.5, 1.0, 0.95, -0.4, 1.4), cBox(0.55, 0.65, 0.9, 1.45, 1.05), cBox(1.5, 0.2, 0.9, 0, 0.2)] });
}
const SCHLOT = lathe([[0.1, 0], [0.1, 0.26], [0.22, 0.44], [0.23, 0.52], [0.15, 0.53], [0.08, 0.4], [0, 0.4]], 12), TONNE = extrudeXY([[-0.5, 0], [0.5, 0], [0.43, 0.13], [0.24, 0.24], [0, 0.28], [-0.24, 0.24], [-0.43, 0.13]]);
export function train(x, z, ry, drive) {   // Bimmelbahn (vorne = +x): Lok mit Kessel, Schornstein und Lokführer, offener Wagen mit Fahrgästen
  const c = pick(['#ff5a4e', '#4f8bff', '#2fd3b9', '#9b6bff']), dc = pick(['#ff7ac6', '#ffffff', '#2fd3b9']), d = shade(c, 0.78);
  const parts = [P(GE.box, DUNKEL, 0, 0.4, 0, 3.5, 0.12, 0.9), P(GE.box, c, 0.93, 0.56, 0, 1.76, 0.2, 1.26), gl(P(GE.cylHi, c, 1.2, 1.0, 0, 0.4, 1.12, 0.4, 0, 0, HI)), P(GE.cylHi, DUNKEL, 1.77, 1.0, 0, 0.35, 0.05, 0.35, 0, 0, HI), P(STERN, GOLD, 1.81, 1.0, 0, 0.23, 0.23, 0.04, 0, HI), P(SCHLOT, DUNKEL, 1.5, 1.36, 0), gl(P(GE.perle, GOLD, 1.02, 1.42, 0, 0.17, 0.15, 0.17)), leucht(P(GE.perle, LICHT, 1.76, 1.46, 0, 0.12)), P(GE.box, DUNKEL, 1.68, 1.42, 0, 0.12, 0.2, 0.2),
    P(GE.box, c, 0.31, 0.92, 0, 0.62, 0.56, 1.22), P(GE.box, d, 0.31, 1.2, 0, 0.68, 0.06, 1.3), P(TONNE, GOLD, 0.32, 1.98, 0, 1.5, 0.9, 1.0, 0, HI), P(GE.box, GOLD, 1.85, 0.32, 0, 0.08, 0.36, 1.16, 0, 0, 0.45), ...gruppe([...sitzer('#4f8bff'), P(GE.cylLo, '#2d3a66', 0, 0.74, 0, 0.17, 0.09, 0.17), P(GE.box, INK, 0, 0.71, 0.17, 0.2, 0.02, 0.12)], 0.3, 1.16, 0, HI),
    P(GE.box, GOLD, -1.02, 0.6, 0, 1.6, 0.24, 1.26), P(GE.box, '#8a5634', -1.02, 0.73, 0, 1.5, 0.04, 1.14), P(TONNE, dc, -1.02, 1.95, 0, 1.52, 0.75, 1.82, 0, HI), P(GE.box, DUNKEL, -0.08, 0.42, 0, 0.34, 0.07, 0.14)];
  for (const a of [0.78, 1.2, 1.62]) parts.push(P(GE.cylHi, GOLD, a, 1.0, 0, 0.415, 0.05, 0.415, 0, 0, HI));
  for (const [a, y, r] of [[1.46, 2.06, 0.13], [1.3, 2.28, 0.17], [1.06, 2.54, 0.22]]) parts.push(sway(zart(P(GE.perle, '#ffffff', a, y, LR(-0.05, 0.05), r), 0.012), 0.12));   // Dampf
  for (const q of [-1, 1]) { parts.push(P(GE.box, GOLD, 0.93, 0.56, q * 0.635, 1.76, 0.05, 0.02), P(GE.box, GRAU, 0.86, 0.31, q * 0.76, 1.0, 0.06, 0.04), P(GE.box, '#ffffff', -1.02, 0.86, q * 0.6, 1.56, 0.06, 0.05), P(STERN, '#ffffff', -1.02, 0.6, q * 0.64, 0.1, 0.1, 0.02));
    for (const a of [0.04, 0.6]) parts.push(P(GE.box, GOLD, a, 1.58, q * 0.56, 0.06, 0.82, 0.06)); for (const a of [-1.76, -1.02, -0.28]) parts.push(P(GE.box, '#ffffff', a, 1.36, q * 0.6, 0.05, 1.2, 0.05));
    for (let i = 0; i < 6; i++) parts.push(P(LAPPEN, i % 2 ? GOLD : dc === '#ffffff' ? '#ff5a4e' : dc, -1.77 + i * 0.3, 1.96, q * 0.76, 0.3, 0.26, 0.04)); }
  for (const a of [-1.5, -0.8]) { parts.push(P(GE.box, HOLZ, a, 0.9, 0, 0.36, 0.08, 1.1), P(GE.box, HOLZ, a - 0.2, 1.1, 0, 0.07, 0.42, 1.1)); for (const q of [-0.28, 0.28]) if (chance(0.6)) parts.push(...gruppe(sitzer(), a - 0.02, 0.94, q, HI)); }
  wheels(parts, [[1.32, 0.58], [0.42, 0.58], [1.32, -0.58], [0.42, -0.58]], 0.31, 0.14, '#2a2d36', GOLD); wheels(parts, [[-0.6, 0.56], [-1.44, 0.56], [-0.6, -0.56], [-1.44, -0.56]], 0.25, 0.12, '#2a2d36', GOLD);
  return add(build(parts), x, z, { v: 14, ry, cols: [cBox(1.85, 0.55, 0.7, 0, 0.55), cBox(0.5, 0.55, 0.65, 0.3, 1.6)], ...(drive ? { drive } : {}) });
}

// ---------- Fahrgeschäfte ----------
function pferd(hc, sattel) {   // Karussellpferd im Galopp, schaut nach +z, Körpermitte bei y = 0
  const m = lpick(['#8a5634', '#4a3426', '#ffe08a', '#ff9fd0']), p = [gl(P(GE.cap, hc, 0, 0, 0, 0.42, 0.5, 0.48, HI), 0.5), P(GE.frustLo, hc, 0, 0.32, 0.48, 0.15, 0.52, 0.17, 0.55), P(GE.rbox, hc, 0, 0.58, 0.72, 0.2, 0.22, 0.4, 0.5), P(GE.perle, shade(hc, 0.86), 0, 0.48, 0.88, 0.09, 0.085, 0.09), P(GE.perle, m, 0, -0.02, -0.6, 0.075, 0.24, 0.08, -0.5),
    P(GE.cyl, sattel, 0, 0.01, -0.02, 0.235, 0.36, 0.262, HI), P(GE.rbox, '#8a5634', 0, 0.27, -0.04, 0.26, 0.1, 0.36), P(GE.box, GOLD, 0, 0.02, 0.17, 0.48, 0.05, 0.03), P(GE.box, GOLD, 0, 0.02, -0.21, 0.48, 0.05, 0.03), P(GE.box, sattel, 0, 0.52, 0.8, 0.22, 0.2, 0.035, 0.5)];
  for (let i = 0; i < 4; i++) p.push(P(GE.box, m, 0, 0.7 - i * 0.14, 0.53 - i * 0.085, 0.07, 0.17, 0.15, 0.55));
  for (const s of [-1, 1]) { const v = s * 0.05; p.push(P(GE.cone, hc, s * 0.065, 0.74, 0.62, 0.045, 0.13, 0.04), P(GE.blob, INK, s * 0.1, 0.61, 0.76, 0.026), stab(GE.box, hc, [s * 0.12, -0.1, 0.36], [s * 0.13, -0.3 + v, 0.62], 0.1), stab(GE.box, hc, [s * 0.13, -0.3 + v, 0.62], [s * 0.13, -0.56 + v, 0.5], 0.08), P(GE.box, INK, s * 0.13, -0.59 + v, 0.49, 0.09, 0.07, 0.11),
    stab(GE.box, hc, [s * 0.12, -0.1, -0.36], [s * 0.13, -0.32, -0.54 - v], 0.11), stab(GE.box, hc, [s * 0.13, -0.32, -0.54 - v], [s * 0.13, -0.56, -0.72 - v], 0.08), P(GE.box, INK, s * 0.13, -0.59, -0.75 - v, 0.09, 0.07, 0.11)); }
  return p;
}
function carousel(x, z) {   // Karussell: drehende Scheibe mit acht Pferden + Dach mit Lichterkranz (fallen getrennt)
  const c = pick(['#ff5a4e', '#4f8bff', '#9b6bff', '#2fd3b9']), tempo = -0.55, parts = [P(GE.cylHi, '#d9b98a', 0, 0.09, 0, 4.4, 0.18, 4.4), P(GE.cylHi, '#c8a06c', 0, 0.21, 0, 4.36, 0.06, 4.36), spin(stripes(P(tube(4.2, 4.2, 0.34, 32), c, 0, 0.42, 0), c, CREME, 32)), spin(P(RING32, GOLD, 0, 0.59, 0, 4.2, 4.2, 4.2))];
  const boden = P(SCHEIBE, HOLZ, 0, 0.6, 0, 4.18, 1, 4.18); boden.paint = (a, b, q) => { const r = Math.hypot(a, q) / 4.18, s = sektor(a, q, 32); return r > 0.66 ? (s % 2 ? '#e0b27a' : '#d4a368') : r > 0.34 ? (s % 4 < 2 ? c : CREME) : GOLD; }; parts.push(spin(boden));
  parts.push(spin(stripes(P(tube(0.92, 0.98, 4.0, 16), c, 0, 2.6, 0), '#c4e9ff', c, 8))); for (const [y, r] of [[0.78, 1.1], [2.0, 1.02], [3.2, 1.0], [4.4, 1.12]]) parts.push(spin(P(GE.cyl, GOLD, 0, y, 0, r, 0.16, r)));
  kreis(8, 0.98, (a, b, f) => parts.push(spin(P(GE.box, GOLD, a, 2.6, b, 0.09, 3.7, 0.06, 0, f, 0)), spin(P(GE.blob, '#ffffff', a * 1.05, 3.2, b * 1.05, 0.09))));
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * 6.283, hx = Math.cos(a) * 3.2, hz = Math.sin(a) * 3.2, hc = pick(['#ffffff', '#ffd23f', '#ff7ac6', '#c98a52']), sattel = pick(BAL);
    parts.push(spin(P(GE.cylLo, GOLD, hx, 2.65, hz, 0.045, 4.1, 0.045)), ...gruppe([...pferd(hc, sattel), ...(chance(0.5) ? gruppe(sitzer(), 0, 0.3, -0.04) : [])], hx, 1.62 + (i % 2) * 0.4, hz, -a).map(t => hopp(t, i)));
  }
  const base = add(build(parts), x, z, { v: 30, turn: tempo, s: 5.2, cols: [cCyl(0.33, 4.4), cCyl(1.0, 3.6, 0, 1.6), cCyl(2.05, 0.9, 0, 2.65)] });
  const roof = [spin(stripes(P(DACH_K, '#ffffff', 0, 0, 0), c, '#ffffff', 16)), spin(stripes(P(tube(5.0, 5.0, 0.56, 32), c, 0, 0.04, 0), CREME, c, 16)), spin(P(RING32, GOLD, 0, 0.33, 0, 5.04, 5.04, 5.04)), spin(P(RING32, GOLD, 0, -0.24, 0, 5.04, 5.04, 5.04)), gl(P(GE.sph, GOLD, 0, 2.98, 0, 0.27)), P(GE.cyl, GOLD, 0, 2.72, 0, 0.42, 0.12, 0.42), P(GE.cylLo, DUNKEL, 0, 3.6, 0, 0.035, 1.1, 0.035), flagge(P(GE.box, '#ff5a4e', 0.36, 3.92, 0, 0.7, 0.4, 0.03))];
  kreis(16, 5.03, (a, b, f, i) => { const k = sektor(a, b, 16) % 2; roof.push(spin(k ? P(STERN, GOLD, a, 0.04, b, 0.2, 0.2, 0.05, 0, f, 0) : P(GE.cyl, '#c4e9ff', a, 0.04, b, 0.17, 0.05, 0.17, ...neig(f, HI)))); }, HI / 8);
  volant(roof, 32, 5.02, -0.24, 0.62, c, GOLD, spin); lichter(roof, 32, 5.07, 0.42, 0.1, spin);
  const top = add(build(roof), x, z, { y: 4.7, v: 18, turn: tempo, s: 5.2, cols: [cCone(1.4, 5.0, 0, 1.4), cCyl(0.15, 5.0, 0, 0.15)] });
  base.link = top.link = [base, top];
}
const DACH_K = lathe([[5.0, 0.3], [3.7, 0.72], [2.3, 1.42], [1.1, 2.2], [0.3, 2.8]], 32);
const KORB = lathe([[0.3, -1.36], [0.52, -1.26], [0.64, -0.98], [0.66, -0.72], [0.57, -0.72], [0.5, -1.02], [0, -1.1]], 14);
function ferris(x, z) {   // Riesenrad: dreht sich langsam, Gondeln bleiben aufrecht. Hoch und schmal, kippt um
  const R0 = 6.5, hy = 8, dreh = t => spinZ(t, hy), parts = [P(GE.box, '#8a93a5', 0, 0.12, 0, 10.5, 0.24, 3.8), P(GE.box, HOLZ, 0, 0.31, 0, 10.2, 0.16, 3.5), P(GE.box, GRAU, 0, 0.11, 2.1, 2.4, 0.22, 0.5), P(GE.cyl, DUNKEL, 0, hy, 0, 0.3, 3.1, 0.3, HI)];
  for (let i = 1; i < 16; i++) parts.push(zart(P(GE.box, '#a56d3d', -5.1 + i * 0.6375, 0.392, 0, 0.04, 0.01, 3.5)));
  for (const s of [-1, 1]) {
    for (const q of [-1, 1]) { parts.push(stab(GE.box, '#ffffff', [q * 4.6, 0.38, s * 1.5], [0, hy, s * 1.32], 0.26), P(GE.box, '#ff5a4e', q * 4.6, 0.5, s * 1.5, 0.6, 0.26, 0.5), stab(GE.box, '#e3e7ee', [q * 3.46, 2.28, s * 1.455], [-q * 2.0, 4.7, s * 1.4], 0.1)); }
    for (const y of [2.28, 4.7]) { const b = 4.6 * (hy - y) / (hy - 0.38); parts.push(P(GE.box, '#ffffff', 0, y, s * 1.44, b * 2, 0.16, 0.12)); }
    parts.push(P(GE.cyl, GOLD, 0, hy, s * 1.5, 0.42, 0.14, 0.42, HI), dreh(P(REIF, '#ff5a4e', 0, hy, s * 0.92, R0, R0, R0)), dreh(P(REIF2, '#ffffff', 0, hy, s * 0.92, R0 * 0.72, R0 * 0.72, R0 * 0.72)));
    for (let i = 0; i < 10; i++) { const a = i / 10 * 6.28319, b = a + 0.31416, r = R0 * 0.72, e = q => [Math.cos(q), Math.sin(q)], [c1, s1] = e(a), [c2, s2] = e(b);
      parts.push(dreh(P(GE.box, '#ffffff', c1 * R0 / 2, hy + s1 * R0 / 2, s * 0.92, R0, 0.09, 0.09, 0, 0, a)));
      for (const g of [a, a + 0.62832]) { const [c3, s3] = e(g); parts.push(dreh(stab(GE.box, '#ffc9c4', [c3 * r, hy + s3 * r, s * 0.92], [c2 * R0, hy + s2 * R0, s * 0.92], 0.055))); } }
    for (let i = 0; i < 40; i++) { const a = i / 40 * 6.28319; parts.push(funkel(leucht(P(GE.blob, i % 2 ? LICHT : '#ffffff', Math.cos(a) * R0, hy + Math.sin(a) * R0, s * 1.1, 0.12)), hy, i)); }
    const n = P(SCHEIBE, GOLD, 0, hy, s * 1.06, 1.5, 1, 1.5, s * HI); n.paint = (a, b) => { const r = Math.hypot(a, b - hy) / 1.5, k = sektor(a, b - hy, 32); return r < 0.34 ? '#ffffff' : r < 0.68 ? (k % 4 < 2 ? '#ff5a4e' : GOLD) : (k % 4 < 2 ? GOLD : '#4f8bff'); }; parts.push(dreh(n), dreh(P(GE.cylHi, DUNKEL, 0, hy, s * 1.0, 1.56, 0.1, 1.56, HI)));
    for (const q of [-1, 1]) { for (let i = 0; i < 4; i++) parts.push(P(GE.box, '#ffffff', q * (1.5 + i * 1.18), 0.82, s * 1.72, 0.07, 0.9, 0.07)); for (const y of [0.85, 1.22]) parts.push(P(GE.box, y > 1 ? '#ff5a4e' : '#ffffff', q * 3.27, y, s * 1.72, 3.6, 0.07, 0.07)); }   // Geländer
  }
  for (let i = 0; i < 10; i++) { const a = i / 10 * 6.28319, gx = Math.cos(a) * R0, gy = Math.sin(a) * R0, X = gx, Y = hy + gy, c = pick(BAL), h = c === GOLD ? '#ff5a4e' : GOLD, g = [gl(P(KORB, c, X, Y, 0, 1, 1, 1.12)), P(RING14, '#ffffff', X, Y - 0.72, 0, 0.62, 0.62, 0.7), P(GE.cylLo, h, X, Y - 1.02, 0, 0.66, 0.1, 0.74)], d = P(tube(0.07, 0.82, 0.36, 12), c, X, Y + 0.02, 0);
    stripes(d, c, '#ffffff', 12); g.push(d, P(GE.blob, h, X, Y + 0.24, 0, 0.09)); for (const s of [-1, 1]) g.push(P(GE.box, '#ffffff', X + s * 0.56, Y - 0.42, 0, 0.05, 0.62, 0.05));
    if (chance(0.75)) g.push(...gruppe(sitzer(), X - 0.2, Y - 1.1, 0.06, LR(-0.4, 0.4))); if (chance(0.6)) g.push(...gruppe(sitzer(), X + 0.2, Y - 1.1, -0.04, LR(-0.4, 0.4)));
    parts.push(dreh(P(GE.cylLo, DUNKEL, gx, Y, 0, 0.06, 2.0, 0.06, HI)), ...g.map(t => gondel(t, gx, gy))); }
  return add(build(parts), x, z, { v: 70, fade: true, turn: 0.17, cols: [cBox(5.25, 0.2, 1.9, 0, 0.2), cBox(1.4, hy / 2, 1.5, 0, hy / 2), cCyl(1.0, R0 + 0.6, 0, hy, 0, Math.PI / 2)] });
}
const DACH_S = lathe([[3.62, 0], [2.5, 0.28], [1.4, 0.72], [0.5, 1.22], [0.18, 1.5]], 32);
function swings(x, z) {   // Kettenkarussell: Dach und Sitze drehen sich, die Ketten hängen schräg nach außen
  const c = pick(['#4f8bff', '#ff5a4e', '#9b6bff', '#2fd3b9']), h = c === '#ff5a4e' ? '#4f8bff' : '#ff5a4e', parts = [P(GE.cylHi, '#c3cad6', 0, 0.1, 0, 3.2, 0.2, 3.2), stripes(P(tube(2.95, 2.95, 0.2, 32), c, 0, 0.3, 0), c, '#ffffff', 16), stripes(P(tube(0.5, 0.62, 6.9, 16), c, 0, 3.85, 0), c, '#ffffff', 8), P(GE.cyl, DUNKEL, 0, 0.55, 0, 0.9, 0.3, 0.9), P(GE.perle, GOLD, 0, 10.62, 0, 0.3)];
  const boden = P(SCHEIBE, CREME, 0, 0.41, 0, 2.93, 1, 2.93); boden.paint = (a, b, q) => { const r = Math.hypot(a, q) / 2.93, s = sektor(a, q, 32); return r > 0.66 ? (s % 2 ? '#e9dcc2' : '#f6ecd6') : r > 0.34 ? (s % 4 < 2 ? c : '#ffffff') : GOLD; }; parts.push(boden);
  for (const [y, r] of [[1.0, 0.74], [2.6, 0.68], [4.4, 0.66], [6.2, 0.64]]) parts.push(P(GE.cyl, GOLD, 0, y, 0, r, 0.14, r));
  kreis(14, 3.06, (a, b, f, i) => { if (i) parts.push(P(GE.box, '#ffffff', a, 0.72, b, 0.07, 0.9, 0.07, 0, f, 0)); }); parts.push(P(GELAENDER, h, 0, 1.15, 0, 3.06, 3.06, 3.06), P(GELAENDER, '#ffffff', 0, 0.78, 0, 3.06, 3.06, 3.06));
  parts.push(spin(stripes(P(tube(1.7, 0.62, 1.4, 16), c, 0, 7.9, 0), '#ffffff', c, 16)), spin(stripes(P(tube(3.6, 3.6, 0.5, 32), c, 0, 8.72, 0), CREME, c, 16)), spin(P(RING32, GOLD, 0, 8.97, 0, 3.64, 3.64, 3.64)), spin(P(RING32, GOLD, 0, 8.47, 0, 3.64, 3.64, 3.64)), spin(stripes(P(DACH_S, c, 0, 8.97, 0), c, '#ffffff', 16)), P(GE.cylLo, DUNKEL, 0, 11.1, 0, 0.03, 0.9, 0.03), flagge(P(GE.box, h, 0.3, 11.35, 0, 0.58, 0.34, 0.03)));
  volant(parts, 24, 3.62, 8.47, 0.5, c, GOLD, spin); lichter(parts, 24, 3.67, 9.06, 0.09, spin);
  const x0 = 3.35, y0 = 8.5, x1 = 4.6, y1 = 5.42;
  for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283, rx = Math.cos(a), rz = Math.sin(a), sc = pick(BAL), g = [P(GE.box, sc, 0, 0, 0, 0.56, 0.08, 0.5), P(GE.box, sc, 0, 0.26, -0.23, 0.56, 0.44, 0.06), P(GE.box, GOLD, 0, 0.27, 0.24, 0.5, 0.05, 0.05)];   // Sitz schaut in Fahrtrichtung
    if (chance(0.8)) g.push(...gruppe(sitzer(), 0, 0.05, -0.04)); parts.push(...gruppe(g, rx * x1, y1 - 0.2, rz * x1, Math.PI - a).map(t => spin(t)));
    for (const s of [-0.26, 0.26]) parts.push(spin(zart(stab(GE.box, '#4d5566', [rx * (x0 + s * 0.5), y0, rz * (x0 + s * 0.5)], [rx * (x1 + s), y1 + 0.25, rz * (x1 + s)], 0.035)))); }
  return add(build(parts), x, z, { v: 32, turn: 0.95, s: 5.2, cols: [cCyl(0.2, 3.2), cCyl(4.3, 0.5, 0, 4.5), cCyl(0.9, 3.6, 0, 9.3)] });
}
const GELAENDER = new THREE.TorusGeometry(1, 0.013, 4, 40, 6.28319 - 0.9).rotateX(HI).rotateY(-HI - 0.45);   // Ring mit Lücke vorn (+z) als Eingang
function bumperHall(x, z) {   // Autoscooter: Dachrahmen mit Lichtern und Stromgitter, darunter fahren die Wagen
  flat(14, 10, x, z, 0.015, PLATTE, 3);
  const c = pick(['#ff5a4e', '#4f8bff', '#9b6bff']), h = c === '#ff5a4e' ? '#4f8bff' : '#ff5a4e', parts = [];
  for (const s of [-1, 1]) { parts.push(P(GE.box, c, 0, 4.45, s * 4.85, 15, 0.5, 1.3), P(GE.box, c, s * 6.85, 4.45, 0, 1.3, 0.5, 8.4), P(GE.box, GOLD, 0, 4.73, s * 5.42, 15.2, 0.12, 0.22), P(GE.box, GOLD, s * 7.52, 4.73, 0, 0.22, 0.12, 10.7), P(GE.box, GOLD, 0, 4.73, s * 4.24, 12.6, 0.1, 0.14), P(GE.box, GOLD, s * 6.24, 4.73, 0, 0.14, 0.1, 8.4),
      P(GE.box, '#ffffff', 0, 0.12, s * 5.05, 14.2, 0.24, 0.2), P(GE.box, h, 0, 0.27, s * 5.05, 14.2, 0.08, 0.24), P(GE.box, '#ffffff', s * 7.05, 0.12, 0, 0.2, 0.24, 9.9), P(GE.box, h, s * 7.05, 0.27, 0, 0.24, 0.08, 9.9));
    for (let i = 0; i < 15; i++) if (i % 2) parts.push(P(GE.box, '#ffffff', -7 + i, 4.45, s * 5.505, 0.96, 0.42, 0.03), P(GE.box, '#ffffff', -7 + i, 4.71, s * 4.83, 0.96, 0.03, 0.96)); for (let i = 0; i < 8; i++) if (i % 2) parts.push(P(GE.box, '#ffffff', s * 6.86, 4.71, -3.68 + i * 1.05, 0.96, 0.03, 0.96), P(GE.box, '#ffffff', s * 7.505, 4.45, -3.68 + i * 1.05, 0.03, 0.42, 0.96)); }
  for (const [px, pz] of [[-7, -5], [7, -5], [-7, 5], [7, 5]]) parts.push(P(GE.cyl, '#e3e7ee', px, 2.1, pz, 0.17, 4.2, 0.17), P(GE.box, h, px, 0.25, pz, 0.62, 0.5, 0.62), P(GE.box, GOLD, px, 0.53, pz, 0.5, 0.08, 0.5), P(GE.cyl, GOLD, px, 4.05, pz, 0.3, 0.2, 0.3), P(GE.cyl, h, px, 1.4, pz, 0.18, 0.4, 0.18), P(GE.cyl, h, px, 2.4, pz, 0.18, 0.4, 0.18));
  for (let i = 1; i < 9; i++) parts.push(zart(P(GE.box, '#8a93a5', 0, 4.3, -4.2 + i * 0.933, 12.4, 0.05, 0.05), 0.006)); for (let i = 1; i < 13; i++) parts.push(zart(P(GE.box, '#8a93a5', -6.2 + i * 0.954, 4.34, 0, 0.05, 0.05, 8.4), 0.006));   // Stromgitter
  const L = []; for (let i = 0; i < 12; i++) L.push(pick(['#ffd23f', '#ffffff', '#ff7ac6']));
  for (let i = 0; i < 24; i++) for (const s of [-1, 1]) parts.push(blink(leucht(P(GE.perle, L[i % 12], -7.2 + i * 0.626, 4.12, s * 5.5, 0.11)), i));
  { const g = []; tafel(g, 'SCOOTER', 0, 5.5, 5.12, 6.2, 1.0, h, '#ffffff'); for (const s of [-1, 1]) g.push(P(STERN, GOLD, s * 3.75, 5.45, 5.1, 0.5, 0.5, 0.14), P(GE.box, DUNKEL, s * 2.4, 4.85, 4.95, 0.12, 0.7, 0.12)); parts.push(...g); }
  add(build(parts), x, z, { v: 36, fade: true, boden: [7, 5], cols: [cBox(7.5, 0.35, 5.5, 0, 4.5), cCyl(2.1, 0.2, -7, 2.1, -5), cCyl(2.1, 0.2, 7, 2.1, -5), cCyl(2.1, 0.2, -7, 2.1, 5), cCyl(2.1, 0.2, 7, 2.1, 5)] });
  for (const [ox, oz] of [[-4.5, -2.5], [0, -3], [4.5, -2], [-3, 2.5], [2, 2.5], [5.5, 3]]) bumperCar(x + ox, z + oz, undefined, { scoot: { x, z, hx: 5.7, hz: 3.8, sp: LR(1.7, 2.6), v: 0, k: 0, t: LR(0, 1) } });
}
const ZELT = lathe([[6.8, 0], [6.76, 0.14], [5.4, 0.74], [3.9, 1.58], [2.4, 2.62], [1.1, 3.72], [0.32, 4.4]], 32);
const wimpelkette = (parts, a, b, n, i0 = 0, k = 0.012) => { const [x0, y0, z0] = a, [x1, y1, z1] = b, ry = -Math.atan2(z1 - z0, x1 - x0); parts.push(sway(zart(stab(GE.box, '#ffffff', a, b, 0.025)), k)); for (let i = 0; i < n; i++) { const t = (i + 0.6) / n; parts.push(sway(P(WIMPEL, BAL[(i + i0) % 6], x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, z0 + (z1 - z0) * t, 0.26, 0.3, 0.03, 0, ry, 0), k)); } };
function circus(x, z) {   // Zirkuszelt: Wand mit Eingang und Dach mit Wimpeln fallen getrennt
  const rot = '#ff4136', wall = [stripes(P(tube(6.2, 6.2, 3.6, 32), '#ffffff', 0, 1.8, 0), rot, '#ffffff', 16), P(tube(6.27, 6.27, 0.28, 32), '#8a5634', 0, 0.14, 0), P(GE.box, '#2a1f3a', 0, 1.4, 6.08, 2.5, 2.8, 0.3)];
  kreis(16, 6.2, (a, b, f, i) => { if (i) wall.push(P(GE.cylLo, GOLD, a, 1.8, b, 0.06, 3.6, 0.06)); if (Math.abs(Math.sin(f / 2)) > 0.25) wall.push(zart(stab(GE.box, '#d9c08a', [Math.sin(f) * 6.7, 3.55, Math.cos(f) * 6.7], [Math.sin(f) * 7.4, 0.05, Math.cos(f) * 7.4], 0.04), 0.01), P(GE.box, '#8a5634', Math.sin(f) * 7.42, 0.12, Math.cos(f) * 7.42, 0.1, 0.3, 0.1, 0, f, 0)); });   // Stangen, Abspannseile mit Heringen
  for (const s of [-1, 1]) { for (let i = 0; i < 4; i++) wall.push(P(GE.cylLo, i % 2 ? '#d92b1f' : '#b8231a', s * (1.12 - i * 0.17), 1.4 + i * 0.03, 6.32 - i * 0.02, 0.1, 2.75 - i * 0.05, 0.09, 0, 0, s * i * 0.05)); wall.push(P(GE.box, GOLD, s * 0.98, 1.25, 6.4, 0.62, 0.1, 0.12, 0, 0, s * 0.1), P(GE.cylLo, '#ffffff', s * 1.7, 1.75, 7.05, 0.1, 3.5, 0.1), P(GE.cylLo, rot, s * 1.7, 0.9, 7.05, 0.105, 0.45, 0.105), P(GE.cylLo, rot, s * 1.7, 1.9, 7.05, 0.105, 0.45, 0.105), P(GE.cylLo, GOLD, s * 1.7, 0.08, 7.05, 0.22, 0.16, 0.22)); }
  for (let i = 0; i < 5; i++) wall.push(P(LAPPEN, i % 2 ? GOLD : rot, -1.04 + i * 0.52, 2.86, 6.36, 0.52, 0.8, 0.06)); tafel(wall, 'ZIRKUS', 0, 3.3, 7.12, 3.3, 0.8, rot, CREME);
  const w = add(build(wall), x, z, { v: 36, fade: true, cols: [cCyl(1.8, 6.2)] });
  const roof = [stripes(P(ZELT, '#ffffff', 0, 0, 0), rot, '#ffffff', 16), P(GE.cylLo, DUNKEL, 0, 5.0, 0, 0.05, 1.7, 0.05), flagge(P(GE.box, GOLD, 0.52, 5.5, 0, 1.0, 0.55, 0.03)), gl(P(GE.sph, GOLD, 0, 4.42, 0, 0.36, 0.26, 0.36)), P(GE.perle, GOLD, 0, 5.9, 0, 0.09)];
  volant(roof, 32, 6.8, 0.04, 0.7, GOLD, rot); lichter(roof, 32, 6.84, 0.12, 0.1);
  for (let i = 0; i < 8; i++) { const f = (i * 2 + 1.5) / 16 * 6.28319, n = [Math.cos(f) * 0.484, 0.875, Math.sin(f) * 0.484], r = 4.66, y = 1.17; roof.push(P(STERN, GOLD, Math.cos(f) * r + n[0] * 0.03, y + 0.03, Math.sin(f) * r + n[2] * 0.03, 0.42, 0.42, 0.05, ...neig(HI - f, -1.065))); }
  for (let i = 0; i < 4; i++) { const f = i * HI + HI / 2, a = Math.cos(f) * 2.3, b = Math.sin(f) * 2.3; roof.push(P(GE.cylLo, DUNKEL, a, 3.15, b, 0.04, 1.1, 0.04), flagge(P(GE.box, i % 2 ? '#4f8bff' : GOLD, a + 0.3, 3.5, b, 0.56, 0.32, 0.03), a), P(GE.blob, GOLD, a, 3.74, b, 0.07)); wimpelkette(roof, [0, 5.05, 0], [Math.cos(f - HI / 2) * 6.6, 0.45, Math.sin(f - HI / 2) * 6.6], 9, i); }
  const r = add(build(roof), x, z, { y: 3.6, v: 28, fade: true, cols: [cCone(2.2, 6.8, 0, 2.2)] });
  w.link = r.link = [w, r];
}
const FLEDERMAUS = extrudeXY([[0, 0.12], [0.1, 0.22], [0.14, 0.1], [0.42, 0.3], [0.95, 0.12], [0.72, 0.02], [0.6, -0.16], [0.4, -0.06], [0.2, -0.2], [0, -0.1], [-0.2, -0.2], [-0.4, -0.06], [-0.6, -0.16], [-0.72, 0.02], [-0.95, 0.12], [-0.42, 0.3], [-0.14, 0.1], [-0.1, 0.22]]);
const KOPF = extrudeXY(Array.from({ length: 13 }, (_, i) => [Math.cos(i / 12 * Math.PI), Math.pow(Math.sin(i / 12 * Math.PI), 0.7)]));
// Fassade der Geisterbahn: ein Monster, dessen Maul die Einfahrt ist (etage 0: Maul, 1: Augen, 'dach': Fledermäuse)
function monster(etage, parts, w, d, fh) {
  const g = '#4fbf6a', g2 = shade(g, 0.8), z = d / 2 + 0.1;
  if (etage === 0) { parts.push(P(GE.box, g, 0, 1.68, z, 5.4, 3.36, 0.14), P(GE.box, '#8f2438', 0, 1.32, z + 0.05, 4.1, 2.64, 0.14), P(GE.box, '#120c1c', 0, 1.16, z + 0.08, 3.6, 2.32, 0.14));
    for (let i = 0; i < 7; i++) parts.push(P(GE.cone, '#fffbe6', -1.62 + i * 0.54, 2.3, z + 0.2, 0.25, 0.5 + (i % 2 ? 0 : 0.26), 0.14, Math.PI)); for (const a of [-1.62, -1.12, 1.12, 1.62]) parts.push(P(GE.cone, '#fffbe6', a, 0.27, z + 0.2, 0.22, 0.52, 0.13));
    for (const s of [-1, 1]) { parts.push(P(GE.box, GRAU, s * 0.45, 0.07, z + 1.35, 0.08, 0.1, 2.5), P(GE.cylLo, DUNKEL, s * 3.1, 1.5, z + 0.2, 0.05, 0.6, 0.05, 0.35), leucht(P(GE.cone, '#ff9a3d', s * 3.1, 2.02, z + 0.36, 0.17, 0.5, 0.17)), blink(leucht(P(GE.cone, '#ffe14d', s * 3.1, 1.95, z + 0.4, 0.1, 0.32, 0.12)), s + 1), P(GE.box, '#8a5634', s * w * 0.38, 1.6, z + 0.03, 1.5, 0.22, 0.08, 0, 0, s * 0.3), P(GE.box, '#8a5634', s * w * 0.38, 1.7, z + 0.05, 1.5, 0.22, 0.08, 0, 0, -s * 0.22)); }
    for (let i = 0; i < 5; i++) parts.push(P(GE.box, '#6b4a2e', 0, 0.04, z + 0.45 + i * 0.45, 1.3, 0.08, 0.14));
    parts.push(P(GE.rbox, '#9b6bff', 0, 0.5, z + 1.35, 1.25, 0.6, 1.5), P(GE.box, GOLD, 0, 0.55, z + 2.11, 0.9, 0.08, 0.04), P(GE.rbox, '#7a4fd8', 0, 0.92, z + 0.74, 1.2, 0.7, 0.18), P(GE.perle, '#ffffff', 0, 0.66, z + 2.1, 0.2, 0.2, 0.1), P(GE.blob, INK, 0.07, 0.68, z + 2.2, 0.05), P(GE.blob, INK, -0.07, 0.68, z + 2.2, 0.05), ...gruppe(sitzer(), -0.28, 0.74, z + 1.05), ...gruppe(sitzer(), 0.28, 0.74, z + 1.05)); }   // Schienen und Wagen
  else if (etage === 1) { parts.push(P(KOPF, g, 0, 0, z, 2.7, 3.1, 0.14));
    for (const s of [-1, 1]) parts.push(leucht(P(GE.sph, '#fff9c4', s * 1.05, 1.3, z + 0.12, 0.66, 0.72, 0.22)), P(GE.perle, '#ff4136', s * 0.95, 1.22, z + 0.3, 0.28, 0.3, 0.09), P(GE.perle, INK, s * 0.93, 1.2, z + 0.37, 0.1, 0.2, 0.05), P(GE.box, g2, s * 1.1, 2.08, z + 0.2, 1.5, 0.26, 0.2, 0, 0, s * 0.35), P(GE.perle, g2, s * 0.24, 0.42, z + 0.1, 0.13, 0.1, 0.08), P(GE.cone, '#fffbe6', s * 1.9, 2.75, z, 0.3, 1.1, 0.2, 0, 0, -s * 0.45), P(GE.box, '#8a5634', s * w * 0.38, 1.6, z + 0.03, 1.5, 0.22, 0.08, 0, 0, -s * 0.28));
    tafel(parts, 'GEISTERBAHN', 0, -0.02, z + 0.24, 4.9, 0.72, '#2a1f3a', '#ff9a3d', '#9b6bff'); for (const [a, l] of [[-2.1, 0.5], [-1.5, 0.3], [-0.6, 0.42], [0.5, 0.3], [1.2, 0.55], [2.0, 0.36]]) parts.push(P(GE.perle, '#8ee05a', a, -0.42 - l * 0.3, z + 0.27, 0.09, l * 0.6, 0.06)); }
  else for (const [a, y, b, s] of [[-2.6, fh + 0.7, 2.4, 1.1], [1.9, fh + 1.2, 0.4, 0.9], [3.3, fh + 0.2, -2.2, 1]]) parts.push(sway(P(FLEDERMAUS, INK, a, y, b, s, s, 0.08, -0.7, 0.3), 0.06));
}
function haunted(x, z) {   // Geisterbahn
  building(x, z - 1.5, R(11, 12.5), R(8.5, 9.5), 2, { fh: 3.4, wall: '#5b4a7a', roof: 'pitched', roofCol: '#3a2a4a', band: '#2a1f3a', trim: '#46386a', door: false, awning: false, rh: 0.5, chimney: false, extra: monster });
  for (let i = 0; i < 4; i++) { const p = freeSpot(x, z, 9, 0.5); if (!p) continue;   // Kürbislaternen
    const k = P(GE.kuerbis, '#ff8a3d', 0, 0.32, 0, 0.42, 0.34, 0.42), parts = [k, P(GE.cylLo, '#3f8f3a', 0.02, 0.66, 0, 0.045, 0.2, 0.045, 0, 0, -0.3), leucht(P(GE.prism, '#ffe14d', 0, 0.255, 0.39, 0.08, 0.085, 0.05))]; k.paint = kuerbisRippe;
    for (const s of [-1, 1]) parts.push(leucht(P(GE.prism, '#ffe14d', s * 0.15, 0.345, 0.37, 0.15, 0.13, 0.05, -0.15, s * 0.3)), leucht(P(GE.box, '#ffe14d', s * 0.1, 0.18, 0.375, 0.13, 0.06, 0.05, 0.2, s * 0.25, s * 0.3))); parts.push(leucht(P(GE.box, '#ffe14d', 0, 0.165, 0.385, 0.12, 0.06, 0.05, 0.2)));
    add(build(parts), p[0], p[1], { v: 1, ry: R(-0.6, 0.6), cols: [cBall(0.34)] }); }
  for (let i = 0; i < 5; i++) ghost(x + R(-8, 8), z + R(5, 9));
}
const DACH_P = lathe([[4.4, 0], [3.3, 0.42], [2.1, 1.0], [0.9, 1.65], [0.2, 2.05]], 16);
function bandstand(x, z) {   // Musikpavillon auf dem Festplatz: Stufen, Geländer, Säulen, eine kleine Kapelle spielt
  const b = '#4f8bff', parts = [P(tube(3.8, 3.95, 0.5, 8), '#e6dcc8', 0, 0.25, 0, 1, 1, 1, 0, HI / 4), P(tube(3.6, 3.7, 0.3, 8), '#ffffff', 0, 0.62, 0, 1, 1, 1, 0, HI / 4), P(tube(3.5, 3.5, 0.06, 8), HOLZ, 0, 0.79, 0, 1, 1, 1, 0, HI / 4), stripes(P(DACH_P, '#ffffff', 0, 3.42, 0), b, '#ffffff', 8), P(tube(4.42, 4.42, 0.3, 16), GOLD, 0, 3.3, 0), P(tube(4.0, 4.0, 0.06, 16), '#e9dcc2', 0, 3.13, 0), gl(P(GE.sph, GOLD, 0, 5.62, 0, 0.26)), P(STERN, GOLD, 0, 6.12, 0, 0.3, 0.3, 0.08), P(GE.cylLo, GOLD, 0, 5.85, 0, 0.04, 0.3, 0.04)];
  for (let i = 0; i < 3; i++) parts.push(P(GE.box, i % 2 ? '#e6dcc8' : '#f4ecda', 0, 0.12 + i * 0.22, 4.4 - i * 0.28, 1.9, 0.24, 0.42));
  for (let i = 0; i < 8; i++) { const a = (i + 0.5) / 8 * 6.283, px = Math.cos(a) * 3.3, pz = Math.sin(a) * 3.3, e = (i + 1.5) / 8 * 6.283, qx = Math.cos(e) * 3.3, qz = Math.sin(e) * 3.3; parts.push(P(GE.cylLo, '#ffffff', px, 2.0, pz, 0.09, 2.4, 0.09), P(GE.cylLo, GOLD, px, 0.88, pz, 0.17, 0.16, 0.17), P(GE.cylLo, GOLD, px, 3.02, pz, 0.17, 0.14, 0.17));
    if (i === 1) continue;   // vorn ist der Eingang
    parts.push(stab(GE.box, b, [px, 1.5, pz], [qx, 1.5, qz], 0.08), stab(GE.box, '#ffffff', [px, 0.98, pz], [qx, 0.98, qz], 0.06)); for (let k = 1; k < 6; k++) parts.push(P(GE.box, '#ffffff', px + (qx - px) * k / 6, 1.24, pz + (qz - pz) * k / 6, 0.05, 0.5, 0.05, 0, -a, 0)); }
  volant(parts, 24, 4.42, 3.18, 0.5, b, '#ffffff'); lichter(parts, 24, 4.46, 3.36, 0.085);
  [[-1.5, 1.6, 0.5], [1.5, 1.6, -0.5], [0, 0.4, 0]].forEach(([a, q, f], i) => { const g = [...sitzer('#ff5a4e'), P(GE.cylLo, '#ff5a4e', 0, 0.76, 0, 0.16, 0.1, 0.16), P(GE.box, GOLD, 0, 0.72, 0, 0.36, 0.03, 0.36), P(GE.box, HOLZ, 0, -0.05, 0, 0.42, 0.08, 0.42), P(GE.box, '#8a5634', 0, -0.25, 0, 0.3, 0.36, 0.3)];
    if (i === 0) g.push(gl(P(GLOCKE, GOLD, 0.28, 0.98, 0.1, 0.3, 0.42, 0.3, Math.PI)), P(GE.wulst, GOLD, 0.2, 0.3, 0.22, 0.24, 0.35, 0.24, HI)); else if (i === 1) g.push(gl(P(GE.cone, GOLD, 0, 0.44, 0.62, 0.17, 0.3, 0.17, -HI)), P(GE.cylLo, GOLD, 0, 0.44, 0.36, 0.035, 0.5, 0.035, HI)); else g.push(stripes(P(GE.cyl, '#ffffff', 0, 0.24, 0.46, 0.36, 0.44, 0.36), b, '#ffffff', 8), P(GE.cyl, CREME, 0, 0.47, 0.46, 0.35, 0.03, 0.35), P(GE.cylLo, HOLZ, 0.14, 0.52, 0.4, 0.018, 0.4, 0.018, HI, 0, 0.4), P(GE.cylLo, HOLZ, -0.14, 0.52, 0.4, 0.018, 0.4, 0.018, HI, 0, -0.4));
    parts.push(...gruppe(g, a, 1.22, q, f)); });
  return add(build(parts), x, z, { v: 24, s: 5.2, cols: [cCyl(0.4, 3.9), cCone(1.2, 4.4, 0, 4.6), cCyl(0.15, 4.4, 0, 3.3), cCyl(1.25, 0.12, 3.0, 2.05, 1.2), cCyl(1.25, 0.12, -3.0, 2.05, -1.2)] });
}
function festHall(x, z) {   // Festzelt: Zeltwand mit Bogenfenstern + Streifendach mit Fahnen (fallen getrennt)
  const w = 16, d = 10, h = 3.5, c = pick(['#4f8bff', '#2fd3b9', '#ff5a4e']), parts = [P(GE.box, '#ffffff', 0, h / 2, 0, w, h, d), P(GE.box, '#8a5634', 0, 0.14, 0, w + 0.14, 0.28, d + 0.14)];
  const bogenF = (a, z0, s, seite) => { const g = [P(GE.box, '#c3cad6', 0, 1.6, 0, 0.66, 1.3, 0.05), P(GE.cyl, '#c3cad6', 0, 2.25, 0, 0.33, 0.05, 0.33, HI), P(GE.box, '#bfe6ff', 0, 1.6, 0.02, 0.54, 1.24, 0.05), P(GE.cyl, '#bfe6ff', 0, 2.22, 0.02, 0.27, 0.05, 0.27, HI), zart(P(GE.box, '#ffffff', 0, 1.75, 0.05, 0.05, 1.5, 0.02)), zart(P(GE.box, '#ffffff', 0, 1.9, 0.05, 0.54, 0.05, 0.02))]; parts.push(...gruppe(g, a, 0, z0, seite ? s * HI : s > 0 ? 0 : Math.PI)); };
  for (let i = 0; i < 10; i++) { const px = -w / 2 + 0.8 + i * 1.6; if (Math.abs(px) > 2) parts.push(P(GE.box, c, px, h / 2, d / 2 + 0.02, 0.8, h, 0.04)); parts.push(P(GE.box, c, px, h / 2, -d / 2 - 0.02, 0.8, h, 0.04)); if (i < 9) { bogenF(px + 0.8, -d / 2, -1); if (Math.abs(px + 0.8) > 2.4) bogenF(px + 0.8, d / 2, 1); } }
  for (const s of [-1, 1]) { for (let i = 0; i < 6; i++) { parts.push(P(GE.box, c, s * (w / 2 + 0.02), h / 2, -d / 2 + 0.8 + i * 1.6, 0.04, h, 0.8)); if (i < 5) bogenF(s * w / 2, -d / 2 + 1.6 + i * 1.6, s, true); }
    for (let i = 0; i < 3; i++) parts.push(P(GE.cylLo, i % 2 ? c : shade(c, 0.82), s * (1.46 - i * 0.2), 1.3, d / 2 + 0.2, 0.12, 2.6, 0.1, 0, 0, s * i * 0.05)); parts.push(P(GE.box, GOLD, s * 1.3, 1.2, d / 2 + 0.3, 0.66, 0.1, 0.1, 0, 0, s * 0.1), P(GE.cylLo, '#ffffff', s * 2.0, 1.6, d / 2 + 0.5, 0.09, 3.2, 0.09), P(GE.cylLo, GOLD, s * 2.0, 0.1, d / 2 + 0.5, 0.2, 0.2, 0.2));
    for (let i = 0; i < 7; i++) { const a = -w / 2 + 0.8 + i * 2.4; if (s > 0 && Math.abs(a) < 2.8) continue; parts.push(zart(stab(GE.box, '#d9c08a', [a, 3.45, s * 5.25], [a, 0.05, s * 6.1], 0.035), 0.01), P(GE.box, '#8a5634', a, 0.1, s * 6.12, 0.1, 0.26, 0.1)); } }
  parts.push(P(GE.box, '#2a1f3a', 0, 1.35, d / 2 + 0.05, 3.1, 2.7, 0.2)); tafel(parts, 'FESTZELT', 0, 3.12, d / 2 + 0.52, 3.9, 0.74, GOLD, INK, c);
  const body = add(build(parts), x, z, { v: Math.round(w * d * h / 10), fade: true, cols: [cBox(w / 2, h / 2, d / 2)] });
  const rh = 3.6, W2 = w / 2 + 0.3, D2 = d / 2 + 0.3, a = Math.atan2(rh, D2), L = Math.hypot(rh, D2), roof = [P(GE.prism, '#ffffff', 0, 0, 0, d + 0.6, rh, w + 0.6, 0, HI), P(GE.box, c, 0, rh + 0.03, 0, w + 0.8, 0.14, 0.34)];
  for (let i = 0; i < 11; i++) { const px = -W2 + (i + 0.5) * 2 * W2 / 11, f = i % 2 ? '#ffffff' : c; for (const s of [-1, 1]) { roof.push(P(GE.box, f, px, rh / 2 + 0.03, s * (D2 / 2 + 0.02), 2 * W2 / 11, 0.07, L + 0.06, s * a)); for (let k = 0; k < 2; k++) roof.push(P(LAPPEN, k ^ (i % 2) ? '#ffffff' : c, px + (k - 0.5) * W2 / 11, 0.03, s * (D2 + 0.03), W2 / 11, 0.56, 0.05)); } }
  for (const s of [-1, 1]) { roof.push(P(GE.cyl, c, s * (W2 + 0.02), 1.3, 0, 0.85, 0.06, 0.85, 0, 0, HI), P(STERN, GOLD, s * (W2 + 0.07), 1.3, 0, 0.62, 0.62, 0.06, 0, HI)); for (const q of [-1, 1]) roof.push(P(GE.box, c, s * (W2 + 0.02), rh / 2, q * D2 / 2, 0.08, 0.16, L, q * a)); for (let i = 0; i < 9; i++) roof.push(P(LAPPEN, i % 2 ? '#ffffff' : c, s * (W2 + 0.03), 0.03, -D2 + (i + 0.5) * 2 * D2 / 9, 2 * D2 / 9, 0.56, 0.05, 0, HI)); }
  for (const [px, f] of [[-w / 2 + 1, GOLD], [0, '#ffffff'], [w / 2 - 1, '#ff5a4e']]) roof.push(P(GE.cylLo, DUNKEL, px, rh + 0.8, 0, 0.045, 1.6, 0.045), P(GE.blob, GOLD, px, rh + 1.64, 0, 0.08), flagge(P(GE.box, f, px + 0.5, rh + 1.3, 0, 0.95, 0.5, 0.03), px));
  const top = add(build(roof), x, z, { y: h, v: Math.round(w * d * rh / 20), fade: true, cols: [cHull([-W2, 0, -D2, W2, 0, -D2, -W2, 0, D2, W2, 0, D2, -W2, rh, 0, W2, rh, 0])] });
  body.link = top.link = [body, top];
  blocked.push([x - w / 2 - 0.6, x + w / 2 + 0.6, z - d / 2 - 0.6, z + d / 2 + 1.2]);
}

// ---------- Endboss: Freifallturm ----------
function dropTower(x, z) {
  const g = new THREE.Group(), mats = [], H = 46, T = 1.7, em = MAT.clone(); mats.push(em);
  const parts = [stripes(P(tube(9.2, 9.4, 1.0, 40), '#ffffff', 0, 0.5, 0), '#ff5a4e', '#ffd23f', 20), P(tube(9.32, 9.5, 0.2, 40), '#c8321f', 0, 0.1, 0)], platte = P(BODEN40, CREME, 0, 1.03, 0, 9.0, 1, 9.0);
  platte.paint = (a, b, q) => { const r = Math.hypot(a, q) / 9, s = sektor(a, q, 40); return r > 0.78 ? (s % 2 ? '#e9dcc2' : '#f8eed8') : r > 0.5 ? (s % 4 < 2 ? '#4f8bff' : '#ffffff') : r > 0.24 ? (s % 4 < 2 ? GOLD : '#ffe9a0') : '#ff5a4e'; }; parts.push(platte);
  kreis(30, 8.85, (a, b, f, i) => { if (i > 1 && i < 29) parts.push(P(GE.box, DUNKEL, a, 1.55, b, 0.1, 1.1, 0.1, 0, f, 0), P(GE.blob, GOLD, a, 2.16, b, 0.13)); }); for (const y of [1.55, 2.05]) parts.push(P(ZAUN40, y > 2 ? '#ff5a4e' : '#ffffff', 0, y, 0, 8.85, 8.85, 8.85));
  kreis(40, 9.28, (a, b, f, i) => parts.push(leucht(P(GE.blob, i % 2 ? LICHT : '#ffffff', a, 0.98, b, 0.14)))); for (let i = 0; i < 3; i++) parts.push(P(GE.box, i % 2 ? '#ffffff' : '#e3e7ee', 0, 0.17 + i * 0.33, 10.0 - i * 0.4, 3.2, 0.34, 0.62));
  const n = 8, sh = H / n; for (const [px, pz] of [[T, T], [-T, T], [T, -T], [-T, -T]]) { for (let i = 0; i < n; i++) parts.push(P(GE.cyl, i % 2 ? '#ffffff' : '#ff5a4e', px, 1 + (i + 0.5) * sh, pz, 0.28, sh, 0.28)); parts.push(P(GE.box, DUNKEL, px, 1.25, pz, 1.0, 0.5, 1.0)); }
  parts.push(P(GE.box, '#4f8bff', 0, 1 + H / 2, 0, 2.3, H, 2.3)); for (const s of [-1, 1]) for (const q of [0, 1]) parts.push(P(GE.box, '#3a6fd8', q ? s * 1.17 : 0, 1 + H / 2, q ? 0 : s * 1.17, q ? 0.06 : 0.9, H, q ? 0.9 : 0.06), P(GE.box, '#d9dde5', q ? s * (T + 0.1) : 0, 1 + H / 2, q ? 0 : s * (T + 0.1), 0.16, H, 0.16));   // Schacht, Führungsschienen
  for (let i = 0; i < 15; i++) { const y = 1.4 + i * 3; for (const s of [-1, 1]) { parts.push(P(GE.box, '#ffffff', 0, y, s * T, 2 * T, 0.2, 0.18), P(GE.box, '#ffffff', s * T, y, 0, 0.18, 0.2, 2 * T)); if (i < 14 || y + 3 < H) { const v = (i % 2 ? 1 : -1) * s; parts.push(stab(GE.box, '#e3e7ee', [-T * v, y, s * T], [T * v, y + 3, s * T], 0.13), stab(GE.box, '#e3e7ee', [s * T, y, T * v], [s * T, y + 3, -T * v], 0.13)); } } }   // Fachwerk
  parts.push(P(GE.cylHi, DUNKEL, 0, H + 1.05, 0, 2.7, 0.3, 2.7), P(GE.box, '#ff7ac6', 0, 2.1, 7.0, 2.4, 2.1, 1.6), P(GE.box, '#ffffff', 0, 1.2, 7.0, 2.5, 0.3, 1.7), P(GE.box, '#5b6474', 0, 2.45, 7.8, 1.6, 0.95, 0.06), P(GE.box, '#a8dcf5', 0, 2.45, 7.82, 1.44, 0.8, 0.06), P(GE.box, CREME, 0, 1.92, 7.95, 1.7, 0.08, 0.36), ...gruppe(sitzer('#4f8bff'), 0, 1.86, 7.72));   // Kassenhaus
  for (let i = 0; i < 7; i++) { const f = i % 2 ? '#ffffff' : '#ff5a4e', a = -1.26 + i * 0.42; parts.push(P(GE.box, f, a, 3.45, 7.1, 0.42, 0.08, 2.2, 0.16), P(LAPPEN, f, a, 3.24, 8.2, 0.42, 0.4, 0.05)); } tafel(parts, 'KASSE', 0, 3.98, 7.4, 2.1, 0.62, GOLD, INK, '#ff5a4e');
  const cols = [cCyl(0.5, 9.3), cBox(T + 0.3, H / 2, T + 0.3, 0, 1 + H / 2), cCyl(1.4, 3.0, 0, H + 1.9)];
  g.add(build(parts, em));
  const kp = [stripes(P(tube(3.1, 2.8, 1.2, 32), '#ffffff', 0, 0, 0), '#ff5a4e', CREME, 16), P(RING32, GOLD, 0, 0.6, 0, 3.14, 6, 3.14), P(RING32, GOLD, 0, -0.58, 0, 2.86, 6, 2.86), stripes(P(DACH_T, GOLD, 0, 0.6, 0), GOLD, '#ff5a4e', 16), gl(P(GE.sph, GOLD, 0, 3.0, 0, 0.42)), P(GE.cylLo, DUNKEL, 0, 3.9, 0, 0.06, 1.5, 0.06), P(STERN, GOLD, 0, 4.9, 0, 0.75, 0.75, 0.2)];   // Kopf mit Sternen und Lichtern, dreht sich
  kreis(16, 2.98, (a, b, f, i) => kp.push(P(STERN, i % 2 ? GOLD : '#4f8bff', a, 0, b, 0.36, 0.36, 0.1, ...neig(f, 0.25)))); kreis(24, 3.2, (a, b, f, i) => kp.push(leucht(P(GE.blob, i % 2 ? LICHT : '#ffffff', a, 0.72, b, 0.15)))); volant(kp, 24, 2.84, -0.58, 0.8, GOLD, '#ff5a4e');
  const kopf = build(kp, em); kopf.position.y = H + 1.7; g.add(kopf);
  const rp = [stripes(P(tube(3.4, 3.4, 0.55, 32), '#ffd23f', 0, 0, 0), GOLD, '#ff8a3d', 16), P(RING32, '#ffffff', 0, 0.28, 0, 3.44, 5, 3.44), P(RING32, '#ffffff', 0, -0.28, 0, 3.44, 5, 3.44), P(GE.box, DUNKEL, 0, 0.4, 0, 4.6, 0.3, 0.5), P(GE.box, DUNKEL, 0, 0.4, 0, 0.5, 0.3, 4.6)];   // Gondel-Ring mit Sitzen, Bügeln und Fahrgästen
  for (let i = 0; i < 12; i++) { const a = (i + 0.5) / 12 * 6.283, c = pick(BAL), s = [P(GE.rbox, c, 0, 0.05, -0.12, 0.78, 1.25, 0.24), P(GE.rbox, c, 0, -0.5, 0.12, 0.72, 0.2, 0.6), P(BUEGEL, INK, 0, 0.1, 0.2, 0.3, 0.42, 0.42, -0.15), ...gruppe(sitzer(), 0, -0.4, 0.12, 0, 1.12), P(GE.box, DUNKEL, 0, -0.72, 0.36, 0.44, 0.06, 0.3)];
    rp.push(...gruppe(s, Math.cos(a) * 3.62, -0.2, Math.sin(a) * 3.62, HI - a)); rp.push(leucht(P(GE.blob, LICHT, Math.cos(a + 0.26) * 3.48, 0.34, Math.sin(a + 0.26) * 3.48, 0.12))); }
  const ring = build(rp, em); ring.position.y = 4; g.add(ring);
  const lp = []; for (let i = 0; i < 15; i++) for (const s of [-1, 1]) for (const q of [0, 1]) lp.push(leucht(P(GE.box, BAL[i % 6], q ? s * 1.22 : 0, i * 3, q ? 0 : s * 1.22, q ? 0.06 : 0.62, 0.7, q ? 0.62 : 0.06)));   // Lauflicht: wandert endlos nach oben
  const lauf = build(lp, em); lauf.position.y = 1.6; g.add(lauf);
  const sp = [], zh = H + 0.9; for (const [a, b] of [[2.1, 0], [-2.1, 0], [0, 2.1], [0, -2.1]]) sp.push(zart(P(GE.box, '#4d5566', a, 0.5, b, 0.06, 1, 0.06))); const seile = build(sp, em); g.add(seile);   // Zugseile: so lang wie der Weg zum Kopf
  const o = addBoss(g, x, z, cols, mats, H + 6.5, 9.3), top = H - 4; let t = 0, u = 0;
  o.anim = dt => {   // langsam hoch, kurz warten, dann freier Fall mit kleinem Federn
    t = (t + dt) % 9.5; u += dt; let y;
    if (t < 6) { const f = t / 6; y = 4 + (top - 4) * f * f * (3 - 2 * f); }
    else if (t < 7.5) y = top;
    else if (t < 8.3) { const f = (t - 7.5) / 0.8; y = top - (top - 4) * f * f; }
    else { const f = t - 8.3; y = 4 + Math.abs(Math.sin(f * 8)) * 1.2 * Math.max(0, 1 - f / 1.2); }
    ring.position.y = y; seile.position.y = y + 0.3; seile.scale.y = zh - y - 0.3; kopf.rotation.y = u * 0.5; lauf.position.y = 1.5 + (u * 4) % 3;
  };
  o.anim(0); return o;
}
const BODEN40 = lathe([[1, 0], [0.75, 0], [0.45, 0], [0.2, 0], [0, 0]], 40), ZAUN40 = new THREE.TorusGeometry(1, 0.007, 5, 40, 6.28319 - 0.84).rotateX(HI).rotateY(-HI - 0.42), DACH_T = lathe([[3.1, 0], [2.2, 0.45], [1.2, 1.2], [0.4, 2.1], [0.1, 2.5]], 32);
const BUEGEL = new THREE.TorusGeometry(1, 0.13, 5, 10, Math.PI);

// Rand der Karte: große Luftballons dicht an dicht, dazwischen kleine
function ballonrand(x, z, k, c) {
  const p = [sway(gl(P(BALLON, c, x, k * 1.17, z, k * 0.92, k * 0.9, k * 0.92), 0.9), 0.015)], quer = Math.abs(z) > Math.abs(x), o = LR(0.9, 1.5), i = LR(-1.2, -0.6) * Math.sign(quer ? z : x), r = k * LR(0.4, 0.55);
  p.push(sway(gl(P(BALLON, lpick(BAL), x + (quer ? o : i), r * 1.3, z + (quer ? i : o), r), 0.9), 0.015)); return p;
}

// ---------- Welt bauen ----------
export function create() {
  setSeed(44);
  umland(PLATZ, 10); BODEN.length = 0;
  roadNet({ walk: null, road: PFLASTER, roadScale: 6, marks: false, curbs: true, curbColor: '#ffffff' });
  edgeRing(BAL, [0.9, 1.3], GE.sph, 2.6, 3.5, ballonrand);
  const PLAZAS = ['15,15', '-45,15', '45,-45', '-75,-75', '75,75'];
  const BOSS = '-15,-45';
  const KINDS = [...Array(3).fill('booths'), ...Array(4).fill('carousel'), ...Array(3).fill('ferris'), ...Array(3).fill('swings'), ...Array(3).fill('bumper'),
    ...Array(2).fill('circus'), ...Array(2).fill('haunted'), ...Array(2).fill('camp'), ...Array(2).fill('picnic'), ...Array(6).fill('hall')];   // 30 Blöcke
  for (let i = KINDS.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [KINDS[i], KINDS[j]] = [KINDS[j], KINDS[i]]; }
  let ki = 0;
  for (const bx of BLOCKS) for (const bz of BLOCKS) {
    const key = bx + ',' + bz;
    if (key === BOSS) { dropTower(bx, bz); for (const [ox, oz] of [[-11, -11], [11, -11], [-11, 11], [11, 11]]) balloons(bx + ox, bz + oz); continue; }
    const kind = PLAZAS.includes(key) ? 'plaza' : KINDS[ki++];
    if (kind === 'booths') {   // Budengasse
      for (const ox of [-6, 0, 6]) { booth(bx + ox, bz - 6.5, 0); booth(bx + ox, bz + 6.5, Math.PI); }
      cart(bx - 4, bz, R(-0.4, 0.4)); cart(bx + 4.5, bz + 0.5, R(-0.4, 0.4));
      balloons(bx, bz - 0.5); striker(bx + 8.5, bz);
      for (let i = 0; i < 2; i++) { const p = freeSpot(bx, bz, 9, 0.5); if (p) bin(...p, ['#ff5a4e', '#4f8bff']); }
      for (let i = 0; i < 3; i++) { const p = freeSpot(bx, bz, 9, 0.4); if (p) small(...p); }
    } else if (kind === 'carousel') {
      carousel(bx, bz);
      cart(bx - 7.5, bz + 7.5); cart(bx + 7.5, bz - 7.5);
      for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.785; bench(bx + Math.cos(a) * 8, bz + Math.sin(a) * 8, -a - Math.PI / 2, '#ff5a4e'); }
      balloons(bx + 8, bz + 2); striker(bx - 8, bz - 2);
      for (let i = 0; i < 3; i++) { const p = freeSpot(bx, bz, 9.5, 0.4); if (p) small(...p); }
      for (let i = 0; i < 2; i++) { const p = freeSpot(bx, bz, 9.5, 1.3); if (p) tree(...p); }
    } else if (kind === 'ferris') {
      ferris(bx, bz - 2);
      booth(bx - 5.5, bz + 7.2, Math.PI); booth(bx + 5.5, bz + 7.2, Math.PI);
      cart(bx, bz + 4.5, R(-0.4, 0.4));
      for (let i = 0; i < 2; i++) { const p = freeSpot(bx, bz, 9.5, 1.3); if (p) tree(...p); }
      for (let i = 0; i < 2; i++) { const p = freeSpot(bx, bz, 9, 0.5); if (p) bin(...p, ['#ff5a4e', '#4f8bff']); }
      for (let i = 0; i < 3; i++) { const p = freeSpot(bx, bz, 9.5, 0.4); if (p) small(...p); }
    } else if (kind === 'swings') {
      swings(bx, bz);
      cart(bx - 7.5, bz + 7); balloons(bx + 7.5, bz + 7); striker(bx + 7.5, bz - 7.5);
      for (let i = 0; i < 3; i++) { const a = i * 2.09 + 0.3; bench(bx + Math.cos(a) * 7.5, bz + Math.sin(a) * 7.5, -a - Math.PI / 2, '#4f8bff'); }
      for (let i = 0; i < 3; i++) { const p = freeSpot(bx, bz, 9.5, 0.4); if (p) small(...p); }
      for (let i = 0; i < 2; i++) { const p = freeSpot(bx, bz, 9.5, 1.3); if (p) tree(...p); }
    } else if (kind === 'bumper') {
      bumperHall(bx, bz - 1.5);
      cart(bx - 6, bz + 8.2, 0); booth(bx + 5, bz + 8.0, Math.PI);
      for (let i = 0; i < 2; i++) { const p = freeSpot(bx, bz, 9.5, 1.3); if (p) tree(...p); }
      for (let i = 0; i < 2; i++) { const p = freeSpot(bx, bz, 9.5, 0.5); if (p) bin(...p, ['#ff5a4e', '#4f8bff']); }
    } else if (kind === 'circus') {
      circus(bx - 1, bz - 1);
      caravan(bx + 7.5, bz - 6, Math.PI / 2); caravan(bx - 7.8, bz + 7.8, 0); caravan(bx + 6.5, bz + 8, 0);
      striker(bx - 8.5, bz - 7.5); balloons(bx + 8.5, bz + 3);
      for (let i = 0; i < 3; i++) { const p = freeSpot(bx, bz, 9.5, 0.4); if (p) small(...p); }
    } else if (kind === 'haunted') {
      haunted(bx, bz);
      for (let i = 0; i < 2; i++) { const p = freeSpot(bx, bz, 9, 0.5); if (p) bin(...p, ['#5b4a7a', '#3a4152']); }
      for (let i = 0; i < 2; i++) { const p = freeSpot(bx, bz, 9.5, 1.3); if (p) tree(...p); }
    } else if (kind === 'camp') {   // Schaustellerplatz: Wohnwagen und Imbisswagen
      caravan(bx - 5, bz - 6, 0); caravan(bx + 5, bz - 6, 0); caravan(bx - 5, bz + 1, 0);
      foodTruck(bx + 5, bz + 1, 0); foodTruck(bx, bz + 7.5, 0);
      for (let i = 0; i < 2; i++) { const p = freeSpot(bx, bz, 9.5, 0.9); if (p) bench(...p, R(0, 6.28), '#c98a52'); }
      for (let i = 0; i < 2; i++) { const p = freeSpot(bx, bz, 9.5, 1.3); if (p) tree(...p); }
      for (let i = 0; i < 3; i++) { const p = freeSpot(bx, bz, 9.5, 0.4); if (p) small(...p); }
    } else if (kind === 'hall') {   // Festzelt mit Imbisswagen davor
      festHall(bx, bz - 2.5);
      foodTruck(bx - 5.5, bz + 7.5, 0); cart(bx + 1, bz + 7.8, 0); booth(bx + 6, bz + 7.6, Math.PI);
      for (const ox of [-9, 9]) tree(bx + ox, bz - 9);
    } else if (kind === 'picnic') {   // Picknickwiese
      flat(20, 20, bx, bz, 0.012, TEX.grass, 9); einfassung(bx, bz, 20, '#ffffff');
      for (let i = 0; i < 7; i++) { const p = freeSpot(bx, bz, 9.5, 1.3); if (p) tree(...p); }
      for (let i = 0; i < 5; i++) { const p = freeSpot(bx, bz, 9.5, 0.7); if (p) bush(...p); }
      for (let i = 0; i < 3; i++) { const p = freeSpot(bx, bz, 8, 1); if (p) bench(...p, R(0, 6.28)); }
      balloons(bx + R(-3, 3), bz + R(-3, 3));
    } else {   // Festplatz mit Musikpavillon
      flat(21.6, 21.6, bx, bz, 0.012, TEX.plaza, 4); einfassung(bx, bz, 21.6, '#f0dcb4');
      bandstand(bx, bz);
      for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.4; bench(bx + Math.cos(a) * 6.5, bz + Math.sin(a) * 6.5, -a - Math.PI / 2, '#ff5a4e'); }
      for (const [lx, lz] of [[-8.5, -8.5], [8.5, -8.5], [-8.5, 8.5], [8.5, 8.5]]) lamp(bx + lx, bz + lz, pick(['#ff5a4e', '#4f8bff', '#9b6bff']), '#fff3a8');
      cart(bx + 8, bz); cart(bx - 8, bz); balloons(bx, bz + 8.5); balloons(bx, bz - 8.5);
      for (let i = 0; i < 2; i++) { const p = freeSpot(bx, bz, 9, 0.5); if (p) bin(...p, ['#ff5a4e', '#4f8bff']); }
    }
  }
  for (const rc of ROADS) {   // Wege: bunte Laternen, Mülleimer, Kleinkram, abgestellte Wagen
    let step = 0;
    for (let t = -MAP + 3; t < MAP - 2; t += 10, step++) {
      if (ROADS.some(r => Math.abs(t - r) < 7)) continue;
      const s = step % 2 ? 1 : -1, lc = pick(['#ff5a4e', '#4f8bff', '#9b6bff', '#2fd3b9']);
      lamp(t, rc + s * 4.4, lc, '#fff3a8'); lamp(rc + s * 4.4, t, lc, '#fff3a8');
      if (rnd() < 0.35) bin(t + 2, rc - s * 4.4, ['#ff5a4e', '#4f8bff', '#ffd23f']); if (rnd() < 0.35) bin(rc - s * 4.4, t + 2, ['#ff5a4e', '#4f8bff', '#ffd23f']);
      if (rnd() < 0.3) small(t + 4, rc + s * 4.2); if (rnd() < 0.3) small(rc - s * 4.2, t - 4);
      if (rnd() < 0.2) balloons(t - 3.5, rc - s * 4.4); if (rnd() < 0.2) cart(rc + s * 4.6, t - 4, 0);
      if (rnd() < 0.55) tree(t + 6.5, rc - s * 4.6); if (rnd() < 0.55) tree(rc - s * 4.6, t + 6.5);   // Bäume am Weg
    }
    for (let t = -MAP + 6; t < MAP - 4; t += R(8, 13)) {
      if (ROADS.some(r => Math.abs(t - r) < 9)) continue;
      if (rnd() < 0.65) geparkt((rnd() < 0.5 ? caravan : foodTruck)(t, rc + pick([-1, 1]) * 2.4, 0), rc, 'x');
      if (rnd() < 0.65) geparkt((rnd() < 0.5 ? caravan : foodTruck)(rc + pick([-1, 1]) * 2.4, t, Math.PI / 2), rc, 'z');
    }
  }
  for (let i = 0; i < 40; i++) {   // fahrende Bimmelbahnen
    const ax = rnd() < 0.5 ? 'x' : 'z', rc = pick(ROADS), dir = pick([-1, 1]), t = R(-MAP + 8, MAP - 8);
    const drive = { ax, rc, dir, sp: R(2.6, 4.2), curve: null, pending: null, decided: null };
    if (ax === 'x') train(t, laneOf('x', rc, dir), dir > 0 ? 0 : Math.PI, drive);
    else train(laneOf('z', rc, dir), t, dir > 0 ? -Math.PI / 2 : Math.PI / 2, drive);
  }
  scatter(270, visitor, { r: 0.3 });
  scatter(25, clown, { r: 0.3 });
  scatter(170, small, { r: 0.4 });
  scatter(60, balloons, { r: 0.8 });
  scatter(45, (x, z) => bench(x, z, R(0, 6.28), pick(['#ff5a4e', '#4f8bff', '#c98a52'])), { r: 0.9 });
  bodenTeile(BODEN); strassenOrdnen(0.86, 2.62);
}
