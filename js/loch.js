// Lochfrass! – So sieht ein Loch aus und so lebt es: Schacht mit Erdschichten, Lippe aus Gummi, Leuchten, Gesicht
import { THREE, scene, canvasTex, INK, U, clamp } from './kit.js';
import { makeDeco } from './avatars.js';
import { augenBauen, augenLeben } from './gesicht.js';
import { FORM, LIPPE, SCHEIN, lippenProg, scheinProg, zaehneBauen, MILCHZAEHNE, zungeBauen, mundNeu, mundLeben, mundVoll } from './mund.js';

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

// ================= Form: ein elastischer Ring =================
// Der Rand ist wie ein Gummiring. Er atmet, streckt sich beim Fahren, reckt sich nach Futter und schwabbelt nach jedem Bissen.
// Beschrieben wird er durch Wellen: 0 = größer und kleiner, 1 = verschoben, 2 = oval, 3 bis 5 = immer feinere Zacken. Jede Welle ist eine gedämpfte Feder.
// Die Physik rechnet immer mit dem runden Loch, gewackelt wird nur im Bild.
const TEMPO = [13, 12, 11, 15, 19, 23], ZAEH = [0.3, 0.5, 0.24, 0.2, 0.18, 0.18], BEULE = [0.18, 0.27, 0.23, 0.17, 0.1, 0.05];
const neueForm = () => ({ a: new Float32Array(12), v: new Float32Array(12), z: new Float32Array(12) });
function beule(z, x, y, s) {   // Ausbuchtung in Richtung (x, y), s = Höhe an der Spitze
  let cx = 1, cy = 0; for (let k = 0; k < 6; k++) { z[2 * k] += BEULE[k] * s * cx; z[2 * k + 1] += BEULE[k] * s * cy; const t = cx * x - cy * y; cy = cx * y + cy * x; cx = t; }
}
// Kleine Löcher sieht man nur wenige Millimeter groß: Sie bewegen sich deutlicher, große wuchtiger und langsamer
const staerke = h => 1 + 1.3 / (1 + h.rShow);
function formen(h, dt, t) {
  const F = h.form, { a, v, z } = F, S = staerke(h), lahm = Math.pow(Math.max(0.6, h.rShow), -0.3) * 0.95, fx = h.fx, fz = h.fz, c2 = fx * fx - fz * fz, s2 = 2 * fx * fz, fa = h.fahrt;
  const matt = h.schlapp > 0, muede = matt ? 3.4 : h.ruheT > 2 ? 1.7 : 1; z.fill(0);   // matt: Nach einer Jagd ohne Beute schnauft es
  z[0] = 0.014 * S * muede * Math.sin(t * (matt ? 9 : 2.3) + h.idx); z[4] = 0.012 * S * Math.cos(t * 0.9 + h.idx); z[5] = 0.012 * S * Math.sin(t * 1.1); z[6] = 0.009 * S * Math.cos(t * 1.3); z[7] = 0.009 * S * Math.sin(t * 1.6 + h.idx);   // atmen
  z[4] += 0.05 * S * fa * c2; z[5] += 0.05 * S * fa * s2; z[6] -= 0.02 * S * fa * (fx * c2 - fz * s2); z[7] -= 0.02 * S * fa * (fz * c2 + fx * s2);   // beim Fahren länglich, hinten spitzer
  if (h.nagt > 0 && h.nagO) { const p = h.nagO.g.position, dx = p.x - h.x, dz = p.z - h.z, l = Math.hypot(dx, dz) || 1; beule(z, dx / l, dz / l, 0.12 * S); }   // stemmt sich gegen das, was noch zu groß ist
  else if (h.blick) { const b = h.blick, dx = b.x - h.x, dz = b.z - h.z, l = Math.hypot(dx, dz) || 1;
    if (b.art === 'futter' && h.mundT <= 0) beule(z, dx / l, dz / l, 0.13 * S * clamp(1 - (l - h.rShow) / (h.rShow * 0.8 + 0.9), 0, 1));   // reckt sich nach dem nächsten Bissen
    else if (b.art === 'weit') beule(z, dx / l, dz / l, 0.05 * S);   // wittert etwas weiter weg
    else if (b.art === 'gier') beule(z, dx / l, dz / l, 0.09 * S);
    else if (b.art === 'angst') { z[0] -= 0.05; beule(z, -dx / l, -dz / l, 0.06 * S); v[8] += (Math.random() - 0.5) * 60 * dt; v[9] += (Math.random() - 0.5) * 60 * dt; } }   // duckt sich weg und zittert
  const n = Math.max(1, Math.ceil(dt / 0.017)), d = dt / n;
  for (let q = 0; q < n; q++) for (let i = 0; i < 12; i++) { const w = TEMPO[i >> 1] * lahm; v[i] += ((z[i] - a[i]) * w * w - 2 * ZAEH[i >> 1] * w * v[i]) * d; a[i] += v[i] * d; }
  // So weit darf der Rand höchstens von der echten Größe abweichen: Was neben dem Loch steht, fällt sonst scheinbar grundlos hinein
  const max = 0.25 + 0.1 / (0.4 + h.rShow); let sum = 0; for (let i = 2; i < 12; i++) sum += Math.abs(a[i]); const k = sum > max ? max / sum : 1;
  h.uM.value[0].set(clamp(a[0], -0.08, 0.14), 0); for (let i = 1; i < 6; i++) h.uM.value[i].set(a[2 * i] * k, a[2 * i + 1] * k);
}
// So weit steht der Rand in Richtung (x, z) gerade außen
function randBei(h, x, z) { let cx = x, cy = z, f = 1 + h.uM.value[0].x; for (let k = 1; k < 6; k++) { const m = h.uM.value[k]; f += m.x * cx + m.y * cy; const t = cx * x - cy * z; cy = cx * z + cy * x; cx = t; } return f; }
// Etwas rutscht hinein: Der Rand gibt an der Stelle nach, im Schacht läuft der Bissen als Beule nach unten. q = Größe im Vergleich zum Loch (0 bis 1)
export function lochBeisst(h, x, z, q) {
  const l = Math.hypot(x, z) || 1, S = staerke(h); beule(h.form.v, x / l, z / l, (0.6 + 2.6 * q) * S); h.form.v[0] += 0.5 * q * S;
  if (q > h.schluckS * 0.5 || h.schluckT > 0.7) { h.schluckT = 0; h.schluckS = 0.1 + 0.32 * q; } if (q > 0.3) h.mundT = 0.12 + 0.16 * q;
  h.mund.rein = Math.max(h.mund.rein, 0.1 + 0.2 * q);
}
// Unten angekommen: Der Rand zieht sich zusammen und federt nach, es schluckt
export function lochSchluckt(h, q) { h.form.v[0] -= (0.7 + 2.4 * q) * staerke(h) * 0.5; if (q > 0.75) h.froh = Math.max(h.froh, 0.55); }
export const lochKaut = (h, q, o) => mundVoll(h.mund, q, o);   // hinter den Lippen verschwunden: jetzt wird gekaut (mund.js)
// Von einem größeren Loch geschluckt: Es wird zur Mitte gezogen, hüpft erschrocken hoch und purzelt hinein. Vom Schacht bleibt nur eine dunkle Mitte, sonst ist es ein Gummiring mit Gesicht.
const OPFER = 0.7;   // so lange dauert das (Sekunden)
export function lochOpfer(h, a) {
  h.opfer = { a, t: 0, x: h.x - a.x, z: h.z - a.z, r: h.rShow }; h.mask.visible = h.well.visible = h.glow.visible = false; h.bottom.position.y = -0.03; h.bottom.scale.setScalar(1.02); h.grp.visible = true;
  const m = a.mund; m.rein = Math.max(m.rein, OPFER * 0.85); m.ruelpsWann = 0; mundVoll(m, 1, { klang: '', krume: [0, 0.5, 0.8].map(t => skinColor(h.skin, t)) });
}
export function lochOpferWeg(h) { if (!h.opfer) return; h.opfer = null; h.mask.visible = h.well.visible = h.glow.visible = true; h.bottom.scale.setScalar(1.6); h.grp.visible = false; h.grp.rotation.set(0, 0, 0); h.decoGrp.rotation.set(0, 0, 0); }
function opferZeigen(h, dt, now) {
  const f = h.opfer, a = f.a, R = a.rShow, u = (f.t += dt) / OPFER; if (u >= 1) { lochOpferWeg(h); h.decoGrp.visible = false; if (a.alive) lochSchluckt(a, 1); return; }
  const k = Math.min(1, u * 1.8), e = k * k * (3 - 2 * k), fall = Math.max(0, (u - 0.32) / 0.68), r = f.r * (1 - 0.3 * fall), kipp = Math.min(1, u * 1.6) * 0.75 + fall * 0.5;
  for (const g of [h.grp, h.decoGrp]) { g.visible = true; g.position.set(a.x + f.x * (1 - e), Math.sin(Math.min(1, u / 0.5) * 3.1416) * f.r * 0.55 + 0.1 - fall * fall * (R * 1.7 + f.r), a.z + f.z * (1 - e)); g.rotation.set(kipp, 0, Math.sin(u * 14) * 0.25); }
  h.grp.scale.set(r, 1, r); h.decoGrp.scale.setScalar(r); h.uR.value = r; h.uMund.value.set(0, 0, -0.9, 0.12 + 0.1 * Math.sin(now / 26)); h.uBacke.value.set(0, 0);
  h.blick = { x: h.x + 0.01, z: h.z + 9, art: 'angst', q: 1 }; h.froh = h.mundT = 0; if (h.deco) h.deco.anim(now / 1000, dt, h); if (h.augen) augenLeben(h.augen, h, dt);
}
// Neue Stufe: Es ploppt auf und schwabbelt rundherum
export function lochWaechst(h) { const v = h.form.v, S = staerke(h); v[0] += 2.6 * S; for (let i = 4; i < 12; i++) v[i] += (Math.random() < 0.5 ? -1 : 1) * (0.7 + Math.random() * 0.8) * S; h.froh = 1.2; }

// ================= Bauteile eines Lochs =================
const circleGeo = new THREE.CircleGeometry(1, 96), wellGeo = new THREE.CylinderGeometry(1, 1, 1, 96, 18, true).translate(0, -0.5, 0);
const blackMat = new THREE.MeshBasicMaterial({ color: 0x05060c, fog: false });
let erde = null;
// Öffnung im Boden: Hier wird der Boden nicht gemalt. Sie reicht bis unter die Lippe, sonst würden Bordsteine quer über den Mund laufen
const maskProg = { vertexShader: FORM + `void main() { float r = length(position.xy); vec2 n = r > 0.0 ? vec2(position.x, -position.y) / r : vec2(1.0, 0.0), p = aussen(n) * r * 0.96;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p.x, -p.y, position.z, 1.0); }`, fragmentShader: 'void main() { gl_FragColor = vec4(1.0); }' };
const wellProg = {
  // t = Tiefe in Loch-Radien. Die Form vom Rand verläuft sich nach unten, der Bissen (uBiss: Tiefe, Stärke) wandert als Beule hinab, darüber schnürt sich der Schacht zusammen
  vertexShader: FORM + `uniform vec2 uBiss; varying vec3 vP; varying vec2 vU;
    void main() { float t = -position.y * ${(TIEF * 1.03).toFixed(3)}, a = t - uBiss.x; vec2 p = mix(position.xz, innen(normalize(position.xz)), exp(-t * 1.1));
      p *= 1.0 + uBiss.y * (exp(-a * a * 9.0) - 0.75 * exp(-(a + 0.62) * (a + 0.62) * 9.0) * smoothstep(0.0, 0.25, t));
      vP = vec3(position.x, t, position.z); vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(p.x, -t * uR, p.y, 1.0); }`,
  // Die Sonne scheint schräg hinein: Sie trifft die gegenüberliegende Wand, der Lochrand wirft einen runden Schatten
  fragmentShader: `uniform sampler2D uErde; uniform vec2 uBiss; varying vec3 vP; varying vec2 vU;
    void main() {
      float t = vP.y, sonne = dot(normalize(vP.xz), vec2(-0.814, -0.581)), a = t - uBiss.x;
      vec3 c = texture2D(uErde, vec2(vU.x * 3.0, 1.0 - min(t / ${TIEF.toFixed(2)}, 0.995))).rgb;
      c *= mix(0.42, 1.02, smoothstep(-0.05, 0.05, sonne * 1.55 - t)) * mix(0.62, 1.0, smoothstep(0.0, 0.14, t)) * (1.0 + uBiss.y * 1.6 * exp(-a * a * 9.0));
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
// Farben einmal rund um die Lippe als schmales Bild. Drehen sich die Farben, wandert nur der Ausschnitt.
const FARBEN = new Map();
function farbBild(s) {
  const key = s.rainbow ? 'regenbogen' : s.cols.join(); let t = FARBEN.get(key); if (t) return t;
  const n = 64, d = new Uint8Array(n * 4); for (let i = 0; i < n; i++) { const c = skinColor(s, (i + 0.5) / n).getHex(); d.set([c >> 16 & 255, c >> 8 & 255, c & 255, 255], i * 4); }
  t = new THREE.DataTexture(d, n, 1, THREE.RGBAFormat); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; FARBEN.set(key, t); return t;
}
// Aussehen setzen: Farbe (mit Augen auf dem Rand) oder Avatar (mit eigenem Gesicht, eigenen Zähnen …)
export function setLook(h, look) {
  h.skin = look; h.uFarben.value = farbBild(look); h.spin = 0;
  if (h.deco) { h.decoGrp.remove(h.deco.g); h.deco = null; } if (h.augen) { h.augen.weg(); h.augen.mesh.removeFromParent(); h.augen = null; }
  for (const k of ['zaehne', 'zunge']) if (h[k]) { h[k].removeFromParent(); h[k].material.dispose(); if (k === 'zaehne') h[k].geometry.dispose(); h[k] = null; }
  if (look.avatar) { h.deco = makeDeco(look); h.decoGrp.add(h.deco.g); h.augen = h.deco.augen || null; if (h.augen) h.deco.g.add(h.augen.mesh); }
  else { h.augen = augenBauen([[-0.36, 0.17, 0, 0.27, -1], [0.36, 0.17, 0, 0.27, 1]], { farbe: look.cols?.[0] || '#5ccf3f' }); h.decoGrp.add(h.augen.mesh); }
  const g = look.gebiss || {}; h.hatMund = g.mund !== false; h.mund = mundNeu(); h.mund.frosch = !!g.frosch; h.uMund.value.set(0, 0, 0.55, 0); h.uBacke.value.set(0, 0); h.uSaege.value = h.uWeg.value = 0;
  if (g.zaehne !== null) { h.zaehne = zaehneBauen(g.zaehne || MILCHZAEHNE, h.U, g.farbe); h.grp.add(h.zaehne); }
  if (h.hatMund && g.zunge !== null) { h.zunge = zungeBauen(h.U, g.zunge); h.grp.add(h.zunge); }
}
// Alles, was von einem Loch zu sehen ist
const LEBEN = () => ({ fx: 0, fz: 0, fahrt: 0, lx: null, lz: 0, ruheT: 0, blick: null, froh: 0, mundT: 0, schluckT: 9, schluckS: 0, schlapp: 0, mund: mundNeu() });
export function lochBauen(ENV) {
  erde = erde || erdBild({ ...ERDE, ...ENV.erde });
  const grp = new THREE.Group(), flach = m => { m.rotation.x = -Math.PI / 2; m.frustumCulled = false; return m; }, V = (n, ...a) => ({ value: new THREE['Vector' + n](...a) }), Z = v => ({ value: v });
  const U1 = { uM: { value: Array.from({ length: 6 }, () => new THREE.Vector2()) }, uMund: V(4), uDick: Z(0.2), uR: Z(1), uBacke: V(2), uWeg: Z(0), uSaege: Z(0) };   // teilen sich alle Bauteile
  const uBiss = V(2, 9, 0), uFarben = Z(null), uSpin = Z(0), uKraft = Z(1), mat = (p, uniforms, o) => new THREE.ShaderMaterial({ ...p, uniforms: { ...U1, ...uniforms }, ...o });
  const mask = flach(new THREE.Mesh(circleGeo, mat(maskProg, {}, { colorWrite: false, depthWrite: false, stencilWrite: true, stencilRef: 1, stencilFunc: THREE.AlwaysStencilFunc, stencilZPass: THREE.ReplaceStencilOp }))); mask.position.y = 0.05; mask.renderOrder = -10;
  const well = new THREE.Mesh(wellGeo, mat(wellProg, { uErde: { value: erde }, uBiss }, { side: THREE.BackSide })), bottom = flach(new THREE.Mesh(circleGeo, blackMat)); well.position.y = 0.05; bottom.scale.setScalar(1.6);   // so hoch wie die Maske, sonst blitzt hinten der Himmel durch
  const rim = new THREE.Mesh(LIPPE, mat(lippenProg, { uFarben, uSpin, uHoch: Z(0.1), uPx: U.uPx, uTinte: { value: new THREE.Color(INK) } })); rim.position.y = 0.06;
  const glow = new THREE.Mesh(SCHEIN, mat(scheinProg, { uFarben, uSpin, uKraft }, { transparent: true, depthWrite: false, side: THREE.DoubleSide })); glow.position.y = 0.06;
  for (const m of [well, rim, glow]) m.frustumCulled = false;
  grp.add(mask, well, bottom, rim, glow); scene.add(grp);
  const decoGrp = new THREE.Group(); scene.add(decoGrp);
  return { grp, rim, glow, bottom, well, mask, U: U1, uM: U1.uM, uR: U1.uR, uMund: U1.uMund, uDick: U1.uDick, uWeg: U1.uWeg, uSaege: U1.uSaege, uBiss, uBacke: U1.uBacke, uFarben, uSpin, uKraft, spin: 0, decoGrp, deco: null, augen: null, zunge: null, zaehne: null, form: neueForm(), ...LEBEN() };
}
export function lochFrisch(h) { const frosch = h.mund.frosch; h.form = neueForm(); Object.assign(h, LEBEN()); h.mund.frosch = frosch; }   // neue Runde: alles ruhig
export function lochWeg(h) { scene.remove(h.grp, h.decoGrp); for (const m of [h.mask, h.well, h.rim, h.glow, h.zunge, h.zaehne]) m?.material.dispose(); h.zaehne?.geometry.dispose(); h.augen?.weg(); }
// Pro Bild: Platz, Größe, Form, Gesicht
export function lochZeigen(h, dt, now) {
  if (h.opfer) return opferZeigen(h, dt, now);
  const R = h.rShow, t = now / 1000;
  if (dt > 0) {   // wie schnell und wohin fährt es gerade?
    const vx = h.lx === null ? 0 : (h.x - h.lx) / dt, vz = h.lx === null ? 0 : (h.z - h.lz) / dt, v = Math.hypot(vx, vz), voll = 5 + 0.75 * R, k = Math.min(1, dt * 12); h.lx = h.x; h.lz = h.z;
    if (v < voll * 3) { h.fahrt += (Math.min(1, v / voll) - h.fahrt) * k; if (v > 0.3) { h.fx += (vx / v - h.fx) * k; h.fz += (vz / v - h.fz) * k; const l = Math.hypot(h.fx, h.fz) || 1; h.fx /= l; h.fz /= l; } }
    h.ruheT = v > 0.3 ? 0 : h.ruheT + dt; h.froh -= dt; h.mundT -= dt; h.schluckT += dt; formen(h, dt, t); if (h.hatMund) mundLeben(h, dt, t);
  }
  h.grp.position.set(h.x, 0, h.z); h.grp.scale.set(R, 1, R); h.uR.value = R; h.uDick.value = 0.18 + 0.09 / (0.5 + R); h.bottom.position.y = -TIEF * R;   // kleine Löcher haben dicke Kinderlippen
  h.uBiss.value.set(h.schluckT * 4.2 - 0.35, h.schluckS * clamp(1.4 - h.schluckT * 1.7, 0, 1));
  if (h.skin.spin) h.spin = (h.spin + dt * h.skin.spin / 6.28319) % 1; h.uSpin.value = h.spin;
  h.uKraft.value = h.skin.pulse ? 0.55 + 0.45 * Math.sin(now / 180) : 1;
  const m = h.uM.value, a0 = m[0].x, a2 = m[2].x; h.decoGrp.visible = h.alive && h.grp.visible; h.decoGrp.position.set(h.x + m[1].x * R, 0, h.z + m[1].y * R); h.decoGrp.scale.set(R * (1 + a0 + a2), R * (1 + a0), R * (1 + a0 - a2));
  if (h.deco) h.deco.anim(t, dt, h);
  else if (h.augen) {   // kleine Löcher haben große Kinderaugen
    const g = 1 + 0.55 / (1 + Math.max(0, R - 0.6) * 1.4), f = randBei(h, 0, -1); h.decoGrp.scale.setScalar(R); h.decoGrp.position.set(h.x, 0, h.z); h.augen.mesh.scale.setScalar(g); h.augen.mesh.position.set(0, 0.05 * h.mund.zu, -(1.02 * f + 0.1 * g));
    if (h.skin.spin || h.skin.rainbow) h.augen.u.uFarbe.value.copy(skinColor(h.skin, ((0.25 - h.spin) % 1 + 1) % 1));
  }
  if (h.augen) augenLeben(h.augen, h, dt);
}
