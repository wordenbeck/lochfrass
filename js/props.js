// Lochfrass! – Mehr Details: Garten, Spielplatz, Café, Straßenmöbel, Fahrzeuge, Hunde und Boden-Schmuck
// Alles im eigenen Comic-Look. Kleine Dinge aus einfachen Formen (wenige Dreiecke), damit es auf dem iPad flüssig bleibt.
import { INK, R, LR, pick, rnd, P, GE, build, add, cBox, cCyl, cBall, cCone, C, shade, walkState, wheels, lpick, chance, bodenTeile,
  legs, nick, nickZ, wedel, schaukel, ampel, rad, gl, leucht, nass, zart, stripes } from './kit.js';

const FLOWERS = ['#ff7ac6', '#ffd23f', '#ff5a4e', '#ffffff', '#9b6bff'];
const BRIGHT = ['#ff5a4e', '#4f8bff', '#ffd23f', '#2fd3b9', '#ff7ac6', '#ff8a3d'];

// ================= Boden-Schmuck =================
// Wege, Einfahrten, Gullydeckel, Pfeile, Blumenbeete: kein Futter. Alles wird am Ende zu EINEM Mesh verschmolzen
// (kostet fast nichts) und wird über dem Loch nicht gezeichnet, genau wie der Boden.
const decoParts = [];
export const decoFlat = (hex, x, z, w, d, ry = 0, y = 0.035) => decoParts.push(P(GE.box, hex, x, y, z, w, 0.03, d, 0, ry, 0));
export const decoDisc = (hex, x, z, r, y = 0.04) => decoParts.push(P(GE.cylLo, hex, x, y, z, r, 0.03, r));
export function flowerBed(x, z, w, d, ry = 0) {   // Beet: Erde mit Holzrand, Blüten mit fünf Blättern und Blattgrün
  const c = Math.cos(ry), s = Math.sin(ry), at = (lx, lz) => [x + lx * c + lz * s, z - lx * s + lz * c], n = Math.round(w * d * 2.2);
  decoFlat('#7d4a28', x, z, w, d, ry, 0.04);
  for (const e of [-1, 1]) { const [ax, az] = at(0, e * d / 2), [bx, bz] = at(e * w / 2, 0);
    decoParts.push(P(GE.box, '#b5733d', ax, 0.06, az, w + 0.12, 0.12, 0.1, 0, ry, 0), P(GE.box, '#a56635', bx, 0.06, bz, 0.1, 0.12, d + 0.12, 0, ry, 0)); }
  for (let i = 0; i < n; i++) {
    const [px, pz] = at(R(-w / 2 + 0.2, w / 2 - 0.2), R(-d / 2 + 0.2, d / 2 - 0.2)), grün = rnd() < 0.3, col = grün ? pick(C.leaf) : pick(FLOWERS);
    if (grün) for (let k = 0; k < 3; k++) decoParts.push(P(GE.blatt, k ? col : shade(col, 0.85), px, 0.1, pz, 0.24, 0.2, 0.13, 0, k * 2.1 + i, 0.5));
    else for (const [ox, oz, k] of [[0, 0, 1], [LR(0.18, 0.3), LR(-0.12, 0.12), 0.72], [LR(-0.12, 0.12), LR(0.18, 0.3), 0.62]]) { const f = LR(0, 6.28), qx = px + ox, qz = pz + oz; decoParts.push(P(GE.blatt, '#4aa838', qx, 0.08, qz, 0.26, 0.15, 0.14, 0, f + 2, 0.3), P(GE.bluete, col, qx, 0.1 + k * 0.08, qz, 0.18 * k, 1, 0.18 * k, LR(-0.2, 0.2), f, LR(-0.2, 0.2)), P(GE.blob, col === '#ffd23f' ? '#ff8a3d' : '#ffd23f', qx, 0.105 + k * 0.08, qz, 0.055 * k, 0.03, 0.055 * k)); }
  }
}
export function arrow(x, z, ry) {   // Fahrbahn-Pfeil (zeigt in lokale +x-Richtung)
  const c = Math.cos(ry), s = Math.sin(ry), at = (lx, lz) => [x + lx * c + lz * s, z - lx * s + lz * c];
  decoFlat('#ffffff', ...at(-0.25, 0), 1.9, 0.22, ry);
  decoFlat('#ffffff', ...at(0.5, 0.24), 0.8, 0.22, ry + 0.6);   // Spitze: beide Striche laufen vorne zusammen
  decoFlat('#ffffff', ...at(0.5, -0.24), 0.8, 0.22, ry - 0.6);
}
export function manhole(x, z) {   // Gullydeckel: Rahmen, Deckel mit Ringen und Schlitzen
  const ry = LR(0, 3);
  decoParts.push(P(GE.cyl, '#39404f', x, 0.04, z, 0.56, 0.03, 0.56), P(GE.cyl, '#7b8497', x, 0.045, z, 0.46, 0.03, 0.46), P(GE.cyl, '#616a7c', x, 0.047, z, 0.4, 0.03, 0.4), P(GE.cylLo, '#7b8497', x, 0.05, z, 0.13, 0.03, 0.13));
  for (let k = 0; k < 6; k++) { const f = ry + k * 1.0472; decoParts.push(P(GE.box, '#39404f', x + Math.cos(f) * 0.27, 0.05, z - Math.sin(f) * 0.27, 0.17, 0.03, 0.05, 0, f, 0)); }
}
export function flushDeco() { if (decoParts.length) bodenTeile(decoParts); decoParts.length = 0; }

// ================= Garten =================
export function pool(x, z) {   // Planschbecken: zwei Luftringe mit Punkten, Wasser, manchmal ein Schwimmtier
  const r = R(1.15, 1.5), c = pick(['#4f8bff', '#ff7ac6', '#2fd3b9', '#ffd23f']), parts = [P(GE.wulst, c, 0, 0.15, 0, r, 0.72 * r, r), P(GE.wulst, '#ffffff', 0, 0.37, 0, r * 0.97, 0.66 * r, r * 0.97),
    P(GE.cyl, '#8a93a8', 0, 0.05, 0, r * 0.8, 0.08, r * 0.8), nass(P(GE.cyl, '#5cc8f5', 0, 0.36, 0, r * 0.72, 0.06, r * 0.72))];
  for (let i = 0; i < 10; i++) { const a = i * 0.6283; parts.push(P(GE.blob, i % 2 ? c : '#ffd23f', Math.cos(a) * r * 0.93, 0.4, Math.sin(a) * r * 0.93, 0.09, 0.07, 0.09)); }
  if (chance(0.6)) { const f = LR(0, 6), dx = Math.cos(f) * r * 0.35, dz = Math.sin(f) * r * 0.35, e = '#ffd23f';   // Quietscheente
    parts.push(P(GE.sphLo, e, dx, 0.44, dz, 0.17, 0.1, 0.13), P(GE.sphLo, e, dx + 0.1, 0.57, dz, 0.085), P(GE.blob, '#ff8a3d', dx + 0.19, 0.56, dz, 0.05, 0.03, 0.05), P(GE.box, INK, dx + 0.15, 0.6, dz, 0.03, 0.03, 0.1)); }
  return add(build(parts), x, z, { v: 5, cols: [cCyl(0.25, r)] });
}
export function trampoline(x, z) {   // Rahmenpolster, Federn, Sprungtuch mit Zielkreuz, Beine
  const r = R(1.0, 1.2), c = pick(['#4f8bff', '#2fd3b9', '#ff8a3d']), parts = [P(GE.wulst, c, 0, 0.66, 0, r, 0.3 * r, r), P(GE.cyl, '#2a2d36', 0, 0.63, 0, r * 0.68, 0.05, r * 0.68),
    P(GE.ring, '#ffffff', 0, 0.66, 0, r * 0.3, r * 0.3, 0.08, Math.PI / 2, 0, 0), zart(P(GE.box, '#ffffff', 0, 0.66, 0, r * 0.3, 0.02, 0.05)), zart(P(GE.box, '#ffffff', 0, 0.66, 0, 0.05, 0.02, r * 0.3))];
  for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6, q = Math.cos(a), w = Math.sin(a); parts.push(P(GE.box, '#d9dde5', q * r * 0.72, 0.66, w * r * 0.72, 0.16, 0.03, 0.04, 0, -a, 0)); }
  for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + 0.3, q = Math.cos(a), w = Math.sin(a);
    parts.push(P(GE.box, i % 2 ? '#ffffff' : shade(c, 0.8), q * r * 0.9, 0.745, w * r * 0.9, 0.09, 0.03, 0.2, 0, -a, 0)); if (i % 3 !== 2) parts.push(P(GE.cylLo, '#7b8497', q * r * 0.84, 0.3, w * r * 0.84, 0.045, 0.6, 0.045), P(GE.box, '#7b8497', q * r * 0.84, 0.03, w * r * 0.84, 0.06, 0.06, 0.4, 0, -a, 0)); }
  return add(build(parts), x, z, { v: 4, cols: [cCyl(0.36, r, 0, 0.36)] });
}
export function parasol(x, z, col = pick(BRIGHT)) {   // Tisch mit Tassen, zwei Stühle, Sonnenschirm mit Streifen und Volant
  const st = '#e9eef5', gr = '#9aa3b5', parts = [P(GE.cyl, '#ffffff', 0, 0.72, 0, 0.5, 0.05, 0.5), P(GE.cylLo, gr, 0, 0.36, 0, 0.045, 0.72, 0.045), P(GE.sockel, gr, 0, 0.04, 0, 0.26, 0.08, 0.26),
    P(GE.cylLo, st, 0, 1.45, 0, 0.035, 1.9, 0.035), stripes(P(GE.cone, col, 0, 2.2, 0, 1.05, 0.42, 1.05), col, '#ffffff', 12), zart(stripes(P(GE.cyl, col, 0, 1.96, 0, 1.03, 0.12, 1.03), shade(col, 0.85), '#e6e9f0', 8)), P(GE.blob, col, 0, 2.45, 0, 0.08)];
  for (const s of [-1, 1]) { parts.push(P(GE.rbox, '#ffffff', s * 0.85, 0.45, 0, 0.42, 0.07, 0.42), P(GE.box, gr, s * 1.05, 0.94, 0, 0.06, 0.06, 0.44),
      P(GE.cylLo, col, s * 0.27, 0.79, -s * 0.12, 0.06, 0.1, 0.06), P(GE.cylLo, '#ffffff', s * 0.27, 0.75, -s * 0.12, 0.1, 0.02, 0.1));   // Tasse mit Untertasse
    for (const k of [-1, 0, 1]) parts.push(P(GE.box, '#ffffff', s * 1.04, 0.7, k * 0.14, 0.035, 0.46, 0.07));
    for (const k of [-1, 1]) for (const e of [-1, 1]) parts.push(P(GE.box, gr, s * 0.85 + e * 0.17, 0.22, k * 0.17, 0.04, 0.44, 0.04)); }
  return add(build(parts), x, z, { v: 4, ry: R(0, 6.28), cols: [cBox(1.08, 0.38, 0.25, 0, 0.38), cCyl(0.6, 0.05, 0, 1.35), cCone(0.21, 1.05, 0, 2.2)] });
}
export function swing(x, z, ry = R(0, 6.28)) {   // Schaukelgestell: zwei Sitze an Ketten schwingen im Wind
  const c = pick(['#ff8a3d', '#4f8bff', '#3fae6b']), parts = [P(GE.cylLo, c, 0, 2.05, 0, 0.07, 2.7, 0.07, 0, 0, Math.PI / 2)];
  for (const sx of [-1.25, 1.25]) { for (const sz of [-1, 1]) parts.push(P(GE.cylLo, c, sx, 1.02, sz * 0.42, 0.06, 2.2, 0.06, -sz * 0.39, 0, 0), P(GE.cylLo, '#ffffff', sx, 0.12, sz * 0.8, 0.075, 0.2, 0.075, -sz * 0.39, 0, 0));
    parts.push(P(GE.box, shade(c, 0.8), sx, 0.95, 0, 0.07, 0.07, 0.86), P(GE.sphLo, '#ffffff', sx * 1.09, 2.05, 0, 0.1)); }
  [-0.55, 0.55].forEach((sx, i) => { const S = t => schaukel(t, 2.05, i);
    for (const q of [-0.2, 0.2]) parts.push(S(P(GE.box, '#c9ced8', sx + q, 1.36, 0, 0.03, 1.38, 0.03)), P(GE.cylLo, '#3a4152', sx + q, 2.05, 0, 0.09, 0.07, 0.09, 0, 0, Math.PI / 2), S(P(GE.blob, '#3a4152', sx + q, 0.7, 0, 0.05)));
    parts.push(S(P(GE.rbox, pick(BRIGHT), sx, 0.66, 0, 0.52, 0.08, 0.26))); });
  return add(build(parts), x, z, { v: 4, ry, cols: [cBox(1.35, 1.05, 0.55, 0, 1.05)] });
}
export function sandbox(x, z) {   // Sandkasten: Balken mit Sitzecken, Sandhügel, Eimer, Schaufel, Sandburg
  const s = R(1.2, 1.5), w = '#d98c45', w2 = shade(w, 0.87), sand = '#f2d48a', parts = [P(GE.box, sand, 0, 0.12, 0, s * 2 - 0.3, 0.22, s * 2 - 0.3)];
  for (const [bx, bz, a, d, c] of [[0, s - 0.1, 2 * s, 0.2, w], [0, -s + 0.1, 2 * s, 0.2, w], [s - 0.1, 0, 0.2, 2 * s - 0.4, w2], [-s + 0.1, 0, 0.2, 2 * s - 0.4, w2]]) parts.push(P(GE.box, c, bx, 0.18, bz, a, 0.36, d));
  for (const i of [-1, 1]) for (const j of [-1, 1]) parts.push(P(GE.box, '#e8a864', i * (s - 0.24), 0.385, j * (s - 0.24), 0.62, 0.05, 0.3, 0, i * j * 0.785, 0), P(GE.blob, '#8a5634', i * (s - 0.1), 0.375, j * (s - 0.1), 0.04));
  const c1 = pick(BRIGHT), c2 = pick(BRIGHT), ex = s * 0.35, ez = -s * 0.25, bx = -s * 0.3, bz = s * 0.3;
  parts.push(P(GE.sphLo, shade(sand, 0.96), s * 0.1, 0.2, s * 0.05, s * 0.62, 0.13, s * 0.5), P(GE.cylLo, c1, ex, 0.37, ez, 0.17, 0.27, 0.17), P(GE.cylLo, shade(sand, 0.9), ex, 0.5, ez, 0.14, 0.03, 0.14), P(GE.ring, '#ffffff', ex, 0.5, ez, 0.16, 0.16, 0.3, 0, 0.5, 0),
    P(GE.cylLo, shade(sand, 1.06), bx, 0.33, bz, 0.26, 0.22, 0.26), P(GE.cylLo, sand, bx, 0.5, bz, 0.17, 0.18, 0.17), P(GE.cone, c2, bx, 0.68, bz, 0.14, 0.2, 0.14),   // Sandburg mit Spitze
    P(GE.cylLo, c2, s * 0.42, 0.3, s * 0.42, 0.03, 0.42, 0.03, 1.2, 0.6, 0), P(GE.box, c2, s * 0.42 + 0.17, 0.25, s * 0.42 + 0.2, 0.16, 0.04, 0.2, 0.2, 0.6, 0));   // Schaufel
  for (const f of [0, 1.57, 3.14, 4.71]) parts.push(P(GE.box, shade(sand, 1.06), bx + Math.cos(f) * 0.21, 0.47, bz + Math.sin(f) * 0.21, 0.09, 0.08, 0.09));   // Zinnen
  return add(build(parts), x, z, { v: 3, ry: R(0, 1.5), cols: [cBox(s, 0.18, s, 0, 0.18)] });
}
export function grill(x, z) {   // Kugelgrill auf drei Beinen: Rost mit Würstchen, Deckel hängt hinten
  const d = '#2a2d36', m = '#9aa3b5', parts = [P(GE.sph, d, 0, 0.78, 0, 0.36, 0.26, 0.36), P(GE.cyl, '#ff7a2e', 0, 0.9, 0, 0.3, 0.05, 0.3), P(GE.ring, m, 0, 0.93, 0, 0.34, 0.34, 0.4, Math.PI / 2, 0, 0)];
  for (const k of [-2, -1, 0, 1, 2]) parts.push(zart(P(GE.box, m, k * 0.115, 0.94, 0, 0.025, 0.02, 0.6 - Math.abs(k) * 0.1)));
  for (const [sx, sz, f] of [[-0.12, 0.05, 0.3], [0.06, -0.1, -0.2], [0.14, 0.12, 0.5]]) parts.push(P(GE.cap, '#b5512e', sx, 0.98, sz, 0.075, 0.1, 0.075, Math.PI / 2, 0, f));
  for (const f of [0.5, 2.6, 4.7]) parts.push(P(GE.cylLo, m, Math.cos(f) * 0.22, 0.32, Math.sin(f) * 0.22, 0.028, 0.68, 0.028, Math.sin(f) * -0.22, 0, Math.cos(f) * 0.22));
  parts.push(P(GE.cylLo, m, 0, 0.2, 0, 0.24, 0.025, 0.24), P(GE.sph, '#ff5a4e', 0, 0.95, -0.36, 0.33, 0.12, 0.33, -1.25, 0, 0), P(GE.box, d, 0, 1.0, -0.5, 0.14, 0.05, 0.05), P(GE.box, '#d98c45', 0.42, 0.86, 0, 0.14, 0.05, 0.22));
  return add(build(parts), x, z, { v: 1, cols: [cCyl(0.56, 0.36, 0, 0.56)] });
}
export function gnome(x, z) {   // Gartenzwerg mit Stiefeln, Gürtel, Bart, Knollennase und Mütze
  const c = pick(['#4f8bff', '#3fae6b']), h = '#ffd7b0', parts = [P(GE.frustLo, c, 0, 0.23, 0, 0.17, 0.28, 0.15), P(GE.cylLo, '#6b4a2a', 0, 0.2, 0, 0.168, 0.05, 0.15), P(GE.box, '#ffd23f', 0, 0.2, 0.15, 0.06, 0.06, 0.02),
    P(GE.sphLo, h, 0, 0.46, 0, 0.13), P(GE.sphLo, '#ffffff', 0, 0.37, 0.075, 0.12, 0.13, 0.07), P(GE.blob, '#ff9f8a', 0, 0.46, 0.135, 0.045), P(GE.cone, '#ff4136', 0, 0.68, 0, 0.15, 0.34, 0.15), P(GE.cylLo, '#d9302a', 0, 0.53, 0, 0.152, 0.04, 0.152)];
  for (const s of [-1, 1]) parts.push(P(GE.box, '#4a3524', s * 0.075, 0.05, 0.03, 0.1, 0.1, 0.18), P(GE.cylLo, c, s * 0.18, 0.29, 0.03, 0.045, 0.2, 0.045, 0.3, 0, s * 0.5), P(GE.blob, h, s * 0.21, 0.19, 0.07, 0.045), P(GE.box, INK, s * 0.05, 0.495, 0.12, 0.025, 0.035, 0.02));
  return add(build(parts), x, z, { v: 1, ry: R(0, 6.28), cols: [cCyl(0.42, 0.15, 0, 0.42)] });
}
export function doghouse(x, z, ry = R(0, 6.28)) {   // Hundehütte aus Brettern: runder Eingang, Dachschindeln, Namensschild mit Knochen, Napf
  const c = pick(['#d98c45', '#ff5a4e', '#4f8bff', '#3fae6b']), dk = shade(c, 0.78), r1 = '#8a5634', r2 = '#74452a', a = Math.atan2(0.55, 0.625), parts = [P(GE.box, c, 0, 0.45, 0, 1.0, 0.9, 1.2), P(GE.prism, shade(c, 0.9), 0, 0.88, 0, 1.12, 0.5, 1.2)];
  for (const y of [0.3, 0.6]) parts.push(zart(P(GE.box, dk, 0, y, 0, 1.012, 0.025, 1.212)));
  for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { const m = 0.13 + k * 0.27; parts.push(P(GE.box, k % 2 ? r2 : r1, s * m * Math.cos(a) * 1.0, 1.44 - m * Math.sin(a) + 0.02 * (2 - k), 0, 0.31, 0.07, 1.4, 0, 0, -s * a)); }
  parts.push(P(GE.box, r2, 0, 1.47, 0, 0.12, 0.09, 1.42), P(GE.box, '#ffffff', 0, 0.36, 0.605, 0.56, 0.62, 0.02), P(GE.cyl, '#ffffff', 0, 0.62, 0.605, 0.28, 0.02, 0.28, Math.PI / 2, 0, 0), P(GE.box, INK, 0, 0.32, 0.615, 0.44, 0.58, 0.02), P(GE.cyl, INK, 0, 0.6, 0.615, 0.22, 0.02, 0.22, Math.PI / 2, 0, 0),
    P(GE.box, '#fff3df', 0, 1.04, 0.615, 0.3, 0.06, 0.02));
  for (const i of [-1, 1]) for (const j of [-1, 1]) parts.push(P(GE.blob, '#fff3df', i * 0.15, 1.04 + j * 0.035, 0.615, 0.045));
  return add(build(parts), x, z, { v: 3, ry, cols: [cBox(0.5, 0.45, 0.6, 0, 0.45), cBox(0.62, 0.27, 0.7, 0, 1.15)] });
}
export function bike(x, z, ry = R(0, 6.28)) {   // Fahrrad: Reifen mit Speichen, Rautenrahmen, Lenker, Sattel, Kette, Schutzbleche
  const c = pick(BRIGHT), d = '#2a2d36', parts = [];
  for (const wx of [-0.55, 0.55]) { parts.push(P(GE.ring, d, wx, 0.34, 0, 0.31, 0.31, 0.55), P(GE.cylLo, '#d9dde5', wx, 0.34, 0, 0.04, 0.12, 0.04, Math.PI / 2), P(GE.box, c, wx, 0.7, 0, 0.34, 0.03, 0.09));
    for (const f of [0, 1.05, 2.1]) parts.push(zart(P(GE.box, '#d9dde5', wx, 0.34, 0, 0.58, 0.018, 0.018, 0, 0, f))); }
  const rohr = (x0, y0, x1, y1, r = 0.032, h = c) => parts.push(P(GE.cylLo, h, (x0 + x1) / 2, (y0 + y1) / 2, 0, r, Math.hypot(x1 - x0, y1 - y0), r, 0, 0, Math.atan2(y1 - y0, x1 - x0) - Math.PI / 2));
  rohr(-0.05, 0.32, 0.4, 0.68); rohr(-0.05, 0.32, -0.17, 0.74); rohr(-0.15, 0.68, 0.4, 0.68); rohr(-0.55, 0.34, -0.05, 0.32, 0.026); rohr(-0.55, 0.34, -0.15, 0.66, 0.022); rohr(0.55, 0.34, 0.38, 0.84, 0.03);
  parts.push(P(GE.rbox, d, -0.18, 0.79, 0, 0.28, 0.08, 0.15), P(GE.cylLo, '#9aa3b5', 0.38, 0.86, 0, 0.024, 0.5, 0.024, Math.PI / 2, 0, 0), P(GE.cylLo, d, -0.05, 0.32, 0.05, 0.09, 0.03, 0.09, Math.PI / 2, 0, 0),
    P(GE.box, d, 0.36, 0.86, 0.22, 0.06, 0.05, 0.12), P(GE.box, d, 0.36, 0.86, -0.22, 0.06, 0.05, 0.12), P(GE.box, d, -0.05, 0.2, 0.1, 0.12, 0.03, 0.08), P(GE.box, d, -0.05, 0.44, -0.1, 0.12, 0.03, 0.08), leucht(P(GE.blob, '#fff3a8', 0.46, 0.76, 0, 0.055)));
  return add(build(parts), x, z, { v: 2, ry, cols: [cBox(0.9, 0.42, 0.14, 0, 0.42)] });
}
// Garten-Ausstattung für ein Haus: 1 bis 2 Dinge in freie Ecken des Grundstücks (fs = freier Platz)
export function garden(fs) {
  const n = rnd() < 0.55 ? 2 : 1;
  for (let i = 0; i < n; i++) {
    const k = rnd();
    const [fn, r] = k < 0.16 ? [pool, 1.6] : k < 0.3 ? [trampoline, 1.3] : k < 0.46 ? [parasol, 1.2] : k < 0.56 ? [swing, 1.5]
      : k < 0.64 ? [sandbox, 1.6] : k < 0.74 ? [grill, 0.45] : k < 0.84 ? [doghouse, 0.8] : k < 0.92 ? [bike, 0.6] : [gnome, 0.3];
    const p = fs(r); if (p) fn(...p);
    if (fn === gnome || fn === grill) { const q = fs(0.3); if (q) gnome(...q); }   // Gartenzwerge kommen zu zweit
  }
}

// ================= Spielplatz, Café, Markt =================
export function slide(x, z, ry = R(0, 6.28)) {   // Rutsche: Podest mit Geländer und Streifendach, Rinne mit Auslauf, Leiter
  const c = pick(['#ff5a4e', '#4f8bff', '#ffd23f', '#2fd3b9']), dk = shade(c, 0.8), st = '#3a4152', parts = [P(GE.box, '#d98c45', -0.9, 1.5, 0, 0.9, 0.1, 0.9), zart(P(GE.box, '#b5733d', -0.9, 1.555, 0, 0.9, 0.01, 0.03)),
    P(GE.box, c, 0.5, 0.86, 0, 2.3, 0.07, 0.64, 0, 0, -0.62), P(GE.box, shade(c, 1.12), 0.5, 0.9, 0, 2.3, 0.02, 0.36, 0, 0, -0.62), P(GE.box, c, 1.38, 0.2, 0, 0.36, 0.07, 0.64), P(GE.cylLo, dk, 1.56, 0.17, 0, 0.055, 0.7, 0.055, Math.PI / 2, 0, 0)];
  for (const e of [-1, 1]) parts.push(P(GE.cylLo, dk, 0.52, 0.98, e * 0.35, 0.06, 2.36, 0.06, 0, 0, 0.951), P(GE.box, dk, 1.38, 0.28, e * 0.34, 0.36, 0.12, 0.06),
    P(GE.cylLo, c, -0.9, 1.86, e * 0.42, 0.03, 0.86, 0.03, 0, 0, Math.PI / 2), P(GE.box, '#ffffff', -0.9, 1.7, e * 0.42, 0.05, 0.3, 0.04), P(GE.cylLo, st, -1.52, 0.85, e * 0.32, 0.035, 1.75, 0.035, 0, 0, -0.16));
  for (const sx of [-1.3, -0.5]) for (const sz of [-0.4, 0.4]) parts.push(P(GE.cylLo, st, sx, 0.87, sz, 0.045, 1.74, 0.045));
  for (let i = 0; i < 4; i++) parts.push(P(GE.cylLo, '#ffd23f', -1.6 + i * 0.058, 0.3 + i * 0.36, 0, 0.03, 0.64, 0.03, Math.PI / 2, 0, 0));   // Leitersprossen
  const dach = P(GE.cone, c, -0.9, 2.05, 0, 0.75, 0.55, 0.75); dach.paint = (px, py, pz) => Math.floor((Math.atan2(pz, px + 0.9) / 6.2832 + 1) * 12) % 2 ? '#ffffff' : c;
  parts.push(dach, P(GE.sphLo, '#ffd23f', -0.9, 2.35, 0, 0.08));
  return add(build(parts), x, z, { v: 5, ry, cols: [cBox(1.4, 0.75, 0.45, 0.05, 0.75), cCone(0.3, 0.7, -0.9, 2.05)] });
}
export function seesaw(x, z, ry = R(0, 6.28)) {   // Wippe: Brett mit Sitzen und Griffen wippt leicht
  const c = pick(BRIGHT), w = 0.18, N = t => nick(t, 0, 0.5), auf = (q, h) => [q * Math.cos(w) - h * Math.sin(w), 0.5 + q * Math.sin(w) + h * Math.cos(w)], parts = [P(GE.prism, '#3a4152', 0, 0, 0, 0.62, 0.5, 0.3), P(GE.cylLo, '#ffd23f', 0, 0.48, 0, 0.09, 0.4, 0.09, Math.PI / 2, 0, 0),
    N(P(GE.rbox, c, 0, 0.5, 0, 3.0, 0.1, 0.3, 0, 0, w)), N(zart(P(GE.box, '#ffffff', ...auf(0, 0.055), 0, 2.0, 0.01, 0.06, 0, 0, w)))];
  for (const e of [-1, 1]) { const [ax, ay] = auf(e * 1.28, 0.08), [gx, gy] = auf(e * 0.95, 0.24);
    parts.push(N(P(GE.rbox, '#ffffff', ax, ay, 0, 0.4, 0.08, 0.34, 0, 0, w)), N(P(GE.box, '#3a4152', gx, gy, 0, 0.05, 0.36, 0.05, 0, 0, w)), N(P(GE.cylLo, '#3a4152', ...auf(e * 0.95, 0.42), 0, 0.03, 0.34, 0.03, Math.PI / 2, 0, 0)), P(GE.wulst, '#2a2d36', e * 1.36, 0.06, 0, 0.17, 0.3, 0.17)); }
  return add(build(parts), x, z, { v: 3, ry, cols: [cBox(1.5, 0.45, 0.2, 0, 0.45)] });
}
export function stall(x, z, ry = 0) {   // Marktstand: Theke aus Brettern, Obstkisten, Streifendach mit Volant, Preisschilder
  const c = pick(['#ff5a4e', '#4f8bff', '#2fd3b9', '#ff8a3d']), w = '#d98c45', parts = [P(GE.box, w, 0, 0.45, 0, 2.4, 0.9, 1.0), P(GE.box, '#e8a864', 0, 0.93, 0, 2.52, 0.08, 1.12)];
  for (let i = -2; i <= 2; i++) parts.push(zart(P(GE.box, shade(w, 0.75), i * 0.46, 0.45, 0, 0.03, 0.88, 1.012)));
  for (let i = 0; i < 6; i++) { const f = pick(['#ff4136', '#ffd23f', '#3fae6b', '#ff8a3d', '#9b6bff']), q = R(-0.2, 0.2), cx = -0.95 + i * 0.38;
    if (i % 2 === 0) parts.push(P(GE.box, '#c07a3a', cx + 0.19, 1.02, 0.02, 0.72, 0.14, 0.86));
    for (const [ox, oz, oy] of [[-0.07, -0.24, 0], [0.08, -0.08, 0.02], [-0.07, 0.08, 0.02], [0.08, 0.26, 0], [0, 0, 0.12]]) parts.push(P(GE.blob, oy > 0.1 ? shade(f, 1.12) : f, cx + ox, 1.13 + oy, oz + q * 0.2, 0.115)); }
  for (const sx of [-1.15, 1.15]) for (const sz of [-0.45, 0.45]) parts.push(P(GE.cylLo, '#e9eef5', sx, 1.65, sz, 0.045, 1.5, 0.045));
  for (let i = 0; i < 6; i++) { const cc = i % 2 ? '#ffffff' : c, cx = -1.0 + i * 0.5 - 0.25; parts.push(P(GE.box, cc, cx, 2.45, 0, 0.5, 0.08, 1.5, 0.22, 0, 0), P(GE.cylLo, cc, cx, 2.24, 0.735, 0.25, 0.04, 0.2, Math.PI / 2, 0, 0)); }
  for (const sx of [-0.75, 0, 0.75]) parts.push(P(GE.box, '#fff6e2', sx, 1.2, 0.49, 0.24, 0.17, 0.03, -0.2, 0, 0), zart(P(GE.box, INK, sx, 1.21, 0.508, 0.13, 0.03, 0.02, -0.2, 0, 0)));
  return add(build(parts), x, z, { v: 8, ry, cols: [cBox(1.25, 1.25, 0.7, 0, 1.25)] });
}
export function duck(x, z) {   // Ente auf dem Teich: schaukelt auf den Wellen, Flügel, Schwanzfeder, Auge
  const c = rnd() < 0.7 ? '#ffffff' : '#ffd23f', d = shade(c, 0.86), N = t => nick(t, 0.14, 0.22), parts = [P(GE.sph, c, 0, 0.17, 0, 0.31, 0.18, 0.2), N(P(GE.sphLo, c, 0.2, 0.3, 0, 0.09, 0.15, 0.09)), N(P(GE.sph, c, 0.24, 0.43, 0, 0.125)), N(P(GE.rbox, '#ff8a3d', 0.39, 0.41, 0, 0.16, 0.05, 0.13)),
    P(GE.cone, c, -0.31, 0.27, 0, 0.1, 0.22, 0.08, 0, 0, 1.0)];
  for (const s of [-1, 1]) parts.push(P(GE.sphLo, d, -0.04, 0.22, s * 0.15, 0.2, 0.11, 0.07, 0, 0, 0.15), P(GE.cone, d, -0.23, 0.25, s * 0.14, 0.05, 0.14, 0.04, 0, 0, 1.2), N(P(GE.box, INK, 0.3, 0.47, s * 0.09, 0.035, 0.05, 0.05)));
  return add(build(parts), x, z, { v: 1, ry: R(0, 6.28), cols: [cBall(0.22, 0, 0.2)], amp: -0.5, ang: LR(0, 6) });
}

// ================= Straße =================
export function trafficLight(x, z, ry) {   // Ampel mit zwei Signalkästen, je einer für jede Straße. Sie schalten im Takt des Verkehrs (leben.js)
  const st = '#3a4152', d = '#2a2d36', parts = [P(GE.sockel, st, 0, 0.09, 0, 0.19, 0.18, 0.19), P(GE.cylLo, st, 0, 1.75, 0, 0.065, 3.5, 0.065), P(GE.cylLo, '#6b7385', 0, 1.1, 0, 0.09, 0.05, 0.09), P(GE.rbox, '#ffd23f', 0, 1.15, 0.09, 0.15, 0.2, 0.08), P(GE.blob, '#ff4136', 0, 1.17, 0.14, 0.035), P(GE.blob, st, 0, 3.52, 0, 0.09)];
  for (const [f, k] of [[Math.PI / 4, 0], [-Math.PI / 4, 3]]) { const sn = Math.sin(f), cs = Math.cos(f), at = q => [sn * q, cs * q];   // q = Abstand vom Mast nach vorn
    const [bx, bz] = at(0.2), [rx, rz] = at(0.12), [lx, lz] = at(0.31), [hx, hz] = at(0.36);
    parts.push(P(GE.box, '#ffd23f', rx, 3.0, rz, 0.4, 1.0, 0.03, 0, f, 0), P(GE.rbox, d, bx, 3.0, bz, 0.3, 0.9, 0.22, 0, f, 0));
    ['#ff4136', '#ffb02e', '#3fd16b'].forEach((c, i) => { const y = 3.28 - i * 0.28; parts.push(ampel(leucht(P(GE.sphLo, c, lx, y, lz, 0.115), 1), i + k), P(GE.box, d, hx, y + 0.13, hz, 0.24, 0.03, 0.1, 0, f, 0)); }); }
  return add(build(parts), x, z, { v: 3, ry, cols: [cCyl(1.5, 0.08, 0, 1.5), cBox(0.2, 0.5, 0.16, 0, 3.05, 0.1)] });
}
export function busStop(x, z, ry) {   // Wartehäuschen (offen zur lokalen +z-Seite): Glaswände mit Streifen, Lattenbank, Fahrplan, Haltestellen-Schild
  const st = '#3a4152', gs = '#bfe6ff', parts = [P(GE.rbox, st, 0, 2.35, 0, 3.4, 0.16, 1.5), P(GE.box, '#5b6474', 0, 2.44, 0, 3.0, 0.03, 1.1), P(GE.box, gs, 0, 1.27, -0.6, 3.1, 2.0, 0.05), P(GE.box, '#ffd23f', 0, 2.36, 0.77, 3.4, 0.14, 0.05),
    zart(P(GE.box, '#ffffff', -0.5, 1.5, -0.57, 0.1, 1.5, 0.01, 0, 0, -0.35)), zart(P(GE.box, '#ffffff', -0.25, 1.5, -0.57, 0.05, 1.5, 0.01, 0, 0, -0.35)),
    P(GE.box, '#ffffff', 0.85, 1.45, -0.56, 0.62, 0.85, 0.03), P(GE.box, '#4f8bff', 0.85, 1.77, -0.54, 0.54, 0.13, 0.02)];
  for (let i = 0; i < 4; i++) parts.push(zart(P(GE.box, '#9aa3b5', 0.85, 1.6 - i * 0.13, -0.54, 0.46, 0.03, 0.02)));
  for (const k of [-0.5, -0.33, -0.16]) parts.push(P(GE.box, '#d98c45', -0.25, 0.52, k, 1.9, 0.06, 0.13));
  for (const sx of [-1.0, 0.5]) parts.push(P(GE.box, st, sx, 0.26, -0.33, 0.07, 0.5, 0.4));
  for (const sx of [-1.55, 0, 1.55]) parts.push(P(GE.box, st, sx, 1.17, -0.6, 0.08, 2.34, 0.08));
  for (const sx of [-1.55, 1.55]) parts.push(P(GE.box, gs, sx, 1.27, -0.12, 0.05, 2.0, 0.88), P(GE.box, st, sx, 0.25, -0.12, 0.07, 0.06, 0.95), P(GE.box, st, sx, 1.17, 0.34, 0.07, 2.34, 0.07));
  const sch = (hex, r, t) => P(GE.cyl, hex, 2.1, 2.6, 0.4, r, t, r, Math.PI / 2);
  parts.push(P(GE.cylLo, '#9aa3b5', 2.1, 1.35, 0.4, 0.05, 2.7, 0.05), sch('#ffd23f', 0.34, 0.06), sch('#3fae6b', 0.28, 0.07), sch('#ffd23f', 0.22, 0.08), P(GE.box, '#ffffff', 2.1, 1.6, 0.44, 0.34, 0.46, 0.03));
  for (const e of [-1, 1]) for (const k of [-0.075, 0.075]) parts.push(P(GE.box, '#2f8a53', 2.1 + k, 2.6, 0.4 + e * 0.045, 0.05, 0.24, 0.02)); for (const e of [-1, 1]) parts.push(P(GE.box, '#2f8a53', 2.1, 2.6, 0.4 + e * 0.045, 0.14, 0.05, 0.02));
  return add(build(parts), x, z, { v: 8, ry, cols: [cBox(1.65, 1.21, 0.72, 0, 1.21), cCyl(1.35, 0.06, 2.1, 1.35, 0.4)] });
}

// ================= Fahrzeuge =================
export function van(x, z, ry, drive) {   // Lieferwagen (vorne = +x): Fahrerkabine mit Fenstern, Aufkleber mit Logo, Hecktüren
  const c = pick(['#ffffff', '#ffd23f', '#4f8bff', '#ff8a3d', '#2fd3b9']), glass = '#9fd6f2', dark = '#2f3542', seam = shade(c, 0.8);
  const dc = c === '#ffffff' ? lpick(['#4f8bff', '#ff5a4e', '#2fd3b9', '#ff8a3d']) : '#ffffff', ic = c === '#ffffff' ? '#ffffff' : c;
  const parts = [P(GE.rbox, c, -0.55, 1.42, 0, 3.4, 1.9, 1.85), P(GE.rbox, c, 1.6, 1.0, 0, 1.3, 1.1, 1.8), P(GE.box, shade(c, 0.75), -0.55, 0.6, 0, 3.42, 0.2, 1.87),
    P(GE.box, glass, 1.165, 1.95, 0, 0.03, 0.62, 1.5), P(GE.box, '#ffffff', 1.18, 2.0, 0.4, 0.02, 0.5, 0.07, 0.5, 0, 0),
    P(GE.box, dark, 2.3, 0.55, 0, 0.16, 0.24, 1.8), P(GE.box, dark, -2.3, 0.55, 0, 0.16, 0.24, 1.86), P(GE.box, dark, 2.26, 0.98, 0, 0.04, 0.26, 0.8),
    P(GE.box, '#fff6c8', 2.25, 1.15, 0.62, 0.06, 0.16, 0.34), P(GE.box, '#fff6c8', 2.25, 1.15, -0.62, 0.06, 0.16, 0.34),
    P(GE.box, '#ff4136', -2.26, 1.0, 0.8, 0.05, 0.4, 0.14), P(GE.box, '#ff4136', -2.26, 1.0, -0.8, 0.05, 0.4, 0.14),
    P(GE.box, '#ffffff', 2.39, 0.55, 0, 0.02, 0.11, 0.4), P(GE.box, '#ffffff', -2.39, 0.6, 0, 0.02, 0.11, 0.4),
    P(GE.box, seam, -2.26, 1.45, 0, 0.02, 1.6, 0.03), P(GE.box, glass, -2.26, 1.95, 0.42, 0.02, 0.4, 0.6), P(GE.box, glass, -2.26, 1.95, -0.42, 0.02, 0.4, 0.6)];
  for (const s of [-1, 1]) parts.push(P(GE.box, glass, 0.72, 1.86, s * 0.93, 0.74, 0.56, 0.02), P(GE.box, seam, 0.3, 1.35, s * 0.93, 0.02, 1.25, 0.02),
    P(GE.box, dc, -1.0, 1.55, s * 0.93, 1.9, 0.8, 0.02), P(GE.cylLo, ic, -1.6, 1.55, s * 0.942, 0.26, 0.02, 0.26, Math.PI / 2, 0, 0),
    P(GE.box, ic, -0.75, 1.68, s * 0.942, 0.95, 0.08, 0.02), P(GE.box, ic, -0.9, 1.45, s * 0.942, 0.65, 0.08, 0.02),
    P(GE.box, dark, 1.15, 1.72, s * 1.02, 0.08, 0.26, 0.14), P(GE.box, dark, 1.15, 1.85, s * 0.97, 0.04, 0.04, 0.12));
  wheels(parts, [[1.45, 0.85], [-1.45, 0.85], [1.45, -0.85], [-1.45, -0.85]], 0.42);
  return add(build(parts), x, z, { v: 18, ry, cols: [cBox(2.27, 1.17, 0.93, 0, 1.17)], ...(drive ? { drive } : {}) });
}
export function bus(x, z, ry, drive) {   // Stadtbus (vorne = +x): einzelne Fenster, zwei Türen rechts, Zielanzeige, Klimaanlage, Spiegel
  const c = pick(['#ffd23f', '#ff5a4e', '#2fd3b9', '#4f8bff']), glass = '#9fd6f2', door = '#7fb8d8', dark = '#2f3542';
  const parts = [P(GE.rbox, c, 0, 1.5, 0, 6.6, 2.2, 1.9), P(GE.rbox, '#ffffff', 0, 2.68, 0, 6.2, 0.2, 1.7), P(GE.box, shade(c, 0.75), 0, 0.75, 0, 6.62, 0.18, 1.94),
    P(GE.box, '#e3e7ee', -0.8, 2.9, 0, 1.7, 0.3, 1.2), P(GE.box, '#9aa3b5', -0.8, 3.06, 0, 1.2, 0.02, 0.8),
    P(GE.box, glass, 3.31, 1.72, 0, 0.04, 1.05, 1.66), P(GE.box, '#ffffff', 3.33, 1.8, 0.45, 0.02, 0.7, 0.08, 0.5, 0, 0),
    P(GE.box, dark, 3.31, 2.42, 0, 0.04, 0.26, 1.4), P(GE.box, '#ffb02e', 3.335, 2.42, 0, 0.02, 0.09, 0.95),
    P(GE.box, glass, -3.31, 1.95, 0, 0.04, 0.62, 1.5), P(GE.box, '#ff4136', -3.31, 0.95, 0.78, 0.04, 0.36, 0.14), P(GE.box, '#ff4136', -3.31, 0.95, -0.78, 0.04, 0.36, 0.14),
    P(GE.box, dark, 3.36, 0.6, 0, 0.14, 0.3, 1.9), P(GE.box, dark, -3.36, 0.6, 0, 0.14, 0.3, 1.9),
    P(GE.box, '#fff6c8', 3.32, 0.98, 0.62, 0.05, 0.16, 0.3), P(GE.box, '#fff6c8', 3.32, 0.98, -0.62, 0.05, 0.16, 0.3)];
  for (const [wx, ww] of [[2.85, 0.75], [1.95, 0.82], [1.0, 0.82], [0.05, 0.82], [-0.9, 0.82], [-1.85, 0.82], [-2.8, 0.7]]) parts.push(P(GE.box, glass, wx, 1.97, -0.96, ww, 0.72, 0.02));
  for (const [wx, ww] of [[1.95, 0.82], [1.0, 0.82], [-1.05, 0.82], [-2.0, 0.82], [-2.8, 0.7]]) parts.push(P(GE.box, glass, wx, 1.97, 0.96, ww, 0.72, 0.02));
  for (const dx of [2.85, -0.1]) parts.push(P(GE.box, door, dx, 1.5, 0.96, 0.84, 1.6, 0.02), P(GE.box, dark, dx, 1.5, 0.975, 0.03, 1.6, 0.02));
  for (const s of [-1, 1]) parts.push(P(GE.box, dark, 3.42, 2.15, s * 0.9, 0.3, 0.05, 0.05), P(GE.box, dark, 3.56, 1.98, s * 1.04, 0.06, 0.32, 0.14));
  wheels(parts, [[2.25, 0.88], [-2.2, 0.88], [2.25, -0.88], [-2.2, -0.88]], 0.45);
  return add(build(parts), x, z, { v: 40, ry, cols: [cBox(3.3, 1.39, 0.97, 0, 1.39)], ...(drive ? { drive } : {}) });
}

// ================= Leben =================
export function dog(x, z) {   // Hund (vorne = +z): läuft auf vier Beinen, wedelt mit dem Schwanz, Halsband, Schlappohren
  const c = pick(['#d98c45', '#f2e9d6', '#3b2a20', '#ffffff', '#c0553a']), d = shade(c, 0.72), N = t => nickZ(t, 0.45, 0.2), parts = [P(GE.sph, c, 0, 0.36, -0.02, 0.16, 0.16, 0.31), P(GE.sphLo, c, 0, 0.4, 0.16, 0.15, 0.17, 0.15),
    N(P(GE.sph, c, 0, 0.58, 0.29, 0.145)), N(P(GE.sphLo, c, 0, 0.53, 0.42, 0.08, 0.065, 0.1)), N(P(GE.blob, INK, 0, 0.565, 0.51, 0.036)), N(P(GE.box, '#ff7a8a', 0, 0.475, 0.47, 0.05, 0.02, 0.09, 0.4, 0, 0)),
    P(GE.cylLo, lpick(BRIGHT), 0, 0.475, 0.2, 0.125, 0.05, 0.125, 0.5, 0, 0), wedel(P(GE.cylLo, c, 0, 0.52, -0.36, 0.032, 0.28, 0.032, -0.6, 0, 0), 0, -0.29)];
  if (chance(0.5)) parts.push(P(GE.sphLo, d, 0.05, 0.42, -0.1, 0.13, 0.12, 0.14));   // Fleck
  for (const s of [-1, 1]) { parts.push(N(P(GE.sphLo, d, s * 0.125, 0.6, 0.26, 0.04, 0.11, 0.065, 0, 0, s * 0.35)), N(P(GE.box, INK, s * 0.06, 0.625, 0.41, 0.03, 0.04, 0.03)));
    for (const lz of [-0.18, 0.17]) { const f = s * lz; parts.push(legs(P(GE.cylLo, c, s * 0.09, 0.15, lz, 0.042, 0.28, 0.042), f, 0.3), legs(P(GE.blob, d, s * 0.09, 0.03, lz + 0.02, 0.055, 0.035, 0.065), f, 0.3)); } }
  return add(build(parts), x, z, { v: 1, cols: [cBox(0.17, 0.33, 0.4, 0, 0.33)], walk: walkState([1.2, 2.2], 0.06) });
}
