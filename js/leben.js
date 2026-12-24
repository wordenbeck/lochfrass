// Lochfrass! – Leben: Leute und Tiere laufen herum, Fahrzeuge fahren, halten Abstand und warten an der roten Ampel
import { THREE, MAP, ROADS, HALT, laneOf, rand, clamp, U } from './kit.js';

// ================= Raster: Wo steht etwas Festes? =================
// Die Karte ist in Felder von 1 × 1 Meter geteilt. Jedes Feld zählt, wie viele feste Dinge darauf stehen. Leute laufen nur auf freie Felder.
const N = 2 * MAP, feld = new Uint8Array(N * N);
const nr = (x, z) => { const i = Math.floor(x) + MAP, j = Math.floor(z) + MAP; return i < 0 || j < 0 || i >= N || j >= N ? -1 : j * N + i; };
const belegt = (x, z) => { const k = nr(x, z); return k < 0 || feld[k] > 0; };
export function feldAn(o) {   // Standfläche eines Dings eintragen (nur was unterhalb von Kopfhöhe ist: unter Baumkronen darf man durch)
  if (o.walk || o.drive || o.scoot || o.g.position.y > 1) return;
  const p = o.g.position, ry = o.g.rotation.y, c = Math.cos(ry), s = Math.sin(ry), z = o.zellen = [], r = Math.ceil(o.rad) + 1;
  const boxes = o.cols.filter(k => k.t !== 'hull' && k.p[1] - k.a[0] * (k.t === 'box' ? k.a[1] / k.a[0] : 1) < 1.5).map(k => k.t === 'box' ? [k.p[0], k.p[2], k.a[0], k.a[2]] : k.t === 'ball' ? [k.p[0], k.p[2], k.a[0] * 0.7, k.a[0] * 0.7] : [k.p[0], k.p[2], k.a[1], k.a[1]]);
  if (o.boden) boxes.push([0, 0, ...o.boden]);   // ganze Fläche sperren (Autoscooter)
  for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) {
    const x = Math.floor(p.x + i) + 0.5, q = Math.floor(p.z + j) + 0.5, dx = x - p.x, dz = q - p.z, lx = dx * c - dz * s, lz = dx * s + dz * c;
    if (!boxes.some(([bx, bz, hx, hz]) => Math.abs(lx - bx) < hx + 0.4 && Math.abs(lz - bz) < hz + 0.4)) continue;
    const k = nr(x, q); if (k >= 0) { feld[k]++; z.push(k); }
  }
}
export function feldAus(o) { if (o.zellen) for (const k of o.zellen) feld[k]--; o.zellen = null; }
export function feldNeu(objects) { KREUZ.clear(); VERKEHR.t = 0; feld.fill(0); for (const o of objects) feldAn(o); }

// ================= Leute und Tiere =================
const dreh = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));   // kürzester Weg von Winkel a nach b
// Blickrichtung eines Dings. Kommt die Drehung aus der Physik, steckt eine halbe Drehung manchmal in x und z statt in y.
const gier = o => { const r = o.g.rotation; return Math.abs(r.x) > 1.57 ? Math.PI - r.y : r.y; };
// Wer ein Loch kommen sieht, in das er hineinpasst, hüpft vor Schreck und rennt mit erhobenen Armen ein Stück weg. Manche schauen gerade aufs Handy und merken nichts.
export const MELDEN = { schreck: null, hupe: null };   // main.js hängt hier die Töne ein
function flucht(o, w, p, holes, dt) {
  if (w.renn > 0) w.renn -= dt;
  if ((w.guck = (w.guck || 0) - dt) > 0) return; w.guck = 0.14 + Math.random() * 0.12;
  if (w.ahnungslos ??= Math.random() < 0.18) return;
  for (const h of holes) {
    if (!h.alive || o.s > h.rShow * 1.06) continue;
    const dx = p.x - h.x, dz = p.z - h.z; if (Math.hypot(dx, dz) - h.rShow > 2 + Math.min(2.5, h.rShow * 0.5)) continue;
    if (!(w.renn > 0)) { w.huepf = 0.26; MELDEN.schreck?.(p, h); }
    const a = Math.atan2(dz, dx) + (Math.random() - 0.5) * 1.1; w.dx = Math.cos(a); w.dz = Math.sin(a); w.renn = 0.8 + Math.random() * 0.8; w.t = Math.max(w.t, w.renn + 0.3); w.halt = 0; return;
  }
}
const _q = new THREE.Quaternion(), OBEN = new THREE.Vector3(0, 1, 0);
export function walkStep(o, dt, holes) {
  const w = o.walk, p = o.g.position; w.t -= dt;
  if (w.auf) {   // liegt noch vom Umfallen: kurz liegen bleiben, dann aufrappeln
    const a = w.auf, k = clamp(((a.t += dt) - 0.5) / 0.45, 0, 1), e = k * k * (3 - 2 * k); w.ry ??= 0;
    o.g.quaternion.copy(a.q).slerp(_q.setFromAxisAngle(OBEN, w.ry), e); p.y = a.y * (1 - e) + Math.sin(k * Math.PI) * 0.12; o.amp *= 1 - Math.min(1, dt * 6);
    if (k >= 1) { w.auf = null; p.y = 0; } return;
  }
  flucht(o, w, p, holes, dt); const rennt = w.renn > 0;
  if (w.t < 0) {   // neue Richtung, manchmal kurz stehen bleiben
    const a = rand(0, 6.28); w.dx = Math.cos(a); w.dz = Math.sin(a); w.t = rand(1.5, 5); w.halt = Math.random() < 0.16 ? rand(0.8, 2.2) : 0;
  }
  if (Math.abs(p.x) > MAP - 2) { w.dx = -Math.sign(p.x) * Math.max(0.3, Math.abs(w.dx)); w.t = Math.max(w.t, 1); }
  if (Math.abs(p.z) > MAP - 2) { w.dz = -Math.sign(p.z) * Math.max(0.3, Math.abs(w.dz)); w.t = Math.max(w.t, 1); }
  let geht = 1;
  if (w.halt > 0) { w.halt -= dt; geht = 0; }
  else {
    if (belegt(p.x + w.dx * 0.8, p.z + w.dz * 0.8) && !belegt(p.x, p.z)) {   // Hindernis voraus: ausweichen, zur Not umkehren
      const s = w.seite || (w.seite = Math.random() < 0.5 ? -1 : 1), a0 = Math.atan2(w.dz, w.dx); let ok = false;
      for (const d of [0.6, -0.6, 1.2, -1.2, 1.9, -1.9, 2.6, 3.14]) { const a = a0 + d * s, x = Math.cos(a), z = Math.sin(a);
        if (!belegt(p.x + x * 0.9, p.z + z * 0.9)) { w.dx = x; w.dz = z; ok = true; break; } }
      if (!ok) geht = 0; w.t = Math.max(w.t, 0.8);
    }
    const l = Math.hypot(w.dx, w.dz) || 1, v = geht * (rennt ? w.sp * 1.5 + 0.9 : w.sp) * dt / l; p.x += w.dx * v; p.z += w.dz * v;
  }
  const soll = rennt ? 1.3 : Math.min(0.85, 0.34 + 0.2 * w.sp) * geht;   // über 1: Arme hoch (render.js)
  o.amp += (soll - o.amp) * Math.min(1, dt * 8); w.ph += dt * (w.hop || 10) * (rennt ? 1.8 : geht || (o.amp > 0.05 ? 0.4 : 0)); o.ang = w.ph % 6.28319;
  p.y = Math.abs(Math.sin(w.ph)) * w.bob * Math.min(1, o.amp * 2); if (w.huepf > 0) { w.huepf -= dt; p.y += Math.sin(Math.max(0, w.huepf) / 0.26 * Math.PI) * 0.34; }
  const ziel = Math.atan2(w.dx, w.dz) + (w.side ? Math.PI / 2 : 0); w.ry = w.ry === undefined ? ziel : w.ry + dreh(w.ry, ziel) * Math.min(1, dt * (rennt ? 16 : 9));
  o.g.rotation.set(0, w.ry, 0);
}

// ================= Autoscooter =================
// Kurven kreuz und quer über die Platte (vorne = +z), drehen am Rand ab und prallen voneinander ab. scoot = Mitte und halbe Größe der Fahrfläche, Tempo
export function scooterStep(o, movers, dt) {
  const c = o.scoot, p = o.g.position, h = gier(o), fx = Math.sin(h), fz = Math.cos(h); let k = c.k;
  if ((c.t -= dt) < 0) { c.t = rand(0.7, 2.2); k = c.k = rand(-1.5, 1.5); }
  if (Math.abs(p.x + fx * 1.7 - c.x) > c.hx || Math.abs(p.z + fz * 1.7 - c.z) > c.hz) k = 2.8 * (dreh(h, Math.atan2(c.x - p.x, c.z - p.z)) < 0 ? -1 : 1);   // Rand voraus: zur Mitte lenken
  for (const q of movers) { if (!q.scoot || q === o || q.gone || q.ph !== 0) continue;
    const dx = q.g.position.x - p.x, dz = q.g.position.z - p.z, d = Math.hypot(dx, dz) || 0.01; if (d > 2) continue;
    if ((dx * fx + dz * fz) / d > 0.35 && c.v > 0.2) { c.v *= -0.8; c.k = rand(-2.4, 2.4); c.t = 0.8; }   // Rums!
    p.x -= dx / d * (2 - d) * 0.5; p.z -= dz / d * (2 - d) * 0.5; }
  c.v += (c.sp - c.v) * Math.min(1, dt * 1.5);
  p.x = clamp(p.x + fx * c.v * dt, c.x - c.hx, c.x + c.hx); p.z = clamp(p.z + fz * c.v * dt, c.z - c.hz, c.z + c.hz);
  o.g.rotation.set(0, h + k * dt * Math.min(1, Math.abs(c.v)), 0);
}

// ================= Fahrzeuge =================
// Ampelphasen: 12 Sekunden je Runde. Erst fährt die x-Richtung, dann die z-Richtung, dazwischen ist kurz überall Rot.
export const VERKEHR = { ampeln: false, t: 0 };
const rot = ax => { const t = (VERKEHR.t + (ax === 'x' ? 0 : 6)) % 12; return !(t >= 6 && t < 10.6); };
export function verkehrsZeit(dt) { VERKEHR.t += dt; U.uAmpel.value = VERKEHR.t; }

// Vorfahrt: Wer zuerst an der Kreuzung ist, fährt zuerst. Geradeaus auf derselben Straße geht gemeinsam, beim Abbiegen fährt man allein.
const KREUZ = new Map();   // Kreuzung → Fahrzeuge, die gerade darüber dürfen
const drauf = (q, x, z) => {   // Ist q schon auf der Kreuzung (x | z)? Oder angemeldet und so schnell, dass es nicht mehr anhalten kann?
  const c = q.drive, p = q.g.position, X = c.ax === 'x'; if (c.curve) return Math.hypot(p.x - x, p.z - z) < 5;
  const vor = (X ? x - p.x : z - p.z) * c.dir; return Math.abs(X ? p.z - z : p.x - x) < 3 && vor < HALT + q.hl + (c.kr && c.v > 0.5 ? c.v * 0.4 : -1.2) && vor > -3.6 - q.hl * 0.7; };
function anmelden(o, r, movers, zwang) {   // zwang 1: steht schon mitten drauf · 2: hat lange gewartet, alle, die noch vor der Kreuzung stehen, müssen sich neu anstellen · 3: hat ewig gewartet und fährt auf jeden Fall
  const c = o.drive, X = c.ax === 'x', x = X ? r : c.rc, z = X ? c.rc : r, k = x * 1000 + z; let m = KREUZ.get(k); if (!m) KREUZ.set(k, m = new Set());
  const kreuzt = q => q.drive.ax !== c.ax || c.pending || q.drive.pending || q.drive.curve;
  if ((zwang || 0) % 2 === 0) for (const q of movers) if (q.drive && q !== o && !q.gone && q.ph === 0 && kreuzt(q) && drauf(q, x, z)) return false;   // wer schon drauf ist, hat immer Vorrang
  if (zwang > 1) for (const q of m) if (!drauf(q, x, z)) { q.drive.kr = null; m.delete(q); }
  if (!zwang) {
    for (const q of m) { if (q.gone || q.ph !== 0) { m.delete(q); q.drive.kr = null; } else if (kreuzt(q)) return false; }
    if (c.pending) { const e = c.pending.cv, n = c.pending.cv.end;   // Abbiegen: in der neuen Spur muss Platz sein
      for (const q of movers) if (q.drive && q !== o && !q.gone && q.ph === 0 && q.drive.ax === n.ax && q.drive.dir === n.dir && Math.hypot(q.g.position.x - e.x[3], q.g.position.z - e.z[3]) < o.hl + q.hl + 1) return false; }
  }
  m.add(o); c.kr = { x, z, m }; return true;
}

// Steht oder fährt im Umkreis r um (x | z) gerade ein anderes Fahrzeug?
const besetzt = (o, movers, x, z, r) => movers.some(q => q.drive && q !== o && !q.gone && q.ph === 0 && Math.hypot(q.g.position.x - x, q.g.position.z - z) < r + q.hl * 0.6);

// Freier Weg voraus in Metern: Fahrzeuge und Leute vor der Stoßstange. Entgegenkommende auf der anderen Spur stören nicht.
// art: 0 Hindernis, 1 Mensch oder Tier, 2 Fahrzeug vor mir in derselben Spur, 3 ein Loch, das gefährlich groß ist. nurSpur: nur auf Fahrzeuge vor mir achten
function platz(o, fx, fz, movers, nurSpur, holes) {
  const p = o.g.position, hl = o.hl, hw = o.hw; let gap = 99, art = 0;
  if (!nurSpur) for (const h of holes) { if (!h.alive || h.rShow < o.s * 0.6) continue;
    const rx = h.x - p.x, rz = h.z - p.z, f = rx * fx + rz * fz, g = f - hl - h.rShow; if (f > 0 && g < 9 && g < gap && Math.abs(rx * fz - rz * fx) < hw + h.rShow * 0.8) { gap = Math.max(0, g); art = 3; } }
  for (const q of movers) {
    if (q === o || q.gone || (nurSpur && (!q.drive || q.ph !== 0))) continue;
    const t = q.g.position, rx = t.x - p.x, rz = t.z - p.z, f = rx * fx + rz * fz; if (f <= 0 || f > 14 || t.y < -0.5) continue;
    const l = Math.abs(rx * fz - rz * fx);
    if (q.walk) { if (l < hw + 0.2 && f - hl - 0.3 < gap && f < hl + 3) { gap = f - hl - 0.3; art = 1; } continue; }
    const yaw = gier(q), c = Math.cos(yaw) * fx - Math.sin(yaw) * fz, ac = Math.abs(c), as = Math.sqrt(Math.max(0, 1 - c * c));
    if (c < -0.7 && l > 1.2) continue;   // Gegenverkehr
    const spur = q.drive && q.ph === 0 && c > 0.7 && l < 0.9; if (nurSpur && !spur) continue;
    if (l < hw + q.hl * as + q.hw * ac - 0.12) { const g = f - hl - q.hl * ac - q.hw * as; if (g < gap) { gap = g; art = spur ? 2 : 0; } }
  }
  return [gap, art];
}
const TURN_R = 2.6;
const bez = (t, a, b, c, d) => { const u = 1 - t; return u * u * u * a + 3 * u * u * t * b + 3 * u * t * t * c + t * t * t * d; };
const bezD = (t, a, b, c, d) => { const u = 1 - t; return 3 * u * u * (b - a) + 6 * u * t * (c - b) + 3 * t * t * (d - c); };
function curve(sx, sz, dx, dz, ex, ez, nx, nz, k, end) {   // Kurve von S (Fahrtrichtung d) nach E (Fahrtrichtung n)
  const c = { x: [sx, sx + dx * k, ex - nx * k, ex], z: [sz, sz + dz * k, ez - nz * k, ez], t: 0, end };
  c.len = (Math.hypot(c.x[1] - c.x[0], c.z[1] - c.z[0]) + Math.hypot(c.x[2] - c.x[1], c.z[2] - c.z[1])
    + Math.hypot(c.x[3] - c.x[2], c.z[3] - c.z[2]) + Math.hypot(ex - sx, ez - sz)) / 2;
  return c;
}
export function driveCar(o, movers, dt, holes) {
  const c = o.drive, p = o.g.position, ry = gier(o), X = c.ax === 'x';
  // Wunschtempo: frei fahren, vor Hindernissen und roter Ampel abbremsen
  let v = c.sp; if (c.v === undefined) c.v = c.sp;
  const frech = c.egal > 0; if (frech) c.egal -= dt;
  const [gap, art] = platz(o, Math.cos(ry), -Math.sin(ry), movers, frech, holes); v = Math.min(v, Math.max(0, (gap - 0.5) * 1.8));
  if (c.hup > 0) c.hup -= dt; else if (art === 3 && gap < 5 && c.v > 1) { c.hup = 4; MELDEN.hupe?.(p); }   // Vollbremsung und hupen
  if (v < 0.25 && gap < 90 && art !== 2) { if ((c.wart = (c.wart || 0) + dt) > (art === 1 ? 1.6 : 2.6)) { c.egal = 1.3; c.wart = 0; } } else c.wart = 0;   // nicht ewig warten: Stau löst sich auf
  const s = X ? p.x : p.z;
  if (c.kr && !c.curve && ((X ? c.kr.x : c.kr.z) - s) * c.dir < -3.6 - o.hl * 0.7) { c.kr.m.delete(o); c.kr = null; }   // Kreuzung wieder frei
  if (!c.kr && !c.curve) for (const r of ROADS) { const m = (r - s) * c.dir, d = m - HALT - o.hl; if (m < -3.6 - o.hl * 0.7 || d > 5) continue;
    if (d < -1.2) anmelden(o, r, movers, 1);   // schon mittendrin
    else if ((VERKEHR.ampeln && rot(c.ax)) || (d < 2.5 && !anmelden(o, r, movers, c.halt > 18 ? 3 : c.halt > 7 ? 2 : 0))) { v = Math.min(v, Math.max(0, d * 1.6)); c.halt = VERKEHR.ampeln && rot(c.ax) ? 0 : (c.halt || 0) + dt; }
    if (c.kr) c.halt = 0; break; }
  c.v += (v - c.v) * Math.min(1, dt * (v < c.v ? 7 : 1.8)); if (c.v < 0.02) c.v = 0;
  o.ang = (o.ang + c.v * dt / 0.4) % 6.28319;
  if (c.curve) {   // gerade in einer Kurve oder beim Wenden
    const cv = c.curve, k = Math.min(1, dt * 10); cv.t = Math.min(1, cv.t + c.v * dt / cv.len);
    p.x += (bez(cv.t, ...cv.x) - p.x) * k; p.z += (bez(cv.t, ...cv.z) - p.z) * k;
    o.g.rotation.set(0, Math.atan2(-bezD(cv.t, ...cv.z), bezD(cv.t, ...cv.x)), 0);
    if (cv.t >= 1) { Object.assign(c, cv.end); c.curve = null; c.decided = null; }
    return;
  }
  const dx = X ? c.dir : 0, dz = X ? 0 : c.dir;
  const along = (X ? p.x : p.z) + c.dir * c.v * dt, lane = laneOf(c.ax, c.rc, c.dir), kk = Math.min(1, dt * c.v * 0.7), ende = along * c.dir > MAP - 6, ol = laneOf(c.ax, c.rc, -c.dir);
  if (ende && (c.dreh = (c.dreh || 0) + dt) < 14 && besetzt(o, movers, X ? along : ol, X ? ol : along, o.hl + 0.4)) { c.v = 0; return; }   // Straßenende: erst wenden, wenn die Gegenspur frei ist
  if (X) { p.x = along; p.z += (lane - p.z) * kk; } else { p.z = along; p.x += (lane - p.x) * kk; }   // sanft zurück in die Spur
  const soll = Math.atan2(-dz, dx); o.g.rotation.set(0, ry + dreh(ry, soll) * Math.min(1, dt * 8), 0);
  if (ende) {   // Straße endet: wenden
    c.dreh = 0; c.curve = curve(p.x, p.z, dx, dz, X ? along : ol, X ? ol : along, -dx, -dz, 2.2, { dir: -c.dir }); c.pending = null; return;
  }
  if (c.pending) { if ((along - c.pending.at) * c.dir >= 0) { c.curve = c.pending.cv; c.pending = null; } return; }
  for (const r of ROADS) {   // Kreuzung voraus: geradeaus oder abbiegen?
    const ahead = (r - along) * c.dir;
    if (ahead <= 0 || ahead > HALT + o.hl + 5 || r === c.decided) continue;
    c.decided = r;
    if (!c.kr && Math.random() < 0.35) {   // wer schon zum Geradeausfahren angemeldet ist, biegt nicht mehr ab
      const nd = Math.random() < 0.5 ? 1 : -1, nAx = X ? 'z' : 'x', nl = laneOf(nAx, r, nd), ol = laneOf(c.ax, c.rc, c.dir);
      const kx = X ? nl : ol, kz = X ? ol : nl, nx = X ? 0 : nd, nz = X ? nd : 0;   // k = Schnittpunkt der beiden Spuren
      const sx = kx - dx * TURN_R, sz = kz - dz * TURN_R, at = X ? sx : sz;
      if ((at - along) * c.dir > 0.2)
        c.pending = { at, cv: curve(sx, sz, dx, dz, kx + nx * TURN_R, kz + nz * TURN_R, nx, nz, TURN_R * 0.55, { ax: nAx, rc: r, dir: nd }) };
    }
    break;
  }
}
// Auto nach dem Schubsen noch auf seiner Spur? Dann fährt es weiter
export function canResume(o) {
  const c = o.drive, p = o.g.position, q = o.body.rotation();
  c.curve = null; c.pending = null; c.decided = null; c.v = 0; if (c.kr) { c.kr.m.delete(o); c.kr = null; }
  const yaw = Math.atan2(2 * (q.w * q.y + q.x * q.z), 1 - 2 * (q.y * q.y + q.z * q.z));
  const want = c.ax === 'x' ? (c.dir > 0 ? 0 : Math.PI) : (c.dir > 0 ? -Math.PI / 2 : Math.PI / 2);
  const lat = c.ax === 'x' ? Math.abs(p.z - laneOf('x', c.rc, c.dir)) : Math.abs(p.x - laneOf('z', c.rc, c.dir));
  return Math.abs(dreh(yaw, want)) < 0.35 && lat < 1.6;
}
