// Lochfrass! – echte Physik mit der Rapier-Engine
// Idee: Jedes Loch hat einen unsichtbaren „Kragen“: einen Ring aus Boden um das Loch mit einer Wand nach unten.
// Was ins Loch passt und ihm nahe kommt, wird ein echter Körper und liegt auf diesem Kragen. So kippt es über die Kante,
// rollt und fällt hinein. Alles weiter weg bleibt fest stehen (spart Rechenzeit), und was zu groß ist, wackelt nur (WACKLER).
// Kippt oder rutscht etwas mit der Mitte über dem Loch hinein, hat das Loch es gefangen: Es fällt mit dem Loch mit, Langes dreht sich
// dabei kopfüber. So kann der Rand nichts mehr rammen oder herausschleudern, und nichts bleibt stecken.
import RAPIER from 'rapier';
import { MAP } from './kit.js';

await RAPIER.init();

const OBJ = 1 << 15, GROUND = 1 << 14;
const G = (mem, fil) => (((mem & 0xffff) << 16) | (fil & 0xffff)) >>> 0;
const FIXED = G(OBJ, OBJ);              // stehende Dinge
const FAR = G(OBJ, OBJ | GROUND);       // bewegliche Dinge weit weg vom Loch: liegen auf dem normalen Boden
const FREE = G(OBJ, 0);                 // fällt frei durch (z. B. im Schacht steckengeblieben)
const nearG = i => G(OBJ, OBJ | (1 << i));   // bewegliche Dinge am Loch i: liegen auf dessen Kragen
const N = 24, DEPTH = 30, WIDTH = 18;   // Kragen: 24 Stücke, 30 tief, 18 breit

// Sog wie bei hole.io: was durchs Loch passt, wird an der Kante zur Mitte gezogen und über dem Loch nach unten
const SUCK = 12, DOWN_G = 1.2;
let DOWN = 36;
export const PASST = 1.06;   // beweglich wird nur, was hineinpasst: Schluckgröße höchstens so viel mal der Lochradius (ein bisschen quetschen geht)
// Nichts fliegt durch die Gegend: höchstes Tempo nach oben, zur Seite (zusätzlich zum eigenen Tempo) und beim Drehen (Kleines, Großes)
const HOCH = 1.4, SEITE = 2.2, DREH = 7, DREH_G = 3.6;

// Ein Haus zählt so groß wie sein größtes Stockwerk: Es fällt ganz hinein oder gar nicht, nie bleibt eine Hälfte über dem Loch hängen
export const gross = o => o.link ? (o.link.sg ??= Math.max(...o.link.map(s => s.s))) : o.s;

export let world = null;
export const active = [];                 // Dinge, die gerade beweglich sind
export const geweckt = [], beruhigt = []; // seit dem letzten Bild beweglich geworden / wieder fest geworden (für Anzeige und Leute-Raster)
export const wackler = new Map();         // was zu groß ist und gerade am Lochrand wackelt: Ding (oder ganzes Haus) → Neigung
export function init(gravity = -30) {     // neue, leere Physik-Welt (auch bei jeder neuen Runde)
  if (world) world.free();
  active.length = geweckt.length = beruhigt.length = 0; wackler.clear(); paare.clear();
  world = new RAPIER.World({ x: 0, y: gravity, z: 0 });
  // Stecken zwei Dinge ineinander, schiebt Rapier sie mit bis zu 10 m/s auseinander, das sieht nach Explosion aus. Mit kleinerer Längeneinheit sind es 2,5 m/s.
  const ip = world.integrationParameters; ip.lengthUnit = 0.25; ip.normalizedAllowedLinearError = 0.004; ip.normalizedPredictionDistance = 0.008;
  DOWN = DOWN_G * Math.max(30, Math.abs(gravity));   // der Sog nach unten ist überall gleich stark, auch auf dem Mond
  const gb = world.createRigidBody(RAPIER.RigidBodyDesc.fixed());
  world.createCollider(RAPIER.ColliderDesc.cuboid(MAP + 60, 5, MAP + 60).setTranslation(0, -5, 0)
    .setCollisionGroups(G(GROUND, OBJ)).setFriction(0.7), gb);
}

const _e = { x: 0, y: 0, z: 0 }, _q = { x: 0, y: 0, z: 0, w: 1 };
function quatFromEuler(rx, ry, rz) {   // Reihenfolge XYZ wie bei three.js
  const c1 = Math.cos(rx / 2), c2 = Math.cos(ry / 2), c3 = Math.cos(rz / 2), s1 = Math.sin(rx / 2), s2 = Math.sin(ry / 2), s3 = Math.sin(rz / 2);
  return { x: s1 * c2 * c3 + c1 * s2 * s3, y: c1 * s2 * c3 - s1 * c2 * s3, z: c1 * c2 * s3 + s1 * s2 * c3, w: c1 * c2 * c3 - s1 * s2 * s3 };
}
function colDesc(c, sohle) {
  const [a0, a1, a2] = c.a;
  let d = null;
  if (c.t === 'box') d = RAPIER.ColliderDesc.cuboid(a0, a1, a2);
  else if (c.t === 'cyl') d = RAPIER.ColliderDesc.cylinder(a0, a1);
  else if (c.t === 'cone') d = RAPIER.ColliderDesc.cone(a0, a1);
  else if (c.t === 'ball') d = RAPIER.ColliderDesc.ball(a0);
  else if (c.t === 'hull') d = RAPIER.ColliderDesc.convexHull(c.a instanceof Float32Array ? c.a : new Float32Array(c.a));
  if (!d) return null;
  d.setTranslation(c.p[0], c.p[1] - sohle, c.p[2]);   // Unterkante genau auf dem Boden: So springt nichts, wenn es beweglich wird
  if (c.r) d.setRotation(quatFromEuler(c.r[0], c.r[1], c.r[2]));
  return d.setFriction(c.f ?? 0.6).setRestitution(c.e ?? 0.12);
}
// Manches steckt schon beim Aufbau der Welt ein Stück ineinander: eine Laterne im Dach, ein Baum in der Hauswand. Wird so etwas beweglich, würde Rapier
// es mit Gewalt auseinanderdrücken, und das Dach spränge vom Haus. Solche Paare dürfen deshalb einfach aneinander vorbei.
const paare = new Map(), schlange = new RAPIER.EventQueue(true), HAKEN = { filterContactPair: (c1, c2, b1, b2) => paare.get(b1)?.has(b2) ? null : 1, filterIntersectionPair: () => true };
const merke = (a, b) => { let m = paare.get(a); if (!m) paare.set(a, m = new Set()); m.add(b); };
function verkeilt(o) {   // steckt o gerade in etwas anderem? Aufeinander Gestapeltes zählt nicht
  const b = o.body; let ja = false;
  for (let i = 0, n = b.numColliders(); i < n; i++) {
    const c = b.collider(i);
    world.intersectionsWithShape(c.translation(), c.rotation(), c.shape, k => {
      const B = k.parent(), q = B?.userData; if (!q || (o.link && o.link === q.link) || paare.get(b.handle)?.has(B.handle)) return true;
      const d = c.contactCollider(k, 0); if (d && d.distance < (Math.abs(d.normal1.y) > 0.7 ? -0.12 : -0.03)) { merke(b.handle, B.handle); merke(B.handle, b.handle); ja = true; }
      return true;
    }, undefined, undefined, undefined, b);
  }
  if (ja) for (let i = 0, n = b.numColliders(); i < n; i++) b.collider(i).setActiveHooks(RAPIER.ActiveHooks.FILTER_CONTACT_PAIRS);
}
function makeBody(o, dynamic) {
  const p = o.g.position, q = o.g.quaternion;
  const desc = (dynamic ? RAPIER.RigidBodyDesc.dynamic() : RAPIER.RigidBodyDesc.fixed())
    .setTranslation(p.x, p.y, p.z).setRotation({ x: q.x, y: q.y, z: q.z, w: q.w })
    .setCanSleep(false).setLinearDamping(0.05).setAngularDamping(0.2).setUserData(o);
  const b = world.createRigidBody(desc);
  for (const c of o.cols) {   // Laub, Schirme und Ballons wiegen fast nichts: Der Schwerpunkt liegt im Stamm, und nichts rollt über seine Krone auf den Kopf
    const d = colDesc(c, o.sohle), leicht = (c.t === 'ball' || c.t === 'cone') && c.p[1] > 1.2 && o.cols.length > 1;
    if (d) world.createCollider(d.setCollisionGroups(FIXED).setDensity((o.dens || 1) * (leicht ? 0.03 : 1)), b);
  }
  o.body = b; o.grp = FIXED; return b;
}
// stehendes Objekt bekommt einen festen Körper (andere Dinge prallen daran ab)
export function addStatic(o) { makeBody(o, false); }
export function removeBody(o) {
  if (o.body) { world.removeRigidBody(o.body); o.body = null; }
  const i = active.indexOf(o); if (i >= 0) active.splice(i, 1);
  o.ph = 0;
}
function setGroups(o, g) {
  if (o.grp === g) return; o.grp = g;
  const b = o.body; for (let i = 0, n = b.numColliders(); i < n; i++) b.collider(i).setCollisionGroups(g);
}
function activate(o, hi) {
  if (o.ph === 1 || o.gone) return;
  if (o.body) o.body.setBodyType(RAPIER.RigidBodyType.Dynamic, true); else makeBody(o, true);
  verkeilt(o);
  o.ph = 1; o.home = hi; o.near = true; o.haengt = o.ruhe = 0; o.sunk = false; o.kopf = null; o.mitte = null; o.grp = -1; setGroups(o, nearG(hi));
  const b = o.body;
  if (o.walk) { const w = o.walk; b.setLinvel({ x: w.dx * w.sp, y: 0, z: w.dz * w.sp }, true); }
  else if (o.drive) { const a = o.g.rotation.y, v = o.drive.v ?? o.drive.sp; b.setLinvel({ x: Math.cos(a) * v, y: 0, z: -Math.sin(a) * v }, true); }
  else if (o.scoot) { const a = o.g.rotation.y, v = o.scoot.v; b.setLinvel({ x: Math.sin(a) * v, y: 0, z: Math.cos(a) * v }, true); }
  active.push(o); geweckt.push(o);
  if (o.link) for (const s of o.link) activate(s, hi);   // ein Haus wird als Ganzes beweglich
}
const upY = q => 1 - 2 * (q.x * q.x + q.z * q.z);   // wie aufrecht steht etwas (1 = senkrecht)
// Wohin zeigt die Achse i eines Dings (0 = Länge, 1 = Höhe, 2 = Breite), und wie weit ragt es damit waagerecht nach beiden Seiten?
const halb = (o, i) => i === 0 ? o.hl : i === 1 ? o.hh : o.hw;
function achse({ x, y, z, w }, i) {
  return i === 0 ? [1 - 2 * (y * y + z * z), 2 * (x * y + w * z), 2 * (x * z - w * y)] : i === 1 ? [2 * (x * y - w * z), 1 - 2 * (x * x + z * z), 2 * (y * z + w * x)]
    : [2 * (x * z + w * y), 2 * (y * z - w * x), 1 - 2 * (x * x + y * y)];
}
function laengs(o, q) {   // die Achse, mit der das Ding gerade am längsten über dem Boden liegt (e), und die zweitlängste Ausdehnung (quer)
  const r = { i: 0, a: null, e: -1, quer: 0 };
  for (let i = 0; i < 3; i++) { const a = achse(q, i), e = halb(o, i) * Math.hypot(a[0], a[2]); if (e > r.e) { r.quer = Math.max(0, r.e); r.e = e; r.i = i; r.a = a; } else if (e > r.quer) r.quer = e; }
  return r;
}
function deactivate(o, cb) {
  const b = o.body, q = b.rotation();
  if (o.walk || (o.drive && cb.resume(o))) {   // Leute laufen weiter, Autos fahren weiter
    const yaw = Math.atan2(2 * (q.w * q.y + q.x * q.z), 1 - 2 * (q.y * q.y + q.z * q.z));
    if (o.walk && upY(q) < 0.93) o.walk.auf = { t: 0, q: o.g.quaternion.clone(), y: o.g.position.y };   // umgefallen: steht gleich wieder auf (leben.js)
    world.removeRigidBody(b); o.body = null; o.ph = 0;
    if (!o.walk?.auf) { o.g.position.y = 0; o.g.rotation.set(0, yaw, 0); }
  } else {
    o.drive = o.scoot = null;   // aus der Spur geschubst: bleibt stehen
    b.setBodyType(RAPIER.RigidBodyType.Fixed, true); b.setLinvel({ x: 0, y: 0, z: 0 }, false); b.setAngvel({ x: 0, y: 0, z: 0 }, false);
    o.ph = 0; setGroups(o, FIXED);
    if (upY(q) < 0.9) { const c = b.worldCom(), l = laengs(o, q); o.mitte = { x: c.x, z: c.z, r: Math.hypot(l.e, l.quer) }; }   // umgekippt: Die Mitte liegt jetzt neben dem Fuß
  }
  active.splice(active.indexOf(o), 1); beruhigt.push(o);
}

// ---------- Kragen um jedes Loch ----------
function buildCollar(h, c, R) {
  for (const col of c.cols) world.removeCollider(col, false);
  c.cols.length = 0; c.R = R;
  const Ri = R / Math.cos(Math.PI / N), Ro = Ri + WIDTH;
  for (let i = 0; i < N; i++) {
    const a0 = i / N * Math.PI * 2, a1 = (i + 1) / N * Math.PI * 2, pts = [];
    for (const r of [Ri, Ro]) for (const a of [a0, a1]) for (const y of [0, -DEPTH]) pts.push(Math.cos(a) * r, y, Math.sin(a) * r);
    const d = RAPIER.ColliderDesc.convexHull(new Float32Array(pts));
    c.cols.push(world.createCollider(d.setCollisionGroups(G(1 << h.idx, OBJ)).setFriction(0.6).setRestitution(0.05), c.body));
  }
}
function syncCollar(h) {
  let c = h.collar;
  if (!c) c = h.collar = { body: world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(0, -500, 0)), cols: [], R: 0, on: false };
  h.mx = h.mz = 0;   // so weit ist das Loch seit dem letzten Schritt gefahren
  if (!h.alive) { if (c.on) { c.body.setTranslation({ x: 0, y: -500, z: 0 }, true); c.on = false; } return; }
  if (c.on && Math.hypot(h.x - c.x, h.z - c.z) < 3) { h.mx = h.x - c.x; h.mz = h.z - c.z; } c.x = h.x; c.z = h.z;
  if (!c.cols.length || Math.abs(h.rShow - c.R) > c.R * 0.02) buildCollar(h, c, h.rShow);
  // Teleport statt Schieben: so zieht der Kragen nichts mit, was nur auf ihm liegt
  c.body.setTranslation({ x: h.x, y: 0, z: h.z }, true); c.on = true;
}

// ---------- Zu groß fürs Loch: nur wackeln ----------
// Das Loch zieht am Ding, es neigt sich ein Stück zur Lochmitte und federt nach. Es bleibt dabei an seinem Platz stehen.
// Je näher es am Hineinpassen ist, desto stärker wackelt es: So siehst du, was als Nächstes dran ist.
function zerren(o, h) {
  const p = o.g.position, dx = h.x - p.x, dz = h.z - p.z, d = Math.hypot(dx, dz) || 1, R = h.rShow, sg = gross(o);
  const nah = Math.min(1, Math.max(0, (R + o.rad * 0.7 - d) / (R * 0.5 + o.rad * 0.5))), fast = Math.min(1, Math.max(0, (2.4 - sg / R) / 1.3)); if (!nah || !fast) return;
  if (nah > 0.25 && fast > 0.12) { h.nagt = 0.12; h.nagO = o; }   // da knabbert es dran (mund.js)
  const k = o.link || o; let w = wackler.get(k); if (!w) wackler.set(k, w = { x: 0, z: 0, vx: 0, vz: 0, zx: 0, zz: 0 });
  const a = nah * fast * (o.link ? 0.022 : 0.2 / (1 + o.s * 0.6)) * Math.min(1, d / (R * 0.4)) / d; w.zx = dx * a; w.zz = dz * a;
}
// ---------- Die Zunge ----------
// Kleines, das knapp neben dem Loch steht, holt es sich mit der Zunge: Sie schnellt hin (HIN Sekunden), klebt fest und zieht es in einem kleinen Bogen ins Maul (HER). Danach ist kurz Pause.
// Das gilt für alle Löcher gleich, auch für Avatare ohne Zunge: Bei ihnen ist es der Sog.
// Am Anfang ist die Zunge am flinksten: Das kleine Loch holt sich fast alles, was hineinpasst, und ruht nur kurz. So hat es von der ersten Sekunde an etwas zu fressen.
export const HIN = 0.1;
// Hat ein Loch seit ein paar Sekunden nichts gefressen, bekommt es Hunger: Dann reicht die Zunge immer weiter. So steht niemand lange ohne Bissen da, auch wer noch übt.
const HER = 0.25, reichweite = h => { const R = h.rShow, hunger = Math.min(1, Math.max(0, (h.hunger - 2.2) / 3.5)); return R * 0.4 + 0.6 + hunger * (2.4 + R * 0.4); }, happen = R => Math.min(0.86, Math.max(0.5, 0.5 + (1.6 - R) * 0.36)), pause = R => (1.3 + Math.random() * 0.9) * Math.min(1, Math.max(0.3, R / 1.9));
function locken(o, h, d, dx, dz) {   // d: Abstand zum Rand, (dx, dz): vom Loch zum Ding. Nach oben im Bild sind die Augen im Weg, da angelt es nicht
  const R = h.rShow; if (h.fang || h.fangT > 0 || d < R * 0.05 || d > reichweite(h) || d > h.kandD || o.s > R * happen(R) || o.s < R * 0.07 || o.link || o.drive || o.scoot || dz < -0.35 * (d + R)) return;
  h.kandD = d; h.kand = o;
}
function loslassen(h) { const o = h.fang.o; if (o.gepackt) { o.gepackt = false; if (!o.gone && o.body) setGroups(o, FAR); } h.fang = null; h.fangT = pause(h.rShow); }
function angeln(h, dt, cb) {
  h.fangT -= dt; const f = h.fang, R = h.rShow, k = h.kand; h.kand = null; h.kandD = 1e9;
  if (!f) { if (k && h.alive && !k.gone && !k.sunk && !k.gepackt && cb.darf(h)) { h.fang = { o: k, t: 0, da: false, x: 0, y: 0, z: 0 }; cb.zunge(h); } return; }
  const o = f.o, p = o.g.position; f.t += dt; if (!h.alive || o.gone || o.sunk) return loslassen(h);
  if (!f.da) {
    if (f.t < HIN) return; if (o.gepackt || Math.hypot(p.x - h.x, p.z - h.z) > R + reichweite(h) + 0.7) return loslassen(h);   // zu weit weg oder ein anderes Loch war schneller
    activate(o, h.idx); o.gepackt = true; o.home = h.idx; setGroups(o, FREE); f.da = true; f.t = 0; f.x = p.x; f.y = p.y; f.z = p.z; f.her = HER + Math.max(0, Math.hypot(p.x - h.x, p.z - h.z) - R - 1) * 0.06;   // von weiter weg dauert es etwas länger
  }
  const u = Math.min(1, f.t / f.her), e = u * u * (3 - 2 * u), dx = h.x - f.x, dz = h.z - f.z, n = Math.hypot(dx, dz) || 1, b = o.body;
  b.setTranslation({ x: f.x + dx * e, y: f.y + Math.min(0.7, 0.12 + R * 0.22) * 4 * e * (1 - e) - 0.25 * e, z: f.z + dz * e }, true); b.setLinvel({ x: 0, y: 0, z: 0 }, true); b.setAngvel({ x: dz / n * 5.5, y: 0, z: -dx / n * 5.5 }, true);
  if (u >= 1) { o.gepackt = false; fangen(o, h, cb, null); loslassen(h); }
}
function wackeln(dt) {   // gedämpfte Feder: schwingt um das Ziel und kommt wieder zur Ruhe
  for (const [k, w] of wackler) {
    w.vx += ((w.zx - w.x) * 150 - w.vx * 5) * dt; w.vz += ((w.zz - w.z) * 150 - w.vz * 5) * dt; w.x += w.vx * dt; w.z += w.vz * dt;
    if (!w.zx && !w.zz && Math.abs(w.x) + Math.abs(w.z) < 0.0015 && Math.abs(w.vx) + Math.abs(w.vz) < 0.02) { wackler.delete(k); beruhigt.push(...(Array.isArray(k) ? k : [k])); }
    w.zx = w.zz = 0;
  }
}

// Bremst alles, was schneller hochspringt, wegrutscht oder kreiselt, als es bei schweren Dingen glaubwürdig ist
function baendigen(o, home) {
  const b = o.body, v = b.linvel(), w = b.angvel(), wl = Math.hypot(w.x, w.y, w.z), wm = o.s > 1.2 ? DREH_G : DREH;
  if (wl > wm) { const k = wm / wl; b.setAngvel({ x: w.x * k, y: w.y * k, z: w.z * k }, true); }
  if (o.sunk) return;
  const hl = Math.hypot(v.x, v.z), hm = SEITE + Math.max(o.walk ? o.walk.sp : 0, o.drive ? o.drive.v ?? o.drive.sp : 0, home.alive ? home.speed * 0.4 : 0), k = hl > hm ? hm / hl : 1;
  if (k < 1 || v.y > HOCH) b.setLinvel({ x: v.x * k, y: Math.min(v.y, HOCH), z: v.z * k }, true);
}

// Gefangen: fällt mit dem Loch mit und rutscht dabei zur Mitte. Langes dreht sich kopfüber und sinkt erst richtig, wenn es durchpasst.
function fallen(o, home, dt, cb) {
  const b = o.body, v = b.linvel(), R = home.rShow, c = b.worldCom(); let eng = 1;
  if (!o.weg) { if (c.y + o.size * 0.4 > -R * 0.3) home.mund.rein = Math.max(home.mund.rein, 0.08); else { o.weg = true; cb.schlund(o, home); } }   // hängt noch im Maul oder ist gerade hinter den Lippen verschwunden
  if (home.alive && (home.mx || home.mz)) { const p = b.translation(); b.setTranslation({ x: p.x + home.mx, y: p.y, z: p.z + home.mz }, true); }
  if (o.kopf) {
    const { i, s } = o.kopf, a = achse(b.rotation(), i), e = halb(o, i) * Math.hypot(a[0], a[2]), k = e > R * 0.4 ? 10 * s : 0;
    if (k) b.setAngvel({ x: a[2] * k, y: 0, z: -a[0] * k }, true); if (e > R) eng = 0.12;
  }
  const dx = home.x - c.x, dz = home.z - c.z, d = Math.hypot(dx, dz) || 1, k = home.alive ? Math.min(3 + R * 0.7, Math.max(0, d - Math.max(0, R - o.s)) * 7) / d : 0;
  b.setLinvel({ x: dx * k, y: Math.min(v.y, -0.6) - DOWN * dt * eng, z: dz * k }, true);
}
function fangen(o, home, cb, l) {   // l: liegt lang über dem Loch, das Ende auf der Lochseite geht voran
  if (l) { const c = o.body.worldCom(), s = Math.abs(l.a[1]) > 0.15 ? -l.a[1] : (home.x - c.x) * l.a[0] + (home.z - c.z) * l.a[2]; o.kopf = { i: l.i, s: s < 0 ? -1 : 1 }; }
  o.sunk = true; setGroups(o, FREE); cb.sink(o, home);
}

// ---------- ein Zeitschritt ----------
// cb.sink(o, h): etwas rutscht gerade ins Loch · cb.eat(o, h): ganz verschluckt · cb.resume(o): darf ein Auto weiterfahren?
export function step(dt, holes, objects, cb) {
  for (const h of holes) syncCollar(h);
  // Was dem Loch nahe kommt: Passt es hinein, wird es beweglich. Ist es zu groß, wackelt es.
  for (const o of objects) {
    if (o.ph !== 0 || o.boss || o.gone) continue;
    const m = o.mitte || o.g.position, reicht = o.mitte ? o.mitte.r : o.rad;
    for (const h of holes) {
      if (!h.alive) continue;
      const d = Math.hypot(m.x - h.x, m.z - h.z) - h.rShow; if (d < reichweite(h)) locken(o, h, d, m.x - h.x, m.z - h.z); if (d > (o.walk ? reicht * 0.3 + 0.1 : reicht + 0.5)) continue;   // Leute und Tiere laufen bis an die Kante ganz normal
      if (gross(o) <= h.rShow * PASST) { activate(o, h.idx); break; }
      if (o.g.position.y < 1) zerren(o, h);
    }
  }
  wackeln(dt);
  // bewegliche Dinge: Zu welchem Loch gehören sie? Fallen sie hinein, laufen sie weiter, liegen sie still?
  for (let i = active.length - 1; i >= 0; i--) {
    const o = active[i], b = o.body; let home = holes[o.home];
    if (o.sunk) { fallen(o, home, dt, cb); continue; }
    if (o.gepackt) continue;
    const p = b.translation(), q = b.rotation(), up = upY(q), c = b.worldCom(), l = laengs(o, q);
    let bh = null, bd = 1e9;
    for (const h of holes) { if (!h.alive) continue; const d = Math.hypot(c.x - h.x, c.z - h.z) - h.rShow; if (d < bd) { bd = d; bh = h; } }
    if (bh && bh !== home && (!home.alive || p.y > -0.05)) { home = bh; o.home = bh.idx; }
    o.near = !!bh && bd < Math.hypot(l.e, l.quer) + (o.near ? 1.6 : 1.0); setGroups(o, o.near ? nearG(o.home) : FAR);
    if (!home.alive) { if (p.y < -0.05) fangen(o, home, cb, null); continue; }
    if (up > 0.85 && p.y > -0.05 && p.y < 0.6) locken(o, home, bd, c.x - home.x, c.z - home.z);

    const R = home.rShow, dx = home.x - c.x, dz = home.z - c.z, d = Math.hypot(dx, dz), passt = o.s < R * PASST, unten = p.y < (o.link ? 2.4 : 0.5), rutscht = !!o.link && o.link.some(q => q.sunk || q.gone);   // rutscht: Vom Haus ist schon ein Stockwerk weg, dann kommen die anderen zügig hinterher
    if (passt && d < R && unten) {   // die Mitte ist über dem Loch
      home.mund.rein = Math.max(home.mund.rein, 0.1);
      const kippt = o.link ? 0 : Math.min(1, Math.max(0, (1 - up) / 0.05, -p.y / 0.15)), lang = !o.link && l.e > R * 0.9;
      if (d < R * 0.9) o.haengt += dt;
      if (p.y < -0.22 || c.y < 0.05 || (d < R * 0.85 && (kippt === 1 || o.haengt > (rutscht ? 0.06 : 0.45)))) { fangen(o, home, cb, lang ? l : null); continue; }
      let mx = 0, mz = 0;
      if (!o.link) { const k = kippt * Math.min(1, (R - d) / (R * 0.45)); mx = home.mx * k; mz = home.mz * k; }   // was schon kippt, nimmt das Loch mit
      if (lang && kippt < 1) {   // liegt wie eine Brücke über dem Loch (Auto, Bank): zur Seite zupfen, bis ein Ende übersteht
        const n = Math.hypot(l.a[0], l.a[2]), ux = l.a[0] / n, uz = l.a[2] / n, weit = Math.min(R * 0.84, Math.max(0, l.e - Math.sqrt(Math.max(0, R * R - l.quer * l.quer)) + R * 0.1)) * (dx * ux + dz * uz > 0 ? -1 : 1);
        const tx = dx + ux * weit, tz = dz + uz * weit, tl = Math.hypot(tx, tz) || 1, v = Math.min(tl, (2.5 + R * 0.6) * dt) * (1 - kippt) / tl; mx += tx * v; mz += tz * v;
      }
      if (mx || mz) b.setTranslation({ x: p.x + mx, y: p.y, z: p.z + mz }, true);
    } else o.haengt = 0;
    if (passt && d < R + 0.4 && p.y > -6) {   // Sog: waagerecht am Fuß (Hohes kippt so nicht um), über dem Loch nach unten, bei Großem auf der Lochseite
      const m = b.mass(), n = d || 1, k = SUCK * m * dt / n; b.applyImpulseAtPoint({ x: dx * k, y: 0, z: dz * k }, p, true);
      if (d < R * 0.95) { const lev = o.s > R * 0.5 ? Math.min(d, o.rad * 0.5) : 0; b.applyImpulseAtPoint({ x: 0, y: -DOWN * m * dt, z: 0 }, { x: c.x + dx / n * lev, y: p.y, z: c.z + dz / n * lev }, true); }
    }
    if (d > R) { const w = b.angvel(), k = Math.exp(-3 * dt); b.setAngvel({ x: w.x * k, y: w.y * k, z: w.z * k }, true); }   // neben dem Loch rollt nichts ewig weiter
    if (p.y < -0.05) continue;

    if (o.walk && up > 0.93) {   // läuft weiter, stolpert aber hinein, wenn das Loch direkt daneben ist
      const w = o.walk, v = b.linvel(), k = passt && d < R + 0.35 ? 2.4 / (d || 1) : 0; b.setLinvel(k ? { x: dx * k, y: v.y, z: dz * k } : { x: w.dx * w.sp, y: v.y, z: w.dz * w.sp }, true); if (d > R) b.setAngvel({ x: 0, y: 0, z: 0 }, true); }
    else if (o.drive && up > 0.96) {   // fährt geradeaus weiter (vorne = lokale x-Achse). Hängen die Räder über einem Loch, in das es passt, ist der Schwung schnell weg
      const v = b.linvel(), fx = 1 - 2 * (q.y * q.y + q.z * q.z), fz = 2 * (q.x * q.z - q.w * q.y), n = Math.hypot(fx, fz) || 1, luft = passt && d < R + l.e * 0.3;
      const jetzt = (v.x * fx + v.z * fz) / n, sp = luft ? jetzt * Math.exp(-7 * dt) : jetzt + Math.min(8 * dt, Math.max(-20 * dt, (o.drive.v ?? o.drive.sp) - jetzt));
      b.setLinvel(luft ? { x: v.x + fx / n * (sp - jetzt), y: v.y, z: v.z + fz / n * (sp - jetzt) } : { x: fx / n * sp, y: v.y, z: fz / n * sp }, true); }
    if (!o.near && bd > Math.hypot(l.e, l.quer) + 2) {   // weit weg vom Loch und zur Ruhe gekommen: wieder fest
      const v = b.linvel(), w = b.angvel();
      if (!o.walk && !o.drive) { const k = Math.exp(-2.5 * dt); b.setLinvel({ x: v.x * k, y: v.y, z: v.z * k }, true); }   // was noch rollt, rollt aus
      const slow = v.x * v.x + v.y * v.y + v.z * v.z < 0.15 && w.x * w.x + w.y * w.y + w.z * w.z < 0.3;
      o.ruhe = slow ? o.ruhe + dt : 0;   // erst fest, wenn es wirklich liegen bleibt und nicht nur kurz auf der Kippe steht
      if (o.ruhe > 0.35 || (o.walk && up > 0.93) || (o.drive && up > 0.96)) deactivate(o, cb);
    }
  }
  for (const h of holes) angeln(h, dt, cb);
  // rechnen: bei 60 oder 120 Bildern pro Sekunde ein Schritt, bei weniger mehrere
  const n = Math.max(1, Math.ceil(dt / (1 / 60) - 0.01)); world.timestep = dt / n;
  for (let k = 0; k < n; k++) { world.step(schlange, HAKEN); for (const o of active) baendigen(o, holes[o.home]); }
  // Bild an die Physik anpassen, Verschlucktes melden
  for (let i = active.length - 1; i >= 0; i--) {
    const o = active[i], b = o.body, p = b.translation(), q = b.rotation();
    o.g.position.set(p.x, p.y, p.z); o.g.quaternion.set(q.x, q.y, q.z, q.w);
    if (p.y < -Math.min(14, Math.max(1.6, o.size + 0.6)) || p.y < -40) {
      world.removeRigidBody(b); o.body = null; o.gone = true; active.splice(i, 1);
      const home = holes[o.home]; cb.eat(o, home && home.alive ? home : null);
    }
  }
}
export const activeCount = () => active.length;
