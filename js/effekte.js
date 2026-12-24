// Lochfrass! – Effekte: Staubwolken, Krümel, Welle beim Stufenaufstieg
import { THREE, scene, toon, rand, INK } from './kit.js';

// Staubwolken: 80 Kugeln als EIN Zeichenbefehl, dazu dieselben Kugeln etwas größer und dunkel von hinten als Konturlinie
const N = 80, PUFFS = Array.from({ length: N }, () => ({ x: 0, y: 0, z: 0, t: 0, life: 1, s: 1, vx: 0, vy: 0, vz: 0 }));
const geo = new THREE.SphereGeometry(1, 14, 10), M = new THREE.Matrix4();
let wolke = null, kante = null, puffI = 0, aktiv = false;
export function initEffekte(ENV) {
  const col = new THREE.Color(ENV.dust ?? 0xf6f1e7);
  wolke = new THREE.InstancedMesh(geo, toon({ color: col }), N);
  kante = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ color: new THREE.Color(INK).lerp(col, 0.12), side: THREE.BackSide }), N);
  krume = new THREE.InstancedMesh(kGeo, toon({ color: 0xffffff }), K); krume.setColorAt(0, col); kRand = new THREE.InstancedMesh(kGeo, new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide }), K);
  for (const m of [wolke, kante, krume, kRand]) { m.frustumCulled = false; m.visible = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(m); }
}
export function puff(x, z, n, size, spread = 0, ang = null) {
  for (let i = 0; i < n; i++) {
    const p = PUFFS[puffI = (puffI + 1) % N], a = ang === null ? Math.random() * 6.283 : ang, r = Math.random() * spread, sp = size * rand(1.2, 2.2);
    p.x = x + Math.cos(a) * r; p.y = size * 0.4; p.z = z + Math.sin(a) * r;
    p.vx = Math.cos(a) * sp; p.vz = Math.sin(a) * sp; p.vy = size * rand(1.2, 2.4); p.life = p.t = rand(0.55, 0.85); p.s = size * rand(0.55, 0.9);
  }
  aktiv = true;
}
// Krümel: Beim Kauen fliegen Bröckchen in den Farben des Bissens aus den Mundwinkeln, hüpfen einmal auf und verschwinden
const K = 72, BROCKEN = Array.from({ length: K }, () => ({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, t: 0, s: 1, a: 0, w: 0 })), kGeo = new THREE.IcosahedronGeometry(1, 0), Q = new THREE.Quaternion(), AX = new THREE.Vector3(0.6, 0.64, 0.48), P3 = new THREE.Vector3(), S3 = new THREE.Vector3();
let krume = null, kRand = null, krumeI = 0, kAktiv = false;
export function kruemel(x, z, R, n, farben) {   // R = Größe des Lochs
  for (let i = 0; i < n; i++) {
    const j = krumeI = (krumeI + 1) % K, b = BROCKEN[j], seite = i % 2 ? 1 : -1, a = rand(-0.5, 1.1), w = 0.7 + R * 0.32;
    b.x = x + seite * R * 0.5; b.y = R * 0.18 + 0.1; b.z = z + R * 0.2; b.vx = seite * Math.cos(a) * w * rand(1.6, 3.4); b.vz = Math.sin(a) * w * rand(1.6, 3.4); b.vy = w * rand(3, 5.2); b.s = R * rand(0.045, 0.085) + 0.012; b.t = rand(0.6, 0.95); b.a = rand(0, 6); b.w = rand(-14, 14);
    krume.setColorAt(j, farben[i % farben.length]);
  }
  krume.instanceColor.needsUpdate = true; kAktiv = true;
}
// Wolken stehen immer außen am Rand und ziehen nach außen weg: Der Mund und die Augen bleiben frei
const amRand = (h, a, size) => { const l = h.rShow * 1.3 + size * 0.75; puff(h.x + Math.cos(a) * l, h.z + Math.sin(a) * l, 1, size, 0, a); };
export function puffRing(h, n) {   // Wolkenkranz rund um ein Loch
  const size = Math.min(2.3, 0.14 + h.rShow * 0.2); for (let i = 0; i < n; i++) amRand(h, (i + 0.5) / n * 6.283, size);
}
export function staub(h, x, z, n, size) {   // Staub, wo etwas Großes über die Kante rutscht: rechts und links davon
  const w = Math.atan2(z - h.z, x - h.x); for (let i = 0; i < n; i++) amRand(h, w + (i % 2 ? 1 : -1) * (0.35 + 0.42 * (i >> 1) + rand(0, 0.2)), size * rand(0.75, 1.1));
}
const wm = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false, toneMapped: false });
const wave = new THREE.Mesh(new THREE.RingGeometry(1, 1.14, 72), wm); wave.rotation.x = -Math.PI / 2; wave.visible = false; scene.add(wave);
let waveT = 0;
export function welle(color) { waveT = 0.7; wm.color.copy(color); }
export function updateEffekte(dt, player) {
  if (aktiv) {
    const damp = Math.pow(0.04, dt); aktiv = false;
    for (let i = 0; i < N; i++) {
      const p = PUFFS[i]; let s = 0, k = 0;
      if (p.t > 0) { p.t -= dt; aktiv = true; k = 1 - Math.max(0, p.t) / p.life; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.vx *= damp; p.vy *= damp; p.vz *= damp;
        s = p.t > 0 ? Math.max(0.01, p.s * Math.sin(Math.PI * Math.pow(k, 0.6))) : 0; }   // schnell aufblähen, langsam verpuffen
      wolke.setMatrixAt(i, M.makeScale(s, s, s).setPosition(p.x, p.y, p.z)); const q = s * 1.07 + (s ? 0.02 : 0); kante.setMatrixAt(i, M.makeScale(q, q, q).setPosition(p.x, p.y, p.z));
    }
    wolke.instanceMatrix.needsUpdate = kante.instanceMatrix.needsUpdate = true; wolke.visible = kante.visible = aktiv;
  }
  if (kAktiv && dt > 0) {
    kAktiv = false;
    for (let i = 0; i < K; i++) {
      const b = BROCKEN[i]; let s = 0;
      if (b.t > 0) { b.t -= dt; kAktiv = true; b.vy -= 19 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.a += b.w * dt; if (b.y < b.s) { b.y = b.s; b.vy *= -0.4; b.vx *= 0.55; b.vz *= 0.55; b.w *= 0.5; } s = b.t > 0 ? b.s * Math.min(1, b.t * 7) : 0; }
      Q.setFromAxisAngle(AX, b.a); P3.set(b.x, b.y, b.z); krume.setMatrixAt(i, M.compose(P3, Q, S3.setScalar(s))); kRand.setMatrixAt(i, M.compose(P3, Q, S3.setScalar(s ? s * 1.22 + 0.012 : 0)));
    }
    krume.instanceMatrix.needsUpdate = kRand.instanceMatrix.needsUpdate = true; krume.visible = kRand.visible = kAktiv;
  }
  if (waveT > 0) {
    waveT -= dt; const k = 1 - Math.max(0, waveT) / 0.7, s = player.rShow * (1.15 + k * 1.8);
    wave.visible = waveT > 0; wave.position.set(player.x, 0.1, player.z); wave.scale.set(s, s, 1); wm.opacity = 0.9 * (1 - k);
  }
}
