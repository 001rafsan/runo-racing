// The Grand Prix circuit on the table: a rounded loop of 44 two-lane spaces painted on the board, red-and-white kerbs and a
// speed-limit sign at every corner, the chequered start line, and a little race car for every player with its gear on a tag.
import { THREE, PI, V, INK, ink, lights, slab, clock, boardRoot, sign, inkText, rr, die as makeDie } from './kit3d.js';
import { L } from './scene.js';
import { T, CORNERS } from './engine.js';

export const COL = ['#e5233a', '#1f78e0', '#1a9c48', '#f2b705'];
const BW = 5.7, BD = 3.7, SW = 3.2, H = 2.7, R = .8, LANE = .16;
// the loop as segments: near straight (spaces 42..7), corner, right side, corner, far straight, corner, left side, corner
const SEG = (() => {
  const vs = H - 2 * R, segs = [];
  const line = (n, ax, az, bx, bz) => segs.push({ n, f: t => [ax + (bx - ax) * t, az + (bz - az) * t], d: t => [bx - ax, bz - az] });
  const arc = (n, cx, cz, a0) => segs.push({ n, f: t => [cx + Math.cos(a0 - t * PI / 2) * R, cz + Math.sin(a0 - t * PI / 2) * R], d: t => [Math.sin(a0 - t * PI / 2), -Math.cos(a0 - t * PI / 2)] });
  line(10, -SW / 2, H / 2, SW / 2, H / 2);          // spaces 42,43,0..7 (left to right, near side)
  arc(3, SW / 2, H / 2 - R, PI / 2);         // 8..10
  line(8, SW / 2 + R, H / 2 - R, SW / 2 + R, -H / 2 + R); // 11..18 going away
  arc(3, SW / 2, -H / 2 + R, 0);                     // 19..21
  line(8, SW / 2, -H / 2, -SW / 2, -H / 2);          // 22..29 far side, right to left
  arc(3, -SW / 2, -H / 2 + R, -PI / 2);              // 30..32
  line(6, -SW / 2 - R, -H / 2 + R, -SW / 2 - R, H / 2 - R); // 33..38 coming back
  arc(3, -SW / 2, H / 2 - R, -PI);                    // 39..41
  return segs;
})();
export function pathPoint(x) { // x: a position along the track in spaces (may be fractional); returns [px, pz, dx, dz]
  let k = ((x + 2) % T + T) % T; for (const s of SEG) { if (k <= s.n) { const t = k / s.n, [px, pz] = s.f(t), [dx, dz] = s.d(t), l = Math.hypot(dx, dz) || 1; return [px, pz, dx / l, dz / l]; } k -= s.n; } return [0, 0, 1, 0];
}
export function createBoard({ scene, camera }) {
  lights(scene);
  const root = boardRoot(scene, .25), C = clock();
  const U = (x, w) => (x / BW + .5) * w, Vz = (z, h) => (z / BD + .5) * h;
  const paint = (g, w, h) => {
    g.fillStyle = '#3f8a3a'; g.fillRect(0, 0, w, h); for (let i = 0; i < 300; i++) { g.fillStyle = i % 2 ? 'rgba(0,0,0,.05)' : 'rgba(255,255,255,.05)'; g.fillRect((i * 173) % w, 0, 18, h); }
    const px = w / BW, trace = (off) => { g.beginPath(); for (let k = 0; k <= T * 4; k++) { const [x, z, dx, dz] = pathPoint(k / 4), ox = -dz * off, oz = dx * off; k ? g.lineTo(U(x + ox, w), Vz(z + oz, h)) : g.moveTo(U(x + ox, w), Vz(z + oz, h)); } g.closePath(); };
    g.lineJoin = 'round'; trace(0); g.lineWidth = LANE * 2.9 * px; g.strokeStyle = INK; g.stroke(); g.lineWidth = LANE * 2.5 * px; g.strokeStyle = '#55585e'; g.stroke();
    // kerbs on the corners
    for (const c of CORNERS) for (let k = c.a; k <= c.b + .99; k += .25) { const [x, z, dx, dz] = pathPoint(k), o = LANE * 1.38 * (c ? 1 : 1); for (const sgn of [1, -1]) { g.fillStyle = Math.floor(k * 4) % 2 ? '#fff' : '#e5233a'; g.beginPath(); g.arc(U(x - dz * o * sgn, w), Vz(z + dx * o * sgn, h), px * .045, 0, PI * 2); g.fill(); } }
    // space lines and the middle lane line
    g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 2; for (let k = 0; k < T; k++) { const [x, z, dx, dz] = pathPoint(k); g.beginPath(); g.moveTo(U(x + dz * LANE * 1.2, w), Vz(z - dx * LANE * 1.2, h)); g.lineTo(U(x - dz * LANE * 1.2, w), Vz(z + dx * LANE * 1.2, h)); g.stroke(); }
    g.setLineDash([10, 10]); trace(0); g.lineWidth = 2; g.stroke(); g.setLineDash([]);
    // chequered line at space 0
    { const [x, z] = pathPoint(0); for (let a = 0; a < 2; a++) for (let b = 0; b < 8; b++) { g.fillStyle = (a + b) % 2 ? '#111' : '#fff'; g.fillRect(U(x, w) - 12 + a * 12, Vz(z - LANE * 1.25, h) + b * (LANE * 2.5 * px / 8), 12, LANE * 2.5 * px / 8); } }
    inkText(g, 'GRAND PRIX', w / 2, h * .5, 70, '#ffe14a'); g.lineWidth = 10; g.strokeStyle = INK; g.strokeRect(5, 5, w - 10, h - 10);
  };
  slab(root, BW, BD, paint, { edge: '#24401b', px: 2048 });
  // speed-limit signs standing inside each corner
  const signs = CORNERS.map(c => { const s = sign((g, w, h) => { g.fillStyle = '#fff'; g.beginPath(); g.arc(w / 2, h / 2, w * .44, 0, PI * 2); g.fill(); g.lineWidth = w * .1; g.strokeStyle = '#e5233a'; g.stroke(); inkText(g, String(c.lim), w / 2, h / 2 + 4, w * .5, '#111'); }, { w: .42, h: .42, px: 160 }); const [x, z, dx, dz] = pathPoint((c.a + c.b + 1) / 2), cx = Math.sign(x) * (SW / 2), cz = Math.sign(z) * (H / 2 - R); s.position.set(x + (cx - x) * .6, .45, z + (cz - z) * .6); root.add(s); return s; });
  // cars
  function car(color) {
    const g = new THREE.Group(), m = new THREE.MeshLambertMaterial({ color }), add = (geo, mat, x, y, z) => { const a = new THREE.Mesh(geo, mat); a.position.set(x, y, z); const o = new THREE.Mesh(geo, ink); o.scale.setScalar(1.1); a.add(o); g.add(a); return a; };
    add(new THREE.BoxGeometry(.26, .05, .11), m, 0, .05, 0); add(new THREE.BoxGeometry(.1, .05, .08), new THREE.MeshLambertMaterial({ color: '#222' }), -.02, .095, 0);
    add(new THREE.BoxGeometry(.04, .02, .16), m, -.13, .1, 0); add(new THREE.BoxGeometry(.04, .015, .15), m, .14, .04, 0);
    const wg = new THREE.CylinderGeometry(.032, .032, .03, 12).rotateX(PI / 2), wm = new THREE.MeshLambertMaterial({ color: '#111' }); for (const [x, z] of [[-.08, .07], [-.08, -.07], [.09, .07], [.09, -.07]]) { const w = new THREE.Mesh(wg, wm); w.position.set(x, .035, z); g.add(w); }
    const ring = new THREE.Mesh(new THREE.RingGeometry(.15, .19, 24).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ color: '#fff36a', transparent: true, opacity: .95, depthWrite: false })); ring.position.y = .02; ring.visible = false; g.add(ring); g.userData.ring = ring;
    g.scale.setScalar(1.3); return g;
  }
  const cars = COL.map(c => { const o = car(c); root.add(o); return o; });
  const tags = COL.map(() => { const s = sign(() => {}, { w: .34, h: .17, px: 140 }); root.add(s); return s; });
  const dice = makeDie(root, C, { size: .3 }); dice.mesh.position.set(0, .3, .45);
  let state = null, me = 0, shown = [];
  const offs = [-1, 1, -.33, .33];
  function put(o, x, lane, k) { const [px, pz, dx, dz] = pathPoint(x + .5), off = (lane ? 1 : -1) * LANE * .55 + (k || 0); o.position.set(px - dz * off, .15, pz + dx * off); o.rotation.y = Math.atan2(-dz, dx); }
  function lanes(G) { return [...Array(G.n).keys()].map(p => { const same = [...Array(G.n).keys()].filter(q => G.pos[q] === G.pos[p]); if (same.length <= 2) return [G.lane[p], 0]; const j = same.indexOf(p); return [0, (offs[j]) * LANE * 1.2]; }); }
  function tag(G, p) { const key = `${G.gear[p]}:${G.tyre[p]}`; if (shown[p] === key) return; shown[p] = key; tags[p].userData.redraw((g, w, h) => { g.fillStyle = '#fff'; rr(g, 4, 4, w - 8, h - 8, 14); g.fill(); g.lineWidth = 6; g.strokeStyle = INK; g.stroke(); inkText(g, String(G.gear[p]), w * .24, h / 2 + 2, 40, COL[p]); for (let t = 0; t < G.maxTyre; t++) { g.fillStyle = t < G.tyre[p] ? '#222' : '#ddd'; g.beginPath(); g.arc(w * .48 + (t % 3) * w * .15, h * (G.maxTyre > 3 ? (t < 3 ? .33 : .68) : .5), h * .12, 0, PI * 2); g.fill(); } }); }
  function place(G) { const ln = lanes(G); for (let p = 0; p < 4; p++) { const o = cars[p]; o.visible = p < G.n; tags[p].visible = p < G.n; if (p >= G.n) continue; put(o, G.pos[p], ln[p][0], ln[p][1]); tag(G, p); tags[p].position.copy(o.position).setY(.5); } }
  function glow() { const G = state; cars.forEach(o => { o.userData.ring.visible = false; }); if (G && !G.over) cars[G.turn].userData.ring.visible = true; }
  return {
    root,
    async sync(G, viewer, { instant = false, res } = {}) {
      me = viewer;
      if (!instant && res && state && res.t === 'gear') {
        const p = state.turn, o = cars[p], a = res.from, b = res.to, ln = state.lane[p];
        place(state); if (b > a) await C.tween(Math.min(1.1, .15 + (b - a) * .07), e => { const x = a + (b - a) * (1 - (1 - e) * (1 - e)); put(o, x, ln, 0); tags[p].position.copy(o.position).setY(.5); });
        if (res.spin) await C.tween(.7, e => { o.rotation.y += .35; });
      }
      state = G; place(G); glow();
    },
    hilite(G, viewer, v) { me = viewer; state = G; glow(); },
    pointer(type) { return type === 'move' ? '' : false; },
    screen(i, who) { const o = who != null ? cars[who] : null, w = (o ? o.getWorldPosition(V(0, 0, 0)) : root.localToWorld(V(...(() => { const [x, z] = pathPoint(i + .5); return [x, .15, z]; })()))).project(camera); return [(w.x + 1) / 2 * innerWidth, (1 - w.y) / 2 * innerHeight]; },
    async roll(v, ms) { await dice.roll(v, ms); },
    show(v) { dice.show(v); },
    update(dt, T2) {
      root.rotation.y = L.tall ? PI / 2 : 0; root.scale.setScalar(L.tall ? 1.08 : 1.12); root.position.z = L.tall ? -.4 : .3;
      C.update(dt); const inv = root.quaternion.clone().invert(); tags.forEach(s => s.quaternion.copy(inv).multiply(camera.quaternion)); signs.forEach(s => s.quaternion.copy(inv).multiply(camera.quaternion));
      const k = 1 + Math.sin(T2 * 6) * .12; cars.forEach(o => { if (o.userData.ring.visible) o.userData.ring.scale.set(k, 1, k); });
    },
    clear() { glow(); },
  };
}
