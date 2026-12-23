// Lochfrass! – Hauptprogramm: Spieler, Löcher, Gegner, Anzeige, Menüs
import { THREE, scene, objects, MAP, rand, clamp, getBoss, U } from './kit.js';
import { camera, renderer, initRender, buildWorld, bossReady, sync, aufwaermen, zeichne, resize, tempo, STAT, blocks, aufloesung } from './render.js';
import { TIEF, lochBauen, lochWeg, lochZeigen, setLook, skinColor, skinCss } from './loch.js';
import { initEffekte, updateEffekte, puff, puffRing, welle } from './effekte.js';
import { walkStep, driveCar, scooterStep, canResume, feldNeu, feldAus, verkehrsZeit, VERKEHR } from './leben.js';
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
const SOLO_STARS = [0.25, 0.5, 0.8];            // Anteil der Welt für 1/2/3 Sterne im Solo-Modus
// Schwierigkeit: s0/s1 = Tempo der Gegner am Anfang/Ende der Anlaufzeit (ramp, Sekunden)
// grow = wie schnell Gegner wachsen (1 = so schnell wie du), huntDelay = ab wann sie dich im Klassik-Modus jagen, battleHunt = dasselbe im Battle-Modus
// lead = Bremse: Gegner, die schon größer sind als du, wachsen nur mit diesem Anteil weiter (damit kein Bot zum Riesen wird)
// stars = Punkte für 1/2/3 Sterne im Klassik-Modus, als Vielfaches des Weltwerts (mit Combo geht es über 1 hinaus)
const DIFFS = {
  leicht: { label: 'Leicht', bots: 3, grow: 0.75, lead: 0.4, s0: 0.55, s1: 0.8, ramp: 90, huntPlayer: false, huntDelay: 999, battleHunt: 50, smart: 0.55,
    stars: [0.45, 1.4, 2.9], desc: 'Gegner bleiben gemütlich und jagen dich nie.',
    bdesc: 'Gegner bleiben gemütlich und jagen dich erst ab Sekunde 50.' },
  normal: { label: 'Normal', bots: 3, grow: 0.95, lead: 0.55, s0: 0.65, s1: 0.92, ramp: 60, huntPlayer: true, huntDelay: 40, battleHunt: 30, smart: 0.8,
    stars: [0.4, 1.2, 2.6], desc: 'Gegner starten langsam, werden flotter und jagen dich ab Sekunde 40.',
    bdesc: 'Gegner starten langsam, werden flotter und jagen dich ab Sekunde 30.' },
  schwer: { label: 'Schwer', bots: 4, grow: 1.05, lead: 0.75, s0: 0.75, s1: 0.95, ramp: 40, huntPlayer: true, huntDelay: 25, battleHunt: 20, smart: 0.9,
    stars: [0.3, 0.9, 2.0], desc: '4 Gegner, schnell auf Tempo, jagen dich schon ab Sekunde 25.',
    bdesc: '4 Gegner, schnell auf Tempo, jagen dich ab Sekunde 20.' },
};
const SKINS = [
  { id: 'minze', name: 'Minze', stars: 0, cols: ['#2fd3b9'] },
  { id: 'koralle', name: 'Koralle', stars: 1, cols: ['#ff5a4e'] },
  { id: 'gold', name: 'Gold', stars: 3, cols: ['#ffd23f', '#ff9f1c'], spin: 0.6 },
  { id: 'bonbon', name: 'Bonbon', stars: 5, cols: ['#ff7ac6', '#9b6bff'], spin: 0.8 },
  { id: 'regenbogen', name: 'Regenbogen', stars: 8, rainbow: true, spin: 1 },
  { id: 'lava', name: 'Lava', stars: 12, cols: ['#ff3d00', '#ffb300', '#ff3d00', '#ffe066'], spin: 1.6, pulse: true },
  { id: 'galaxie', name: 'Galaxie', stars: 16, cols: ['#6a5cff', '#00e5ff', '#ff4fd8'], spin: 1.2, pulse: true },
];
const LOOKS = [...SKINS, ...AVATARS];
const BOTS = [['Mampf', '#ff8a3d'], ['Schlürf', '#ffd23f'], ['Krümel', '#9b6bff'], ['Happs', '#4f8bff']];
const TIERS = [[0.6, 'Kanaldeckel'], [1.2, 'Gully'], [2.2, 'Krater'], [4.5, 'Schlund'], [8, 'Abgrund'], [11, 'Schwarzes Loch'], [999, '']];
// Stufen der XP-Leiste: bei welchem Loch-Radius die nächste Stufe erreicht ist
const STAGES = [0.6, 0.7, 0.95, 1.5, 1.75, 2.35, 4.95, 8.5, 10.55];
const STAGE_NAMES = ['Klein', 'Laternen', 'Büsche', 'Autos', 'Bäume', 'Brunnen', 'Häuser', 'Blöcke', 'Endboss'];   // nur für Testausgaben
let GROWTH = 0.28;
let GROWTH_EXP = 0.5;
const radiusFor = m => R0 + GROWTH * Math.pow(m, GROWTH_EXP);
const massFor = r => r <= R0 ? 0 : Math.pow((r - R0) / GROWTH, 1 / GROWTH_EXP);   // Umkehrung: welche Masse für Radius r
let shownStage = -1;

// ================= Speicher (nur lokal auf dem Gerät) =================
const store = {
  get(k, d) { try { const v = localStorage.getItem('lochfrass-' + k); return v === null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem('lochfrass-' + k, JSON.stringify(v)); } catch {} },
  del(k) { try { localStorage.removeItem('lochfrass-' + k); } catch {} },
};
// Spieler-Profile: jeder hat eigene Sterne, Bestwerte, Punkte und Löcher
const newProfile = name => ({ name, points: 0, rounds: 0, look: 'minze', world: 'vorstadt', mode: 'klassik', diff: 'normal', stars: {}, best: {} });
const newId = () => 'p' + Date.now().toString(36) + Math.floor(Math.random() * 1000);
let PROF = store.get('profiles', null);
if (!PROF || !Array.isArray(PROF.list)) {   // erster Start mit Profilen: alten Spielstand übernehmen
  PROF = { list: [], cur: null };
  const p = newProfile('Spieler 1'); let any = false;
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
const loadProfile = id => ({ ...newProfile('?'), ...store.get('p-' + id, {}) });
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
const lookOk = (l, p = me) => l.avatar ? (p ? p.points : 0) >= l.pts : totalStars(p) >= l.stars;
const myLook = () => { const l = me ? lookById(me.look) : SKINS[0]; return lookOk(l) ? l : SKINS[0]; };

// ================= Sound: wird im Browser erzeugt, keine Audio-Dateien =================
const SND = (() => {
  let ctx = null, out = null, noiseBuf = null, on = store.get('sound', true), lastPlop = 0;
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
  function noise(dur, vol, freq, delay = 0) {
    if (!ok()) return;
    const t = ctx.currentTime + delay, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noiseBuf; s.loop = true; f.type = 'lowpass'; f.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.04); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(out); s.start(t); s.stop(t + dur + 0.05);
  }
  return {
    init,
    get on() { return on; },
    toggle() { on = !on; store.set('sound', on); if (out) out.gain.value = on ? 0.55 : 0; },
    plop(v) {   // kleine Dinge klingen hell, größere tiefer
      const now = performance.now(); if (now - lastPlop < 55) return; lastPlop = now;
      const f = 700 / Math.sqrt(v) * (0.9 + Math.random() * 0.2); tone('sine', f * 1.8, f * 0.7, 0.13, 0.22);
    },
    thud(k) { tone('sine', 150, 38, 0.5, 0.4 + k * 0.3); noise(0.4 + k * 0.4, 0.16 + k * 0.2, 380); },
    levelUp() { [523, 659, 784, 1047].forEach((f, i) => tone('triangle', f, f * 1.01, 0.2, 0.2, i * 0.085)); },
    combo(m) { const f = 520 * Math.pow(1.19, m); tone('square', f, f * 1.5, 0.12, 0.06); tone('triangle', f * 1.5, f * 2, 0.15, 0.1, 0.06); },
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
WM.create();
const ENV = WM.env, BOSS = getBoss(), ALLE = objects.slice();   // ALLE: alle Dinge der Welt, objects: was noch nicht gefressen ist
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
    Object.assign(o, { gone: false, ph: 0, body: null, fk: 1, near: false, sunk: false, sinkT: 0, jamT: 0, jamDone: false, zellen: null });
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
const lookIcon = (l, size) => `<span class="lk" style="width:${size}px;height:${size}px;background:${skinCss(l)}">${l.avatar ? `<em style="font-size:${Math.round(size * 0.52)}px">${l.emoji}</em>` : ''}</span>`;
const holes = [];
const FRISCH = { x: 0, z: 0, mass: 0, score: 0, r: R0, rShow: R0, px: 0, pz: 0, speed: 0, alive: true, dead: 0, grace: 2, think: 0, tx: 0, tz: 0, kills: 0, deaths: 0, lastKill: -99,
  pulse: 0, cn: 0, ct: 0, cm: 1, out: false, place: 0, by: null, rel: '', lock: 0, collar: null, tgt: null, closeSince: 0, wig: 0, skip: null };
function makeHole(name, skin, isPlayer) {
  const h = { ...lochBauen(ENV), idx: holes.length, name, skin, isPlayer, ...FRISCH };
  setLook(h, skin);
  if (!isPlayer) { h.tag = document.createElement('div'); h.tag.className = 'tag'; h.tag.textContent = name; document.body.appendChild(h.tag); }
  holes.push(h); return h;
}
function spawn(h) {
  for (let tries = 0; tries < 60; tries++) {
    h.x = rand(-MAP + 15, MAP - 15); h.z = rand(-MAP + 15, MAP - 15);
    if (holes.every(o => o === h || Math.hypot(o.x - h.x, o.z - h.z) > 35)) break;
  }
  h.mass = 0; h.r = h.rShow = R0; h.alive = true; h.grace = 2.5; h.grp.visible = true; h.px = h.x; h.pz = h.z; h.lock = 0;
}
const player = makeHole('Du', myLook(), true);
player.x = 0; player.z = 4;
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
    if (o === b || !o.alive || o.r < b.r * 1.25) continue;
    const d = Math.hypot(o.x - b.x, o.z - b.z);
    if (d < o.r + 7) { fx += (b.x - o.x) / (d || 1); fz += (b.z - o.z) / (d || 1); threat = true; }
  }
  if (threat) {
    let tx = clamp(b.x + fx * 12, -MAP + 8, MAP - 8), tz = clamp(b.z + fz * 12, -MAP + 8, MAP - 8);
    if (Math.hypot(tx - b.x, tz - b.z) < 4) { tx = clamp(b.x - fz * 12, -MAP + 8, MAP - 8); tz = clamp(b.z + fx * 12, -MAP + 8, MAP - 8); }   // in der Ecke: seitlich weg
    b.tx = tx; b.tz = tz; return;
  }
  for (const o of holes) {   // Kleinere jagen
    if (o === b || !o.alive || o.grace > 0 || o.r * 1.3 > b.r) continue;
    if (o.isPlayer && !mayHuntPlayer) continue;
    if (Math.hypot(o.x - b.x, o.z - b.z) < (modeKey === 'battle' ? 24 : 16)) { b.tx = o.x; b.tz = o.z; return; }
  }
  if (b.isPlayer && !BOSS.gone && !BOSS.sinking && b.rShow >= BOSS.need && Math.random() < smart) {   // Autopilot folgt dem Pfeil zum Endboss
    b.tx = BOSS.g.position.x; b.tz = BOSS.g.position.z; return;
  }
  if (Math.random() > smart) { b.tx = clamp(b.x + rand(-20, 20), -MAP, MAP); b.tz = clamp(b.z + rand(-20, 20), -MAP, MAP); return; }
  const R = b.rShow, skip = b.skip || (b.skip = new Map());
  if (skip.size > 300) skip.clear();
  let best = null, bestVal = 0, curVal = 0;
  for (const o of objects) {   // sonst: lohnendstes Objekt in der Nähe, das ins Loch passt
    if (o.gone || o.boss || o.s > R * 0.9) continue;
    const p = o.g.position; if (p.y < -0.3) continue;
    if (skip.get(o) > elapsed) continue;
    if (o.size * 0.5 > R * 0.9) { const q = o.g.quaternion; if (1 - 2 * (q.x * q.x + q.z * q.z) < 0.5) continue; }   // liegt quer: passt erst später
    const val = o.v / (Math.hypot(p.x - b.x, p.z - b.z) + 4);
    if (o === b.tgt) curVal = val;
    if (val > bestVal) { bestVal = val; best = o; }
  }
  if (curVal > bestVal * 0.7) best = b.tgt;   // beim alten Ziel bleiben, wenn es fast genauso gut ist
  if (best) {
    const c = best.ph === 1 && best.body ? best.body.worldCom() : best.g.position;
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

// ================= Anzeige =================
const card = $('card'), board = $('board');
const CROWN = '<svg viewBox="0 0 44 34"><path d="M5 30 L3 9 L14 17 L22 4 L30 17 L41 9 L39 30 Z" fill="#ffd23f" stroke="#1d2433" stroke-width="3.5" stroke-linejoin="round"/>' +
  '<path d="M6 25 H38" stroke="#1d2433" stroke-width="3"/><circle cx="22" cy="19" r="3.2" fill="#ff5a4e" stroke="#1d2433" stroke-width="2"/></svg>';
$('crown').innerHTML = CROWN;
let pops = 0;
function popup(text, h, color = '#fff') {
  if (pops > 7) return;   // nicht zu viele Zahlen gleichzeitig
  const p = new THREE.Vector3(h.x, 1, h.z).project(camera);
  const el = document.createElement('div'); el.className = 'pop'; el.textContent = text; el.style.color = color;
  el.style.left = (p.x + 1) / 2 * innerWidth + 'px'; el.style.top = (1 - p.y) / 2 * innerHeight + 'px';
  document.body.appendChild(el); pops++; setTimeout(() => { el.remove(); pops--; }, 800);
}
function flash(text, immer) {
  if (ende && !immer) return;   // im Finale bleibt „Zeit um!“ stehen
  const m = $('msg'); m.textContent = text; m.style.opacity = 1; m.classList.remove('pop2'); void m.offsetWidth; m.classList.add('pop2');
  clearTimeout(flash.t); flash.t = setTimeout(() => m.style.opacity = 0, 1500);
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
function showCombo(m) { const c = $('combo'); c.textContent = 'COMBO x' + m; c.classList.add('on'); c.classList.remove('bump'); void c.offsetWidth; c.classList.add('bump'); }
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
function levelUp(st) {
  flash(`Stufe ${st + 1}!`);
  const sb = $('sizeBox'); sb.classList.remove('up'); void sb.offsetWidth; sb.classList.add('up');
  SND.levelUp(); welle(skinColor(player.skin, 0)); puffRing(player, 12);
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
  let i = 0; while (player.rShow >= TIERS[i + 1][0]) i++;
  txt('holeName', TIERS[i][1]);
  // XP = gefressene Masse; jede Stufe braucht die Masse, bei der das Loch einen bestimmten Radius erreicht
  let st = 0; while (st + 1 < STAGES.length && player.mass >= massFor(STAGES[st + 1])) st++;
  if (st > shownStage && running && !ende && shownStage >= 0) levelUp(st);
  shownStage = st;
  txt('stage', 'Stufe ' + (st + 1));
  if (st + 1 < STAGES.length) {
    const a = massFor(STAGES[st]), b = massFor(STAGES[st + 1]);
    breite('bar', clamp((player.mass - a) / (b - a), 0, 1));
    txt('xpTxt', `${Math.floor(player.mass - a)} / ${Math.ceil(b - a)} XP`);
  } else { breite('bar', 1); txt('xpTxt', 'MAX'); }
  const bg = skinCss(player.skin); if (alt.bg !== bg) $('bar').style.background = alt.bg = bg;
  const need = BOSS.need, ready = player.rShow >= need;
  if (ready && running && !ende && !bossEaten && !bossReadyShown) { bossReadyShown = true; flash('Bereit für den Endboss!'); }
  $('bossBox').classList.toggle('ready', ready);
  txt('bossTxt', bossEaten ? 'Endboss geschluckt!' : BOSS.sinking ? 'Endboss fällt!' : ready ? 'Endboss: jetzt schlucken!' : 'Endboss: ' + WORLD.boss);
  breite('bossBar', bossEaten ? 1 : clamp(player.rShow / need, 0, 1));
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
  l.innerHTML = `<div class="lhole"></div><div class="ltitle">Lochfrass!</div><div id="loadTxt">Baue ${w.name} …</div>`; $('loading')?.remove(); document.body.append(l);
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
    <i style="background:${skinCss(l)}">${l.avatar ? `<em>${l.emoji}</em>` : ''}</i><small>${ok ? l.name : lockTxt}</small></button>`;
  karte(`
    <h1 class="h1s">Mein Loch</h1>
    <div class="sec"><span>Farben · mit Sternen</span><span class="tot">★ ${ts} / ${MAX_STARS}</span></div>
    <div class="skins">${SKINS.map(s => btn(s, ts >= s.stars, 'ab ' + s.stars + '★')).join('')}</div>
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
let shakeT = 0, shakeA = 0, bossEaten = false, bossReadyShown = false, endT = 0, ende = false, leader = null, jamHintShown = false;
const T = { car: 0, house: 0, boss: 0 };   // wann zum ersten Mal ein Auto, ein Haus, der Endboss (für Tests)
const camLook = new THREE.Vector3(player.x, 0, player.z);
// Kamera (von Thomas mit den Reglern eingestellt): h = Höhe beim kleinen Loch, tilt = Neigung am Start (90° wäre genau von oben),
// tiltBig = Neigung, sobald das Loch tiltR groß ist, grow = wie stark sie mit dem Loch nach oben fährt, fov = Bildwinkel.
// Zum Ausprobieren das Spiel mit ?kamera hinter der Adresse öffnen, dann gibt es Regler dafür (js/kamera.js)
const CAM = { h: 25.5, tilt: 55, tiltBig: 45, tiltR: 2, grow: 0.35, fov: 46 };
const CAM_TEST = new URLSearchParams(location.search).has('kamera');   // Testmodus mit Reglern: die Zeit läuft nicht ab
const DEG = Math.PI / 180;
const camZoom = r => Math.max(0.4, 1 + CAM.grow * (r - R0));   // 1 beim kleinen Loch, wird mit dem Radius größer
const camTilt = r => { const k = clamp((r - R0) / Math.max(0.1, CAM.tiltR - R0), 0, 1);   // weich von tilt nach tiltBig
  return (CAM.tilt + (CAM.tiltBig - CAM.tilt) * k * k * (3 - 2 * k)) * DEG; };
function kameraStart() { camLook.set(player.x, 0, player.z); camera.position.set(player.x, CAM.h * 1.25, player.z + CAM.h * 1.25 / Math.tan(CAM.tilt * DEG)); }
kameraStart();

function startGame() {
  if (gespielt) neueRunde();
  gespielt = true; D = DIFFS[diffKey]; losGelassen();
  const n = modeKey === 'solo' ? 0 : D.bots;
  bots = BOTS.slice(0, n).map(([name, c]) => { const b = makeHole(name, { cols: [c] }, false); spawn(b); return b; });
  document.body.dataset.mode = modeKey; document.body.classList.add('spielt');
  hideLoading(); $('overlay').style.display = 'none'; running = true; paused = false; elapsed = 0;
  flash('Los!'); SND.los(); hinweis(!!me && me.rounds < 2);
}
const FINGER = matchMedia('(pointer: coarse)').matches; if (!FINGER) $('hinweis').lastElementChild.textContent = 'Maus gedrückt halten und ziehen';
const hinweis = an => $('hinweis').classList.toggle('an', an);   // zeigt neuen Spielern, wie man steuert, bis sie sich bewegen
function neueRunde() {   // alles auf Anfang, ohne die Seite neu zu laden
  for (const h of holes.splice(1)) { lochWeg(h); h.tag.remove(); }
  bots = []; Object.assign(player, FRISCH, { z: 4 }); player.grp.visible = true;
  weltAufbauen();
  timeLeft = ROUND_TIME; ende = false; elapsed = eaten = eatenValue = endT = shakeT = shakeA = 0; lastSec = 99; shownStage = -1; leader = null;
  bossEaten = bossReadyShown = jamHintShown = running = paused = gespielt = false; T.car = T.house = T.boss = 0;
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
// Combo: schnell hintereinander fressen gibt mehr Punkte (die XP bleiben gleich, damit das Wachstum fair bleibt)
const COMBO_TIME = 1.4, comboMult = n => n >= 30 ? 5 : n >= 20 ? 4 : n >= 12 ? 3 : n >= 5 ? 2 : 1;
const botLead = b => b.r > player.r ? D.lead : 1;   // größer als du? Dann wächst der Gegner langsamer
const WORLD_GROW = ENV.grow ?? 1;   // Welten mit weiten Wegen (Felder, Krater) geben pro Ding etwas mehr Wachstum
function eat(h, o) {
  h.mass += (h.isPlayer ? o.v : o.v * D.grow * botLead(h)) * WORLD_GROW;
  h.cn++; h.ct = COMBO_TIME;
  const m = comboMult(h.cn), pts = o.v * m;
  h.score += pts; h.pulse = Math.min(1, h.pulse + (o.v >= 10 ? 0.7 : 0.3));
  if (!h.isPlayer) { h.cm = m; return; }
  eaten++; eatenValue += o.v;
  if (o.v === 14 && !T.car) T.car = elapsed;
  if (o.fade && !T.house) T.house = elapsed;
  if (m > h.cm) { showCombo(m); SND.combo(m); }
  h.cm = m;
  popup('+' + pts, h, o.boss || m > 1 ? '#ffd23f' : '#fff');
  if (o.v < 25) SND.plop(o.v);
}
function swallowHole(a, b) {   // großes Loch schluckt kleines Loch
  const dbl = elapsed - a.lastKill < 4, pts = 20 + Math.round(b.mass * 0.5) + (dbl ? 50 : 0);
  a.mass += (b.mass * 0.5 + 20) * (a.isPlayer ? 1 : botLead(a)); a.score += pts; a.kills++; a.lastKill = elapsed; a.pulse = 1;
  b.alive = false; b.grp.visible = false; b.by = a; b.cn = 0; b.cm = 1; b.ct = 0;
  if (modeKey === 'battle') { b.out = true; b.place = holes.filter(h => !h.out).length + 1; } else b.dead = 3;
  feed(a, b, dbl);
  if (a.isPlayer) { popup('+' + pts, a, '#ffd23f'); flash(dbl ? 'DOPPEL-KILL!' : b.name + ' geschluckt!'); SND.gulp(); shake(0.45, 0.18); }
  if (b.isPlayer) { b.deaths = (b.deaths || 0) + 1; flash(a.name + ' hat dich geschluckt!'); SND.lose(); hideCombo(); if (modeKey === 'battle') endT = 1.8; }
  else if (modeKey === 'battle' && holes.every(h => h === player || h.out)) endT = 1.2;   // nur noch du übrig: gewonnen
}

// Physik meldet: etwas rutscht ins Loch, ist verschluckt, hängt schief fest, darf weiterfahren
const eatenNow = [];
const PCB = {
  sink(o, h) {
    const p = o.g.position;
    if (o.v >= 10) puff(p.x, p.z, o.v >= 40 ? 8 : 5, Math.min(2.6, 0.45 + o.rad * 0.22), o.rad * 0.5);   // Staubwolke
    if (h.isPlayer && o.v >= 25 && running) { shake(0.35, 0.1 + Math.min(0.1, o.v / 2000)); SND.thud(Math.min(1, o.v / 300)); }
  },
  eat(o, h) { eatenNow.push([o, h]); },
  jam() { if (!jamHintShown && running) { jamHintShown = true; flash('Verkantet! Hin und her wackeln'); } },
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
    if (l > 0.12) moveHole(b, dx / l, dz / l, dt, botSpeed);
  }
  for (const h of holes) {
    if (!h.alive) { if (!h.out && (h.dead -= dt) <= 0) { spawn(h); if (h.isPlayer) flash('Weiter geht\'s!'); } continue; }
    h.speed = dt > 0 ? Math.min(30, Math.hypot(h.x - h.px, h.z - h.pz) / dt) : 0; h.px = h.x; h.pz = h.z;
    h.grace -= dt; h.r = radiusFor(h.mass);
    h.rShow += (h.r - h.rShow) * Math.min(1, dt * 4);
    if (h.ct > 0 && (h.ct -= dt) <= 0) { h.cn = 0; h.cm = 1; if (h.isPlayer) hideCombo(); }   // Combo abgerissen
  }
  for (const a of holes) for (const b of holes) {   // großes Loch frisst kleines Loch
    if (ende || a === b || !a.alive || !b.alive || b.grace > 0 || a.rShow < b.rShow * 1.25) continue;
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
}
// Hinter der Ergebniskarte geht das Leben weiter: Wer jetzt noch ins Loch läuft, bringt keine Punkte mehr
function nachspiel(dt) {
  leben(dt); PH.step(dt, holes, objects, PCB); eatenNow.length = 0;
  for (let i = objects.length - 1; i >= 0; i--) if (objects[i].gone) objects.splice(i, 1);
}
// Leute laufen, Fahrzeuge fahren, Karussells drehen sich (im Menü auch schon im Hintergrund)
function leben(dt) {
  verkehrsZeit(dt);
  for (const o of movers) { if (o.ph !== 0 || o.gone) continue; if (o.walk) walkStep(o, dt); else if (o.drive) driveCar(o, movers, dt); else if (o.scoot) scooterStep(o, movers, dt); }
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
    eat(player, B); flash('ENDBOSS GESCHLUCKT!', true); puffRing(player, 18); shake(0.7, 0.3); SND.thud(1);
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
const verdeckt = (o, H, Dz) => { const p = o.g.position, r = player.rShow, v = r * 0.5, nah = p.z - o.bz - player.z - v;   // v: so weit vor der Lochmitte liegt der Punkt, den du sehen sollst
  return p.z + o.bz > player.z - r * 0.7 - 1.2 && nah < Dz && Math.abs(p.x - player.x) < o.bx + r + 2.2 && o.h > H * Math.max(0, nah) / (Dz - v); };

function updateVisuals(dt, now) {
  for (const h of holes) lochZeigen(h, dt, now);
  player.grp.visible = player.alive && (running || gespielt);   // im Menü ist noch kein Loch da
  // Kamera schräg von hinten, fährt mit dem Loch nach oben und hinten: mit großem Loch siehst du mehr von der Karte
  if (camera.fov !== CAM.fov) { camera.fov = CAM.fov; camera.updateProjectionMatrix(); }
  const r = player.rShow, tilt = camTilt(r), camY = CAM.h * camZoom(r), camB = camY / Math.tan(tilt), camD = Math.hypot(camY, camB);
  scene.fog.near = 40 + camD * 1.6; scene.fog.far = scene.fog.near + 250;
  const k3 = Math.min(1, dt * 3), k5 = Math.min(1, dt * 5), c = camera.position;
  c.x += (player.x - c.x) * k3; c.y += (camY - c.y) * k3; c.z += (player.z + camB - c.z) * k3;
  camLook.x += (player.x - camLook.x) * k5; camLook.y += (0 - camLook.y) * k5; camLook.z += (player.z - 0.5 - camLook.z) * k5;
  camera.lookAt(camLook);
  if (shakeT > 0) { shakeT -= dt; const a = shakeA * Math.min(1, shakeT / 0.25) * camD / 16.7;
    c.x += (Math.random() - 0.5) * a; c.y += (Math.random() - 0.5) * a; if (shakeT <= 0) shakeA = 0; }
  camera.updateMatrixWorld();
  updateEffekte(dt, player);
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

  // Häuser zwischen Kamera und Loch durchsichtig machen, immer das ganze Haus
  const H = c.y, Dz = Math.max(1, c.z - player.z), k8 = Math.min(1, dt * 8);
  for (const haus of HAEUSER) {
    let weg = gespielt && haus.some(o => !o.gone && verdeckt(o, H, Dz));
    if (weg && haus.some(faellt)) haus.sturz = 0.6; else if (haus.sturz > 0) haus.sturz -= dt;   // kippt oder sinkt es gerade, willst du es sehen
    if (haus.sturz > 0) weg = false;
    for (const o of haus) {
      const ziel = weg ? 0.28 : 1; if (o.gone || o.fk === ziel) continue;
      o.fk += (ziel - o.fk) * k8; if (Math.abs(o.fk - ziel) < 0.02) o.fk = ziel; sync(o);
    }
  }
  if (!BOSS.gone) {
    const ziel = gespielt && !BOSS.sinking && verdeckt(BOSS, H, Dz) ? 0.28 : 1;
    if (BOSS.fk !== ziel) { BOSS.fk += (ziel - BOSS.fk) * k8; if (Math.abs(BOSS.fk - ziel) < 0.02) BOSS.fk = ziel; U.uDeck.value = BOSS.fk; }
  }

  // Krone über dem Loch mit den meisten Punkten
  const cr = $('crown'), kr = running && leader && leader.alive ? amSchirm(leader.x, 0.5, leader.z - leader.rShow) : null;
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
    const p = b.alive ? amSchirm(b.x, 0.5, b.z - b.rShow) : null; zeige(b.tag, p && p.da); if (!p || !p.da) continue;
    stelle(b.tag, p.x, p.y);
    // grün = Beute (du kannst es schlucken), rot = Gefahr (es kann dich schlucken)
    const rel = !player.alive ? '' : r >= b.rShow * 1.25 ? 'prey' : b.rShow >= r * 1.25 ? 'danger' : '';
    if (rel !== b.rel) { b.rel = rel; b.tag.className = 'tag ' + rel; }
  }
  Object.assign(view, { tilt, y: camY, back: camB, x: player.x, z: player.z });
}

function podium(ranked, sub) {   // Siegerpodest: Platz 2 links, 1 in der Mitte, 3 rechts
  return `<div class="podium">${[1, 0, 2].filter(i => ranked[i]).map(i => { const h = ranked[i];
    return `<div class="pod p${i + 1} ${h.isPlayer ? 'me' : ''}">${i === 0 ? `<div class="pcrown">${CROWN}</div>` : ''}
      <i style="background:${skinCss(h.skin)}">${h.skin.avatar ? `<em>${h.skin.emoji}</em>` : ''}</i><b>${h.isPlayer && me ? esc(me.name) : h.name}</b><small>${sub(h)}</small><div class="step">${i + 1}</div></div>`; }).join('')}</div>`;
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
  let best = 0, unlocked = [];
  if (me) {
    const before = totalStars(), ptsBefore = me.points, key = sKey(modeKey, diffKey);
    if (stars > (me.stars[key] || 0)) me.stars[key] = stars;
    best = Math.max(solo ? Math.floor(pct * 100) : player.score, me.best[key] || 0); me.best[key] = best;
    me.points += player.score; me.rounds++;
    const after = totalStars();
    unlocked = [...SKINS.filter(s => s.stars > before && s.stars <= after), ...AVATARS.filter(a => a.pts > ptsBefore && a.pts <= me.points)];
    saveMe();
  }
  const title = battle ? (place === 1 ? 'Gewonnen!' : player.out ? 'Ausgeschieden!' : 'Zeit um!') : 'Zeit um!';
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
    <p class="small">Bestwert ${solo ? best + '%' : fmt(best)}<br>${rule}</p></div></div>
    <div class="btns"><button class="go" id="again">Nochmal</button><button class="go alt" id="menu">Menü</button></div>`, true);
  $('again').onclick = startGame;
  $('menu').onclick = insMenue;
  $('overlay').style.display = 'flex';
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
window.__lf = { CAM, scene, player, holes, objects, ALLE, START: new Map(START.map(s => [s.o, s.p])), TOTAL, TOTAL_VALUE, WELT, STAT, blocks, U, camera, renderer, starScores, PH, BOSS, startGame, neueRunde, pause, weiter, aufloesung,
  get running() { return running; }, get elapsed() { return elapsed; },
  setGrowth: (g, e = GROWTH_EXP) => { GROWTH = g; GROWTH_EXP = e; },
  mode(m, d = diffKey) { modeKey = m; diffKey = d; D = DIFFS[d]; },
  ap(speed = 1, smart = 1) { AP.speed = speed; AP.smart = smart; },
  auto(on = true) { autopilot = on; if (!running) startGame(); },   // Autopilot in Echtzeit (zum Zuschauen)
  look(id) { setLook(player, lookById(id)); },
  view(x, z, R) {   // Kamera sofort an eine Stelle setzen (für Vergleichsbilder)
    gespielt = true; Object.assign(player, { x, z, r: R, rShow: R, mass: massFor(R) });
    const y = CAM.h * camZoom(R); camera.position.set(x, y, z + y / Math.tan(camTilt(R))); camLook.set(x, 0, z - 0.5);
  },
  sim(sec, auto = false) {
    autopilot = auto; if (!running) startGame();
    const reach = {}, t0 = performance.now();   // wann welche Stufe erreicht wurde (Sekunden)
    for (let t = 0; t < sec && running; t += 1 / 30) {
      update(1 / 30);
      for (let s = 1; s < STAGES.length; s++) if (!reach[s] && player.mass >= massFor(STAGES[s])) reach[s] = Math.round(elapsed);
    }
    autopilot = false;
    return { t: Math.round(elapsed), ms: Math.round(performance.now() - t0), score: player.score, pct: Math.round(eatenValue / TOTAL_VALUE * 100), r: player.r.toFixed(2),
      kills: player.kills, deaths: player.deaths || 0, firstCar: Math.round(T.car), firstHouse: Math.round(T.house), boss: Math.round(T.boss),
      stages: Object.entries(reach).map(([s, t]) => STAGE_NAMES[s] + ' ' + t).join(', '),
      bots: bots.map(b => b.name + ':' + b.score + (b.out ? ' raus' : '')), active: PH.activeCount(), stars: starScores(), total: TOTAL_VALUE };
  } };

// Kamera-Regler zum Ausprobieren: das Spiel mit ?kamera hinter der Adresse öffnen
if (CAM_TEST) import('./kamera.js').then(m => m.regler({ CAM,
  stages: STAGES.map((r, i) => [r, STAGE_NAMES[i]]),
  size: () => player.rShow,
  setSize(r) { player.mass = massFor(r); if (!running) player.r = player.rShow = r; } }));
