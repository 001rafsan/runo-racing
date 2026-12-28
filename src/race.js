// RUNO Grand Prix, the race: the grid, five red lights, wheel-to-wheel laps, the flag. This file runs the show: controls,
// cameras, order, lap times, radio, effects and the result. How cars move is in drive.js, the circuit in track.js,
// circuit.js and scenery.js, the cars in car.js and fleet.js.
import * as THREE from 'three';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';
import { createAct, bn } from './act.js';
import { photoMode, ultra } from './photo.js';
import { film, tex, asset, together, smooth, low } from './real.js';
import { picture as lens, rehearse } from './wpost.js';
import { primeEnv } from './wsky.js';
import { makeTrack, HALF } from './track.js';
import { Car, Bot, contact, auto, assist, LEVEL, SIZE, clamp, mix, wrap, RED, IDLE } from './drive.js';
import { circuit } from './circuit.js';
import { scenery } from './scenery.js';
import { fleet } from './fleet.js';
import { effects, guide } from './racefx.js';
import { podium } from './podium.js';
import { hud, clock } from './racehud.js';
import { raceSound } from './racesound.js';
import { KIT, PLACE, SAY } from './raceteam.js';
import { CAST, CHARS, faceUrl } from './characters.js';

const { PI, sin, cos, abs, min, max, hypot, atan2, round, floor, random, sign, exp } = Math, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), D2R = PI / 180, any = a => a[floor(random() * a.length)];
const Q = import.meta.env.DEV ? new URLSearchParams(location.search) : new URLSearchParams(), AUTO = import.meta.env.DEV && (() => { try { return localStorage.getItem('runo-auto'); } catch { return null; } })(); let FAST = +Q.get('fast') || 1;
const save = { get: k => { try { return localStorage.getItem('runo-racing-' + k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem('runo-racing-' + k, v); } catch { /* private window */ } } };
const picture = url => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = url; });

let files = null; const hear = new Set(), raw = { srgb: false, repeat: 1 };
const load = () => files ??= together({
  asphalt: tex('asphalt.jpg', raw), asphaltN: tex('asphalt_n.jpg', raw), grass: tex('grass.jpg', raw), gravel: tex('gravel.jpg', raw), gravelN: tex('gravel_n.jpg', raw), sky: tex('sky.jpg'), trees: tex('trees.webp'), crowd: tex('crowd.webp'), env: new HDRLoader().loadAsync(asset('env.hdr')),
  fonts: Promise.all([['400 40px "Lilita One"', 'RUNO'], ['700 40px "Anek Bangla"', 'শার্কি']].map(([f, s]) => document.fonts.load(f, s).catch(() => {}))), ...Object.fromEntries(CHARS.map(c => ['face_' + c, picture(faceUrl(c))])),
}, v => { for (const f of hear) f(v * .8); }).catch(e => { files = null; throw e; });
export const warm = () => load();

export async function race(o, { progress = () => {}, alive = () => true, ready = () => {}, park = false, hurry = () => true } = {}) {
  hear.add(progress); const tx = await load(); hear.delete(progress); if (!alive()) return null; if (!park) o.sfx?.unlock?.(); const step = async v => { progress(v); await new Promise(r => setTimeout(r, 20)); };
  const quick = o.rules === 'quick', LAPS = +Q.get('laps') || (quick ? 2 : 3), LV = LEVEL[o.mode] || LEVEL[2], phone = matchMedia('(hover: none), (pointer: coarse)').matches, NC = phone ? 6 : 8, SLOT = phone ? 4 : 5;
  const A = createAct({ back: o.back, sfx: o.sfx, map: true, bg: '#b4c9e2', fog: [260, 2300], hold: true, aa: phone || low() }), FX = phone || low() ? film(A, { exposure: .92, bloom: null }) : lens(A, { exposure: .92, bloom: [.13, .9, 1.45], samples: ultra() ? 4 : 2, ...(ultra() ? { shadow: 4096, more: 1.25, low: 1 } : {}) }), { scene, camera, input } = A, { lite, touch } = FX; camera.near = .1; camera.far = 3200; const el = A.el; el.style.opacity = 0; el.style.transition = 'opacity .4s'; el.classList.add('under'); if (park) A.park(true); let dead = false;
  try {
    // ---------------------------------------------------------------- the place and the people
    await step(.84); const T = makeTrack(), foe = o.bots[(o.mode - 2) % o.bots.length], ids = [o.char, foe, ...o.bots.filter(c => c !== foe)].slice(0, NC - 1).concat('runo');
    const TM = ids.map((id, i) => ({ ...KIT[id], id, face: tx['face_' + id] || null, bn: id === 'runo' ? 'রুনো' : CAST[id].name, driver: i === 0 ? (o.name || CAST[id].name) : id === 'runo' ? 'রুনো' : (o.botName?.(id) || CAST[id].name) }));
    await step(.88); if (!alive()) throw 0; const pm_ = await primeEnv(A.renderer); if (!alive()) throw 0; const C = circuit(A, T, tx, { lite }); pm_.dispose(); await step(.91); await step(.93); if (!alive()) throw 0; const SC = scenery(A, T, tx, C, { lite, teams: TM }); await step(.97); if (!alive()) throw 0;
    const L = T.L, N = T.N; await step(.975); if (!alive()) throw 0; const FL = fleet(scene, TM, { lite, me: 0 }), fx = effects(scene, { lite }), line = o.mode < 4 ? guide(T, C, { full: o.mode === 2 }) : null, H = hud(A, { teams: TM, me: 0, laps: LAPS, onCam: () => nextCam() }), VO = { voices: lite ? 2 : 3 }; let snd = raceSound(null, VO);
    // the best rival is the one the portal showed; the RUNO works car is close behind
    const me = new Car(T, LV), bots = TM.slice(1).map((t, i) => { const [a, b] = LV.bots, r = t.id === foe ? 1 : t.id === 'runo' ? .84 : mix(.66, 0, (i - 1) / max(1, NC - 4)); return new Bot(T, { pace: mix(a, b, r) + (random() - .5) * .006, line: (random() - .5) * .9, grit: random() }); }), cars = [me, ...bots]; cars.forEach((c, i) => { c.id = i; });
    const heads = SC.crowds.map(m => { const p = V(); m.updateWorldMatrix(true, false); return p.copy(m.geometry.boundingSphere.center).applyMatrix4(m.matrixWorld); }), near = (x, z) => { let b = 0; for (const h of heads) b = max(b, 1 / (1 + ((h.x - x) ** 2 + (h.z - z) ** 2) / 4200)); return b; };
    FX.savers.push(() => { SC.density = .6; }, () => { A.sun.shadow.mapSize.setScalar(1024); A.sun.shadow.map?.dispose(); A.sun.shadow.map = null; });

    // ---------------------------------------------------------------- state of one race
    let POD = null, phase = 'grid', now = 0, tick = 0, t0 = 0, order = [], rank = SLOT + 1, best = null, laps = [], flag = 0, done = 0, react = null, said = -9, lastHit = -9, stuck = 0, ghost = 0, held = false, passed = null, sec = { i: 0, at: 0, best: [null, null, null] }, launch = 0, boosts = 0, top = 0, hold = false, taunt = -20, screenAt = 0, lead = -1, offs = 0, overtakes = 0, res = null, waits = [];
    let rec = +save.get('lap' + o.mode) || null;
    const until = f => new Promise(r => waits.push({ f, r })), sleep = s => { const e = tick + s; return until(() => tick >= e); }, tapped = () => { const p = input.pressed; return p[' '] || p.enter || p.tap || p.mouse || p.boost || p.brake; }, rest = s => { const e = tick + s, b = tick + .35; return until(() => tick >= e || tick > b && tapped()); };
    const say = (k, who = null, every = 7) => { if (tick - said < every) return; said = tick; H.radio(who || { a: '#c4142f', who: 'টিম রেডিও' }, any(SAY[k])); };
    const dist = c => c.lap * L + c.s, RUNO = 'RUNO GRAND PRIX';
    function reset() {
      const g = bots.slice().sort((a, b) => b.pace - a.pace); g.splice(SLOT, 0, me); g.forEach((c, k) => { c.put(L - 6 - k * 8, k % 2 ? 3.2 : -3.2); c.lap = -1; Object.assign(c, { seen: -1, mark: 0, fin: null, times: [], slot: k, bump: 0, go: .16 + random() * .34 + k * .004, wild: random() }); if (c.bot) { c.grid = 1; c.ease = .93 + random() * .09; } });
      phase = 'grid'; now = 0; order = g.slice(); rank = SLOT + 1; best = null; laps = []; flag = done = 0; react = null; stuck = ghost = launch = boosts = top = offs = overtakes = 0; sec = { i: 0, at: 0, best: [null, null, null] }; passed = new Float32Array((LAPS + 3) * N).fill(-1); lead = -1; POD?.hide(); K.side = 0; K.want = 0; fx.clear(); H.lamps(null); SC.lamps(0); K.fn = null; board();
    }

    // ---------------------------------------------------------------- hands and feet
    const pad = () => { for (const p of navigator.getGamepads?.() || []) if (p?.connected && p.axes.length > 1 && p.buttons.length > 7) return p; return null; }; let padWas = [];
    function hands() {
      const k = input.keys, p = input.pressed, b = input.held, q = { steer: 0, gas: 0, brake: 0, boost: false, up: false, down: false, fine: false };
      q.steer = (k.has('arrowright') || k.has('d') ? 1 : 0) - (k.has('arrowleft') || k.has('a') ? 1 : 0); q.gas = k.has('arrowup') || k.has('w') ? 1 : 0; q.brake = k.has('arrowdown') || k.has('s') || b.brake ? 1 : 0; q.boost = k.has('shift') || k.has(' ') || !!b.boost; if (p.e) { q.up = me.manual; } if (p.q) q.down = me.manual;
      if (touch) { if (abs(input.x) > .05) { q.steer = sign(input.x) * min(1, abs(input.x) * 1.08) ** 1.35; q.fine = true; } if (!q.brake) q.gas = 1; }
      const g = pad(); if (g) { const x = g.axes[0], bt = i => g.buttons[i]?.value || 0, hit = i => { const v = bt(i) > .5, was = padWas[i]; padWas[i] = v; return v && !was; }; if (abs(x) > .09) { q.steer = sign(x) * ((abs(x) - .09) / .91) ** 1.4; q.fine = true; } q.gas = max(q.gas, bt(7)); q.brake = max(q.brake, bt(6)); q.boost ||= bt(0) > .5 || bt(5) > .5; if (hit(3)) nextCam(); if (hit(1)) rescue(); if (hit(9)) hold = !hold; }
      return q;
    }
    function rescue() { if (phase !== 'race' || me.fin != null) return; const s = (me.s + L) % L, lap = me.lap; me.put(s, T.lerp(T.line, s / T.ds)); me.lap = lap; me.vx = 14; me.bat = max(.3, me.bat); ghost = 2.2; stuck = 0; K.cut = true; H.call('ট্র্যাকে ফিরলে', '', '', 1100); }

    // ---------------------------------------------------------------- one slice of the race
    let q = { steer: 0, gas: 0, brake: 0 };
    function sim(dt) {
      now += dt; const n = Math.ceil(dt * 110), h = dt / n, free = me.fin != null || AUTO;
      if (now > 0) { // the player: tow first, then the forces
        let tow = 0; for (const b of bots) { let g = b.s - me.s; if (g > L / 2) g -= L; else if (g < -L / 2) g += L; if (g > 3 && g < 48 && abs(b.d - me.d) < 2 && me.vx > 38) tow = max(tow, 1 - g / 48); } me.tow += (tow - me.tow) * min(1, dt * 3);
        for (let k = 0; k < n; k++) { const c = free ? { ...auto(me, me.fin != null ? .74 : +AUTO > .5 ? +AUTO : .97), boost: me.fin == null && me.bat > .4 && me.vx > 45 && abs(T.LK[me.i]) < .003 } : assist(me, q, h); me.step(h, k ? { ...c, up: false, down: false } : c); if (launch > 0) { launch -= h; me.vx += me.kick0 * h * (c.gas > .5 ? 1 : 0); } } }
      const m = max(1, Math.ceil(dt * 60 - .05)), pd = dist(me); for (let r = 0; r < m; r++) { for (const b of bots) { if (now < b.go) continue; const gap = dist(b) - pd, keep = b.fin != null ? .80 : 1 + clamp(-gap / 380, -1, 1) * LV.push * .085; b.step(dt / m, cars, keep); if (b.grid && now > b.go + 1.5 + b.slot * .13) b.grid = 0; b.boost = b.tow > .30 && b.v > 60 && abs(T.LK[b.i]) < .0022; } for (let i = 0; i < cars.length; i++) for (let j = i + 1; j < cars.length; j++) { if (ghost > 0 && i === 0) continue; const J = contact(cars[i], cars[j]); if (J > 3 && (i === 0 || cars[i].near)) { const a = cars[i]; for (let s = 0; s < 6; s++) fx.spark(a.hitX, a.y + .3, a.hitZ, sin(a.h) * a.vx * .6, 1, cos(a.h) * a.vx * .6, 1); if (i === 0) hurt(J, cars[j]); } } }
      ghost -= dt; if (flag && me.fin == null && now - order[0].fin > 70) { me.fin = now; H.call('সময় শেষ', '', '#e5233a', 2400); finish(); } // nobody waits for ever
      for (const c of cars) { if (c.lap > c.seen) cross(c, now - (c.s / max(5, c.vx))); const k = c.lap * N + floor(c.s / T.ds) + N; if (k >= 0 && k < passed.length && passed[k] < 0) for (let j = k; j >= 0 && passed[j] < 0; j--) passed[j] = now; }
      if (me.hitV > 2 && me.bump > 2) { hurt(me.bump, null); me.bump = 0; } if (me.wall && me.vx > 9 && random() < dt * 60) { fx.spark(me.x + (me.hitX - me.x) * .8, me.y + .35, me.z + (me.hitZ - me.z) * .8, sin(me.h) * me.vx * .7, .6, cos(me.h) * me.vx * .7, 2); snd.scrape(1); }
    }
    function hurt(v, other) { K.shake = min(.5, K.shake + v * .022); if (tick - lastHit < .25) return; lastHit = tick; snd.thump(v); if (v > 6) { fx.crash(me.hitX, me.y, me.hitZ, sin(me.h) * me.vx, cos(me.h) * me.vx, min(12, round(v * .8))); for (let k = 0; k < 6; k++) fx.puff('smoke', me.hitX, me.y + .4, me.hitZ, sin(me.h) * me.vx * .4, .6, cos(me.h) * me.vx * .4, .8); if (navigator.vibrate) try { navigator.vibrate(min(140, v * 9)); } catch { /* not allowed */ } } if (v > 9) say('hit', null, 9); if (other && v > 5) H.call('ধাক্কা!', other.bot ? TM[other.id].driver : '', '#e5233a', 1000); }
    function cross(c, at) { // over the line
      c.seen = c.lap; if (c.lap < 1) { c.mark = 0; return; } const t = at - c.mark; c.mark = at; c.times.push(t); if (c.fin != null) return;
      if (c === me) { laps.push(t); const pb = best == null || t < best; if (pb) best = t; if (laps.length > 1 || LAPS === 1) H.gap(clock(t), pb ? '#8a2be2' : '#3a4152', 3200); else H.gap(clock(t), '#3a4152', 3200); if (!AUTO && (rec == null || t < rec)) { if (rec != null) H.call('নতুন রেকর্ড ল্যাপ!', clock(t), '#8a2be2', 2600); rec = t; save.set('lap' + o.mode, t.toFixed(3)); } else if (pb && laps.length > 1) say('fast'); }
      if (c.lap >= LAPS || flag) { c.fin = at; if (!flag) { flag = 1; SC.cheer(1, 12); snd.roar(1); } if (c === me) finish(); } else if (c === me && c.lap === LAPS - 1) { H.banner('শেষ ল্যাপ', '', '#c4142f'); said = -9; say('last'); snd.beep(true); }
    }

    // ---------------------------------------------------------------- who is where
    function sort() { order = cars.slice().sort((a, b) => (a.fin != null || b.fin != null) ? (a.fin == null) - (b.fin == null) || (b.seen - a.seen) || a.fin - b.fin : dist(b) - dist(a)); const r = order.indexOf(me) + 1; if (r !== rank && phase === 'race' && me.fin == null && now > 3) { const up = r < rank, who = order[up ? r : r - 2]; if (who && who !== me) { const n = TM[who.id].driver; H.call(up ? n + '-কে পেরোলে!' : n + ' পেরিয়ে গেল', PLACE[r], up ? '#18a957' : '#e5233a'); if (up) { overtakes++; if (r === 1) { said = min(said, tick - 5); say('lead', null, 4); } else say('up', null, 9); if (near(me.x, me.z) > .3) { SC.cheer(.9, 3); snd.roar(.8); } } else if (tick - taunt > 22) { taunt = tick; H.radio({ ...TM[who.id], who: n }, any(SAY.rival)); said = tick; } else say('down', null, 12); } } if (r !== rank) rank = r; }
    const gapOf = (c, k) => { const t = c.fin != null ? c.fin - (order[0].fin ?? c.fin) : now - passed[clamp(c.lap * N + floor(c.s / T.ds) + N, 0, passed.length - 1)]; return k === 0 ? (c.fin != null ? '🏁' : 'এগিয়ে') : '+' + bn(max(0, t).toFixed(1)); };
    function board() { const lap = clamp(order[0].lap + 1, 1, LAPS); H.tower(order.map(c => c.id), cars.reduce((a, c) => (a[c.id] = phase === 'grid' || now < 5 ? '' : gapOf(c, order.indexOf(c)), a), []), `ল্যাপ ${bn(lap)}/${bn(LAPS)}`, clock(max(0, now), 0)); }
    const boardShow = () => { const a = order.slice(0, 4); SC.show((g, w, h) => { g.textBaseline = 'middle'; g.fillStyle = '#c4142f'; g.fillRect(0, 0, w, 96); g.fillStyle = '#fff'; g.font = '400 60px "Lilita One",Impact,sans-serif'; g.textAlign = 'left'; g.fillText(RUNO, 36, 52); a.forEach((c, i) => { const t = TM[c.id], y = 116 + i * 112; g.fillStyle = '#ffffff14'; g.fillRect(28, y, w - 56, 100); g.fillStyle = t.a; g.fillRect(28, y, 18, 100); if (t.face) { const f = t.face, k = 92 / max(f.width, f.height); g.drawImage(f, 160, y + 4, f.width * k, f.height * k); } g.fillStyle = '#fff'; g.font = '700 62px "Anek Bangla",sans-serif'; g.textAlign = 'center'; g.fillText(bn(i + 1), 100, y + 54); g.textAlign = 'left'; g.fillText(t.driver, 280, y + 54, 520); g.textAlign = 'right'; g.fillStyle = '#ffd84a'; g.fillText(bn(t.no), w - 60, y + 54); }); }); };

    // ---------------------------------------------------------------- cameras
    const CAMS = ['chase', 'far', 'roof', 'cock'], CN = { chase: 'পেছন থেকে', far: 'দূর থেকে', roof: 'ছাদ থেকে', cock: 'ড্রাইভারের চোখে' }; let cam = clamp(+(save.get('cam') ?? 0) || 0, 0, 3); if (Q.get('cam')) cam = +Q.get('cam');
    const K = { p: V(), l: V(), up: V(0, 1, 0), side: 0, want: 0, f: 62, h: 0, shake: 0, cut: true, fn: null, t: 0, spd: 0, roll: 0, look: 0, d: 6 }, tA = V(), tB = V(); let air = 0;
    function nextCam() { cam = (cam + 1) % 4; save.set('cam', cam); K.cut = true; H.call('ক্যামেরা: ' + CN[CAMS[cam]], '', '', 1000); }
    const SPOTS = []; for (let s = 60; s < L - 30; s += 121) { const i = T.w(round(s / T.ds)), k = T.lerp(T.K, i + 6), at = e => T.pose(i, e * (HALF + 3)), hid = e => SC.signs.some(g => hypot(g.x - at(e).x, g.z - at(e).z) < 24); let sd = abs(k) > .0025 ? -sign(k) : (SPOTS.length % 2 ? 1 : -1); if (hid(sd)) sd = -sd; const open = C.kind[sd > 0 ? 1 : 0][i] === 0, d = sd * ((sd > 0 ? T.wallR : T.wallL)[i] + (open ? 5 : -.7)), p = T.pose(i, d); SPOTS.push({ s, x: p.x, z: p.z, y: T.Y[i] + (open ? 2.6 : 2.0) + [0, 1.6, .5, 2.4][SPOTS.length % 4] }); }
    const watch = (c, lens = 3.3) => () => { const S = SPOTS[clamp(floor((c.s + 1 - SPOTS[0].s + 62) / 121), 0, SPOTS.length - 1)], e = hypot(S.x - c.x, S.z - c.z), ld = min(clamp(c.vx * .05, 0, 4), e * .10); K.p.set(S.x, S.y, S.z); K.l.set(c.x + sin(c.h) * ld, c.y + .55, c.z + cos(c.h) * ld); K.f = clamp(2 * atan2(lens, e) / D2R, 7, 58); K.world = true; }; // cameramen by the road, passing the car on
    function eye(dt) {
      K.t += dt; const v = me.vx, m = CAMS[cam], tall = camera.aspect < .85, R = FL.cars[0]; K.world = false; K.up.set(0, 1, 0); let hide = -1; K.shake *= exp(-dt * 5); K.spd += (smooth(28, 92, v) - K.spd) * min(1, dt * 3); air += (me.boost - air) * min(1, dt * 4);
      if (K.fn) K.fn(K.t, dt); else if (m === 'chase' || m === 'far') { const far = m === 'far', back = input.keys.has('b') ? PI : 0, want = me.h - clamp(atan2(me.vy, max(8, abs(v))), -.5, .5) * .45; K.h = K.cut ? want : K.h + wrap(want - K.h) * (1 - exp(-dt * (far ? 6.5 : 9))); K.d += ((far ? 8.6 : 6.0) + clamp(me.ax, -30, 18) * .028 + K.spd * .5 - K.d) * (K.cut ? 1 : min(1, dt * 5)); const hh = K.h + back, D = K.d * (tall ? 1.18 : 1), h_ = far ? 3.05 : 2.0; let px = me.x - sin(hh) * D, pz = me.z - cos(hh) * D; const l = T.locate(px, pz, me.i), lim = (l.d > 0 ? T.wallR : T.wallL)[l.i] - .5; if (abs(l.d) > lim) { const u = abs(l.d) - lim; px -= T.nx(l.i) * sign(l.d) * u; pz -= T.nz(l.i) * sign(l.d) * u; } K.p.set(px, max(T.lerp(T.Y, l.i + l.f), me.y - 1) + h_, pz); K.l.set(me.x + sin(hh) * 6, me.y + (far ? .7 : .92), me.z + cos(hh) * 6); K.f = (far ? 58 : 61) + 9 * K.spd + 5 * air; K.up.x += cos(me.h) * me.ay * .0007; K.up.z -= sin(me.h) * me.ay * .0007; }
      else { const ck = m === 'cock', M = R.body.matrixWorld; R.root.updateMatrixWorld(true); K.look += (clamp(me.st * .55 + me.r * .10, -.34, .34) - K.look) * min(1, dt * 6); if (ck) { hide = 0; K.p.set(0, .872, -.06).applyMatrix4(M); K.l.set(-sin(K.look) * 2, .70, -.06 + cos(K.look) * 2).applyMatrix4(M); K.f = 74 + 7 * K.spd + 4 * air; } else { K.p.set(0, 1.12, -.50).applyMatrix4(M); K.l.set(-sin(K.look * .6) * 4.5, .55, cos(K.look * .6) * 4.5).applyMatrix4(M); K.f = 64 + 8 * K.spd + 4 * air; } if (input.keys.has('b')) { K.l.sub(K.p).multiplyScalar(-1).add(K.p); hide = 0; } K.up.set(0, 1, 0).transformDirection(M).lerp(tA.set(0, 1, 0), .35).normalize(); }
      camera.position.copy(K.p); camera.up.copy(K.up); if (!K.world) { const a = .010 * K.spd * K.spd + K.shake * .35 + (me.rough || 0) * .028 * min(1, v / 30), t = tick * 31; camera.position.x += sin(t) * a * .6; camera.position.y += sin(t * 1.37 + 1) * a; camera.position.z += sin(t * 1.13 + 2) * a * .6; } camera.lookAt(K.l); camera.fov = tall && !K.world ? min(92, K.f * 1.30) : K.f; const w = innerWidth, h = innerHeight; K.side += ((K.want || 0) - (K.side || 0)) * min(1, dt * 3) || 0; if (K.side > .01) camera.setViewOffset(w, h, tall ? 0 : w * .23 * K.side, tall ? h * .27 * K.side : 0, w, h); else if (tall && !K.world) camera.setViewOffset(w, h, 0, h * .10, w, h); else if (camera.view) camera.clearViewOffset(); camera.updateProjectionMatrix(); K.cut = false;
      C.speed.value = K.world ? 0 : smooth(18, 75, abs(v)); C.sky.position.set(camera.position.x, -30, camera.position.z); if (K.world) { tA.copy(K.l).sub(K.p); const D = min(24, tA.length()); tA.setLength(D); C.shine(K.focus ? K.focus.x : K.l.x, K.l.y, K.focus ? K.focus.z : K.l.z); } else C.shine(me.x + sin(K.h || me.h) * 14, me.y, me.z + cos(me.h) * 14); return hide;
    }

    // ---------------------------------------------------------------- smoke, dust, sparks, rubber
    const WH = [[AX(1), -.845], [AX(1), .845], [AX(0), -.795], [AX(0), .795]]; function AX(f) { return f ? SIZE.a : -SIZE.b; } const BUMP = [150, 610, 1180, 1500, 2060, L - 230];
    function marks(c, dt) {
      const v = abs(c.vx), sx = sin(c.h), cz = cos(c.h), rx = -cz, rz = sx, mine = c === me, fl = c.lock || 0, sp = c.spin || 0, slF = mine ? smooth(.10, .20, abs(c.slipF)) * smooth(6, 14, v) : 0, slR = mine ? smooth(.10, .21, abs(c.slipR)) * smooth(6, 14, v) : 0, bvx = sx * c.vx, bvz = cz * c.vx;
      for (let k = 0; k < 4; k++) { const [a, b] = WH[k], x = c.x + sx * a + rx * b, z = c.z + cz * a + rz * b, su = c.surf[k], soft = su === 'grass' || su === 'sand', p = k < 2 ? max(fl, slF * .7) : max(sp * (v < 45 ? 1 : .4), slR); fx.skid(c.id * 4 + k, x, c.y + .034, z, rx, rz, k < 2 ? .13 : .18, soft ? 0 : p * .8 + (now < 2.2 && now > c.go && k > 1 && v > .5 ? .55 : 0));
        if (soft && v > 6) { if (random() < dt * (su === 'sand' ? 60 : 34) * min(1, v / 26)) fx.puff(su, x, c.y + .1, z, bvx * .22, .4 + v * .02, bvz * .22, min(1, .35 + v / 45)); if (su === 'sand' && mine && random() < dt * 24) fx.crash(x, c.y - .2, z, bvx * .5, bvz * .5, 0); } else if (p > .22 && random() < dt * 48 * p) fx.puff(k < 2 ? 'smoke' : 'burn', x, c.y + .08, z, bvx * .30, .2, bvz * .30, min(1, p)); else if (now < 1.7 && now > c.go && k > 1 && random() < dt * 20) fx.puff('burn', x, c.y + .1, z, -sx * 2.5, .3, -cz * 2.5, .6); }
      let show = 0; if (v > 66) for (const s of BUMP) { const g = c.s - s; if (g > 0 && g < 34) show = 1; } if (show || (mine && v > 44 && c.rough > .5 && c.surf.includes('kerb'))) { if (random() < dt * 62) fx.spark(c.x - sx * 1.5, c.y + .05, c.z - cz * 1.5, bvx * .72, 1.2, bvz * .72, lite ? 1 : 3); } if (v > 40 && random() < dt * 7) fx.puff('air', c.x - sx * 2.6, c.y + .2, c.z - cz * 2.6, bvx * .45, .3, bvz * .45, 1); if (c.shift) { if (mine) snd.shift(c.shift > 0); if (c.shift < 0 && c.rpm > 8600 && random() < .7) for (let k = 0; k < 2; k++) fx.puff('fire', c.x - sx * 2.35, c.y + .52, c.z - cz * 2.35, bvx * .96, .1, bvz * .96, 1); c.shift = 0; }
    }

    // ---------------------------------------------------------------- map
    const map = A.map?.getContext('2d'), mapBase = document.createElement('canvas'), MS = 420, MH = 280; if (A.map) { A.map.width = MS; A.map.height = MH; } { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let i = 0; i < N; i++) { x0 = min(x0, T.X[i]); x1 = max(x1, T.X[i]); z0 = min(z0, T.Z[i]); z1 = max(z1, T.Z[i]); } const k = min((MS - 44) / (x1 - x0), (MH - 44) / (z1 - z0)), ox = MS / 2 - (x0 + x1) / 2 * k, oz = MH / 2 - (z0 + z1) / 2 * k; K.map = (x, z) => [x * k + ox, z * k + oz]; mapBase.width = MS; mapBase.height = MH; const g = mapBase.getContext('2d'); g.lineJoin = 'round'; for (const [w, c] of [[17, '#0b0d18c8'], [10, '#f3f4f6'], [5, '#5a6070']]) { g.lineWidth = w; g.strokeStyle = c; g.beginPath(); for (let i = 0; i <= N; i += 4) g[i ? 'lineTo' : 'moveTo'](...K.map(T.X[T.w(i)], T.Z[T.w(i)])); g.closePath(); g.stroke(); } const [sx, sz] = K.map(T.X[0], T.Z[0]); g.fillStyle = '#ff3b3b'; g.fillRect(sx - 3, sz - 11, 6, 22); }
    function drawMap() { if (!map) return; map.clearRect(0, 0, MS, MH); map.drawImage(mapBase, 0, 0); for (const c of [...order].reverse()) { const [x, z] = K.map(c.x, c.z), m = c === me; map.beginPath(); map.arc(x, z, m ? 14 : 11, 0, 7); map.fillStyle = TM[c.id].a; map.fill(); map.lineWidth = m ? 4 : 2.5; map.strokeStyle = m ? '#fff' : '#0b0d18'; map.stroke(); } }

    // ---------------------------------------------------------------- every frame
    let slowT = 0, seatT = 0; const O = [];
    function frame(real, t) {
      if (PH.on) return; if (input.pressed.f) return PH.open();
      if (input.pressed.p || input.pressed.escape) { hold = !hold; if (hold) H.call('বিরতি', 'P', '#c4142f', 9e6); else H.call('চলো!', '', '', 700); } if (input.pressed.c) nextCam(); if (input.pressed.r) rescue(); if (input.pressed.cam) nextCam(); if (input.pressed.m) { me.manual = !me.manual; H.call(me.manual ? 'গিয়ার: নিজে (Q নিচে, E ওপরে)' : 'গিয়ার: অটো', '', '', 1600); }
      const dt = hold ? 0 : real; q = hands(); for (let r = 0; r < FAST; r++) { tick += dt; for (const w of waits.slice()) if (w.f()) { waits.splice(waits.indexOf(w), 1); w.r(); } if (dt && phase === 'race') sim(dt); }
      if (phase === 'grid') { const g = AUTO ? .3 : q.gas && !touch ? 1 : 0; me.th += (g - me.th) * min(1, dt * 9); me.rpm += (IDLE + me.th * (6200 + sin(tick * 9) * 500) - me.rpm) * min(1, dt * 7); for (const b of bots) { b.rpm = 5200 + 2600 * max(0, sin(tick * (1.6 + b.wild) + b.wild * 9)); b.th = .4; } }
      else if (react == null && now >= 0 && (q.gas || AUTO)) { react = max(0, now); const early = react < .02 && !touch; me.kick0 = touch ? 1.2 : early ? -2.6 : react < .32 ? 3.4 : react < .55 ? 1.2 : 0; launch = 1.5; if (!touch && !AUTO) H.call(early ? 'আগেই গ্যাস চেপে রেখেছিলে, চাকা ঘুরে গেল' : react < .32 ? 'দুর্দান্ত স্টার্ট!' : react < .55 ? 'ভালো স্টার্ট' : 'দেরি হয়ে গেল', early ? '' : bn(react.toFixed(2)) + ' সে.', react < .55 && !early ? '#18a957' : '#d98a00', 1900); if (early) for (let k = 0; k < 14; k++) fx.puff('burn', me.x - sin(me.h) * 1.7, me.y + .1, me.z - cos(me.h) * 1.7, 0, .3, 0, 1); }
      cars.forEach((c, i) => { FL.move(i, c, dt, tick); if (dt && phase === 'race') { c.near = FL.cars[i].d < 90; if (c.near) marks(c, dt); else c.shift = 0; } });
      const hide = eye(max(dt, 1e-4)); FL.show(camera, { hide, near: K.world ? 18 : 12 }); if (phase === 'podium') POD.tick(dt, K.t, fx); fx.tick(dt); for (const u of C.ups) u(dt, tick, camera); line?.set(me.s, me.vx, phase === 'race' && me.fin == null && !K.fn ? 1 : 0);
      // rules of the road for the player
      if (dt && phase === 'race' && me.fin == null) { top = max(top, me.vx); if (me.off) { offs += dt; if (offs > .9 && offs < .9 + dt * 1.5) say('off', null, 9); } else offs = 0; if (me.wrong > 90) H.call('উল্টো দিকে যাচ্ছো!', 'R', '#e5233a', 500); stuck = abs(me.vx) < 2.6 && q.gas && now > 4 ? stuck + dt : 0; if (stuck > 2) rescue(); if (me.bat < .12 && !AUTO) say('low', null, 26); if (me.tow > .55 && me.bat > .3 && !me.boost && me.vx > 55) say('tow', null, 20);
        const S3 = L / 3, si = min(2, floor(me.s / S3)); if (me.seen >= 0 && si !== sec.i) { const t = now - me.mark; if (si === sec.i + 1) { const b = sec.best[sec.i]; if (b != null) H.gap((t < b ? '−' : '+') + bn(abs(t - b).toFixed(2)), t < b ? '#18a957' : '#e5233a'); if (b == null || t < b) sec.best[sec.i] = t; } sec.i = si; } }
      if (phase === 'race') sort();
      const nose = CAMS[cam] === 'cock' && !K.fn && !input.keys.has('b'), kmh = round(abs(me.vx) * 3.6), gear = phase === 'grid' ? 'N' : me.gear < 0 ? 'R' : abs(me.vx) < .4 && !me.th ? 'N' : me.gear, rev = me.rpm / RED; H.dash({ kmh, gear, rev, bat: me.bat, boost: me.boost, tow: me.tow > .4 }); el.classList.toggle('nose', nose); if (nose) { FL.cars[0].seat.turn(clamp(me.st * 5.2, -2, 2)); if ((seatT += real) > .07) { seatT = 0; FL.cars[0].seat.show({ gear: String(gear), kmh: bn(kmh), rev, bat: me.bat, lap: 'ল্যাপ ' + bn(clamp(me.lap + 1, 1, LAPS)), pos: PLACE[rank], blink: sin(tick * 40) > 0 }); } }
      if ((slowT += real) > .08) { slowT = 0; board(); drawMap(); H.time(phase === 'grid' ? clock(0, 1) : clock(max(0, (me.fin ?? now) - (me.fin != null ? (me.fin - laps.at(-1)) : me.mark)), 1), clock(best), clock(rec)); if (tick - screenAt > 2 && order[0].id !== lead) { screenAt = tick; lead = order[0].id; boardShow(); } H.side?.(...beside()); }
      // sound: what the ear at the camera hears
      O.length = 0; tA.setFromMatrixColumn(camera.matrixWorld, 0); for (const c of cars) { if (c === me && !K.world) continue; tB.set(c.x, c.y, c.z).sub(camera.position); const d = max(1, tB.length()), cv = tB.set(c.x - camera.position.x, 0, c.z - camera.position.z).normalize(), rel = (sin(c.h) * c.vx - (K.world ? 0 : sin(me.h) * me.vx)) * cv.x + (cos(c.h) * c.vx - (K.world ? 0 : cos(me.h) * me.vx)) * cv.z; O.push({ rpm: c.rpm, th: c.th, dist: K.world ? d * .55 : d, pan: cv.dot(tA) * .9, rel }); } if (phase === 'podium') { O.length = 0; if (random() < real * .4) snd.roar(.9); } O.sort((a, b) => a.dist - b.dist); const sl = max(me.lock * .8, smooth(.085, .20, abs(me.slipR)), smooth(.10, .19, abs(me.slipF)) * .55, me.vx < 30 ? me.spin * .7 : 0); snd.tick(real, { rpm: me.rpm, th: me.th, v: abs(me.vx), slip: hold ? 0 : sl * (me.off ? .2 : 1), dirt: me.surf.some(s => s === 'grass' || s === 'sand') ? 1 : 0, kerb: me.surf.includes('kerb') ? 1 : 0, boost: me.boost, inside: nose || CAMS[cam] === 'roof', k: K.world || hold ? 0 : 1 }, O, near(camera.position.x, camera.position.z));
    }
    const beside = () => { let l = 0, r = 0; if (phase === 'race' && me.fin == null) for (const b of bots) { let g = b.s - me.s; if (g > L / 2) g -= L; else if (g < -L / 2) g += L; const e = b.d - me.d; if (g < 1.5 && g > -9 && abs(e) < 4.2) { if (e < -.6) l = max(l, 1 - abs(g + 2) / 9); else if (e > .6) r = max(r, 1 - abs(g + 2) / 9); } } return [l, r]; };

    // ---------------------------------------------------------------- photo mode
    let was_ = null; const PH = photoMode(A, { can: () => phase === 'race' && !el.querySelector('.a-end'), place: (out, x, y, z) => out.set(me.x - cos(me.h) * x + sin(me.h) * z, me.y + y, me.z + sin(me.h) * x + cos(me.h) * z), keep(p) { p.y = max(p.y, me.y + .28); },
      open() { was_ = [hold, K.fn, K.t, K.world]; hold = true; snd.mute?.(true); }, close() { [hold, K.fn, K.t, K.world] = was_; K.cut = true; snd.mute?.(false); },
      draw(_, soft, pose) { K.fn = () => { const o_ = pose(); K.p.copy(o_.p); K.l.copy(o_.l); K.f = o_.f; K.world = true; K.focus = null; }; K.cut = true; FL.show(camera, { hide: eye(1e-4), near: 18 }); if (FX.U) { FX.U.k.value = 0; FX.U.hz.value.z = 0; } }, save: side => FX.shot(side) });

    // ---------------------------------------------------------------- the show
    const G = (s, d, y) => { const p = T.pose(s / T.ds, d); return [p.x, T.lerp(T.Y, s / T.ds) + y, p.z]; };
    async function play() {
      reset(); H.vis(false); SC.cheer(.8, 6); snd.roar(.7); K.focus = null; if (Q.get('start') !== 'go') {
        const a = me.slot, from = i => L - 6 - i * 8;
        K.t = 0; K.fn = t => { const u = smooth(0, 3, t); K.p.set(...G(11 - u * 7, -5.5 + u * 3.4, 9.5 - u * 7.2)); K.l.set(...G(-17 - u * 3, -.4, .6)); K.f = 50 - u * 6; K.world = true; K.focus = { x: K.l.x, z: K.l.z }; }; setTimeout(() => { if (!dead) H.banner(RUNO, '', '#c4142f'); }, 1100); await rest(2.7);
        K.t = 0; K.fn = t => { const s = mix(from(0) + 5, from(a) + 3.5, smooth(0, 2.4, t)); const tall = camera.aspect < .85, side = a % 2 ? 1 : -1; K.p.set(...G(s, 0, tall ? .8 : .62)); K.l.set(...G(s - (tall ? 7 : 9), side * (tall ? 2.7 : 3.2 * smooth(1.2, 2.4, t)), tall ? .75 : .55)); K.f = tall ? 60 : 52; K.world = true; K.focus = null; }; await rest(1.5);
        K.t = 0; K.fn = t => { const b = me.h + (a % 2 ? .62 : -.62) + (a % 2 ? 1 : -1) * t * .11; K.p.set(me.x + sin(b) * 5.0, me.y + .85 + t * .10, me.z + cos(b) * 5.0); K.l.set(me.x, me.y + .52, me.z); K.f = 38; K.world = true; }; H.call(TM[0].driver, 'গ্রিডে ' + PLACE[a + 1], TM[0].b, 2000); await rest(2.2);
      }
      if (dead) return; K.fn = null; K.cut = true; H.vis(true); H.call(touch ? 'লাল বাতি নিভলেই ছুট!' : 'লাল বাতি নিভলেই গ্যাস!', '', '', 2600); H.help(touch ? 'বাঁয়ে স্টিক দিয়ে ঘোরাও, গ্যাস নিজে থেকেই থাকে · ডানে <b>ব্রেক</b> আর <b>বুস্ট</b>' : [['↑', 'গ্যাস'], ['↓', 'ব্রেক'], ['← →', 'স্টিয়ারিং'], ['Shift', 'বুস্ট'], ['C', 'ক্যামেরা'], ['B', 'পেছনে দেখো'], ['R', 'ট্র্যাকে ফেরো'], ['P', 'বিরতি']].map(([k, t]) => `<b>${k}</b><span>${t}</span>`).join(''), touch ? 5200 : 14000);
      await sleep(.8); for (let n = 1; n <= 5; n++) { H.lamps(n); SC.lamps(n); snd.beep(false); await sleep(.82); } await sleep(.35 + random() * 1.25); H.lamps(0); SC.lamps(0); snd.beep(true); snd.go(); SC.cheer(1, 6); now = -1e-6; phase = 'race'; setTimeout(() => { if (!dead) H.lamps(null); }, 900); await sleep(3.2); if (me.fin == null) say('start', null, 0);
    }
    async function finish() {
      sort(); const r = order.indexOf(me) + 1; done = r; H.banner(r === 1 ? 'জয়!' : PLACE[r], r === 1 ? 'প্রথম স্থান' : r < 4 ? 'পোডিয়াম!' : 'ফিনিশ', r === 1 ? '#18a957' : r < 4 ? '#d9a400' : '#c4142f'); snd.roar(1); SC.cheer(1, 14); said = -9; say(r === 1 ? 'win' : r < 4 ? 'pod' : 'end', null, 0); snd.beep(true);
      await sleep(1.1); if (dead) return; K.t = 0; K.fn = watch(me); H.vis(false); await rest(4.4); if (dead) return; const all = table(); ceremony(all.slice(0, 3).map(x => x.c)); await rest(5); if (dead) return; result(all.findIndex(x => x.c === me) + 1, all);
    }
    function table() { // cars still out are given the time they are heading for
      const end = c => c.fin ?? now + ((c.seen < LAPS ? (LAPS - c.lap) * L : L) - c.s) / (50 * (c.pace || .8)), all = cars.map(c => ({ c, t: end(c), l: c.fin != null ? c.seen : LAPS })).sort((a, b) => (a.c.fin == null) - (b.c.fin == null) || b.l - a.l || a.t - b.t); return all; }
    // the first three on the podium, their cars parked in front, everybody else gone
    function ceremony(top) {
      POD ??= podium(scene, T); fx.clear(); POD.show(top.map(c => TM[c.id])); cars.forEach(c => { const i = POD.parks[top.indexOf(c)] ? top.indexOf(c) : -1; Object.assign(c, { y: i < 0 ? -80 : POD.y - .03, slope: 0, st: 0, ax: 0, ay: 0, br: 0, th: 0, boost: false, rough: 0, lock: 0, shift: 0, rpm: IDLE }); if (c.bot) c.v = 0; else c.vx = c.vy = 0; if (i >= 0) { const [x, z, h] = POD.parks[i]; c.x = POD.x - z; c.z = POD.z + x; c.h = -PI / 2 + h; } });
      phase = 'podium'; K.t = 0; K.fn = t => { const wide = camera.aspect < .85 ? 1.72 : 1, a = (-.62 + smooth(0, 7, t) * .52) / (wide * wide), r = (13 - smooth(0, 6, t) * 2.6) * wide; K.p.set(POD.x - cos(a) * r, POD.y + 1.5 + smooth(0, 6, t) * .5, POD.z + sin(a) * r); K.l.set(POD.x, POD.y + 2.3, POD.z); K.f = 40; K.world = true; K.focus = null; }; SC.cheer(1, 40); snd.roar(1); snd.beep(true);
    }
    function result(r, all) {
      const t0_ = all[0].t; K.want = 1; if (alive()) { A.result({ title: r === 1 ? 'তুমি জিতেছো! ১ম' : `তুমি ${PLACE[r]} হয়েছো`, win: r <= 3, rows: [['মোট সময়', clock(me.fin)], ['সেরা ল্যাপ', clock(best)], ['সর্বোচ্চ গতি', bn(round(top * 3.6)) + ' কিমি/ঘ'], ['ওভারটেক', bn(overtakes) + ' বার']], again: () => { play().catch(oops); } });
        const card = el.querySelector('.a-card'), tb = document.createElement('div'); tb.className = 'r-res'; tb.innerHTML = all.map(({ c, t, l }, i) => `<div class="${c === me ? 'me' : ''}" style="--t:${TM[c.id].a}"><b>${bn(i + 1)}</b><i></i><span></span><em>${i === 0 ? clock(t) : l < all[0].l ? 'এক ল্যাপ পেছনে' : '+' + bn((t - t0_).toFixed(3))}</em></div>`).join(''); [...tb.children].forEach((d, i) => { d.querySelector('span').textContent = TM[all[i].c.id].driver; }); card?.querySelector('h2')?.after(tb); card?.classList.add('r-card'); }
    }
    const oops = e => { console.error(e); if (!dead) { A.toast('কিছু একটা গোলমাল হলো, আবার শুরু করো', 2600); } };

    // ---------------------------------------------------------------- go
    A.setButtons([{ id: 'boost', label: 'বুস্ট', cls: 'blue' }, { id: 'brake', label: 'ব্রেক', cls: 'red' }]); const hush = () => snd.mute?.(document.hidden); document.addEventListener('visibilitychange', hush); reset(); A.loop(frame);
    if (import.meta.env.DEV) globalThis.rac = { snd, sfx: o.sfx, me, bots, cars, T, K, FL, fx, H, C, SC, A, FX, LV, watch, get phase() { return phase; }, get now() { return now; }, get rank() { return rank; }, get order() { return order.map(c => TM[c.id].name); }, get tick() { return tick; }, get react() { return react; }, get best() { return best; }, set fast(v) { FAST = v; }, set cam(v) { cam = v; K.cut = true; }, finish, result, table, ceremony, rescue, hold: v => { hold = v; } };
    const kill = () => { dead = true; PH.stop(); waits = []; document.removeEventListener('visibilitychange', hush); snd.stop(); H.end(); FX.dispose(); scene.environment?.dispose?.(); A.stop(); A.renderer.forceContextLoss(); };
    eye(.016); FL.show(camera); await rehearse(A, FX, async () => { await new Promise(r => setTimeout(r, hurry() ? 0 : 12)); if (!alive()) throw 0; }); FX.draw?.(); if (!alive()) { kill(); return null; } progress(1);
    const G_ = { stop: kill, enter(p) { if (dead) return; p.sfx?.unlock?.(); snd.stop(); snd = raceSound(p.sfx, VO); if (import.meta.env.DEV) rac.snd = snd; A.park(false); FX.soft?.(true); el.style.opacity = 1; play().catch(oops); }, begin() { FX.soft?.(false); el.classList.remove('under'); ready(); } };
    if (park) return G_; G_.enter(o); G_.begin(); return G_;
  } catch (e) { if (!dead) { FX.dispose(); A.stop(); A.renderer.forceContextLoss(); } if (e === 0) return null; throw e; }
}
