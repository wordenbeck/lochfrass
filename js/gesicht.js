// Lochfrass! – Gesicht: Augen, die sich umsehen, blinzeln und zeigen, was das Loch gerade vorhat
// Alle Augen eines Lochs sind ein einziges Netz aus Kugeln. Weiß, Pupille, Glanz, Lider und Tuschelinie malt der Grafikchip selbst.
import { THREE, INK } from './kit.js';

const kugel = new THREE.SphereGeometry(1, 22, 16);
const prog = {
  vertexShader: `attribute vec4 aAuge; attribute float aSeite; uniform float uPlatt; varying vec3 vN, vNv, vV; varying float vS;
    void main() { vN = position; vS = aSeite; vec3 p = aAuge.xyz + position * aAuge.w * vec3(1.0, uPlatt, 1.0);
      vec4 mv = modelViewMatrix * vec4(p, 1.0); vV = -mv.xyz; vNv = normalMatrix * position; gl_Position = projectionMatrix * mv; }`,
  // e = Stelle auf dem Auge, von vorne gesehen (x nach rechts, y nach oben). uLid: Lid zu (0 bis 1), Schräge (böse > 0), fröhlich (0 bis 1), Größe der Pupille
  fragmentShader: `uniform vec2 uBlick; uniform vec4 uLid; uniform vec3 uFarbe, uWeiss, uTinte; uniform float uSchlitz; varying vec3 vN, vNv, vV; varying float vS;
    float an(float d) { return smoothstep(-0.7, 0.7, d / max(fwidth(d), 1e-4)); }   // weiche Kante, genau ein Bildpunkt breit
    void main() {
      vec3 n = normalize(vN); vec2 e = vec2(n.x, dot(n, vec3(0.0, 0.66, -0.751))); float f = dot(normalize(vNv), normalize(vV)), px = max(fwidth(e.x), 0.002);
      vec2 c = uBlick * 0.4, q = e - c; if (uSchlitz > 0.5) q.x *= 2.6;
      vec3 col = uWeiss * mix(0.8, 1.0, smoothstep(0.75, 0.1, e.y));
      col = mix(col, uTinte, an(uLid.w - length(q)));
      col = mix(col, vec3(1.0), an(0.17 - length(e - c - vec2(-0.17, 0.2)))); col = mix(col, vec3(0.85), an(0.075 - length(e - c - vec2(0.19, -0.19))));
      float zu = 0.22 * e.x * e.x - 0.34, bogen = 0.3 - 0.75 * e.x * e.x;   // geschlossen: Linie wie eine Schale, fröhlich: Linie wie ein Bogen
      float oben = min(mix(1.3 - 0.18 * e.x * e.x, zu, uLid.x) + uLid.y * e.x * vS * 0.75, mix(1.6, bogen, uLid.z)), unten = max(mix(-1.4, zu, smoothstep(0.7, 1.0, uLid.x)), mix(-1.6, bogen, uLid.z));
      float lid = max(e.y - oben, unten - e.y), dick = max(0.08 + 0.07 * uLid.z, 1.6 * px);
      vec3 haut = uFarbe * (0.72 + 0.42 * step(0.15, dot(n, vec3(-0.45, 0.8, 0.4))));
      col = mix(col, haut, an(lid)); col = mix(col, uTinte, an(dick - abs(lid)));
      col = mix(col, uTinte, an(clamp(sqrt(4.2 * px), 0.24, 0.62) - f));   // Kontur ringsum
      gl_FragColor = vec4(col, 1.0);
      #include <colorspace_fragment>
    }` };

// liste: [x, y, z, Radius, Seite] je Auge, für ein Loch mit Radius 1 (Norden = −z = oben im Bild)
export function augenBauen(liste, { weiss = '#ffffff', farbe = '#2fd3b9', schlitz = false, pupille = 0.5 } = {}) {
  const n = kugel.attributes.position.count, pos = new Float32Array(n * 3 * liste.length), auge = new Float32Array(n * 4 * liste.length), seite = new Float32Array(n * liste.length), idx = [];
  liste.forEach(([x, y, z, r, s], i) => { pos.set(kugel.attributes.position.array, i * n * 3); for (let k = 0; k < n; k++) { auge.set([x, y, z, r], (i * n + k) * 4); seite[i * n + k] = s; } for (const j of kugel.index.array) idx.push(j + i * n); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aAuge', new THREE.BufferAttribute(auge, 4)); g.setAttribute('aSeite', new THREE.BufferAttribute(seite, 1)); g.setIndex(idx);
  const u = { uBlick: { value: new THREE.Vector2() }, uLid: { value: new THREE.Vector4(0, 0, 0, pupille) }, uPlatt: { value: 1 }, uSchlitz: { value: schlitz ? 1 : 0 },
    uFarbe: { value: new THREE.Color(farbe) }, uWeiss: { value: new THREE.Color(weiss) }, uTinte: { value: new THREE.Color(INK) } };
  const mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ ...prog, uniforms: u })); mesh.frustumCulled = false;
  return { mesh, u, pupille, blinzelT: 1 + Math.random() * 3, zuckT: 0, zx: 0, zy: 0, weg() { g.dispose(); mesh.material.dispose(); } };
}

const zieh = (a, b, k) => a + (b - a) * k;
// Pro Bild: wohin schauen, wie weit sind die Augen offen? h.blick = { x, z, art } setzt main.js: art 'angst' (größeres Loch), 'gier' (kleineres Loch), 'futter' oder leer
export function augenLeben(A, h, dt) {
  const u = A.u, b = h.blick || {}, L = u.uLid.value, B = u.uBlick.value, angst = b.art === 'angst', nagt = h.nagt > 0 && !angst && !!h.nagO, gier = b.art === 'gier' || nagt; let zx = 0, zy = -0.25;
  if (h.mundT > 0) zy = -1;   // schaut dem Bissen nach
  else if (h.fang || nagt) { const p = (h.fang ? h.fang.o : h.nagO).g.position, dx = p.x - h.x, dy = h.z - p.z, l = Math.hypot(dx, dy) || 1; zx = dx / l; zy = dy / l; }
  else if (b.art) { const dx = b.x - h.x, dy = -(b.z - h.z), l = Math.hypot(dx, dy) || 1, k = Math.min(1, l / (h.rShow * 1.1)); zx = dx / l * k; zy = dy / l * k; }
  else if (h.fahrt > 0.15) { zx = h.fx; zy = -h.fz; }
  else { if ((A.zuckT -= dt) < 0) { A.zuckT = 0.6 + Math.random() * 1.8; const a = Math.random() * 6.283, r = Math.random() < 0.3 ? 0.2 : 0.9; A.zx = Math.cos(a) * r; A.zy = Math.sin(a) * r; } zx = A.zx; zy = A.zy; }   // steht still: sieht sich um
  if (angst) { zx += (Math.random() - 0.5) * 0.18; zy += (Math.random() - 0.5) * 0.18; }
  const k = Math.min(1, dt * 14); B.x = zieh(B.x, zx, k); B.y = zieh(B.y, zy, k);
  A.blinzelT -= dt; if (A.blinzelT < -0.16) A.blinzelT = angst ? 4 : 1.8 + Math.random() * 3.4;
  const zu = A.blinzelT < 0 ? 1 - Math.abs(A.blinzelT + 0.08) / 0.08 : 0, froh = h.froh > 0 ? 1 : 0;
  const lid = Math.max(zu, froh ? 0 : h.mundT > 0 ? 0.3 : angst ? 0 : h.schlapp > 0 ? 0.55 : gier ? 0.34 : 0.16 + (h.ruheT > 4 ? 0.3 : 0));
  L.x = zu > 0 ? lid : zieh(L.x, lid, Math.min(1, dt * 12)); L.y = zieh(L.y, gier ? 0.85 : angst ? -0.4 : 0, Math.min(1, dt * 9)); L.z = zieh(L.z, froh, Math.min(1, dt * 14));
  L.w = zieh(L.w, A.pupille * (angst ? 0.62 : gier || b.art === 'futter' ? 1.16 : 1), Math.min(1, dt * 10));
}
