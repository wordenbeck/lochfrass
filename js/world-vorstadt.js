// Lochfrass! – Welt 1: Vorstadt
import { THREE, MAP, ROADS, BLOCKS, INK, R, pick, rnd, setSeed, P, GE, build, add, cBox, cCyl, cBall, cCone, TEX, flat, umland, roadNet, edgeRing,
  person, bin, lamp, bench, tree, pine, bush, building, scatter, freeSpot, isFree, blocked, setBoss, canvasTex, toon, C, laneOf, shade, chance, lpick, teich, wheels, gl, leucht, nass, zart, geparkt, strassenOrdnen, PWall, stripes, hecke, bogen } from './kit.js';
import { decoFlat, flowerBed, arrow, manhole, flushDeco, garden, parasol, swing, sandbox, slide, seesaw, stall, duck,
  trafficLight, busStop, van, bus, dog } from './props.js';

export const env = { sky: ['#4fb8ff', '#d6f1ff'], fog: 0xd6f1ff, hemi: [0xffffff, 0xb5d99a, 1.6], sun: [0xfff4e0, 2.2], gravity: -30, ampeln: true,
  // Stufen: wie viele XP jede Stufe braucht (eingemessen, siehe PLAN.md) und was ab Stufe 2, 3, 4 … neu hineinpasst
  xp: [17, 20, 25, 55, 85, 150, 230, 450],
  hoch: 4.2, passt: ['Bänke und kleine Büsche', 'große Büsche', 'Autos', 'Bäume und Busse', 'Brunnen und Gartenhäuser', 'Häuser', 'große Häuser'] };

function hydrant(x, z) {   // Hydrant mit Fußring, Kappe und Anschlüssen
  const r = '#ff4136', d = shade(r, 0.75), y = '#ffd23f';
  return add(build([P(GE.cylLo, d, 0, 0.04, 0, 0.22, 0.08, 0.22), P(GE.cylLo, r, 0, 0.32, 0, 0.17, 0.5, 0.17), P(GE.cylLo, d, 0, 0.57, 0, 0.2, 0.05, 0.2),
    P(GE.sphLo, r, 0, 0.6, 0, 0.17, 0.14, 0.17), P(GE.blob, y, 0, 0.76, 0, 0.05),
    P(GE.cylLo, y, 0, 0.38, 0, 0.08, 0.5, 0.08, 0, 0, Math.PI / 2), P(GE.cylLo, y, 0, 0.38, 0.18, 0.09, 0.06, 0.09, Math.PI / 2, 0, 0)]),
    x, z, { v: 1, cols: [cCyl(0.3, 0.19), cBall(0.17, 0, 0.6)] });
}
function small(x, z) {   // Hütchen, Briefkasten, Blumenkübel, Schild (Zufallszahlen in derselben Reihenfolge wie früher)
  const k = rnd();
  if (k < 0.3) return add(build([P(GE.box, '#ff8a3d', 0, 0.04, 0, 0.5, 0.08, 0.5), P(GE.box, '#d9692a', 0, 0.085, 0, 0.36, 0.01, 0.36),
    P(GE.cone, '#ff8a3d', 0, 0.37, 0, 0.2, 0.6, 0.2), P(GE.cylLo, '#ffffff', 0, 0.3, 0, 0.13, 0.08, 0.13), P(GE.cylLo, '#ffffff', 0, 0.48, 0, 0.072, 0.07, 0.072)]),
    x, z, { v: 1, cols: [cBox(0.25, 0.04, 0.25), cCone(0.3, 0.2, 0, 0.35)] });
  if (k < 0.55) return add(build([P(GE.cylLo, '#3a4152', 0, 0.45, 0, 0.05, 0.9, 0.05), P(GE.box, '#ffd23f', 0, 1.0, 0, 0.42, 0.4, 0.3),
    P(GE.cylLo, '#ffd23f', 0, 1.2, 0, 0.12, 0.42, 0.15, 0, 0, Math.PI / 2), P(GE.box, INK, 0, 1.08, 0.155, 0.25, 0.04, 0.02),
    P(GE.box, '#ffffff', 0, 0.9, 0.155, 0.22, 0.1, 0.02), P(GE.box, '#e0b300', 0, 0.8, 0, 0.44, 0.03, 0.32)]),
    x, z, { v: 1, ry: R(0, 6.28), cols: [cCyl(0.45, 0.06), cBox(0.21, 0.2, 0.15, 0, 1.0)] });
  if (k < 0.8) { const lf = pick(C.leaf), f1 = pick(['#ff7ac6', '#ffd23f', '#ff5a4e', '#ffffff']), f2 = pick(['#ff7ac6', '#9b6bff', '#ffffff']);
    return add(build([P(GE.frustLo, '#d9774a', 0, 0.24, 0, 0.32, 0.48, 0.32, Math.PI, 0, 0), P(GE.cylLo, '#c4643a', 0, 0.49, 0, 0.35, 0.07, 0.35),
      P(GE.cylLo, '#5a3a22', 0, 0.515, 0, 0.29, 0.04, 0.29), P(GE.sphLo, lf, 0, 0.62, 0, 0.3, 0.2, 0.3),
      P(GE.blob, shade(lf, 0.85), 0.18, 0.6, -0.12, 0.13), P(GE.blob, shade(lf, 0.85), -0.17, 0.58, 0.1, 0.12),
      P(GE.blob, f1, 0.1, 0.8, 0.05, 0.09), P(GE.blob, f2, -0.12, 0.76, -0.04, 0.08), P(GE.blob, f1, -0.02, 0.79, 0.16, 0.075)]),
      x, z, { v: 1, cols: [cCyl(0.25, 0.32), cBall(0.27, 0, 0.62)] }); }
  const sc = pick(['#4f8bff', '#ff5a4e', '#ffd23f']);
  const parts = [P(GE.cylLo, '#9aa3b5', 0, 0.9, 0, 0.05, 1.8, 0.05), P(GE.cylLo, '#9aa3b5', 0, 1.9, -0.04, 0.34, 0.03, 0.34, Math.PI / 2, 0, 0),
    P(GE.cyl, sc, 0, 1.9, 0, 0.32, 0.05, 0.32, Math.PI / 2, 0, 0)];
  if (sc === '#ff5a4e') parts.push(P(GE.box, '#ffffff', 0, 1.9, 0.03, 0.38, 0.09, 0.02));   // Einfahrt verboten
  else if (sc === '#4f8bff') parts.push(P(GE.box, '#ffffff', 0, 1.86, 0.03, 0.07, 0.3, 0.02),   // Pfeil
    P(GE.box, '#ffffff', -0.05, 2.0, 0.03, 0.06, 0.16, 0.02, 0, 0, -0.7), P(GE.box, '#ffffff', 0.05, 2.0, 0.03, 0.06, 0.16, 0.02, 0, 0, 0.7));
  else parts.push(P(GE.cylLo, INK, 0, 1.9, 0.03, 0.2, 0.01, 0.2, Math.PI / 2, 0, 0), P(GE.cylLo, sc, 0, 1.9, 0.035, 0.15, 0.01, 0.15, Math.PI / 2, 0, 0));
  return add(build(parts), x, z, { v: 1, ry: R(0, 6.28), cols: [cCyl(0.9, 0.06, 0, 0.9), cCyl(0.03, 0.32, 0, 1.9, 0, Math.PI / 2, 0)] });
}
// Auto (vorne = +x): runde Karosserie, schräge Front- und Heckscheibe, Seitenfenster mit Säulen in Wagenfarbe,
// Stoßstangen, Kühlergrill, Scheinwerfer, Rücklichter, Nummernschilder, Spiegel, Radkästen und Radkappen
export function car(x, z, ry, drive, cols = C.car, taxi = false) {
  const c = taxi ? '#ffd23f' : pick(cols), glass = '#9fd6f2', dark = '#2f3542', cx = -0.1, cy = 0.98;
  const roofC = !taxi && chance(0.2) ? (c === '#ffffff' ? '#3a4152' : '#ffffff') : c;   // manche mit andersfarbigem Dach
  const parts = [gl(P(GE.carBody, c, 0, 0.66, 0)), gl(P(GE.carTop, c, cx, cy, 0, 1, 1, 1.44)), gl(P(GE.box, roofC, cx - 0.3, cy + 0.7, 0, 1.36, 0.05, 1.46), 0.4), P(GE.box, shade(c, 0.86), 1.05, 1.062, 0, 0.9, 0.012, 1.1),
    P(GE.box, glass, cx + 0.661, cy + 0.35, 0, 0.7, 0.03, 1.26, 0, 0, 2.294), P(GE.box, glass, cx - 1.114, cy + 0.346, 0, 0.54, 0.03, 1.2, 0, 0, 1.155),
    P(GE.box, '#ffffff', cx + 0.67, cy + 0.36, 0.32, 0.5, 0.035, 0.08, 0, 0, 2.294), P(GE.box, '#ffffff', cx + 0.67, cy + 0.36, 0.17, 0.5, 0.035, 0.04, 0, 0, 2.294),
    P(GE.box, dark, 1.66, 0.42, 0, 0.18, 0.2, 1.66), P(GE.box, dark, -1.66, 0.42, 0, 0.18, 0.2, 1.66), P(GE.box, dark, 1.71, 0.68, 0, 0.04, 0.16, 0.62),
    leucht(P(GE.box, '#fff6c8', 1.69, 0.76, 0.52, 0.06, 0.15, 0.3), 0.7), leucht(P(GE.box, '#fff6c8', 1.69, 0.76, -0.52, 0.06, 0.15, 0.3), 0.7), P(GE.box, '#8e97a8', 1.735, 0.71, 0, 0.02, 0.025, 0.58), P(GE.box, '#8e97a8', 1.735, 0.65, 0, 0.02, 0.025, 0.58),
    P(GE.box, '#ff4136', -1.69, 0.78, 0.55, 0.06, 0.12, 0.26), P(GE.box, '#ff4136', -1.69, 0.78, -0.55, 0.06, 0.12, 0.26),
    P(GE.box, '#ffffff', 1.76, 0.44, 0, 0.02, 0.11, 0.4), P(GE.box, '#ffffff', -1.76, 0.44, 0, 0.02, 0.11, 0.4)];
  for (const s of [-1, 1]) parts.push(P(GE.carWinF, glass, cx, cy, s * 0.725, 1, 1, 0.02), P(GE.carWinR, glass, cx, cy, s * 0.725, 1, 1, 0.02),
    P(GE.box, c, 0.62, 1.1, s * 0.93, 0.1, 0.1, 0.16), P(GE.box, dark, 0, 0.36, s * 0.86, 2.5, 0.1, 0.04), P(GE.box, shade(c, 0.8), -0.22, 0.72, s * 0.855, 0.02, 0.44, 0.02), P(GE.box, shade(c, 0.8), 0.72, 0.72, s * 0.855, 0.02, 0.4, 0.02), P(GE.box, dark, -0.05, 0.86, s * 0.872, 0.2, 0.045, 0.03));
  if (taxi) { parts.push(P(GE.box, '#ffffff', cx - 0.3, cy + 0.84, 0, 0.5, 0.22, 0.86), P(GE.box, INK, cx - 0.3, cy + 0.84, 0, 0.52, 0.06, 0.88));
    for (const s of [-1, 1]) { parts.push(P(GE.box, INK, -0.05, 0.8, s * 0.857, 2.6, 0.17, 0.02));   // Schachbrett-Streifen
      for (let i = 0; i < 16; i++) parts.push(P(GE.box, '#ffffff', -1.3 + i * 0.1667, 0.8 + (i % 2 ? -0.042 : 0.042), s * 0.868, 0.167, 0.085, 0.02)); } }
  for (const [wx, wz] of [[1.1, 0.8], [-1.1, 0.8], [1.1, -0.8], [-1.1, -0.8]]) { const s = Math.sign(wz);
    parts.push(P(GE.cyl, '#1d2129', wx, 0.42, s * 0.855, 0.47, 0.02, 0.47, Math.PI / 2, 0, 0)); wheels(parts, [[wx, wz]], 0.4, 0.3); }
  return add(build(parts), x, z, { v: 14, ry, cols: [cBox(1.7, 0.53, 0.86, 0, 0.53), cBox(0.95, 0.4, 0.75, -0.2, 1.3)], ...(drive ? { drive } : {}) });
}
// Wasserstrahlen: gebogene Schläuche mit wandernden Lichtlinien
const STRAHL = bogen([[0, 0.9], [0.22, 1.12], [0.46, 0.86], [0.62, 0]], 0.06), UEBER = bogen([[0.8, 1.44], [1.0, 1.36], [1.14, 0.85], [1.18, 0]], 0.09);
function fountain(x, z) {   // Brunnen: Becken mit Fugen und Wellenring, Säule mit Schmuckringen, Schale, Fontäne und Überlauf
  const st = '#cfd6e0', st2 = '#e8edf3', wa = '#7fd6fa', parts = [P(GE.cylHi, shade(st, 0.86), 0, 0.09, 0, 2.2, 0.18, 2.2), P(GE.cylHi, st, 0, 0.33, 0, 2.1, 0.54, 2.1), nass(P(GE.cylHi, '#5cc8f5', 0, 0.58, 0, 1.85, 0.08, 1.85)), P(GE.torus, st2, 0, 0.62, 0, 2.0, 2.0, 0.6, Math.PI / 2, 0, 0),
    zart(P(GE.torus, '#d9f4ff', 0, 0.6, 0, 1.18, 1.18, 0.25, Math.PI / 2, 0, 0)), P(GE.cyl, st, 0, 1.2, 0, 0.26, 1.6, 0.26), P(GE.sockel, st2, 0, 0.74, 0, 0.46, 0.24, 0.46), P(GE.cylLo, st2, 0, 1.62, 0, 0.36, 0.14, 0.36),
    P(GE.cylHi, st, 0, 1.95, 0, 0.9, 0.2, 0.9), nass(P(GE.cylHi, '#5cc8f5', 0, 2.06, 0, 0.8, 0.04, 0.8)), P(GE.torus, st2, 0, 2.05, 0, 0.88, 0.88, 0.35, Math.PI / 2, 0, 0),
    P(GE.cylLo, st2, 0, 2.16, 0, 0.12, 0.24, 0.12), nass(P(GE.cylLo, wa, 0, 2.62, 0, 0.09, 0.85, 0.09)), zart(P(GE.sphLo, '#ffffff', 0, 3.12, 0, 0.17, 0.13, 0.17))];
  for (let i = 0; i < 7; i++) parts.push(nass(P(STRAHL, wa, 0, 2.06, 0, 1, 1, 1, 0, i / 7 * 6.28319, 0)));
  for (let i = 0; i < 9; i++) { const f = i / 9 * 6.28319 + 0.2; parts.push(nass(P(UEBER, wa, 0, 0.62, 0, 1, 1, 1, 0, f, 0)), zart(P(GE.blob, '#ffffff', Math.cos(f) * 1.18, 0.64, -Math.sin(f) * 1.18, 0.15, 0.05, 0.15))); }
  for (let i = 0; i < 12; i++) { const f = i / 12 * 6.28319; parts.push(P(GE.box, shade(st, 0.88), Math.cos(f) * 2.1, 0.36, Math.sin(f) * 2.1, 0.03, 0.4, 0.05, 0, -f, 0)); }
  return add(build(parts), x, z, { v: 22, cols: [cCyl(0.3, 2.1), cCyl(0.8, 0.3, 0, 1.2), cCyl(0.12, 0.9, 0, 1.95)] });
}
// Endboss: riesiges Hochhaus. Es passt nur ins Loch, wenn das Loch die ganze Grundfläche umschließt, und fällt dann senkrecht hinein.
// Glasfassade: Eine Kachel zeigt 2 × 2 Fenster (Spiegelung, Jalousie, Licht im Büro). Links bleibt sie weiß: das sind die Pfosten,
// und dort holen sich alle anderen Teile des Turms ihre Farbe (siehe kit.js).
const GLAS = canvasTex(256, (x, s) => {
  x.fillStyle = '#ffffff'; x.fillRect(0, 0, s, s);
  [[0, 0, '#3f97dc', '#c9eeff'], [128, 0, '#4aa3e4', '#b4e4ff'], [0, 128, '#4aa3e4', '#d6f3ff'], [128, 128, '#3b8fd2', '#bfe9ff']].forEach(([x0, y0, top, bot], i) => {
    const gx = x0 + 19, gw = 109, gh = 100, g = x.createLinearGradient(0, y0, 0, y0 + gh); g.addColorStop(0, top); g.addColorStop(1, bot);
    x.fillStyle = g; x.fillRect(gx, y0, gw, gh);
    x.save(); x.beginPath(); x.rect(gx, y0, gw, gh); x.clip();
    if (i === 1) { x.fillStyle = '#f4f1ea'; x.fillRect(gx, y0, gw, 46); x.strokeStyle = 'rgba(110,110,120,.4)'; x.lineWidth = 2; for (let q = 7; q < 46; q += 7) { x.beginPath(); x.moveTo(gx, y0 + q); x.lineTo(gx + gw, y0 + q); x.stroke(); } }   // Jalousie
    if (i === 2) { x.fillStyle = 'rgba(255,226,140,.85)'; x.fillRect(gx + 56, y0, gw - 56, gh); x.fillStyle = 'rgba(90,70,60,.6)'; x.fillRect(gx + 66, y0 + 66, 34, 5); x.fillRect(gx + 72, y0 + 48, 14, 18); }   // Licht und Schreibtisch
    if (i !== 1) { x.fillStyle = 'rgba(255,255,255,.5)'; for (const [a, r] of [[18, 13], [34, 18], [54, 12]]) { x.beginPath(); x.arc(gx + a, y0 + 78 - i * 9, r, 0, 6.3); x.fill(); } }   // gespiegelte Wolke
    x.fillStyle = 'rgba(255,255,255,.42)'; for (const [a, b] of [[20, 20], [50, 7]]) { x.beginPath(); x.moveTo(gx + a, y0 + gh); x.lineTo(gx + a + 46, y0); x.lineTo(gx + a + 46 + b, y0); x.lineTo(gx + a + b, y0 + gh); x.fill(); }
    x.restore();
    x.fillStyle = 'rgba(20,45,80,.22)'; x.fillRect(gx, y0, gw, 7); x.fillRect(gx, y0, 5, gh);                    // Schatten des Rahmens
    x.fillStyle = '#ffffff'; x.fillRect(gx + 52, y0, 5, gh);                                                      // Sprosse
    x.fillStyle = '#4b7fae'; x.fillRect(gx, y0 + gh, gw, 28); x.fillStyle = '#6fa3cf'; x.fillRect(gx, y0 + gh, gw, 8); // Brüstung aus blauem Glas
    x.strokeStyle = INK; x.lineWidth = 3; x.globalAlpha = 0.75; x.strokeRect(gx, y0, gw, gh); x.globalAlpha = 1;
  });
});
function boss(x, z) {
  const weiss = '#f4f7fb', stein = '#cfd6e0', stein2 = '#aeb7c6', dunkel = '#3a4152', rot = '#ff5a4e', gelb = '#ffd23f', glas = '#8fd3f7', parts = [], cols = [cBox(6.7, 1.5, 6.7)];
  // ein Teil auf alle vier Seiten setzen: (a | y) an der Wand entlang, r = Abstand der Wand von der Mitte
  const rund = (geo, col, a, y, r, w, h, t, f = p => p, n = 4) => { for (let i = 0; i < n; i++) { const q = i * Math.PI / 2, s = Math.sin(q), c = Math.cos(q); parts.push(f(P(geo, col, a * c + r * s, y, r * c - a * s, w, h, t, 0, q, 0))); } };
  // Sockelgeschoss: Stufe, Pfeiler, Schaufenster, Gesims
  parts.push(P(GE.box, stein2, 0, 0.16, 0, 13.7, 0.32, 13.7), P(GE.box, stein, 0, 1.6, 0, 12.9, 2.7, 12.9), P(GE.box, weiss, 0, 3.0, 0, 13.6, 0.34, 13.6), P(GE.box, stein2, 0, 2.72, 0, 13.2, 0.2, 13.2));
  for (const a of [-6.45, -4.3, -2.15, 2.15, 4.3]) rund(GE.box, weiss, a, 1.5, 6.5, 0.42, 2.5, 0.42);
  for (const a of [-5.375, -3.225, 3.225, 5.375]) { rund(GE.box, dunkel, a, 1.45, 6.46, 1.6, 1.95, 0.1); rund(GE.box, glas, a, 1.5, 6.52, 1.4, 1.7, 0.06, gl);
    rund(GE.box, '#ffffff', a - 0.25, 1.5, 6.556, 0.16, 1.5, 0.02, p => zart(p)); rund(GE.box, dunkel, a, 1.95, 6.56, 1.4, 0.06, 0.03, p => zart(p)); }
  for (let i = 1; i < 4; i++) { const q = i * Math.PI / 2, s = Math.sin(q), c = Math.cos(q);   // die drei Seiten ohne Eingang: ein breites Fenster in der Mitte
    parts.push(P(GE.box, dunkel, 6.46 * s, 1.45, 6.46 * c, 3.6, 1.95, 0.1, 0, q, 0), gl(P(GE.box, glas, 6.52 * s, 1.5, 6.52 * c, 3.4, 1.7, 0.06, 0, q, 0)), P(GE.box, dunkel, 6.56 * s, 1.5, 6.56 * c, 0.08, 1.7, 0.05, 0, q, 0)); }
  // Eingang: Glastür mit Griffen, Vordach auf zwei Säulen, Stufe, Blumenkübel gehören zum Turm
  parts.push(P(GE.box, dunkel, 0, 1.42, 6.6, 3.7, 2.4, 0.3), P(GE.box, stein, 0, 0.1, 7.7, 4.6, 0.2, 2.2), P(GE.box, weiss, 0, 0.24, 7.4, 4.0, 0.12, 1.5),
    P(GE.box, rot, 0, 2.95, 7.6, 5.5, 0.26, 2.1), P(GE.box, weiss, 0, 2.95, 8.66, 5.5, 0.3, 0.06), P(GE.box, shade(rot, 0.75), 0, 2.79, 7.6, 5.2, 0.08, 1.9));
  for (const s of [-1, 1]) { parts.push(gl(P(GE.box, glas, s * 0.62, 1.4, 6.78, 1.12, 2.1, 0.06)), P(GE.box, '#ffffff', s * 0.86, 1.4, 6.82, 0.12, 1.9, 0.02), P(GE.cylLo, gelb, s * 0.16, 1.35, 6.86, 0.035, 0.7, 0.035),
      gl(P(GE.box, glas, s * 1.52, 1.4, 6.78, 0.5, 2.1, 0.06)), P(GE.cyl, weiss, s * 2.35, 1.5, 8.35, 0.13, 2.7, 0.13), P(GE.cylLo, stein2, s * 2.35, 0.28, 8.35, 0.22, 0.2, 0.22));
    for (let i = 0; i < 4; i++) parts.push(leucht(P(GE.cylLo, '#fff3a8', s * (0.5 + i * 0.62), 2.73, 8.3, 0.09, 0.05, 0.09))); }
  // drei gläserne Blöcke, dazwischen Dachkanten mit Brüstung; Ecken und Rippen aus weißem Blech
  let y = 3;
  for (const [s, hh, k] of [[12, 22, 4], [9.5, 18, 4.75], [7, 14, 3.5]]) {
    parts.push(gl(PWall(s, hh, s, 0, y + hh / 2, 0, '#ffffff', k, hh / Math.round(hh / 5.4)), 0.5)); cols.push(cBox(s / 2, hh / 2, s / 2, 0, y + hh / 2));
    rund(GE.box, weiss, s / 2, y + hh / 2, s / 2, 0.62, hh, 0.62);
    const n = Math.round(s / k); for (let i = 1; i < n; i++) rund(GE.box, weiss, -s / 2 + i * s / n, y + hh / 2, s / 2 + 0.08, 0.26, hh, 0.34);
    y += hh;
    parts.push(P(GE.box, stein2, 0, y - 0.12, 0, s + 0.45, 0.24, s + 0.45), P(GE.box, weiss, 0, y + 0.16, 0, s + 0.85, 0.34, s + 0.85), P(GE.box, '#9aa5b7', 0, y + 0.34, 0, s + 0.3, 0.04, s + 0.3));
    rund(GE.box, weiss, 0, y + 0.5, s / 2 + 0.31, s + 0.85, 0.4, 0.22); rund(GE.box, stein2, 0, y + 0.74, s / 2 + 0.31, s + 0.95, 0.09, 0.3);
    rund(GE.box, '#fff3a8', 0, y - 0.32, s / 2 + 0.05, s * 0.9, 0.12, 0.1, leucht);   // Lichtband unter der Dachkante
  }
  // Spitze: Trommel mit Fensterband, gestreiftes Dach mit Rippen, Antenne mit Ringen und Schüsseln
  parts.push(P(GE.cylHi, weiss, 0, y + 0.75, 0, 3.35, 0.9, 3.35), gl(P(GE.cylHi, glas, 0, y + 1.0, 0, 3.4, 0.5, 3.4)), P(GE.cylHi, gelb, 0, y + 1.42, 0, 3.75, 0.36, 3.75));
  for (let i = 0; i < 12; i++) { const f = i / 12 * 6.28319; parts.push(P(GE.box, dunkel, Math.sin(f) * 3.4, y + 1.0, Math.cos(f) * 3.4, 0.12, 0.52, 0.12, 0, f, 0)); }
  parts.push(gl(stripes(P(GE.coneHi, gelb, 0, y + 3.85, 0, 3.6, 4.6, 3.6), '#ffd23f', '#ffb526', 12), 0.6));
  parts.push(P(GE.sph, weiss, 0, y + 5.95, 0, 0.55, 0.45, 0.55), P(GE.cylLo, dunkel, 0, y + 8.4, 0, 0.17, 5.2, 0.17));
  for (let i = 0; i < 4; i++) parts.push(P(GE.cylLo, i % 2 ? '#ffffff' : '#ff4136', 0, y + 6.9 + i * 1.05, 0, 0.24, 1.05, 0.24));
  parts.push(P(GE.box, dunkel, 0, y + 8.1, 0, 2.0, 0.1, 0.1), P(GE.box, dunkel, 0, y + 9.6, 0, 0.1, 0.1, 1.5), P(GE.hemi, '#ffffff', 0.95, y + 8.1, 0.1, 0.42, 0.2, 0.42, Math.PI / 2, 0, 0), P(GE.hemi, '#ffffff', -0.95, y + 8.1, 0.1, 0.32, 0.16, 0.32, Math.PI / 2, 0, 0));
  const mat = toon({ map: GLAS, vertexColors: true }), g = new THREE.Group(), licht = build([leucht(P(GE.sph, '#ff4136', 0, 0, 0, 0.62), 1), P(GE.cylLo, dunkel, 0, -0.6, 0, 0.34, 0.2, 0.34)], mat); licht.position.y = y + 11.6;
  g.add(build(parts, mat), licht);
  const o = add(g, x, z, { v: 1500, boss: true, cols, s: 10, mats: [mat] });
  o.h = y + 12.3; o.footR = 9.5; o.need = 10.5; o.fk = 1;
  o.anim = (dt, t) => { const an = Math.max(0, Math.sin(t * 3.2)); licht.scale.setScalar(0.8 + an * an * 0.45); };   // Warnlicht pulsiert
  setBoss(o); return o;
}

export function create() {
  setSeed(7);
  umland(TEX.grass, 9);
  roadNet();
  edgeRing(['#4fb83a', '#5ccf3f'], undefined, undefined, undefined, undefined, hecke);
  const PLAZAS = ['15,-15', '-45,45', '75,-45', '-75,-75', '45,75'];
  for (const bx of BLOCKS) for (const bz of BLOCKS) {
    const cd = Math.max(Math.abs(bx), Math.abs(bz)), r0 = rnd();
    if (bx === -15 && bz === -15) {   // Endboss-Block
      boss(bx, bz);
      for (const [ox, oz] of [[-10, -10], [10, -10], [-10, 10], [10, 10]]) tree(bx + ox, bz + oz);
      continue;
    }
    const kind = PLAZAS.includes(bx + ',' + bz) ? 'plaza' : r0 < 0.2 ? 'park' : r0 < 0.28 ? 'parking' : (cd <= 15 && r0 < 0.75) || (cd <= 45 && r0 < 0.42) ? 'tower' : 'houses';
    if (kind === 'houses') {
      const lots = [];
      for (const ox of [-5, 5]) for (const oz of [-5, 5]) {
        if (rnd() < 0.12) { building(bx + ox, bz + oz, R(2.4, 3), R(2.2, 2.6), 1, { fh: 2.4, roof: 'pitched', base: false, awning: false, tile: 9,
          wall: pick(['#e0b07a', '#c98a52', '#bfe3c4', '#ffe2b0']), rh: 0.45 }); continue; }   // Gartenhaus
        // kleine Häuser: 1 Etage · mittlere: 2 · große: 3. Die Haustür zeigt immer zur nächsten Straße.
        const k = rnd() + (cd < 50 ? 0.2 : 0), fl = k < 0.38 ? 1 : k < 0.82 ? 2 : 3;
        const sz = fl === 1 ? [4.5, 5.5] : fl === 2 ? [5.5, 7] : [6.5, 8], w = R(sz[0], sz[1]), d = R(sz[0], sz[1] - 0.3), face = oz > 0 ? 1 : -1;
        building(bx + ox, bz + oz, w, d, fl, { roof: rnd() < 0.65 ? 'pitched' : 'flat', ry: face > 0 ? 0 : Math.PI, flowers: rnd() < 0.6, solar: 0.35,
          shutters: chance(0.45) ? lpick(['#3fae6b', '#4f8bff', '#ffffff', '#8a5634', '#ff5a4e', '#2fd3b9']) : null });
        const z0 = bz + oz + face * (d / 2 + 0.1), z1 = bz + face * 10;   // Weg von der Haustür zum Gehweg
        decoFlat('#e6d3ad', bx + ox, (z0 + z1) / 2, 1.3, Math.abs(z1 - z0));
        blocked.push([bx + ox - 0.8, bx + ox + 0.8, Math.min(z0, z1), Math.max(z0, z1)]);
        lots.push([bx + ox, bz + oz]);
      }
      for (let i = 0; i < 5; i++) { const p = freeSpot(bx, bz); if (p) bush(...p); }
      for (let i = 0; i < 2; i++) { const p = freeSpot(bx, bz, 9.5, 1.4); if (p) (rnd() < 0.3 ? pine : tree)(...p); }
      for (const [lx, lz] of lots) garden(r => freeSpot(lx, lz, 4.3, r));   // Pool, Trampolin, Schaukel, Grill …
    } else if (kind === 'tower') {   // Wohnblock: 5 bis 9 Etagen, unten Läden mit Markisen
      building(bx, bz - 1, R(12, 15), R(11, 13), Math.round(R(5, 7)) + (cd <= 15 ? 2 : 0), { roof: 'flat', awning: false,
        balcony: pick(['#ff8a3d', '#4f8bff', '#2fd3b9', null]), shops: pick(['#ff5a4e', '#4f8bff', '#2fd3b9', '#ff8a3d', '#9b6bff']) });
      for (const [ox, oz] of [[-9, 9], [9, 9]]) tree(bx + ox, bz + oz);
      bench(bx - 4, bz + 9, Math.PI); bin(bx + 3, bz + 9.5);
      for (let i = 0; i < 2; i++) { const x = bx + R(-5.5, 5.5), z = bz + R(7.6, 9.4); if (isFree(x, z, 1.2)) parasol(x, z); }   // Café vor den Läden
    } else if (kind === 'park') {
      const px = bx + R(-3, 3), pz = bz + R(-3, 3);
      teich(px, pz, 9, 6);
      blocked.push([px - 4.6, px + 4.6, pz - 3.1, pz + 3.1]);   // keine Bäume im Teich
      for (let i = 0; i < 3; i++) { const x = px + R(-3.3, 3.3), z = pz + R(-1.9, 1.9); if (isFree(x, z, 0.5)) duck(x, z); }
      const ex = bx + (px > bx ? -8 : 8), ez = bz + (pz > bz ? -8 : 8);   // Wege am Rand, gegenüber vom Teich
      decoFlat('#e6d3ad', ex, bz, 1.8, 20); decoFlat('#e6d3ad', bx, ez, 20, 1.8);
      blocked.push([ex - 1.1, ex + 1.1, bz - 10, bz + 10], [bx - 10, bx + 10, ez - 1.1, ez + 1.1]);
      const qx = bx + (ex - bx) * 0.4, qz = bz + (ez - bz) * 0.4;   // Spielplatz zwischen Teich und Wegen
      for (const [fn, r] of [[slide, 1.5], [swing, 1.5], [seesaw, 1.6], [sandbox, 1.6]]) { const p = freeSpot(qx, qz, 3.2, r); if (p) fn(...p); }
      for (let i = 0; i < 2; i++) { const p = freeSpot(bx, bz, 8, 1.8); if (p) { flowerBed(p[0], p[1], 2.6, 1.6, R(0, 3)); blocked.push([p[0] - 1.4, p[0] + 1.4, p[1] - 1.4, p[1] + 1.4]); } }
      for (let i = 0; i < 12; i++) { const p = freeSpot(bx, bz, 10, 1.3); if (p) (rnd() < 0.35 ? pine : tree)(...p); }
      for (let i = 0; i < 7; i++) { const p = freeSpot(bx, bz, 10, 0.7); if (p) bush(...p); }
      for (let i = 0; i < 4; i++) { const p = freeSpot(bx, bz, 8, 1); if (p) bench(...p, R(0, 6)); }
      for (let i = 0; i < 2; i++) { const p = freeSpot(bx, bz, 9, 0.5); if (p) bin(...p); }
    } else if (kind === 'parking') {
      flat(22, 22, bx, bz, 0.012, TEX.asphalt, 8);
      for (let i = 0; i <= 5; i++) for (const oz of [-5, 5]) decoFlat('#ffffff', bx - 10 + i * 4, bz + oz, 0.16, 3.6);   // Parkbuchten
      for (const oz of [-5, 5]) for (let i = 0; i < 5; i++) if (rnd() < 0.8) parked(bx - 8 + i * 4, bz + oz, Math.PI / 2 * (oz > 0 ? 1 : -1));
      lamp(bx - 10, bz); lamp(bx + 10, bz);
    } else {
      flat(22, 22, bx, bz, 0.012, TEX.plaza, 4);
      fountain(bx, bz);
      for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.4; bench(bx + Math.cos(a) * 5.5, bz + Math.sin(a) * 5.5, -a - Math.PI / 2); }
      for (const [lx, lz] of [[-8, -8], [8, -8], [-8, 8], [8, 8]]) lamp(bx + lx, bz + lz);
      building(bx + 7, bz - 7.5, 3.5, 3, 1, { fh: 2.8, roof: 'pitched', base: false, rh: 0.4 });   // Kiosk
      for (const fx of [-8.2, 8.2]) { flowerBed(bx + fx, bz, 1.6, 4.4); blocked.push([bx + fx - 1, bx + fx + 1, bz - 2.4, bz + 2.4]); }
      for (let i = 0; i < 3; i++) { const p = freeSpot(bx + 4.5, bz - 3.5, 3.2, 1.3); if (p) parasol(...p); }   // Café am Kiosk
      { const p = freeSpot(bx - 5, bz + 5, 2.5, 1.7); if (p) stall(...p, pick([0, Math.PI / 2])); }   // Marktstand
      for (let i = 0; i < 4; i++) { const p = freeSpot(bx, bz, 9, 0.5); if (p) bin(...p); }
      for (let i = 0; i < 4; i++) { const p = freeSpot(bx, bz, 10, 0.7); if (p) bush(...p); }
    }
  }
  for (const rc of ROADS) {   // Gehweg-Ausstattung + parkende Autos
    let step = 0;
    for (let t = -MAP + 3; t < MAP - 2; t += 10, step++) {
      if (ROADS.some(r => Math.abs(t - r) < 7)) continue;
      const s = step % 2 ? 1 : -1;
      lamp(t, rc + s * 4.4); lamp(rc + s * 4.4, t);
      if (rnd() < 0.35) bin(t + 2, rc - s * 4.4);
      if (rnd() < 0.35) bin(rc - s * 4.4, t + 2);
      if (rnd() < 0.15) hydrant(t - 2, rc + s * 4.5);
      if (rnd() < 0.3) small(t + 4, rc + s * 4.2); if (rnd() < 0.3) small(rc - s * 4.2, t - 4);
    }
    for (let t = -MAP + 6; t < MAP - 4; t += R(8, 13)) {
      if (ROADS.some(r => Math.abs(t - r) < 9)) continue;
      if (rnd() < 0.45) geparkt(parked(t, rc + pick([-1, 1]) * 2.4, 0), rc, 'x');
      if (rnd() < 0.45) geparkt(parked(rc + pick([-1, 1]) * 2.4, t, Math.PI / 2), rc, 'z');
    }
    // Fahrbahn-Schmuck: Gullydeckel und Pfeile vor den Kreuzungen
    for (let t = -MAP + 8; t < MAP - 8; t += R(14, 24)) if (!ROADS.some(r => Math.abs(t - r) < 6)) { manhole(t, rc + R(-1.6, 1.6)); manhole(rc + R(-1.6, 1.6), t); }
    for (const r of ROADS) for (const dir of [-1, 1]) {
      const t = r - dir * 10; if (Math.abs(t) > MAP - 4) continue;
      if (rnd() < 0.6) arrow(t, rc + dir * 1.75, dir > 0 ? 0 : Math.PI);
      if (rnd() < 0.6) arrow(rc - dir * 1.75, t, -dir * Math.PI / 2);
    }
  }
  // Kreuzungen: Ampeln an zwei Ecken, schauen zur Kreuzungsmitte
  for (const rx of ROADS) for (const rz of ROADS) for (const s of [-1, 1]) {
    const x = rx + s * 4.6, z = rz + s * 4.6; if (isFree(x, z, 0.4)) trafficLight(x, z, Math.atan2(-s, -s));
  }
  // Bushaltestellen am Gehweg, offen zur Fahrbahn
  for (let n = 0, tries = 0; n < 8 && tries < 80; tries++) {
    const rc = pick(ROADS), t = pick(ROADS) + pick([-1, 1]) * R(11, 19), s = pick([-1, 1]), alongX = rnd() < 0.5;
    if (Math.abs(t) > MAP - 6) continue;
    const x = alongX ? t : rc + s * 4.35, z = alongX ? rc + s * 4.35 : t;
    if (!isFree(x, z, 1.9)) continue;
    busStop(x, z, alongX ? (s > 0 ? Math.PI : 0) : (s > 0 ? -Math.PI / 2 : Math.PI / 2)); n++;
  }
  // Fahrender Verkehr: Rechtsverkehr, biegen an Kreuzungen ab und wenden am Kartenrand. Autos, Taxis, Lieferwagen, Busse.
  const TRAFFIC = [...Array(22).fill('car'), ...Array(5).fill('taxi'), ...Array(5).fill('van'), ...Array(4).fill('bus')];
  for (const type of TRAFFIC) {
    const ax = rnd() < 0.5 ? 'x' : 'z', rc = pick(ROADS), dir = pick([-1, 1]), t = R(-MAP + 8, MAP - 8);
    const drive = { ax, rc, dir, sp: type === 'bus' ? R(3, 4) : R(3.5, 5.5), curve: null, pending: null, decided: null };
    const [x, z, ry] = ax === 'x' ? [t, laneOf('x', rc, dir), dir > 0 ? 0 : Math.PI] : [laneOf('z', rc, dir), t, dir > 0 ? -Math.PI / 2 : Math.PI / 2];
    if (type === 'bus') bus(x, z, ry, drive); else if (type === 'van') van(x, z, ry, drive); else car(x, z, ry, drive, C.car, type === 'taxi');
  }
  scatter(300, (x, z) => person(x, z), { r: 0.3 });   // Menschen
  scatter(40, dog, { r: 0.3 });                       // Hunde
  scatter(160, small, { r: 0.4 });                     // Kleinkram verstreut
  flushDeco(); strassenOrdnen(0.9, 2.63);
}
// geparktes Fahrzeug: meist ein Auto, manchmal Lieferwagen oder Taxi
function parked(x, z, ry) { const k = rnd(); return k < 0.12 ? van(x, z, ry) : car(x, z, ry, null, C.car, k < 0.2); }
