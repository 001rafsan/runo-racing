// RUNO Grand Prix in 3D: drive your car round the circuit against the other RUNO characters' cars. Arrow keys / WASD
// (gas, brake, steer) and Shift or N for nitro; on a phone the stick steers, the car accelerates by itself and the buttons
// brake and fire the nitro. Kerbs and grass slow you, the tyre wall stops you. Classic 3 laps, quick 2.
import * as THREE from 'three';
import { createAct, bn, outline, lam, dir } from './act.js';
import { hero } from './hero.js';
import { CAST } from './characters.js';

const PTS = [[0, 0], [130, 0], [215, -30], [245, -115], [195, -190], [100, -175], [50, -120], [-20, -175], [-120, -165], [-175, -95], [-150, -25], [-80, 8]];
const N = 900, W = 14, COLORS = ['#e5233a', '#1f78e0', '#1a9c48', '#f2b705', '#7c3aed', '#ff7a00'];
export function start(o) {
  const touch = matchMedia('(hover: none), (pointer: coarse)').matches;
  const A = createAct({ back: o.back, sfx: o.sfx, map: true, bg: '#8fd0f5', fog: [90, 420], buttons: [{ id: 'brake', label: 'ব্রেক', cls: 'red' }, { id: 'nitro', label: 'নাইট্রো', cls: 'blue' }], help: touch ? 'স্টিক দিয়ে স্টিয়ারিং · গাড়ি নিজেই চলে · ব্রেক আর নাইট্রো বোতাম' : '↑ গ্যাস · ↓ ব্রেক · ← → স্টিয়ারিং · Shift নাইট্রো' });
  const { scene, camera, input } = A; const quick = o.rules === 'quick', LAPS = quick ? 2 : 3;
  A.sun.shadow.camera.left = A.sun.shadow.camera.bottom = -60; A.sun.shadow.camera.right = A.sun.shadow.camera.top = 60; A.sun.shadow.camera.updateProjectionMatrix();
  // ---- the circuit
  const curve = new THREE.CatmullRomCurve3(PTS.map(([x, z]) => new THREE.Vector3(x, 0, z)), true, 'centripetal');
  const P = [], T = [], NR = [];
  for (let i = 0; i < N; i++) { const p = curve.getPointAt(i / N), t = curve.getTangentAt(i / N); P.push(p); T.push(t); NR.push(new THREE.Vector3(-t.z, 0, t.x)); }
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(1400, 1400), lam('#5fae4f')); ground.rotation.x = -Math.PI / 2; ground.position.y = -.02; ground.receiveShadow = true; scene.add(ground);
  function strip(off0, off1, y, colorAt) { const pos = [], col = [], idx = [], c = new THREE.Color();
    for (let i = 0; i <= N; i++) { const k = i % N, a = P[k].clone().addScaledVector(NR[k], off0), b = P[k].clone().addScaledVector(NR[k], off1); pos.push(a.x, y, a.z, b.x, y, b.z); c.set(colorAt(i)); col.push(c.r, c.g, c.b, c.r, c.g, c.b); if (i < N) { const j = i * 2; idx.push(j, j + 2, j + 1, j + 1, j + 2, j + 3); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })); m.receiveShadow = true; scene.add(m); return m; }
  strip(-W / 2, W / 2, .02, () => '#4a4d55');
  strip(-.25, .25, .03, i => Math.floor(i / 6) % 2 ? '#4a4d55' : '#f4f4f4');
  for (const s of [-1, 1]) strip(s * W / 2, s * (W / 2 + 1.4), .035, i => Math.floor(i / 4) % 2 ? '#e5233a' : '#ffffff');
  // start line
  { const g = new THREE.Mesh(new THREE.PlaneGeometry(W, 2.4), new THREE.MeshLambertMaterial({ map: (() => { const k = document.createElement('canvas'); k.width = 160; k.height = 24; const x = k.getContext('2d'); for (let i = 0; i < 20; i++) for (let j = 0; j < 3; j++) { x.fillStyle = (i + j) % 2 ? '#111' : '#fff'; x.fillRect(i * 8, j * 8, 8, 8); } const t = new THREE.CanvasTexture(k); t.colorSpace = THREE.SRGBColorSpace; return t; })() })); g.rotation.x = -Math.PI / 2; g.rotation.z = Math.atan2(T[0].x, T[0].z); g.position.set(P[0].x, .05, P[0].z); scene.add(g);
    const gantry = new THREE.Group(); for (const s of [-1, 1]) { const post = outline(new THREE.Mesh(new THREE.BoxGeometry(.6, 7, .6), lam('#2a2a2a'))); post.position.set(s * (W / 2 + 2), 3.5, 0); gantry.add(post); } const beam = outline(new THREE.Mesh(new THREE.BoxGeometry(W + 4.6, 1.6, .6), lam('#e5233a'))); beam.position.y = 7; gantry.add(beam);
    const lights = []; for (let k = 0; k < 5; k++) { const l = new THREE.Mesh(new THREE.SphereGeometry(.35, 10, 8), new THREE.MeshBasicMaterial({ color: '#330000' })); l.position.set((k - 2) * 1.4, 7, .4); gantry.add(l); lights.push(l); } gantry.userData.lights = lights;
    gantry.position.copy(P[0]); gantry.rotation.y = Math.atan2(T[0].x, T[0].z); scene.add(gantry); A.gantry = gantry; }
  // tyre walls, trees and stands
  { const geo = new THREE.CylinderGeometry(.55, .55, .9, 10), mat = lam('#ffffff'), mat2 = null, list = []; for (let i = 0; i < N; i += 3) for (const s of [-1, 1]) list.push([i, s]);
    const im = new THREE.InstancedMesh(geo, mat, list.length), m4 = new THREE.Matrix4(); list.forEach(([i, s], k) => { const p = P[i].clone().addScaledVector(NR[i], s * (W / 2 + 4.5)); m4.makeTranslation(p.x, .45, p.z); im.setMatrixAt(k, m4); im.setColorAt(k, new THREE.Color(k % 4 ? '#222' : '#e5233a')); }); im.castShadow = true; scene.add(im); void mat2;
    const tg = new THREE.ConeGeometry(2.4, 6, 7), tt = new THREE.CylinderGeometry(.4, .5, 2, 6), tm = lam('#2f8a3c'), tr = lam('#7a5232');
    for (let k = 0; k < 160; k++) { const x = (Math.random() - .5) * 800, z = -90 + (Math.random() - .5) * 600; let near = false; for (let i = 0; i < N; i += 15) if (Math.hypot(P[i].x - x, P[i].z - z) < W + 10) { near = true; break; } if (near) continue; const t = outline(new THREE.Mesh(tg, tm), 1.04); t.position.set(x, 4, z); t.castShadow = true; const s = new THREE.Mesh(tt, tr); s.position.set(x, 1, z); scene.add(t, s); }
    const stand = new THREE.Group(); const base = outline(new THREE.Mesh(new THREE.BoxGeometry(40, 6, 8), lam('#d6d6dc'))); base.position.y = 3; const roof = outline(new THREE.Mesh(new THREE.BoxGeometry(42, .6, 10), lam('#1f78e0'))); roof.position.y = 9; stand.add(base, roof);
    for (let k = 0; k < 60; k++) { const f = new THREE.Mesh(new THREE.SphereGeometry(.45, 6, 5), lam(COLORS[k % 6])); f.position.set(-19 + (k % 20) * 2, 6.6 + Math.floor(k / 20) * .1, -2 + Math.floor(k / 20) * 2); stand.add(f); }
    stand.position.copy(P[20]).addScaledVector(NR[20], W / 2 + 16); stand.rotation.y = Math.atan2(T[20].x, T[20].z) + Math.PI / 2; scene.add(stand); }
  // ---- cars
  function carModel(color, who) {
    const g = new THREE.Group(), m = lam(color), dark = lam('#222'), add = (geo, mat, x, y, z) => { const a = outline(new THREE.Mesh(geo, mat), 1.05); a.position.set(x, y, z); a.castShadow = true; g.add(a); return a; };
    add(new THREE.BoxGeometry(1.9, .55, 4.2), m, 0, .55, 0); add(new THREE.BoxGeometry(1.2, .4, 1.5), m, 0, .9, 1); add(new THREE.BoxGeometry(2.6, .15, .7), m, 0, .55, -2.3); add(new THREE.BoxGeometry(2.4, .15, .6), m, 0, 1.25, 2.05); add(new THREE.BoxGeometry(.15, .6, .5), dark, -1, .95, 2.05); add(new THREE.BoxGeometry(.15, .6, .5), dark, 1, .95, 2.05);
    const wg = new THREE.CylinderGeometry(.5, .5, .5, 14).rotateZ(Math.PI / 2), wheels = [];
    for (const [x, z] of [[-1.15, 1.4], [1.15, 1.4], [-1.15, -1.5], [1.15, -1.5]]) { const w = outline(new THREE.Mesh(wg, dark), 1.06); w.position.set(x, .5, z); g.add(w); wheels.push(w); }
    const h = hero(who, { scale: .8 }); h.position.set(0, .62, -.55); h.pose('sit', 0); h.userData.blob.visible = false; g.add(h);
    g.userData = { wheels, driver: h }; return g;
  }
  const n = Math.max(2, Math.min(6, o.mode + 2)); // you + bots (a fuller grid than the menu count)
  const crew = [o.char, ...o.bots].slice(0, n), cars = crew.map((c, k) => { const mesh = carModel(k === 0 ? (CAST[c]?.theme?.[0] || COLORS[0]) : COLORS[(k + 1) % 6], c); scene.add(mesh); return { mesh, who: c, name: k === 0 ? (o.name || 'তুমি') : o.botName(c), bot: k > 0, skill: .86 + Math.random() * .1 + (quick ? .02 : 0), lane: (k % 2 ? 1 : -1) * 3 }; });
  const auto = import.meta.env.DEV && localStorage.getItem('runo-auto'); // test hook: the bot drives your car too
  const VMAX = 62, ACC = 26, BRAKE = 50;
  let race, nitro, lightsOn, finished, timeAt;
  function nearest(c) { let best = c.s, bd = Infinity; for (let d = -15; d <= 40; d++) { const i = (c.s + d + N) % N, e = (P[i].x - c.x) ** 2 + (P[i].z - c.z) ** 2; if (e < bd) { bd = e; best = i; } } return best; }
  function reset() {
    cars.forEach((c, k) => { const i = (N - 10 - k * 9) % N, p = P[i].clone().addScaledVector(NR[i], (k % 2 ? 1 : -1) * 3); Object.assign(c, { x: p.x, z: p.z, h: Math.atan2(T[i].x, T[i].z), v: 0, s: i, lap: -1, prog: 0, done: false, time: 0, steer: 0, hit: 0 }); });
    race = { t: -1, on: false, over: false }; nitro = { n: 3, t: 0 }; lightsOn = 0; finished = []; timeAt = 0;
    (async () => { for (let k = 0; k < 5; k++) { await A.wait(600); A.gantry.userData.lights[k].material.color.set('#ff2020'); o.sfx?.tick?.(); } await A.wait(700); A.gantry.userData.lights.forEach(l => l.material.color.set('#20ff40')); A.big('চলো!', 800); o.sfx?.special?.(); race.on = true; race.t = 0; setTimeout(() => A.gantry.userData.lights.forEach(l => l.material.color.set('#330000')), 1500); })();
  }
  function curvature(i) { const a = T[i], b = T[(i + 40) % N]; return Math.acos(Math.max(-1, Math.min(1, a.x * b.x + a.z * b.z))); }
  function drive(c, dt, gas, brake, steer, boost) {
    const s = nearest(c); const ds = (s - c.s + N) % N; if (ds > N / 2) { /* backwards */ } else if (c.s > N * .8 && s < N * .2) c.lap++; if (ds > N / 2 && c.s < N * .2 && s > N * .8) c.lap--;
    c.s = s; c.prog = c.lap * N + s;
    const off = (c.x - P[s].x) * NR[s].x + (c.z - P[s].z) * NR[s].z, grass = Math.abs(off) > W / 2 + 1.4, max = (grass ? VMAX * .45 : VMAX) * (c.bot ? c.skill : 1) * (boost ? 1.35 : 1);
    if (gas) c.v += ACC * dt * (boost ? 1.8 : 1); else c.v -= 8 * dt; if (brake) c.v -= BRAKE * dt; if (c.v > max) c.v -= (grass ? 60 : 20) * dt; c.v = Math.max(brake && c.v <= 0 ? -10 : 0, c.v);
    c.steer += (steer - c.steer) * Math.min(1, dt * 8); const grip = 1.7 * Math.min(1, Math.abs(c.v) / 12) * (1 - Math.min(.45, Math.abs(c.v) / VMAX * .35)); c.h += c.steer * grip * dt * Math.sign(c.v || 1);
    c.x += Math.sin(c.h) * c.v * dt; c.z += Math.cos(c.h) * c.v * dt;
    // the tyre wall
    const off2 = (c.x - P[s].x) * NR[s].x + (c.z - P[s].z) * NR[s].z, lim = W / 2 + 3.8; if (Math.abs(off2) > lim) { const k = Math.sign(off2) * lim - off2; c.x += NR[s].x * k; c.z += NR[s].z * k; c.v *= .5; if (c.hit <= 0 && !c.bot) { o.sfx?.hit?.(3); A.toast('টায়ার-দেয়ালে ধাক্কা!', 900); } c.hit = .6; const th = Math.atan2(T[s].x, T[s].z); c.h += Math.atan2(Math.sin(th - c.h), Math.cos(th - c.h)) * .5; }
    c.hit -= dt; c.off = off2;
  }
  A.loop((dt, t) => {
    const me = cars[0];
    if (race.on && !race.over) {
      race.t += dt;
      const d = dir(input), gas = touch ? !input.held.brake : d.y > 0, brake = touch ? !!input.held.brake : d.y < 0, steer = -d.x;
      if ((input.pressed.nitro || input.pressed.shift || input.pressed.n) && nitro.n > 0 && nitro.t <= 0 && !me.done) { nitro.n--; nitro.t = 2.2; o.sfx?.whoosh?.(); A.toast('নাইট্রো!', 900); }
      nitro.t -= dt;
      if (!me.done && !auto) drive(me, dt, gas, brake, steer, nitro.t > 0); else if (me.done) drive(me, dt, false, true, 0, false);
      for (const c of cars) { if (!c.bot && !(auto && !c.done)) continue; const look = (c.s + 22 + Math.floor(c.v / 6)) % N, tgt = P[look].clone().addScaledVector(NR[look], c.lane), want = Math.atan2(tgt.x - c.x, tgt.z - c.z), diff = Math.atan2(Math.sin(want - c.h), Math.cos(want - c.h)), cv = curvature(c.s);
        const target = VMAX * c.skill * (1 - Math.min(.55, cv * .9)); drive(c, dt, c.v < target && !c.done, c.v > target + 4 || c.done, Math.max(-1, Math.min(1, diff * 2.2)), false);
        if (Math.random() < dt * .3) c.lane = (Math.random() - .5) * 8; }
      // bumping
      for (let i = 0; i < cars.length; i++) for (let j = i + 1; j < cars.length; j++) { const a = cars[i], b = cars[j], dx = b.x - a.x, dz = b.z - a.z, d2 = Math.hypot(dx, dz); if (d2 < 2.6 && d2 > .01) { const k = (2.6 - d2) / 2; a.x -= dx / d2 * k; a.z -= dz / d2 * k; b.x += dx / d2 * k; b.z += dz / d2 * k; const v = (a.v + b.v) / 2; a.v = a.v * .9 + v * .1; b.v = b.v * .9 + v * .1; } }
      // laps
      for (const c of cars) if (!c.done && c.lap >= LAPS) { c.done = true; c.time = race.t; finished.push(c); if (c === me) { A.big(finished.length === 1 ? '১ম!' : bn(finished.length) + 'য়', 1200); o.sfx?.special?.(); } }
      if (me.done && !timeAt) timeAt = race.t;
      if (me.done && (finished.length === cars.length || race.t - timeAt > 6)) { race.over = true; endRace(); }
    }
    // draw cars
    for (const c of cars) { c.mesh.position.set(c.x, 0, c.z); c.mesh.rotation.y = c.h; c.mesh.rotation.z = -c.steer * Math.min(1, c.v / VMAX) * .06; for (const w of c.mesh.userData.wheels) w.rotation.x += c.v * dt / .5; c.mesh.userData.driver.pose('sit', t); }
    // chase camera
    const back = innerWidth / innerHeight < .9 ? 13 : 10.5, cx = me.x - Math.sin(me.h) * back, cz = me.z - Math.cos(me.h) * back;
    camera.position.lerp(new THREE.Vector3(cx, 4.6 + (nitro.t > 0 ? -.3 : 0), cz), Math.min(1, dt * 6)); camera.lookAt(me.x + Math.sin(me.h) * 6, 1.4, me.z + Math.cos(me.h) * 6);
    camera.fov += ((innerWidth / innerHeight < .9 ? 74 : 62) + (nitro.t > 0 ? 10 : 0) - camera.fov) * Math.min(1, dt * 4); camera.updateProjectionMatrix();
    A.sun.position.set(me.x + 30, 60, me.z + 20); A.sun.target.position.set(me.x, 0, me.z);
    // hud and map
    const rank = [...cars].sort((a, b) => (b.done - a.done) || (a.done && b.done ? a.time - b.time : b.prog - a.prog)).indexOf(me) + 1;
    A.hud(`<b>ল্যাপ <i>${bn(Math.min(LAPS, Math.max(1, me.lap + 1)))}/${bn(LAPS)}</i></b><b>অবস্থান <i>${bn(rank)}/${bn(cars.length)}</i></b><b><i>${bn(Math.round(Math.abs(me.v) * 3.6))}</i> কিমি/ঘ</b><b>নাইট্রো <i>${bn(nitro.n)}</i></b><b>সময় <i>${bn(Math.max(0, race.t).toFixed(1))}</i></b>`);
    const mp = A.map, g = mp.getContext('2d'); g.clearRect(0, 0, 300, 300); g.lineWidth = 14; g.strokeStyle = '#ffffff55'; g.beginPath(); const mx = x => 150 + x * .55, mz = z => 200 + z * .55 + 0;
    for (let i = 0; i <= N; i += 6) { const p = P[i % N]; i ? g.lineTo(mx(p.x), mz(p.z)) : g.moveTo(mx(p.x), mz(p.z)); } g.stroke();
    cars.forEach((c, k) => { g.fillStyle = k ? COLORS[(k + 1) % 6] : '#fff'; g.beginPath(); g.arc(mx(c.x), mz(c.z), k ? 7 : 10, 0, 7); g.fill(); g.lineWidth = 3; g.strokeStyle = '#17161a'; g.stroke(); });
  });
  function endRace() {
    const order = [...cars].sort((a, b) => (b.done - a.done) || (a.done && b.done ? a.time - b.time : b.prog - a.prog)), pos = order.indexOf(cars[0]) + 1;
    setTimeout(() => A.result({ title: pos === 1 ? 'তুমি চ্যাম্পিয়ন!' : `তুমি ${bn(pos)} নম্বরে`, win: pos === 1, rows: order.map((c, i) => [`${bn(i + 1)}. ${c.name}`, c.done ? bn(c.time.toFixed(1)) + ' সে' : 'পথে']), again: reset }), 900);
  }
  reset();
  return { stop: () => A.stop() };
}
