// Lochfrass! – Zeichnen: Licht, Schatten, Konturlinien und alle Dinge der Welt
//
// Die Idee: Ein Grafikchip malt Millionen Dreiecke gern, aber er mag keine vielen einzelnen Befehle. Früher war jedes Ding ein eigener
// Befehl (bis zu 4.400 pro Bild). Jetzt liegen alle Dinge hintereinander in wenigen großen Speicherblöcken, je Textur einer.
// Pro Bild schicken wir nur noch die Liste der sichtbaren Stücke. Wo ein Ding steht, steht in einer kleinen Zahlen-Textur:
// Bewegt sich etwas, ändern sich nur dort 16 Zahlen.
import { THREE, scene, INK, U, RAND, MAT, loadPart, lineOf, partSize, triColor, clamp, canvasTex, baseOf, gradMap, LINIEN_GLSL } from './kit.js';

const DEG = Math.PI / 180;

// ================= Shader-Bausteine =================
// Gemeinsamer Teil für Farbe, Konturlinie und Schatten: Punkt aus dem Speicher holen, bewegen (Beine, Laub, Räder …), an seinen Platz stellen
const DING = `
attribute vec4 aPos;    // Punkt in 1/1024 Metern, w = Zusatzwert zur Bewegung
attribute vec4 aDir;    // Richtung der Konturlinie (halbe Länge), w = Liniendicke
attribute vec4 aCol;    // Farbe, w = Glanz (über 0.5) oder Leuchten (unter 0.5)
attribute vec2 aId;     // Nummer des Dings, Bewegungsklasse
uniform highp sampler2D batchingTexture;
uniform float uT, uAmpel;
mat4 dingM; vec3 par; float hell = 1.0;
vec3 lin(vec3 c) { return c * (c * (c * 0.305306011 + 0.682171111) + 0.012522878); }
void ding() {
  int j = int(aId.x) * 4, w = textureSize(batchingTexture, 0).x; ivec2 q = ivec2(j % w, j / w);
  vec4 a = texelFetch(batchingTexture, q, 0), b = texelFetch(batchingTexture, q + ivec2(1, 0), 0),
       c = texelFetch(batchingTexture, q + ivec2(2, 0), 0), d = texelFetch(batchingTexture, q + ivec2(3, 0), 0);
  par = vec3(a.w, b.w, c.w);                                             // Deckkraft bzw. Lochtiefe, Phase, Ausschlag
  dingM = mat4(vec4(a.xyz, 0.0), vec4(b.xyz, 0.0), vec4(c.xyz, 0.0), vec4(d.xyz, 1.0));
}
void beweg(inout vec3 p, inout vec3 n, inout vec3 d) {
  float k = mod(aId.y, 32.0), ph = par.y, am = par.z;
  if (am < 0.0) { p.y += sin(uT * 1.7 + ph) * am * 0.07; p.x += p.y * sin(uT * 1.2 + ph) * am * 0.05; }   // schwimmt auf dem Wasser
  if (k < 0.5) return;
  float e = floor(aId.y / 32.0), q = aPos.w / 1024.0, a = 0.0; vec3 o = vec3(0.0); int ax = 1;             // Winkel, Drehpunkt, Achse
  if (k < 4.5) { ax = 0; o.y = q; a = cos(ph) * clamp(am, 0.0, 1.0) * (k < 1.5 || (k > 2.5 && k < 3.5) ? 1.0 : -1.0) * (k < 2.5 ? 1.0 : 0.85);   // Beine, Arme
    if (k > 2.5) a = mix(a, 2.8 + 0.32 * sin(ph * 1.7 + k * 2.0), smoothstep(0.95, 1.2, am)); }                              // Ausschlag über 1: Arme hoch vor Schreck
  else if (k < 5.5) { float h = max(p.y - 0.4, 0.0) * aPos.w * 0.0001;                                      // Laub im Wind
    p.x += sin(uT * 1.4 + dingM[3].x * 0.31 + p.y * 0.5) * h; p.z += cos(uT * 1.1 + dingM[3].z * 0.27 + p.x * 0.6) * h * 0.7; return; }
  else if (k < 6.5) { a = ph; if (aPos.w > 0.5) hell = mod(floor(uT * 2.4) + aPos.w, 3.0) < 0.5 ? 1.25 : 0.62; }   // Karussell, auf Wunsch mit blinkenden Lämpchen
  else if (k < 7.5) { ax = 2; o = vec3(q, e / 64.0, 0.0); a = ph; }                                           // Riesenrad
  else if (k < 8.5) { vec2 g = vec2(q, (e - 1024.0) / 32.0); float s = sin(ph), c = cos(ph); p.xy += vec2(c * g.x - s * g.y, s * g.x + c * g.y) - g; return; }   // Gondel
  else if (k < 9.5) { float x = abs(p.x - q), f = min(x * 1.6, 1.0); p.z += sin(uT * 5.5 - x * 4.5) * 0.13 * f; p.y += cos(uT * 4.0 - x * 3.0) * 0.03 * f; return; }   // Fahne
  else if (k < 10.5) { p.y += sin(ph * 3.0 + aPos.w * 1.7) * 0.24; a = ph; }                                  // Karussellpferd
  else if (k < 12.5) { ax = 2; o.y = q; a = cos(ph) * max(am, 0.0) * (k < 11.5 ? 1.0 : -1.0); }               // Tierbeine
  else if (k < 13.5) { hell = mod(floor(uT * 2.4) + aPos.w, 3.0) < 0.5 ? 1.25 : 0.62; return; }               // Lämpchen
  else if (k < 14.5) { bool quer = aPos.w > 2.5; float t = mod(uAmpel + (quer ? 6.0 : 0.0), 12.0), i = quer ? aPos.w - 3.0 : aPos.w;   // Ampel: rot, gelb, grün
    bool an = i < 0.5 ? t < 6.0 || t > 11.4 : i < 1.5 ? (t > 5.2 && t < 6.0) || (t > 10.6 && t < 11.4) : t > 6.0 && t < 10.6; hell = an ? 1.2 : 0.16; return; }
  else if (k < 15.5) { ax = 2; o = vec3(q, e / 256.0, 0.0); a = sin(ph) * max(am, 0.0) * 0.22 + sin(uT * 0.9 + dingM[3].x) * 0.05; }   // nicken
  else if (k < 16.5) { ax = 2; o = vec3(q, e / 256.0, 0.0); a = -ph; }                                        // Rad rollt
  else if (k < 17.5) { ax = 0; o = vec3(0.0, e / 256.0, q); a = sin(ph) * max(am, 0.0) * 0.2 + sin(uT * 0.9 + dingM[3].x) * 0.05; }
  else if (k < 18.5) { ax = 0; o.y = q; a = sin(uT * 2.1 + e * 1.9 + dingM[3].x) * 0.38; }                    // Schaukel
  else if (k < 19.5) { o = vec3(q, 0.0, (e - 1024.0) / 64.0); a = sin(uT * 9.0 + dingM[3].z) * 0.45; }        // wedeln
  else if (k < 20.5) { float s = fract(uT * 0.3 + e * 0.137 + dingM[3].x * 0.71) * 2.0; p.y += s < 1.0 ? q * 4.0 * s * (1.0 - s) : 0.0; return; }   // springt hoch und fällt zurück
  else { ax = 2; o.y = e / 64.0; a = ph; hell = mod(floor(uT * 2.4) + aPos.w, 3.0) < 0.5 ? 1.25 : 0.62; }   // Lämpchen am Riesenrad
  float s = sin(a), c = cos(a);
  mat3 m = ax == 0 ? mat3(1.0, 0.0, 0.0, 0.0, c, s, 0.0, -s, c) : ax == 1 ? mat3(c, 0.0, -s, 0.0, 1.0, 0.0, s, 0.0, c) : mat3(c, s, 0.0, -s, c, 0.0, 0.0, 0.0, 1.0);
  p = m * (p - o) + o; n = m * n; d = m * d;
}
`;
// Licht-Zutaten für alle Dinge: Glanzpunkt, Leuchten, Wolkenschatten, dunkler Fuß am Boden, dunkel im Loch
const LICHT = `
  { float gl = vG;
    if (gl > 0.96) { outgoingLight = mix(outgoingLight, vec3(1.0), linien(vW.xz * 3.0 + vW.y) * 0.65); gl = 0.0; }   // Wasser im Brunnen
    #if NUM_DIR_LIGHTS > 0
      if (gl > 0.02) { float b = max(dot(normal, normalize(directionalLights[0].direction + normalize(vViewPosition))), 0.0);
        outgoingLight = mix(outgoingLight, vec3(1.0), smoothstep(0.955, 0.975, b) * gl * 0.75); }
    #endif
    if (gl < -0.02) outgoingLight = mix(outgoingLight, diffuseColor.rgb * 1.12, min(-gl, 1.0));
    float wo = smoothstep(0.5, 0.64, texture2D(uRausch, vW.xz / 190.0 + uT * vec2(0.0045, 0.0026)).r) * uWolken;
    outgoingLight *= 1.0 - wo * 0.17;
    float fuss = mix(0.74, 1.0, smoothstep(0.0, 0.55, vW.y));
    outgoingLight *= vW.y >= 0.0 ? mix(1.0, fuss, step(-0.5, gl)) : 0.74 * pow(clamp(1.0 + vW.y * vTief, 0.0, 1.0), 1.6);
  }
`;
const FRAG_VARS = 'varying vec3 vC; varying vec3 vW; varying float vG, vA, vTief; uniform float uT, uWolken; uniform sampler2D uRausch;\n' + LINIEN_GLSL;

// Comic-Material für die Dinge aus den Speicherblöcken. deck: für halb durchsichtige Häuser (siehe unten)
function dingMat(map, deck) {
  const m = new THREE.MeshToonMaterial({ gradientMap: gradMap, map });
  if (deck) deckend(m);
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader
      .replace('#include <batching_pars_vertex>', DING + 'attribute vec4 aNor; attribute vec2 aUv; varying vec3 vC; varying vec3 vW; varying float vG, vA, vTief;')
      .replace('#include <uv_vertex>', 'ding();\n vec3 pp = aPos.xyz / 1024.0, nn = aNor.xyz, dd = vec3(0.0); beweg(pp, nn, dd);\n vMapUv = aUv / 1024.0;')
      .replace('#include <batching_vertex>', 'mat4 batchingMatrix = dingM;')
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = nn;')
      .replace('#include <begin_vertex>', 'vec3 transformed = pp;')
      .replace('#include <fog_vertex>', `#include <fog_vertex>
        vW = (dingM * vec4(pp, 1.0)).xyz; vC = lin(aCol.rgb) * hell; vG = aNor.w; vA = max(par.x, 0.0); vTief = max(-par.x, 0.0); if (par.x < 0.0) vA = 1.0;`);
    sh.fragmentShader = FRAG_VARS + sh.fragmentShader
      .replace('#include <color_fragment>', 'diffuseColor.rgb *= vC; diffuseColor.a = vA;')
      .replace('#include <opaque_fragment>', LICHT + '#include <opaque_fragment>');
  };
  m.customProgramCacheKey = () => 'ding' + !!deck; return m;
}
// Halb durchsichtig ohne Mischen: Jeder Bildpunkt besteht aus vier Teilpunkten (Kantenglättung). Bei 30 % Deckkraft bekommt das Haus nur
// einen davon, die anderen zeigen, was dahinter liegt. So schimmern nie mehrere Wände übereinander durch, und es muss nichts sortiert werden.
function deckend(m) {
  m.alphaToCoverage = true; m.blending = THREE.CustomBlending; m.blendSrc = THREE.OneFactor; m.blendDst = THREE.ZeroFactor;
  m.blendSrcAlpha = THREE.ZeroFactor; m.blendDstAlpha = THREE.OneFactor; return m;
}
// Schatten der Dinge: nur die Form, gleiche Bewegung
const tiefeMat = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
tiefeMat.onBeforeCompile = sh => {
  Object.assign(sh.uniforms, U);
  sh.vertexShader = sh.vertexShader.replace('#include <batching_pars_vertex>', DING)
    .replace('#include <batching_vertex>', 'ding(); vec3 pp = aPos.xyz / 1024.0, nn = vec3(0.0), dd = vec3(0.0); beweg(pp, nn, dd); mat4 batchingMatrix = dingM;')
    .replace('#include <begin_vertex>', 'vec3 transformed = pp;');
};
tiefeMat.customProgramCacheKey = () => 'dingtiefe';

// Konturlinien: Dieselbe Form noch einmal, ein Stück aufgeblasen und nur von hinten gezeichnet. Was übersteht, ist die Linie.
// Die Dicke steht in Metern, wird mit der Entfernung also dünner. So bleiben kleine Dinge auch aus großer Höhe erkennbar.
export const LINIE = { fett: { value: 1 }, min: { value: 1.7 }, max: { value: 5.5 } };
function linienMat({ deck = false, min = LINIE.min, fett = LINIE.fett } = {}) {
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, fog: true, vertexColors: true,
    uniforms: { fogColor: { value: new THREE.Color() }, fogNear: { value: 1 }, fogFar: { value: 1000 }, uInk: { value: new THREE.Color(INK) }, uFett: fett, uMin: min, uMax: LINIE.max,
      uT: U.uT, uAmpel: U.uAmpel, uPx: U.uPx, uSink: U.uSink, uDeck: U.uDeck },
    vertexShader: `
      uniform float uPx, uFett, uMin, uMax, uSink, uDeck; varying vec3 vK; varying float vA;
      #include <common>
      #include <fog_pars_vertex>
      #ifdef USE_BATCHING
        ${DING}
      #else
        attribute vec4 aDir; attribute float aT;
      #endif
      void main() {
        #ifdef USE_BATCHING
          ding(); vec3 p = aPos.xyz / 1024.0, n = vec3(0.0), d = aDir.xyz * 2.0, c = lin(aCol.rgb); beweg(p, n, d);
          mat4 M = dingM; float T = aDir.w * 0.16, tief = max(-par.x, 0.0); vA = par.x < 0.0 ? 1.0 : par.x;
        #else
          vec3 p = position, d = aDir.xyz, c = color; mat4 M = modelMatrix; float T = aT * length(M[1].xyz), tief = uSink; vA = uDeck;
        #endif
        vec4 w = M * vec4(p, 1.0), mvPosition = viewMatrix * w;
        vec3 dw = mat3(viewMatrix) * mat3(M) * d / length(M[1].xyz);
        float px = uPx / -mvPosition.z;                                                        // Bildpunkte je Meter in dieser Entfernung
        float b = clamp(T * px * uFett, smoothstep(0.03, 0.1, T) * uMin, uMax) * step(0.0001, T);
        mvPosition.xyz += dw * (b / px); mvPosition.z -= b / px * 0.35;
        gl_Position = projectionMatrix * mvPosition;
        vK = c; if (w.y < 0.0) vK *= pow(clamp(1.0 + w.y * tief, 0.0, 1.0), 1.6);
        #include <fog_vertex>
      }`,
    fragmentShader: `
      uniform vec3 uInk; varying vec3 vK; varying float vA;
      #include <common>
      #include <fog_pars_fragment>
      void main() {
        gl_FragColor = vec4(mix(uInk, vK * vK * 0.2, 0.42), vA);   // dunkle Tinte mit einem Hauch der eigenen Farbe
        #include <colorspace_fragment>
        #include <fog_fragment>
      }` });
  if (deck) deckend(m); return m;
}

// ================= Speicherblöcke =================
export const blocks = [];
let mats = null, matTex = null;   // Standort-Textur: 16 Zahlen je Ding
class Liste {   // Liste der sichtbaren Stücke; was im Speicher aneinander grenzt, wird zu einem Stück
  constructor(n) { this.s = new Int32Array(n); this.c = new Int32Array(n); this.n = 0; this.e = new Int32Array(4); this.l = new Int32Array(4); }
  leer() { this.n = 0; this.e.fill(-1); }
  add(l, st, ct) {
    if (!ct) return;
    if (this.e[l] === st) this.c[this.l[l]] += ct; else { this.l[l] = this.n; this.s[this.n] = st * 4; this.c[this.n++] = ct; }
    this.e[l] = st + ct;
  }
}
class Block extends THREE.Mesh {
  constructor(geo, mat, liste) { super(geo, mat); this.isBatchedMesh = true; this._matricesTexture = matTex; this.frustumCulled = false; this.matrixAutoUpdate = false; this.nimm(liste); this.liste = liste; }
  nimm(l) { this._multiDrawStarts = l.s; this._multiDrawCounts = l.c; this._multiDrawCount = l.n; }
  onBeforeRender() { this.nimm(this.liste); }
}
const zellCode = (x, z) => { let i = clamp((x + 128) >> 3, 0, 31), j = clamp((z + 128) >> 3, 0, 31), c = 0; for (let b = 0; b < 5; b++) c |= (i >> b & 1) << 2 * b + 1 | (j >> b & 1) << 2 * b; return c; };
// Ebenen: 0 = große Teile, 1 = kleine Teile, 2 = Aufkleber und Flächen ohne Linie, 3 = Winziges (nur aus der Nähe)
const ebene = t => { const e = partSize(t)[0]; return lineOf(t) > 0 ? (e < 0.5 ? 1 : 0) : e < 0.13 ? 3 : 2; };

export function buildWorld(objects) {
  // Rand der Karte (Hecke, Felsen …) in Stücke teilen, damit nur die sichtbaren gezeichnet werden
  const alle = objects.filter(o => o.parts), rand = new Map();
  for (const t of RAND) { const k = Math.round(t.x / 18) + '|' + Math.round(t.z / 18); if (!rand.has(k)) rand.set(k, []); rand.get(k).push(t); }
  for (const ts of rand.values()) { const x = ts[0].x, z = ts[0].z; for (const t of ts) { t.x -= x; t.z -= z; }
    const g = new THREE.Object3D(); g.position.set(x, 0, z); alle.push({ g, parts: ts, mat: MAT, fk: 1, ph: 0, deko: true }); }
  RAND.length = 0;

  const w = Math.ceil(Math.sqrt(alle.length * 4) / 4) * 4, h = Math.ceil(alle.length * 4 / w);
  mats = new Float32Array(w * h * 4); matTex = new THREE.DataTexture(mats, w, h, THREE.RGBAFormat, THREE.FloatType);

  const gruppen = new Map();
  alle.forEach((o, i) => { o.id = i; if (!gruppen.has(o.mat)) gruppen.set(o.mat, []); gruppen.get(o.mat).push(o); });
  for (const [mat, list] of gruppen) {
    const key = new Map(list.map(o => [o, o.walk || o.drive ? 5000 + (o.drive ? 1 : 0) : zellCode(o.g.position.x, o.g.position.z)]));
    list.sort((a, b) => key.get(a) - key.get(b));   // Nachbarn in der Welt liegen auch im Speicher nebeneinander
    let nv = 0; const ni = [0, 0, 0, 0];
    for (const o of list) for (const t of o.parts) { nv += t.paint ? t.b.ni : t.b.nv; t.eb = ebene(t); ni[t.eb] += t.b.ni; }
    const aPos = new Int16Array(nv * 4), aNor = new Int8Array(nv * 4), aDir = new Int8Array(nv * 4), aCol = new Uint8Array(nv * 4), aUv = new Int16Array(nv * 2), aId = new Uint16Array(nv * 2);
    const idx = new Uint32Array(ni[0] + ni[1] + ni[2] + ni[3]), at = [0, ni[0], ni[0] + ni[1], ni[0] + ni[1] + ni[2]];
    let v = 0;
    for (const o of list) {
      const st = at.slice(); let lo = 1e9, hi = -1e9, r2 = 0, dreht = false, stoff = 0; const v0 = v, farben = new Map();
      for (const t of o.parts) {
        { const e = partSize(t); farben.set(t.hex, (farben.get(t.hex) || 0) + e[0] * e[1]); }
        const { p, n, d } = loadPart(t), b = t.b, T = Math.min(127, Math.round(lineOf(t) / 0.16 * 127)), G = Math.round(clamp(t.gl, -1, 1) * 127), k = t.cls & 31;
        if ((k >= 6 && k <= 10) || k === 21) dreht = true;
        const w = k >= 1 && k <= 4 ? 4 : k === 11 || k === 12 ? 3 : k === 16 ? 2 : k === 5 ? 1 : 0; if (w > stoff) stoff = w;   // Beine, Pfoten, Räder, Blätter: daran erkennt der Ton, was es ist
        const put = (i, c) => {
          const s = i * 3, q = v * 4;
          for (let m = 0; m < 3; m++) { aPos[q + m] = clamp(Math.round(p[s + m] * 1024), -32767, 32767); aNor[q + m] = Math.round(n[s + m] * 127);
            aDir[q + m] = clamp(Math.round(d[s + m] * 63.5), -127, 127); aCol[q + m] = c[m]; }
          aPos[q + 3] = t.q; aNor[q + 3] = G; aDir[q + 3] = T; aCol[q + 3] = 255;
          if (b.uv) { aUv[v * 2] = Math.round(b.uv[i * 2] * 1024); aUv[v * 2 + 1] = Math.round(b.uv[i * 2 + 1] * 1024); } else { aUv[v * 2] = 61; aUv[v * 2 + 1] = 512; }
          aId[v * 2] = o.id; aId[v * 2 + 1] = t.cls; v++;
        };
        let a = at[t.eb];
        if (t.paint) for (let i = 0; i < b.ni; i += 3) { const c = byteOf(triColor(t, i, p, true)); for (let m = 0; m < 3; m++) { idx[a++] = v; put(b.idx[i + m], c); } }
        else { const c = byteOf(t.hex), o0 = v; for (let i = 0; i < b.nv; i++) put(i, c); for (let i = 0; i < b.ni; i++) idx[a++] = o0 + b.idx[i]; }
        at[t.eb] = a;
      }
      for (let i = v0; i < v; i++) { const y = aPos[i * 4 + 1] / 1024; if (y < lo) lo = y; if (y > hi) hi = y; }
      const cy = (lo + hi) / 2;
      for (let i = v0; i < v; i++) { const x = aPos[i * 4] / 1024, y = aPos[i * 4 + 1] / 1024 - cy, z = aPos[i * 4 + 2] / 1024, r = x * x + y * y + z * z; if (r > r2) r2 = r; }
      o.cy = cy; o.cr = Math.sqrt(r2) + (dreht ? 1.5 : 0.25);                              // Hüllkugel: Was nicht im Bild ist, wird nicht gezeichnet
      o.st = Int32Array.of(st[0], at[0] - st[0], st[1], at[1] - st[1], st[2], at[2] - st[2], st[3], at[3] - st[3]);
      o.klang = ['', 'laub', 'blech', 'tier', 'mensch'][stoff]; o.parts = null;
      o.krume = [...farben].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([hex]) => new THREE.Color(hex));   // die drei Hauptfarben: So sehen die Krümel aus
    }
    const g = new THREE.BufferGeometry(), A = (name, arr, n, norm) => g.setAttribute(name, new THREE.BufferAttribute(arr, n, norm));
    A('aPos', aPos, 4); A('aNor', aNor, 4, true); A('aDir', aDir, 4, true); A('aCol', aCol, 4, true); A('aUv', aUv, 2); A('aId', aId, 2);
    g.setIndex(new THREE.BufferAttribute(idx, 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e4);
    for (const k of [...Object.values(g.attributes), g.index]) k.onUpload(function () { this.array = null; });   // liegt danach nur noch im Grafikspeicher
    const nn = list.length * 4 + 8, L = { farbe: new Liste(nn), linie: new Liste(nn), farbeD: new Liste(nn), linieD: new Liste(nn), schatten: new Liste(nn) };
    const farbe = new Block(g, dingMat(mat.map), L.farbe), linie = new Block(g, linienMat(), L.linie);
    const farbeD = new Block(g, dingMat(mat.map, true), L.farbeD), linieD = new Block(g, linienMat({ deck: true }), L.linieD);
    farbe.castShadow = farbe.receiveShadow = farbeD.receiveShadow = true; farbe.customDepthMaterial = tiefeMat;
    farbe.onBeforeShadow = () => farbe.nimm(L.schatten);
    linie.renderOrder = 1; farbeD.renderOrder = 2; linieD.renderOrder = 3;
    scene.add(farbe, linie, farbeD, linieD);
    blocks.push({ list, L, farbe, linie, farbeD, linieD, tris: idx.length / 3, verts: nv });
  }
  for (const o of alle) sync(o);
  return { dinge: alle.length, bloecke: blocks.length, dreiecke: blocks.reduce((s, b) => s + b.tris, 0), punkte: blocks.reduce((s, b) => s + b.verts, 0) };
}
const BYTE = new Map();
const byteOf = hex => { let c = BYTE.get(hex); if (!c) { const n = new THREE.Color(hex).getHex(); BYTE.set(hex, c = [n >> 16 & 255, n >> 8 & 255, n & 255]); } return c; };

// Standort eines Dings in die Zahlen-Textur schreiben. o.ang = Phase/Winkel, o.amp = Ausschlag (siehe Shader), o.sinkK = 1 / sichtbare Lochtiefe
export function sync(o) {
  const m = mats, i = o.id * 16, p = o.g.position, { x, y, z, w } = o.g.quaternion;
  const x2 = x + x, y2 = y + y, z2 = z + z, xx = x * x2, xy = x * y2, xz = x * z2, yy = y * y2, yz = y * z2, zz = z * z2, wx = w * x2, wy = w * y2, wz = w * z2;
  m[i] = 1 - (yy + zz); m[i + 1] = xy + wz; m[i + 2] = xz - wy; m[i + 3] = o.ph === 1 && o.fk === 1 ? -(o.sinkK || 0.2) : o.fk;   // unter 1: durchsichtig, negativ: wird im Loch dunkler
  m[i + 4] = xy - wz; m[i + 5] = 1 - (xx + zz); m[i + 6] = yz + wx; m[i + 7] = o.ang || 0;
  m[i + 8] = xz + wy; m[i + 9] = yz - wx; m[i + 10] = 1 - (xx + yy); m[i + 11] = o.amp || 0;
  m[i + 12] = p.x; m[i + 13] = p.y; m[i + 14] = p.z; m[i + 15] = 1;
  matTex.needsUpdate = true;
}

// ================= Sichtbarkeit =================
const _fr = new THREE.Frustum(), _pm = new THREE.Matrix4(), PL = new Float32Array(20), SP = new Float32Array(20);
function ebenen(cam, out) {
  _fr.setFromProjectionMatrix(_pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
  for (let i = 0; i < 5; i++) { const q = _fr.planes[i === 4 ? 5 : i]; out.set([q.normal.x, q.normal.y, q.normal.z, q.constant], i * 4); }
}
const drin = (P, x, y, z, r) => { for (let i = 0; i < 20; i += 4) if (P[i] * x + P[i + 1] * y + P[i + 2] * z + P[i + 3] < -r) return false; return true; };
export const STAT = { sichtbar: 0, stuecke: 0, dreiecke: 0, zaehlen: false };
function sichten(cam) {
  ebenen(cam, PL); ebenen(sun.shadow.camera, SP);
  const c = cam.position, px = U.uPx.value, fein = (px / 24) ** 2, mittel = (px / 6) ** 2, linK = (px / 13) ** 2, scK = (px / 12) ** 2, m = mats;   // ab welcher Entfernung kleine Teile wegfallen
  STAT.sichtbar = STAT.stuecke = STAT.dreiecke = 0;
  for (const b of blocks) {
    const { farbe, linie, farbeD, linieD, schatten } = b.L; farbe.leer(); linie.leer(); farbeD.leer(); linieD.leer(); schatten.leer();
    for (const o of b.list) {
      if (o.gone) continue;
      const i = o.id * 16, x = m[i + 12] + m[i + 4] * o.cy, y = m[i + 13] + m[i + 5] * o.cy, z = m[i + 14] + m[i + 6] * o.cy, s = o.st;
      const d2 = (x - c.x) ** 2 + (y - c.y) ** 2 + (z - c.z) ** 2;
      if (drin(PL, x, y, z, o.cr)) {
        const F = o.fk < 1 ? farbeD : farbe, L = F === farbe ? linie : linieD;
        F.add(0, s[0], s[1]); F.add(1, s[2], s[3]); if (d2 < mittel) F.add(2, s[4], s[5]); if (d2 < fein) F.add(3, s[6], s[7]);
        L.add(0, s[0], s[1]); if (d2 < linK) L.add(1, s[2], s[3]);
        STAT.sichtbar++;
      }
      if (!o.deko && drin(SP, x, y, z, o.cr)) { schatten.add(0, s[0], s[1]); if (d2 < scK) schatten.add(1, s[2], s[3]); }
    }
    b.farbeD.visible = farbeD.n > 0; b.linieD.visible = linieD.n > 0; b.farbe.visible = farbe.n + schatten.n > 0; b.linie.visible = linie.n > 0;
    STAT.stuecke += farbe.n + linie.n + schatten.n + farbeD.n + linieD.n;
    if (STAT.zaehlen) for (const l of [farbe, linie, schatten, farbeD, linieD]) for (let i = 0; i < l.n; i++) STAT.dreiecke += l.c[i] / 3;
  }
}

// ================= Einzelne Dinge mit eigenem Mesh: Endbosse und Avatare =================
const festMats = new Map();
function festMat(map) {   // wie dingMat, aber für ein normales Mesh mit Farben in den Ecken
  if (festMats.has(map)) return festMats.get(map);
  const m = deckend(new THREE.MeshToonMaterial({ gradientMap: gradMap, map, vertexColors: true }));
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = 'attribute vec4 aDir; uniform float uSink, uDeck; varying vec3 vC; varying vec3 vW; varying float vG, vA, vTief;\n' + sh.vertexShader
      .replace('#include <fog_vertex>', '#include <fog_vertex>\n vW = (modelMatrix * vec4(transformed, 1.0)).xyz; vC = vec3(1.0); vG = aDir.w; vA = uDeck; vTief = uSink;');
    sh.fragmentShader = FRAG_VARS + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.a = vA;')
      .replace('#include <opaque_fragment>', LICHT + '#include <opaque_fragment>');
  };
  m.customProgramCacheKey = () => 'fest'; festMats.set(map, m); return m;
}
const linieFest = linienMat({ deck: true }), linieAvatar = linienMat({ min: { value: 1.5 }, fett: { value: 0.75 } });
// Geometrie ohne unsere Zusatzwerte (z. B. eine einfache Box): Richtung und Dicke der Linie ergänzen
function ergaenze(geo, T = 0.12) {
  if (geo.attributes.aDir) return geo;
  const b = baseOf(geo), g = new THREE.BufferGeometry(), A = THREE.BufferAttribute, P0 = geo.attributes.position, n = P0.count;
  const at = new Map(), r = v => Math.round(v * 5000), dir = new Float32Array(n * 4), th = new Float32Array(n).fill(T), col = new Float32Array(n * 3).fill(1);
  for (let i = 0; i < b.nv; i++) at.set(r(b.pos[i * 3]) + ',' + r(b.pos[i * 3 + 1]) + ',' + r(b.pos[i * 3 + 2]), i);
  for (let i = 0; i < n; i++) { const q = at.get(r(P0.getX(i)) + ',' + r(P0.getY(i)) + ',' + r(P0.getZ(i))); if (q !== undefined) for (let k = 0; k < 3; k++) dir[i * 4 + k] = b.dir[q * 3 + k]; }
  for (const k of ['position', 'normal', 'uv']) if (geo.attributes[k]) g.setAttribute(k, geo.attributes[k]);
  g.setAttribute('color', geo.attributes.color || new A(col, 3)); g.setAttribute('aDir', new A(dir, 4)); g.setAttribute('aT', new A(th, 1)); g.setIndex(geo.index); return g;
}
function kontur(mesh, mat) { const l = new THREE.Mesh(mesh.geometry, mat); l.renderOrder = 1; l.userData.linie = true; mesh.add(l); return l; }
// Endboss fertig machen: Teile zu echten Meshes, passendes Material, Konturlinien
export function bossReady(boss) {
  const list = []; boss.g.traverse(m => { if (m.isMesh) list.push(m); });
  for (const m of list) {
    if (m.real) m.real();
    if (!m.material.isMeshToonMaterial) continue;
    m.geometry = ergaenze(m.geometry); m.material = festMat(m.material.map); kontur(m, linieFest);
  }
}
// Kleines Mesh für Avatare (sitzt am Lochrand)
export function avatarMesh(ding) { ding.real(); ding.castShadow = ding.receiveShadow = false; kontur(ding, linieAvatar); return ding; }

// ================= Renderer, Licht, Schatten =================
export const renderer = new THREE.WebGLRenderer({ antialias: true, stencil: true, powerPreference: 'high-performance' });
export const camera = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 2, 1400);
let dpr = Math.min(devicePixelRatio, 2);
export let sun = null;
// Schatten: vier Messpunkte weich gemischt statt der 17 von three.js (viel schneller, saubere Comic-Kante)
{ const c = THREE.ShaderChunk, a = c.shadowmap_pars_fragment.indexOf('#if defined( SHADOWMAP_TYPE_PCF )'), b = c.shadowmap_pars_fragment.indexOf('#elif defined( SHADOWMAP_TYPE_PCF_SOFT )');
  if (a > 0 && b > a) c.shadowmap_pars_fragment = c.shadowmap_pars_fragment.slice(0, a) + `#if defined( SHADOWMAP_TYPE_PCF )
    vec2 ts = 1.0 / shadowMapSize, uvs = shadowCoord.xy * shadowMapSize - 0.5, f = fract(uvs); uvs = (floor(uvs) + 0.5) * ts;
    float s00 = texture2DCompare(shadowMap, uvs, shadowCoord.z), s10 = texture2DCompare(shadowMap, uvs + vec2(ts.x, 0.0), shadowCoord.z),
          s01 = texture2DCompare(shadowMap, uvs + vec2(0.0, ts.y), shadowCoord.z), s11 = texture2DCompare(shadowMap, uvs + ts, shadowCoord.z);
    shadow = smoothstep(0.22, 0.78, mix(mix(s00, s10, f.x), mix(s01, s11, f.x), f.y));
  ` + c.shadowmap_pars_fragment.slice(b); }

// Flächen, die fast parallel zum Sonnenlicht stehen, würden sich selbst fleckig beschatten. Sie gelten einheitlich als Schattenseite.
THREE.ShaderChunk.lights_fragment_begin = THREE.ShaderChunk.lights_fragment_begin.replace('vDirectionalShadowCoord[ i ] ) : 1.0;', 'vDirectionalShadowCoord[ i ] ) : 1.0; directLight.color *= smoothstep(0.04, 0.1, dot(geometryNormal, directLight.direction));');

export function initRender(ENV) {
  renderer.setPixelRatio(dpr); renderer.setSize(innerWidth, innerHeight);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  document.body.prepend(renderer.domElement);
  scene.background = ENV.bg ? ENV.bg() : canvasTex(4, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, ENV.sky[0]); g.addColorStop(1, ENV.sky[1]); x.fillStyle = g; x.fillRect(0, 0, w, h); }, 256);
  scene.fog = new THREE.Fog(ENV.fog, 100, 300);
  scene.add(new THREE.HemisphereLight(ENV.hemi[0], ENV.hemi[1], ENV.hemi[2]));
  sun = new THREE.DirectionalLight(ENV.sun[0], ENV.sun[1]); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.04;
  scene.add(sun, sun.target); U.uWolken.value = ENV.wolken ?? 1;
}
export function resize() { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setPixelRatio(dpr); renderer.setSize(innerWidth, innerHeight); }

// Schatten-Bereich: deckt nur den sichtbaren Boden ab. Er rückt in ganzen Schattenpunkten weiter, damit die Schatten beim Fahren nicht flimmern.
const SONNE = new THREE.Vector3(35, 70, 25), _r = new THREE.Vector3(), _u = new THREE.Vector3(), _z = SONNE.clone().normalize();
_r.crossVectors(new THREE.Vector3(0, 1, 0), _z).normalize(); _u.crossVectors(_z, _r);
function schatten(view) {
  const { tilt, y, back, x, z } = view, half = camera.fov / 2 * DEG, lo = Math.max(6 * DEG, tilt - half);   // flachster Blickstrahl am oberen Bildrand
  const zFar = back - Math.min(y / Math.tan(lo), scene.fog.near + 60), zNear = back - y / Math.tan(tilt + half);
  const wide = y / Math.sin(lo) * Math.tan(half) * camera.aspect;                                            // halbe Bildbreite am oberen Rand
  const ext = Math.ceil((Math.max(wide, (zNear - zFar) / 2) + 4) / 4) * 4, sc = sun.shadow.camera, t = sun.target.position, step = 2 * ext / 2048;
  if (sc.right !== ext) { sc.left = sc.bottom = -ext; sc.right = sc.top = ext; sc.near = 1; sc.far = 400; sc.updateProjectionMatrix(); }
  t.set(x, 0, z + (zFar + zNear) / 2);
  const a = t.dot(_r), b = t.dot(_u); t.addScaledVector(_r, Math.round(a / step) * step - a).addScaledVector(_u, Math.round(b / step) * step - b);
  sun.position.copy(t).addScaledVector(SONNE, 2); sun.updateMatrixWorld(); sun.target.updateMatrixWorld();
  sun.shadow.updateMatrices(sun);
}

// Auflösung anpassen: Kommt das Gerät nicht mit, wird das Bild etwas gröber gerechnet statt zu ruckeln
const TEMPO = { t: 0, n: 0, lahm: 0 };
export function tempo(ms) {
  if (ms > 200) return;                        // Pause, Tab im Hintergrund
  TEMPO.t += ms; if (++TEMPO.n < 90) return;
  const avg = TEMPO.t / TEMPO.n; TEMPO.t = TEMPO.n = 0;
  if (avg > 21) { if (++TEMPO.lahm >= 2 && dpr > 1) { dpr = Math.max(1, dpr - 0.25); TEMPO.lahm = 0; resize(); } } else TEMPO.lahm = 0;
}
export const aufloesung = () => dpr;

// Aufwärmen: Der Browser übersetzt jedes Grafik-Programm erst, wenn es zum ersten Mal gebraucht wird, und dabei stockt das Bild.
// Deshalb zeichnen wir hinter dem Ladebild einmal alles, was später auftaucht: das Loch, Staubwolken, die Welle, ein durchsichtiges Haus …
export function aufwaermen(view) {
  const alt = [], gl = renderer.getContext();
  scene.traverse(o => { if (o.isMesh || o.isGroup) { alt.push([o, o.visible, o.frustumCulled]); o.visible = true; o.frustumCulled = false; } });
  for (const b of blocks) { const s = b.list[0].st; for (const l of Object.values(b.L)) { l.leer(); for (let e = 0; e < 4; e++) l.add(e, s[2 * e], s[2 * e + 1]); } }   // von jedem Block ein Ding, in allen Varianten
  camera.updateMatrixWorld(); schatten(view); renderer.render(scene, camera);
  gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));   // wartet, bis der Grafikchip wirklich fertig ist
  for (const [o, v, f] of alt) { o.visible = v; o.frustumCulled = f; }
}

// ein Bild zeichnen
export function zeichne(view, dt) {
  U.uT.value += dt;
  U.uPx.value = renderer.domElement.height / (2 * Math.tan(camera.fov / 2 * DEG));
  camera.updateMatrixWorld(); schatten(view); sichten(camera);
  renderer.render(scene, camera);
}
