// Lochfrass! – Effekte: Staubwolken, Welle beim Stufenaufstieg
import { THREE, scene, toon, rand, INK } from './kit.js';

// Staubwolken: 80 Kugeln als EIN Zeichenbefehl, dazu dieselben Kugeln etwas größer und dunkel von hinten als Konturlinie
const N = 80, PUFFS = Array.from({ length: N }, () => ({ x: 0, y: 0, z: 0, t: 0, life: 1, s: 1, vx: 0, vy: 0, vz: 0 }));
const geo = new THREE.SphereGeometry(1, 14, 10), M = new THREE.Matrix4();
let wolke = null, kante = null, puffI = 0, aktiv = false;
export function initEffekte(ENV) {
  const col = new THREE.Color(ENV.dust ?? 0xf6f1e7);
  wolke = new THREE.InstancedMesh(geo, toon({ color: col }), N);
  kante = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ color: new THREE.Color(INK).lerp(col, 0.12), side: THREE.BackSide }), N);
  for (const m of [wolke, kante]) { m.frustumCulled = false; m.visible = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(m); }
}
export function puff(x, z, n, size, spread = 0, ang = null) {
  for (let i = 0; i < n; i++) {
    const p = PUFFS[puffI = (puffI + 1) % N], a = ang === null ? Math.random() * 6.283 : ang, r = Math.random() * spread, sp = size * rand(1.2, 2.2);
    p.x = x + Math.cos(a) * r; p.y = size * 0.4; p.z = z + Math.sin(a) * r;
    p.vx = Math.cos(a) * sp; p.vz = Math.sin(a) * sp; p.vy = size * rand(1.2, 2.4); p.life = p.t = rand(0.55, 0.85); p.s = size * rand(0.55, 0.9);
  }
  aktiv = true;
}
export function puffRing(h, n) {   // Wolkenkranz rund um ein Loch
  const size = Math.min(2.4, 0.35 + h.rShow * 0.18);
  for (let i = 0; i < n; i++) { const a = i / n * 6.283; puff(h.x + Math.cos(a) * h.rShow * 1.1, h.z + Math.sin(a) * h.rShow * 1.1, 1, size, 0, a); }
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
  if (waveT > 0) {
    waveT -= dt; const k = 1 - Math.max(0, waveT) / 0.7, s = player.rShow * (1.15 + k * 1.8);
    wave.visible = waveT > 0; wave.position.set(player.x, 0.1, player.z); wave.scale.set(s, s, 1); wm.opacity = 0.9 * (1 - k);
  }
}
