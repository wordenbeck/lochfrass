// Lochfrass! – Welt 2: Sonnenbucht (Strand, Promenade, Hotels, Hafen; Endboss Leuchtturm)
import { THREE, MAP, ROADS, BLOCKS, INK, R, pick, rnd, setSeed, P, GE, build, add, cBox, cCyl, cBall, cCone, flat, roadNet, edgeRing,
  person, bin, lamp, bench, building, scatter, freeSpot, canvasTex, speckle, shade, laneOf, MAT, NO_OUTLINE, C, TEX, walkState,
  wheels, addBoss, tube, teich, meer, natur, asphaltTex, extrudeXY, lathe, ringGeo, bogen, ruderboot, LR, lpick, geparkt, strassenOrdnen,
  gl, leucht, nass, zart, stripes, sway, schaukel, legsX, flagge, neig, kreis, schirm } from './kit.js';

export const env = { sky: ['#47b9ff', '#d8f2f6'], fog: 0xd8f2f6, hemi: [0xffffff, 0xf2d9a6, 1.6], sun: [0xfff1d6, 2.3], gravity: -30, dust: 0xf6e2b0,
  // Stufen: wie viele XP jede Stufe braucht (eingemessen, siehe PLAN.md) und was ab Stufe 2, 3, 4 … neu hineinpasst
  xp: [17, 16, 22, 55, 85, 120, 200, 500],
  hoch: 4.3, passt: ['Bänke und Liegestühle', 'Sonnenschirme und Strandkörbe', 'Buggys und kleine Palmen', 'große Palmen und Container', 'Brunnen und Hütten', 'Häuser', 'Hotels'],
  erde: { rand: '#f7e3a4', schichten: ['#e6c47c', '#d2a25c', '#a98a6a', '#66667a'], stein: ['#fff1d0', '#d9c3a0', '#a39a90'], fund: 'muschel' } };

const SAND = natur(canvasTex(512, (x, s) => { x.fillStyle = '#f6dc9c'; x.fillRect(0, 0, s, s); speckle(x, s, '214,180,110', .4, 1300, 2); speckle(x, s, '255,248,225', .55, 900, 2);
  x.lineCap = 'round';   // Windrippen, dazwischen selten eine Muschel
  for (let i = 0; i < 46; i++) { const px = 20 + Math.random() * (s - 90), py = 12 + Math.random() * (s - 24), w = 22 + Math.random() * 40;
    for (const [d, c] of [[0, 'rgba(206,166,92,.34)'], [2.5, 'rgba(255,250,228,.5)']]) { x.strokeStyle = c; x.lineWidth = 2; x.beginPath(); x.moveTo(px, py + d); x.quadraticCurveTo(px + w * 0.3, py - 6 + d, px + w * 0.55, py + d); x.quadraticCurveTo(px + w * 0.8, py + 5 + d, px + w, py + d); x.stroke(); } }
  for (let i = 0; i < 7; i++) { const px = 14 + Math.random() * (s - 28), py = 14 + Math.random() * (s - 28); x.fillStyle = ['#fff3e0', '#ffc9b8', '#ffffff'][i % 3]; x.beginPath(); x.moveTo(px, py + 5); x.arc(px, py, 5.5, Math.PI, 0); x.closePath(); x.fill();
    x.strokeStyle = 'rgba(190,130,90,.6)'; x.lineWidth = 1; for (const a of [-3, 0, 3]) { x.beginPath(); x.moveTo(px, py + 4); x.lineTo(px + a, py - 4); x.stroke(); } } }));
const PLANKS = canvasTex(256, (x, s) => {   // Bohlenweg: jede Bohle mit eigenem Ton, Maserung, Stoßfuge und Schrauben
  const T = ['#dba46c', '#d39a60', '#e3ae78', '#cf9459', '#dda871', '#d8a066', '#e0aa72', '#d19660'];
  T.forEach((c, i) => { const y = i * 32, fuge = 40 + (i * 97) % 176; x.fillStyle = c; x.fillRect(0, y, s, 32); x.strokeStyle = 'rgba(140,90,45,.28)'; x.lineWidth = 1.4;
    for (let k = 0; k < 3; k++) { const q = y + 7 + k * 8 + Math.random() * 3; x.beginPath(); x.moveTo(0, q); x.bezierCurveTo(s * 0.3, q - 3, s * 0.6, q + 3, s, q); x.stroke(); }
    x.fillStyle = 'rgba(255,255,255,.28)'; x.fillRect(0, y, s, 3); x.fillStyle = '#a56f3f'; x.fillRect(0, y + 29, s, 3); x.fillRect(fuge, y, 3, 32);
    x.fillStyle = '#7d5230'; for (const q of [fuge - 9, fuge + 9]) for (const d of [8, 21]) x.fillRect(q, y + d, 3.5, 3.5); }); });
const ROAD = asphaltTex('#8d97a8', '60,66,80', '205,210,222');
const SW = ['#ff5a4e', '#4f8bff', '#ffd23f', '#ff7ac6', '#2fd3b9', '#9b6bff', '#ff8a3d'];   // Badesachen-Farben

// ---------- Leute und Tiere ----------
const REIFEN = ringGeo(0.36, 0.1, 18, 7);
function swimmer(x, z) {   // Badegast, manche mit gestreiftem Schwimmring
  const c = pick(SW);
  return person(x, z, { shirt: rnd() < 0.5 ? pick(C.skin) : pick(SW), pants: pick(SW),
    extra: rnd() < 0.3 ? () => [gl(stripes(P(REIFEN, c, 0, 0.62, 0, 1, 1, 1, Math.PI / 2), c, '#ffffff', 6))] : null });
}
function crab(x, z) {   // Krabbe: läuft seitwärts, winkt mit den Scheren
  const c = pick(['#ff5a3c', '#e8452c']), d = shade(c, 0.72), parts = [P(GE.sph, c, 0, 0.17, 0, 0.3, 0.13, 0.22), P(GE.sphLo, '#ffcfa8', 0, 0.115, 0.03, 0.255, 0.08, 0.19), P(GE.box, INK, 0, 0.19, 0.214, 0.1, 0.018, 0.02)];
  for (const [px, pz, r] of [[0.1, -0.05, 0.05], [-0.1, -0.07, 0.055], [0.01, 0.04, 0.045], [0, -0.13, 0.04]]) parts.push(zart(P(GE.blob, d, px, 0.285 - Math.abs(pz) * 0.12, pz, r, 0.02, r)));
  for (const s of [-1, 1]) {
    parts.push(schaukel(P(GE.cylLo, c, s * 0.33, 0.17, 0.13, 0.04, 0.2, 0.04, 1.0, 0, -s * 0.9), 0.16, s + 1), schaukel(P(GE.sphLo, c, s * 0.44, 0.2, 0.26, 0.12, 0.085, 0.13), 0.16, s + 1),   // Arm und Schere
      schaukel(P(GE.cone, c, s * 0.5, 0.2, 0.4, 0.052, 0.18, 0.05, Math.PI / 2, 0, s * 0.25), 0.16, s + 1), schaukel(P(GE.cone, d, s * 0.38, 0.2, 0.385, 0.036, 0.15, 0.04, Math.PI / 2, 0, -s * 0.3), 0.16, s + 1));
    for (let i = 0; i < 3; i++) { const lz = -0.12 + i * 0.1, k = i % 2 ? s : -s; parts.push(legsX(P(GE.cylLo, c, s * 0.33, 0.16, lz, 0.028, 0.17, 0.028, 0, 0, s * 1.15), k, 0.16), legsX(P(GE.cone, d, s * 0.43, 0.065, lz, 0.027, 0.15, 0.027, Math.PI, 0, -s * 0.25), k, 0.16)); }
    parts.push(P(GE.cylLo, c, s * 0.08, 0.3, 0.12, 0.02, 0.14, 0.02), P(GE.sphLo, '#ffffff', s * 0.08, 0.38, 0.12, 0.05), P(GE.blob, INK, s * 0.08, 0.39, 0.16, 0.026));   // Stielaugen
  }
  return add(build(parts), x, z, { v: 1, cols: [cBox(0.34, 0.12, 0.24)], walk: walkState([0.6, 1.3], 0.03, { side: true, hop: 14 }) });
}

// ---------- Strandkram ----------
const BALL = new THREE.SphereGeometry(1, 18, 12);
function beachBall(x, z) {   // Wasserball: sechs Farbfelder, weiße Kappen oben und unten
  const r = R(0.28, 0.4), cs = ['#ff5a4e', '#ffffff', '#4f8bff', '#ffffff', '#ffd23f', '#ffffff'], t = gl(P(BALL, '#ffffff', 0, r, 0, r));
  t.paint = (px, py, pz) => Math.abs(py - r) > r * 0.93 ? '#ffffff' : cs[Math.floor(((Math.atan2(pz, px) / 6.28319 + 1) % 1) * 6)];
  return add(build([t, P(GE.cylLo, '#3a4152', 0, r * 1.98, 0, r * 0.09, r * 0.06, r * 0.09)]), x, z, { v: 1, cols: [cBall(r)] });
}
const HENKEL = bogen([[-0.21, 0], [-0.17, 0.16], [0, 0.23], [0.17, 0.16], [0.21, 0]], 0.018, 8, 4);
function bucket(x, z) {   // Eimer mit Henkel, Rand und Stern, voll Sand; daneben die Schaufel
  const c = pick(SW), c2 = pick(SW), d = shade(c, 0.74);
  return add(build([P(GE.frust, c, 0, 0.2, 0, 0.215, 0.38, 0.215, Math.PI), P(GE.wulst, d, 0, 0.39, 0, 0.235, 0.16, 0.235), P(GE.cylLo, '#ecd08a', 0, 0.38, 0, 0.18, 0.06, 0.18), zart(P(GE.sphLo, '#f3dca0', 0, 0.4, 0, 0.14, 0.07, 0.14)),
    P(HENKEL, '#ffffff', 0, 0.36, 0, 1, 1, 1, 0.75, 0, 0), zart(P(GE.bluete, '#ffffff', 0, 0.24, 0.198, 0.075, 1, 0.075, Math.PI / 2 - 0.12, 0, 0)),
    P(GE.cylLo, c2, 0.32, 0.055, 0.2, 0.022, 0.32, 0.022, Math.PI / 2, 0, 0), P(GE.box, c2, 0.32, 0.055, 0.36, 0.1, 0.035, 0.035), P(GE.rbox, c2, 0.32, 0.05, -0.05, 0.15, 0.035, 0.22), zart(P(GE.box, shade(c2, 0.75), 0.32, 0.069, -0.05, 0.03, 0.01, 0.18))]),
    x, z, { v: 1, ry: R(0, 6.28), cols: [cCyl(0.2, 0.2), cBox(0.07, 0.03, 0.25, 0.32, 0.03, 0.1)] });
}
// Surfbrett (Länge 2.1 in y, Heck unten): Umriss mit spitzer Nase, Mittelleiste, zwei Farbbänder, Finne
const BRETT = extrudeXY([[0, 0], [0.16, 0.03], [0.24, 0.16], [0.29, 0.5], [0.3, 1.0], [0.265, 1.45], [0.17, 1.85], [0.07, 2.05], [0, 2.1], [-0.07, 2.05], [-0.17, 1.85], [-0.265, 1.45], [-0.3, 1.0], [-0.29, 0.5], [-0.24, 0.16], [-0.16, 0.03]]);
function surfboard(x, z) {   // steckt mit dem Heck im Sand
  const c = pick(SW), c2 = lpick(c === '#ffd23f' ? ['#ffffff', '#ff5a4e'] : ['#ffffff', '#ffd23f']), D = shade(c, 0.7);
  return add(build([gl(P(BRETT, c, 0, 0, 0, 1, 1, 0.09)), P(GE.box, '#ffffff', 0, 1.02, 0, 0.035, 1.92, 0.1), P(GE.box, c2, 0, 1.36, 0, 0.54, 0.12, 0.096), P(GE.box, c2, 0, 1.19, 0, 0.574, 0.05, 0.096), P(GE.box, D, 0, 0.36, 0, 0.55, 0.06, 0.096),
    P(GE.fin, D, 0.02, 0.42, -0.1, 0.2, 0.2, 0.4, -Math.PI / 2, 0, Math.PI / 2), P(GE.sphLo, '#ecd08a', 0, 0, 0, 0.42, 0.13, 0.32)]), x, z, { v: 2, ry: R(0, 6.28), cols: [cBox(0.28, 1.0, 0.06, 0, 1.05)] });
}
function parasol(x, z) {   // Sonnenschirm: gewölbtes Streifentuch mit Volant, Mast mit Gelenk (hoch und dünn, kippt gern)
  const c = pick(SW), h = R(2.0, 2.4), parts = [P(GE.cylLo, '#f4f4f4', 0, h / 2, 0, 0.045, h, 0.045), P(GE.cylLo, '#aab2c0', 0, h * 0.5, 0, 0.065, 0.12, 0.065), P(GE.box, '#aab2c0', 0.08, h * 0.5, 0, 0.09, 0.04, 0.04),
    P(GE.sphLo, '#ecd08a', 0, 0, 0, 0.3, 0.12, 0.3)];
  schirm(parts, 0, h - 0.05, 0, 1, c, '#ffffff');
  return add(build(parts), x, z, { v: 4, ry: R(0, 6.28), s: 1.1, cols: [cCyl(h / 2, 0.05), cCone(0.21, 1.0, 0, h + 0.15)] });
}
function deckChair(x, z, ry = R(0, 6.28)) {   // Liegestuhl: Holzrahmen, gestreiftes Tuch, hochgestellte Lehne mit Kissen
  const c = pick(SW), w = '#c98a52', w2 = shade(w, 0.8), parts = [];
  for (const s of [-1, 1]) { parts.push(P(GE.box, w, s * 0.3, 0.3, 0.09, 0.055, 0.07, 1.38), P(GE.box, w, s * 0.3, 0.6, -0.74, 0.055, 0.07, 0.72, 0.9, 0, 0), P(GE.box, w2, s * 0.26, 0.45, -0.82, 0.045, 0.4, 0.045, -0.35, 0, 0), P(GE.cylLo, '#aab2c0', s * 0.335, 0.32, -0.5, 0.04, 0.03, 0.04, 0, 0, Math.PI / 2));
    for (const lz of [0.6, -0.42]) parts.push(P(GE.box, w2, s * 0.26, 0.14, lz, 0.06, 0.28, 0.06)); }
  parts.push(P(GE.box, w, 0, 0.31, 0.76, 0.62, 0.06, 0.06), P(GE.box, w2, 0, 0.12, 0.6, 0.5, 0.04, 0.04), P(GE.box, w, 0, 0.885, -0.965, 0.62, 0.06, 0.06));
  for (let i = -2; i <= 2; i++) { const col = i % 2 ? '#ffffff' : c; parts.push(P(GE.box, col, i * 0.106, 0.335, 0.12, 0.107, 0.035, 1.24), P(GE.box, col, i * 0.106, 0.61, -0.72, 0.107, 0.035, 0.68, 0.9, 0, 0)); }
  parts.push(P(GE.rbox, '#fff6e0', 0, 0.8, -0.82, 0.44, 0.09, 0.2, 0.9, 0, 0));
  return add(build(parts), x, z, { v: 2, ry, s: 0.74, cols: [cBox(0.31, 0.2, 0.75), cBox(0.28, 0.25, 0.25, 0, 0.6, -0.72)] });
}
function towel(x, z, ry = R(0, 6.28)) {   // Handtuch: Muster und Fransen
  const c = pick(SW), c2 = pick(['#ffffff', '#ffd23f', '#4f8bff']), c3 = c2 === c ? '#ffffff' : c2, art = LR(0, 1), parts = [P(GE.box, c, 0, 0.02, 0, 0.9, 0.04, 1.76)], platt = (col, px, pz, w, d) => parts.push(zart(P(GE.box, col, px, 0.043, pz, w, 0.006, d)));
  if (art < 0.4) for (const q of [-0.72, -0.56, 0.56, 0.72]) platt(c3, 0, q, 0.9, 0.09);                                                                                     // Bordüren
  else if (art < 0.7) for (const q of [-0.33, -0.11, 0.11, 0.33]) platt(c3, q, 0, 0.1, 1.76);                                                                               // Längsstreifen
  else for (let i = -3; i <= 3; i++) platt(c3, 0, i * 0.25, 0.9, 0.11);                                                                                                      // Querstreifen
  if (art < 0.4) parts.push(zart(P(GE.bluete, c3, 0, 0.044, 0, 0.27, 1, 0.27)), zart(P(GE.cylLo, c, 0, 0.044, 0, 0.09, 0.008, 0.09)));
  for (const s of [-1, 1]) for (let i = 0; i < 7; i++) parts.push(zart(P(GE.box, '#fff6e0', -0.4 + i * 0.133, 0.015, s * 0.925, 0.06, 0.02, 0.1)));
  return add(build(parts), x, z, { v: 1, ry, cols: [cBox(0.45, 0.03, 0.9)] });
}
// Strandkorb: Seitenansicht (x = nach hinten, y = Höhe). Haube als gebogene Schale, Seitenteil als Fläche
const HAUBE = extrudeXY([[0.49, 0.55], [0.55, 1.3], [0.46, 1.68], [0.2, 1.95], [-0.15, 2.02], [-0.42, 1.88], [-0.37, 1.8], [-0.13, 1.93], [0.16, 1.86], [0.38, 1.62], [0.46, 1.28], [0.41, 0.55]]);
const KORBSEITE = extrudeXY([[0.49, 0.1], [0.55, 1.3], [0.46, 1.68], [0.2, 1.95], [-0.15, 2.02], [-0.42, 1.88], [-0.22, 1.35], [-0.32, 1.0], [-0.47, 0.92], [-0.47, 0.1]]);
function strandkorb(x, z, ry = R(-0.6, 0.6)) {   // geflochtener Korb, gestreifte Haube, Polster, Armlehnen, Fußkästen
  const c = pick(['#4f8bff', '#ff5a4e', '#2fd3b9', '#ffd23f']), wk = '#e8cf9a', wd = shade(wk, 0.8), q = Math.PI / 2, parts = [P(GE.box, wk, 0, 0.36, 0, 1.36, 0.56, 0.92)];
  for (let i = 0; i < 7; i++) parts.push(P(HAUBE, i % 2 ? '#ffffff' : c, -0.6 + i * 0.2, 0, 0, 1, 1, 0.2, 0, q, 0));
  for (const s of [-1, 1]) { parts.push(P(KORBSEITE, wk, s * 0.71, 0, 0, 1, 1, 0.07, 0, q, 0), P(GE.rbox, '#b9834e', s * 0.66, 0.97, 0.16, 0.16, 0.07, 0.62), P(GE.box, '#b9834e', s * 0.76, 0.6, 0, 0.05, 0.06, 0.4));
    for (const y of [0.25, 0.45, 0.65, 0.85, 1.05, 1.25, 1.45]) parts.push(zart(P(GE.box, wd, s * 0.75, y, y > 1 ? -0.16 : 0, 0.012, 0.03, y > 1 ? 0.66 : 0.9)));   // Flechtwerk
    parts.push(P(GE.box, '#b9834e', s * 0.32, 0.2, 0.49, 0.5, 0.2, 0.08), P(GE.blob, '#3a4152', s * 0.32, 0.2, 0.54, 0.03)); }
  for (let i = 0; i < 5; i++) { const col = i % 2 ? '#ffffff' : c; parts.push(P(GE.box, col, -0.48 + i * 0.24, 0.72, 0.14, 0.24, 0.16, 0.66), P(GE.box, col, -0.48 + i * 0.24, 1.2, -0.27, 0.24, 0.78, 0.13, -0.14, 0, 0)); }
  parts.push(P(GE.box, '#ffffff', 0, 0.46, 0.47, 0.24, 0.13, 0.02), zart(P(GE.box, c, 0, 0.46, 0.482, 0.14, 0.05, 0.01)));   // Nummernschild
  return add(build(parts), x, z, { v: 5, ry, cols: [cBox(0.7, 0.45, 0.48), cBox(0.7, 0.62, 0.28, 0, 1.4, -0.22)] });
}
function sandcastle(x, z) {   // Sandburg: Graben, Mauern mit Zinnen, vier Türme, Tor, Muscheln, flatternde Fahne
  const s = '#e8c77d', d = '#cda45a', k = '#7d5f30', parts = [P(GE.cyl, d, 0, 0.015, 0, 0.98, 0.03, 0.98), P(GE.box, s, 0, 0.24, 0, 0.98, 0.44, 0.98), zart(P(GE.box, d, 0, 0.465, 0, 0.72, 0.01, 0.72)), P(GE.frust, s, 0, 0.6, 0, 0.2, 0.3, 0.2)];
  for (const e of [-1, 1]) for (const a of [-0.17, 0, 0.17]) parts.push(P(GE.box, s, a, 0.51, e * 0.43, 0.1, 0.11, 0.1), P(GE.box, s, e * 0.43, 0.51, a, 0.1, 0.11, 0.1));
  for (const [cx, cz] of [[-0.45, -0.45], [0.45, -0.45], [-0.45, 0.45], [0.45, 0.45]]) parts.push(P(GE.frust, s, cx, 0.38, cz, 0.2, 0.76, 0.2), P(GE.cyl, d, cx, 0.77, cz, 0.195, 0.08, 0.195), P(GE.cone, '#d9b56a', cx, 0.96, cz, 0.21, 0.3, 0.21),
    zart(P(GE.box, k, cx, 0.55, cz + Math.sign(cz) * 0.165, 0.06, 0.12, 0.02)), zart(P(GE.box, k, cx + Math.sign(cx) * 0.165, 0.55, cz, 0.02, 0.12, 0.06)));
  parts.push(P(GE.box, k, 0, 0.13, 0.492, 0.2, 0.22, 0.02), P(GE.cyl, k, 0, 0.24, 0.492, 0.1, 0.02, 0.1, Math.PI / 2, 0, 0), P(GE.box, '#b9834e', 0, 0.035, 0.66, 0.2, 0.02, 0.3));   // Tor mit Zugbrücke
  for (const [a, b, c] of [[-0.24, 0.3, '#ffffff'], [0.26, 0.26, '#ffb3c7'], [0.2, 0.36, '#fff3e0']]) parts.push(zart(P(GE.hemi, c, a, b, 0.49, 0.055, 0.03, 0.05, Math.PI / 2, 0, 0)));
  parts.push(P(GE.cylLo, '#ffffff', 0, 1.0, 0, 0.02, 0.7, 0.02)); for (let i = 0; i < 3; i++) parts.push(flagge(P(GE.box, '#ff5a4e', 0.055 + i * 0.09, 1.24, 0, 0.09, 0.17 - i * 0.03, 0.02), 0));
  return add(build(parts), x, z, { v: 2, cols: [cBox(0.62, 0.45, 0.62)] });
}
function palm(x, z) {   // Palme: krummer Stamm aus Ringen, zwei Kränze gezackter Wedel, Kokosnüsse
  const h = R(3.2, 4.4), lean = R(0.3, 0.8), a = R(0, 6.28), parts = [], ca = Math.cos(a), sa = Math.sin(a), w = 0.018;
  for (let i = 0; i < 6; i++) { const t = i / 6, t2 = (i + 1) / 6, k = 0.21 - t * 0.055, n = lean * (t2 * t2 - t * t) / (h / 6);
    parts.push(sway(P(GE.frustLo, i % 2 ? '#b07a45' : '#9a6236', ca * lean * t * t, h * (t + t2) / 2, sa * lean * t * t, k * 1.18, h / 6 + 0.07, k * 1.18, Math.PI + sa * n, 0, -ca * n), w)); }
  parts.push(P(GE.sphLo, '#c79a63', 0, 0.02, 0, 0.34, 0.16, 0.34));
  const tx = ca * lean, tz = sa * lean;
  for (let i = 0; i < 7; i++) { const b = i / 7 * 6.283 + R(-0.2, 0.2), g = pick(['#3fae4b', '#56c457', '#2f9e45']), L = LR(1.85, 2.2); parts.push(sway(P(GE.palme, g, tx, h - 0.02, tz, L, L, L * 0.92, 0, -b, LR(-0.02, 0.14)), w)); }
  for (let i = 0; i < 5; i++) { const b = i / 5 * 6.283 + LR(0, 0.6), L = LR(1.25, 1.5); parts.push(sway(P(GE.palme, '#7bd563', tx, h + 0.06, tz, L, L * 0.9, L * 0.92, 0, -b, LR(0.4, 0.62)), w)); }
  parts.push(sway(P(GE.sphLo, '#8a5a30', tx, h - 0.02, tz, 0.17, 0.2, 0.17), w));
  for (let i = 0; i < 4; i++) { const b = i * 1.6 + 0.3; parts.push(sway(P(GE.sphLo, i % 2 ? '#7a4a2a' : '#8f5a34', tx + Math.cos(b) * 0.23, h - 0.2, tz + Math.sin(b) * 0.23, 0.145), w)); }
  return add(build(parts), x, z, { v: 9, s: h < 3.8 ? 1.5 : 2.1, cols: [cCyl(h / 2, 0.2), cBall(1.1, tx, h - 0.3, tz)] });
}
const RETTUNG = ringGeo(0.2, 0.065, 16, 6);
function lifeguard(x, z, ry = 0) {   // Rettungsturm: Stelzen mit Streben, Bohlen, Geländer, Hütte, Rampe, Rettungsring, Fahne
  const parts = [], w = '#ffffff', r = '#ff5a4e', h = '#dba46c', g = '#dfe4ec';
  for (const [lx, lz] of [[-0.72, -0.72], [0.72, -0.72], [-0.72, 0.72], [0.72, 0.72]]) parts.push(P(GE.box, w, lx, 1, lz, 0.13, 2, 0.13), P(GE.box, '#aab2c0', lx, 0.06, lz, 0.24, 0.12, 0.24));
  for (const s of [-1, 1]) parts.push(P(GE.box, g, s * 0.72, 1.05, 0, 0.06, 0.08, 1.85, 0.75, 0, 0), P(GE.box, g, s * 0.72, 1.05, 0, 0.06, 0.08, 1.85, -0.75, 0, 0), P(GE.box, w, s * 0.72, 1.9, 0, 0.1, 0.1, 1.5));
  for (let i = 0; i < 6; i++) parts.push(P(GE.box, i % 2 ? h : shade(h, 0.9), -0.8 + i * 0.32, 2.06, 0, 0.31, 0.12, 1.95));
  for (const s of [-1, 1]) { parts.push(P(GE.box, w, s * 0.9, 2.42, 0.9, 0.08, 0.66, 0.08), P(GE.box, w, s * 0.9, 2.72, 0.32, 0.08, 0.07, 1.2), P(GE.box, w, s * 0.62, 2.72, 0.9, 0.56, 0.07, 0.08), P(GE.box, w, s * 0.62, 2.45, 0.9, 0.56, 0.05, 0.05)); }
  parts.push(P(GE.box, r, 0, 2.76, -0.25, 1.55, 1.3, 1.2)); for (const y of [2.4, 2.66, 2.92, 3.18]) parts.push(P(GE.box, shade(r, 0.8), 0, y, -0.25, 1.57, 0.025, 1.22));
  parts.push(P(GE.box, w, 0, 2.95, 0.36, 1.16, 0.72, 0.06), gl(P(GE.box, '#9fd6f2', 0, 2.95, 0.39, 1.0, 0.56, 0.05)), P(GE.box, w, 0, 2.95, 0.42, 0.06, 0.56, 0.03), P(GE.prism, w, 0, 3.4, -0.25, 1.95, 0.6, 1.62), P(GE.box, r, 0, 3.42, -0.25, 1.99, 0.08, 1.66));
  const ring = P(RETTUNG, w, 0.81, 2.86, -0.25, 1, 1, 1, 0, Math.PI / 2, 0); ring.paint = (px, py, pz) => Math.floor((Math.atan2(py - 2.86, pz + 0.25) / 6.28319 + 1) * 8) % 2 ? r : w;
  parts.push(ring, P(GE.cylLo, '#aab2c0', 0.9, 3.55, 0.88, 0.03, 1.7, 0.03));
  for (let i = 0; i < 4; i++) parts.push(flagge(P(GE.box, i % 2 ? '#ffd23f' : r, 0.97 + i * 0.14, 4.17, 0.88, 0.14, 0.36, 0.02), 0.9));
  parts.push(P(GE.box, h, 0, 1.03, 1.72, 0.62, 0.07, 2.55, 0.93, 0, 0)); for (let i = 0; i < 7; i++) parts.push(P(GE.box, w, 0, 0.24 + i * 0.29, 2.38 - i * 0.215, 0.6, 0.06, 0.06, 0.93, 0, 0));
  return add(build(parts), x, z, { v: 12, ry, cols: [cBox(0.85, 1.0, 0.85), cBox(0.95, 0.9, 0.95, 0, 2.9)] });
}
const MSTRAHL = bogen([[0, 0], [0.45, 0.62], [0.98, 0.3], [1.36, -1.05]], 0.06);
function shellFountain(x, z) {   // Muschelbrunnen auf dem Platz: gerippte Muschel mit Perle, Wasserbögen
  const st = '#f3e2c2', wa = '#7fd6fa', parts = [P(GE.cylHi, shade(st, 0.86), 0, 0.09, 0, 2.2, 0.18, 2.2), P(GE.cylHi, st, 0, 0.33, 0, 2.1, 0.54, 2.1), nass(P(GE.cylHi, '#5cc8f5', 0, 0.58, 0, 1.85, 0.08, 1.85)), P(GE.torus, '#fff6e8', 0, 0.62, 0, 2.0, 2.0, 0.6, Math.PI / 2, 0, 0),
    P(GE.sockel, '#ff9db6', 0, 0.72, 0, 0.62, 0.3, 0.62), stripes(P(GE.hemi, '#ffb3c7', 0, 0.78, 0, 0.98, 0.86, 0.98), '#ffb3c7', '#ffd3de', 20), P(GE.wulst, '#ffe4ea', 0, 0.8, 0, 1.06, 0.24, 1.06), gl(P(GE.sph, '#fff6e8', 0, 1.78, 0, 0.32), 1 * 0.9), P(GE.wulst, '#ff9db6', 0, 1.6, 0, 0.32, 0.3, 0.32)];
  for (let i = 0; i < 8; i++) { const f = i / 8 * 6.28319; parts.push(nass(P(MSTRAHL, wa, 0, 1.68, 0, 1, 1, 1, 0, f, 0)), zart(P(GE.blob, '#ffffff', Math.cos(f) * 1.36, 0.64, -Math.sin(f) * 1.36, 0.16, 0.05, 0.16))); }
  for (let i = 0; i < 12; i++) { const f = i / 12 * 6.28319; parts.push(P(GE.box, shade(st, 0.88), Math.cos(f) * 2.1, 0.36, Math.sin(f) * 2.1, 0.03, 0.4, 0.05, 0, -f, 0), zart(P(GE.blob, i % 2 ? '#ffb3c7' : '#ffffff', Math.cos(f + 0.26) * 2.1, 0.36, Math.sin(f + 0.26) * 2.1, 0.04, 0.11, 0.11, 0, -f - 0.26, 0))); }
  return add(build(parts), x, z, { v: 22, cols: [cCyl(0.3, 2.1), cBall(0.9, 0, 1.0)] });
}
function hut(x, z, ry = 0) {   // bunte Strandhütte
  return building(x, z, R(2.4, 3), R(2.2, 2.6), 1, { fh: 2.6, roof: 'pitched', base: false, awning: false, tile: 9, ry, rh: 0.4, latten: true,
    wall: pick(['#7fd3ff', '#ffb3c7', '#fff09a', '#b8f0c0', '#ffffff']), roofCol: pick(['#ff5a4e', '#4f8bff', '#ffffff', '#ffd23f']) });
}
function containers(x, z, ry) {   // Container-Stapel am Hafen (fallen gemeinsam): Wellblech, Eckbeschläge, Türen mit Riegelstangen
  const n = 1 + Math.floor(rnd() * 3), stack = [];
  for (let k = 0; k < n; k++) {
    const c = pick(['#ff5a4e', '#4f8bff', '#2fd3b9', '#ffd23f', '#ff8a3d']), d = shade(c, 0.8), dd = shade(c, 0.62), parts = [P(GE.box, c, 0, 1.3, 0, 5.9, 2.5, 2.3)];
    for (const s of [-1, 1]) { for (let i = 0; i < 13; i++) parts.push(zart(P(GE.box, d, -2.64 + i * 0.44, 1.3, s * 1.165, 0.17, 2.24, 0.05)));
      parts.push(P(GE.box, dd, 0, 0.1, s * 1.13, 6, 0.2, 0.16), P(GE.box, dd, 0, 2.5, s * 1.13, 6, 0.2, 0.16));
      for (const e of [-1, 1]) parts.push(P(GE.box, dd, e * 2.92, 1.3, s * 1.13, 0.18, 2.6, 0.18));
      parts.push(P(GE.box, '#ffffff', s * 1.7, 1.75, s * 1.2, 1.1, 0.5, 0.02), zart(P(GE.box, dd, s * 1.7, 1.75, s * 1.214, 0.8, 0.12, 0.01))); }   // Schild
    for (let i = 0; i < 9; i++) parts.push(zart(P(GE.box, d, -2.6 + i * 0.65, 2.565, 0, 0.2, 0.05, 1.86)));   // Dachsicken
    parts.push(P(GE.box, d, 2.97, 1.3, 0, 0.04, 2.2, 0.05)); for (const q of [-0.75, -0.3, 0.3, 0.75]) parts.push(P(GE.cylLo, '#dfe4ec', 3.0, 1.3, q, 0.035, 2.2, 0.035), P(GE.box, '#dfe4ec', 3.02, 1.05, q + 0.1, 0.03, 0.06, 0.24));
    stack.push(add(build(parts), x, z, { v: 15, ry, y: k * 2.6, cols: [cBox(3, 1.3, 1.2)] }));
  }
  for (const o of stack) o.link = stack;
}
function boat(x, z, ry) {   // Ruderboot am Strand
  const c = pick(['#ffffff', '#4f8bff', '#ff5a4e', '#ffd23f']); return add(build(ruderboot(c)), x, z, { v: 6, ry, cols: [cBox(1.5, 0.35, 0.65, 0, 0.35)] });
}
// Strandbuggy (vorne = +x): offene Wanne, Kotflügel, Sitze, Lenkrad, Überrollbügel, Scheibe, Lampen, Reserverad
const WANNE = extrudeXY([[-1.5, 0.45], [-1.52, 0.92], [-0.95, 1.0], [-0.82, 0.74], [0.32, 0.74], [0.5, 1.02], [1.3, 0.9], [1.56, 0.7], [1.52, 0.45]]), BUEGEL = bogen([[-0.62, 0], [-0.62, 0.95], [-0.48, 1.12], [0.48, 1.12], [0.62, 0.95], [0.62, 0]], 0.05, 14, 5);
export function buggy(x, z, ry, drive) {
  const c = pick(['#ff5a4e', '#ffd23f', '#2fd3b9', '#ff7ac6', '#4f8bff', '#ff8a3d']), d = shade(c, 0.78), k = '#3a4152', c2 = c === '#ffd23f' ? '#ffffff' : lpick(['#ffffff', '#ffffff', '#ffd23f']), parts = [gl(P(WANNE, c, 0, 0, 0, 1, 1, 1.28)), P(GE.box, k, -0.25, 0.76, 0, 1.1, 0.05, 1.12), P(GE.box, k, 0, 0.42, 0, 2.7, 0.14, 1.3),
    P(GE.box, c2, 0.92, 1.0, 0, 0.86, 0.03, 0.2, 0, 0, -0.14), P(GE.box, k, 1.64, 0.55, 0, 0.12, 0.13, 1.5), P(GE.box, k, -1.62, 0.6, 0, 0.12, 0.13, 1.4), P(GE.box, '#ffffff', 1.71, 0.56, 0, 0.02, 0.1, 0.36)];
  for (const s of [-1, 1]) {
    for (const wx of [1.05, -1.05]) parts.push(gl(P(GE.rbox, c, wx, 0.93, s * 0.82, 0.96, 0.12, 0.44)), P(GE.box, d, wx + 0.44, 0.78, s * 0.82, 0.1, 0.26, 0.42), P(GE.box, d, wx - 0.44, 0.78, s * 0.82, 0.1, 0.26, 0.42));   // Kotflügel
    parts.push(P(GE.rbox, k, -0.42, 0.9, s * 0.31, 0.5, 0.16, 0.48), P(GE.rbox, k, -0.68, 1.16, s * 0.31, 0.15, 0.56, 0.46, 0, 0, 0.18), P(GE.rbox, c2, -0.75, 1.48, s * 0.31, 0.12, 0.16, 0.26),   // Sitze
      P(GE.cylLo, '#dfe4ec', 1.5, 0.8, s * 0.42, 0.15, 0.08, 0.15, 0, 0, Math.PI / 2), leucht(P(GE.cylLo, '#fff6c8', 1.56, 0.8, s * 0.42, 0.115, 0.04, 0.115, 0, 0, Math.PI / 2), 0.7), P(GE.box, '#ff4136', -1.56, 0.82, s * 0.48, 0.05, 0.1, 0.2),
      P(GE.box, k, 0.5, 1.28, s * 0.56, 0.05, 0.56, 0.05, 0, 0, 0.3), P(GE.box, c2, 0, 0.6, s * 0.645, 1.1, 0.07, 0.01)); }
  parts.push(P(BUEGEL, k, -0.95, 0.9, 0, 1, 1, 1, 0, Math.PI / 2, 0), P(BUEGEL, k, 0.12, 0.9, 0, 1, 1, 1, 0, Math.PI / 2, 0)); for (const s of [-1, 1]) parts.push(P(GE.box, k, -0.42, 2.0, s * 0.45, 1.1, 0.07, 0.07));
  parts.push(gl(P(GE.box, '#bfe6f7', 0.5, 1.3, 0, 0.03, 0.46, 1.08, 0, 0, 0.3)), P(GE.box, k, 0.42, 1.56, 0, 0.05, 0.05, 1.14), P(GE.ring, k, 0.13, 1.16, 0.31, 0.17, 0.17, 0.2, 0, Math.PI / 2 - 0.5, 0), P(GE.cylLo, k, 0.28, 1.07, 0.31, 0.025, 0.34, 0.025, 0, 0, 1.05));
  parts.push(P(GE.cyl, '#2a2d36', -1.5, 1.15, 0, 0.36, 0.2, 0.36, 0, 0, Math.PI / 2 - 0.12), P(GE.cylLo, '#d9dde5', -1.61, 1.16, 0, 0.2, 0.04, 0.2, 0, 0, Math.PI / 2 - 0.12));   // Reserverad
  if (rnd() < 0.5) { const b = pick(['#ffffff', '#ffd23f', '#ff7ac6']), b2 = b === '#ffffff' ? '#ff5a4e' : '#ffffff', q = -Math.PI / 2; parts.push(gl(P(BRETT, b, -1.48, 2.1, 0, 1.05, 1.25, 0.09, q, 0, q)), P(GE.box, b2, -0.2, 2.1, 0, 2.3, 0.1, 0.035), P(GE.box, b2, 0.2, 2.1, 0, 0.14, 0.098, 0.56), P(GE.box, b2, 0.42, 2.1, 0, 0.05, 0.098, 0.54)); }   // Surfbrett auf dem Dach
  wheels(parts, [[1.05, 0.85], [-1.05, 0.85], [1.05, -0.85], [-1.05, -0.85]], 0.45, 0.35);
  return add(build(parts), x, z, { v: 14, ry, cols: [cBox(1.5, 0.55, 0.85, 0, 0.6), cBox(0.6, 0.45, 0.7, -0.3, 1.4)], ...(drive ? { drive } : {}) });
}

// ---------- Endboss: Leuchtturm ----------
function lighthouse(x, z) {
  const g = new THREE.Group(), mats = [], parts = [], cols = [cCyl(1.5, 9.0)], st = '#a7afbf', k = '#3a4152', rot = '#ff4136';
  parts.push(P(tube(7.9, 8.3, 3, 40), st, 0, 1.5, 0), P(tube(8.05, 8.05, 0.4, 40), '#8a93a5', 0, 3.1, 0), P(tube(7.5, 7.5, 0.06, 40), '#c3c9d4', 0, 3.32, 0));   // Steinsockel
  for (const [y, f0] of [[0.75, 0], [1.6, 0.13], [2.4, 0]]) kreis(24, 8.28 - y * 0.13, (px, pz, f, i) => parts.push(P(GE.box, i % 3 ? '#9aa3b5' : '#b9c0cc', px, y, pz, 1.9, 0.62, 0.16, 0, f, 0)), f0);   // Quader
  for (let i = 0; i < 22; i++) { const a = i / 22 * 6.283, c = pick(['#8a93a5', '#a7afbf', '#7d8699']), r = R(0.85, 1.05); parts.push(P(GE.dodec, c, Math.cos(a) * 8.3, 0.55, Math.sin(a) * 8.3, r * 1.1, r * 0.95, r, LR(0, 3), LR(0, 3), 0)); if (i % 2) parts.push(P(GE.dodec, shade(c, 1.1), Math.cos(a + 0.14) * 8.95, 0.2, Math.sin(a + 0.14) * 8.95, 0.42, 0.36, 0.42, 1, LR(0, 3), 0)); }   // Felsen ringsum
  let y = 3.3; const segs = 6, hs = 5;
  for (let i = 0; i < segs; i++) {   // rot-weiß gestreifter Turm, nach oben schmaler
    const r0 = 5.4 - i * 0.3, r1 = r0 - 0.3, c = i % 2 ? '#ffffff' : rot;
    parts.push(P(tube(r1, r0, hs, 36), c, 0, y + hs / 2, 0), P(tube(r1 + 0.09, r1 + 0.09, 0.22, 36), shade(c, 0.86), 0, y + hs - 0.1, 0));
    for (const q of [1.25, 2.5, 3.75]) parts.push(zart(P(tube(r0 - q / hs * 0.3 + 0.012, r0 - q / hs * 0.3 + 0.012, 0.05, 36), shade(c, 0.9), 0, y + q, 0)));
    for (let f = 0; f < 4; f++) { const q = f * Math.PI / 2 + (i % 2 ? 0 : Math.PI / 4), rr = r0 - 0.15, s = Math.sin(q), co = Math.cos(q); // Fenster mit Rahmen, Bogen, Bank
      parts.push(P(GE.box, '#ffffff', s * rr, y + 2.5, co * rr, 1.15, 1.75, 0.3, 0, q, 0), P(GE.cyl, '#ffffff', s * rr, y + 3.36, co * rr, 0.575, 0.3, 0.575, Math.PI / 2, 0, -q), gl(P(GE.box, '#6fbbe8', s * (rr + 0.13), y + 2.5, co * (rr + 0.13), 0.8, 1.45, 0.08, 0, q, 0)), P(GE.box, '#ffffff', s * (rr + 0.18), y + 2.55, co * (rr + 0.18), 0.07, 1.45, 0.04, 0, q, 0), P(GE.box, '#ffffff', s * (rr + 0.18), y + 2.6, co * (rr + 0.18), 0.8, 0.07, 0.04, 0, q, 0), P(GE.box, shade(c, 0.75), s * (rr + 0.12), y + 1.56, co * (rr + 0.12), 1.4, 0.16, 0.36, 0, q, 0)); }
    y += hs;
  }
  // Tür mit Rahmen, Rundbogen, Beschlägen und Treppe
  parts.push(P(GE.box, '#ffffff', 0, 4.75, 5.3, 2.2, 2.9, 0.4), P(GE.cyl, '#ffffff', 0, 6.2, 5.3, 1.1, 0.4, 1.1, Math.PI / 2, 0, 0), P(GE.box, '#8a5634', 0, 4.65, 5.48, 1.7, 2.7, 0.14), P(GE.cyl, '#8a5634', 0, 6.0, 5.48, 0.85, 0.14, 0.85, Math.PI / 2, 0, 0), P(GE.blob, '#ffd23f', 0.55, 4.6, 5.6, 0.12));
  for (const q of [-0.55, 0, 0.55]) parts.push(P(GE.box, '#6f4327', q, 4.75, 5.56, 0.05, 2.8, 0.02)); for (const q of [4.0, 5.5]) parts.push(P(GE.box, k, -0.35, q, 5.57, 1.0, 0.14, 0.03));
  for (let i = 0; i < 3; i++) parts.push(P(GE.box, '#c3c9d4', 0, 3.42 - i * 0.02 + (2 - i) * 0.12, 5.9 + i * 0.42, 2.6 + i * 0.4, 0.14, 0.44));
  // Galerie: Konsolen, Boden, Geländer mit zwei Handläufen
  kreis(16, 4.1, (px, pz, f) => parts.push(P(GE.box, k, px, y - 0.32, pz, 0.2, 0.7, 0.9, 0, f, 0)));
  parts.push(P(tube(4.85, 4.7, 0.5, 40), k, 0, y + 0.25, 0), P(tube(4.6, 4.6, 0.04, 40), '#6d7686', 0, y + 0.52, 0));
  kreis(24, 4.55, (px, pz) => parts.push(P(GE.cylLo, k, px, y + 1.05, pz, 0.06, 1.15, 0.06)));
  parts.push(P(ringGeo(4.55, 0.1, 44, 6), k, 0, y + 1.65, 0, 1, 1, 1, Math.PI / 2), P(ringGeo(4.55, 0.055, 44, 5), k, 0, y + 1.1, 0, 1, 1, 1, Math.PI / 2));
  // Laterne: Brüstung, Glas mit Sprossen, Linse, gerippte Kuppel mit Knauf und Blitzableiter
  parts.push(P(tube(2.75, 2.85, 0.9, 32), '#ffffff', 0, y + 0.95, 0), leucht(P(tube(2.5, 2.5, 2.6, 32), '#fff3a8', 0, y + 2.6, 0), 0.9), P(tube(1.1, 1.1, 2.2, 16), '#ffffff', 0, y + 2.6, 0));
  kreis(12, 2.56, (px, pz, f) => parts.push(P(GE.box, k, px, y + 2.6, pz, 0.12, 2.6, 0.12, 0, f, 0))); for (const q of [2.1, 3.1]) parts.push(P(ringGeo(2.56, 0.05, 32, 4), k, 0, y + q, 0, 1, 1, 1, Math.PI / 2));
  parts.push(P(tube(3.15, 3.15, 0.3, 32), k, 0, y + 4.0, 0), P(lathe([[3.05, 0], [2.75, 0.75], [2.0, 1.5], [1.0, 2.0], [0, 2.2]], 24), rot, 0, y + 4.15, 0)); gl(parts[parts.length - 1], 0.6);
  kreis(12, 1, (px, pz, f) => { for (const [r, h, L, a] of [[2.93, 0.38, 0.85, 1.18], [2.42, 1.15, 1.05, 0.78], [1.52, 1.78, 1.12, 0.46], [0.52, 2.14, 1.05, 0.2]]) parts.push(P(GE.box, shade(rot, 0.8), px * r, y + 4.19 + h, pz * r, 0.09, 0.09, L, ...neig(f, a))); });   // Rippen folgen der Kuppel
  parts.push(P(GE.sph, k, 0, y + 6.5, 0, 0.36), P(GE.cylLo, k, 0, y + 7.0, 0, 0.05, 1.0, 0.05));
  cols.push(cCyl(15, 5.0, 0, 18.3), cCyl(3.5, 3.2, 0, y + 3.5));
  const em = MAT.clone(); mats.push(em); g.add(build(parts, em));
  // Lichtkegel, der sich dreht
  const bm = new THREE.MeshBasicMaterial({ color: 0xfff6b0, transparent: true, opacity: 0.4, depthWrite: false, toneMapped: false }); bm.userData = NO_OUTLINE;
  const beam = beamGrp(bm); beam.position.y = y + 2.5; g.add(beam);
  const o = addBoss(g, x, z, cols, mats, y + 7, 9.3);
  o.anim = dt => { beam.rotation.y += dt * 1.1; };
  return o;
}
function beamGrp(mat) {   // zwei Lichtkegel, die vom Licht nach außen breiter werden
  const g = new THREE.Group(), geo = new THREE.ConeGeometry(2.2, 16, 24, 1, true).rotateZ(-Math.PI / 2).translate(-9, 0, 0);
  for (const ry of [0, Math.PI]) { const m = new THREE.Mesh(geo, mat); m.rotation.y = ry; g.add(m); }
  return g;
}
// Dünen am Kartenrand: flache Sandhügel mit Strandhafer, der sich im Wind wiegt
function duene(x, z, k, g) {
  const parts = [zart(P(GE.sph, g, x, 0, z, k * 1.55, k * 0.62, k * 1.3), 0.03), zart(P(GE.sphLo, shade(g, 1.05), x + LR(-0.8, 0.8), 0, z + LR(-0.8, 0.8), k, k * 0.46, k), 0.03)];
  for (let b = 0; b < 2; b++) { const px = x + LR(-0.6, 0.6) * k, pz = z + LR(-0.6, 0.6) * k; for (let i = 0; i < 6; i++) parts.push(sway(zart(P(GE.blatt, i % 2 ? '#9cbf52' : '#7fa83f', px, k * 0.5, pz, LR(0.6, 0.95), 0.8, 0.13, 0, i * 1.05 + LR(0, 0.4), LR(0.75, 1.2))), 0.05)); }
  return parts;
}

// ---------- Welt bauen ----------
export function create() {
  setSeed(21);
  meer(101);                                                        // Meer rundherum, die Wellen laufen auf den Strand
  flat(2 * MAP + 40, 2 * MAP + 40, 0, 0, 0, SAND, 10);              // Sandinsel
  roadNet({ walk: PLANKS, road: ROAD, walkScale: 4, curbs: false });
  edgeRing(['#e8c87a', '#f0d590', '#dcb868'], [1.1, 1.6], undefined, undefined, undefined, duene);   // Dünen am Rand
  const PLAZAS = ['15,15', '-45,-15', '75,45', '-75,-45', '45,-75'];
  const BOSS = '45,-45';
  for (const bx of BLOCKS) for (const bz of BLOCKS) {
    const cd = Math.max(Math.abs(bx), Math.abs(bz)), r0 = rnd(), key = bx + ',' + bz;
    if (key === BOSS) { lighthouse(bx, bz); for (const [ox, oz] of [[-11, -11], [11, -11], [-11, 11], [11, 11]]) palm(bx + ox, bz + oz); continue; }
    const kind = PLAZAS.includes(key) ? 'plaza' : r0 < 0.17 ? 'beach' : r0 < 0.25 ? 'harbor' : r0 < 0.31 ? 'palms'
      : (cd <= 15 && r0 < 0.8) || (cd <= 45 && r0 < 0.56) ? 'hotel' : 'huts';
    if (kind === 'huts') {   // Strandhütten und Ferienhäuser
      for (const ox of [-5, 5]) for (const oz of [-5, 5]) {
        if (rnd() < 0.2) { hut(bx + ox, bz + oz); continue; }
        const k = rnd() + (cd < 50 ? 0.25 : 0.05), fl = k < 0.38 ? 1 : k < 0.82 ? 2 : 3, sz = fl === 1 ? [4.5, 5.5] : fl === 2 ? [5.5, 7] : [6.5, 8];
        building(bx + ox, bz + oz, R(sz[0], sz[1]), R(sz[0], sz[1] - 0.3), fl, { roof: rnd() < 0.6 ? 'pitched' : 'flat',
          wall: pick(['#ffffff', '#fff1d6', '#d4f2ff', '#ffe0e8', '#fff7b8']), roofCol: pick(['#4f8bff', '#2fd3b9', '#ff8a3d', '#ff5a4e']), awnCol: pick(SW) });
      }
      for (let i = 0; i < 3; i++) { const p = freeSpot(bx, bz, 9.5, 1.4); if (p) palm(...p); }
      for (let i = 0; i < 3; i++) { const p = freeSpot(bx, bz, 9.5, 0.5); if (p) (rnd() < 0.5 ? surfboard : bucket)(...p); }
    } else if (kind === 'hotel') {   // Hotel mit Balkonen
      building(bx, bz - 1, R(12, 14.5), R(10.5, 12.5), Math.round(R(5, 7)) + (cd <= 15 ? 2 : 0), { roof: 'flat', awning: false,
        wall: pick(['#ffffff', '#fff1d6', '#ffe0e8', '#d4f2ff']), balcony: pick(['#4f8bff', '#2fd3b9', '#ff8a3d', '#ff7ac6']), band: '#ffffff' });
      for (const [ox, oz] of [[-9, 9], [9, 9]]) palm(bx + ox, bz + oz);
      deckChair(bx - 4, bz + 9, Math.PI / 2); deckChair(bx - 2.6, bz + 9, Math.PI / 2); parasol(bx + 3, bz + 9.5);
    } else if (kind === 'beach') {   // Strand: Handtücher, Schirme, Liegestühle, Strandkörbe
      for (let i = 0; i < 9; i++) { const p = freeSpot(bx, bz, 10, 1.0); if (p) towel(...p); }
      for (let i = 0; i < 6; i++) { const p = freeSpot(bx, bz, 10, 1.2); if (p) parasol(...p); }
      for (let i = 0; i < 6; i++) { const p = freeSpot(bx, bz, 10, 0.9); if (p) deckChair(...p); }
      for (let i = 0; i < 3; i++) { const p = freeSpot(bx, bz, 10, 1.0); if (p) strandkorb(...p); }
      for (let i = 0; i < 4; i++) { const p = freeSpot(bx, bz, 10, 0.5); if (p) beachBall(...p); }
      for (let i = 0; i < 2; i++) { const p = freeSpot(bx, bz, 9, 0.8); if (p) sandcastle(...p); }
      for (let i = 0; i < 2; i++) { const p = freeSpot(bx, bz, 9, 1.8); if (p) boat(...p, R(0, 6.28)); }
      const p = freeSpot(bx, bz, 7, 1.5); if (p) lifeguard(...p, R(-0.5, 0.5));
    } else if (kind === 'palms') {   // Palmenhain mit Pool
      teich(bx + R(-3, 3), bz + R(-3, 3), 8, 5, { ufer: '#d9bd7a' });
      for (let i = 0; i < 11; i++) { const p = freeSpot(bx, bz, 10, 1.4); if (p) palm(...p); }
      for (let i = 0; i < 6; i++) { const p = freeSpot(bx, bz, 10, 0.9); if (p) deckChair(...p); }
      for (let i = 0; i < 3; i++) { const p = freeSpot(bx, bz, 9, 1.2); if (p) parasol(...p); }
      for (let i = 0; i < 2; i++) { const p = freeSpot(bx, bz, 9, 0.5); if (p) bin(...p); }
    } else if (kind === 'harbor') {   // Hafen: Container und Buggys
      flat(22, 22, bx, bz, 0.012, TEX.asphalt, 8);
      for (const oz of [-6, 0, 6]) for (const ox of [-4.5, 4.5]) if (rnd() < 0.8) containers(bx + ox, bz + oz, 0);
      for (let i = 0; i < 3; i++) buggy(bx - 7 + i * 7, bz + 10, 0);
      lamp(bx - 10, bz - 10, '#ffffff', '#bfe9ff'); lamp(bx + 10, bz - 10, '#ffffff', '#bfe9ff');
    } else {   // Platz an der Promenade
      flat(22, 22, bx, bz, 0.012, TEX.plaza, 4);
      shellFountain(bx, bz);
      for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.4; bench(bx + Math.cos(a) * 5.5, bz + Math.sin(a) * 5.5, -a - Math.PI / 2, '#ffffff'); }
      for (const [lx, lz] of [[-8, -8], [8, -8], [-8, 8], [8, 8]]) lamp(bx + lx, bz + lz, '#ffffff', '#bfe9ff');
      building(bx + 7, bz - 7.5, 3.5, 3, 1, { fh: 2.8, roof: 'pitched', base: false, rh: 0.4, wall: '#ffe0e8', roofCol: '#ff7ac6', awnCol: '#ffd23f' });   // Eisdiele
      for (let i = 0; i < 3; i++) { const p = freeSpot(bx, bz, 9, 0.5); if (p) bin(...p); }
      for (let i = 0; i < 3; i++) { const p = freeSpot(bx, bz, 10, 1.4); if (p) palm(...p); }
    }
  }
  for (const rc of ROADS) {   // Promenade: Laternen, Mülleimer, Kleinkram, parkende Buggys
    let step = 0;
    for (let t = -MAP + 3; t < MAP - 2; t += 10, step++) {
      if (ROADS.some(r => Math.abs(t - r) < 7)) continue;
      const s = step % 2 ? 1 : -1;
      lamp(t, rc + s * 4.4, '#ffffff', '#bfe9ff'); lamp(rc + s * 4.4, t, '#ffffff', '#bfe9ff');
      if (rnd() < 0.35) bin(t + 2, rc - s * 4.4);
      if (rnd() < 0.35) bin(rc - s * 4.4, t + 2);
      if (rnd() < 0.35) surfboard(t + 4, rc + s * 4.3); if (rnd() < 0.35) bucket(rc - s * 4.2, t - 4);
      if (rnd() < 0.3) palm(t - 4, rc - s * 4.4); if (rnd() < 0.3) palm(rc + s * 4.4, t - 4);   // Palmen an der Promenade
    }
    for (let t = -MAP + 6; t < MAP - 4; t += R(8, 13)) {
      if (ROADS.some(r => Math.abs(t - r) < 9)) continue;
      if (rnd() < 0.45) geparkt(buggy(t, rc + pick([-1, 1]) * 2.4, 0), rc, 'x');
      if (rnd() < 0.45) geparkt(buggy(rc + pick([-1, 1]) * 2.4, t, Math.PI / 2), rc, 'z');
    }
  }
  for (let i = 0; i < 34; i++) {   // fahrende Buggys
    const ax = rnd() < 0.5 ? 'x' : 'z', rc = pick(ROADS), dir = pick([-1, 1]), t = R(-MAP + 8, MAP - 8);
    const drive = { ax, rc, dir, sp: R(3.5, 5.5), curve: null, pending: null, decided: null };
    if (ax === 'x') buggy(t, laneOf('x', rc, dir), dir > 0 ? 0 : Math.PI, drive);
    else buggy(laneOf('z', rc, dir), t, dir > 0 ? -Math.PI / 2 : Math.PI / 2, drive);
  }
  scatter(260, swimmer, { r: 0.3 });   // Badegäste
  scatter(70, crab, { r: 0.3 });       // Krabben
  scatter(100, (x, z) => (rnd() < 0.4 ? beachBall : rnd() < 0.5 ? bucket : towel)(x, z), { r: 0.4 });
  strassenOrdnen(0.95, 2.72);
}
