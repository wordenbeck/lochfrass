// Lochfrass! – Hauptprogramm: Spieler, Löcher, Gegner, Anzeige, Menüs
import { THREE, scene, objects, MAP, rand, clamp, getBoss, onRoad, U, ERDFARBE } from './kit.js';
import { camera, renderer, initRender, buildWorld, bossReady, sync, aufwaermen, zeichne, resize, tempo, STAT, blocks, aufloesung } from './render.js';
import { TIEF, lochBauen, lochFrisch, lochWeg, lochZeigen, lochBeisst, lochKaut, lochOpfer, lochOpferWeg, lochSchluckt, lochWaechst, setLook, skinColor, skinCss } from './loch.js';
import { FRESSEN } from './mund.js';
import { initEffekte, updateEffekte, puff, puffRing, staub, kruemel, welle } from './effekte.js';
import { walkStep, driveCar, scooterStep, canResume, feldNeu, feldAus, verkehrsZeit, VERKEHR, MELDEN } from './leben.js';
import * as PH from './physics.js';
import { AVATARS } from './avatars.js';

const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const fmt = n => Math.round(n).toLocaleString('de-DE');

// ================= Welten =================
const WORLDS = [
  { id: 'vorstadt', name: 'Vorstadt', gen: 'der Vorstadt', boss: 'Riesenturm' },
  { id: 'bucht', name: 'Sonnenbucht', gen: 'der Sonnenbucht', boss: 'Leuchtturm' },
  { id: 'hof', name: 'Bauernhof', gen: 'des Bauernhofs', boss: 'Windmühle' },
  { id: 'rummel', name: 'Rummelplatz', gen: 'des Rummelplatzes', boss: 'Freifallturm' },
  { id: 'mond', name: 'Mondbasis', gen: 'der Mondbasis', boss: 'Rakete' },
];

// ================= Einstellungen =================
const ROUND_TIME = 120;                         // 2 Minuten wie im Original
const R0 = 0.6;                                 // Startgröße des Lochs
const MODES = {
  klassik: { label: 'Klassik', desc: 'Sammle in 2 Minuten die meisten Punkte. Wer geschluckt wird, ist nach 3 Sekunden wieder dabei.' },
  solo: { label: 'Solo', desc: 'Ohne Gegner: Schluck in 2 Minuten so viel wie möglich.' },
  battle: { label: 'Battle', desc: 'Wer geschluckt wird, ist raus. Das letzte Loch gewinnt, bei Zeitablauf zählen die Punkte.' },
};
const SOLO_STARS = [0.1, 0.35, 0.6];            // Anteil der Welt für 1/2/3 Sterne im Solo-Modus. Der Autopilot schafft schwach 11 %, mittel 38 %, stark 66 %, ein nachgestellter Neuling 28 bis 46 %
// Schwierigkeit: s0/s1 = Tempo der Gegner am Anfang/Ende der Anlaufzeit (ramp, Sekunden)
// verzug = wie viele Sekunden die Gegner hinter dem Fahrplan (weiter unten) herwachsen, voraus = so viele Sekunden will der Rivale dir voraus sein (0: kein Rivale)
// huntDelay = ab wann sie dich im Klassik-Modus jagen, battleHunt = dasselbe im Battle-Modus, jagd/puste = so lange jagen sie, so lange brauchen sie danach Pause
// schon = Schonzeit in Sekunden, nachdem du geschluckt wurdest
// lead = Bremse: Gegner, die schon größer sind als du, wachsen nur mit diesem Anteil weiter (damit kein Bot zum Riesen wird)
// stars = Punkte für 1/2/3 Sterne im Klassik-Modus, als Vielfaches des Weltwerts (mit Combo geht es über 1 hinaus). Mit dem Autopilot eingemessen (Dezember 2026):
// Leicht: 1 Stern schaffen auch Anfänger ab und zu. Überall: 2 Sterne braucht eine gute Runde, 3 Sterne eine sehr gute mit langer Combo
const DIFFS = {
  leicht: { label: 'Leicht', bots: 3, verzug: [16, 28, 40], lead: 0.4, voraus: 0, schon: 20, s0: 0.55, s1: 0.8, ramp: 90, huntPlayer: false, huntDelay: 999, battleHunt: 50, jagd: 4, puste: 10, smart: 0.55,
    stars: [0.15, 0.6, 1.6], desc: 'Gegner bleiben gemütlich und jagen dich nie.',
    bdesc: 'Gegner bleiben gemütlich und jagen dich erst ab Sekunde 50.' },
  normal: { label: 'Normal', bots: 3, verzug: [8, 20, 34], lead: 0.55, voraus: 6, schon: 16, s0: 0.65, s1: 0.92, ramp: 60, huntPlayer: true, huntDelay: 40, battleHunt: 30, jagd: 5, puste: 8, smart: 0.8,
    stars: [0.35, 0.9, 1.5], desc: 'Gegner starten langsam, werden flotter und jagen dich ab Sekunde 40.',
    bdesc: 'Gegner starten langsam, werden flotter und jagen dich ab Sekunde 30.' },
  schwer: { label: 'Schwer', bots: 4, verzug: [2, 10, 18, 28], lead: 0.75, voraus: 7, schon: 9, s0: 0.75, s1: 0.95, ramp: 40, huntPlayer: true, huntDelay: 25, battleHunt: 20, jagd: 7, puste: 5, smart: 0.9,
    stars: [0.3, 0.8, 1.25], desc: '4 Gegner, schnell auf Tempo, jagen dich schon ab Sekunde 25.',
    bdesc: '4 Gegner, schnell auf Tempo, jagen dich ab Sekunde 20.' },
};
const SKINS = [
  { id: 'minze', name: 'Minze', stars: 0, cols: ['#2fd3b9'] },
  { id: 'koralle', name: 'Koralle', stars: 1, cols: ['#ff5a4e'] },
  { id: 'gold', name: 'Gold', stars: 4, cols: ['#ffd23f', '#ff9f1c'], spin: 0.6 },
  { id: 'bonbon', name: 'Bonbon', stars: 9, cols: ['#ff7ac6', '#9b6bff'], spin: 0.8 },
  { id: 'regenbogen', name: 'Regenbogen', stars: 17, rainbow: true, spin: 1 },
  { id: 'lava', name: 'Lava', stars: 30, cols: ['#ff3d00', '#ffb300', '#ff3d00', '#ffe066'], spin: 1.6, pulse: true },
  { id: 'galaxie', name: 'Galaxie', stars: 50, cols: ['#6a5cff', '#00e5ff', '#ff4fd8'], spin: 1.2, pulse: true },
];
const LOOKS = [...SKINS, ...AVATARS];
const BOTS = [['Mampf', '#ff8a3d'], ['Schlürf', '#ffd23f'], ['Krümel', '#9b6bff'], ['Happs', '#4f8bff']];
// ---------- Stufen ----------
// Neun Stufen. Jede macht das Loch um etwa denselben Faktor größer und schaltet eine neue Sorte Dinge frei (ENV.passt).
// Wie lange eine Stufe dauert, bestimmen die XP je Stufe (ENV.xp). Sie sind je Welt mit dem Autopilot eingemessen: gut 13 Sekunden am Anfang, rund 11 ab der Mitte.
const STAGES = [0.6, 0.82, 1.1, 1.6, 2.25, 3.2, 4.95, 7.75, 10.55];   // Loch-Radius am Anfang jeder Stufe
const LOCHNAMEN = ['Mauseloch', 'Gully', 'Kaninchenbau', 'Schlagloch', 'Krater', 'Schacht', 'Schlund', 'Abgrund', 'Schwarzes Loch'];
const UNTERWEGS = 0.35;   // dieser Teil des Wachstums kommt schon beim Fressen, der Rest als Schub beim Aufstieg
const ZULETZT = 0.45;     // nach der letzten Stufe wächst das Loch höchstens noch um diesen Anteil
const AUFSTIEG = 50;      // so viele Punkte mal Stufe gibt es, wenn ein Loch eine Stufe zum ersten Mal erreicht
let AB = [0];             // ab wie vielen XP jede Stufe beginnt
const stufenXp = xp => { AB = xp.reduce((a, x) => [...a, a[a.length - 1] + x], [0]); };
const stufeVon = m => { let i = 0; while (i + 1 < AB.length && m >= AB[i + 1]) i++; return i; };
function radiusFor(m) {
  const i = stufeVon(m), r = STAGES[i];
  if (i + 1 === STAGES.length) return r * (1 + ZULETZT * (1 - Math.exp((AB[i] - m) / 3000)));
  return r * Math.pow(STAGES[i + 1] / r, UNTERWEGS * (m - AB[i]) / (AB[i + 1] - AB[i]));
}
function massFor(r) {   // Umkehrung: wie viele XP für Radius r (zwischen zwei Stufen: kurz vor dem Aufstieg)
  let i = 0; while (i + 1 < STAGES.length && r >= STAGES[i + 1]) i++;
  const k = Math.log(Math.max(1, r / STAGES[i]));
  if (i + 1 === STAGES.length) return AB[i] - 3000 * Math.log(Math.max(0.01, 1 - (Math.exp(k) - 1) / ZULETZT));
  return AB[i] + (AB[i + 1] - AB[i]) * Math.min(0.999, k / Math.log(STAGES[i + 1] / STAGES[i]) / UNTERWEGS);
}
let shownStage = -1;

// ================= Speicher (nur lokal auf dem Gerät) =================
const store = {
  get(k, d) { try { const v = localStorage.getItem('lochfrass-' + k); return v === null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem('lochfrass-' + k, JSON.stringify(v)); } catch {} },
  del(k) { try { localStorage.removeItem('lochfrass-' + k); } catch {} },
};
// Spieler-Profile: jeder hat eigene Sterne, Bestwerte, Punkte und Löcher
const newProfile = name => ({ name, points: 0, rounds: 0, look: 'minze', world: 'vorstadt', mode: 'klassik', diff: 'normal', stars: {}, best: {}, bestAlt: {}, frei: [] });
const newId = () => 'p' + Date.now().toString(36) + Math.floor(Math.random() * 1000);
let PROF = store.get('profiles', null);
if (!PROF || !Array.isArray(PROF.list)) {   // erster Start mit Profilen: alten Spielstand übernehmen
  PROF = { list: [], cur: null };
  const { frei, ...p } = newProfile('Spieler 1'); let any = false;   // ohne frei: Daran erkennt loadProfile einen alten Spielstand
  const take = (oldKey, newKey) => { const s = store.get('stars-1-' + oldKey, 0), b = store.get('best-1-' + oldKey, 0);
    if (s) { p.stars['vorstadt|' + newKey] = s; any = true; } if (b) { p.best['vorstadt|' + newKey] = b; any = true; } };
  take('solo', 'solo');
  for (const d of Object.keys(DIFFS)) { take(d, 'klassik-' + d); take('battle-' + d, 'battle-' + d); }
  if (any) {
    p.look = store.get('skin', 'minze'); p.mode = store.get('mode', 'klassik'); p.diff = store.get('diff', 'normal');
    const id = newId(); PROF.list.push({ id, name: p.name }); PROF.cur = id; store.set('p-' + id, p);
  }
  store.set('profiles', PROF);
}
// Spielstände von vor dem Umbau im Dezember 2026: Farben kosteten weniger Sterne, und Punkte gab es viel mehr.
// Was jemand schon freigespielt hatte, behält er (frei). Alte Bestwerte stehen getrennt daneben (bestAlt), damit neue Rekorde möglich sind.
const FRUEHER = { gold: 3, bonbon: 5, regenbogen: 8, lava: 12, galaxie: 16 };
function loadProfile(id) {
  const alt = store.get('p-' + id, {}), p = { ...newProfile('?'), ...alt };
  if (!alt.frei) { const n = Object.values(p.stars).reduce((s, v) => s + v, 0); p.frei = Object.keys(FRUEHER).filter(k => n >= FRUEHER[k]); p.bestAlt = p.best; p.best = {}; store.set('p-' + id, p); }
  return p;
}
let meId = PROF.cur && PROF.list.some(p => p.id === PROF.cur) ? PROF.cur : null;
let me = meId ? loadProfile(meId) : null;
const saveMe = () => { if (meId) store.set('p-' + meId, me); };
const saveProf = () => store.set('profiles', PROF);
// Wie geht es nach dem Laden weiter? auto = sofort spielen, menu = Hauptmenü, sonst „Wer spielt?“
let boot = null;
try { boot = sessionStorage.getItem('lochfrass-boot'); sessionStorage.removeItem('lochfrass-boot'); } catch {}
const reloadTo = mode => { try { sessionStorage.setItem('lochfrass-boot', mode); } catch {} location.reload(); };

// Sterne: Klassik und Battle je Schwierigkeit, Solo einmal → 21 Sterne pro Welt
let worldId = me && WORLDS.some(w => w.id === me.world) ? me.world : WORLDS[0].id;
const WORLD = WORLDS.find(w => w.id === worldId);
const sKey = (m, d, w = worldId) => w + '|' + (m === 'solo' ? 'solo' : m + '-' + d);
const starsOf = (m, d, w = worldId) => me ? (me.stars[sKey(m, d, w)] || 0) : 0;
const modeMax = m => m === 'solo' ? 3 : Object.keys(DIFFS).length * 3;
const modeStars = (m, w = worldId) => m === 'solo' ? starsOf('solo', null, w) : Object.keys(DIFFS).reduce((s, d) => s + starsOf(m, d, w), 0);
const worldStars = w => Object.keys(MODES).reduce((s, m) => s + modeStars(m, w), 0);
const totalStars = (p = me) => p ? Object.values(p.stars).reduce((s, v) => s + v, 0) : 0;
const MAX_WORLD = Object.keys(MODES).reduce((s, m) => s + modeMax(m), 0), MAX_STARS = MAX_WORLD * WORLDS.length;
let modeKey = me && MODES[me.mode] ? me.mode : 'klassik';
let diffKey = me && DIFFS[me.diff] ? me.diff : 'normal';
const lookById = id => LOOKS.find(l => l.id === id) || SKINS[0];
const lookOk = (l, p = me) => l.avatar ? (p ? p.points : 0) >= l.pts : totalStars(p) >= l.stars || !!p?.frei?.includes(l.id);
const myLook = () => { const l = me ? lookById(me.look) : SKINS[0]; return lookOk(l) ? l : SKINS[0]; };

// ================= Sound: wird im Browser erzeugt, keine Audio-Dateien =================
const SND = (() => {
  let ctx = null, out = null, noiseBuf = null, on = store.get('sound', true), lastPlop = 0, lastRuelps = 0, lastHuch = 0, lastQuiek = 0, lastHupe = 0;
  // iPad: Ton darf erst nach einer Berührung starten, deshalb init() bei jedem Antippen
  function init() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      ctx = new AC(); out = ctx.createGain(); out.gain.value = on ? 0.55 : 0; out.connect(ctx.destination);
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ctx.state !== 'running') ctx.resume();
  }
  const ok = () => ctx && on && ctx.state === 'running';
  function tone(type, f0, f1, dur, vol, delay = 0) {
    if (!ok()) return;
    const t = ctx.currentTime + delay, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(out); o.start(t); o.stop(t + dur + 0.05);
  }
  function noise(dur, vol, freq, delay = 0, art = 'lowpass') {
    if (!ok()) return;
    const t = ctx.currentTime + delay, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noiseBuf; s.loop = true; f.type = art; f.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + Math.min(0.04, dur * 0.25)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(out); s.start(t); s.stop(t + dur + 0.05);
  }
  return {
    init,
    get on() { return on; },
    toggle() { on = !on; store.set('sound', on); if (out) out.gain.value = on ? 0.55 : 0; },
    plop(v, art, m) {   // Kleines klingt hell, Größeres tiefer, und mit jeder Combo-Stufe (m) klettert der Ton nach oben. art: woraus das Ding ist (render.js)
      const now = performance.now(); if (now - lastPlop < 110) return; lastPlop = now;
      const f = 700 / Math.sqrt(v) * [1, 1, 1.12, 1.26, 1.5, 1.68][m] * (0.95 + Math.random() * 0.1); tone('sine', f * 1.8, f * 0.7, 0.13, 0.22);
      if (art === 'mensch') { const q = 0.85 + Math.random() * 0.4; tone('sine', 620 * q, 1180 * q, 0.07, 0.05, 0.02); tone('sine', 1180 * q, 340 * q, 0.24, 0.07, 0.09); }   // „Huiii!“
      else if (art === 'tier') { const q = 0.9 + Math.random() * 0.4; tone('triangle', 900 * q, 1500 * q, 0.06, 0.05, 0.02); tone('triangle', 1500 * q, 760 * q, 0.1, 0.05, 0.08); }
      else if (art === 'blech') { tone('square', 230, 130, 0.08, 0.045); tone('triangle', 1320, 1240, 0.2, 0.05, 0.01); noise(0.09, 0.12, 2600); }
      else if (art === 'laub') noise(0.2, 0.13, 3400, 0.02);
    },
    thud(k) { tone('sine', 150, 38, 0.5, 0.4 + k * 0.3); noise(0.4 + k * 0.4, 0.16 + k * 0.2, 380); },
    levelUp() { [523, 659, 784, 1047].forEach((f, i) => tone('triangle', f, f * 1.01, 0.2, 0.2, i * 0.085)); },
    combo(m) { const f = 520 * Math.pow(1.19, m); tone('square', f, f * 1.5, 0.12, 0.06); tone('triangle', f * 1.5, f * 2, 0.15, 0.1, 0.06); },
    mampf(q, art, i) {   // einmal zubeißen: zwei, drei kurze Knackser hintereinander. Großes knirscht tiefer, Laub raschelt, Blech scheppert
      if (!ok()) return; const f = (art === 'laub' ? 3200 : art === 'blech' ? 2300 : 1500) * (1.15 - 0.45 * q) * (1 - 0.1 * i), v = 0.09 + 0.09 * q;
      for (let k = 0, d = 0; k < 3; k++) { noise(0.045 + 0.02 * q, v * (1 - 0.25 * k), f * (0.85 + Math.random() * 0.4), d, 'bandpass'); d += 0.028 + Math.random() * 0.03; }
      tone('triangle', 190 - 70 * q, 90, 0.07, 0.07); if (art === 'blech') tone('square', 340 + Math.random() * 160, 210, 0.05, 0.022, 0.015);
    },
    zunge() { tone('sine', 260, 920, 0.085, 0.05); noise(0.05, 0.03, 2600, 0, 'bandpass'); },   // fft!
    nagen() { noise(0.035, 0.035, 2600 + Math.random() * 900, 0, 'bandpass'); },
    ruelps() {   // zufriedener kleiner Rülpser nach einem richtig großen Bissen
      const now = performance.now(); if (!ok() || now - lastRuelps < 9000) return; lastRuelps = now;
      const t = ctx.currentTime + 0.03, d = 0.34 + Math.random() * 0.14, o = ctx.createOscillator(), m = ctx.createOscillator(), mg = ctx.createGain(), f = ctx.createBiquadFilter(), g = ctx.createGain(), f0 = 92 + Math.random() * 22;
      o.type = 'sawtooth'; o.frequency.setValueAtTime(f0, t); o.frequency.linearRampToValueAtTime(f0 * 1.35, t + d * 0.35); o.frequency.linearRampToValueAtTime(f0 * 0.72, t + d);
      m.type = 'triangle'; m.frequency.value = 26; mg.gain.value = 24; m.connect(mg); mg.connect(o.frequency);   // flattert
      f.type = 'bandpass'; f.Q.value = 1.1; f.frequency.setValueAtTime(380, t); f.frequency.linearRampToValueAtTime(720, t + d * 0.35); f.frequency.linearRampToValueAtTime(300, t + d);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.34, t + 0.04); g.gain.setValueAtTime(0.34, t + d * 0.6); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      o.connect(f); f.connect(g); g.connect(out); for (const q of [o, m]) { q.start(t); q.stop(t + d + 0.05); }
    },
    huch() {   // erschrockenes Quieken: ein größeres Loch ist ganz nah
      const now = performance.now(); if (now - lastHuch < 7000) return; lastHuch = now;
      tone('sine', 620, 1180, 0.1, 0.1); tone('sine', 1180, 940, 0.16, 0.09, 0.09); tone('sine', 1240, 900, 0.16, 0.05, 0.26);
    },
    quiek() { const now = performance.now(); if (now - lastQuiek < 320) return; lastQuiek = now; const f = 880 + Math.random() * 520; tone('sine', f, f * 1.45, 0.09, 0.07); tone('sine', f * 1.45, f * 1.1, 0.1, 0.055, 0.08); },   // jemand erschrickt
    hupe() { const now = performance.now(); if (now - lastHupe < 1400) return; lastHupe = now; for (const d of [0, 0.19]) for (const f of [392, 494]) tone('square', f, f, 0.14, 0.05, d); },
    plopp() { tone('sine', 180, 640, 0.13, 0.26); tone('sine', 640, 520, 0.08, 0.1, 0.12); },   // taucht wieder auf
    gulp() { tone('sine', 420, 70, 0.45, 0.4); tone('triangle', 260, 50, 0.5, 0.2, 0.05); },
    lose() { [392, 330, 262].forEach((f, i) => tone('triangle', f, f * 0.97, 0.26, 0.2, i * 0.2)); },
    rumble() { noise(3, 0.45, 160); tone('sine', 70, 28, 3, 0.45); },
    gong() { tone('triangle', 660, 654, 1.0, 0.24); tone('sine', 330, 327, 1.5, 0.3); tone('triangle', 990, 984, 0.7, 0.1, 0.02); },
    los() { tone('triangle', 523, 526, 0.12, 0.16); tone('triangle', 784, 790, 0.24, 0.2, 0.12); },
    stern(i) { const f = [659, 784, 1047][i] || 659; tone('triangle', f, f * 1.01, 0.3, 0.2); tone('sine', f * 2, f * 2, 0.35, 0.08, 0.02); },
    tick(hi) { tone('square', hi ? 1320 : 880, hi ? 1320 : 880, 0.08, 0.08); },
    jingle(stars) {
      const seq = stars >= 2 ? [523, 659, 784, 1047, 1319] : stars === 1 ? [523, 659, 784] : [392, 330];
      seq.forEach((f, i) => tone('triangle', f, f, 0.24, 0.2, i * 0.11));
    },
  };
})();
for (const ev of ['pointerdown', 'touchend', 'click', 'keydown']) addEventListener(ev, () => SND.init(), { passive: true });

// ================= Welt bauen =================
$('loadTxt').textContent = 'Baue ' + WORLD.name + ' …';
const WM = await import(`./world-${worldId}.js`);
if (WM.env.erde) [ERDFARBE[0], ERDFARBE[1]] = WM.env.erde.schichten;
WM.create();
stufenXp(WM.env.xp);
const ENV = WM.env, BOSS = getBoss(), ALLE = objects.slice();   // ALLE: alle Dinge der Welt, objects: was noch nicht gefressen ist
// Neues passt immer genau ab dem Aufstieg. Was erst mitten in einer Stufe hineinpassen würde, weil das Loch beim Fressen schon ein Stück wächst, wartet auf die nächste.
// So ist jeder Aufstieg ein Ereignis, die Ansage stimmt, und keine Stufe geht leer aus. ENV.hoch: Ab diesem Maß zählt ein Haus mit drei Stockwerken als großes Haus (Stufe 8).
const GRENZE = STAGES.map(r => r * PH.PASST), KNAPP = GRENZE.map((g, i) => i + 1 < STAGES.length ? g * Math.pow(STAGES[i + 1] / STAGES[i], UNTERWEGS) : g);
for (const o of ALLE) { if (o.boss || (o.link && o.link[0] !== o)) continue;
  let m = PH.gross(o); if (ENV.hoch && o.link?.length > 3 && m > ENV.hoch && m < KNAPP[6]) m = KNAPP[6] * 1.01;
  for (let i = 0; i < 8; i++) if (m > GRENZE[i] && m <= KNAPP[i]) { m = KNAPP[i] * 1.01; break; }
  if (o.link) o.link.sg = m; else o.s = m; }
initRender(ENV);
const WELT = buildWorld(objects);   // alles in die großen Speicherblöcke (render.js)
bossReady(BOSS);
VERKEHR.ampeln = !!ENV.ampeln;
const movers = ALLE.filter(o => o.walk || o.drive || o.scoot), dreher = ALLE.filter(o => o.turn), faders = ALLE.filter(o => o.fade);
const TOTAL = ALLE.length, TOTAL_VALUE = ALLE.reduce((s, o) => s + o.v, 0);
// Anfangszustand merken: Eine neue Runde stellt alles zurück an seinen Platz. Das geht sofort, ohne die Seite neu zu laden.
const START = ALLE.map(o => ({ o, p: o.g.position.clone(), r: o.g.rotation.clone(), walk: o.walk && { ...o.walk }, drive: o.drive && { ...o.drive }, scoot: o.scoot && { ...o.scoot }, ang: o.ang, amp: o.amp }));
function weltAufbauen() {
  PH.init(ENV.gravity ?? -30);
  objects.length = 0;
  for (const s of START) {
    const o = s.o; o.g.position.copy(s.p); o.g.rotation.copy(s.r); o.ang = s.ang; o.amp = s.amp;
    Object.assign(o, { gone: false, ph: 0, body: null, fk: 1, near: false, sunk: false, gepackt: false, weg: false, mitte: null, zellen: null });
    if (s.walk) o.walk = { ...s.walk }; if (s.drive) o.drive = { ...s.drive }; if (s.scoot) o.scoot = { ...s.scoot };
    objects.push(o);
    if (!o.walk && !o.drive && !o.scoot) PH.addStatic(o);   // alles Stehende bekommt einen festen Körper
    if (!o.boss) sync(o);
  }
  Object.assign(BOSS, { sinking: false, wob: 0, t: 0, vy: 0, dustT: 0 }); U.uDeck.value = 1; scene.add(BOSS.g);
  feldNeu(objects);
}
weltAufbauen();

// ================= Löcher (Spieler + Gegner) =================
const AUGEN = `<svg class="auge" viewBox="0 0 100 100" aria-hidden="true"><path d="M31 77 Q33 57 50 57 Q67 57 69 77 Q50 87 31 77 Z" fill="#ff6f91" stroke="#1d2433" stroke-width="4"/><path d="M50 60 V73" stroke="#c94a6c" stroke-width="4" stroke-linecap="round"/><path d="M36 18 H49 V36 Q42.5 41 36 36 Z M51.5 18 H64.5 V34 Q58 39 51.5 34 Z" fill="#fff" stroke="#1d2433" stroke-width="4" stroke-linejoin="round"/>${[[31, 33], [69, 67]].map(([x, p]) => `<g><circle cx="${x}" cy="13" r="17" fill="#fff" stroke="#1d2433" stroke-width="5.5"/><circle cx="${p}" cy="17" r="9" fill="#1d2433"/><circle cx="${p - 4}" cy="12.5" r="3.4" fill="#fff"/></g>`).join('')}</svg>`;   // dasselbe Gesicht wie im Spiel
const lookIcon = (l, size) => `<span class="lk" style="width:${size}px;height:${size}px;background:${skinCss(l)}">${l.avatar ? `<em style="font-size:${Math.round(size * 0.52)}px">${l.emoji}</em>` : AUGEN}</span>`;
const holes = [];
const KEIM = 0.1;   // so klein taucht ein Loch auf, dann wächst es in einer guten halben Sekunde auf seine Größe
const FRISCH = { x: 0, z: 0, mass: 0, score: 0, r: R0, rShow: KEIM, px: 0, pz: 0, speed: 0, alive: true, dead: 0, grace: 2, think: 0, tx: 0, tz: 0, kills: 0, deaths: 0, lastKill: -99,
  stufe: 0, cn: 0, ct: 0, cm: 1, out: false, place: 0, by: null, rel: '', lock: 0, collar: null, tgt: null, closeSince: 0, wig: 0, skip: null, jagt: null, jagdBis: 0, puste: 0, spitze: 0, hunger: 0, schon: 0, satt: 0, hoch: 0, fang: null, fangT: 1, kand: null, kandD: 1e9, nagt: 0, nagO: null };
function makeHole(name, skin, isPlayer) {
  const h = { ...lochBauen(ENV), idx: holes.length, name, skin, isPlayer, ...FRISCH };
  setLook(h, skin);
  if (!isPlayer) { h.tag = document.createElement('div'); h.tag.className = 'tag'; h.tag.textContent = name; h.rand = document.createElement('div'); h.rand.className = 'rand'; h.rand.innerHTML = `<i></i><b style="background:${skinCss(skin)}">${AUGEN}</b>`; document.body.append(h.tag, h.rand); }
  holes.push(h); return h;
}
const zurueck = h => h.isPlayer && diffKey !== 'schwer' ? 1 : 2;   // so viele Stufen kostet es, geschluckt zu werden
// Ist hier Platz für ein Loch der Größe r? Nichts darf im Weg stehen, was noch zu groß ist, und (sicht) auch nichts Hohes zwischen Loch und Kamera
function frei(x, z, r, sicht) {
  return Math.hypot(BOSS.g.position.x - x, BOSS.g.position.z - z) > BOSS.footR + r + 6 && !objects.some(o => { if (o.gone || o.boss || o.drive || o.walk) return false;
    const p = o.mitte || o.g.position, dx = p.x - x, dz = p.z - z; if (PH.gross(o) > r && Math.hypot(dx, dz) < o.rad + r + 0.6) return true;
    return sicht && o.h > 1.8 && dz > 0 && Math.abs(dx) < o.rad * 0.8 + r && o.h > (dz - o.rad * 0.8) * 1.3; });
}
function spawn(h) {
  const r = radiusFor(AB[Math.max(0, h.stufe - zurueck(h))]);
  for (let tries = 0; tries < 80; tries++) {   // weit weg von den anderen, nicht unter einem Haus und mit etwas zu fressen in der Nähe
    h.x = rand(-MAP + 15, MAP - 15); h.z = rand(-MAP + 15, MAP - 15);
    if (holes.every(o => o === h || !o.alive || Math.hypot(o.x - h.x, o.z - h.z) > (tries < 50 ? 35 : 20)) && frei(h.x, h.z, r, h.isPlayer && tries < 60) && (tries > 60 || objects.filter(o => !o.gone && PH.gross(o) < r && Math.hypot((o.mitte || o.g.position).x - h.x, (o.mitte || o.g.position).z - h.z) < 7 + r).length > 4)) break;
  }
  lochOpferWeg(h);
  h.mass = AB[Math.max(0, h.stufe - zurueck(h))]; h.r = radiusFor(h.mass); h.rShow = KEIM; h.lx = null; h.alive = true;   // geschluckt worden: ein oder zwei Stufen zurück
  h.grace = 2.5; h.hunger = 0; h.jagt = null; h.puste = 0; h.grp.visible = true; h.px = h.x; h.pz = h.z; h.lock = 0;
}
// Jede Runde beginnt woanders: neben der Straße, mit genug Kleinkram für das kleinste Loch und ohne ein Haus, das die Sicht verstellt
let letzterBlock = '';
function startPlatz() {
  for (let k = 0; k < 500; k++) {
    const x = rand(-66, 66), z = rand(-66, 66), block = Math.floor(x / 30) + '|' + Math.floor(z / 30); let futter = 0, gut = block !== letzterBlock && !onRoad(x, z, 4) && Math.hypot(BOSS.g.position.x - x, BOSS.g.position.z - z) > 22;
    if (gut) for (const { o, p } of START) {
      const dx = p.x - x, dz = p.z - z, d = Math.hypot(dx, dz); if (o.drive || o.boss) continue;
      if (o.s < 0.6) { if (d < 6.5) futter++; } else if (d < o.rad + 1.5) { gut = false; break; }
      if (o.h > 1.8 && dz > 0 && Math.abs(dx) < o.rad * 0.8 + 1 && o.h > (dz - o.rad * 0.8) * 1.3) { gut = false; break; }
    }
    if (gut && futter >= 6) { letzterBlock = block; return { x, z, px: x, pz: z }; }
  }
  return { x: 0, z: 4, px: 0, pz: 4 };
}
const player = makeHole('Du', myLook(), true);
Object.assign(player, startPlatz());
let bots = [];

initEffekte(ENV);

// ================= Steuerung =================
const keys = {};
addEventListener('keydown', e => { if (e.target.tagName === 'INPUT') return; keys[e.key.toLowerCase()] = true;
  if ((e.key === 'Escape' || e.key.toLowerCase() === 'p') && !e.repeat) running && (paused ? weiter() : pause()); });
addEventListener('keyup', e => keys[e.key.toLowerCase()] = false);
addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
// Finger auflegen und ziehen. Es zählt immer nur EIN Finger: Ein zweiter Finger oder der Handballen stört nicht.
const drag = { on: false, sx: 0, sy: 0, cx: 0, cy: 0, id: null };
const joy = $('joy'), knob = $('knob');
const losGelassen = () => { drag.on = false; drag.id = null; joy.style.display = 'none'; };
renderer.domElement.addEventListener('pointerdown', e => {
  if (drag.on || !running || paused) return;
  hinweis(false); Object.assign(drag, { on: true, sx: e.clientX, sy: e.clientY, cx: e.clientX, cy: e.clientY, id: e.pointerId });
  joy.style.left = e.clientX + 'px'; joy.style.top = e.clientY + 'px'; joy.style.display = 'block'; knob.style.transform = '';
});
addEventListener('pointermove', e => {
  if (!drag.on || e.pointerId !== drag.id) return;
  drag.cx = e.clientX; drag.cy = e.clientY;
  let dx = drag.cx - drag.sx, dy = drag.cy - drag.sy; const l = Math.hypot(dx, dy);
  if (l > 52) { dx *= 52 / l; dy *= 52 / l; }
  if (l > 65) { drag.sx = drag.cx - (drag.cx - drag.sx) * 65 / l; drag.sy = drag.cy - (drag.cy - drag.sy) * 65 / l; joy.style.left = drag.sx + 'px'; joy.style.top = drag.sy + 'px'; }   // Der Finger zieht den Kreis am Rand mit: Umkehren geht sofort
  knob.style.transform = `translate(${dx}px,${dy}px)`;
});
for (const ev of ['pointerup', 'pointercancel']) addEventListener(ev, e => { if (e.pointerId === drag.id) losGelassen(); });
for (const ev of ['touchend', 'touchcancel']) addEventListener(ev, e => { if (!e.touches.length) losGelassen(); }, { passive: true });   // falls das Loslassen verloren ging

// Liegt schon ein Finger auf dem Bildschirm, macht der Browser aus dem Tippen mit einem zweiten keinen Klick. Das holen wir nach, damit Pause auch beim Lenken geht.
addEventListener('pointerup', e => { const b = !e.isPrimary && e.target.closest?.('button'); if (b && b.contains(document.elementFromPoint(e.clientX, e.clientY))) b.click(); });

function moveHole(h, ix, iz, dt, f = 1) {
  const l = Math.hypot(ix, iz); if (l > 1) { ix /= l; iz /= l; }
  const sp = (5 + h.rShow * 0.75) * f;   // klein ≈ 5,5, groß ≈ 13 Einheiten pro Sekunde
  h.x = clamp(h.x + ix * sp * dt, -MAP + h.rShow, MAP - h.rShow);
  h.z = clamp(h.z + iz * sp * dt, -MAP + h.rShow, MAP - h.rShow);
}

// ================= Gegner-KI =================
let D = DIFFS[diffKey], elapsed = 0;
const ramp = () => clamp(elapsed / D.ramp, 0, 1);
function think(b, smart, mayHuntPlayer) {
  let fx = 0, fz = 0, threat = false;
  for (const o of holes) {   // vor Größeren fliehen
    if (o === b || !o.alive || o.r < b.r * SCHLUCKT) continue;
    const d = Math.hypot(o.x - b.x, o.z - b.z);
    if (d < o.r + (b.isPlayer && o.jagt !== b ? 3 : 7)) { fx += (b.x - o.x) / (d || 1); fz += (b.z - o.z) / (d || 1); threat = true; }
  }
  if (threat) {
    let tx = clamp(b.x + fx * 12, -MAP + 8, MAP - 8), tz = clamp(b.z + fz * 12, -MAP + 8, MAP - 8);
    if (Math.hypot(tx - b.x, tz - b.z) < 4) { tx = clamp(b.x - fz * 12, -MAP + 8, MAP - 8); tz = clamp(b.z + fx * 12, -MAP + 8, MAP - 8); }   // in der Ecke: seitlich weg
    b.tx = tx; b.tz = tz; return;
  }
  // Kleinere jagen: ein paar Sekunden lang, dann geht dem Jäger die Puste aus und er lässt eine Weile locker (jagd und puste in DIFFS)
  if (b.jagt && elapsed > b.jagdBis) { b.jagt = null; b.puste = elapsed + D.puste; b.schlapp = 2.2; }
  if (elapsed > b.puste) for (const o of holes) {
    if (o === b || !o.alive || o.grace > 0 || o.r * (SCHLUCKT + 0.05) > b.r) continue;
    if (o.isPlayer && (!mayHuntPlayer || elapsed < o.schon)) continue;
    if (Math.hypot(o.x - b.x, o.z - b.z) < (o.isPlayer && b.rivale ? 36 : modeKey === 'battle' ? 24 : 16)) {   // der Rivale wittert dich von weiter weg
      if (b.jagt !== o) { b.jagt = o; b.jagdBis = elapsed + D.jagd + (modeKey === 'battle' || (o.isPlayer && b.rivale) ? 3 : 0); }
      b.tx = o.x; b.tz = o.z; return; }
  }
  b.jagt = null;
  if (b.isPlayer && !BOSS.gone && !BOSS.sinking && b.rShow >= BOSS.need && Math.random() < smart) {   // Autopilot folgt dem Pfeil zum Endboss
    b.tx = BOSS.g.position.x; b.tz = BOSS.g.position.z; return;
  }
  if (Math.random() > smart) { b.tx = clamp(b.x + rand(-20, 20), -MAP, MAP); b.tz = clamp(b.z + rand(-20, 20), -MAP, MAP); return; }
  const R = b.rShow, skip = b.skip || (b.skip = new Map());
  if (skip.size > 300) skip.clear();
  let best = null, bestVal = 0, curVal = 0;
  for (const o of objects) {   // sonst: lohnendstes Objekt in der Nähe, das ins Loch passt
    if (o.gone || o.boss || PH.gross(o) > R * 0.9) continue;
    const p = o.mitte || o.g.position; if (o.sunk) continue;
    if (skip.get(o) > elapsed) continue;
    if (o.size * 0.5 > R * 0.9) { const q = o.g.quaternion; if (1 - 2 * (q.x * q.x + q.z * q.z) < 0.5) continue; }   // liegt quer: passt erst später
    const val = o.v / (Math.hypot(p.x - b.x, p.z - b.z) + 4);
    if (o === b.tgt) curVal = val;
    if (val > bestVal) { bestVal = val; best = o; }
  }
  if (curVal > bestVal * 0.7) best = b.tgt;   // beim alten Ziel bleiben, wenn es fast genauso gut ist
  if (best) {
    const c = best.ph === 1 && best.body ? best.body.worldCom() : best.mitte || best.g.position;
    let tx = c.x, tz = c.z;
    // dasselbe Ding (oder dasselbe Haus) schon eine Weile direkt dran?
    const same = b.tgt && (best === b.tgt || (best.link && best.link === b.tgt.link));
    if (same && Math.hypot(c.x - b.x, c.z - b.z) < R + best.rad + 0.5) {
      if (!b.closeSince) b.closeSince = elapsed || 0.001;
      else if (elapsed - b.closeSince > 4) { for (const o of best.link || [best]) skip.set(o, elapsed + 8); b.closeSince = 0; }   // klappt nicht: erst mal etwas anderes
    } else b.closeSince = 0;
    if (best.s > R * 0.45) {   // Großes leicht versetzt anfahren: dann kippt es über die Kante ins Loch
      let ax = b.x - c.x, az = b.z - c.z; const l = Math.hypot(ax, az) || 1, off = Math.min(best.rad * 0.3, R * 0.4);
      ax /= l; az /= l;
      if (b.closeSince && elapsed - b.closeSince > 0.8) { b.wig = (b.wig || 0) + 1.3; ax = Math.cos(b.wig) * 1.3; az = Math.sin(b.wig) * 1.3; }   // hängt fest: rundherum wackeln
      tx += ax * off; tz += az * off;
    }
    b.tgt = best; b.tx = tx; b.tz = tz;
  } else { b.tx = rand(-MAP + 10, MAP - 10); b.tz = rand(-MAP + 10, MAP - 10); }
}

// Wohin schaut ein Loch? Erst auf die Gefahr, dann auf ein Loch, das es schlucken kann, sonst auf den nächsten Bissen
const SCHLUCKT = 1.2;   // so viel größer muss ein Loch sein, um ein anderes zu schlucken
function umschauen(h) {
  let art = '', ziel = null, nah = 9 + h.rShow, q = 1; const R = h.rShow;
  for (const o of holes) { if (o === h || !o.alive) continue; const d = Math.hypot(o.x - h.x, o.z - h.z) - o.rShow, gr = o.rShow >= R * SCHLUCKT;
    if ((gr || (R >= o.rShow * SCHLUCKT && art !== 'angst' && o.grace <= 0)) && (d < nah || (gr && art !== 'angst' && d < 9 + R))) { nah = d; art = gr ? 'angst' : 'gier'; ziel = o; } }
  if (!ziel) { const greifbar = R + 1.4 + R * 0.6; nah = 11 + R * 2;   // was passt, findet das Loch vor dir: Es schaut hin und reckt sich, sobald es nah ist
    for (const o of objects) { if (o.gone || o.sunk || PH.gross(o) > R || o.boss) continue; const p = o.mitte || o.g.position, dx = p.x - h.x, dz = p.z - h.z; if (dx > nah || dx < -nah || dz > nah || dz < -nah) continue;
      const d = Math.hypot(dx, dz) * (1 - 0.35 * h.fahrt * (dx * h.fx + dz * h.fz) / (Math.hypot(dx, dz) || 1)); if (d < nah) { nah = d; art = d < greifbar ? 'futter' : 'weit'; ziel = p; q = o.s / R; } } }   // was vor ihm liegt, zählt als näher
  if (h.isPlayer && art === 'angst' && h.blick?.art !== 'angst' && running && !ende) SND.huch();
  h.blick = ziel ? { x: ziel.x, z: ziel.z, art, q } : null;   // q: wie groß der Bissen im Vergleich zum Loch ist
}

// ================= Anzeige =================
const card = $('card'), board = $('board');
const CROWN = '<svg viewBox="0 0 44 34"><path d="M5 30 L3 9 L14 17 L22 4 L30 17 L41 9 L39 30 Z" fill="#ffd23f" stroke="#1d2433" stroke-width="3.5" stroke-linejoin="round"/>' +
  '<path d="M6 25 H38" stroke="#1d2433" stroke-width="3"/><circle cx="22" cy="19" r="3.2" fill="#ff5a4e" stroke="#1d2433" stroke-width="2"/></svg>';
$('crown').innerHTML = CROWN;
// Punkte am Loch: Krümel werden kurz gesammelt und erscheinen als eine Zahl links oder rechts am Rand. Ein ordentlicher Bissen bekommt
// sofort eine eigene große Zahl über dem Loch. Beim Endboss stehen die Punkte in der Meldung, dann schweigen die anderen kurz (sperre).
const POP = { summe: 0, gelb: false, klein: 0, gross: 0, sperre: 0, seite: 1, n: 0 };
function zahl(text, h, gelb, art, dx, dz) {
  const p = amSchirm(h.x + dx * h.rShow, 0.5, h.z + dz * h.rShow), el = document.createElement('div'); el.className = 'pop ' + art; el.textContent = text; if (gelb) el.style.color = '#ffd23f';
  el.style.left = p.x + 'px'; el.style.top = p.y + 'px'; document.body.appendChild(el); setTimeout(() => el.remove(), 850);
}
function punkte(n, h, gelb, gross) {
  POP.seite = -POP.seite;
  if (gross && POP.gross <= 0 && POP.sperre <= 0) { zahl('+' + n, h, gelb, 'gross', POP.seite * 0.3, -0.15); POP.gross = 0.32; }
  else { POP.summe += n; POP.gelb ||= gelb; }
}
function punkteZeigen(dt) {
  POP.klein -= dt; POP.gross -= dt; POP.sperre -= dt;
  if (POP.summe && POP.klein <= 0 && POP.sperre <= 0) { POP.n++; zahl('+' + POP.summe, player, POP.gelb, '', (POP.n % 2 ? 1 : -1) * 1.3, [-0.35, 0, 0.3][POP.n % 3]); POP.summe = 0; POP.gelb = false; POP.klein = 0.4; }
}
function flash(text, immer, dazu) {
  if (ende && !immer) return;   // im Finale bleibt „Zeit um!“ stehen
  const m = $('msg'); m.textContent = text; if (dazu) m.append(Object.assign(document.createElement('small'), { textContent: dazu })); m.style.opacity = 1; m.classList.remove('pop2'); void m.offsetWidth; m.classList.add('pop2');
  clearTimeout(flash.t); flash.t = setTimeout(() => m.style.opacity = 0, dazu ? 2100 : 1500);
}
const dot = h => `<span class="dot" style="background:${skinCss(h.skin)}"></span>`;
function feed(a, b, dbl) {   // Kill-Meldung oben in der Mitte, höchstens 3 gleichzeitig
  const txt = a.isPlayer ? `${dot(a)}Du hast ${dot(b)}${b.name} geschluckt` : b.isPlayer ? `${dot(a)}${a.name} hat ${dot(b)}dich geschluckt`
    : `${dot(a)}${a.name} hat ${dot(b)}${b.name} geschluckt`;
  const el = document.createElement('div'); el.className = 'kf' + (a.isPlayer ? ' me' : b.isPlayer ? ' bad' : '');
  el.innerHTML = txt + (dbl ? ' · <b>Doppel-Kill!</b>' : '');
  const f = $('feed'); f.prepend(el); while (f.children.length > 3) f.lastChild.remove();
  setTimeout(() => el.classList.add('out'), 2800); setTimeout(() => el.remove(), 3300);
}
function showCombo(m) { const c = $('combo'); c.firstChild.textContent = 'COMBO x' + m; c.classList.add('on'); c.classList.remove('bump'); void c.offsetWidth; c.classList.add('bump'); }
const hideCombo = () => $('combo').classList.remove('on');
const sndBtn = $('snd'), paintSnd = () => sndBtn.classList.toggle('off', !SND.on);
sndBtn.onclick = () => { SND.init(); SND.toggle(); paintSnd(); };
paintSnd();
const starStr = n => '★'.repeat(n) + '<span style="color:#e3e6ee">★</span>'.repeat(3 - n);
const starScores = () => D.stars.map(f => Math.round(TOTAL_VALUE * f / 50) * 50);
function findLeader() {   // wer die Krone trägt: meiste Punkte (im Solo niemand)
  if (modeKey === 'solo') return null;
  let best = null;
  for (const h of holes) if (!h.out && h.score > 0 && (!best || h.score > best.score)) best = h;
  return best;
}
// Was ab der neuen Stufe hineinpasst, hüpft in deiner Nähe einmal hoch, in einer Welle vom Loch nach außen. Das ist nur im Bild so, an seinem Platz ändert sich nichts.
const huepfer = [], HUPF = 0.4;
function aufhuepfen(st) {
  huepfer.length = 0; const weit = 10 + STAGES[st] * 5;
  for (const o of objects) { if (o.gone || o.ph !== 0 || o.boss || o.walk || o.drive || o.scoot) continue; const g = PH.gross(o); if (g <= GRENZE[st - 1] || g > GRENZE[st]) continue;
    const p = o.mitte || o.g.position, d = Math.hypot(p.x - player.x, p.z - player.z); if (d < weit) huepfer.push({ o, t: -0.12 - d * 0.55 / weit, h: (o.link ? 0.55 : 0.7) * camZoom(STAGES[st]), x: p.x - player.x, z: p.z - player.z, n: d || 1 }); }
}
function huepfen(dt) {
  for (let i = huepfer.length - 1; i >= 0; i--) { const q = huepfer[i], o = q.o, y = o.g.position.y; q.t += dt; if (q.t < 0) continue;
    const u = q.t / HUPF, w = (u - 1) / 0.55; if (w >= 1 || o.gone || o.ph !== 0) { huepfer.splice(i, 1); if (!o.gone) sync(o); continue; }
    const kipp = (o.link ? 0 : 0.16) * Math.sin(Math.min(1, u) * 6.283); _q0.copy(o.g.quaternion); if (kipp) o.g.quaternion.premultiply(_wq.setFromAxisAngle(_wa.set(q.z / q.n, 0, -q.x / q.n), kipp));   // im Sprung wippt es vom Loch weg und wieder zurück
    o.g.position.y = y + q.h * (u < 1 ? 4 * u * (1 - u) : w * (1 - w)); sync(o); o.g.position.y = y; o.g.quaternion.copy(_q0); }
}
function levelUp(st) {
  flash(`Stufe ${st + 1}!`, false, st + 1 < STAGES.length ? `Jetzt passen ${ENV.passt[st - 1]} rein` : 'Groß genug für den Endboss!');   // was ab jetzt hineinpasst
  const sb = $('sizeBox'); sb.classList.remove('up'); void sb.offsetWidth; sb.classList.add('up');
  SND.levelUp(); welle(skinColor(player.skin, 0)); puffRing(player, 12); aufhuepfen(st);
}
const alt = {};   // zuletzt angezeigte Werte: Das iPad muss nur neu zeichnen, was sich wirklich geändert hat
const txt = (id, v) => { if (alt[id] !== v) { alt[id] = v; $(id).textContent = v; } };
const breite = (id, k) => { const v = (k * 100).toFixed(1) + '%'; if (alt[id] !== v) { alt[id] = v; $(id).style.width = v; } };
function updateHud() {
  const s = Math.max(0, Math.ceil(timeLeft));
  txt('time', Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'));
  $('time').classList.toggle('warn', running && s <= 10);
  txt('score', String(player.score));
  txt('pct', Math.floor(eatenValue / TOTAL_VALUE * 100) + '%');
  txt('alive', holes.filter(h => !h.out).length + ' übrig');
  const st = stufeVon(player.mass);
  txt('holeName', LOCHNAMEN[st]);
  txt('stage', 'Stufe ' + (st + 1));
  if (st + 1 < STAGES.length) {
    const a = AB[st], b = AB[st + 1];
    breite('bar', clamp((player.mass - a) / (b - a), 0, 1));
    txt('xpTxt', `${Math.floor(player.mass - a)} / ${Math.ceil(b - a)} XP`);
  } else { breite('bar', 1); txt('xpTxt', 'MAX'); }
  const bg = skinCss(player.skin); if (alt.bg !== bg) $('bar').style.background = alt.bg = bg;
  const need = BOSS.need, ready = player.rShow >= need;
  $('bossBox').classList.toggle('ready', ready);
  const weg = eatenValue / TOTAL_VALUE;
  txt('bossTxt', bossEaten ? Math.floor(weg * 100) + ' % geschluckt' : BOSS.sinking ? 'Endboss fällt!' : ready ? 'Endboss: jetzt schlucken!' : 'Endboss: ' + WORLD.boss);
  breite('bossBar', bossEaten ? weg : clamp(player.rShow / need, 0, 1));
  leader = findLeader();
  const list = modeKey === 'battle' ? [...holes].sort((a, b) => (a.out - b.out) || (a.out ? a.place - b.place : b.score - a.score))
    : [...holes].sort((a, b) => b.score - a.score);
  const html = list.map(h => `<div class="${h.isPlayer ? 'me' : ''}${h.out ? ' out' : ''}"><span>${h === leader ? `<span class="crown">${CROWN}</span>` : dot(h)}${h.isPlayer && me ? esc(me.name) : h.name}</span><span>${h.score}</span></div>`).join('');
  if (alt.board !== html) board.innerHTML = alt.board = html;
}

// ================= Menüs =================
function hideLoading() { const l = $('loading'); if (l && !l.classList.contains('weg')) { l.classList.add('weg'); setTimeout(() => l.remove(), 500); } }   // Ladebild blendet weich aus
const karte = (html, breit) => { card.className = breit ? 'card breit' : 'card'; card.innerHTML = html; };
function weltWechsel(w, ziel = 'menu') {   // Bild der neuen Welt zeigen und dann neu laden. Nach dem Laden steht dasselbe Bild da, der Wechsel wirkt wie aus einem Guss
  const l = document.createElement('div'); l.id = 'loading'; l.style.backgroundImage = `url(bilder/${w.id}.webp), url(bilder/${w.id}-klein.webp)`;
  l.innerHTML = `<div class="lhole">${AUGEN}</div><div class="ltitle">Lochfrass!</div><div id="loadTxt">Baue ${w.name} …</div>`; $('loading')?.remove(); document.body.append(l);
  const bild = new Image(), los = () => { if (los.weg) return; los.weg = true; reloadTo(ziel); }; bild.onload = () => setTimeout(los, 60); bild.onerror = los; bild.src = `bilder/${w.id}.webp`; setTimeout(los, 1200);
}
// 1. Wer spielt?
function renderWho(edit = false) {
  hideLoading(); $('overlay').style.display = 'flex';
  karte(`
    <h1 class="h1s">Lochfrass!</h1>
    <p class="lvl">Wer spielt?</p>
    <div class="who">${PROF.list.map(p => { const d = loadProfile(p.id), lk = lookById(d.look);
      return `<button class="ptile" data-p="${p.id}">${lookIcon(lookOk(lk, d) ? lk : SKINS[0], 66)}<b>${esc(d.name)}</b><small>🏆 ${fmt(d.points)}</small>${edit ? '<span class="del">✕</span>' : ''}</button>`; }).join('')}
      ${edit ? '' : '<button class="ptile add" id="addP"><span class="plus">+</span><b>Neu</b><small>Spieler anlegen</small></button>'}</div>
    ${PROF.list.length ? `<button class="link" id="editP">${edit ? 'Fertig' : 'Spieler löschen'}</button>` : ''}`, PROF.list.length > 1);
  card.querySelectorAll('[data-p]').forEach(b => b.onclick = () => {
    const id = b.dataset.p, d = loadProfile(id);
    if (edit) {
      if (!confirm(`${d.name} wirklich löschen? Alle Sterne und Punkte von ${d.name} sind dann weg.`)) return;
      PROF.list = PROF.list.filter(p => p.id !== id); store.del('p-' + id);
      if (PROF.cur === id) { PROF.cur = null; meId = null; me = null; }
      saveProf(); return renderWho(PROF.list.length > 0);
    }
    choosePlayer(id);
  });
  const add = $('addP'); if (add) add.onclick = () => renderNew();
  const ed = $('editP'); if (ed) ed.onclick = () => renderWho(!edit);
}
function choosePlayer(id) {
  PROF.cur = id; saveProf();
  const d = loadProfile(id);
  const neu = WORLDS.find(w => w.id === d.world); if (neu && neu.id !== worldId) return weltWechsel(neu);   // andere Welt: neu laden
  meId = id; me = d; modeKey = MODES[me.mode] ? me.mode : 'klassik'; diffKey = DIFFS[me.diff] ? me.diff : 'normal'; D = DIFFS[diffKey];
  setLook(player, myLook()); renderStart();
}
// 2. Neuen Spieler anlegen
function renderNew() {
  karte(`
    <h1 class="h1s">Neuer Spieler</h1>
    <p>Wie heißt du?</p>
    <input id="nm" class="name-in" maxlength="12" autocomplete="off" autocapitalize="words" spellcheck="false" placeholder="Name">
    <p class="small" id="nmErr">&nbsp;</p>
    <div class="btns"><button class="go" id="okN">Weiter</button>${PROF.list.length ? '<button class="go alt" id="backN">Zurück</button>' : ''}</div>`);
  const inp = $('nm'); setTimeout(() => inp.focus(), 50);
  const ok = () => {
    const name = inp.value.trim().slice(0, 12);
    if (!name) { $('nmErr').textContent = 'Bitte einen Namen eingeben.'; return; }
    if (PROF.list.some(p => p.name.toLowerCase() === name.toLowerCase())) { $('nmErr').textContent = 'Den Namen gibt es schon.'; return; }
    const id = newId(), p = newProfile(name); p.world = worldId;
    PROF.list.push({ id, name }); store.set('p-' + id, p); saveProf(); inp.blur(); choosePlayer(id);
  };
  $('okN').onclick = ok; inp.onkeydown = e => { if (e.key === 'Enter') ok(); };
  const back = $('backN'); if (back) back.onclick = () => renderWho();
}
// 3. Hauptmenü: Welt, Modus, Schwierigkeit, Loch
function renderStart() {
  if (!me) return renderWho();
  hideLoading(); $('overlay').style.display = 'flex';
  const solo = modeKey === 'solo', lk = myLook();
  document.body.dataset.mode = modeKey;
  karte(`
    <h1 class="h1s">Lochfrass!</h1>
    <div class="mebar">${lookIcon(lk, 52)}<span><b>${esc(me.name)}</b><small><span class="ganz">🏆 ${fmt(me.points)} Punkte</span> · <span class="ganz">★ ${totalStars()} / ${MAX_STARS}</span></small></span>
      <button class="segb mini" id="who">Wechseln</button></div>
    <div class="sec">Welt</div>
    <div class="worlds">${WORLDS.map(w => `<button class="wcard ${w.id === worldId ? 'on' : ''}" data-w="${w.id}"><img src="bilder/${w.id}-klein.webp" alt="" draggable="false"><span><b>${w.name}</b><small>★ ${worldStars(w.id)}/${MAX_WORLD}</small></span></button>`).join('')}</div>
    <div class="zwei"><div><div class="sec">Modus</div>
    <div class="seg">${Object.entries(MODES).map(([k, m]) =>
      `<button class="segb ${k === modeKey ? 'on' : ''}" data-mode="${k}">${m.label}<small>★ ${modeStars(k)}/${modeMax(k)}</small></button>`).join('')}</div>
    <p class="small">${MODES[modeKey].desc}</p></div>
    <div>${solo ? `<div class="sec">Sterne</div>
    <div class="seg">${SOLO_STARS.map((f, i) => `<span class="segb ziel ${starsOf('solo') > i ? 'on' : ''}">ab ${Math.round(f * 100)} %<small>${starStr(i + 1)}</small></span>`).join('')}</div>
    <p class="small">So viel von der Welt musst du schlucken.</p>` : `<div class="sec">Schwierigkeit</div>
    <div class="seg">${Object.entries(DIFFS).map(([k, d]) =>
      `<button class="segb ${k === diffKey ? 'on' : ''}" data-diff="${k}">${d.label}<small>${starStr(starsOf(modeKey, k))}</small></button>`).join('')}</div>
    <p class="small">${modeKey === 'battle' ? DIFFS[diffKey].bdesc : DIFFS[diffKey].desc}</p>`}</div></div>
    <div class="btns"><button class="go alt" id="looks">${lookIcon(lk, 30)}&nbsp;Mein Loch</button><button class="go" id="start">Los geht's</button></div>
    <p class="small">${FINGER ? 'Finger auflegen und ziehen' : 'Maus gedrückt halten und ziehen oder WASD'}${solo ? '' : ' · <b class="gruen">Grüner Name</b>: kannst du schlucken · <b class="rot">Roter Name</b>: Vorsicht!'}</p>`, true);
  $('who').onclick = () => renderWho();
  card.querySelectorAll('[data-w]').forEach(b => b.onclick = () => { if (b.dataset.w === worldId) return; me.world = b.dataset.w; saveMe(); weltWechsel(WORLDS.find(w => w.id === me.world)); });
  card.querySelectorAll('[data-mode]').forEach(b => b.onclick = () => { modeKey = b.dataset.mode; me.mode = modeKey; saveMe(); renderStart(); });
  card.querySelectorAll('[data-diff]').forEach(b => b.onclick = () => { diffKey = b.dataset.diff; D = DIFFS[diffKey]; me.diff = diffKey; saveMe(); renderStart(); });
  $('looks').onclick = renderLooks;
  $('start').onclick = startGame;
}
// 4. Mein Loch: Farben (mit Sternen) und Avatare (mit Punkten)
function renderLooks() {
  const ts = totalStars(), pts = me.points, nextAv = AVATARS.find(a => a.pts > pts);
  const prevPts = nextAv ? (AVATARS[AVATARS.indexOf(nextAv) - 1]?.pts || 0) : 0;
  const btn = (l, ok, lockTxt) => `<button class="sk ${l.id === myLook().id ? 'on' : ''} ${ok ? '' : 'lock'}" data-look="${l.id}" ${ok ? '' : 'disabled'}>
    <i style="background:${skinCss(l)}">${l.avatar ? `<em>${l.emoji}</em>` : AUGEN}</i><small>${ok ? l.name : lockTxt}</small></button>`;
  karte(`
    <h1 class="h1s">Mein Loch</h1>
    <div class="sec"><span>Farben · mit Sternen</span><span class="tot">★ ${ts} / ${MAX_STARS}</span></div>
    <div class="skins">${SKINS.map(s => btn(s, lookOk(s), 'ab ' + s.stars + '★')).join('')}</div>
    <div class="sec"><span>Avatare · mit Punkten</span><span class="tot">🏆 ${fmt(pts)}</span></div>
    <div class="avs">${AVATARS.map(a => btn(a, pts >= a.pts, 'ab ' + fmt(a.pts))).join('')}</div>
    ${nextAv ? `<p class="small">Noch ${fmt(nextAv.pts - pts)} Punkte bis ${nextAv.emoji} ${nextAv.name}. Jede Runde bringt deine Punkte aufs Konto.</p>
      <div class="prog"><i style="width:${clamp((pts - prevPts) / (nextAv.pts - prevPts), 0, 1) * 100}%"></i></div>` : '<p class="small">Alle Avatare freigespielt!</p>'}
    <button class="go" id="done">Fertig</button>`, true);
  card.querySelectorAll('[data-look]').forEach(b => b.onclick = () => { me.look = b.dataset.look; saveMe(); setLook(player, myLook()); renderLooks(); });
  $('done').onclick = renderStart;
}

// ================= Spielablauf =================
let running = false, paused = false, gespielt = false, timeLeft = ROUND_TIME, eaten = 0, eatenValue = 0, hudT = 0, autopilot = false, lastSec = 99;
const AP = { speed: 1, smart: 1 };   // Autopilot zum Testen; mit weniger Tempo/Klugheit spielt er wie ein Mensch
let shakeT = 0, shakeA = 0, bossEaten = false, endT = 0, ende = false, leader = null;
const T = { car: 0, house: 0, boss: 0 };   // wann zum ersten Mal ein Auto, ein Haus, der Endboss (für Tests)
const camLook = new THREE.Vector3(player.x, 0, player.z);
// Kamera (von Thomas mit den Reglern eingestellt): h = Höhe beim kleinen Loch, tilt = Neigung am Start (90° wäre genau von oben),
// tiltBig = Neigung, sobald das Loch tiltR groß ist, grow = wie stark sie mit dem Loch nach oben fährt, fov = Bildwinkel.
// Zum Ausprobieren das Spiel mit ?kamera hinter der Adresse öffnen, dann gibt es Regler dafür (js/kamera.js)
const CAM = { h: 25.5, tilt: 55, tiltBig: 45, tiltR: 2, grow: 0.35, fov: 46 };
const CAM_TEST = new URLSearchParams(location.search).has('kamera');   // Testmodus mit Reglern: die Zeit läuft nicht ab
const DEG = Math.PI / 180;
// 1 beim kleinen Loch, wird mit dem Radius größer. Ab Radius 9 fährt die Kamera nur noch knapp halb so schnell zurück: Im Finale füllt das Loch sichtbar das Bild
const camZoom = r => Math.max(0.4, 1 + CAM.grow * ((r < 9 ? r : 9 + (r - 9) * 0.4) - R0));
const camTilt = r => { const k = clamp((r - R0) / Math.max(0.1, CAM.tiltR - R0), 0, 1);   // weich von tilt nach tiltBig
  return (CAM.tilt + (CAM.tiltBig - CAM.tilt) * k * k * (3 - 2 * k)) * DEG; };
// Am Anfang einer Runde steht die Kamera kurz dicht vor deinem Loch: Es ploppt auf, leckt sich die Lippen, dann gleitet sie auf die eingestellte Höhe. Steuern kannst du sofort.
const NAH = 0.3, ANFAHRT = 2.1; let anfahrt = ANFAHRT;
const naehe = () => { const k = clamp((anfahrt - 0.7) / (ANFAHRT - 0.7), 0, 1); return NAH + (1 - NAH) * k * k * (3 - 2 * k); };
let fokus = player;   // wem die Kamera folgt: dir, und wenn dich jemand geschluckt hat, solange dem Übeltäter
const kameraHin = h => { const y = CAM.h * camZoom(h.r); camera.position.set(h.x, y, h.z + y / Math.tan(camTilt(h.r))); camLook.set(h.x, 0, h.z - 0.5); };
function kameraStart(k = 1.25) { camLook.set(player.x, 0, player.z - 0.5); camera.position.set(player.x, CAM.h * k, player.z + CAM.h * k / Math.tan(CAM.tilt * DEG)); }
kameraStart();

function startGame() {
  if (gespielt) neueRunde();
  gespielt = true; D = DIFFS[diffKey]; losGelassen();
  const n = modeKey === 'solo' ? 0 : D.bots;
  const v = [...D.verzug].sort(() => Math.random() - 0.5);   // wer heute der Stärkste ist, wechselt
  bots = BOTS.slice(0, n).map(([name, c], i) => { const b = makeHole(name, { cols: [c] }, false); b.verzug = v[i]; b.rivale = D.voraus > 0 && v[i] === Math.min(...v); spawn(b); return b; });
  document.body.dataset.mode = modeKey; document.body.classList.add('spielt');
  hideLoading(); $('overlay').style.display = 'none'; running = true; paused = false; elapsed = 0; anfahrt = 0; kameraStart(NAH); player.mund.leckT = 0; player.mund.leckWann = 0.35;
  flash('Los!'); SND.los(); hinweis(!!me && me.rounds < 2);
}
const FINGER = matchMedia('(pointer: coarse)').matches; if (!FINGER) $('hinweis').lastElementChild.textContent = 'Maus gedrückt halten und ziehen';
const hinweis = an => $('hinweis').classList.toggle('an', an);   // zeigt neuen Spielern, wie man steuert, bis sie sich bewegen
function neueRunde() {   // alles auf Anfang, ohne die Seite neu zu laden
  for (const h of holes.splice(1)) { lochWeg(h); h.tag.remove(); h.rand.remove(); }
  lochOpferWeg(player); bots = []; Object.assign(player, FRISCH, startPlatz()); lochFrisch(player); player.grp.visible = true; fokus = player; $('blende').classList.remove('an');
  weltAufbauen();
  timeLeft = ROUND_TIME; ende = false; elapsed = eaten = eatenValue = endT = shakeT = shakeA = 0; POP.summe = POP.sperre = 0; lastSec = 99; shownStage = -1; leader = null;
  bossEaten = running = paused = gespielt = false; T.car = T.house = T.boss = 0;
  document.body.classList.remove('spielt'); hideCombo(); hinweis(false); kameraStart();
}
// Pause: per Knopf, mit Esc oder P und automatisch, wenn die App in den Hintergrund geht
function pause() {
  if (!running || paused) return;
  paused = true; losGelassen(); hinweis(false);
  karte(`
    <h1 class="h1s">Pause</h1>
    <p>Noch <b>${$('time').textContent}</b> auf der Uhr · <b>${fmt(player.score)}</b> Punkte</p>
    <div class="btns col"><button class="go" id="pgo">Weiter</button><button class="go alt" id="pneu">Neu starten</button><button class="go alt" id="pmenu">Menü</button></div>
    <p class="small">Beim Neustart und im Menü zählt diese Runde nicht.</p>`);
  $('pgo').onclick = weiter; $('pneu').onclick = startGame; $('pmenu').onclick = insMenue;
  $('overlay').style.display = 'flex';
}
function weiter() { if (!paused) return; paused = false; $('overlay').style.display = 'none'; }
function insMenue() { if (neueVersion) return frisch(); neueRunde(); renderStart(); }
$('pause').onclick = pause;
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
const shake = (t, a) => { shakeT = Math.max(shakeT, t); shakeA = Math.max(shakeA, a); };
// Combo: schnell hintereinander fressen gibt mehr Punkte (die XP bleiben gleich, damit das Wachstum fair bleibt).
// Was viel kleiner ist als das Loch, zählt nicht mit und verlängert nur ein bisschen die Zeit. Je höher die Combo, desto schneller muss der nächste Bissen kommen.
const COMBO_TIME = [1.6, 1.6, 1.5, 1.35, 1.2, 1.05], comboMult = n => n >= 30 ? 5 : n >= 20 ? 4 : n >= 12 ? 3 : n >= 5 ? 2 : 1;
const botLead = b => b.r > player.r ? D.lead : 1;   // größer als du? Dann wächst der Gegner langsamer
// Fahrplan: So viele Sekunden nach dem Start ist jede Stufe gedacht. Wer hinterherhinkt, wächst pro Bissen etwas mehr. So kommen auch Jüngere bis zum Endboss.
// Die Gegner folgen demselben Plan, jeder mit seinem eigenen Rückstand (verzug in DIFFS). So bleiben sie in jeder Runde ungefähr gleich stark.
// Einer von ihnen ist dein Rivale: Er will dir immer ein paar Sekunden voraus sein (voraus in DIFFS) und ist dadurch oft eine Stufe größer. Im Finale ziehst du an ihm vorbei.
const FAHRPLAN = [0, 14, 27, 39, 50, 61, 72, 83, 94], FINALE = 82;
const planZeit = m => { const st = stufeVon(m); return st + 1 === STAGES.length ? FAHRPLAN[st] : FAHRPLAN[st] + (FAHRPLAN[st + 1] - FAHRPLAN[st]) * (m - AB[st]) / (AB[st + 1] - AB[st]); };
function aufholen(h) {
  if (stufeVon(h.mass) + 1 === STAGES.length) return h.isPlayer ? 1 : 0.4;
  if (h.isPlayer) return (1 + clamp((elapsed - planZeit(h.mass)) * 0.05, 0, 1)) * (h.mass < h.hoch ? 2 : 1);   // nach dem Geschlucktwerden geht es bis zur alten Größe doppelt so schnell
  const rivale = h.rivale && elapsed < FINALE, soll = rivale ? Math.max(elapsed - h.verzug, planZeit(player.mass) + D.voraus) : elapsed - h.verzug;
  return clamp(1 + (soll - planZeit(h.mass)) * (rivale ? 0.25 : 0.08), 0.25, rivale ? 5 : 2.5) * (rivale ? (h.r > player.r * 1.6 ? 0.3 : 1) : botLead(h));
}
function eat(h, o) {
  h.hunger = 0;
  h.mass += o.v * aufholen(h);
  const zeit = COMBO_TIME[comboMult(h.cn)]; if (o.s >= h.rShow * 0.12) { h.cn++; h.ct = zeit; } else if (h.cn) h.ct = Math.min(zeit, h.ct + 0.35);
  const m = Math.min(comboMult(h.cn), h.isPlayer ? 5 : 2), pts = o.v * m;   // Gegner bekommen höchstens doppelte Punkte
  h.score += pts; lochSchluckt(h, Math.min(1, o.s / h.rShow)); if (o.boss) lochKaut(h, 1, o);
  if (!h.isPlayer) { h.cm = m; return; }
  const vor = eatenValue / TOTAL_VALUE; eaten++; eatenValue += o.v; const nach = eatenValue / TOTAL_VALUE;
  for (const [k, t, n] of [[0.25, 'Ein Viertel ist weg!', 250], [0.5, 'Die Hälfte ist weg!', 500], [0.75, 'Drei Viertel sind weg!', 1000], [0.999, 'Alles leer gefressen!', 3000]]) if (vor < k && nach >= k) { h.score += n; flash(t, false, `+${fmt(n)} Punkte`); }
  if (o.v === 14 && !T.car) T.car = elapsed;
  if (o.fade && !T.house) T.house = elapsed;
  if (m > h.cm) { showCombo(m); SND.combo(m); }
  h.cm = m;
  if (!o.boss) punkte(pts, h, m > 1, o.s >= h.rShow * 0.45 && pts >= 5);
  if (o.v < 25) SND.plop(o.v, o.klang, m);
}
// Der Mund meldet, was er tut (mund.js): bei jedem Zubeißen Krümel und Knacken, nach einem richtig großen Bissen ein Rülpser mit Wolke
const nahDran = h => h.isPlayer || Math.hypot(h.x - player.x, h.z - player.z) < 30 + player.rShow * 4;
FRESSEN.biss = (h, q, i, o) => { if (!h.alive || !nahDran(h)) return;
  if (o?.krume) kruemel(h.x, h.z, h.rShow, Math.round((3 + 5 * q) * (i ? 0.7 : 1)), o.krume);
  if (h.isPlayer && running && !paused) SND.mampf(q, o?.klang, i); };
FRESSEN.nagen = h => { if (!h.alive || !nahDran(h)) return; if (h.nagO?.krume) kruemel(h.x, h.z, h.rShow * 0.8, 2, h.nagO.krume); if (h.isPlayer && running && !paused) SND.nagen(); };
FRESSEN.ruelps = h => { if (!h.alive || !nahDran(h)) return; const R = h.rShow;
  for (let i = 0; i < 4; i++) puff(h.x + (Math.random() - 0.5) * R * 0.4, h.z + R * (0.2 + 0.25 * i), 1, Math.min(2.2, 0.16 + R * 0.13), 0, 1.5708 + (Math.random() - 0.5) * 0.7);
  if (h.isPlayer && running && !paused) { SND.ruelps(); zahl('Rülps!', h, false, 'wort', 1.25, -0.5); } };
function swallowHole(a, b) {   // großes Loch schluckt kleines Loch
  const dbl = elapsed - a.lastKill < 4, pts = 100 + Math.round(b.mass * 0.5) + (dbl ? 50 : 0);
  a.mass += (b.mass * 0.5 + 5) * (a.isPlayer ? 1 : botLead(a)); a.score += pts; a.kills++; a.lastKill = elapsed; lochBeisst(a, b.x - a.x, b.z - a.z, 1); lochOpfer(b, a);
  b.alive = false; b.by = a; b.hoch = Math.max(b.hoch, b.mass); b.cn = 0; b.cm = 1; b.ct = 0;
  if (modeKey === 'battle') { b.out = true; b.place = holes.filter(h => !h.out).length + 1; } else b.dead = 3;
  feed(a, b, dbl);
  if (a.isPlayer) { punkte(pts, a, true, true); flash(dbl ? 'DOPPEL-KILL!' : b.name + ' geschluckt!'); SND.gulp(); shake(0.45, 0.18); }
  if (b.isPlayer) { b.deaths = (b.deaths || 0) + 1; b.schon = elapsed + 3 + D.schon; if (++a.satt > 1 || diffKey !== 'schwer') a.rivale = false;   // Schonzeit: Danach jagt dich erst mal niemand, und der Rivale ist satt
    flash(a.name + ' hat dich geschluckt!'); SND.lose(); hideCombo(); if (modeKey === 'battle') endT = 1.8; }
  else if (modeKey === 'battle' && holes.every(h => h === player || h.out)) endT = 1.2;   // nur noch du übrig: gewonnen
}

// Physik meldet: etwas rutscht ins Loch, ist verschluckt, darf weiterfahren
const eatenNow = [];
const PCB = {
  sink(o, h) {
    const p = o.g.position; if (h.alive) lochBeisst(h, p.x - h.x, p.z - h.z, Math.min(1, o.s / h.rShow));
    if (o.v >= 10) staub(h, p.x, p.z, o.v >= 40 ? 8 : 5, Math.min(2.2, 0.25 + o.rad * 0.2));
    if (h.isPlayer && o.v >= 25 && running) { shake(0.35, 0.1 + Math.min(0.1, o.v / 2000)); SND.thud(Math.min(1, o.v / 300)); }
  },
  eat(o, h) { eatenNow.push([o, h]); },
  schlund(o, h) { if (h.alive) lochKaut(h, Math.min(1, o.s / h.rShow), o); },
  darf: h => running && !ende && h.lock <= 0,   // jetzt mit der Zunge angeln?
  zunge(h) { if (h.isPlayer) SND.zunge(); },
  resume: canResume,
};

function update(dt) {
  if (!CAM_TEST && !ende) timeLeft -= dt;
  elapsed += dt;
  if (timeLeft <= 0 && !ende && !(endT > 0)) { ende = true; endT = 1.7; timeLeft = 0; losGelassen(); flash('Zeit um!', true); SND.gong(); }   // Finale: Die Löcher stehen still, was schon fällt, zählt noch
  if (endT > 0 && (endT -= dt) <= 0) { if (BOSS.sinking && !BOSS.gone && player.alive) endT = 0.1; else return endRound(); }   // der Endboss darf noch ganz verschwinden
  const sec = Math.ceil(timeLeft);
  if (sec !== lastSec) { lastSec = sec; if (sec <= 10 && sec > 0) SND.tick(sec <= 3); }   // Countdown in den letzten 10 Sekunden
  if (player.alive && player.lock <= 0 && !ende) {
    if (autopilot) {
      player.think -= dt; if (player.think <= 0) { think(player, AP.smart, false); player.think = 0.4; }
      const dx = player.tx - player.x, dz = player.tz - player.z, l = Math.hypot(dx, dz); if (l > 0.12) moveHole(player, dx / l, dz / l, dt, AP.speed);
    } else {
      let ix = (keys.d || keys.arrowright ? 1 : 0) - (keys.a || keys.arrowleft ? 1 : 0);
      let iz = (keys.s || keys.arrowdown ? 1 : 0) - (keys.w || keys.arrowup ? 1 : 0);
      if (drag.on) { const dx = drag.cx - drag.sx, dy = drag.cy - drag.sy, l = Math.hypot(dx, dy);
        if (l > 6) { const m = Math.min(l, 52) / 52; ix += dx / l * m; iz += dy / l * m; } }
      if (ix || iz) hinweis(false);
      moveHole(player, ix, iz, dt);
    }
  }
  const k = ramp(), botSpeed = D.s0 + (D.s1 - D.s0) * k, smart = D.smart * (0.6 + 0.4 * k);
  const hunt = modeKey === 'battle' ? elapsed > D.battleHunt : D.huntPlayer && elapsed > D.huntDelay;
  for (const b of bots) {
    if (!b.alive || ende) continue;
    b.think -= dt; if (b.think <= 0) { think(b, smart, hunt); b.think = rand(0.4, 0.7); }
    const dx = b.tx - b.x, dz = b.tz - b.z, l = Math.hypot(dx, dz);
    if (l > 0.12) moveHole(b, dx / l, dz / l, dt, b.schlapp > 0 ? botSpeed * 0.6 : botSpeed);
  }
  for (const h of holes) {
    if (!h.alive) { if (h.isPlayer && !h.out && h.dead < 0.3) $('blende').classList.add('an');   // Bild kurz abdunkeln, dann geht es woanders weiter
      if (!h.out && (h.dead -= dt) <= 0) { spawn(h); if (h.isPlayer) { fokus = h; kameraHin(h); $('blende').classList.remove('an'); flash('Weiter geht\'s!', false, h.stufe ? (zurueck(h) > 1 ? 'Zwei Stufen kleiner' : 'Eine Stufe kleiner') : ''); SND.plopp(); } } continue; }
    h.speed = dt > 0 ? Math.min(30, Math.hypot(h.x - h.px, h.z - h.pz) / dt) : 0; h.px = h.x; h.pz = h.z;
    h.grace -= dt; h.schlapp -= dt; h.hunger += dt; h.nagt -= dt; h.r = radiusFor(h.mass);
    h.rShow += (h.r - h.rShow) * Math.min(1, dt * 4);
    const st = stufeVon(h.mass); if (st !== h.stufe) { if (st > h.stufe) lochWaechst(h); h.stufe = st;
      if (st > h.spitze && !ende) { const n = AUFSTIEG * (st + 1); h.spitze = st; h.score += n; if (h.isPlayer) punkte(n, h, true, true); } }
    if ((h.guckT = (h.guckT || 0) - dt) <= 0) { h.guckT = 0.12; umschauen(h); }
    if (h.ct > 0 && (h.ct -= dt) <= 0) { h.cn = 0; h.cm = 1; if (h.isPlayer) hideCombo(); }   // Combo abgerissen
  }
  for (const a of holes) for (const b of holes) {   // großes Loch frisst kleines Loch
    if (ende || a === b || !a.alive || !b.alive || b.grace > 0 || a.rShow < b.rShow * SCHLUCKT) continue;
    if (Math.hypot(a.x - b.x, a.z - b.z) < a.rShow - b.rShow * 0.3) swallowHole(a, b);
  }
  leben(dt);
  bossUpdate(dt);
  PH.step(dt, holes, objects, PCB);
  if (eatenNow.length) {
    for (const [o, h] of eatenNow) if (h) eat(h, o);
    eatenNow.length = 0;
    for (let i = objects.length - 1; i >= 0; i--) if (objects[i].gone) objects.splice(i, 1);
  }
  const st = stufeVon(player.mass);
  if (st !== shownStage) { if (st > shownStage && shownStage >= 0 && !ende) levelUp(st); shownStage = st; }
}
MELDEN.schreck = (p, h) => { if (h.isPlayer && running) SND.quiek(); };
MELDEN.hupe = p => { if (running && Math.hypot(p.x - player.x, p.z - player.z) < player.rShow + 16) SND.hupe(); };
// Hinter der Ergebniskarte geht das Leben weiter: Wer jetzt noch ins Loch läuft, bringt keine Punkte mehr
function nachspiel(dt) {
  leben(dt); PH.step(dt, holes, objects, PCB); eatenNow.length = 0;
  for (let i = objects.length - 1; i >= 0; i--) if (objects[i].gone) objects.splice(i, 1);
}
// Leute laufen, Fahrzeuge fahren, Karussells drehen sich (im Menü auch schon im Hintergrund)
function leben(dt) {
  verkehrsZeit(dt); const gefahr = gespielt ? holes : [];   // vor dem ersten Spiel ist noch kein Loch zu sehen
  for (const o of movers) { if (o.ph !== 0 || o.gone) continue; if (o.walk) walkStep(o, dt, gefahr); else if (o.drive) driveCar(o, movers, dt, gefahr); else if (o.scoot) scooterStep(o, movers, dt); }
  for (const o of dreher) if (o.ph === 0 && !o.gone) o.ang = (o.ang + o.turn * dt) % 6.28319;
}

// ---------- Endboss: fällt senkrecht ins Loch wie eine Stange ----------
function bossUpdate(dt) {
  const B = BOSS; if (!B || B.gone) return;
  const p = B.g.position;
  if (!B.sinking) {
    if (!player.alive) return;
    const d = Math.hypot(p.x - player.x, p.z - player.z);
    if (d + B.footR < player.rShow) {   // das Loch umschließt den ganzen Turm
      B.sinking = true; B.vy = 0; B.t = 0; PH.removeBody(B); player.lock = 99; B.g.rotation.set(0, 0, 0);
      shake(3, 0.22); SND.rumble(); flash('ENDBOSS!'); puffRing(player, 16);
    } else if (d < player.rShow + B.footR * 0.6 && player.rShow > B.footR * 0.5) B.wob = Math.min(1, (B.wob || 0) + dt * 3);   // noch zu klein: der Turm wackelt nur
    if (B.wob > 0) { B.wob = Math.max(0, B.wob - dt * 1.5); const t = performance.now() / 1000;
      B.g.rotation.set(Math.sin(t * 13) * 0.008 * B.wob, 0, Math.cos(t * 11) * 0.008 * B.wob); }
    return;
  }
  B.t += dt; B.vy -= 22 * dt; p.y += B.vy * dt;
  B.g.rotation.set(Math.sin(B.t * 11) * 0.006, 0, Math.cos(B.t * 9) * 0.006);
  if ((B.dustT = (B.dustT || 0) - dt) <= 0) { B.dustT = 0.08; const a = Math.random() * 6.283;
    puff(p.x + Math.cos(a) * (B.footR + 0.6), p.z + Math.sin(a) * (B.footR + 0.6), 1, 1.3 + Math.random() * 1.2, 0.4, a); }
  if (p.y < -(B.h + 2)) {
    B.gone = true; scene.remove(B.g); bossEaten = true; player.lock = 0; T.boss = elapsed;
    const i = objects.indexOf(B); if (i >= 0) objects.splice(i, 1);
    const vor = player.score; eat(player, B); flash('ENDBOSS GESCHLUCKT!', true, '+' + fmt(player.score - vor) + ' Punkte'); POP.sperre = 1.6; puffRing(player, 18); shake(0.7, 0.3); SND.thud(1);
  }
}

const _v = new THREE.Vector3(), view = { tilt: 0, y: 0, back: 0, x: 0, z: 0 };
// Welt-Punkt → Stelle auf dem Bildschirm in Pixeln (z > 1: hinter der Kamera)
const amSchirm = (x, y, z) => { _v.set(x, y, z).project(camera); return { x: (_v.x + 1) / 2 * innerWidth, y: (1 - _v.y) / 2 * innerHeight, z: _v.z, da: _v.z < 1 && Math.abs(_v.x) < 1.1 && Math.abs(_v.y) < 1.1 }; };
const zeige = (el, an) => { const v = an ? 'block' : 'none'; if (el.style.display !== v) el.style.display = v; };
const stelle = (el, x, y) => { el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; };
// Verdeckt ein Haus den Blick aufs Loch? Blicklinie von der Kamera (Höhe H, Abstand Dz) zum vorderen Teil des Lochs: Ragt das Haus darüber, stört es.
for (const o of [...faders, BOSS]) { const quer = Math.abs(Math.sin(o.g.rotation.y)) > 0.7; o.bx = quer ? o.hw : o.hl; o.bz = quer ? o.hl : o.hw; }   // halbe Breite und Tiefe
const HAEUSER = [...new Set(faders.map(o => o.link || [o]))];   // alle Stockwerke eines Hauses gehören zusammen
const faellt = o => { if (o.gone || o.ph !== 1 || !o.body) return false; if (o.sunk) return true; const v = o.body.linvel(); return v.x * v.x + v.y * v.y + v.z * v.z > 0.36; };   // schneller als 0,6 m/s
// Rundherum zählt ein Streifen von gut zwei Metern mit, damit du auch siehst, was neben dem Loch liegt.
const verdeckt = (o, H, Dz) => { const F = fokus, p = o.g.position, r = F.rShow, v = r * 0.5, nah = p.z - o.bz - F.z - v, x = F.x + (camera.position.x - F.x) * clamp((p.z - F.z) / Dz, 0, 1);   // v: so weit vor der Lochmitte liegt der Punkt, den du sehen sollst, x: Blicklinie neben dem Haus
  return p.z + o.bz > F.z - r * 0.7 - 1.2 && nah < Dz && Math.abs(p.x - x) < o.bx + r + 2.2 && o.h > H * Math.max(0, nah) / (Dz - v); };

// Zu groß fürs Loch: Das Ding neigt sich um w (Richtung und Stärke) und dreht sich dabei um die Kante, die vom Loch weg zeigt. Nur im Bild, an seinem Platz ändert sich nichts.
const _wq = new THREE.Quaternion(), _wa = new THREE.Vector3(), _wp = new THREE.Vector3(), _wd = new THREE.Vector3(), _q0 = new THREE.Quaternion(), _p0 = new THREE.Vector3();
function wackelt(k, w) {
  const n = Math.hypot(w.x, w.z); if (n < 1e-5) return;
  const teile = Array.isArray(k) ? k : [k], fuss = teile[0]; _wq.setFromAxisAngle(_wa.set(w.z / n, 0, -w.x / n), n);
  const rad = fuss.rad * 0.6; _wd.set(fuss.g.position.x - w.x / n * rad, 0, fuss.g.position.z - w.z / n * rad);
  for (const o of teile) { if (o.gone || o.ph !== 0) continue; const g = o.g; _p0.copy(g.position); _q0.copy(g.quaternion);
    g.position.copy(_wp.copy(_p0).sub(_wd).applyQuaternion(_wq).add(_wd)); g.quaternion.premultiply(_wq); sync(o); g.position.copy(_p0); g.quaternion.copy(_q0); }
}

function updateVisuals(dt, now) {
  for (const h of holes) lochZeigen(h, dt, now);
  player.grp.visible = (player.alive || !!player.opfer) && (running || gespielt);   // im Menü ist noch kein Loch da
  // Kamera schräg von hinten, fährt mit dem Loch nach oben und hinten: mit großem Loch siehst du mehr von der Karte
  if (camera.fov !== CAM.fov) { camera.fov = CAM.fov; camera.updateProjectionMatrix(); }
  if (running && !paused) anfahrt += dt;
  fokus = player.alive || !player.by?.alive ? player : player.by;
  const F = fokus, r = F.rShow, tilt = camTilt(r), camY = CAM.h * camZoom(r) * naehe(), camB = camY / Math.tan(tilt), camD = Math.hypot(camY, camB);
  scene.fog.near = 40 + camD * 1.6; scene.fog.far = scene.fog.near + 250;
  // Am Kartenrand gibt es nur Wiese zu sehen: Dort bleibt die Kamera ein Stück zurück, das Loch rückt dafür aus der Bildmitte
  const fh = camera.fov / 2 * DEG, breit = Math.tan(fh) * camD * camera.aspect, unten = camB - camY / Math.tan(tilt + fh), oben = camY / Math.tan(Math.max(0.12, tilt - fh)) - camB, E = MAP + 4;
  const mx = Math.max(0, E - breit * 0.8), zx = F.x + clamp(clamp(F.x, -mx, mx) - F.x, -breit * 0.4, breit * 0.4);
  const zz = F.z + clamp(Math.min(Math.max(F.z, Math.min(0, oben * 0.5 - E)), Math.max(0, E - unten * 0.8)) - F.z, -unten * 0.42, oben * 0.26);
  const k3 = Math.min(1, dt * (anfahrt < ANFAHRT + 0.5 ? 7 : 3)), k5 = Math.min(1, dt * 5), c = camera.position;
  c.x += (zx - c.x) * k3; c.y += (camY - c.y) * k3; c.z += (zz + camB - c.z) * k3;
  camLook.x += (zx - camLook.x) * k5; camLook.y += (0 - camLook.y) * k5; camLook.z += (zz - 0.5 - camLook.z) * k5;
  camera.lookAt(camLook);
  if (shakeT > 0) { shakeT -= dt; const a = shakeA * Math.min(1, shakeT / 0.25) * camD / 16.7;
    c.x += (Math.random() - 0.5) * a; c.y += (Math.random() - 0.5) * a; if (shakeT <= 0) shakeA = 0; }
  camera.updateMatrixWorld();
  updateEffekte(dt, player);
  if (running) { punkteZeigen(dt); if (player.cm > 1 && player.ct > 0) $('combo').lastChild.firstChild.style.transform = `scaleX(${(player.ct / COMBO_TIME[player.cm]).toFixed(2)})`; }
  if (BOSS.anim && !BOSS.gone) BOSS.anim(dt, now / 1000);   // z. B. Windmühlenflügel, Leuchtturm-Licht
  U.uSink.value = 1 / (r * TIEF);

  // Neue Standorte an den Grafikchip melden: was läuft, fährt, sich dreht oder gerade fällt
  for (const o of movers) if (o.ph === 0 && !o.gone) sync(o);
  for (const o of dreher) if (o.ph === 0 && !o.gone) sync(o);
  for (const o of PH.active) {
    const heim = holes[o.home]; o.sinkK = 1 / ((heim ? heim.rShow : r) * TIEF);
    if (o.walk) { const q = o.g.quaternion, kippt = o.g.position.y < -0.1 || 1 - 2 * (q.x * q.x + q.z * q.z) < 0.93;   // wer kippt, strampelt
      o.ang = (o.ang + dt * (kippt ? 24 : 10)) % 6.28319; o.amp += ((kippt ? 1.2 : 0.5) - o.amp) * Math.min(1, dt * 12); }
    else if (o.drive) o.ang = (o.ang + (o.drive.v ?? 4) * dt / 0.4) % 6.28319;
    else if (o.amp < 0) o.amp = 0;   // schwimmt nicht mehr
    sync(o);
  }
  for (const o of PH.beruhigt) if (!o.gone) sync(o);
  PH.beruhigt.length = 0;
  for (const [k, w] of PH.wackler) wackelt(k, w);
  huepfen(dt);

  // Häuser zwischen Kamera und Loch durchsichtig machen, immer das ganze Haus
  const H = c.y, Dz = Math.max(1, c.z - F.z), k8 = Math.min(1, dt * 8);
  for (const haus of HAEUSER) {
    let weg = gespielt && haus.some(o => !o.gone && verdeckt(o, H, Dz));
    if (weg && haus.some(faellt)) haus.sturz = 0.6; else if (haus.sturz > 0) haus.sturz -= dt;   // kippt oder sinkt es gerade, willst du es sehen
    if (haus.sturz > 0) weg = false;
    const unten = weg && haus.find(o => !o.gone);   // vom Haus bleibt ein Hauch Erdgeschoss, der Rest macht die Sicht ganz frei
    for (const o of haus) {
      const ziel = !weg ? 1 : o === unten ? 0.28 : 0.06; if (o.gone || o.fk === ziel) continue;
      o.fk += (ziel - o.fk) * k8; if (Math.abs(o.fk - ziel) < 0.02) o.fk = ziel; sync(o);
    }
  }
  if (!BOSS.gone) {
    const ziel = gespielt && !BOSS.sinking && verdeckt(BOSS, H, Dz) ? 0.28 : 1;
    if (BOSS.fk !== ziel) { BOSS.fk += (ziel - BOSS.fk) * k8; if (Math.abs(BOSS.fk - ziel) < 0.02) BOSS.fk = ziel; U.uDeck.value = BOSS.fk; }
  }

  // Krone über dem Loch mit den meisten Punkten
  const cr = $('crown'), kr = running && leader && leader.alive ? amSchirm(leader.x, 0.5, leader.z - leader.rShow * 1.4) : null;
  zeige(cr, kr && kr.da); if (kr && kr.da) stelle(cr, kr.x, kr.y - (leader.isPlayer ? 2 : 22));
  // Pfeil zum Endboss, sobald du groß genug bist und er nicht im Bild ist
  const arrow = $('arrow'); let weit = false;
  if (running && !bossEaten && !BOSS.sinking && r >= BOSS.need) {
    const bp = amSchirm(BOSS.g.position.x, 0, BOSS.g.position.z), cx = innerWidth / 2, cy = innerHeight / 2; let vx = bp.x - cx, vy = bp.y - cy;
    if (bp.z > 1) { vx = -vx; vy = -vy; }
    if (bp.z > 1 || Math.abs(vx) > cx - 60 || Math.abs(vy) > cy - 60) { weit = true;
      const k = Math.min((cx - 60) / Math.abs(vx || 1), (cy - 70) / Math.abs(vy || 1)); stelle(arrow, cx + vx * k, cy + vy * k);
      arrow.firstElementChild.style.transform = `rotate(${Math.atan2(vy, vx)}rad)`; }
  }
  zeige(arrow, weit);
  for (const b of bots) {
    const p = b.alive ? amSchirm(b.x, 0.5, b.z - b.rShow * 1.4) : null; zeige(b.tag, p && p.da);
    // grün = Beute (du kannst es schlucken), rot = Gefahr (es kann dich schlucken)
    const rel = !player.alive ? '' : r >= b.rShow * SCHLUCKT ? 'prey' : b.rShow >= r * SCHLUCKT ? 'danger' : '';
    if (rel !== b.rel) { b.rel = rel; b.tag.className = 'tag ' + rel; b.rand.className = 'rand ' + rel; }
    if (p && p.da) stelle(b.tag, p.x, p.y);
    randZeigen(b, running && !ende && p && rel && b.grace <= 0 ? amSchirm(b.x, 0, b.z) : null);
  }
  Object.assign(view, { tilt, y: camY, back: camB, x: F.x, z: F.z });
}

// Ist ein Gegner in der Nähe, aber nicht im Bild? Dann schaut sein Gesicht vom Bildrand herein, grün umrandet als Beute, rot als Gefahr
function randZeigen(b, p) {
  const rx = p ? Math.abs(p.x - innerWidth / 2) : 0, ry = p ? Math.abs(p.y - innerHeight / 2) : 0, raus = !!p && (p.z > 1 || rx > innerWidth / 2 + 6 || ry > innerHeight / 2 + 6) && Math.hypot(b.x - player.x, b.z - player.z) < 34 + 7 * Math.max(player.rShow, b.rShow);
  zeige(b.rand, raus); if (!raus) return;
  const cx = innerWidth / 2, cy = innerHeight / 2, dreh = p.z > 1 ? -1 : 1, vx = (p.x - cx) * dreh, vy = (p.y - cy) * dreh, k = Math.min((cx - 40) / Math.abs(vx || 1), (cy - 40) / Math.abs(vy || 1));
  const x = cx + vx * k; let y = cy + vy * k; if (y < 190 && (x < 270 || x > innerWidth - 230)) y = 190;   // nicht unter die Anzeigen oben links und rechts
  stelle(b.rand, x, y); b.rand.firstElementChild.style.transform = `rotate(${Math.atan2(vy, vx)}rad) translate(29px)`;
}

function podium(ranked, sub) {   // Siegerpodest: Platz 2 links, 1 in der Mitte, 3 rechts
  return `<div class="podium">${[1, 0, 2].filter(i => ranked[i]).map(i => { const h = ranked[i];
    return `<div class="pod p${i + 1} ${h.isPlayer ? 'me' : ''}">${i === 0 ? `<div class="pcrown">${CROWN}</div>` : ''}
      <i style="background:${skinCss(h.skin)}">${h.skin.avatar ? `<em>${h.skin.emoji}</em>` : AUGEN}</i><b>${h.isPlayer && me ? esc(me.name) : h.name}</b><small>${sub(h)}</small><div class="step">${i + 1}</div></div>`; }).join('')}</div>`;
}
// Was winkt als Nächstes? Links der nächste Stern (oder die nächste Aufgabe), rechts das nächste Aussehen, beides mit Balken
function ziele(stars, pct, place) {
  const hat = starsOf(modeKey, diffKey), n = Math.max(hat, stars), Z = [], balken = (text, k) => Z.push(`<div class="ziel"><span>${text}</span><div class="prog"><i style="width:${(clamp(k, 0.02, 1) * 100).toFixed(0)}%"></i></div></div>`);
  if (n < 3) {
    const st = `${n + 1}. Stern`;
    if (modeKey === 'klassik') { const thr = starScores()[n]; balken(`Noch <b>${fmt(thr - player.score)}</b> Punkte bis zum ${st}`, player.score / thr); }
    else if (modeKey === 'solo') balken(`Noch <b>${Math.max(1, Math.ceil((SOLO_STARS[n] - pct) * 100))} %</b> bis zum ${st}`, pct / SOLO_STARS[n]);
    else balken(n === 0 ? 'Werde Zweiter für den 1. Stern' : n === 1 ? 'Gewinne für den 2. Stern' : 'Gewinne mit 2 Kills für den 3. Stern', n === 2 ? player.kills / 3 + (place === 1 ? 0.33 : 0) : (holes.length - place) / (holes.length - 1) * 0.9);
  } else {
    const ds = Object.keys(DIFFS), d = modeKey === 'solo' ? null : ds.slice(ds.indexOf(diffKey) + 1).find(k => starsOf(modeKey, k) < 3);
    const w = d ? null : WORLDS.filter(q => q.id !== worldId && worldStars(q.id) < MAX_WORLD).sort((a, b) => worldStars(b.id) - worldStars(a.id))[0];
    if (d) balken(`Alle 3 Sterne! Weiter auf <b>${DIFFS[d].label}</b>`, starsOf(modeKey, d) / 3);
    else if (w) balken(`Alle 3 Sterne! Weiter: <b>${w.name}</b> (${worldStars(w.id)} von ${MAX_WORLD})`, worldStars(w.id) / MAX_WORLD);
  }
  const s = SKINS.find(l => !lookOk(l)), a = AVATARS.find(l => !lookOk(l)), ts = totalStars();
  const vs = s ? Math.max(...SKINS.filter(l => l.stars < s.stars).map(l => l.stars)) : 0, va = a ? Math.max(0, ...AVATARS.filter(l => l.pts < a.pts).map(l => l.pts)) : 0;
  const ks = s ? (ts - vs) / (s.stars - vs) : -1, ka = a ? (me.points - va) / (a.pts - va) : -1;   // das, was näher ist
  if (a && ka >= ks) balken(`Noch <b>${fmt(a.pts - me.points)}</b> Punkte bis ${a.emoji} ${a.name}`, ka);
  else if (s) balken(`Noch <b>${s.stars - ts}</b> ${s.stars - ts === 1 ? 'Stern' : 'Sterne'} bis zur Farbe ${s.name}`, ks);
  return Z.length ? `<div class="ziele">${Z.join('')}</div>` : '';
}
function endRound() {
  if (!running) return;
  running = false; document.body.classList.remove('spielt'); losGelassen(); hideCombo(); hinweis(false); $('crown').style.display = 'none';
  const solo = modeKey === 'solo', battle = modeKey === 'battle';
  const ranked = battle ? [...holes.filter(h => !h.out).sort((a, b) => b.score - a.score), ...holes.filter(h => h.out).sort((a, b) => a.place - b.place)]
    : [...holes].sort((a, b) => b.score - a.score);
  const place = ranked.indexOf(player) + 1, pct = eatenValue / TOTAL_VALUE;
  let stars, rule;
  if (solo) { stars = SOLO_STARS.filter(f => pct >= f).length; rule = 'Sterne ab ' + SOLO_STARS.map(f => Math.round(f * 100) + '%').join(' / '); }
  else if (battle) { stars = place === 1 ? (player.kills >= 2 ? 3 : 2) : place === 2 ? 1 : 0; rule = '★ Top 2 · ★★ Sieg · ★★★ Sieg mit 2 Kills'; }
  else { const thr = starScores(); stars = thr.filter(s => player.score >= s).length; rule = 'Sterne ab ' + thr.map(fmt).join(' / ') + ' Punkten'; }
  // Ergebnis im Profil speichern: Sterne, Bestwert, Punkte aufs Konto, neu Freigeschaltetes
  let best = 0, frueher = 0, unlocked = [];
  if (me) {
    const vorher = LOOKS.filter(l => lookOk(l)), key = sKey(modeKey, diffKey);
    if (stars > (me.stars[key] || 0)) me.stars[key] = stars;
    best = Math.max(solo ? Math.floor(pct * 100) : player.score, me.best[key] || 0); me.best[key] = best; frueher = me.bestAlt[key];
    me.points += player.score; me.rounds++;
    unlocked = LOOKS.filter(l => lookOk(l) && !vorher.includes(l));
    saveMe();
  }
  const title = !solo && place === 1 ? 'Gewonnen!' : battle && player.out ? 'Ausgeschieden!' : 'Zeit um!';
  const kills = h => h.kills + (h.kills === 1 ? ' Kill' : ' Kills');
  const sub = battle ? h => h.out ? 'raus' : kills(h) : h => fmt(h.score) + ' Punkte';
  karte(`
    <h1>${title}</h1>
    <div class="zwei mitte"><div>${solo ? `<div class="big">${Math.floor(pct * 100)}%</div><p>${WORLD.gen} geschluckt</p>` : podium(ranked, sub)}
    ${battle ? `<div id="ranks">${ranked.map((h, i) => `<div><span>${i + 1}. ${h.isPlayer && me ? esc(me.name) : h.name}</span><span>${h.out ? (h.by.isPlayer ? 'von dir' : 'von ' + h.by.name) + ' geschluckt' : kills(h)}</span></div>`).join('')}</div>` : ''}</div>
    <div><div class="stars">${[0, 1, 2].map(i => `<span class="${i < stars ? 'an' : 'off'}" style="--i:${i}">★</span>`).join('')}</div>
    <p><b>${fmt(player.score)} Punkte</b>${solo ? '' : ` · <span class="ganz">Platz ${place} von ${holes.length}</span> · ${D.label}`}
      ${solo ? '' : `<br>${Math.floor(pct * 100)}% ${WORLD.gen} geschluckt`}${bossEaten ? '<br><b>Endboss besiegt!</b>' : ''}
      ${battle && player.out ? `<br>${player.by.name} hat dich geschluckt` : ''}</p>
    ${me ? `<p class="konto">+${fmt(player.score)} aufs Konto von ${esc(me.name)}<br>jetzt 🏆 ${fmt(me.points)}</p>` : ''}
    ${unlocked.length ? `<div class="unlock">Neu freigeschaltet: ${unlocked.map(l => `<span class="ganz">${l.emoji ? l.emoji + ' ' : ''}${l.name}</span>`).join(', ')}!<br><small>Aussuchen unter „Mein Loch“</small></div>` : ''}
    <p class="small">Bestwert ${solo ? best + '%' : fmt(best)}${frueher ? ` · nach alten Regeln ${solo ? frueher + '%' : fmt(frueher)}` : ''}<br>${rule}</p></div></div>
    ${me ? ziele(stars, pct, place) : ''}
    <div class="btns"><button class="go" id="again">Nochmal</button><button class="go alt" id="menu">Menü</button></div>`, true);
  $('again').onclick = startGame;
  $('menu').onclick = insMenue;
  $('overlay').style.display = 'flex';
  if (place === 1 && !solo || stars > 1) player.froh = 6;   // freut sich hinter der Karte mit
  SND.jingle(stars); for (let i = 0; i < stars; i++) setTimeout(() => { if (!running) SND.stern(i); }, 750 + i * 300);
  if ((!solo && place === 1) || stars === 3 || unlocked.length) konfetti();
}
function konfetti() {   // kleine Belohnung für einen Sieg, drei Sterne oder etwas neu Freigeschaltetes
  const F = ['#ff5a4e', '#ffd23f', '#2fd3b9', '#4f8bff', '#ff7ac6', '#9b6bff'], k = document.createElement('div'); k.className = 'konfetti';
  k.innerHTML = Array.from({ length: 90 }, (_, i) => `<i style="left:${rand(0, 100).toFixed(1)}%;background:${F[i % 6]};--x:${rand(-120, 120).toFixed(0)}px;--d:${rand(-900, 900).toFixed(0)}deg;animation-duration:${rand(2.4, 4.8).toFixed(2)}s;animation-delay:${rand(0, 1).toFixed(2)}s"></i>`).join('');
  $('overlay').prepend(k); setTimeout(() => k.remove(), 6000);
}

// ================= Offline-Modus =================
// sw.js legt das Spiel auf dem Gerät ab und holt neue Versionen. Er läuft nur im Internet: Auf dem eigenen Rechner würde er beim Basteln
// alte Dateien zeigen (zum Testen dort ?sw an die Adresse hängen).
let neueVersion = false, beruehrt = false;
const HELFER = (location.protocol === 'https:' || new URLSearchParams(location.search).has('sw')) && navigator.serviceWorker;
function frisch() {   // neue Version laden und an derselben Stelle weitermachen
  neueVersion = false; try { sessionStorage.setItem('lochfrass-frisch', Date.now()); } catch {}
  weltWechsel(WORLD, me && !document.querySelector('.who') ? 'menu' : '');
}
if (HELFER) {
  const eigene = (document.querySelector('script[type=module]').src.match(/~(\d+)/) || [])[1];   // Nummer der Version, die gerade läuft (siehe sw.js)
  let zuletzt = 0; try { zuletzt = +sessionStorage.getItem('lochfrass-frisch') || 0; } catch {}
  const eben = Date.now() - zuletzt < 20000, fragen = () => HELFER.ready.then(r => r.active.postMessage('pruefen'));
  HELFER.addEventListener('message', e => {
    const { nr, stand } = e.data, d = stand && new Date(stand);
    $('offline').textContent = (eben ? '✓ Neue Version geladen' : '✓ Läuft auch ohne Internet') + (d && !isNaN(d) ? ' · Stand ' + d.toLocaleString('de-DE', { day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' }) : '');
    $('offline').classList.add('an');
    if (eigene && nr !== eigene) { neueVersion = true; if (!beruehrt && !running && !eben) frisch(); }   // Es tippt noch niemand: gleich übernehmen. Sonst beim nächsten Gang ins Menü
  });
  HELFER.startMessages?.(); HELFER.addEventListener('controllerchange', fragen);
  HELFER.register('sw.js').then(fragen).catch(() => {});
  addEventListener('pointerdown', () => { beruehrt = true; }, true);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { beruehrt = false; fragen(); } });   // Das iPad behält die App lange im Speicher: beim Zurückkommen nachsehen
  navigator.storage?.persist?.().catch(() => {});   // Spielstände und Dateien bitte nicht aufräumen
}

updateVisuals(0, performance.now()); aufwaermen(view);
if (boot === 'menu' && me) renderStart();
else renderWho();
let last = performance.now();
function loop(now) {
  const ms = now - last, dt = Math.min(0.05, ms / 1000); last = now;
  if (running && !paused) update(dt); else if (!running) (gespielt ? nachspiel : leben)(dt);
  for (const o of PH.geweckt) feldAus(o);
  PH.geweckt.length = 0;
  updateVisuals(paused ? 0 : dt, now);
  if ((hudT -= dt) <= 0) { updateHud(); hudT = 0.1; }
  zeichne(view, dt); tempo(ms);
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
addEventListener('resize', resize);
// Das iPad kann einer App im Hintergrund den Grafikspeicher wegnehmen. Dann hilft nur ein frischer Start.
renderer.domElement.addEventListener('webglcontextlost', e => { e.preventDefault(); reloadTo('menu'); });

// Test-Helfer: __lf.mode('solo') wählt den Modus, __lf.sim(120, true) spielt eine Runde im Schnelldurchlauf mit Autopilot
window.__lf = { CAM, SND, startPlatz, scene, player, holes, objects, ALLE, START: new Map(START.map(s => [s.o, s.p])), TOTAL, TOTAL_VALUE, WELT, STAT, blocks, U, camera, renderer, starScores, PH, BOSS, startGame, neueRunde, pause, weiter, aufloesung,
  get running() { return running; }, get elapsed() { return elapsed; },
  xp(l) { if (l) stufenXp(l); return AB; },   // XP je Stufe ausprobieren
  mode(m, d = diffKey) { modeKey = m; diffKey = d; D = DIFFS[d]; },
  ap(speed = 1, smart = 1) { AP.speed = speed; AP.smart = smart; },
  auto(on = true) { autopilot = on; if (!running) startGame(); },   // Autopilot in Echtzeit (zum Zuschauen)
  look(id) { setLook(player, lookById(id)); },
  bild(dt, uhr) { updateVisuals(dt, uhr); },   // ein Bild weiterrechnen (für Zeitlupen, solange Pause ist)
  waechst: lochWaechst, beisst: lochBeisst, schluckt(h, q, o) { lochKaut(h, q, o); lochSchluckt(h, q); }, zeichnen() { zeichne(view, 0); },
  view(x, z, R) {   // Kamera sofort an eine Stelle setzen (für Vergleichsbilder)
    gespielt = true; Object.assign(player, { x, z, r: R, rShow: R, mass: massFor(R) });
    const y = CAM.h * camZoom(R); camera.position.set(x, y, z + y / Math.tan(camTilt(R))); camLook.set(x, 0, z - 0.5);
  },
  sim(sec, auto = false) {
    autopilot = auto; if (!running) startGame();
    const reach = [], t0 = performance.now();   // wann welche Stufe erreicht wurde (Sekunden)
    for (let t = 0; t < sec && running; t += 1 / 30) {
      update(1 / 30);
      for (let s = stufeVon(player.mass); s > 0 && !reach[s]; s--) reach[s] = +elapsed.toFixed(1);
    }
    autopilot = false;
    return { t: Math.round(elapsed), ms: Math.round(performance.now() - t0), score: player.score, pct: Math.round(eatenValue / TOTAL_VALUE * 100), r: player.r.toFixed(2),
      kills: player.kills, deaths: player.deaths || 0, firstCar: Math.round(T.car), firstHouse: Math.round(T.house), boss: Math.round(T.boss),
      stufen: reach.slice(1),
      bots: bots.map(b => b.name + ':' + b.score + (b.out ? ' raus' : '')), active: PH.activeCount(), stars: starScores(), total: TOTAL_VALUE };
  } };

// Kamera-Regler zum Ausprobieren: das Spiel mit ?kamera hinter der Adresse öffnen
if (CAM_TEST) import('./kamera.js').then(m => m.regler({ CAM,
  stages: STAGES.map((r, i) => [r, 'Stufe ' + (i + 1)]),
  size: () => player.rShow,
  setSize(r) { player.mass = massFor(r); if (!running) player.r = player.rShow = r; } }));
