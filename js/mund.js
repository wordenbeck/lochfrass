// Lochfrass! – Mund: Lippen, Zähne und Zunge. Hier steht, wie es aussieht, wenn das Loch frisst, kaut, schluckt und sich die Lippen leckt
// Alles ist für ein Loch mit Radius 1 beschrieben (x nach Osten, y nach oben, z nach Süden zum Betrachter hin), die Größe kommt mit uR dazu.
import { THREE, INK, U, clamp } from './kit.js';
import { HIN } from './physics.js';

// ================= Form des Mundes =================
// uM: sechs Wellen, die den Rand verbeulen (loch.js). uMund: x = wie weit der Mund zu ist (0 bis 1), y = Kiefer seitlich, z = Lächeln (−1 bis 1), w = zum kleinen O gespitzt (bis 1) oder weit aufgerissen (unter 0)
// innen: Punkt auf dem Innenrand der Lippe in Richtung n, aussen: Punkt auf dem Außenrand. Beim Kauen schließt sich nur der Innenrand, der Außenrand bleibt stehen: So siehst du immer, wie groß das Loch ist.
export const FORM = `uniform vec2 uM[6]; uniform vec4 uMund; uniform float uDick, uR; uniform vec2 uBacke;
  float form(vec2 n) { vec2 c = n; float f = 1.0 + uM[0].x;
    for (int k = 1; k < 6; k++) { f += uM[k].x * c.x + uM[k].y * c.y; c = vec2(c.x * n.x - c.y * n.y, c.x * n.y + c.y * n.x); }
    return f; }
  vec2 innen(vec2 n) { vec2 q = n * form(n) * (1.0 - 0.45 * uMund.w);   // uMund.w < 0: Maul aufgerissen
    return mix(q, vec2(q.x * 0.6 + uMund.y, 0.2 + uMund.z * (0.16 - 0.42 * q.x * q.x) + q.y * 0.05), uMund.x); }
  vec2 aussen(vec2 n) { return n * (form(n) + uDick + 0.22 * (n.x > 0.0 ? uBacke.y : uBacke.x) * n.x * n.x * n.x * n.x); }`;   // volle Backen beulen auch den Rand aus
// Comic-Licht von links oben wie bei den Augen, weiche Kanten und Konturlinien, die nie dünner als gut ein Bildpunkt werden
const MALEN = `float an(float d) { return smoothstep(-0.7, 0.7, d / max(fwidth(d), 1e-4)); }
  const vec3 SONNE = vec3(-0.45, 0.8, 0.4);`;
const STRICH = `uniform float uPx; float strich(float z) { float px = uPx / z; return clamp(0.024 * uR * px, 1.5, 5.0) / px; }`;   // in Metern
const TINTE = new THREE.Color(INK);

// ================= Lippen =================
// Querschnitt: vom Innenrand (unter die Kante gerollt) über den Wulst zum Außenrand. Dazwischen liegt die Backe, sie wird erst breit, wenn der Mund zugeht.
const REIHEN = [[-0.6, 0], [-0.25, 0], [0.15, 0], [0.6, 0], [1.05, 0], [1.5708, 0], [1.5708, 0.09], [1.5708, 0.18], [1.5708, 0.29], [1.5708, 0.41], [1.5708, 0.53], [1.5708, 0.65], [1.5708, 0.77], [1.5708, 0.88], [1.5708, 1], [1.05, 1], [0.6, 1], [0.25, 1], [0, 1]];
function gitter(n, reihen, setze) {   // Gitter rund ums Loch: n Ecken pro Reihe
  const m = reihen.length, pos = new Float32Array((n + 1) * m * 3), k = new Float32Array((n + 1) * m * 2), idx = [];
  for (let j = 0; j < m; j++) for (let i = 0; i <= n; i++) { const q = j * (n + 1) + i, a = i / n * 6.283185; pos.set([Math.cos(a), Math.sin(a), i / n], q * 3); k.set(reihen[j], q * 2);
    if (i < n && j + 1 < m) idx.push(q, q + 1, q + n + 1, q + 1, q + n + 2, q + n + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aK', new THREE.BufferAttribute(k, 2)); g.setIndex(idx); return g;
}
export const LIPPE = gitter(96, REIHEN), SCHEIN = gitter(72, [[0, 0], [1, 0]]);
export const lippenProg = {
  vertexShader: `${FORM} ${STRICH} uniform float uHoch; attribute vec2 aK; varying vec3 vN, vP; varying vec2 vK; varying float vA, vS;
    vec3 lippe(vec2 n, vec2 k) {
      vec2 i = innen(n), o = aussen(n), d = o - i; float l = max(length(d), 1e-4), b = min(l, uDick) * 0.5; d /= l;
      vec2 p = mix(i + d * b * (1.0 - cos(k.x)), o - d * b * (1.0 - cos(k.x)), k.y);
      float s = l - 2.0 * b; vec2 w = (p - vec2(0.76, -0.02)) * vec2(2.5, 2.1), u = (p + vec2(0.76, 0.02)) * vec2(2.5, 2.1);
      return vec3(p.x, uHoch * sin(k.x) + (0.5 - 0.5 * cos(6.28319 * k.y)) * 0.18 * s + smoothstep(0.0, 0.25, k.y) * smoothstep(1.0, 0.7, k.y) * smoothstep(0.0, 0.35, s) * (uBacke.y * exp(-dot(w, w)) + uBacke.x * exp(-dot(u, u))), p.y); }
    void main() {
      vec2 n = position.xy, e = vec2(0.99955, 0.03), k = aK.y > 0.001 && aK.y < 0.999 ? vec2(0.0, 0.06) : vec2(aK.y > 0.5 ? -0.12 : 0.12, 0.0);
      vec3 p = lippe(n, aK), ta = lippe(vec2(n.x * e.x - n.y * e.y, n.x * e.y + n.y * e.x), aK) - lippe(vec2(n.x * e.x + n.y * e.y, n.y * e.x - n.x * e.y), aK), tk = lippe(n, aK + k) - lippe(n, aK - k), q = cross(ta, tk);
      vN = length(q) < 1e-6 ? vec3(0.0, 1.0, 0.0) : normalize(q); vK = aK; vA = position.z;
      vec4 w = modelMatrix * vec4(p.x, p.y * uR, p.z, 1.0), mv = viewMatrix * w; vP = w.xyz; vS = strich(-mv.z) * uPx / -mv.z; gl_Position = projectionMatrix * mv; }`,
  fragmentShader: `uniform sampler2D uFarben; uniform float uSpin; uniform vec3 uTinte; varying vec3 vN, vP; varying vec2 vK; varying float vA, vS;
    ${MALEN}
    void main() {
      vec3 N = normalize(vN), V = normalize(cameraPosition - vP), L = normalize(SONNE), c = texture2D(uFarben, vec2(-vA - uSpin, 0.5)).rgb; float li = dot(N, L), f = dot(N, V);
      vec3 col = c * mix(0.6, 1.0, an(li - 0.3)); col = mix(col, min(c * 1.22 + 0.07, 1.0), an(li - 0.88));
      col = mix(col, vec3(1.0), 0.8 * an(dot(N, normalize(L + V)) - 0.988));
      float rand = min(0.5 * f / max(fwidth(f), 1e-4) + max(0.0, f - 0.3) * 200.0, (vK.y < 0.5 ? vK.x + 0.5 : vK.x) / max(fwidth(vK.x), 1e-4));   // Abstand zur Kante in Bildpunkten
      gl_FragColor = vec4(mix(uTinte, col, smoothstep(vS - 0.6, vS + 0.6, rand)), 1.0);
      #include <colorspace_fragment>
    }` };
// Leuchten rund um die Lippe
export const scheinProg = {
  vertexShader: `${FORM} attribute vec2 aK; varying float vA, vK;
    void main() { vec2 n = position.xy, p = n * (form(n) + uDick - 0.05 + aK.x * 0.42); vA = position.z; vK = aK.x; gl_Position = projectionMatrix * modelViewMatrix * vec4(p.x, 0.0, p.y, 1.0); }`,
  fragmentShader: `uniform sampler2D uFarben; uniform float uSpin, uKraft; varying float vA, vK; void main() { gl_FragColor = vec4(texture2D(uFarben, vec2(-vA - uSpin, 0.5)).rgb, 0.55 * (1.0 - vK) * uKraft);
      #include <colorspace_fragment>
    }` };

// ================= Zähne =================
// Ein Zahn ist ein rundlicher Klotz (oder mit spitz > 0 ein Kegel mit runder Spitze). Er hängt am Innenrand der Lippe und bewegt sich mit ihr.
// liste: { a: Richtung in Grad (0 = Osten, 90 = Süden, −90 = Norden), b: halbe Breite, l: Länge, spitz, auf / zu: Neigung nach unten in Grad bei offenem und geschlossenem Mund }
const zahnForm = (() => {   // runder Klotz: x = Breite, y = Dicke, z = Länge von 0 bis 1
  const g = new THREE.SphereGeometry(1, 12, 9), p = g.attributes.position, n = new Float32Array(p.count * 3), q = new Float32Array(p.count * 3), h = v => Math.sign(v) * Math.sqrt(Math.abs(v));
  for (let i = 0; i < p.count; i++) { const v = [h(p.getX(i)), h(p.getZ(i)), h(p.getY(i))], l = Math.pow(v[0] ** 4 + v[1] ** 4 + v[2] ** 4, 0.25) || 1, w = v.map(x => x / l), m = w.map(x => x ** 3), ml = Math.hypot(...m) || 1;
    q.set([w[0], w[1], w[2] * 0.5 + 0.5], i * 3); n.set(m.map(x => x / ml), i * 3); }
  const idx = [...g.index.array]; for (let i = 0; i < idx.length; i += 3) [idx[i], idx[i + 1]] = [idx[i + 1], idx[i]];   // Achsen vertauscht: Dreiecke andersherum
  return { p: q, n, idx, z: p.count };
})();
// Jedes Teil gibt es doppelt: einmal richtig, einmal ein Stück größer, dunkel und auf links gedreht. Was davon übersteht, ist die Konturlinie.
const doppelt = (idx, n) => { const r = [...idx]; for (let i = 0; i < idx.length; i += 3) r.push(idx[i] + n, idx[i + 2] + n, idx[i + 1] + n); return r; };
const zahnProg = {
  vertexShader: `${FORM} ${STRICH} uniform float uWeg, uSaege; attribute vec3 normal2; attribute vec4 aZahn, aArt; varying vec3 vN; varying float vH, vT;
    void main() {
      float w = aZahn.x + uSaege, zu = uMund.x, b = mix(aArt.x, aArt.y, zu) + uWeg * (1.0 - zu) * (aArt.x < 0.0 ? 1.9 : 0.75); vec2 n = vec2(cos(w), sin(w)), i = innen(n), d = normalize(i - aussen(n));
      vec3 D = vec3(d.x * cos(b), -sin(b), d.y * cos(b)), Q = vec3(-d.y, 0.0, d.x), O = cross(D, Q); float schmal = 1.0 - aArt.z * position.z;
      vec3 p = vec3(i.x, 0.0, i.y) - vec3(d.x, 0.0, d.y) * 0.05 + Q * position.x * aZahn.y * schmal + D * position.z * aZahn.z + O * position.y * aZahn.y * 0.55 * schmal;
      vN = normalize(Q * normal2.x + O * normal2.y * 1.4 + D * (normal2.z * aZahn.y / aZahn.z + aArt.z * 0.3)); vH = aArt.w; vT = position.z;
      vec4 m = modelViewMatrix * vec4(p.x, p.y * uR, p.z, 1.0); m.xyz += normalize((viewMatrix * vec4(vN, 0.0)).xyz) * strich(-m.z) * aArt.w; gl_Position = projectionMatrix * m; }`,
  fragmentShader: `uniform vec3 uFarbe, uTinte; varying vec3 vN; varying float vH, vT;
    ${MALEN}
    void main() { float li = dot(normalize(vN), normalize(SONNE));
      gl_FragColor = vec4(vH > 0.5 ? uTinte : uFarbe * mix(0.74, 1.0, an(li - 0.05)) * mix(0.8, 1.0, smoothstep(0.1, 0.45, vT)), 1.0);
      #include <colorspace_fragment>
    }` };
export function zaehneBauen(liste, u, farbe = '#ffffff') {
  const { p, n, idx, z } = zahnForm, N = liste.length * z, pos = new Float32Array(N * 6), nor = new Float32Array(N * 6), a1 = new Float32Array(N * 8), a2 = new Float32Array(N * 8), I = [], g = new THREE.BufferGeometry(), D = Math.PI / 180;
  liste.forEach((t, k) => { for (const h of [0, 1]) { const o = h * N + k * z; pos.set(p, o * 3); nor.set(n, o * 3);
    for (let i = 0; i < z; i++) { a1.set([t.a * D, t.b, t.l, 0], (o + i) * 4); a2.set([(t.auf ?? 52) * D, (t.zu ?? -14) * D, t.spitz || 0, h], (o + i) * 4); } } for (const i of idx) I.push(i + k * z); });
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal2', new THREE.BufferAttribute(nor, 3)); g.setAttribute('aZahn', new THREE.BufferAttribute(a1, 4)); g.setAttribute('aArt', new THREE.BufferAttribute(a2, 4)); g.setIndex(doppelt(I, N));
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ ...zahnProg, uniforms: { ...u, uPx: U.uPx, uFarbe: { value: new THREE.Color(farbe) }, uTinte: { value: TINTE } } })); m.frustumCulled = false; return m;
}
// Das normale Gesicht: zwei runde Schneidezähne mit Lücke, unten zwei kleine
export const MILCHZAEHNE = [{ a: -105, b: 0.13, l: 0.34 }, { a: -76, b: 0.13, l: 0.31 }, { a: 60, b: 0.08, l: 0.2, auf: -48, zu: 40 }, { a: 116, b: 0.08, l: 0.18, auf: -48, zu: 40 }];

// ================= Zunge =================
const misch = (a, b, t) => a + (b - a) * t;
// Ein weicher Schlauch entlang einer Kurve aus vier Punkten (uZ): hinten im Schlund, Rücken, Bogen, Spitze. Oben läuft eine Furche entlang.
const ZL = 18, ZQ = 14, zungenGeo = (() => {
  const n = (ZL + 1) * (ZQ + 1), pos = new Float32Array(n * 6), h = new Float32Array(n * 2), idx = [], g = new THREE.BufferGeometry();
  for (const k of [0, 1]) for (let j = 0; j <= ZL; j++) for (let i = 0; i <= ZQ; i++) { const q = k * n + j * (ZQ + 1) + i, a = i / ZQ * 6.283185; pos.set([Math.cos(a), Math.sin(a), j < 10 ? j / 10 * 0.74 : 0.74 + 0.26 * Math.sin((j - 10) / (ZL - 10) * 1.5708)], q * 3); h[q] = k;   // vorne enger, damit die Spitze rund wird
    if (!k && j < ZL && i < ZQ) idx.push(q, q + 1, q + ZQ + 1, q + 1, q + ZQ + 2, q + ZQ + 1); }
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aH', new THREE.BufferAttribute(h, 1)); g.setIndex(doppelt(idx, n)); return g;
})();
const zungenProg = {
  vertexShader: `uniform float uR; ${STRICH} uniform vec3 uZ[4]; uniform vec2 uQuer, uBreit; attribute float aH; varying vec3 vN; varying vec3 vQ; varying float vH, vY;
    vec3 kurve(float s) { float r = 1.0 - s; return r * r * r * uZ[0] + 3.0 * r * r * s * uZ[1] + 3.0 * r * s * s * uZ[2] + s * s * s * uZ[3]; }
    void main() {
      float s = position.z, e = clamp((s - 0.74) / 0.26, 0.0, 1.0), rund = sqrt(max(0.0, 1.0 - e * e)), w = uBreit.x * mix(0.8, 1.0, smoothstep(0.0, 0.5, s)) * rund, d = uBreit.y * rund;
      vec3 B = kurve(s), T = normalize(kurve(s + 0.02) - kurve(s - 0.02)), S = normalize(vec3(uQuer.x, 0.0, uQuer.y)), O = normalize(cross(T, S)); S = cross(O, T);
      float furche = position.y > 0.0 ? exp(-position.x * position.x * 14.0) * 0.45 * smoothstep(1.0, 0.7, s) : 0.0;
      vec3 p = B + S * position.x * w + O * position.y * d * (1.0 - furche), n = normalize(S * position.x * d + O * position.y * w);
      vN = normalize(n * max(rund, 0.02) + T * e * 0.9); vQ = vec3(position.xy, s); vH = aH; vY = p.y;
      vec4 m = modelViewMatrix * vec4(p.x, p.y * uR, p.z, 1.0); m.xyz += normalize((viewMatrix * vec4(vN, 0.0)).xyz) * strich(-m.z) * aH; gl_Position = projectionMatrix * m; }`,
  fragmentShader: `uniform vec3 uFarbe, uTinte; varying vec3 vN, vQ; varying float vH, vY;
    ${MALEN}
    void main() { float li = dot(normalize(vN), normalize(SONNE)); vec3 c = uFarbe * mix(0.72, 1.0, an(li - 0.2)); c = mix(c, min(uFarbe * 1.15 + 0.12, 1.0), an(li - 0.93));
      if (vQ.y > 0.0) c = mix(c, uFarbe * 0.6, an(0.075 - abs(vQ.x)) * step(vQ.z, 0.86));
      gl_FragColor = vec4((vH > 0.5 ? uTinte : c) * mix(0.35, 1.0, smoothstep(-0.95, -0.15, vY)), 1.0);
      #include <colorspace_fragment>
    }` };
export function zungeBauen(u, farbe = '#ff6f91') {
  const Z = { uZ: { value: Array.from({ length: 4 }, () => new THREE.Vector3(0, -1, 0)) }, uQuer: { value: new THREE.Vector2(1, 0) }, uBreit: { value: new THREE.Vector2(0.34, 0.12) } };
  const m = new THREE.Mesh(zungenGeo, new THREE.ShaderMaterial({ ...zungenProg, uniforms: { ...Z, uR: u.uR, uPx: U.uPx, uFarbe: { value: new THREE.Color(farbe) }, uTinte: { value: TINTE } } })); m.frustumCulled = false; m.userData.Z = Z; return m;
}

// ================= Fressen: Was macht der Mund gerade? =================
// Der Ablauf bei einem ordentlichen Bissen: Maul weit auf (etwas rutscht hinein) → zu, Backen voll, kauen → schlucken → Aah! Danach leckt es sich die Lippen oder rülpst.
// Kleinkram wird im Vorbeifahren weggemampft: Der Mund schnappt nur kurz halb zu. Solange etwas in der Öffnung hängt (h.rein, setzt physics.js), bleibt er offen.
export const mundNeu = () => ({ zu: 0, vzu: 0, rund: 0, laune: 0.5, kiefer: 0, bl: 0, br: 0, weg: 0, voll: 0, gross: 0, kauT: 0, kauP: 0.25, kauN: 0, pause: 0, seite: 1, leckT: 0, leckD: 1, leckWann: 2, ruelpsT: 0, ruelpsWann: 6, rein: 0, ganz: false, bissen: null, nagP: 0, fliege: 0, fliegeWann: 2, fa: 0, fr: 0, frosch: false,
  z: { a: 1.5708, r: 0.72, y: -0.24, b: -0.14, va: 0, vr: 0, vy: 0, vb: 0 } });
export const FRESSEN = { biss() {}, schluck() {}, ruelps() {}, nagen() {} };   // main.js hängt hier Ton und Krümel ein: (Loch, Größe des Bissens, wievielter Biss)
// Verschluckt: q = Größe im Vergleich zum Loch (0 bis 1), o = das Ding. Leute und Tiere rutschen am Stück hinunter, gekaut werden nur Sachen.
export function mundVoll(m, q, o) {
  const ganz = !!o && (o.klang === 'mensch' || o.klang === 'tier'); m.voll = Math.min(2.2, m.voll + 0.1 + q * (ganz ? 0.3 : 1)); if (q > m.gross && !(ganz && m.gross > 0.3)) { m.gross = q; m.ganz = ganz; m.bissen = o; } }
const feder = (z, k, ziel, w, d, dt) => { const v = 'v' + k; z[v] += ((ziel - z[k]) * w * w - 2 * d * w * z[v]) * dt; z[k] += z[v] * dt; };
const gleite = (a, b, k) => a + (b - a) * Math.min(1, k);

export function mundLeben(h, dt, t) {
  const m = h.mund, R = h.rShow, b = h.blick || {}, angst = b.art === 'angst', gier = b.art === 'gier', matt = h.schlapp > 0;
  m.rein -= dt; m.pause -= dt; m.leckWann -= dt; m.leckT -= dt; m.ruelpsT -= dt; m.ruelpsWann -= dt; m.fliege -= dt; m.fliegeWann -= dt; const fang = h.fang, offen = m.rein > 0 || !!fang, nagt = h.nagt > 0;
  // --- Kauen ---
  if (m.kauN <= 0 && m.voll > 0 && m.pause <= 0 && !offen) {   // Zeit zum Kauen: ein Schnapper für Kleinkram, zwei bis drei Bisse für Ordentliches
    m.kauQ = Math.min(1, Math.max(m.gross, m.voll * 0.45)); m.kauN = m.ganz ? 1 : m.kauQ > 0.75 ? 3 : m.kauQ > 0.34 ? 2 : 1; m.kauVon = m.kauN; m.kauP = (0.2 + 0.045 * Math.sqrt(R)) * (m.kauN === 1 ? 0.85 : 1); m.kauT = 0; m.voll = m.gross = 0; m.seite = -m.seite; m.neu = true; }
  let zu = 0, backe = 0, kiefer = 0, rund = 0;
  if (m.kauN > 0) {
    if (m.neu) { m.neu = false; if (m.kauVon > 1) FRESSEN.biss(h, m.kauQ, m.kauVon - m.kauN, m.bissen); }
    const u = m.kauT / m.kauP, kraft = m.kauVon === 1 ? 0.55 : 0.97;
    zu = kraft * (0.6 + 0.4 * Math.cos(u * 6.2832)); backe = (0.1 + 0.3 * m.kauQ) * (m.kauN / m.kauVon); kiefer = m.seite * (m.kauVon > 1 ? 0.07 : 0);
    if (u > 0.55 && m.kauN === 1) zu = m.kauVon === 1 ? 0 : kraft;   // vor dem Schlucken bleibt der Mund zu
    if ((m.kauT += dt) >= m.kauP) { m.kauT -= m.kauP; m.seite = -m.seite;
      if (--m.kauN > 0) m.neu = true;
      else { m.pause = 0.25 + 0.5 * m.kauQ; if (m.kauVon > 1) { FRESSEN.schluck(h, m.kauQ); if (m.kauQ > 0.8 && m.ruelpsWann <= 0) { m.ruelpsT = 0.55; m.ruelpsWann = 14; FRESSEN.ruelps(h, m.kauQ); } else if (m.kauQ > 0.45 && m.leckWann <= 0) lecken(m); } } }
    if (offen) { zu = Math.min(zu, 0.2); backe *= 0.4; }
  } else if (offen) rund = -0.22;   // Maul weit auf
  else if (m.ruelpsT > 0) rund = Math.sin(Math.min(1, m.ruelpsT / 0.55) * 3.1416) + 0.1 * Math.sin(t * 70);
  else if (nagt) { const v = m.nagP; m.nagP += dt * 4.2; zu = 0.34 + 0.3 * Math.sin(m.nagP * 6.2832); if (Math.floor(m.nagP) > Math.floor(v)) FRESSEN.nagen(h); }   // noch zu groß: knabbert trotzdem daran
  else if (b.art === 'futter' && b.q > 0.45 && Math.hypot(b.x - h.x, b.z - h.z) < R * 1.5 + 0.6) rund = -0.13;   // gleich kommt was Großes
  else if (angst) { zu = 0.42 + 0.1 * Math.sin(t * 46); }   // Zähneklappern
  else if (matt) zu = 0.16 + 0.08 * Math.sin(t * 17);
  m.vzu += ((zu - m.zu) * 1500 - 62 * m.vzu) * Math.min(dt, 0.012); if (dt > 0.012) m.vzu += ((zu - m.zu) * 1500 - 62 * m.vzu) * Math.min(dt - 0.012, 0.012); m.zu = clamp(m.zu + m.vzu * dt, -0.06, 1);
  m.rund = gleite(m.rund, rund, dt * 22); m.kiefer = gleite(m.kiefer, kiefer, dt * 18); m.laune = gleite(m.laune, angst ? -0.9 : h.froh > 0 || gier ? 1 : 0.55, dt * 10); m.weg = gleite(m.weg, offen ? 1 : 0, dt * 20);
  m.bl = gleite(m.bl, m.seite < 0 ? backe : backe * 0.25, dt * 20); m.br = gleite(m.br, m.seite > 0 ? backe : backe * 0.25, dt * 20);
  // --- Zunge ---
  const z = m.z; let za = 1.5708 + 0.16 * Math.sin(t * 0.9 + h.idx), zr = 0.72 + 0.03 * Math.sin(t * 1.7), zy = -0.24 + 0.02 * Math.sin(t * 2.3), zb = -0.14, w = 15, d = 0.5;
  if (fang) {   // Zunge raus: Sie schnellt zum Ding, klebt daran fest und kommt mit ihm zurück (Ablauf in physics.js)
    const o = fang.o, p = o.g.position, dx = (p.x - h.x) / R, dz = (p.z - h.z) / R, l = Math.hypot(dx, dz), k = fang.da ? 1 : Math.min(1, fang.t / HIN); let a = Math.atan2(dz, dx); if (a < -1.5708) a += 6.28319;
    z.a = z.a + (a - z.a) * Math.max(k, 0.5); z.r = 0.72 + (Math.max(0.35, l) - 0.72) * k; z.y = -0.24 + (p.y / R + Math.min(0.55, (o.hh || 0.3) / R) + 0.24) * k; z.b = -0.14 + 0.62 * k * Math.min(1, l); z.va = z.vr = z.vy = z.vb = 0; za = z.a; zr = z.r; zy = z.y; zb = z.b;
  } else if (m.leckT > 0) { const u = 1 - m.leckT / 0.85, s = Math.min(1, u / 0.2, (1 - u) / 0.15); za = 1.5708 + m.leckD * (1.25 - 2.5 * clamp((u - 0.12) / 0.74, 0, 1)); zr = 0.72 + 0.42 * s; zy = -0.24 + 0.38 * s; zb = -0.14 + 0.52 * s; w = 24; d = 0.7; }
  else if (offen || m.zu > 0.5 || angst || m.ruelpsT > 0) { zr = 0.5; zy = -0.75; zb = -0.6; w = 22; d = 0.8; }   // macht Platz
  else if (m.fliege > 0) { const u = 1 - m.fliege / 0.24, k = Math.sin(Math.min(1, u * 1.2) * 3.1416); za = m.fa; zr = 0.75 + (m.fr - 0.75) * k; zy = -0.2 + 0.6 * k; zb = -0.14 + 0.7 * k; w = 48; d = 0.8; }   // der Frosch fängt Fliegen
  else if (matt) { zr = 1.4; zy = 0.02 + 0.05 * Math.sin(t * 17); zb = 0.5; za += 0.3; }   // hechelt
  else if ((gier || (b.art === 'futter' && b.q > 0.6)) && m.leckWann <= 0) lecken(m);
  else if (m.frosch && m.fliegeWann <= 0) { m.fliege = 0.24; m.fliegeWann = 1.6 + Math.random() * 2.6; m.fa = Math.random() * 3.1416; m.fr = 1.5 + Math.random() * 0.7; }
  else if (h.ruheT > 3.5) { const g = (h.ruheT - 3.5) % 7; if (g < 1.6) { zr = 1.36; zy = 0.03 + 0.03 * Math.sin(t * 9); zb = 0.5; za = 1.5708 + (h.idx % 2 ? 0.7 : -0.7); } }   // steht herum: streckt die Zunge raus
  const n = Math.max(1, Math.ceil(dt / 0.012)); for (let i = 0; i < n; i++) { feder(z, 'a', za, w, d, dt / n); feder(z, 'r', zr, w, d, dt / n); feder(z, 'y', zy, w * 0.8, d * 0.8, dt / n); feder(z, 'b', zb, w, d, dt / n); }
  h.uMund.value.set(m.zu, m.kiefer, m.laune, m.rund); h.uBacke.value.set(m.bl, m.br); h.uWeg.value = m.weg; if (!h.zunge) return;
  const Z = h.zunge.userData.Z, c = Math.cos(z.a), s = Math.sin(z.a), P = Z.uZ.value, weit = clamp((z.r - 1.15) / 0.9, 0, 1), ein = misch(z.r * 0.1, 0.35, weit);   // weit: Eine lange Zunge steigt erst steil auf, damit sie über die Lippe kommt
  P[0].set(0, -1.2, -0.15); P[1].set(c * ein + m.kiefer * (1 - weit), misch(-0.42 + Math.min(0, z.b + 0.14), 1.1, weit), s * ein - 0.08 * (1 - weit)); P[2].set(c * z.r * 0.62, z.b, s * z.r * 0.62); P[3].set(c * z.r, z.y, s * z.r); Z.uQuer.value.set(s, -c);
  Z.uBreit.value.set(0.33 - 0.12 * clamp(z.r - 0.8, 0, 1) - 0.05 * clamp((z.r - 2) / 2, 0, 1), 0.115);
}
export function lecken(m) { m.leckT = 0.85; m.leckD = -m.leckD; m.leckWann = 4 + Math.random() * 5; }
