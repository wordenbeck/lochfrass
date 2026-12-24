// Lochfrass! – Welt 5: Mondbasis (Kuppeln, Module, Rover, Kristalle; Endboss Rakete; wenig Schwerkraft)
import { THREE, scene, MAP, ROADS, BLOCKS, INK, R, pick, rnd, setSeed, LR, lpick, chance, P, GE, build, add, cBox, cCyl, cBall, cCone, cHull, flat, disc, roadNet, edgeRing, bodenTeile, natur,
  lamp, building, scatter, freeSpot, canvasTex, speckle, shade, laneOf, geparkt, strassenOrdnen, MAT, NO_OUTLINE, walkState, wheels, addBoss, tube, lathe, extrudeXY, bogen, stab, auf, neig, kreis, gruppe, kippen, schrift,
  gl, leucht, zart, legs, arms, blink } from './kit.js';

export const env = {
  bg: () => canvasTex(1024, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h), q = Math.random; g.addColorStop(0, '#05071a'); g.addColorStop(0.55, '#101432'); g.addColorStop(1, '#1d2246'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    x.save(); x.translate(w * 0.4, h * 0.34); x.rotate(-0.42);   // Milchstraße: ein schwaches Band aus Licht und vielen kleinen Sternen
    const m = x.createLinearGradient(0, -170, 0, 170); m.addColorStop(0, 'rgba(120,130,220,0)'); m.addColorStop(0.5, 'rgba(158,152,236,.26)'); m.addColorStop(1, 'rgba(120,130,220,0)'); x.fillStyle = m; x.fillRect(-w, -170, 2 * w, 340);
    for (let i = 0; i < 700; i++) { x.fillStyle = `rgba(255,250,240,${0.15 + q() * 0.5})`; x.fillRect((q() - 0.5) * 2 * w, (q() + q() + q() - 1.5) * 190, 1.6, 1.6); } x.restore();
    for (let i = 0; i < 420; i++) { x.fillStyle = ['#ffffff', '#ffffff', '#ffe9c0', '#bfe0ff'][i % 4]; x.globalAlpha = 0.35 + q() * 0.65; x.beginPath(); x.arc(q() * w, q() * h, 0.6 + q() ** 5 * 3.4, 0, 7); x.fill(); } x.globalAlpha = 1;
    x.save(); x.translate(w * 0.79, h * 0.2); x.scale(0.74, 1);   // Erde mit Lufthülle, Kontinenten, Wolken und Nachtseite (schmaler, weil der Bildschirm breiter ist als hoch)
    const e = x.createRadialGradient(0, 0, 80, 0, 0, 132); e.addColorStop(0, 'rgba(120,190,255,.55)'); e.addColorStop(1, 'rgba(120,190,255,0)'); x.fillStyle = e; x.fillRect(-140, -140, 280, 280);
    x.beginPath(); x.arc(0, 0, 92, 0, 7); x.clip(); const o = x.createRadialGradient(-30, -34, 10, 0, 0, 100); o.addColorStop(0, '#6cc0ff'); o.addColorStop(1, '#2463c8'); x.fillStyle = o; x.fillRect(-100, -100, 200, 200);
    for (const [c, L] of [['#4fb257', [[-44, -34, 24], [-28, -14, 17], [-56, -10, 15], [-22, 26, 18], [-14, 50, 13], [-26, 8, 10], [36, -44, 22], [58, -26, 18], [40, 4, 21], [52, 28, 14], [22, -62, 13]]], ['#d9c07a', [[-46, -26, 10], [40, -4, 12], [54, -34, 8], [-20, 32, 7]]], ['#ffffff', [[0, -92, 24], [-22, -88, 17], [22, -90, 15], [0, 94, 20]]]]) { x.fillStyle = c; for (const [a, b, r] of L) { x.beginPath(); x.ellipse(a, b, r, r * 0.8, a, 0, 7); x.fill(); } }
    x.strokeStyle = 'rgba(255,255,255,.78)'; x.lineCap = 'round'; for (const [a, b, l, d] of [[-70, -52, 60, 7], [-30, -40, 50, 5], [10, -20, 66, 8], [-66, 14, 54, 6], [-10, 6, 40, 5], [14, 48, 56, 8], [-52, 62, 48, 6]]) { x.lineWidth = d; x.beginPath(); x.moveTo(a, b); x.quadraticCurveTo(a + l / 2, b - 13, a + l, b + 5); x.stroke(); }
    const n = x.createRadialGradient(-46, -40, 60, -20, -16, 126); n.addColorStop(0, 'rgba(4,8,30,0)'); n.addColorStop(1, 'rgba(4,8,30,.82)'); x.fillStyle = n; x.fillRect(-100, -100, 200, 200); x.restore(); }),
  fog: 0x1d2246, hemi: [0xdfe6ff, 0x4a4560, 1.5], sun: [0xffffff, 2.5], gravity: -12, dust: 0xc9c9d6, wolken: 0,
  // Stufen: wie viele XP jede Stufe braucht (eingemessen, siehe PLAN.md) und was ab Stufe 2, 3, 4 … neu hineinpasst
  xp: [16, 18, 25, 60, 85, 120, 200, 500],
  passt: ['Kisten und Felsen', 'Kristalle und Tanks', 'Rover und Solaranlagen', 'große Kristalle und Statuen', 'Gewächshäuser und Landefähren', 'Kuppeln', 'Wohnmodule'],
  erde: { rand: '#c3c7da', schichten: ['#9296ab', '#7c8098', '#666a84', '#4b4d69'], stein: ['#c9cddd', '#a7abc0', '#8a8ea6'], fund: 'kristall' },
};

const HI = Math.PI / 2, GRAU = '#9aa3b5', HELL = '#e3e7ee', STAHL = '#c8d0dc', DUNKEL = '#3a4152', WEISS = '#ffffff', ORANGE = '#ff8a3d', GOLD = '#ffd23f', EIS = '#7fe3ff', ROT = '#ff4136', LICHT = '#fff3a8', FELSGRAU = '#80859a';
const ACC = ['#4f8bff', '#ff8a3d', '#2fd3b9', '#ff5a4e', '#ffd23f'];
const GLOW = ['#7fe3ff', '#ff7ac6', '#b48cff', '#7dffb0'];

// ---------- Boden ----------
// Mondstaub: feine Körnung, kleine Krater mit Schatten auf der Sonnenseite, ein paar Fußspuren
const mulde = (x, a, b, r) => { const k = (c, u, v, q) => { x.fillStyle = c; x.beginPath(); x.arc(a + u, b + v, q, 0, 7); x.fill(); };
  k('rgba(226,229,239,.6)', r * 0.06, r * 0.05, r * 1.2); k('rgba(112,116,136,.85)', 0, 0, r); x.save(); x.beginPath(); x.arc(a, b, r, 0, 7); x.clip(); k('rgba(166,170,188,.95)', -r * 0.3, -r * 0.22, r * 0.98); k('rgba(190,194,210,.8)', -r * 0.62, -r * 0.45, r * 0.8); x.restore(); };
const MOON = natur(canvasTex(512, (x, s) => { x.fillStyle = '#b9bccb'; x.fillRect(0, 0, s, s);
  speckle(x, s, '120,124,140', .4, 1500, 3); speckle(x, s, '232,234,242', .5, 1000, 2.5); speckle(x, s, '92,96,114', .3, 170, 3);
  for (let i = 0; i < 24; i++) { const a = Math.random() * s, b = Math.random() * s, r = 3 + Math.random() ** 2.4 * 24; for (const u of [-s, 0, s]) for (const v of [-s, 0, s]) mulde(x, a + u, b + v, r); }
  x.fillStyle = 'rgba(98,102,122,.42)';
  for (let i = 0; i < 4; i++) { let a = Math.random() * s, b = Math.random() * s, f = Math.random() * 6.3; for (let k = 0; k < 9; k++) { a += Math.cos(f) * 17; b += Math.sin(f) * 17; f += Math.random() * 0.3 - 0.15; const o = k % 2 ? 5 : -5; x.beginPath(); x.ellipse(a - Math.sin(f) * o, b + Math.cos(f) * o, 6, 3.2, f, 0, 7); x.fill(); } } }));
// Metallplatten mit Schrauben, Licht oben und Schatten unten: Riffelblech, Gitterroste und glatte Platten wechseln sich ab. n = Platten je Kachel
const platten = (n, [cr, cg, cb], fuge, staub) => canvasTex(512, (x, s) => { const q = s / n; x.fillStyle = fuge; x.fillRect(0, 0, s, s);
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) { const v = Math.random() * 12 - 6, a = c * q + 2, b = r * q + 2, w = q - 4, art = Math.random();
    x.fillStyle = `rgb(${Math.round(cr + v)},${Math.round(cg + v)},${Math.round(cb + v)})`; x.fillRect(a, b, w, w);
    if (art < 0.3) { x.strokeStyle = 'rgba(255,255,255,.13)'; x.lineWidth = 3; for (let i = 0; i < 6; i++) for (let k = 0; k < 6; k++) { const u = a + (i + 0.5) * w / 6, z = b + (k + 0.5) * w / 6, e = (i + k) % 2 ? 1 : -1; x.beginPath(); x.moveTo(u - 5, z - 5 * e); x.lineTo(u + 5, z + 5 * e); x.stroke(); } }
    else if (art < 0.42) for (let i = 0; i < 5; i++) { x.fillStyle = 'rgba(16,20,38,.5)'; x.fillRect(a + w * 0.2, b + w * (0.22 + i * 0.13), w * 0.6, w * 0.055); }
    x.fillStyle = 'rgba(255,255,255,.2)'; x.fillRect(a, b, w, 4); x.fillRect(a, b, 3, w); x.fillStyle = 'rgba(14,18,38,.3)'; x.fillRect(a, b + w - 5, w, 5); x.fillRect(a + w - 4, b, 4, w);
    for (const u of [13, w - 13]) for (const z of [13, w - 13]) { x.fillStyle = 'rgba(14,18,38,.45)'; x.beginPath(); x.arc(a + u, b + z, 4.4, 0, 7); x.fill(); x.fillStyle = 'rgba(255,255,255,.35)'; x.beginPath(); x.arc(a + u - 1.2, b + z - 1.2, 2.1, 0, 7); x.fill(); } }
  speckle(x, s, staub, .3, 420, 2.6); });
const TRACK = platten(4, [90, 96, 120], '#434960', '176,182,204'), PADTEX = platten(4, [154, 163, 181], '#747d92', '214,219,232');
const BODEN = [];   // Kraterränder, Lichtleisten und Markierungen, am Ende ein einziges Mesh
const WELLE = f => 1 + 0.05 * Math.sin(3 * f + 1) + 0.035 * Math.sin(5 * f) + 0.02 * Math.sin(9 * f + 2);   // Kraterrand leicht unrund
const KRATER = (() => { const g = lathe([[1.42, -0.02], [1.2, 0.08], [1.04, 0.19], [0.94, 0.15], [0.78, 0.035], [0.5, 0.014], [0.2, 0.022], [0, 0.03]], 30), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const X = p.getX(i), Z = p.getZ(i), f = Math.atan2(Z, X), k = WELLE(f); p.setXYZ(i, X * k, p.getY(i) * (0.8 + 0.4 * Math.sin(4 * f + 0.7) ** 2), Z * k); }
  g.computeVertexNormals(); return g; })();
function krater(x, z, r) { const w = LR(0, 6.28), t = P(KRATER, '#a2a6b8', x, 0, z, r, Math.min(0.85, 0.55 * Math.sqrt(r)), r, 0, w);
  t.paint = (a, b, c) => { const q = Math.hypot(a - x, c - z) / r / WELLE(Math.atan2(c - z, a - x) + w); return q > 1.23 ? '#bcbfce' : q > 1.03 ? '#cbcedc' : q > 0.95 ? '#dfe2ee' : q > 0.8 ? '#8d91a7' : q > 0.55 ? '#9da1b4' : '#a7abbd'; }; BODEN.push(t); }
// flacher Ring am Boden, gestreift oder einfarbig
const bodenring = (x, z, r, b, c1, c2 = c1, n = 24, y = 0.03) => { const t = P(lathe([[r + b, 0], [r, 0]], 48), c1, x, y, z); t.paint = (a, h, c) => Math.floor((Math.atan2(c - z, a - x) / 6.28319 + 1) * n) % 2 ? c2 : c1; BODEN.push(t); };

// ---------- Formen ----------
const kantig = g => { const q = g.index ? g.toNonIndexed() : g; q.computeVertexNormals(); return q; };
const KRISTALL = kantig(lathe([[0, 0], [0.62, 0], [1, 0.2], [0.84, 0.7], [0, 1]], 6));   // sechseckig, unten schmal, oben spitz
const FELS = (() => { const g = new THREE.IcosahedronGeometry(1, 1), p = g.attributes.position;   // unregelmäßiger Brocken mit 80 Facetten
  for (let i = 0; i < p.count; i++) { const X = p.getX(i), Y = p.getY(i), Z = p.getZ(i), k = 0.93 + 0.1 * Math.sin(X * 3.1 + Z * 2.3) + 0.09 * Math.sin(Y * 4.2 + X * 1.7 + 1); p.setXYZ(i, X * k, Y * k, Z * k); } return kantig(g); })();
const FOLIE = (() => { const g = new THREE.CylinderGeometry(1, 1, 1, 16, 3), p = g.attributes.position;   // knittrige Goldfolie
  for (let i = 0; i < p.count; i++) { const X = p.getX(i), Y = p.getY(i), Z = p.getZ(i), k = 1 - 0.07 * Math.abs(Math.sin(X * 9 + Y * 7 + Z * 5)); p.setXYZ(i, X * k, Y, Z * k); } return kantig(g); })();
const SCHUESSEL = lathe([[0, 0], [0.38, 0.03], [0.72, 0.13], [1, 0.31], [1.01, 0.335], [0.98, 0.335], [0.7, 0.17], [0.38, 0.075], [0, 0.05]], 24);
const DUESE = lathe([[0.93, 0.02], [1, 0], [0.9, 0.3], [0.66, 0.72], [0.42, 1], [0, 1]], 20);
const BLITZ = extrudeXY([[0.1, 0.5], [-0.27, -0.06], [-0.03, -0.06], [-0.12, -0.5], [0.27, 0.08], [0.03, 0.08]]);
const HALB = extrudeXY(Array.from({ length: 19 }, (_, i) => [Math.cos(i / 18 * Math.PI), Math.sin(i / 18 * Math.PI)]));
const FAHNE = (() => { const g = new THREE.BoxGeometry(1, 1, 0.03, 10, 1, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) + 0.035 * Math.cos(p.getX(i) * 12)); g.computeVertexNormals(); return g; })();
const STERN = extrudeXY(Array.from({ length: 10 }, (_, i) => { const f = HI + i / 10 * 6.28319, r = i % 2 ? 0.42 : 1; return [Math.cos(f) * r, Math.sin(f) * r]; }));
const RIPPE = new THREE.TorusGeometry(1, 0.016, 4, 12, HI), BREITE = new THREE.TorusGeometry(1, 0.016, 4, 32).rotateX(HI), SPANT = new THREE.TorusGeometry(1, 0.022, 5, 18, Math.PI);
// Felsbrocken: oben hell vom Staub, unten dunkel, mit zwei kleinen Einschlägen
function fels(c, x, y, z, r, sy = r * 0.86, loch = true) {
  const t = P(FELS, c, x, y, z, r, sy, r, 0, LR(0, 6.28)), h = shade(c, 1.14), d = shade(c, 0.8), p = [t]; t.paint = (a, b) => b > y + sy * 0.42 ? h : b < y - sy * 0.3 ? d : c;
  if (loch) for (const f of [LR(0, 2), LR(3, 5)]) { const e = LR(0.55, 1.0), n = [Math.cos(f) * Math.cos(e), Math.sin(e), Math.sin(f) * Math.cos(e)], q = LR(0.17, 0.26) * r; for (const [k, m, b] of [[0.94, 1.3, h], [0.96, 1, d]]) p.push(zart(P(GE.cylLo, b, x + n[0] * r * k, y + n[1] * sy * k, z + n[2] * r * k, q * m, r * 0.05, q * m, ...auf(n[0] / r, n[1] / sy, n[2] / r)))); }
  return p;
}
const spitze = (c, x, y, z, r, h, ...dreh) => leucht(P(KRISTALL, c, x, y, z, r, h, r, ...dreh), 0.3);
// Parabolschüssel mit Radius r, um a nach vorn gekippt, tiefster Punkt bei (x | y | z). Innen Paneele, drei Streben halten den Empfänger
function schuessel(r, x, y, z, a, i = 0) {
  const c = Math.cos(a), n = Math.sin(a), s = P(SCHUESSEL, WEISS, 0, 0, 0, r), p = [s, P(GE.cylLo, DUNKEL, 0, 0.09 * r, 0, 0.1 * r, 0.12 * r, 0.1 * r), P(GE.sockel, STAHL, 0, 0.78 * r, 0, 0.1 * r, 0.14 * r, 0.1 * r, Math.PI), blink(leucht(P(GE.perle, ROT, 0, 0.9 * r, 0, Math.max(0.05, 0.06 * r))), i)];
  kreis(3, 1, (q, w) => p.push(stab(GE.box, GRAU, [q * 0.72 * r, 0.16 * r, w * 0.72 * r], [q * 0.05 * r, 0.75 * r, w * 0.05 * r], 0.035 * r)));
  s.paint = (px, py, pz) => { const X = (px - x) / r, v = py - y, w = pz - z, Y = (v * c + w * n) / r, Z = (w * c - v * n) / r, q = Math.hypot(X, Z), mitte = q < 0.38 ? 0.025 + q * 0.071 : q < 0.71 ? 0.052 + (q - 0.38) * 0.297 : 0.15 + (q - 0.71) * 0.6;
    return Y < mitte ? STAHL : ((Math.floor((Math.atan2(Z, X) / 6.28319 + 1) * 24) >> 1) + (q > 0.71 ? 2 : q > 0.38 ? 1 : 0)) % 2 ? WEISS : '#dbe2ee'; };
  return kippen(p, a, x, y, z);
}

// ---------- Bewohner ----------
// Raumanzug (vorne = +z): Stiefel, Kniebänder, Handschuhe, Brustgerät, Rucksack mit Flaschen, Helm mit Goldvisier. still = Denkmal
function anzug(c, a, still) {
  const L = still ? t => t : legs, A = still ? t => t : arms, d = shade(c, 0.85), w = still ? c : WEISS, g = still ? shade(c, 0.8) : STAHL, p = [P(GE.torso, c, 0, 0.83, 0, 1.12, 0.9, 1.02), P(GE.cylLo, d, 0, 0.62, 0, 0.25, 0.07, 0.225), P(GE.cylLo, g, 0, 1.13, 0, 0.225, 0.09, 0.225),
    P(GE.sph, w, 0, 1.37, -0.01, 0.268), P(GE.perle, g, 0, 1.4, 0.05, 0.245, 0.215, 0.235, -0.35), gl(P(GE.sphLo, still ? '#fff0b0' : '#ffb000', 0, 1.415, 0.082, 0.222, 0.19, 0.212, -0.35), 1), P(GE.box, g, 0, 0.93, 0.24, 0.27, 0.18, 0.08), P(GE.box, a, 0, 0.98, 0.285, 0.2, 0.045, 0.02),
    P(GE.rbox, still ? d : HELL, 0, 0.93, -0.3, 0.44, 0.58, 0.2), P(GE.box, a, 0, 1.13, -0.405, 0.3, 0.05, 0.02), P(GE.box, DUNKEL, -0.17, 1.42, -0.3, 0.022, 0.46, 0.022), still ? P(GE.blob, a, -0.17, 1.67, -0.3, 0.04) : blink(leucht(P(GE.blob, ROT, -0.17, 1.67, -0.3, 0.04)), LR(0, 3))];
  if (!still) [ROT, GOLD, '#5ccf3f'].forEach((q, i) => p.push(zart(P(GE.box, q, -0.075 + i * 0.075, 0.895, 0.285, 0.045, 0.04, 0.02))));
  for (const s of [-1, 1]) p.push(L(P(GE.box, still ? d : '#8a93a5', s * 0.12, 0.07, 0.035, 0.17, 0.14, 0.29), s), L(P(GE.cylLo, c, s * 0.12, 0.35, 0, 0.1, 0.44, 0.1), s), L(P(GE.cylLo, a, s * 0.12, 0.31, 0, 0.109, 0.055, 0.109), s),
    P(GE.blob, c, s * 0.25, 1.05, 0, 0.115), A(P(GE.cylLo, c, s * 0.31, 0.94, 0.01, 0.08, 0.28, 0.08, 0, 0, s * 0.32), s), A(P(GE.cylLo, a, s * 0.335, 0.87, 0.02, 0.088, 0.05, 0.088, 0, 0, s * 0.32), s), A(P(GE.cylLo, c, s * 0.37, 0.72, 0.05, 0.07, 0.26, 0.07, -0.3, 0, s * 0.12), s), A(P(GE.blob, still ? d : '#8a93a5', s * 0.385, 0.58, 0.09, 0.085), s),
    P(GE.cylLo, g, s * 0.11, 0.92, -0.42, 0.075, 0.4, 0.075), P(GE.box, still ? g : LICHT, s * 0.255, 1.46, 0.07, 0.06, 0.075, 0.1), zart(stab(GE.box, g, [s * 0.1, 0.97, 0.27], [s * 0.26, 1.0, -0.12], 0.035)));
  return p;
}
// sitzender Astronaut (schaut nach +z, sitzt bei y = 0)
function pilot(a = lpick(ACC)) {
  const p = [P(GE.frustLo, WEISS, 0, 0.26, 0, 0.2, 0.46, 0.17), P(GE.box, a, 0, 0.3, 0.16, 0.2, 0.12, 0.05), P(GE.box, STAHL, 0, 0.3, -0.2, 0.32, 0.4, 0.14), P(GE.sphLo, WEISS, 0, 0.66, 0, 0.225), gl(P(GE.sphLo, '#ffb000', 0, 0.7, 0.07, 0.185, 0.158, 0.175, -0.35), 1)];
  for (const s of [-1, 1]) p.push(P(GE.box, WEISS, s * 0.2, 0.36, 0.11, 0.09, 0.09, 0.3, 0.25), P(GE.box, WEISS, s * 0.085, 0.07, 0.17, 0.13, 0.13, 0.34)); return p;
}
function astronaut(x, z) {   // hüpft wie auf dem Mond
  const c = pick(['#ffffff', '#ffffff', '#ffd23f', '#ff8a3d']), a = pick(ACC);
  return add(build(anzug(c, a === c ? '#4f8bff' : a)), x, z, { v: 1, cols: [cCyl(0.72, 0.28)], walk: walkState([0.6, 1.2], 0.35, { hop: 4 }) });
}
const GNOM = lathe([[0.18, 0.02], [0.3, 0.1], [0.34, 0.28], [0.29, 0.5], [0.255, 0.64], [0.31, 0.8], [0.33, 0.96], [0.26, 1.13], [0.12, 1.21], [0, 1.22]], 14);
function alien(x, z) {   // Birnenkörper mit Flecken, ein bis drei Augen, Fühler mit Leuchtkugeln
  const c = pick(['#5ccf3f', '#2fd3b9', '#9b6bff']), d = shade(c, 0.76), h = { '#5ccf3f': '#b9f28c', '#2fd3b9': '#a8f4e4', '#9b6bff': '#d0b9ff' }[c], n = lpick([1, 2, 2, 3]), p = [gl(P(GNOM, c), 0.5), P(GE.perle, h, 0, 0.32, 0.1, 0.24, 0.24, 0.26), P(GE.perle, '#4a2238', 0, 0.67, 0.232, 0.1, 0.055, 0.045), zart(P(GE.box, WEISS, 0.035, 0.69, 0.276, 0.035, 0.035, 0.02))];
  const auge = (a, b, r) => p.push(P(GE.perle, WEISS, a, b, 0.265, r, r * 1.1, r * 0.72), P(GE.perle, INK, a * 0.94, b, 0.265 + r * 0.52, r * 0.55, r * 0.66, r * 0.32), zart(P(GE.blob, WEISS, a * 0.94 + r * 0.2, b + r * 0.3, 0.265 + r * 0.85, r * 0.18)));
  if (n === 1) auge(0, 0.96, 0.18); else if (n === 2) { auge(0.13, 0.96, 0.125); auge(-0.13, 0.96, 0.125); } else { auge(0, 1.03, 0.1); auge(0.18, 0.92, 0.085); auge(-0.18, 0.92, 0.085); }
  for (const s of [-1, 1]) p.push(P(GE.cylLo, d, s * 0.15, 1.3, 0.015, 0.02, 0.3, 0.02, 0, 0, -s * 0.35), blink(leucht(P(GE.perle, GOLD, s * 0.21, 1.46, 0.03, 0.07)), s + 1), arms(P(GE.cap, c, s * 0.37, 0.54, 0.05, 0.11, 0.16, 0.11, -0.3, 0, s * 0.5), s, 0.68), arms(P(GE.perle, h, s * 0.44, 0.4, 0.1, 0.075), s, 0.68), legs(P(GE.perle, d, s * 0.15, 0.07, 0.08, 0.13, 0.075, 0.19), s, 0.4));
  for (const [f, y, r] of [[2.4, 0.36, 0.335], [3.6, 0.5, 0.29], [3.1, 0.85, 0.32], [4.1, 0.26, 0.335], [1.9, 0.62, 0.262], [2.7, 1.08, 0.275]]) p.push(zart(P(GE.perle, d, Math.sin(f) * r, y, Math.cos(f) * r, 0.065, 0.065, 0.02, 0, f, 0)));
  return add(build(p), x, z, { v: 1, cols: [cCyl(0.65, 0.3)], walk: walkState([0.8, 1.6], 0.15, { hop: 8 }) });
}
function robot(x, z) {   // rollt auf einem Rad: Bildschirmgesicht, Greifarme, Knöpfe, Warnlicht
  const c = pick(['#e3e7ee', '#ffd23f', '#4f8bff']), a = c === '#ffd23f' ? '#4f8bff' : ORANGE, d = shade(c, 0.78), p = [P(GE.rbox, c, 0, 0.62, 0, 0.6, 0.58, 0.5), P(GE.box, d, 0, 0.365, 0, 0.5, 0.07, 0.42), P(GE.rbox, DUNKEL, 0, 0.72, 0.235, 0.48, 0.28, 0.07), leucht(P(GE.box, EIS, 0, 0.645, 0.275, 0.16, 0.025, 0.02)),
    P(GE.box, d, 0, 0.47, 0.25, 0.42, 0.13, 0.03), P(GE.cylLo, d, 0, 0.94, 0, 0.13, 0.07, 0.13), P(GE.cylLo, DUNKEL, 0, 1.06, 0, 0.02, 0.24, 0.02), blink(leucht(P(GE.perle, ROT, 0, 1.2, 0, 0.07))), P(GE.box, DUNKEL, 0, 0.66, -0.255, 0.34, 0.3, 0.03), P(BLITZ, GOLD, 0, 0.66, -0.28, 0.24, 0.24, 0.03, 0, Math.PI),
    P(GE.cyl, DUNKEL, 0, 0.17, 0, 0.17, 0.32, 0.17, 0, 0, HI), P(GE.cyl, HELL, 0, 0.17, 0, 0.1, 0.35, 0.1, 0, 0, HI)];
  [ROT, GOLD, '#5ccf3f'].forEach((q, i) => p.push(P(GE.blob, q, -0.12 + i * 0.12, 0.47, 0.275, 0.032)));
  for (const s of [-1, 1]) p.push(leucht(P(GE.box, EIS, s * 0.11, 0.75, 0.275, 0.09, 0.1, 0.02)), P(GE.cylLo, d, s * 0.33, 0.7, 0, 0.1, 0.08, 0.1, 0, 0, HI), P(GE.box, d, s * 0.21, 0.24, 0, 0.05, 0.24, 0.12), arms(P(GE.box, GRAU, s * 0.4, 0.55, 0.06, 0.07, 0.34, 0.07, -0.35), s, 0.7), arms(P(GE.box, a, s * 0.4, 0.38, 0.13, 0.11, 0.07, 0.11, -0.35), s, 0.7), arms(P(GE.box, a, s * 0.36, 0.3, 0.17, 0.03, 0.12, 0.06, -0.35), s, 0.7), arms(P(GE.box, a, s * 0.44, 0.3, 0.17, 0.03, 0.12, 0.06, -0.35), s, 0.7));
  return add(build(p), x, z, { v: 1, cols: [cBox(0.3, 0.62, 0.28)], walk: walkState([1.0, 1.8], 0.02, { hop: 20 }) });
}

// ---------- Kleinkram ----------
const FLASCHE = lathe([[0, 0], [0.15, 0], [0.18, 0.04], [0.18, 0.7], [0.15, 0.82], [0.08, 0.9], [0.08, 0.98], [0, 0.98]], 14);
function small(x, z) {   // Mondstein, Kristall, Sauerstoffflasche, Probenkoffer, Leuchtkegel
  const k = rnd();
  if (k < 0.3) { const r = R(0.22, 0.4), c = pick(['#9a9eb0', '#b9bccb', '#80859a']); return add(build([...fels(c, 0, r * 0.78, 0, r, r * 0.9), ...fels(shade(c, 0.9), r * 0.95, r * 0.2, r * 0.3, r * 0.26, r * 0.22, false), ...fels(c, -r * 0.8, r * 0.15, r * 0.6, r * 0.2, r * 0.17, false)]), x, z, { v: 1, ry: R(0, 6.28), cols: [cBall(r * 0.9, 0, r * 0.85)] }); }
  if (k < 0.55) { const c = pick(GLOW), d = shade(c, 0.82); return add(build([spitze(c, 0, 0, 0, 0.17, 0.92), spitze(d, 0.12, 0.02, 0.04, 0.1, 0.56, 0, 0, -0.42), spitze(d, -0.09, 0.02, 0.08, 0.085, 0.44, 0.35, 0, 0.35), spitze(c, -0.02, 0.02, -0.11, 0.08, 0.36, -0.5), ...fels(FELSGRAU, 0, 0.02, 0, 0.23, 0.1, false)]),
    x, z, { v: 1, ry: R(0, 6.28), cols: [cCyl(0.45, 0.18)] }); }
  if (k < 0.72) { const a = pick(ACC), p = [gl(P(FLASCHE, WEISS), 0.6), P(GE.cyl, a, 0, 0.5, 0, 0.188, 0.13, 0.188), P(GE.cyl, a, 0, 0.09, 0, 0.188, 0.06, 0.188), P(GE.cylLo, DUNKEL, 0, 1.02, 0, 0.055, 0.1, 0.055), P(GE.ring, ROT, 0, 1.09, 0, 0.1, 0.1, 0.12, HI), P(GE.cylLo, GRAU, 0, 0.96, 0.1, 0.06, 0.05, 0.06, HI), P(GE.cylLo, WEISS, 0, 0.96, 0.127, 0.045, 0.02, 0.045, HI)];
    schrift(p, 'O', 0, 0.2, 0.183, 0.17, DUNKEL); return add(build(p), x, z, { v: 1, cols: [cCyl(0.5, 0.18)] }); }
  if (k < 0.88) { const c = pick(['#ff8a3d', '#e3e7ee', '#ffd23f']), d = shade(c, 0.72), p = [P(GE.rbox, c, 0, 0.22, 0, 0.8, 0.42, 0.5), P(GE.box, d, 0, 0.28, 0, 0.81, 0.03, 0.51), P(GE.box, DUNKEL, 0, 0.51, 0, 0.3, 0.04, 0.07), P(GE.box, WEISS, 0, 0.17, 0.25, 0.24, 0.12, 0.02), P(STERN, d, 0, 0.17, 0.262, 0.05, 0.05, 0.01)];
    for (const s of [-1, 1]) p.push(P(GE.box, DUNKEL, s * 0.13, 0.465, 0, 0.04, 0.08, 0.05), P(GE.box, GRAU, s * 0.25, 0.28, 0.255, 0.09, 0.12, 0.03), P(GE.box, DUNKEL, s * 0.37, 0.22, 0.22, 0.09, 0.4, 0.09), P(GE.box, DUNKEL, s * 0.37, 0.22, -0.22, 0.09, 0.4, 0.09));
    return add(build(p), x, z, { v: 1, ry: R(0, 6.28), cols: [cBox(0.4, 0.24, 0.25)] }); }
  return add(build([P(GE.box, DUNKEL, 0, 0.04, 0, 0.5, 0.08, 0.5), P(GE.cyl, shade(ORANGE, 0.85), 0, 0.1, 0, 0.21, 0.06, 0.21), P(GE.cone, ORANGE, 0, 0.38, 0, 0.19, 0.6, 0.19), P(tube(0.115, 0.15, 0.11, 12), WEISS, 0, 0.26, 0), P(tube(0.062, 0.09, 0.09, 12), WEISS, 0, 0.45, 0), blink(leucht(P(GE.perle, EIS, 0, 0.7, 0, 0.075)), LR(0, 3))]),
    x, z, { v: 1, cols: [cBox(0.25, 0.04, 0.25), cCone(0.3, 0.2, 0, 0.35)] });
}
function rock(x, z) {   // größerer Felsbrocken mit abgeplatzten Steinen
  const r = R(0.6, 0.95), c = pick(['#9a9eb0', '#b9bccb', '#80859a']), p = [...fels(c, 0, r * 0.72, 0, r, r * 0.86), ...fels(shade(c, 0.9), r * 0.72, r * 0.36, r * 0.3, r * 0.5, r * 0.42)];
  for (const [f, q] of [[2.2, 0.16], [2.9, 0.1], [4.6, 0.13]]) p.push(...fels(c, Math.cos(f) * r * 1.02, r * q * 0.7, Math.sin(f) * r * 1.02, r * q, r * q * 0.8, false));
  return add(build(p), x, z, { v: 3, ry: R(0, 6.28), cols: [cBall(r * 0.85, 0, r * 0.75)] });
}
function crystals(x, z) {   // Kristallgruppe auf einem Felssockel
  const c = pick(GLOW), d = shade(c, 0.82), p = [...fels(FELSGRAU, 0, 0.14, 0, 0.6, 0.27, false)];
  for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283, h = R(0.6, 1.2); p.push(spitze(i % 2 ? c : d, Math.cos(a) * 0.2, 0.1, Math.sin(a) * 0.2, 0.19, 0.1 + h * 1.5, Math.sin(a) * 0.32, 0, -Math.cos(a) * 0.32), spitze(i % 2 ? d : c, Math.cos(a + 0.6) * 0.42, 0.12, Math.sin(a + 0.6) * 0.42, 0.08, 0.36, Math.sin(a + 0.6) * 0.5, 0, -Math.cos(a + 0.6) * 0.5)); }
  p.push(spitze(shade(c, 1.12), 0, 0.1, 0, 0.27, 2.1));
  return add(build(p), x, z, { v: 3, ry: R(0, 6.28), cols: [cCyl(0.4, 0.6), cCyl(0.6, 0.25, 0, 1.2)] });
}
const ZELLEN = new THREE.BoxGeometry(1, 1, 1, 8, 1, 4), STREIF = extrudeXY([[-0.5, -0.5], [-0.05, -0.5], [0.5, 0.5], [0.05, 0.5]]).rotateX(-HI);
// Solarfläche b × t aus einzelnen Zellen mit Rahmen, liegt flach um (0 | 0 | 0)
function solarflaeche(b, t) { const p = [P(ZELLEN, '#2a3a7a', 0, 0.045, 0, b - 0.14, 0.05, t - 0.14), P(GE.box, HELL, 0, 0, 0, b, 0.08, t), zart(P(STREIF, '#5f7ed6', b * 0.2, 0.072, 0, t * 0.62, 0.012, t - 0.16)), zart(P(STREIF, '#5f7ed6', b * 0.34, 0.072, 0, t * 0.3, 0.012, t - 0.16))];
  for (let i = 1; i < 4; i++) p.push(zart(P(GE.box, '#9fb6ee', -b / 2 + i * b / 4, 0.075, 0, 0.025, 0.015, t - 0.14))); p.push(zart(P(GE.box, '#9fb6ee', 0, 0.075, 0, b - 0.14, 0.015, 0.025))); return p; }
function solar(x, z, ry = 0) {   // Solarpanel: Zellen mit Glanz, Rahmen, Streben, Gelenk und Kontrolllampe
  const p = kippen([...solarflaeche(2.6, 1.6), P(GE.box, GRAU, 0, -0.09, 0, 2.2, 0.08, 0.1), P(GE.box, GRAU, -0.7, -0.09, 0, 0.1, 0.08, 1.4), P(GE.box, GRAU, 0.7, -0.09, 0, 0.1, 0.08, 1.4)], 0.5, 0, 1.62, 0);
  const w = p[0]; w.paint = (a, b, c) => { const v = (c * Math.cos(0.5) - (b - 1.62) * Math.sin(0.5)) / 1.46 + 0.5; return (Math.floor((a / 2.46 + 0.5) * 8) + Math.floor(v * 4)) % 2 ? '#34489a' : '#28367a'; };
  p.push(P(GE.cyl, GRAU, 0, 0.05, 0, 0.42, 0.1, 0.42), P(GE.sockel, STAHL, 0, 0.19, 0, 0.26, 0.18, 0.26), P(GE.cylLo, HELL, 0, 0.85, 0, 0.075, 1.2, 0.075), P(GE.cylLo, DUNKEL, 0, 1.47, 0, 0.11, 0.5, 0.11, 0, 0, HI), stab(GE.box, GRAU, [0, 0.95, 0.03], [0, 1.45, -0.42], 0.05), P(GE.box, STAHL, 0, 0.7, 0.1, 0.24, 0.3, 0.12), leucht(P(GE.box, '#5ccf3f', 0, 0.76, 0.165, 0.1, 0.05, 0.02)));
  for (const f of [0.8, 2.4, 3.9, 5.5]) p.push(zart(P(GE.cylLo, DUNKEL, Math.cos(f) * 0.33, 0.11, Math.sin(f) * 0.33, 0.04, 0.03, 0.04)));
  return add(build(p), x, z, { v: 4, ry, cols: [cCyl(0.1, 0.35), cCyl(0.7, 0.08, 0, 0.8), cBox(1.3, 0.3, 0.75, 0, 1.6)] });
}
function smallDish(x, z, ry = R(0, 6.28)) {   // Antenne mit Paneelen und Empfänger auf drei Streben
  return add(build([...schuessel(0.92, 0, 1.24, 0.06, 0.6, LR(0, 3)), P(GE.sockel, GRAU, 0, 0.09, 0, 0.38, 0.18, 0.38), P(GE.cyl, HELL, 0, 0.6, 0, 0.13, 0.9, 0.13), P(GE.cyl, DUNKEL, 0, 0.28, 0, 0.17, 0.12, 0.17), P(GE.cylLo, DUNKEL, 0, 1.12, 0, 0.14, 0.44, 0.14, 0, 0, HI), P(GE.box, STAHL, 0, 0.72, 0.17, 0.26, 0.34, 0.14), leucht(P(GE.box, EIS, 0, 0.78, 0.245, 0.16, 0.1, 0.02))]), x, z,
    { v: 3, ry, cols: [cCyl(0.5, 0.2), cCyl(0.15, 0.9, 0, 1.35, 0.15, 0.6)] });
}
function crate(x, z, ry = R(0, 6.28)) {   // Transportkiste: Kantenschutz, Deckel, Verschluss, Aufschrift
  const c = pick(['#e3e7ee', '#ff8a3d', '#4f8bff']), d = shade(c, 0.8), t = c === '#e3e7ee' ? DUNKEL : WEISS, wort = lpick(['LUNA', 'FRACHT', 'PROBEN', '', '']), p = [P(GE.box, c, 0, 0.49, 0, 0.94, 0.94, 0.94), P(GE.box, d, 0, 0.74, 0, 0.96, 0.035, 0.96), P(GE.box, shade(c, 1.08), 0, 0.975, 0, 0.62, 0.05, 0.62), P(GE.box, DUNKEL, 0, 1.01, 0, 0.3, 0.03, 0.08)];
  for (const a of [-1, 1]) { for (const b of [-1, 1]) p.push(P(GE.box, DUNKEL, a * 0.435, 0.5, b * 0.435, 0.15, 1.0, 0.15)); p.push(P(GE.box, GOLD, 0, 0.74, a * 0.485, 0.2, 0.16, 0.03), P(GE.box, d, a * 0.475, 0.36, 0, 0.02, 0.1, 0.7), P(GE.box, d, a * 0.475, 0.58, 0, 0.02, 0.1, 0.7)); }
  for (const f of [0, Math.PI]) { const g = []; if (wort) schrift(g, wort, 0, 0.36, 0.475, wort.length > 4 ? 0.135 : 0.19, t); else for (let i = 0; i < 4; i++) g.push(zart(P(GE.box, i % 2 ? DUNKEL : GOLD, -0.255 + i * 0.17, 0.42, 0.475, 0.17, 0.14, 0.02))); p.push(...gruppe(g, 0, 0, 0, f)); }
  return add(build(p), x, z, { v: 2, ry, cols: [cBox(0.5, 0.5, 0.5)] });
}
function fuelTank(x, z, ry = R(0, 6.28)) {   // liegender Tank: rollt. Bänder, Schweißnähte, Ventil und Gefahrenzeichen
  const c = pick(['#ffffff', '#ff8a3d', '#e3e7ee']), a = pick(ACC), d = shade(c, 0.8), p = [gl(P(GE.cylHi, c, 0, 0.75, 0, 0.7, 2.5, 0.7, 0, 0, HI), 0.5)];
  for (const s of [-1, 1]) p.push(gl(P(GE.sph, c, s * 1.25, 0.75, 0, 0.42, 0.7, 0.7), 0.5), P(GE.cylHi, a, s * 0.86, 0.75, 0, 0.72, 0.2, 0.72, 0, 0, HI), zart(P(GE.cylHi, d, s * 0.42, 0.75, 0, 0.706, 0.035, 0.706, 0, 0, HI)), P(GE.cyl, GRAU, s * 1.63, 0.75, 0, 0.17, 0.1, 0.17, 0, 0, HI), P(GE.box, GOLD, 0, 0.75, s * 0.71, 0.4, 0.4, 0.03, 0, 0, 0.7854), P(GE.cone, '#ff4136', 0, 0.77, s * 0.732, 0.1, 0.24, 0.02));
  p.push(P(GE.cyl, GRAU, 0, 1.48, 0, 0.15, 0.16, 0.15), P(GE.cylLo, DUNKEL, 0, 1.6, 0, 0.04, 0.12, 0.04), P(GE.ring, ROT, 0, 1.67, 0, 0.16, 0.16, 0.2, HI), P(GE.cylLo, STAHL, 0.3, 1.49, 0, 0.08, 0.12, 0.08));
  return add(build(p), x, z, { v: 5, ry, cols: [cCyl(1.6, 0.7, 0, 0.7, 0, 0, HI)] });
}
function mast(x, z) {   // Antennenmast: Gitter aus drei Stielen, orange-weiß, mit Dipolen und Warnlicht
  const p = [P(GE.sockel, GRAU, 0, 0.12, 0, 0.45, 0.24, 0.45), P(GE.cyl, STAHL, 0, 0.28, 0, 0.32, 0.1, 0.32)], n = 8, q = (i, k) => { const r = 0.24 - 0.17 * i / n, f = k * 2.0944; return [Math.sin(f) * r, 0.3 + i * 0.75, Math.cos(f) * r]; };
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) p.push(stab(GE.box, i >> 1 & 1 ? WEISS : ORANGE, q(i, k), q(i + 1, k), 0.055), zart(stab(GE.box, GRAU, q(i, k), q(i + 1, (k + 1) % 3), 0.028), 0.01));
  for (const [y, b] of [[5.25, 1.4], [4.45, 1.0]]) { p.push(P(GE.box, HELL, 0, y, 0, b, 0.06, 0.06)); for (let i = 0; i < 5; i++) p.push(P(GE.box, HELL, (i - 2) * b * 0.24, y, 0, 0.035, 0.035, 0.42 - Math.abs(i - 2) * 0.07)); }
  p.push(P(GE.cylLo, HELL, 0, 6.32, 0, 0.09, 0.08, 0.09), blink(leucht(P(GE.perle, ROT, 0, 6.43, 0, 0.13)), 0), P(GE.box, STAHL, 0, 1.1, 0.2, 0.26, 0.36, 0.16));
  return add(build(p), x, z, { v: 3, ry: R(0, 6.28), cols: [cCyl(0.15, 0.4), cCyl(3.0, 0.2, 0, 3.3)] });
}
// Tuch mit Loch-Wappen an einer Querstange (auf dem Mond weht kein Wind). x | y = Mitte des Tuchs
const tuch = (x, y, z, b, h) => { const p = [P(FAHNE, WEISS, x, y, z, b, h, 1), P(GE.cylLo, HELL, x, y + h / 2 + 0.02, z, 0.025, b, 0.025, 0, 0, HI)]; for (const s of [-1, 1]) p.push(P(GE.cyl, INK, x, y, z + 0.02 + s * 0.035, h * 0.3, 0.04, h * 0.3, HI), P(GE.ring, '#2fd3b9', x, y, z + 0.02 + s * 0.045, h * 0.33, h * 0.33, 0.3)); return p; };
function flag(x, z) {   // Fahne der Basis
  return add(build([...tuch(0.58, 2.05, 0, 1.1, 0.72), P(GE.cylLo, HELL, 0, 1.24, 0, 0.04, 2.48, 0.04), P(GE.perle, GOLD, 0, 2.53, 0, 0.07), ...fels('#9a9eb0', 0.12, 0.06, 0.06, 0.2, 0.13, false), ...fels(FELSGRAU, -0.13, 0.05, 0.03, 0.17, 0.12, false), ...fels('#b9bccb', 0.0, 0.05, -0.13, 0.16, 0.12, false)]),
    x, z, { v: 2, ry: R(-0.8, 0.8), cols: [cCyl(1.2, 0.06), cBox(0.55, 0.35, 0.05, 0.55, 2.05)] });
}
const KABEL = bogen([[0, 0], [0.2, -0.22], [0.24, -0.5], [0.06, -0.62], [-0.06, -0.4]], 0.028, 12, 5);
function charger(x, z, ry = 0) {   // Ladesäule: Bildschirm, Blitz, Kabel mit Stecker, Lichtleiste
  return add(build([P(GE.box, GRAU, 0, 0.05, 0, 0.72, 0.1, 0.54), P(GE.rbox, HELL, 0, 0.75, 0, 0.52, 1.4, 0.36), P(GE.box, DUNKEL, 0, 1.08, 0.17, 0.38, 0.36, 0.04), leucht(P(GE.box, EIS, 0, 1.08, 0.19, 0.31, 0.28, 0.02)), zart(P(GE.box, DUNKEL, -0.04, 1.02, 0.202, 0.16, 0.04, 0.01)), zart(P(GE.box, DUNKEL, 0, 1.14, 0.202, 0.22, 0.04, 0.01)), P(BLITZ, GOLD, 0, 0.55, 0.19, 0.42, 0.42, 0.03),
    blink(leucht(P(GE.box, '#5ccf3f', 0, 1.49, 0, 0.38, 0.06, 0.24)), LR(0, 3)), P(GE.box, DUNKEL, 0.27, 1.0, 0, 0.06, 0.24, 0.16), P(KABEL, DUNKEL, 0.3, 0.98, 0, 1), P(GE.box, ORANGE, 0.31, 1.04, 0, 0.1, 0.2, 0.09)]),
    x, z, { v: 2, ry, cols: [cBox(0.25, 0.7, 0.18)] });
}
function bigCrystal(x, z) {   // große Kristallformation (wie ein Baum: hoch, wackelt und kippt)
  const c = pick(GLOW), d = shade(c, 0.82), h = R(2.4, 3.4), p = [...fels(FELSGRAU, 0, 0.26, 0, 0.98, 0.42, false), spitze(shade(c, 1.1), 0, 0.15, 0, 0.45, h + 0.15)];
  for (let i = 0; i < 4; i++) { const a = i / 4 * 6.283 + 0.4, k = R(0.45, 0.7); p.push(spitze(i % 2 ? d : c, Math.cos(a) * 0.4, 0.18, Math.sin(a) * 0.4, 0.28, h * k * 0.98, Math.sin(a) * 0.37, 0, -Math.cos(a) * 0.37), spitze(i % 2 ? c : d, Math.cos(a + 0.75) * 0.72, 0.16, Math.sin(a + 0.75) * 0.72, 0.13, 0.62, Math.sin(a + 0.75) * 0.55, 0, -Math.cos(a + 0.75) * 0.55)); }
  return add(build(p), x, z, { v: 9, ry: R(0, 6.28), s: h < 2.9 ? 1.5 : 2.1, cols: [cCyl(0.35, 0.9), cCyl(h * 0.45, 0.45, 0, 0.3 + h / 2)] });
}
function cargoPod(x, z) {   // Frachtkapsel: Rippen, Luke mit Bullauge, Griffrad oben, vier Füße
  const c = pick(['#e3e7ee', '#ffffff', '#ffd23f']), a = pick(ACC), d = shade(c, 0.82), p = [P(tube(0.9, 0.9, 1.9, 20), c, 0, 1.22, 0), P(GE.hemi, shade(c, 0.93), 0, 2.16, 0, 0.9, 0.44, 0.9), P(tube(0.925, 0.925, 0.26, 20), a, 0, 1.92, 0), P(tube(0.925, 0.925, 0.12, 20), a, 0, 0.42, 0), P(GE.cyl, GRAU, 0, 0.2, 0, 0.94, 0.14, 0.94),
    P(GE.cyl, GRAU, 0, 2.58, 0, 0.3, 0.12, 0.3), P(GE.cylLo, DUNKEL, 0, 2.68, 0, 0.05, 0.12, 0.05), P(GE.ring, ROT, 0, 2.74, 0, 0.17, 0.17, 0.2, HI), P(GE.rbox, DUNKEL, 0, 1.08, 0.85, 0.66, 1.0, 0.14), P(GE.rbox, a, 0, 1.08, 0.91, 0.52, 0.86, 0.08), P(GE.cyl, DUNKEL, 0, 1.24, 0.95, 0.16, 0.03, 0.16, HI), gl(P(GE.cyl, EIS, 0, 1.24, 0.965, 0.12, 0.03, 0.12, HI)), P(GE.box, HELL, 0.16, 0.92, 0.965, 0.06, 0.16, 0.04), blink(leucht(P(GE.perle, ROT, 0, 1.68, 0.92, 0.06)), LR(0, 3))];
  kreis(12, 0.905, (q, w, f, i) => { if (i) p.push(P(GE.box, d, q, 1.12, w, 0.07, 1.28, 0.05, 0, f, 0)); }); kreis(4, 0.86, (q, w, f) => p.push(P(GE.box, DUNKEL, q, 0.1, w, 0.26, 0.2, 0.3, 0, f, 0)), HI / 2);
  return add(build(p), x, z, { v: 8, cols: [cCyl(1.3, 0.9)] });
}
function moonLamp(x, z) { return lamp(x, z, '#e3e7ee', pick(['#7fe3ff', '#fff3a8'])); }

// ---------- Fahrzeuge und Gebäude ----------
const WANNE = extrudeXY([[-1.62, 0.64], [1.5, 0.64], [1.74, 0.84], [1.66, 1.06], [1.04, 1.2], [-1.66, 1.2], [-1.73, 0.88]]), BUEGEL = bogen([[-0.58, 0], [-0.58, 0.62], [-0.45, 0.8], [0.45, 0.8], [0.58, 0.62], [0.58, 0]], 0.045, 16, 5);
export function rover(x, z, ry, drive) {   // Mond-Rover (vorne = +x): offenes Cockpit, sechs Stollenräder mit Kotflügeln, Ladefläche, Antenne
  const c = pick(['#ffffff', '#ffd23f', '#e3e7ee']), a0 = pick(ACC), a = a0 === c ? '#4f8bff' : a0, d = shade(c, 0.8), lad = lpick([0, 1, 2]), p = [gl(P(WANNE, c, 0, 0, 0, 1, 1, 1.24), 0.4), P(GE.box, DUNKEL, 0, 0.62, 0, 3.0, 0.1, 0.96), P(GE.box, a, -0.02, 0.98, 0, 3.36, 0.09, 1.27), P(GE.box, DUNKEL, 0.4, 1.205, 0, 1.14, 0.03, 1.06),
    P(GE.box, a, 0.95, 1.28, 0, 0.26, 0.2, 1.16), gl(P(GE.box, EIS, 1.07, 1.56, 0, 0.04, 0.44, 1.12, 0, 0, 0.32), 1), P(GE.box, HELL, 1.0, 1.79, 0, 0.06, 0.05, 1.18), P(GE.cylLo, DUNKEL, 0.76, 1.44, 0, 0.022, 0.24, 0.022, 0, 0, 0.5), P(GE.perle, ROT, 0.7, 1.56, 0, 0.05), P(BUEGEL, HELL, -0.3, 1.2, 0, 1, 1, 1, 0, HI),
    P(GE.box, HELL, -1.0, 1.23, 0, 1.24, 0.06, 1.16), P(GE.box, DUNKEL, -1.74, 0.92, 0, 0.04, 0.24, 0.5), P(GE.box, WEISS, 1.72, 0.84, 0, 0.05, 0.14, 0.4, 0, 0, 0.35),
    P(GE.cylLo, DUNKEL, -1.45, 1.72, 0.42, 0.035, 1.0, 0.035), ...schuessel(0.36, -1.45, 2.2, 0.42, 0.55, LR(0, 3)), P(GE.box, DUNKEL, -1.52, 1.95, -0.48, 0.022, 1.5, 0.022), blink(leucht(P(GE.blob, ROT, -1.52, 2.72, -0.48, 0.05)), LR(0, 3))];
  for (const q of [-0.29, 0.29]) { p.push(P(GE.rbox, a, 0.12, 1.29, q, 0.44, 0.13, 0.42), P(GE.rbox, a, -0.13, 1.55, q, 0.13, 0.56, 0.42)); if (drive ? q < 0 || chance(0.6) : chance(0.18)) p.push(...gruppe(pilot(), 0.12, 1.35, q, HI)); }
  for (const s of [-1, 1]) { p.push(leucht(P(GE.cylLo, LICHT, 1.7, 0.98, s * 0.46, 0.1, 0.08, 0.1, 0, 0, HI)), P(GE.box, ROT, -1.74, 0.95, s * 0.46, 0.04, 0.12, 0.2), P(GE.box, GRAU, 0.55, 0.53, s * 0.45, 1.16, 0.09, 0.07, 0, 0, 0.1), P(GE.box, GRAU, -0.55, 0.53, s * 0.45, 1.16, 0.09, 0.07, 0, 0, -0.1));
    for (const w of [1.1, 0, -1.1]) p.push(P(GE.box, a, w, 0.92, s * 0.7, 0.7, 0.05, 0.36), P(GE.box, a, w + 0.42, 0.86, s * 0.7, 0.18, 0.05, 0.36, 0, 0, -0.7), P(GE.box, a, w - 0.42, 0.86, s * 0.7, 0.18, 0.05, 0.36, 0, 0, 0.7)); }
  if (lad === 0) p.push(P(GE.box, ORANGE, -0.72, 1.5, -0.26, 0.5, 0.48, 0.48), P(GE.box, DUNKEL, -0.72, 1.5, -0.26, 0.1, 0.5, 0.5), P(GE.box, '#4f8bff', -0.78, 1.45, 0.3, 0.4, 0.38, 0.42), P(GE.box, WEISS, -0.78, 1.45, 0.3, 0.42, 0.07, 0.44), P(GE.box, STAHL, -1.25, 1.4, -0.1, 0.34, 0.28, 0.6));
  else if (lad === 1) for (const s of [-1, 1]) p.push(gl(P(GE.cap, WEISS, -0.95, 1.47, s * 0.27, 0.42, 0.55, 0.42, 0, 0, HI), 0.6), P(GE.cyl, a, -0.75, 1.47, s * 0.27, 0.218, 0.09, 0.218, 0, 0, HI), P(GE.cyl, a, -1.15, 1.47, s * 0.27, 0.218, 0.09, 0.218, 0, 0, HI));
  else { const k = lpick(GLOW); p.push(P(GE.box, STAHL, -0.9, 1.38, 0, 0.86, 0.24, 0.9), P(GE.box, DUNKEL, -0.9, 1.505, 0, 0.74, 0.02, 0.78), spitze(k, -0.75, 1.46, -0.15, 0.15, 0.72, 0.1, 0, 0.2), spitze(shade(k, 0.82), -1.02, 1.46, 0.12, 0.12, 0.52, 0.3, 0, 0.3), spitze(shade(k, 0.9), -0.72, 1.46, 0.22, 0.09, 0.36, 0.2, 0, -0.3)); }
  wheels(p, [[1.1, 0.68], [0, 0.68], [-1.1, 0.68], [1.1, -0.68], [0, -0.68], [-1.1, -0.68]], 0.42, 0.3, '#4a5268', HELL, 9);
  return add(build(p), x, z, { v: 14, ry, cols: [cBox(1.65, 0.62, 1.08, 0, 0.62), cBox(0.7, 0.35, 0.7, 0.6, 1.45)], ...(drive ? { drive } : {}) });
}
const KANZEL = extrudeXY([[-1.0, -0.62], [1.0, -0.62], [1.16, -0.3], [1.16, 0.28], [0.7, 0.66], [-0.7, 0.66], [-1.16, 0.28], [-1.16, -0.3]]), DREIECK = extrudeXY([[-0.3, 0.2], [0.28, 0.26], [0.1, -0.26]]);
function lander(x, z) {   // Landefähre: Unterteil in Goldfolie, vier Beine mit Tellern, Leiter, Kabine mit Dreiecksfenstern, Steuerdüsen
  const F = ['#e0b040', '#f0c653', '#cc982c', '#ffe08a'], folie = gl(P(FOLIE, F[0], 0, 2.2, 0, 1.66, 1.5, 1.66), 0.9); folie.paint = (a, b, c) => F[Math.abs(Math.floor(Math.sin(a * 12.9 + b * 78.2 + c * 37.7) * 43758)) % 4];
  const p = [folie, P(tube(1.66, 1.66, 0.12, 16), DUNKEL, 0, 2.98, 0), P(tube(1.6, 1.6, 0.12, 16), DUNKEL, 0, 1.43, 0), P(KANZEL, HELL, 0, 3.68, 0, 1, 1, 1.8), P(KANZEL, WEISS, 0, 3.68, 0.92, 0.96, 0.96, 0.08), P(KANZEL, STAHL, 0, 3.68, -0.92, 0.96, 0.96, 0.08), P(DUESE, '#4d5566', 0, 0.62, 0, 0.72, 0.85, 0.72), P(GE.rbox, DUNKEL, 0, 3.46, 0.97, 0.72, 0.76, 0.06), P(GE.rbox, STAHL, 0, 3.46, 1.0, 0.6, 0.64, 0.05), P(GE.cylLo, GOLD, 0.18, 3.46, 1.04, 0.05, 0.04, 0.05, HI),
    P(GE.box, STAHL, 0, 3.02, 1.25, 0.9, 0.08, 0.66), P(GE.cyl, GRAU, 0, 4.42, -0.15, 0.46, 0.2, 0.46), P(GE.cyl, DUNKEL, 0, 4.54, -0.15, 0.32, 0.08, 0.32), P(GE.cylLo, GRAU, 0.68, 4.55, 0.25, 0.035, 0.5, 0.035), ...schuessel(0.42, 0.68, 4.8, 0.25, 0.55, 1), P(GE.box, DUNKEL, -0.7, 4.85, -0.5, 0.025, 1.0, 0.025), blink(leucht(P(GE.blob, ROT, -0.7, 5.38, -0.5, 0.06)), 0), ...gruppe(tuch(0, 0, 0, 0.62, 0.4), -0.05, 2.25, 1.68)];
  for (const s of [-1, 1]) { p.push(P(DREIECK, DUNKEL, s * 0.68, 3.95, 0.97, 1.15, 1.15, 0.05, 0, s > 0 ? 0 : Math.PI), gl(P(DREIECK, EIS, s * 0.68, 3.95, 0.99, 0.9, 0.9, 0.05, 0, s > 0 ? 0 : Math.PI), 1)); for (const q of [-1, 1]) p.push(P(GE.box, GRAU, s * 1.22, 3.72, q * 0.62, 0.22, 0.24, 0.24), P(GE.cone, DUNKEL, s * 1.22, 3.92, q * 0.62, 0.09, 0.18, 0.09, Math.PI), P(GE.cone, DUNKEL, s * 1.38, 3.72, q * 0.62, 0.09, 0.18, 0.09, 0, 0, s * HI)); }
  for (let i = 0; i < 4; i++) { const a = i * HI + HI / 2, ox = Math.cos(a), oz = Math.sin(a), k = 0.42;
    p.push(stab(GE.cylLo, HELL, [ox * 1.45, 2.7, oz * 1.45], [ox * 2.36, 0.16, oz * 2.36], 0.085), P(GE.sockel, GRAU, ox * 2.4, 0.07, oz * 2.4, 0.42, 0.14, 0.42), P(GE.perle, DUNKEL, ox * 2.38, 0.18, oz * 2.38, 0.11));
    for (const s of [-1, 1]) p.push(stab(GE.box, GRAU, [Math.cos(a + s * k) * 1.6, 1.55, Math.sin(a + s * k) * 1.6], [ox * 2.12, 0.85, oz * 2.12], 0.06));
    if (i === 1) for (let j = 0; j < 6; j++) { const t = 0.12 + j * 0.15, m = [ox * (1.55 + 0.9 * t), 2.6 - 2.4 * t, oz * (1.55 + 0.9 * t)]; p.push(P(GE.box, WEISS, m[0] + ox * 0.08, m[1], m[2] + oz * 0.08, 0.5, 0.045, 0.045, 0, HI - a, 0)); } }   // Leiter
  const cols = [cCyl(0.8, 1.6, 0, 2.2), cBox(1.1, 0.65, 1.0, 0, 3.6)];
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4; cols.push(cBox(0.3, 0.1, 0.3, Math.cos(a) * 2.4, 0.1, Math.sin(a) * 2.4)); }
  return add(build(p), x, z, { v: 18, ry: R(0, 6.28), cols });
}
const KUPPEL = new THREE.SphereGeometry(1, 32, 8, 0, Math.PI * 2, 0, HI);
function dome(x, z, r = R(3, 4.2)) {   // Wohnkuppel: Paneele mit Rippen, erleuchtete Bullaugen, Schleuse mit Tür und Rampe, Antenne
  const wand = pick(['#e8ecf5', '#f4f6fa', '#dde3ee']), w2 = shade(wand, 0.93), k = P(KUPPEL, wand, 0, 0.5, 0, r, r * 0.9, r), oben = 0.5 + r * 0.9, zs = r + 0.4; k.paint = (a, b, c) => (Math.floor((Math.atan2(c, a) / 6.28319 + 1) * 16) + Math.floor(Math.asin(Math.min(1, (b - 0.5) / (r * 0.9))) / HI * 8)) % 2 ? wand : w2;
  const p = [gl(k, 0.4), P(tube(r + 0.15, r + 0.25, 0.42, 32), GRAU, 0, 0.21, 0), P(tube(r + 0.08, r + 0.12, 0.12, 32), STAHL, 0, 0.48, 0), P(GE.cylHi, STAHL, 0, 0.9, zs, 0.8, 1.6, 0.8, HI), P(GE.box, GRAU, 0, 0.2, zs + 0.1, 1.5, 0.4, 1.5), P(GE.cyl, DUNKEL, 0, 0.92, zs + 0.81, 0.68, 0.06, 0.68, HI), P(GE.box, GRAU, 0, 0.09, zs + 1.2, 1.3, 0.08, 0.9, 0.16),
    P(GE.cyl, GRAU, 0, oben + 0.02, 0, 0.55, 0.16, 0.55), P(GE.cyl, STAHL, 0, oben + 0.14, 0, 0.36, 0.1, 0.36), P(GE.cylLo, DUNKEL, 0, oben + 0.55, 0, 0.035, 0.8, 0.035), blink(leucht(P(GE.perle, ROT, 0, oben + 1.0, 0, 0.11)), LR(0, 3))];
  for (let i = 0; i < 6; i++) { const a = (i + 0.5) / 6 * 6.283, e = 0.55, n = [Math.cos(a) * Math.cos(e), Math.sin(e) / 0.9, Math.sin(a) * Math.cos(e)], q = [Math.cos(a) * Math.cos(e) * r, 0.5 + Math.sin(e) * r * 0.9, Math.sin(a) * Math.cos(e) * r], s = (m, c, g, h) => P(GE.cyl, c, q[0] + n[0] * m, q[1] + n[1] * m, q[2] + n[2] * m, g, h, g, ...auf(...n));
    p.push(s(0.02, GRAU, 0.46, 0.16), s(0.05, DUNKEL, 0.38, 0.14), leucht(s(0.07, i % 3 ? '#ffe9a0' : '#bff0ff', 0.33, 0.13), 0.7)); }
  for (let i = 0; i < 12; i++) p.push(P(RIPPE, GRAU, 0, 0.5, 0, r * 1.003, r * 0.903, r * 1.003, 0, i / 12 * 6.28319, 0)); p.push(P(BREITE, GRAU, 0, 0.5 + r * 0.9 * 0.819, 0, r * 0.579, r, r * 0.579));
  p.push(P(tube(r * 0.962, r * 0.978, 0.24, 32), pick(ACC), 0, 0.5 + r * 0.25, 0));
  for (const q of [-0.62, -0.1, 0.42]) p.push(P(GE.cylHi, GRAU, 0, 0.9, zs + q + 0.3, 0.86, 0.1, 0.86, HI)); p.push(P(GE.cyl, ORANGE, 0, 0.92, zs + 0.845, 0.58, 0.05, 0.58, HI), P(GE.box, DUNKEL, 0, 0.92, zs + 0.87, 0.035, 1.14, 0.02)); for (const s of [-1, 1]) p.push(P(GE.box, WEISS, s * 0.12, 0.72, zs + 0.89, 0.05, 0.26, 0.05), gl(P(GE.rbox, EIS, s * 0.21, 1.12, zs + 0.87, 0.24, 0.3, 0.05), 0.95)); p.push( leucht(P(GE.box, LICHT, 0, 1.72, zs + 0.72, 0.6, 0.09, 0.2)));
  const pts = [];
  for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; pts.push(Math.cos(a) * (r + 0.25), 0, Math.sin(a) * (r + 0.25), Math.cos(a) * r * 0.707, 0.5 + r * 0.9 * 0.707, Math.sin(a) * r * 0.707); }
  pts.push(0, 0.5 + r * 0.9, 0);
  return add(build(p), x, z, { v: Math.round(r * r * 2), fade: true, cols: [cHull(pts), cCyl(0.8, 0.8, 0, 0.9, r + 0.4, Math.PI / 2)] });
}
function bigDish(x, z) {   // große Parabolantenne: Turm mit Tür, Balkon und Zahnkranz, Schüssel aus Paneelen
  const p = [...schuessel(4.3, 0, 5.75, -0.3, 0.6, 0), P(tube(2.2, 2.3, 0.4, 24), GRAU, 0, 0.2, 0), P(tube(1.9, 2.0, 0.24, 24), STAHL, 0, 0.5, 0), P(tube(0.85, 1.05, 4.0, 20), HELL, 0, 2.6, 0), P(tube(0.99, 1.02, 0.3, 20), '#4f8bff', 0, 2.1, 0), P(tube(1.25, 1.1, 0.16, 20), GRAU, 0, 4.3, 0), P(GE.cyl, DUNKEL, 0, 4.6, 0, 0.95, 0.3, 0.95), P(GE.rbox, STAHL, 0, 4.92, -0.2, 1.9, 0.56, 1.1),
    P(GE.box, DUNKEL, 0, 1.35, 1.0, 0.9, 1.55, 0.12), P(GE.box, ORANGE, 0, 1.33, 1.05, 0.72, 1.4, 0.08), gl(P(GE.box, EIS, 0, 1.68, 1.1, 0.4, 0.3, 0.03)), P(GE.box, LICHT, 0, 2.24, 1.08, 0.5, 0.1, 0.12), P(GE.box, STAHL, 0, 0.5, 1.9, 1.1, 0.28, 0.6), P(GE.box, STAHL, 1.45, 0.95, 0.5, 0.6, 0.8, 0.5), leucht(P(GE.box, EIS, 1.45, 1.1, 0.76, 0.34, 0.2, 0.02))];
  for (const s of [-1, 1]) p.push(P(GE.box, HELL, s * 1.05, 5.05, -0.35, 0.24, 0.72, 0.8), P(GE.cyl, ORANGE, s * 1.2, 5.16, -0.42, 0.32, 0.14, 0.32, 0, 0, HI), P(GE.cylLo, DUNKEL, s * 1.3, 5.16, -0.42, 0.11, 0.1, 0.11, 0, 0, HI));
  kreis(16, 0.98, (a, b, f) => p.push(P(GE.box, DUNKEL, a, 4.6, b, 0.12, 0.26, 0.12, 0, f, 0))); kreis(10, 1.2, (a, b, f) => p.push(P(GE.box, WEISS, a, 4.66, b, 0.05, 0.6, 0.05, 0, f, 0))); p.push(P(new THREE.TorusGeometry(1.2, 0.035, 5, 24).rotateX(HI), WEISS, 0, 4.96, 0)); for (let i = 0; i < 9; i++) p.push(P(GE.box, GRAU, -1.02 + i * 0.012, 0.75 + i * 0.42, 0.12, 0.06, 0.05, 0.4)); kreis(12, 2.05, (a, b) => p.push(zart(P(GE.cylLo, DUNKEL, a, 0.42, b, 0.07, 0.06, 0.07))));
  return add(build(p), x, z, { v: 25, ry: R(-0.8, 0.8), cols: [cCyl(0.3, 2.2), cCyl(2.1, 1.0, 0, 2.6), cCyl(0.5, 4.2, 0, 6.2, 0, 0.6)] });
}
function commTower(x, z) {   // Funkturm aus Gitter: hoch, kippt spektakulär
  const p = [P(GE.box, GRAU, 0, 0.2, 0, 2.3, 0.4, 2.3), P(GE.box, STAHL, 0, 0.5, 0, 2.0, 0.2, 2.0), P(GE.box, HELL, 0.1, 1.05, 0.95, 0.9, 0.9, 0.5), leucht(P(GE.box, EIS, 0.1, 1.2, 1.21, 0.5, 0.3, 0.02))], n = 10, h = i => 0.6 + i * 1.3, b = i => 0.8 - 0.6 * i / n, E = [[1, 1], [-1, 1], [-1, -1], [1, -1]], q = (i, k) => [E[k % 4][0] * b(i), h(i), E[k % 4][1] * b(i)];
  for (let i = 0; i < n; i++) { const f = (i >> 1) % 2 ? WEISS : '#ff5a4e'; for (let k = 0; k < 4; k++) p.push(stab(GE.box, f, q(i, k), q(i + 1, k), 0.13), stab(GE.box, HELL, q(i + 1, k), q(i + 1, k + 1), 0.07), zart(stab(GE.box, STAHL, q(i, k + (i % 2)), q(i + 1, k + 1 - (i % 2)), 0.055), 0.014)); }
  for (const i of [5, 8]) { const w = b(i) + 0.42; p.push(P(GE.box, GRAU, 0, h(i) + 0.05, 0, w * 2, 0.08, w * 2)); for (const s of [-1, 1]) p.push(P(GE.box, GOLD, 0, h(i) + 0.55, s * w, w * 2, 0.05, 0.05), P(GE.box, GOLD, s * w, h(i) + 0.55, 0, 0.05, 0.05, w * 2)); for (const [u, v] of E) p.push(P(GE.box, GOLD, u * w, h(i) + 0.3, v * w, 0.06, 0.56, 0.06)); }   // Plattformen mit Geländer
  for (const [y, a] of [[9, 0], [10.6, 2.1], [12, 4.2]]) { const g = [P(GE.cyl, HELL, 0, 0, 0.62, 0.55, 0.16, 0.55, HI), P(GE.cyl, WEISS, 0, 0, 0.72, 0.47, 0.05, 0.47, HI), P(GE.cylLo, DUNKEL, 0, 0, 0.84, 0.07, 0.24, 0.07, HI), P(GE.box, DUNKEL, 0, 0, 0.4, 0.14, 0.14, 0.4)]; p.push(...gruppe(g, 0, y, 0, a)); }
  p.push(P(GE.box, HELL, 0, h(n) + 0.06, 0, 0.56, 0.12, 0.56), P(GE.cylLo, DUNKEL, 0, 14.4, 0, 0.045, 1.5, 0.045), blink(leucht(P(GE.perle, ROT, 0, 15.2, 0, 0.2)), 0)); for (const [i, k] of [[4, 0], [7, 2]]) { const [a, y, c] = q(i, k); p.push(blink(leucht(P(GE.perle, ROT, a * 1.1, y, c * 1.1, 0.13)), k ? 1 : 2)); }
  return add(build(p), x, z, { v: 15, cols: [cBox(1.1, 0.3, 1.1, 0, 0.3), cCyl(6.5, 0.6, 0, 7.1)] });
}
const bogenScheibe = (a, b, d) => { const p = [], n = 8; for (let i = 0; i <= n; i++) { const f = a + (b - a) * i / n; p.push([Math.cos(f), Math.sin(f)]); } for (let i = n; i >= 0; i--) { const f = a + (b - a) * i / n; p.push([Math.cos(f) * (1 - d), Math.sin(f) * (1 - d)]); } return extrudeXY(p); };
const GLASWAND = bogenScheibe(0, 0.86, 0.025), GLASDACH = bogenScheibe(0.88, 1.52, 0.025);
function greenhouse(x, z, ry = 0) {   // Gewächshaus: Glastunnel mit offenen Dachklappen, darunter Salat, Tomaten, Möhren und Sonnenblumen im Pflanzenlicht
  const G = '#bff0e0', p = [P(GE.box, STAHL, 0, 0.06, 0, 8.1, 0.12, 5.0), P(GE.box, '#aeb7c8', 0, 0.13, 0, 7.8, 0.02, 4.5)];
  for (const [zb, art] of [[-1.5, 3], [-0.52, 1], [0.46, 0], [1.42, 2]]) { p.push(P(GE.box, HELL, 0, 0.3, zb, 7.3, 0.34, 0.72), P(GE.box, '#5a3a22', 0, 0.475, zb, 7.16, 0.02, 0.58));
    for (let i = 0; i < 12; i++) { const a = -3.3 + i * 0.6, q = LR(0.85, 1.15), g = lpick(['#5ccf3f', '#45b83a', '#8ee05a']);
      if (art === 0) p.push(P(GE.perle, '#6fd24a', a, 0.56, zb, 0.25 * q, 0.13, 0.25 * q), P(GE.blob, '#b8f08a', a, 0.65, zb, 0.16 * q, 0.1, 0.16 * q, 0, i));
      else if (art === 1) { p.push(P(GE.box, '#c98a52', a, 0.95, zb, 0.03, 0.95, 0.03), P(GE.blob, g, a, 0.82, zb, 0.23, 0.32 * q, 0.23, 0, i), P(GE.blob, shade(g, 0.86), a, 1.18, zb, 0.17, 0.24, 0.17, 0, i * 2)); for (let k = 0; k < 3; k++) p.push(P(GE.blob, '#ff4136', a + Math.cos(k * 2.1 + i) * 0.2, 0.75 + k * 0.17, zb + Math.sin(k * 2.1 + i) * 0.2, 0.065)); }
      else if (art === 2) { for (let k = 0; k < 4; k++) p.push(zart(P(GE.blatt, k % 2 ? '#5ccf3f' : '#3f9f3a', a, 0.5, zb, 0.3 * q, 0.3, 0.13, 0, k * HI + i, 1.05))); p.push(P(GE.blob, ORANGE, a, 0.49, zb, 0.075, 0.05, 0.075)); }
      else p.push(P(GE.box, '#3f9f3a', a, 0.9, zb, 0.04, 0.85, 0.04), zart(P(GE.blatt, '#5ccf3f', a, 0.8, zb, 0.26, 0.26, 0.16, 0, i, 0.5)), P(GE.cylLo, GOLD, a, 1.36, zb + 0.02, 0.2 * q, 0.05, 0.2 * q, 0.7), P(GE.cylLo, '#7a4a2a', a, 1.385, zb + 0.04, 0.1, 0.05, 0.1, 0.7)); } }
  for (const s of [-1, 1]) p.push(gl(P(GLASWAND, G, 0, 0.1, 0, 2.38, 2.38, 7.8, 0, s * HI), 1), P(GE.box, HELL, 0, 1.9, s * 1.55, 7.9, 0.09, 0.09), P(HALB, HELL, s * 3.96, 0.1, 0, 2.44, 2.44, 0.1, 0, HI), gl(P(HALB, '#a4e4d4', s * 4.0, 0.3, 0, 2.05, 1.95, 0.06, 0, HI), 1), P(GE.box, HELL, s * 4.03, 1.3, 0, 0.05, 2.3, 0.1), P(GE.box, HELL, s * 4.03, 1.15, 0, 0.05, 0.08, 4.0));
  for (let i = -3; i <= 3; i++) p.push(P(SPANT, HELL, i * 1.3, 0.1, 0, 2.42, 2.42, 2.42, 0, HI)); p.push(P(GE.box, HELL, 0, 2.52, 0, 8.0, 0.12, 0.16));
  for (let i = 0; i < 6; i++) { const a = -3.25 + i * 1.3; if (i % 2) p.push(gl(P(GLASDACH, G, a, 0.1, 0, 2.38, 2.38, 1.24, 0, HI), 1)); else p.push(gl(P(GE.box, G, a, 2.86, -0.66, 1.18, 0.05, 1.4, 0.42), 1), P(GE.box, HELL, a, 3.15, -1.3, 1.22, 0.07, 0.07), zart(P(GE.box, GRAU, a, 2.55, -1.15, 0.04, 1.1, 0.04, -0.15)));
    p.push(leucht(P(GE.box, '#ff9ae8', a, 2.18, 0.42, 0.95, 0.05, 0.12)), leucht(P(GE.box, '#ff9ae8', a, 2.18, -0.42, 0.95, 0.05, 0.12))); }
  p.push(P(GE.rbox, STAHL, 4.22, 0.98, 0, 0.55, 1.9, 1.5), P(GE.box, DUNKEL, 4.5, 0.95, 0, 0.05, 1.6, 1.12), P(GE.box, '#3fae6b', 4.53, 0.93, 0, 0.05, 1.5, 0.98), gl(P(GE.box, EIS, 4.56, 1.28, 0, 0.03, 0.36, 0.5)), leucht(P(GE.box, LICHT, 4.5, 1.86, 0, 0.1, 0.08, 0.6)));
  return add(build(p), x, z, { v: 16, ry, fade: true, cols: [cBox(4.0, 1.1, 2.0, 0, 1.1)] });
}
function statue(x, z) {   // Denkmal: großer goldener Astronaut mit Fahne auf einem Stufensockel
  const p = [P(GE.box, GRAU, 0, 0.12, 0, 3.3, 0.24, 3.3), P(GE.box, STAHL, 0, 0.36, 0, 2.9, 0.26, 2.9), P(GE.box, '#8a93a5', 0, 0.8, 0, 2.36, 0.7, 2.36), P(GE.box, STAHL, 0, 1.17, 0, 2.6, 0.14, 2.6), P(GE.box, GOLD, 0, 0.8, 1.19, 1.7, 0.5, 0.04), P(GE.cylLo, HELL, 1.16, 4.0, 0.28, 0.06, 5.6, 0.06), P(GE.perle, GOLD, 1.16, 6.85, 0.28, 0.13), ...tuch(2.0, 6.25, 0.28, 1.6, 1.0), ...fels('#b9bccb', 0, 1.2, 0.1, 1.0, 0.24, false)];
  schrift(p, 'LUNA', 0, 0.64, 1.215, 0.32, INK); for (const s of [-1, 1]) p.push(P(STERN, GOLD, s * 1.19, 0.8, 0, 0.22, 0.22, 0.05, 0, HI)); p.push(...gruppe(anzug('#eebf45', '#c98f1c', true).map(t => gl(t, 0.7)), 0, 1.3, 0, 0, 3));
  return add(build(p), x, z, { v: 22, cols: [cBox(1.3, 0.6, 1.3, 0, 0.6), cCyl(2.1, 0.85, 0, 3.3)] });
}
// Eigene Teile der Wohnmodule: Schleuse mit Rampe, Rohrleitungen, Solarzellen und Antenne auf dem Dach
const modulteile = akz => (etage, p, w, d) => {
  const z = d / 2, gross = w > 10;
  if (etage === 'dach') { const b = Math.min(3, w * 0.36), t = Math.min(2, d * 0.3), g = kippen(solarflaeche(b, t), 0.22, gross ? -w * 0.1 : -w * 0.26, 0.68, gross ? -d * 0.32 : d * 0.2), m = g[0].x; g[0].paint = (a, y, c) => (Math.floor(((a - m) / (b - 0.14) + 0.5) * 8) + Math.floor(((c - g[1].z) / (t - 0.14) + 0.5) * 4)) % 2 ? '#34489a' : '#28367a';
    p.push(...g, P(GE.cylLo, DUNKEL, w * 0.38, 1.0, d * 0.36, 0.03, 0.9, 0.03), ...schuessel(0.34, w * 0.38, 1.42, d * 0.36, 0.5, 1)); for (const a of [-1, 1]) for (const c of [-1, 1]) p.push(P(GE.box, akz, a * (w / 2 - 0.02), 0.74, c * (d / 2 - 0.02), 0.34, 0.16, 0.34), blink(leucht(P(GE.perle, c * a > 0 ? ROT : EIS, a * (w / 2 - 0.02), 0.88, c * (d / 2 - 0.02), 0.1)), a + 1)); return; }
  p.push(P(GE.cylLo, GRAU, -w / 2 + 0.34, 1.5, z + 0.12, 0.075, 3, 0.075), P(GE.box, DUNKEL, -w / 2 + 0.34, 0.8, z + 0.12, 0.22, 0.08, 0.18), P(GE.box, DUNKEL, -w / 2 + 0.34, 2.2, z + 0.12, 0.22, 0.08, 0.18));
  if (etage) return;
  const n = Math.max(1, Math.round(w / 2.7)), g = [P(GE.rbox, STAHL, 0, 1.18, z + 0.28, 1.9, 2.3, 0.74), P(GE.rbox, GRAU, 0, 1.12, z + 0.62, 1.56, 2.06, 0.12), P(GE.box, DUNKEL, 0, 1.06, z + 0.67, 1.16, 1.78, 0.1), P(GE.box, GRAU, 0, 0.1, z + 1.12, 1.4, 0.1, 0.96, 0.17), leucht(P(GE.box, LICHT, 0, 2.2, z + 0.66, 0.8, 0.09, 0.1)), P(GE.box, DUNKEL, 0.68, 1.15, z + 0.7, 0.13, 0.24, 0.05), blink(leucht(P(GE.box, '#5ccf3f', 0.68, 1.2, z + 0.73, 0.06, 0.06, 0.02)), 1)];
  for (const s of [-1, 1]) g.push(P(GE.box, akz, s * 0.27, 1.06, z + 0.71, 0.5, 1.7, 0.08), P(GE.box, shade(akz, 0.78), s * 0.27, 0.55, z + 0.76, 0.34, 0.4, 0.02), gl(P(GE.box, EIS, s * 0.27, 1.5, z + 0.76, 0.3, 0.42, 0.02), 1), P(GE.box, WEISS, s * 0.06, 1.05, z + 0.77, 0.04, 0.26, 0.04));
  p.push(...gruppe(g, n % 2 ? 0 : w / n / 2, 0, 0));   // sitzt immer auf einer Fensterachse
};
function module(x, z, w, d, floors, extra = {}) {   // Wohnmodul aus Etagen
  const wall = pick(['#e8ecf5', '#f4f6fa', '#dde3ee']), band = pick(ACC);
  return building(x, z, w, d, floors, { roof: 'flat', wall, band, slab: GRAU, sockel: '#8a93a5', trim: STAHL, tank: [HELL, band], win: 'mond', door: false, awning: false, extra: modulteile(band), ...extra });
}

// ---------- Endboss: Rakete auf der Startrampe ----------
const RUMPF = new THREE.CylinderGeometry(1, 1, 1, 32, 10), NASE = lathe([[2.2, 0], [2.12, 0.8], [1.78, 2.2], [1.18, 3.6], [0.5, 4.65], [0.16, 5.0], [0, 5.02]], 32), RAMPE = lathe([[1, 0], [0.93, 0], [0.7, 0], [0.655, 0], [0.4, 0], [0, 0]], 40), REIFEN = new THREE.TorusGeometry(1, 0.02, 5, 32).rotateX(HI);
function rocket(x, z) {
  const g = new THREE.Group(), mats = [], em = MAT.clone(), parts = [], sek = (a, c, n) => Math.floor((Math.atan2(c, a) / 6.28319 + 1) * n + 0.01) % n; mats.push(em);
  const pad = P(tube(9.2, 9.3, 1.2, 40), GRAU, 0, 0.6, 0); pad.paint = (px, py, pz) => py > 1.17 ? GRAU : sek(px, pz, 40) % 2 ? GOLD : DUNKEL;   // Warnstreifen am Rand
  const deck = P(RAMPE, GRAU, 0, 1.22, 0, 9.0, 1, 9.0); deck.paint = (a, b, c) => { const r = Math.hypot(a, c) / 9, s = sek(a, c, 40); return r > 0.92 ? '#c2c9d6' : r > 0.71 ? (s >> 1) % 2 ? '#a4adbe' : '#98a1b3' : r > 0.64 ? GOLD : r > 0.41 ? (s >> 1) % 2 ? '#8a93a5' : '#7f889b' : s % 2 ? '#2c3140' : '#3a4152'; };
  parts.push(pad, deck, P(tube(9.32, 9.42, 0.22, 40), '#6d7686', 0, 0.11, 0)); for (let i = 0; i < 3; i++) parts.push(P(GE.box, i % 2 ? STAHL : HELL, 0, 0.2 + i * 0.4, 9.95 - i * 0.4, 3.0, 0.4, 0.6));
  kreis(20, 9.0, (a, b, f, i) => { if (i) parts.push(P(GE.cylLo, DUNKEL, a, 1.36, b, 0.14, 0.3, 0.14), leucht(P(GE.perle, i % 2 ? LICHT : EIS, a, 1.58, b, 0.17))); });
  for (let i = 0; i < 4; i++) { const a = i * HI + HI / 2, c = Math.cos(a), s = Math.sin(a), G = [P(GE.box, '#6d7686', 0, 1.35, 3.3, 1.3, 0.26, 1.5), P(GE.box, '#ff5a4e', 0, 2.3, 3.5, 0.85, 1.9, 0.7), P(GE.box, WEISS, 0, 2.5, 3.5, 0.87, 0.3, 0.72), P(GE.box, DUNKEL, 0, 3.35, 3.0, 0.6, 0.35, 1.3), P(GE.box, '#ff5a4e', 0, 3.35, 2.65, 0.9, 0.6, 0.3), P(GE.cylLo, STAHL, 0, 2.3, 4.2, 0.12, 1.9, 0.12, 0.35)]; parts.push(...gruppe(G, 0, 0, 0, a)); }   // Halteklammern
  const duese = (a, b, r) => parts.push(P(DUESE, '#565f72', a, 1.75, b, r, 1.6, r), P(tube(r * 0.99, r * 1.02, 0.12, 20), STAHL, a, 1.85, b), P(tube(r * 0.8, r * 0.86, 0.1, 20), STAHL, a, 2.42, b), leucht(P(GE.cyl, ORANGE, a, 1.8, b, r * 0.9, 0.03, r * 0.9)));
  duese(0, 0, 1.05); for (let i = 0; i < 4; i++) duese(Math.cos(i * HI) * 1.72, Math.sin(i * HI) * 1.72, 0.68);   // Triebwerke
  const s1 = gl(P(RUMPF, WEISS, 0, 13.1, 0, 2.6, 15, 2.6), 0.5), s2 = gl(P(RUMPF, WEISS, 0, 25.7, 0, 2.2, 7, 2.2), 0.5);
  s1.paint = (a, b, c) => { const k = Math.floor((b - 5.6) / 1.5 + 0.01), q = Math.floor(sek(a, c, 32) / 4); return k === 9 ? '#ff5a4e' : k === 8 || k === 7 ? (q + k) % 2 ? INK : WEISS : k === 0 ? (q % 2 ? INK : WEISS) : k % 2 ? '#eef1f6' : WEISS; };
  s2.paint = (a, b, c) => { const k = Math.floor((b - 22.2) / 0.7 + 0.01), q = Math.floor(sek(a, c, 32) / 4); return k === 0 ? '#ff5a4e' : k === 9 || k === 8 ? (q + k) % 2 ? INK : WEISS : k % 3 === 1 ? '#e6eaf2' : WEISS; };
  parts.push(P(tube(2.6, 2.85, 2.4, 32), '#6d7686', 0, 4.4, 0), P(tube(2.88, 2.92, 0.24, 32), DUNKEL, 0, 3.3, 0), s1, s2, P(tube(2.2, 2.6, 1.6, 32), '#8a93a5', 0, 21.4, 0), P(NASE, '#ff5a4e', 0, 29.2, 0), P(tube(2.215, 2.215, 0.3, 32), GRAU, 0, 29.2, 0), P(tube(1.59, 1.86, 0.7, 32), WEISS, 0, 31.6, 0));
  for (const [y, r] of [[5.6, 2.62], [8.6, 2.62], [11.6, 2.62], [14.6, 2.62], [17.6, 2.62], [20.6, 2.62], [22.2, 2.22], [25, 2.22], [27.8, 2.22]]) parts.push(P(REIFEN, GRAU, 0, y, 0, r, 2.4, r));   // Schweißnähte
  kreis(16, 2.4, (a, b, f) => parts.push(P(GE.box, '#6d7686', a, 21.4, b, 0.22, 1.6, 0.14, ...neig(f, -0.245)))); kreis(16, 2.76, (a, b, f) => parts.push(P(GE.box, '#565f72', a, 4.4, b, 0.26, 1.9, 0.12, ...neig(f, -0.1))));
  ['L', 'U', 'N', 'A'].forEach((b, i) => schrift(parts, b, 0, 14.45 - i * 1.8, 2.63, 1.45, '#ff5a4e'));
  for (const y of [24.1, 26.4]) parts.push(P(GE.cyl, GRAU, 0, y, 2.14, 0.62, 0.2, 0.62, HI), P(GE.cyl, DUNKEL, 0, y, 2.2, 0.5, 0.14, 0.5, HI), leucht(P(GE.cyl, '#ffe9a0', 0, y, 2.23, 0.42, 0.12, 0.42, HI), 0.7), ...gruppe([P(GE.perle, WEISS, 0, 0, 0, 0.27, 0.27, 0.1), gl(P(GE.perle, '#ffb000', 0, 0.01, 0.05, 0.21, 0.17, 0.08), 1)], 0, y - 0.06, 2.3));   // Bullaugen, jemand schaut heraus
  for (let i = 0; i < 4; i++) { const a = i * HI, c = Math.cos(a), s = Math.sin(a); parts.push(P(GE.fin, '#ff5a4e', c * 3.3, 3.6, s * 3.3, 2.6, 5.0, 2.2, 0, -a, 0), P(GE.fin, WEISS, c * 3.0, 3.62, s * 3.0, 1.5, 2.9, 2.5, 0, -a, 0), P(GE.box, DUNKEL, c * 3.9, 3.55, s * 3.9, 1.5, 0.2, 0.36, 0, -a, 0), leucht(P(GE.perle, ROT, c * 4.58, 3.75, s * 4.58, 0.16))); }   // Flossen
  for (const [u, v] of [[1, 1], [-1, 1], [-1, -1], [1, -1]]) parts.push(stab(GE.box, HELL, [u * 0.3, 33.9, v * 0.3], [u * 0.12, 36.0, v * 0.12], 0.07)); for (const y of [34.6, 35.3]) parts.push(P(GE.box, HELL, 0, y, 0, 0.5, 0.06, 0.5)); parts.push(P(GE.cyl, '#ff5a4e', 0, 36.2, 0, 0.26, 0.6, 0.26), P(GE.cone, '#ff5a4e', 0, 36.75, 0, 0.26, 0.5, 0.26));   // Rettungsrakete
  const T = 6.4, E = [[1, 1], [-1, 1], [-1, -1], [1, -1]], q = (i, k) => [T + E[k % 4][0], 1.2 + i * 2.6, E[k % 4][1]];   // Startturm daneben
  for (let i = 0; i < 12; i++) for (let k = 0; k < 4; k++) parts.push(stab(GE.box, i % 4 === 3 ? WEISS : ORANGE, q(i, k), q(i + 1, k), 0.27), stab(GE.box, ORANGE, q(i + 1, k), q(i + 1, k + 1), 0.16), stab(GE.box, '#ffb27a', q(i, k + (i % 2)), q(i + 1, k + 1 - (i % 2)), 0.1));
  for (const i of [3, 6, 9]) { const y = 1.2 + i * 2.6; parts.push(P(GE.box, GRAU, T, y + 0.1, 0, 2.9, 0.12, 2.9)); for (const s of [-1, 1]) parts.push(P(GE.box, WEISS, T, y + 0.95, s * 1.42, 2.9, 0.09, 0.09), P(GE.box, WEISS, T + 1.42, y + 0.95, 0, 0.09, 0.09, 2.9), P(GE.box, WEISS, T + 1.42, y + 0.5, s * 1.42, 0.09, 0.9, 0.09), P(GE.box, WEISS, T, y + 0.5, s * 1.42, 0.09, 0.9, 0.09)); }
  const arm = (y, xr, haus) => { const L = T - 1 - xr, m = (T - 1 + xr) / 2; for (const s of [-1, 1]) { parts.push(P(GE.box, HELL, m, y, s * 0.45, L, 0.12, 0.12), P(GE.box, HELL, m, y + 0.95, s * 0.45, L, 0.12, 0.12)); for (let i = 0; i < 4; i++) parts.push(stab(GE.box, STAHL, [xr + i * L / 4, y + (i % 2 ? 0.95 : 0), s * 0.45], [xr + (i + 1) * L / 4, y + (i % 2 ? 0 : 0.95), s * 0.45], 0.08)); } parts.push(P(GE.box, GRAU, m, y - 0.02, 0, L, 0.06, 0.8)); if (haus) parts.push(P(GE.box, WEISS, xr + 0.35, y + 0.6, 0, 1.0, 1.6, 1.5), P(GE.box, ORANGE, xr + 0.35, y + 1.45, 0, 1.1, 0.14, 1.6), gl(P(GE.box, EIS, xr + 0.35, y + 0.75, 0.76, 0.6, 0.5, 0.03))); };
  arm(26.9, 2.2, true); arm(17.4, 2.55, false); for (const s of [-0.25, 0.25]) parts.push(P(SCHLAUCH, DUNKEL, 2.5, 17.3, s, 1), P(GE.cyl, GOLD, 2.62, 17.3, s, 0.2, 0.3, 0.2, 0, 0, HI));   // Zugang und Tankschläuche
  parts.push(P(GE.box, HELL, T, 32.6, 0, 2.7, 0.3, 2.7), P(GE.cyl, GRAU, T, 32.9, 0, 0.5, 0.4, 0.5)); for (let i = 0; i < 3; i++) parts.push(P(GE.cap, i % 2 ? STAHL : WEISS, 5.6, 2.5, 3.3 - i * 3.3 + (i > 0 ? -1.2 : 0.4), 1.0, 1.3, 1.0), P(GE.cyl, '#4f8bff', 5.6, 2.5, 3.3 - i * 3.3 + (i > 0 ? -1.2 : 0.4), 0.52, 0.2, 0.52));   // Tanks
  const cols = [cCyl(0.6, 9.3), cCyl(13, 2.7, 0, 3.2 + 13), cCone(2.5, 2.2, 0, 31.7), cBox(1.2, 15.6, 1.2, T, 16.8)]; g.add(build(parts, em));
  const kp = [P(GE.box, ORANGE, 0, 0.5, 0, 0.7, 0.9, 0.7), P(GE.box, GRAU, -1.4, 0.7, 0, 0.9, 0.7, 0.8), stab(GE.box, HELL, [0, 1.9, 0], [3.2, 1.0, 0], 0.05), stab(GE.box, HELL, [0, 1.9, 0], [-1.4, 1.0, 0], 0.05), P(GE.box, ORANGE, 0, 1.4, 0, 0.16, 1.1, 0.16), zart(P(GE.box, DUNKEL, 3.1, -1.1, 0, 0.05, 3.8, 0.05)), P(GE.box, GOLD, 3.1, -3.0, 0, 0.36, 0.3, 0.3), ...schuessel(0.7, 0, 2.0, 0, 0.6)];   // Kran mit Antenne, schwenkt hin und her
  for (const s of [-1, 1]) kp.push(P(GE.box, ORANGE, 1.2, 0.95, s * 0.22, 4.2, 0.1, 0.1), P(GE.box, ORANGE, 1.2, 0.6, s * 0.22, 4.2, 0.1, 0.1)); for (let i = 0; i < 7; i++) kp.push(stab(GE.box, '#ffb27a', [-0.6 + i * 0.56, i % 2 ? 0.95 : 0.6, 0.22], [-0.04 + i * 0.56, i % 2 ? 0.6 : 0.95, 0.22], 0.06));
  const kran = build(kp, em); kran.position.set(T, 33.1, 0); g.add(kran);
  const lift = build([P(GE.box, WEISS, 0, 0.75, 0, 1.5, 1.5, 1.5), P(GE.box, '#ff5a4e', 0, 1.55, 0, 1.6, 0.14, 1.6), P(GE.box, '#ff5a4e', 0, 0.05, 0, 1.6, 0.14, 1.6), leucht(P(GE.box, '#ffe9a0', 0, 0.9, 0.76, 1.0, 0.8, 0.03), 0.7), ...gruppe(pilot('#4f8bff'), 0, 0.42, 0.72)], em); lift.position.set(T, 2, 0); g.add(lift);   // Aufzug
  const dampf = Array.from({ length: 5 }, (_, i) => { const f = i / 5 * 6.28319 + 0.9, m = build([P(GE.perle, WEISS, 0, 0, 0, 0.75), P(GE.perle, HELL, 0.6, -0.15, 0.2, 0.5), P(GE.perle, WEISS, -0.45, 0.1, 0.4, 0.55), P(GE.perle, HELL, 0.1, 0.45, -0.3, 0.5)], em); g.add(m); return [m, Math.cos(f), Math.sin(f), i / 5]; });   // Dampf aus den Triebwerken
  const lm = new THREE.MeshBasicMaterial({ color: 0xff3b30, toneMapped: false }); lm.userData = NO_OUTLINE;
  const light = new THREE.Mesh(new THREE.SphereGeometry(0.35, 12, 8), lm); light.position.set(0, 37.2, 0); g.add(light);
  const o = addBoss(g, x, z, cols, mats, 38, 9.3); let t = 0;
  o.anim = dt => { t += dt; kran.rotation.y = 0.9 + Math.sin(t * 0.35) * 0.8; light.visible = (t % 1.2) < 0.6; const f = (t % 16) / 16, w = f < 0.42 ? f / 0.42 : f < 0.5 ? 1 : f < 0.92 ? 1 - (f - 0.5) / 0.42 : 0; lift.position.y = 1.9 + 24.6 * w * w * (3 - 2 * w);
    for (const [m, a, b, p] of dampf) { const k = (t * 0.3 + p) % 1, r = 2.2 + k * 3.6; m.position.set(a * r, 1.7 + k * 2.2, b * r); m.scale.setScalar(Math.max(0.01, Math.sin(k * Math.PI) * (0.6 + k * 0.7))); } };
  o.anim(0); return o;
}
const SCHLAUCH = bogen([[0, 0], [0.7, -0.75], [1.7, -0.8], [2.6, -0.1], [2.9, 0.3]], 0.09, 14, 6);

// Rand der Karte: zerklüftete Felsen, dazwischen ab und zu ein leuchtender Kristall
function felsrand(x, z, k, c) {
  const p = [...fels(c, x, k * 0.7, z, k * 1.02, k * 0.9), ...fels(shade(c, 1.08), x + LR(-0.8, 0.8) * k, k * 0.32, z + LR(-0.8, 0.8) * k, k * 0.55, k * 0.45, false)];
  if (chance(0.16)) { const g = lpick(GLOW), a = x - Math.sign(x) * (Math.abs(x) > Math.abs(z) ? k : 0), b = z - Math.sign(z) * (Math.abs(z) > Math.abs(x) ? k : 0); p.push(spitze(g, a, 0.1, b, 0.24, 1.5, 0.1, 0, 0.15), spitze(shade(g, 0.82), a + 0.3, 0.05, b + 0.2, 0.16, 0.9, 0.3, 0, -0.4)); }
  return p;
}

// Der Mond ist klein und rund: Mit großem Loch siehst du ganz außen den Horizont, davor einen hellen Saum und dahinter die Sterne
function mondrund(r) {
  disc(r, 0, 0, 0, MOON, 12);
  const g = new THREE.RingGeometry(r - 26, r + 0.6, 200, 3).rotateX(-HI), p = g.attributes.position, f = [];
  for (let i = 0; i < p.count; i++) { const k = Math.max(0, (Math.hypot(p.getX(i), p.getZ(i)) - r + 26) / 26.6); f.push(0.5, 0.6, 1, k ** 3 * 0.85); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(f, 4));
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, fog: false, depthWrite: false })); m.position.y = 0.05; scene.add(m);
}

// ---------- Welt bauen ----------
export function create() {
  setSeed(55);
  mondrund(216); BODEN.length = 0;
  roadNet({ walk: null, road: TRACK, roadScale: 6, marks: true, markColor: '#7fe3ff', curbs: true, curbColor: '#9aa3b5' });
  edgeRing(['#8a8fa3', '#a3a8bb', '#73788c'], [1.4, 2.0], GE.dodec, 2.6, 3.5, felsrand);
  for (const rc of ROADS) for (let t = -MAP + 1.5; t < MAP; t += 3) { if (ROADS.some(r => Math.abs(t - r) < 5)) continue;   // Lichtleisten auf den Bordkanten
    for (const s of [-3.6, 3.6]) BODEN.push(P(GE.box, '#7fe3ff', t, 0.17, rc + s, 0.7, 0.05, 0.1), P(GE.box, '#7fe3ff', rc + s, 0.17, t, 0.1, 0.05, 0.7)); }
  for (let i = 0; i < 40; i++) {   // kleine Krater auf dem Boden (nur Deko)
    const x = R(-MAP + 5, MAP - 5), z = R(-MAP + 5, MAP - 5), r = R(1.5, 4);
    if (ROADS.some(rc => Math.abs(x - rc) < 3.5 + r || Math.abs(z - rc) < 3.5 + r)) continue;
    krater(x, z, r * 0.8);
  }
  const PLAZAS = ['15,-15', '-45,45', '75,-45', '-75,-75', '45,75'];
  const BOSS = '45,15';
  const KINDS = [...Array(6).fill('habitat'), ...Array(4).fill('tower'), ...Array(4).fill('domes'), ...Array(3).fill('solar'), ...Array(3).fill('crater'),
    ...Array(3).fill('landing'), ...Array(2).fill('comm'), ...Array(3).fill('garage'), ...Array(2).fill('green')];   // 30 Blöcke
  for (let i = KINDS.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [KINDS[i], KINDS[j]] = [KINDS[j], KINDS[i]]; }
  let ki = 0;
  for (const bx of BLOCKS) for (const bz of BLOCKS) {
    const cd = Math.max(Math.abs(bx), Math.abs(bz)), key = bx + ',' + bz;
    if (key === BOSS) { rocket(bx, bz); for (const [ox, oz] of [[-11, -11], [11, -11], [-11, 11], [11, 11]]) moonLamp(bx + ox, bz + oz); continue; }
    const kind = PLAZAS.includes(key) ? 'plaza' : KINDS[ki++];
    if (kind === 'habitat') {   // Wohnmodule mit 1 bis 3 Etagen
      for (const ox of [-5, 5]) for (const oz of [-5, 5]) {
        if (rnd() < 0.15) { dome(bx + ox, bz + oz - 1, R(2.6, 3.2)); continue; }
        const k = rnd() + (cd < 50 ? 0.2 : 0), fl = k < 0.38 ? 1 : k < 0.82 ? 2 : 3, sz = fl === 1 ? [4.5, 5.5] : fl === 2 ? [5.5, 7] : [6.5, 8];
        module(bx + ox, bz + oz, R(sz[0], sz[1]), R(sz[0], sz[1] - 0.3), fl);
      }
      for (let i = 0; i < 4; i++) { const p = freeSpot(bx, bz, 9.5, 0.6); if (p) (rnd() < 0.5 ? crate : rock)(...p); }
      for (let i = 0; i < 2; i++) { const p = freeSpot(bx, bz, 9.5, 0.6); if (p) (rnd() < 0.5 ? solar : smallDish)(...p); }
      for (let i = 0; i < 2; i++) { const p = freeSpot(bx, bz, 9.5, 1.0); if (p) (rnd() < 0.5 ? cargoPod : bigCrystal)(...p); }
    } else if (kind === 'tower') {   // Wohnturm mit 5 bis 9 Etagen
      module(bx, bz - 1, R(12, 14), R(10.5, 12.5), Math.round(R(5, 7)) + (cd <= 15 ? 2 : 0), { balcony: pick(['#4f8bff', '#ff8a3d', null]) });
      solar(bx - 8, bz + 9, 0); solar(bx + 8, bz + 9, 0); charger(bx - 3.5, bz + 9.2); charger(bx + 3.5, bz + 9.2);
    } else if (kind === 'domes') {   // Kuppelsiedlung
      dome(bx - 4.5, bz - 4.5, R(3.4, 4.2)); dome(bx + 4.8, bz - 3.5, R(3, 3.8)); dome(bx - 1, bz + 5, R(3, 3.8));
      for (let i = 0; i < 3; i++) { const p = freeSpot(bx, bz, 9.5, 0.6); if (p) (rnd() < 0.5 ? crate : fuelTank)(...p); }
      for (let i = 0; i < 2; i++) { const p = freeSpot(bx, bz, 9.5, 0.4); if (p) flag(...p); }
      { const p = freeSpot(bx, bz, 9, 0.6); if (p) smallDish(...p); }
    } else if (kind === 'solar') {   // Solarfeld
      for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) solar(bx - 7.5 + i * 5, bz - 6 + j * 6, 0);
      for (let i = 0; i < 3; i++) { const p = freeSpot(bx, bz, 9.5, 0.6); if (p) (rnd() < 0.5 ? crate : charger)(...p); }
    } else if (kind === 'crater') {   // großer Krater mit Kristallen
      krater(bx, bz, 7.6);
      for (let i = 0; i < 8; i++) { const p = freeSpot(bx, bz, 7, 0.7); if (p) crystals(...p); }
      for (let i = 0; i < 4; i++) { const p = freeSpot(bx, bz, 7, 1.0); if (p) bigCrystal(...p); }
      for (let i = 0; i < 8; i++) { const p = freeSpot(bx, bz, 9.5, 0.9); if (p) rock(...p); }
      { const p = freeSpot(bx, bz, 9, 1.8); if (p) rover(...p, R(0, 6.28)); }
    } else if (kind === 'landing') {   // Landeplatz mit Landefähre
      disc(7.5, bx, bz, 0.012, PADTEX, 6); bodenring(bx, bz, 7.0, 0.5, GOLD, DUNKEL, 24); bodenring(bx, bz, 4.4, 0.3, WEISS); bodenring(bx, bz, 1.7, 0.4, GOLD);
      kreis(16, 7.75, (a, b, f, i) => BODEN.push(P(GE.cylLo, DUNKEL, bx + a, 0.05, bz + b, 0.17, 0.1, 0.17), P(GE.perle, i % 2 ? '#7fe3ff' : LICHT, bx + a, 0.11, bz + b, 0.11)));
      lander(bx, bz);
      for (const [ox, oz] of [[-8.5, -8.5], [8.5, -8.5], [-8.5, 8.5], [8.5, 8.5]]) moonLamp(bx + ox, bz + oz);
      fuelTank(bx - 8, bz, Math.PI / 2); fuelTank(bx + 8, bz, Math.PI / 2); cargoPod(bx - 5, bz + 8.5); cargoPod(bx + 5, bz + 8.5);
      for (let i = 0; i < 3; i++) { const p = freeSpot(bx, bz, 9.5, 0.6); if (p) crate(...p); }
    } else if (kind === 'comm') {   // Funkstation
      bigDish(bx - 3.5, bz - 3); commTower(bx + 6, bz + 5);
      for (let i = 0; i < 3; i++) { const p = freeSpot(bx, bz, 9.5, 0.7); if (p) smallDish(...p); }
      for (let i = 0; i < 2; i++) { const p = freeSpot(bx, bz, 9.5, 0.4); if (p) mast(...p); }
      module(bx - 5, bz + 6.5, 5, 4.5, 1);
    } else if (kind === 'garage') {   // Rover-Depot
      flat(22, 22, bx, bz, 0.012, PADTEX, 6); for (const oz of [-5, 5]) for (let i = 0; i < 5; i++) BODEN.push(P(GE.platte, GOLD, bx - 8 + i * 4, 0.03, bz + oz, 0.16, 1, 4.6));   // Stellplätze
      for (const oz of [-5, 5]) for (let i = 0; i < 4; i++) if (rnd() < 0.85) rover(bx - 6 + i * 4, bz + oz, Math.PI / 2 * (oz > 0 ? 1 : -1));
      for (const ox of [-8, 0, 8]) charger(bx + ox, bz, Math.PI / 2);
      moonLamp(bx - 10, bz - 10); moonLamp(bx + 10, bz + 10);
    } else if (kind === 'green') {   // Gewächshäuser
      greenhouse(bx, bz - 5); greenhouse(bx, bz + 4);
      for (let i = 0; i < 3; i++) { const p = freeSpot(bx, bz, 9.5, 0.6); if (p) crate(...p); }
      for (let i = 0; i < 2; i++) { const p = freeSpot(bx, bz, 9.5, 0.6); if (p) solar(...p, R(0, 6.28)); }
    } else {   // Basis-Zentrum mit Denkmal
      flat(21.6, 21.6, bx, bz, 0.012, PADTEX, 6); bodenring(bx, bz, 5.6, 0.35, '#7fe3ff'); bodenring(bx, bz, 3.0, 0.3, GOLD);
      for (const s of [-1, 1]) BODEN.push(P(GE.box, STAHL, bx, 0.07, bz + s * 10.8, 21.9, 0.14, 0.3), P(GE.box, STAHL, bx + s * 10.8, 0.07, bz, 0.3, 0.14, 21.3));
      statue(bx, bz);
      for (const [lx, lz] of [[-8, -8], [8, -8], [-8, 8], [8, 8]]) moonLamp(bx + lx, bz + lz);
      for (const [fx, fz] of [[-4.5, 4.5], [4.5, 4.5], [-4.5, -4.5], [4.5, -4.5]]) flag(bx + fx, bz + fz);
      module(bx + 7, bz - 7.5, 4, 3.2, 1);
      for (let i = 0; i < 3; i++) { const p = freeSpot(bx, bz, 9, 0.5); if (p) small(...p); }
    }
  }
  for (const rc of ROADS) {   // Fahrspuren: Leuchten, Kisten, Felsen, abgestellte Rover
    let step = 0;
    for (let t = -MAP + 3; t < MAP - 2; t += 10, step++) {
      if (ROADS.some(r => Math.abs(t - r) < 7)) continue;
      const s = step % 2 ? 1 : -1;
      moonLamp(t, rc + s * 4.4); moonLamp(rc + s * 4.4, t);
      if (rnd() < 0.35) crate(t + 2, rc - s * 4.4); if (rnd() < 0.35) crate(rc - s * 4.4, t + 2);
      if (rnd() < 0.3) small(t + 4, rc + s * 4.2); if (rnd() < 0.3) small(rc - s * 4.2, t - 4);
      if (rnd() < 0.55) bigCrystal(t + 6.5, rc - s * 4.8); else if (rnd() < 0.4) rock(t + 6.5, rc - s * 4.8);
      if (rnd() < 0.45) bigCrystal(rc + s * 4.8, t - 6.5); if (rnd() < 0.4) (rnd() < 0.5 ? solar : smallDish)(rc - s * 4.8, t + 6.5);
    }
    for (let t = -MAP + 6; t < MAP - 4; t += R(8, 13)) {
      if (ROADS.some(r => Math.abs(t - r) < 9)) continue;
      if (rnd() < 0.55) geparkt(rover(t, rc + pick([-1, 1]) * 2.4, 0), rc, 'x');
      if (rnd() < 0.55) geparkt(rover(rc + pick([-1, 1]) * 2.4, t, Math.PI / 2), rc, 'z');
    }
  }
  for (let i = 0; i < 34; i++) {   // fahrende Rover
    const ax = rnd() < 0.5 ? 'x' : 'z', rc = pick(ROADS), dir = pick([-1, 1]), t = R(-MAP + 8, MAP - 8);
    const drive = { ax, rc, dir, sp: R(3, 5), curve: null, pending: null, decided: null };
    if (ax === 'x') rover(t, laneOf('x', rc, dir), dir > 0 ? 0 : Math.PI, drive);
    else rover(laneOf('z', rc, dir), t, dir > 0 ? -Math.PI / 2 : Math.PI / 2, drive);
  }
  scatter(260, astronaut, { r: 0.3 });
  scatter(50, alien, { r: 0.3 });
  scatter(30, robot, { r: 0.3 });
  scatter(170, small, { r: 0.4 });
  scatter(40, rock, { r: 0.9 });
  scatter(30, bigCrystal, { r: 1.0 });
  scatter(15, cargoPod, { r: 1.0 });
  bodenTeile(BODEN); strassenOrdnen(0.92, 2.7);
}
