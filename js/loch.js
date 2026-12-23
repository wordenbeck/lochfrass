// Lochfrass! – So sieht ein Loch aus: Schacht mit Erdschichten, bunter Rand, Leuchten, Avatar
import { THREE, scene, NO_OUTLINE, canvasTex, INK } from './kit.js';
import { makeDeco } from './avatars.js';

export const TIEF = 2.3;   // so viele Loch-Radien tief kann man hineinschauen, darunter ist es schwarz

// ================= Erdschichten =================
// Ein Bild für ein Drittel des Schachts: oben die Oberfläche, darunter Schichten mit Steinen und Fundstücken.
// e = { rand: Farbe der Kante, schichten: [Farbe, …] von oben nach unten, stein: [Farben], fund: 'wurzel' | 'muschel' | 'gemuese' | 'muenze' | 'kristall' }
const ERDE = { rand: '#4fae35', schichten: ['#8d5a33', '#a96c3c', '#7d6a5e', '#5a5260'], stein: ['#c9b79c', '#a39a90', '#8b8894'], fund: 'wurzel' };
function erdBild(e) {
  return canvasTex(512, (x, s) => {
    const rnd = (a, b) => a + Math.random() * (b - a), wrapX = fn => { for (const o of [-s, 0, s]) { x.save(); x.translate(o, 0); fn(); x.restore(); } };
    const n = e.schichten.length, tops = [0.055, 0.25, 0.5, 0.74, 0.9];
    x.fillStyle = e.schichten[0]; x.fillRect(0, 0, s, s);
    const welle = (y, a, f, ph) => px => y * s + Math.sin(px / s * 6.2832 * f + ph) * a + Math.sin(px / s * 6.2832 * (f + 2) + ph * 2) * a * 0.5;
    for (let i = 1; i < n; i++) {   // Schichten mit welliger Grenze und Tuschelinie
      const w = welle(tops[i], 9, 2, i * 1.7); x.fillStyle = e.schichten[i]; x.beginPath(); x.moveTo(0, s); for (let px = 0; px <= s; px += 8) x.lineTo(px, w(px)); x.lineTo(s, s); x.fill();
      x.strokeStyle = INK; x.lineWidth = 5; x.globalAlpha = 0.55; x.beginPath(); for (let px = 0; px <= s; px += 8) px ? x.lineTo(px, w(px)) : x.moveTo(px, w(px)); x.stroke(); x.globalAlpha = 1;
    }
    for (let i = 0; i < 90; i++) { x.fillStyle = i % 2 ? 'rgba(0,0,0,.13)' : 'rgba(255,255,255,.12)'; x.beginPath(); x.ellipse(rnd(0, s), rnd(30, s), rnd(3, 9), rnd(2, 5), 0, 0, 6.3); x.fill(); }   // Krümel
    for (let i = 0; i < 17; i++) {   // Steine mit Licht und Kontur
      const px = rnd(0, s), py = rnd(0.12, 0.92) * s, r = rnd(9, 26), ry = r * rnd(0.6, 0.85), c = e.stein[i % e.stein.length], a = rnd(-0.4, 0.4);
      wrapX(() => { x.beginPath(); x.ellipse(px, py, r, ry, a, 0, 6.3); x.fillStyle = c; x.fill(); x.lineWidth = 5; x.strokeStyle = INK; x.stroke();
        x.fillStyle = 'rgba(255,255,255,.4)'; x.beginPath(); x.ellipse(px - r * 0.25, py - ry * 0.35, r * 0.42, ry * 0.24, a, 0, 6.3); x.fill(); });
    }
    FUND[e.fund]?.(x, s, rnd, wrapX);
    // Oberkante: Grasnarbe oder Sandkante, die unregelmäßig herunterhängt
    const zack = []; for (let px = 0; px <= s; px += 16) zack.push([px, px === s ? 0 : rnd(16, 40)]); zack[zack.length - 1][1] = zack[0][1];
    x.fillStyle = e.rand; x.beginPath(); x.moveTo(0, 0); for (const [px, py] of zack) x.lineTo(px, py); x.lineTo(s, 0); x.fill();
    x.strokeStyle = INK; x.lineWidth = 5; x.lineJoin = 'round'; x.beginPath(); zack.forEach(([px, py], i) => i ? x.lineTo(px, py) : x.moveTo(px, py)); x.stroke();
  });
}
const strich = (x, w, c, pts) => { x.strokeStyle = c; x.lineWidth = w; x.lineCap = x.lineJoin = 'round'; x.beginPath(); pts.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.stroke(); };
const FUND = {
  wurzel(x, s, rnd, wrapX) {   // Wurzeln, ein Rohr, ein Knochen
    for (let i = 0; i < 6; i++) { const px = i * s / 6 + rnd(0, 50); let a = px, b = 22; const pts = [[a, b]]; for (let k = 0; k < 6; k++) { a += rnd(-14, 14); b += rnd(9, 17); pts.push([a, b]); }
      wrapX(() => { strich(x, 9, INK, pts); strich(x, 5, '#c99b62', pts); }); }
    wrapX(() => { x.fillStyle = INK; x.beginPath(); x.arc(110, 205, 31, 0, 6.3); x.fill(); x.fillStyle = '#8fa0b8'; x.beginPath(); x.arc(110, 205, 26, 0, 6.3); x.fill(); x.fillStyle = '#232a3a'; x.beginPath(); x.arc(110, 205, 17, 0, 6.3); x.fill(); });
    knochen(x, 370, 320, 0.4);
  },
  muschel(x, s, rnd, wrapX) {   // Muscheln und ein Seestern
    for (const [px, py, c] of [[90, 120, '#ffb3a1'], [300, 90, '#ffe3b0'], [420, 230, '#ff9fb7'], [190, 290, '#fff3df']]) wrapX(() => { x.fillStyle = c; x.strokeStyle = INK; x.lineWidth = 5;
      x.beginPath(); x.arc(px, py, 24, Math.PI, 0); x.lineTo(px + 6, py + 14); x.lineTo(px - 6, py + 14); x.closePath(); x.fill(); x.stroke(); x.lineWidth = 3; for (const a of [-0.6, 0, 0.6]) strich(x, 3, INK, [[px, py + 10], [px + Math.sin(a) * 20, py - Math.cos(a) * 18]]); });
    knochen(x, 380, 350, -0.3);
  },
  gemuese(x, s, rnd, wrapX) {   // Karotten und Kartoffeln
    for (const px of [60, 210, 340, 460]) wrapX(() => { x.fillStyle = '#ff8a3d'; x.strokeStyle = INK; x.lineWidth = 5; x.beginPath(); x.moveTo(px - 13, 34); x.lineTo(px + 13, 34); x.lineTo(px + rnd(-3, 3), 34 + 78); x.closePath(); x.fill(); x.stroke();
      strich(x, 3, '#c85a1a', [[px - 7, 52], [px + 2, 53]]); strich(x, 3, '#c85a1a', [[px - 2, 72], [px + 6, 71]]); });
    for (const [px, py] of [[130, 170], [280, 200], [410, 160]]) wrapX(() => { x.fillStyle = '#d9b06a'; x.strokeStyle = INK; x.lineWidth = 5; x.beginPath(); x.ellipse(px, py, 25, 18, 0.3, 0, 6.3); x.fill(); x.stroke(); });
    knochen(x, 250, 350, 0.2);
  },
  muenze(x, s, rnd, wrapX) {   // verlorene Münzen und ein Rohr
    for (const [px, py] of [[70, 110], [230, 80], [330, 170], [450, 120], [150, 240]]) wrapX(() => { x.fillStyle = '#ffd23f'; x.strokeStyle = INK; x.lineWidth = 5; x.beginPath(); x.arc(px, py, 15, 0, 6.3); x.fill(); x.stroke(); x.fillStyle = '#e0a400'; x.beginPath(); x.arc(px, py, 7, 0, 6.3); x.fill(); });
    wrapX(() => { x.fillStyle = INK; x.beginPath(); x.arc(390, 300, 34, 0, 6.3); x.fill(); x.fillStyle = '#d98c45'; x.beginPath(); x.arc(390, 300, 28, 0, 6.3); x.fill(); x.fillStyle = '#232a3a'; x.beginPath(); x.arc(390, 300, 18, 0, 6.3); x.fill(); });
  },
  kristall(x, s, rnd, wrapX) {   // leuchtende Kristalle im Mondgestein
    for (const [px, py, c, a] of [[80, 150, '#7fe3ff', -0.3], [240, 110, '#c79bff', 0.3], [350, 230, '#7fe3ff', 0.1], [450, 330, '#ff9fe0', -0.2], [160, 330, '#8ef0b0', 0.35]]) for (const o of [-14, 0, 13]) wrapX(() => {
      x.save(); x.translate(px + o, py); x.rotate(a + o * 0.025); x.fillStyle = c; x.strokeStyle = INK; x.lineWidth = 5; const h = o ? 30 : 46; x.beginPath(); x.moveTo(-8, 8); x.lineTo(-8, -h * 0.6); x.lineTo(0, -h); x.lineTo(8, -h * 0.6); x.lineTo(8, 8); x.closePath(); x.fill(); x.stroke(); x.restore(); });
  },
};
function knochen(x, px, py, a) { x.save(); x.translate(px, py); x.rotate(a); for (const [c, w] of [[INK, 5], ['#fff6e2', 0]]) { x.fillStyle = c; x.fillRect(-30 - w, -7 - w, 60 + 2 * w, 14 + 2 * w); for (const [i, j] of [[-32, -8], [-32, 8], [32, -8], [32, 8]]) { x.beginPath(); x.arc(i, j, 10 + w, 0, 6.3); x.fill(); } } x.restore(); }

// ================= Bauteile eines Lochs =================
const maskMat = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, stencilWrite: true, stencilRef: 1,
  stencilFunc: THREE.AlwaysStencilFunc, stencilZPass: THREE.ReplaceStencilOp });
const circleGeo = new THREE.CircleGeometry(1, 72);
const wellGeo = new THREE.CylinderGeometry(1, 1, 30, 72, 1, true).translate(0, -15, 0);
const blackMat = new THREE.MeshBasicMaterial({ color: 0x05060c, fog: false });
const RING = new THREE.RingGeometry(0.985, 1.16, 120, 9), GLOW = new THREE.RingGeometry(1.15, 1.55, 96, 1);
let erde = null;
const wellProg = {
  vertexShader: 'varying vec3 vP; varying vec2 vU; void main() { vP = position; vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  // Die Sonne scheint schräg hinein: Sie trifft die gegenüberliegende Wand, der Lochrand wirft einen runden Schatten
  fragmentShader: `uniform sampler2D uErde; uniform float uR; varying vec3 vP; varying vec2 vU;
    void main() {
      float t = -vP.y / uR, sonne = dot(normalize(vP.xz), vec2(-0.814, -0.581));
      vec3 c = texture2D(uErde, vec2(vU.x * 3.0, 1.0 - min(t / ${TIEF.toFixed(2)}, 0.995))).rgb;
      c *= mix(0.42, 1.02, smoothstep(-0.05, 0.05, sonne * 1.55 - t)) * mix(0.62, 1.0, smoothstep(0.0, 0.14, t));
      gl_FragColor = vec4(c * pow(clamp(1.0 - t / ${TIEF.toFixed(2)}, 0.0, 1.0), 1.3), 1.0);
      #include <colorspace_fragment>
    }` };

export function skinColor(s, t) {
  if (s.rainbow) return new THREE.Color().setHSL(t, 0.85, 0.55);
  const c = s.cols; if (c.length === 1) return new THREE.Color(c[0]);
  const f = t * c.length, i = Math.floor(f) % c.length;
  return new THREE.Color(c[i]).lerp(new THREE.Color(c[(i + 1) % c.length]), f - Math.floor(f));
}
export function skinCss(s) {
  if (s.rainbow) return 'conic-gradient(#ff4d4d,#ffd23f,#5ccf3f,#2fd3e0,#4f8bff,#c86bff,#ff4d4d)';
  return s.cols.length === 1 ? s.cols[0] : `conic-gradient(${[...s.cols, s.cols[0]].join(',')})`;
}
// Rand wie ein runder Schwimmreifen: dunkle Kontur innen und außen, dazwischen Schatten, Farbe und ein Lichtstreifen
const WULST = [[0.0, 0.1], [0.12, 0.1], [0.16, 0.62], [0.36, 0.85], [0.55, 1.0], [0.68, 1.35], [0.78, 1.05], [0.86, 0.85], [0.89, 0.1], [1.01, 0.1]];
function paintRim(h) {
  const s = h.skin, rg = RING.clone(), pos = rg.attributes.position, col = new Float32Array(pos.count * 3), ink = new THREE.Color(INK), n = 9;
  for (let i = 0; i < pos.count; i++) {
    const j = Math.floor(i / 121), [q, k] = WULST[Math.min(n, j)], a = Math.atan2(pos.getY(i), pos.getX(i)), r = 0.985 + 0.175 * Math.min(1, q), c = skinColor(s, (a / 6.28319 + 1) % 1);
    pos.setXY(i, Math.cos(a) * r, Math.sin(a) * r);
    if (k < 0.2) col.set([ink.r, ink.g, ink.b], i * 3); else { const w = Math.max(0, k - 1) * 1.3; col.set([Math.min(1, c.r * k + w * 0.6), Math.min(1, c.g * k + w * 0.6), Math.min(1, c.b * k + w * 0.6)], i * 3); }
  }
  rg.setAttribute('color', new THREE.BufferAttribute(col, 3));
  if (h.rim.geometry !== RING) h.rim.geometry.dispose(); h.rim.geometry = rg;
  const gg = GLOW.clone(), gp = gg.attributes.position, gc = new Float32Array(gp.count * 4);
  for (let i = 0; i < gp.count; i++) {
    const x = gp.getX(i), y = gp.getY(i), r = Math.hypot(x, y), c = skinColor(s, (Math.atan2(y, x) / 6.28319 + 1) % 1);
    gc.set([c.r, c.g, c.b, r < 1.2 ? 0.55 : 0], i * 4);
  }
  gg.setAttribute('color', new THREE.BufferAttribute(gc, 4));
  if (h.glow.geometry !== GLOW) h.glow.geometry.dispose(); h.glow.geometry = gg;
}
// Aussehen setzen: Farbe oder Avatar (mit Gesicht, Zähnen …)
export function setLook(h, look) {
  h.skin = look; paintRim(h);
  if (h.deco) { h.decoGrp.remove(h.deco.g); h.deco = null; }
  if (look.avatar) { h.deco = makeDeco(look); h.decoGrp.add(h.deco.g); }
}
// Alles, was von einem Loch zu sehen ist
export function lochBauen(ENV) {
  erde = erde || erdBild({ ...ERDE, ...ENV.erde });
  const grp = new THREE.Group(), flach = m => { m.rotation.x = -Math.PI / 2; return m; };
  const mask = flach(new THREE.Mesh(circleGeo, maskMat)); mask.position.y = 0.05; mask.renderOrder = -10;
  const wellMat = new THREE.ShaderMaterial({ ...wellProg, side: THREE.BackSide, uniforms: { uErde: { value: erde }, uR: { value: 1 } } });
  const well = new THREE.Mesh(wellGeo, wellMat), bottom = flach(new THREE.Mesh(circleGeo, blackMat)); bottom.position.y = -30;
  const rim = flach(new THREE.Mesh(RING, new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }))); rim.position.y = 0.07;
  const glow = flach(new THREE.Mesh(GLOW, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, toneMapped: false }))); glow.position.y = 0.06;
  grp.add(mask, well, bottom, rim, glow); scene.add(grp);
  const decoGrp = new THREE.Group(); scene.add(decoGrp);
  return { grp, rim, glow, wellMat, decoGrp, deco: null };
}
export function lochWeg(h) { scene.remove(h.grp, h.decoGrp); h.wellMat.dispose(); h.rim.geometry.dispose(); h.glow.geometry.dispose(); }
// Pro Bild: Platz, Größe, Pulsieren
export function lochZeigen(h, dt, now) {
  h.grp.position.set(h.x, 0, h.z); h.grp.scale.set(h.rShow, 1, h.rShow); h.wellMat.uniforms.uR.value = h.rShow;
  if (h.skin.spin) { h.rim.rotation.z += dt * h.skin.spin; h.glow.rotation.z = h.rim.rotation.z; }
  h.pulse = Math.max(0, h.pulse - dt * 3);   // Rand pulst kurz beim Schlucken
  const ps = 1 + 0.12 * h.pulse, gs = ps * (1 + 0.12 * h.pulse);
  h.rim.scale.set(ps, ps, 1); h.glow.scale.set(gs, gs, 1);
  h.glow.material.opacity = h.skin.pulse ? 0.55 + 0.45 * Math.sin(now / 180) : 1;
  if (h.deco) { h.decoGrp.visible = h.alive; h.decoGrp.position.set(h.x, 0, h.z); h.decoGrp.scale.setScalar(h.rShow * ps); h.deco.anim(now / 1000, dt, h); }
}
