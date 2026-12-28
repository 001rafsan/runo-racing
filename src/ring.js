// The four big roads: DHAKA, SAKURA and the MONSOON stage are closed circuits, TRAMONTO is a mountain pass from one gate to
// the next. This file is the race: controls, cameras, laps, places, zones, result. How a machine moves is in wdrive.js, the
// picture comes from src/rr (the Strada engine, MIT, see LICENSE-STRADA.txt), one copy of it for every road.
import { Vector3 } from 'three';
import { createAct, bn, goWide } from './act.js';
import { clamp, mix, step as smooth, wrap } from './wroute.js';
import { Rig, Rival, bump } from './wdrive.js';
import { GARAGE, KEY } from './garage.js';
import { whud, clock } from './whud.js';
import { wildSound } from './wsound.js';
import { photoMode, held, jpeg, ultra } from './photo.js';
const { PI, sin, cos, tan, atan, abs, min, max, hypot, random, sign, exp, round, sqrt } = Math, DEV = import.meta.env.DEV, Q = DEV ? new URLSearchParams(location.search) : new URLSearchParams(), V = (x = 0, y = 0, z = 0) => new Vector3(x, y, z);
const save = { get: k => { try { return localStorage.getItem('runo-racing-' + k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem('runo-racing-' + k, v); } catch { /* private window */ } } };
const coarse = matchMedia('(hover: none), (pointer: coarse)').matches, weak = coarse && (navigator.deviceMemory || 4) < 6 || navigator.deviceMemory < 4;
export const ROADS = {
  dhaka: { engine: () => import('./rr/engine.js?road=dhaka'), title: 'DHAKA CITY RUN', kind: 'dhaka', laps: 2, rivals: 3, tint: '#ffb43a', sky: 'journey', at: { fly: [760, 2280], lake: [2660, 3480], metro: [3500, 4580], old: [4600, 5540] }, zones: [['fly', 'FLYOVER', '#59c8ff'], ['lake', 'LAKE ROAD', '#ffb43a'], ['metro', 'METRO LINE', '#36e08a'], ['old', 'OLD TOWN', '#ff5ad0']] },
  japan: { engine: () => import('./rr/engine.js?road=japan'), title: 'SAKURA PASS', kind: 'japan', laps: 2, rivals: 3, tint: '#ff8ab0', sky: 'journey', at: { old: [1010, 1660], tunnel: [1890, 2240], lake: [3230, 3620], red: [3700, 4540], neon: [4600, 5540] }, zones: [['old', 'OLD CAPITAL', '#ffb060'], ['tunnel', 'CEDAR TUNNEL', '#bfe0ff'], ['lake', 'LONG BRIDGE', '#59c8ff'], ['red', 'RED VALLEY', '#ff5a3a'], ['neon', 'NEON STREET', '#ff5ad0']] },
  sera: { engine: () => import('./rr/engine.js?road=sera'), title: 'PASSO TRAMONTO', kind: 'sera', laps: 1, rivals: 3, tint: '#ffb060', sky: 'journey', from: 15900, length: 8400, line: 100, goal: 8000, at: { tunnel: [420, 840], bridge: [1930, 2250], village: [2740, 2940], coast: [4000, 4400], town: [5560, 6020], last: [7330, 7580] }, zones: [['tunnel', 'GALLERIA', '#bfe0ff'], ['bridge', 'PONTE ALTO', '#59c8ff'], ['village', 'BORGO ALTO', '#ffcf8a'], ['coast', 'COSTA D\'ORO', '#ff9a4a'], ['town', 'PORTO TRAMONTO', '#ffcf8a'], ['last', 'ULTIMO PAESE', '#ffcf8a']] },
  jungle: { engine: () => import('./rr/engine.js?road=sylhet'), title: 'MONSOON STAGE', kind: 'jungle', laps: 1, rivals: 0, tint: '#ffd84a', sky: 'afternoon', rally: true, medal: [150, 168, 195], at: { forest: [900, 2100], bridge: [2290, 2560], hills: [2900, 3700], stones: [3750, 3930], bazaar: [5120, 5440] }, zones: [['forest', 'RAIN FOREST', '#7ad06a'], ['bridge', 'RED BRIDGE', '#ff5a3a'], ['hills', 'TEA HILLS', '#c8d85a'], ['stones', 'STONE RIVER', '#59c8ff'], ['bazaar', 'BAZAAR', '#ffcf8a']] },
};
// The four supercars on the shelf and what stands on the road for each: model, paint, stripes.
const BODY = { shark: { id: 9, tint: '#8a1026', design: [0, 0, 0] }, tiger: { id: 6, tint: '#e2501c', design: [0, 0, 2] }, doyel: { id: 1, tint: '#0d6b44', design: [0, 0, 1] }, chitra: { id: 8, tint: '#d9dde2', design: [0, 0, 3] } }, RALLY = { id: 11, tint: '#f4f4f2', design: [2, 1, 2] };
const CARS = Object.keys(BODY), choice = () => { let c = null; try { c = localStorage.getItem(KEY); } catch { /* private window */ } return CARS.includes(c) ? c : 'shark'; };
const engines = {}, engine = key => engines[key] ??= ROADS[key].engine().catch(e => { delete engines[key]; throw e; });
export const warm = key => engine(key).then(() => {}, () => {});

export async function ring(o, { key = 'dhaka', progress = () => {}, alive = () => true, ready = () => {}, park = false } = {}) {
  const I = ROADS[key]; let easy = o.rules !== 'quick', dead = false, G = null; const E = await engine(key); if (!alive()) return null; if (!park) o.sfx?.unlock?.();
  const A = createAct({ back: o.back, sfx: o.sfx, bg: '#0b0d12', fog: null, hold: true, own: true }), { input, el, canvas } = A, touch = input.touch; el.style.opacity = 0; el.style.transition = 'opacity .4s'; el.classList.add('under'); if (park) A.park(true);
  try {
    el.classList.add('road'); const body = c => I.rally ? RALLY : BODY[c]; let car = choice(); const T = E.track({ name: I.title, from: I.from, length: I.length, at: I.at }), L = T.L, LOOP = T.loop, LAPS = LOOP ? +Q.get('laps') || I.laps : 1, LINE = LOOP ? 0 : I.line, GOAL = LOOP ? LAPS * L : +Q.get('goal') || I.goal;
    // ------------------------------------------------------------- the picture
    G = new E.Renderer(canvas, v => progress(.05 + v * .6)); const first = body(car); const wish = () => ultra() ? E.ULTRA : weak || save.get('lite') ? E.LIGHT : 0; let quality = wish(), plan = null, scale = .88, cool = 0, timer = null;
    await G.prepare(quality, () => { G.force = true; }, { id: first.id, tint: first.tint, look: E.factoryLook, style: 0, interior: false }); if (!alive()) throw 0; timer = new E.WorkTimer(G.r.getContext());
    const fit = () => { if (!plan) { plan = E.resolutionPlan(E.viewAt(quality), canvas.clientWidth, canvas.clientHeight, devicePixelRatio, 60); if (quality === E.ULTRA) plan = { ...plan, floor: max(plan.floor, .9), initial: max(plan.initial, .9) }; /* Ultra gives up very little sharpness for speed */ scale = plan.initial; } const b = E.pixelBudget(quality, scale, false, true); if (G.view !== b.view || G.scale !== b.scale || G.mirrorScale !== b.mirrorScale || !G.adaptive) { timer.reset(); G.setFidelity(b.view, b.scale, b.mirrorScale, true); } };
    let onSize = null; const sized = () => { plan = null; fit(); G.resize(); G.force = true; onSize?.(); }; A.setRender(() => {}, sized);
    // what the engine needs to know about our car; our own driving fills it in
    const S = new E.Drive((type, data) => { if (type === 'impact') G.crashes.impact(data); }); S.trafficEnabled = false; S.weather = 0; S.traffic = []; S.nearby = []; S.toll = null; if (!LOOP) S.mode = 'race'; G.rig.style = I.sky; G.rig.weather = 0; G.motion = true; G.camIndex = 0;
    const reset_ = () => { S.nearby = []; S.traffic = []; S.wrecked = false; S.incident = null; S.race = null; };
    async function dress(c) { car = c; const b = body(c); if (G.car?.data.id !== b.id) await G.changeCar(b.id, b.tint, E.factoryLook, 0); else G.car.setPaint(b.tint); if (S.carId !== b.id) { S.select(b.id); reset_(); } G.car.setDesign?.(b.design); S.railPaint = E.paint(b.tint).toArray(); me.tune(I.rally ? undefined : GARAGE[c].stats); G.force = true; }

    // ------------------------------------------------------------- the machines
    const me = new Rig(T, I.kind, easy ? 1 : .28), pace = i => (easy ? [1.0, .95, .90] : [1.14, 1.09, 1.03])[i], names = ['নীল', 'লাল', 'ধূসর'], NR = weak ? min(2, I.rivals) : I.rivals;
    const foes = Array.from({ length: NR }, (_, i) => Object.assign(new Rival(T, I.kind, { pace: pace(i) }), { name: o.botName?.(o.bots?.[i]) || names[i], t_: { active: true, sign: 1, travel: 0, sideVel: 0, brake: 0, steer: 0, roll: 0, pitch: 0, heave: 0, engineDamage: 0, tyreDamage: [0, 0, 0, 0], wrecked: false, phase: i * 2, passed: false, grid: 0, seat: i } }));
    const line = () => { const rest = CARS.filter(c => c !== car); foes.forEach((f, i) => { const b = BODY[rest[i]]; Object.assign(f.t_, { id: b.id, variant: b.id, tint: b.tint, design: b.design }); }); };
    await Promise.all([G.fleet([...new Set([first.id, ...(NR ? CARS.map(c => BODY[c].id) : [])])])]); if (!alive()) throw 0;
    const H = whud(A, T, { color: I.tint, laps: LAPS, marks: I.zones.map(z => LOOP ? I.at[z[0]][0] / L : (I.at[z[0]][0] - LINE) / GOAL) }), NOISE = wildSound(null, 'inferno'); let snd = NOISE; const voice = I.rally ? 'jungle' : 'inferno';
    const notes = []; if (I.rally) { let i = 0; while (i < T.N) { const k = T.K[i], s = sign(k); if (abs(k) > .0042) { const a = i; let m = 0; while (i < T.N && T.K[i] * s > .003) { m = max(m, T.K[i] * s); i++; } notes.push({ i: a, dir: s, n: clamp(round(6 - m * 560), 1, 5) }); } i++; } }

    // ------------------------------------------------------------- state
    const CAMS = ['chase', 'far', 'hood', 'cabin', 'film']; let phase = 'grid', now = 0, tick = 0, cam = 0, fin = 0, best = null, mark = 0, shake = 0, rank = 1, waits = [], hold = false, stuck = 0, q = { steer: 0, gas: 0, brake: 0 }, lastEv = '', evAt = -9, top = 0, ghost = 0, passed = 0, film_ = 0, filmAt = 0, busyT = 0, base = 0, push = 0, free = null, freeAt = 0; const start = -26;
    const until = f => new Promise(r => waits.push({ f, r })), sleep = s => { const e = tick + s; return until(() => tick >= e); }, tapped = () => { const p = input.pressed; return p[' '] || p.enter || p.tap || p.mouse || p.boost || p.brake; }, rest = s => { const e = tick + s, b = tick + .3; return until(() => tick >= e || (tick > b && tapped())); };
    const dist = r => LOOP ? r.lap * L + r.s : r.s - LINE, lanes = I.kind === 'sera' ? [1.75, -1.75] : [2.4, -2.4];
    function reset() {
      const at = (r, s, d) => { r.lap = 0; r.put((LOOP ? L : 0) + LINE + s, d); r.lap = LOOP ? -1 : 0; }; at(me, start, lanes[0]); foes.forEach((f, i) => { at(f.rig, start + [1, 9, 11][i], [lanes[1], lanes[0], lanes[1]][i]); f.lane = f.rig.auto = f.rig.d; f.fin = 0; f.t_.travel = 0; });
      phase = 'grid'; now = fin = mark = top = passed = 0; best = null; base = 0; lastEv = ''; push = 0; S.reset(0, 'drive'); if (!LOOP) S.mode = 'race'; reset_(); G.crashes.reset(S); G.trails.reset(); G.leaves.reset(); G.cockpit.repair?.(); pose(0); G.force = true; line();
    }

    // ------------------------------------------------------------- hands
    const pad = () => { for (const p of navigator.getGamepads?.() || []) if (p?.connected && p.axes.length > 1 && p.buttons.length > 7) return p; return null; }; let was = [];
    function hands() {
      const k = input.keys, b = input.held, u = { steer: (k.has('arrowright') || k.has('d') ? 1 : 0) - (k.has('arrowleft') || k.has('a') ? 1 : 0), gas: k.has('arrowup') || k.has('w') ? 1 : 0, brake: k.has('arrowdown') || k.has('s') || b.brake ? 1 : 0, hand: k.has(' ') || !!b.hand, boost: k.has('shift') || !!b.boost, fine: false };
      if (touch) { if (abs(input.x) > .05) { u.steer = sign(input.x) * min(1, abs(input.x) * 1.08) ** 1.4; u.fine = true; } if (!u.brake) u.gas = 1; }
      const g = pad(); if (g) { const x = g.axes[0], v = i => g.buttons[i]?.value || 0, hit = i => { const n = v(i) > .5, w = was[i]; was[i] = n; return n && !w; }; if (abs(x) > .09) { u.steer = sign(x) * ((abs(x) - .09) / .91) ** 1.4; u.fine = true; } u.gas = max(u.gas, v(7)); u.brake = max(u.brake, v(6)); u.boost ||= v(0) > .5; u.hand ||= v(1) > .5; if (hit(3)) next(); if (hit(9)) pause(); } return u;
    }
    const cabin = () => G.interior().catch(() => {}); function view() { const m = CAMS[cam]; if (m === 'cabin') cabin(); G.camIndex = { chase: 0, far: 1, hood: 2, cabin: 4, film: 0 }[m]; film_ = 0; filmAt = tick; }
    const next = () => { cam = (cam + 1) % CAMS.length; view(); H.tip({ chase: 'পেছনের ক্যামেরা', far: 'দূরের ক্যামেরা', cabin: 'ড্রাইভারের চোখে', hood: 'সামনের ক্যামেরা', film: 'সিনেমা ক্যামেরা (গাড়ি তুমিই চালাচ্ছো)' }[CAMS[cam]], 1.6); }, pause = () => { hold = !hold; H.tip(hold ? 'বিরতি · <b>P</b> চাপলে আবার শুরু' : '', hold ? 999 : 0); snd.mute(hold); };
    function rescue(at = me.s, v = 16) { if (ghost > .8) return; ghost = 1.6; H.fade(1, 160); stuck = 0; busyT = .3; const lap = me.lap; sleep(.28).then(() => { me.put(LOOP ? (at + L) % L : at, 0, v); me.lap = lap; me.dead = 0; G.force = true; G.trails.reset(); H.fade(0, 420); }); }

    // ------------------------------------------------------------- one slice of time
    const AUTO = Q.has('auto'), auto = () => { const v = me.v; if (!LOOP && phase === 'end') return { steer: 0, gas: 0, brake: 1 }; let c = 0; for (let j = 3; j < 14 + v * .9; j += 3) c = max(c, abs(T.K[T.w(me.i + j)])); const vt = min(phase === 'end' ? 38 : 99, sqrt(me.C.grip * .84 / max(c, .0008))); return { steer: 0, gas: v < vt ? 1 : 0, brake: v > vt + 2 ? clamp((v - vt) * .15, 0, 1) : 0, boost: phase === 'race' && me.bat > .5 && c < .004 }; };
    // a knock: the engine dents the panels and throws the sparks; the car itself stays able to race
    const knock = (dv, side) => { S.impact(min(9, dv), side); S.wrecked = false; S.incident = null; S.engineDamage = 0; S.tyreDamage = [0, 0, 0, 0]; };
    function sim(dt) {
      now += dt; const n = Math.ceil(dt * 120), h = dt / n, free_ = phase === 'end' || AUTO; let u = free_ ? auto() : q; me.help = free_ ? 1 : easy ? 1 : .28; if (busyT > 0) busyT -= dt; if (phase === 'end' && !LOOP) { u = { steer: u.steer, gas: 0, brake: 0 }; me.v *= exp(-dt * 1.1); } for (let k = 0; k < n; k++) me.step(h, u);
      for (const f of foes) { for (let k = 0; k < n; k++) f.step(h, me, dist(f.rig) - dist(me)); if (!LOOP && f.rig.s > LINE + GOAL + 30) f.rig.v *= exp(-dt * 1.2); if (ghost <= 0) { const j = bump(me, f.rig, me.C.len); if (j > 2) { knock(j * .5, sign((f.rig.x - me.x) * -cos(me.h) + (f.rig.z - me.z) * sin(me.h)) || 1); snd.thump(j); shake = max(shake, min(1, j * .08)); } } } for (let a = 0; a < foes.length; a++) for (let b = a + 1; b < foes.length; b++) bump(foes[a].rig, foes[b].rig, me.C.len);
      if (ghost > 0) ghost -= dt; top = max(top, me.v); if (me.shift) { snd.shift(me.shift > 0); me.shift = 0; } if (me.hit > 3 && busyT <= 0) { snd.thump(me.hit); shake = max(shake, min(1, me.hit * .07)); knock(me.hit * .55, sign(me.d)); busyT = .25; } if (me.landed > .3) { if (!me.told) snd.thump(6); me.told = 1; } else me.told = 0;
      if (me.dead && busyT <= 0) rescue(); if (phase === 'race' && !AUTO) { stuck = (abs(me.v) < 2 && q.gas > .5) || me.along < -.3 && abs(me.v) > 3 ? stuck + dt : 0; if (stuck > 2.6) rescue(); }
      const all = [me, ...foes.map(f => f.rig)].sort((a, b) => dist(b) - dist(a)), r = all.indexOf(me) + 1; if (phase === 'race') { if (r < rank) passed++; rank = r; } for (const f of foes) if (!f.fin && dist(f.rig) >= GOAL) f.fin = now;
      if (phase !== 'race') return; if (LOOP && me.lap > mark) { mark = me.lap; const t = now - (me.lapAt || 0); best = best ? min(best, t) : t; me.lapAt = now; if (mark < LAPS) { H.big(mark === LAPS - 1 ? 'FINAL LAP' : 'LAP ' + (mark + 1), '', 1500); snd.beep(true); } } if (dist(me) >= GOAL) { fin = now; phase = 'end'; finish().catch(oops); }
    }
    const ev = (s, c, d) => { if (s === lastEv && tick - evAt < 8) return; lastEv = s; evAt = tick; H.event(s, c, d); };
    function events() { const i = me.i; for (const [k, name, c] of I.zones) if (i > T.at[k][0] - 4 && i < T.at[k][0] + 30) ev(name, c, 3.4); if (I.rally) { const nx = notes.find(n => n.i > i + 2 && (n.i - i) * T.ds < 18 + me.v * 2.4); H.note(nx && phase === 'race' ? { ...nx, m: round((nx.i - i) * T.ds / 10) * 10 } : null); } }

    // ------------------------------------------------------------- our numbers in the engine's words
    const station = r => LOOP ? (r.lap + 1 - base) * L + r.s : T.from + r.s;
    function wheelsOf(s, r, dt, steer) { s.steer = (s.steer || 0) + (clamp(steer * .46 * min(1, 13 / max(9, abs(r.v))) * 1.5 - clamp(r.vl / (abs(r.v) + 5), -.4, .4) * .9, -.5, .5) - (s.steer || 0)) * min(1, dt * 11); }
    function pose(dt) {
      if (LOOP && (me.lap + 1 - base) * L + me.s > 21600) { base += 2; G.force = true; G.trails.reset(); } const v = me.v, d = station(me); S.d = d; S.l = clamp(me.d, -E.RAIL + .9, E.RAIL - .9); S.yaw = -wrap(me.h - T.pose(me.i + me.f).h); S.vel = v; S.sideVel = -me.vl; S.rot = me.r; S.time += dt; S.started = true; S.kph = v * 3.6;
      S.ax = me.ax; S.ay = me.ay; S.throttle = me.th; S.driveLoad = me.th; S.brake = S.brakeLight = me.br; S.reverseLight = v < -.4 ? 1 : 0; S.hand = q.hand && phase === 'race' ? 1 : 0; S.gear = v < -.4 ? -1 : me.gear; S.rpm = 900 + (S.cfg.redline - 900) * clamp(me.rpm, 0, 1); S.slide = clamp(-me.vl / (abs(v) + 4), -.6, .6); S.rearSlip = me.slip * .42; S.frontSlip = me.slip * .16 + (me.br > .85 && v > 12 ? .13 : 0); S.slip = me.slip; wheelsOf(S, me, dt, me.u); S.steerDemand = me.u;
      S.lamps = E.tunnelShade(d); E.climate(S, 0, d); S.damage *= exp(-dt * 5.7); S.hitTimer = max(0, S.hitTimer - dt); const rub = me.wall && abs(v) > 6 ? .62 : 0; S.scrape += (rub - S.scrape) * min(1, dt * 12); if (rub) { const sd = sign(me.d); S.contact = { scrape: true, side: sd, traffic: false, point: [sd * S.car.edge, .55, -.4], normal: [sd, 0, 0], deltaV: .8, force: .1, speed: v, slipSpeed: v, other: null }; }
      if (dt > 0) { const C = S.cfg, R = G.car.data; S.rearWheel += v * dt / R.radius; S.frontWheel += v * dt / R.frontRadius; S.wheel = S.rearWheel; E.sampleRide(S, C, dt, abs(v), cos(S.yaw), sin(S.yaw), clamp(C.front - me.ax * C.height / (9.81 * C.wb), .2, .8), 9.81); for (let k = 0, m = Math.ceil(dt * 120); k < m; k++) E.suspension(S, dt / m); E.stepCoat(S, dt); }
      S.shake += (shake * .10 + (abs(v) / 75) ** 3 * .006) * sin(S.time * 71); push += ((me.boost ? 9 : 0) - push) * min(1, dt * 5); S.push = push; if (me.air > 0) S.heave = max(S.heave, 0) + clamp(me.y - T.ground(me.i + me.f), 0, .5);
      S.nearby.length = 0; if (phase !== 'menu') for (const f of foes) { const r = f.rig, t = f.t_; let gap = r.s - me.s; if (LOOP) gap -= round(gap / L) * L; Object.assign(t, { d: d + gap, l: clamp(r.d, -E.RAIL + .9, E.RAIL - .9), speed: r.v, vel: r.v, sideVel: -r.vl, yaw: -wrap(r.h - T.pose(r.i + r.f).h), brake: r.br > .1 || phase === 'grid' ? 1 : 0, time: S.time }); t.travel += r.v * dt; t.pitch += (clamp(r.ax * .0026, -.04, .03) - t.pitch) * min(1, dt * 7); t.roll += (clamp(r.ay * .0024, -.05, .05) - t.roll) * min(1, dt * 7); wheelsOf(t, r, dt, r.u); if (abs(gap) < 300) S.nearby.push(t); } S.nearby.sort((a, b) => abs(a.d - d) - abs(b.d - d));
    }

    // ------------------------------------------------------------- free cameras: the walk round the car, the film, the finish
    const cP = V(), cL = V(), cQ = V(), off = (car_, x, y, z, out) => { const a = E.heading(S.d) + S.yaw; return out.set(car_.x + cos(a) * x + sin(a) * z, car_.y + y, car_.z + sin(a) * x - cos(a) * z); };
    // a free camera stays between the barriers; where the road is narrow it looks down from a little higher
    const keep = car_ => { const a = E.heading(S.d), rx = cos(a), rz = sin(a), l = (cP.x - car_.x) * rx + (cP.z - car_.z) * rz + S.l, m = clamp(l, .6 - E.RAIL, E.RAIL - .6) - l; cP.x += rx * m; cP.z += rz * m; cP.y += abs(m) * .34; };
    // the engine's own camera behind the car, so that a free one can end exactly there
    const chase = (car_, asp) => { const g = E.grade(S.d), a = E.heading(S.d), rel = clamp(1.57 / asp, 1, 2.4) - 1, rot = a + S.camYaw * .42, z = 5.39 + rel * 1.13, da = rot + .196 * (E.heading(S.d + 12) - a), t = atan(g) - .147; cP.set(car_.x - sin(rot) * z, car_.y + 2.067 + rel * .52 - g * z, car_.z + cos(rot) * z); cL.set(cP.x + sin(da) * 6, cP.y + tan(t) * 6, cP.z - cos(da) * 6); return 49.4 + rel * 14; };
    const look = (c, f, near = .2) => { c.near = near; c.up.set(0, 1, 0); c.position.copy(cP); c.lookAt(cL); c.fov = f; };
    const IN = 2.6, fly = t => (c, p) => { const u = clamp(t / IN, 0, 1), e = u * u * (3 - 2 * u), f1 = chase(p, c.aspect), a = mix(2.55, 0, e), r = mix(6.3, 5.39, e * e) - 1.0 * sin(e * PI); const end = cP.clone(), aim = cL.clone(); off(p, sin(a) * r, mix(.62, 2.067, e * e), -cos(a) * r, cP); keep(p); cP.lerp(end, smooth(.55, 1, u)); off(p, 0, mix(.5, .9, e), mix(.1, 3, e), cQ); cL.copy(cQ).lerp(aim, smooth(.55, 1, u)); look(c, mix(40, f1, e)); };
    const SHOT = [[3.4, 1.0, 6.2, 0, .6, 0, 40, 3.2], [-3.1, .60, 1.5, -.2, .55, .75, 46, 2.4], [0, .75, 9.5, 0, .7, 0, 30, 3], [6, 1.6, -5.2, 0, .8, 3, 46, 3], [-3.4, .5, -3.2, 0, .6, .8, 50, 2.6], [0, 5.4, -10.5, 0, .5, 4, 40, 3.2]], movie = (c, p) => { if (tick - filmAt > SHOT[film_ % SHOT.length][7]) { film_++; filmAt = tick; } const s = SHOT[film_ % SHOT.length], u = (tick - filmAt) / s[7], side = S.l > E.RAIL - 4 && s[0] > 3 || S.l < -E.RAIL + 4 && s[0] < -3 ? -1 : 1; off(p, s[0] * side * (1 - u * .12), s[1], s[2] * (1 - u * .10), cP); keep(p); off(p, s[3] * side, s[4], s[5], cL); look(c, s[6]); };

    // ------------------------------------------------------------- every frame
    const eye = { free: null }, stats = { t: 0, n: 0, sec: 0, steady: 0, fast: 0, lag: 0, tired: 0 };
    function measure(real) { stats.n++; if (real < .0499) { stats.steady++; stats.sec += real; if (real * 60 > 1.32) stats.lag++; if (real * 60 < 1.08) stats.fast++; } stats.t += real; if (stats.t < 1.16) return; const fps = stats.n / stats.t; A.fps = fps; if (tick > cool && stats.sec > .59) { const s = E.nextScale(scale, plan, { seconds: stats.sec, steady: stats.steady, fast: stats.fast, lag: stats.lag }, 60, timer.cost()); if (s !== scale) { cool = tick + (s > scale ? 3.4 : 1.1); scale = s; fit(); } if (quality === E.ULTRA && scale <= plan.floor + .001 && fps < 26) { if (++stats.tired > 5) { stats.tired = 0; quality = 0; plan = null; fit(); G.force = true; H.tip('আল্ট্রা এই ডিভাইসে ভারী, তাই এই রেসে সাধারণ ছবিতে ফিরলাম', 4); } } else if (quality !== E.LIGHT && quality !== E.ULTRA && scale <= plan.floor + .001 && fps < 34) { if (++stats.tired > 3) { quality = E.LIGHT; plan = null; save.set('lite', 1); fit(); G.force = true; H.tip('হালকা ছবি চালু হলো, গেম এখন মসৃণ চলবে', 3); } } else stats.tired = 0; } stats.t = stats.n = stats.sec = stats.steady = stats.fast = stats.lag = 0; }
    function frame(real) { if (PH.on) return; const p = input.pressed; if (p.f) return PH.open(); if (p.c || p.v) next(); if (p.r && phase === 'race') rescue(); if (p.p || p.escape) pause(); if (hold) return; q = hands(); q.look = input.keys.has('b'); go(real); if (phase === 'race') measure(real); }
    function go(real) {
      tick += real; shake *= exp(-real * 3.4); if (phase === 'race' || phase === 'end') sim(real); else { me.th = phase === 'count' ? q.gas : 0; me.br = 1; me.rpm += ((phase === 'count' && q.gas ? .5 + .25 * sin(tick * 7) : .14) - me.rpm) * min(1, real * 6); me.v = 0; } events(); pose(real);
      while (true) { const i = waits.findIndex(w => w.f()); if (i < 0) break; waits.splice(i, 1)[0].r(); }
      const film = CAMS[cam] === 'film' && phase !== 'grid'; eye.free = free ? (c, p) => free(tick - freeAt)(c, p) : movie; const orbit = free || film ? eye : null; G.look.update({ look: 0, back: q.look && !orbit }, real); const timed = timer?.begin(); try { G.draw(S, S.time, orbit, false); } finally { if (timed) timer.end(); }
      const D = dist(me), inside = CAMS[cam] === 'cabin' && !orbit && G.cockpit.ready !== false; H.tick(real, me, { time: phase === 'grid' || phase === 'count' ? 0 : fin || now, dist: max(0, D), prog: LOOP ? ((me.i / T.N) + 1) % 1 : D / GOAL, inside, others: foes.map(f => f.rig), rank, count: NR + 1, lap: me.lap + 1 });
      const ex = G.camera.position, O = foes.map(f => ({ d: hypot(f.rig.x - ex.x, f.rig.z - ex.z), rpm: f.rig.rpm })).sort((a, b) => a.d - b.d); snd.tick(real, me, { inside, slow: 1, tun: S.lamps, sea: key === 'sera' ? .12 : 0, rain: S.rain, wave: 0, quake: 0, others: O });
    }

    // ------------------------------------------------------------- photo mode
    const orb = { free: null, aperture: 0, focus: 0 }; let shots = 0, still = false; const fine = () => { const q = E.viewAt(quality); G.setFidelity(q, q.scale > 1 ? q.scale : 1, max(.8, q.mirror || 0), false); };
    const PH = photoMode(A, { lens: true, can: () => (phase === 'race' || phase === 'end') && !el.querySelector('.a-end'), place: (out, x, y, z) => off(G.car.position, x, y, z, out), keep(p) { cP.copy(p); keep(G.car.position); p.copy(cP); },
      open() { still = hold; hold = true; snd.mute(true); fine(); }, close() { hold = still; snd.mute(hold); plan = null; fit(); G.force = true; go(1e-4); },
      draw(cam_, soft) { orb.free = cam_; orb.aperture = soft; G.draw(S, S.time, { ...orb }, true); shots = 1; }, refine() { G.refine(S, shots++); return shots >= (orb.aperture ? 16 : 8); },
      async save(side, tell) {
        const gl = G.r.getContext(), n = orb.aperture ? 24 : 8; if (side > G.r.capabilities.maxTextureSize) return null; gl.getError();
        try { G.resize(1e9, side); const w = canvas.width, h = canvas.height; G.draw(S, S.time, { ...orb }, true); if (max(w, h) !== side || !held(gl, canvas, w, h)) return null; for (let i = 1; i < n; i++) { tell(i / n); await new Promise(r => requestAnimationFrame(r)); if (dead) return null; G.refine(S, i); } return { blob: await jpeg(canvas), w, h }; } finally { if (!dead) G.resize(); }
      } });

    onSize = () => { if (PH.on) { fine(); PH.touch(); } };

    // ------------------------------------------------------------- the show
    let turn = 0; const gone = n => dead || n !== turn, oops = e => { if (!dead) console.error(e); }, setFree = f => { free = f; freeAt = tick; };
    async function play() {
      const n = ++turn; waits = []; reset(); H.vis(false); H.fade(0, 1); if (!Q.has('go')) { setFree(fly); await sleep(IN); if (gone(n)) return; } setFree(null); H.vis(true); phase = 'count';
      H.tip(touch ? 'বাঁয়ের স্টিক দিয়ে ঘোরাও, গ্যাস নিজে থেকেই থাকে · ডানে <b>বুস্ট</b> আর <b>ব্রেক</b> · ওপরের গোল মিটারে চাপলে ক্যামেরা বদলায়' : '<b>↑</b> গ্যাস <b>↓</b> ব্রেক <b>← →</b> স্টিয়ারিং <b>Space</b> ড্রিফট <b>Shift</b> বুস্ট <b>C</b> ক্যামেরা <b>R</b> রাস্তায় ফেরা <b>P</b> বিরতি', 9);
      for (const c of [3, 2, 1]) { H.big(c, '', 760); snd.beep(false); await sleep(.72); if (gone(n)) return; } H.big('GO', '', 900); snd.beep(true); phase = 'race'; me.lapAt = 0; now = 0; if (q.gas) me.v = 2; if (!coarse) setTimeout(() => { if (!dead) cabin(); }, 9000);
    }
    async function finish() {
      const n = turn, r = rank, rec = +save.get('r-' + key) || null, isRec = !rec || fin < rec; if (isRec) save.set('r-' + key, fin); const medal = I.medal ? (fin < I.medal[0] ? 1 : fin < I.medal[1] ? 2 : fin < I.medal[2] ? 3 : 4) : r; H.big(I.medal ? 'STAGE CLEAR' : r === 1 ? 'WINNER' : 'P' + r, I.medal ? ['', 'সোনা!', 'রুপা!', 'ব্রোঞ্জ!', 'শেষ করেছো'][medal] : r === 1 ? 'প্রথম স্থান' : '', 2600); snd.beep(true); H.note(null); await sleep(.9); if (gone(n)) return;
      setFree(t => (c, p) => { off(p, -4.4 + t * .25, 1.0 + t * .12, 6.2 - t * .3, cP); keep(p); off(p, 0, .6, 0, cL); look(c, 42); }); H.vis(false); await rest(3.6); if (gone(n) || !alive()) return;
      A.result({ title: I.medal ? ['', 'সোনার মেডেল!', 'রুপার মেডেল!', 'ব্রোঞ্জ মেডেল!', 'স্টেজ শেষ'][medal] : r === 1 ? 'তুমি জিতেছো!' : `তুমি ${bn(r)} নম্বরে`, win: medal <= (I.medal ? 3 : 1), rows: [['সময়', clock(fin)], ...(LAPS > 1 ? [['সেরা ল্যাপ', clock(best)]] : []), ['রেকর্ড', clock(isRec ? fin : rec) + (isRec ? ' · নতুন!' : '')], ['সর্বোচ্চ গতি', bn(round(top * 3.6)) + ' কিমি/ঘ'], ...(I.medal ? [['সোনার সময়', clock(I.medal[0], 0)]] : [])], again: () => { play().catch(oops); } });
    }

    // ------------------------------------------------------------- ready
    A.setButtons([{ id: 'boost', label: 'বুস্ট', cls: 'blue' }, { id: 'brake', label: 'ব্রেক', cls: 'red' }, { id: 'hand', label: 'ড্রিফট' }]); H.el.h.style.pointerEvents = 'auto'; H.el.h.onclick = () => next(); const hush = () => snd.mute(document.hidden || hold); document.addEventListener('visibilitychange', hush); canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); hold = true; if (!dead && !el.classList.contains('idle')) { o.note?.('ছবির স্মৃতি শেষ হয়ে গিয়েছিল। আবার শুরু করো।'); setTimeout(() => o.back?.(), 900); } });
    await dress(car); fit(); reset(); setFree(fly); await E.warmDevice(G, v => progress(.66 + v * .3), false); if (!alive()) throw 0; go(.016); go(.016); progress(1); let manual = false; A.loop(dt => { if (!manual) frame(dt); });
    const kill = () => { if (dead) return; dead = true; PH.stop(); waits = []; document.removeEventListener('visibilitychange', hush); snd.stop(); A.stop(); G.dispose(); };
    if (DEV) globalThis.wil = { A, G, E, S, T, me, foes, H, get phase() { return phase; }, set phase(v) { phase = v; }, get now() { return now; }, get rank() { return rank; }, set cam(v) { cam = v; view(); }, get cam() { return CAMS[cam]; }, rescue, finish, go, dress, knock, set manual(v) { manual = v; }, set q(v) { q = v; }, set free(f) { setFree(f); }, get scale() { return scale; }, jump(s, v = 0, d = 0) { const l = me.lap; me.put(s, d, v); me.lap = max(0, l); foes.forEach((f, k) => { f.rig.lap = 0; f.put(s + 9 + k * 8, k % 2 ? 2 : -2); f.rig.v = v; f.rig.lap = me.lap; }); G.force = true; }, get ev() { return lastEv; }, reset, bare(n, dt = 1 / 60, each) { for (let i = 0; i < n; i++) { tick += dt; if (phase === 'race' || phase === 'end') sim(dt); events(); pose(dt); while (true) { const i = waits.findIndex(w => w.f()); if (i < 0) break; waits.splice(i, 1)[0].r(); } each?.(); if (phase === 'end') break; } } };
    let left = 0; const X = { stop: kill,
      dress(c) { if (!dead && CARS.includes(c) && !I.rally) { G.model(BODY[c].id).catch(() => {}); G.lite(BODY[c].id).catch(() => {}); } },
      enter(p) { if (dead) return; clearTimeout(left); if (wish() !== quality) { quality = wish(); plan = null; G.images?.select(quality); fit(); G.force = true; } goWide(); easy = p.rules !== 'quick'; foes.forEach((f, i) => { f.pace = pace(i); }); p.sfx?.unlock?.(); snd.stop(); snd = wildSound(p.sfx, voice); hold = false; cam = 0; view(); H.tip('', 0); H.note(null); A.park(false); el.classList.add('under'); const c = choice(), run = () => { if (dead) return; el.style.opacity = 1; play().catch(oops); }; if (c === car || I.rally) run(); else dress(c).then(run, run); },
      begin() { el.classList.remove('under'); sized(); ready(); },
      leave() { if (dead) return; PH.stop(); turn++; waits = []; snd.stop(); snd = NOISE; el.classList.add('under'); el.style.opacity = 0; left = setTimeout(() => { A.park(true); reset(); setFree(fly); }, 420); } };
    if (park) return X; X.enter(o); X.begin(); return X;
  } catch (e) { if (!dead) { dead = true; A.stop(); G?.dispose?.(); } if (e === 0) return null; throw e; }
}
