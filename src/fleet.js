// Every car on the road: near ones in full detail, far ones lighter; wheels, dark parts and rear lights of all cars are
// drawn together. The body leans on its springs, the wheels steer, turn and blur.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { shapes, materials, shared, stickers, tyrePicture, flapWord, cockpit, AXLE } from './car.js';
import { paint, smooth } from './real.js';
const { min, max, atan, sin, PI } = Math, clamp = (x, a, b) => (x < a ? a : x > b ? b : x), ON = new THREE.Color(7, .5, .25), OFF = new THREE.Color('#2a0408');

export function fleet(scene, teams, { lite = false, me = 0 } = {}) {
  const n = teams.length, sets = lite ? [shapes(.5)] : [shapes(1), shapes(.5)], sd = shared({ tyre: tyrePicture() }), m4 = new THREE.Matrix4(), p4 = new THREE.Vector3(), q4 = new THREE.Quaternion(), e4 = new THREE.Euler(0, 0, 0, 'YXZ'), one = new THREE.Vector3(1, 1, 1), fr = new THREE.Frustum(), pv = new THREE.Matrix4(), ball = new THREE.Sphere(new THREE.Vector3(), 3.4);
  const inst = (g, m, c, sh = true) => { const o = new THREE.InstancedMesh(g, m, c); o.frustumCulled = false; o.receiveShadow = sh; o.count = 0; o.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(o); return o; };
  const tiers = sets.map(s => { for (const g of [s.wheelF, s.wheelR]) g.setAttribute('aBlur', new THREE.InstancedBufferAttribute(new Float32Array(n * 2), 1).setUsage(THREE.DynamicDrawUsage)); return { s, trim: inst(s.trim, sd.trim, n), F: inst(s.wheelF, sd.tyre, n * 2), R: inst(s.wheelR, sd.tyre, n * 2) }; });
  const lights = inst(sets.at(-1).light, new THREE.MeshBasicMaterial({ color: '#ffffff' }), n, false); lights.setColorAt(0, OFF);
  // one stand-in per car throws its shadow: a single light shape instead of nine
  const cast = (() => { const s = lite ? shapes(.3) : shapes(.42), only = (g, x = 0, y = 0, z = 0, rx = 0) => { const o = new THREE.BufferGeometry(); o.setAttribute('position', g.attributes.position.clone()); o.setIndex(g.index.clone()); if (rx) o.rotateX(rx); return o.translate(x, y, z); }, W = [[s.wheelF, AXLE.xf, AXLE.f], [s.wheelF, -AXLE.xf, AXLE.f], [s.wheelR, AXLE.xr, AXLE.r], [s.wheelR, -AXLE.xr, AXLE.r]]; const g = mergeGeometries([only(s.paint), only(s.trim), only(s.helmet), only(s.flap, 0, .885, -2.375, .62), ...W.map(([q, x, z]) => only(q, x, AXLE.R, z))]); const o = inst(g, new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: THREE.DoubleSide }), n, false); o.castShadow = true; o.renderOrder = -9; return o; })();
  // the dark under a car, so that it never floats
  const under = inst(new THREE.PlaneGeometry(2.7, 6.6).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ map: paint(64, 128, (g, w, h) => { g.clearRect(0, 0, w, h); g.filter = 'blur(7px)'; g.fillStyle = 'rgba(0,0,0,.95)'; g.fillRect(13, 14, w - 26, h - 28); g.fillRect(6, 24, w - 12, 20); g.fillRect(6, h - 46, w - 12, 20); }), color: '#000', transparent: true, depthWrite: false, opacity: .62, polygonOffset: true, polygonOffsetFactor: -7, polygonOffsetUnits: -9 }), n, false); under.renderOrder = 5;
  const cars = teams.map((t, i) => {
    t.stickers = stickers(t); const m = materials(t, { lite }), root = new THREE.Group(), body = new THREE.Group(), part = (g, mat) => { const o = new THREE.Mesh(g, mat); o.receiveShadow = true; body.add(o); return o; }; root.rotation.order = 'YXZ'; root.add(body); scene.add(root);
    const s = sets.at(-1), shell = part(s.paint, m.body), helmet = part(s.helmet, m.helmet), flap = part(s.flap, new THREE.MeshStandardMaterial({ map: flapWord(t), roughness: .3, side: THREE.DoubleSide })); flap.position.set(0, .885, -2.375); flap.rotation.x = .62;
    let seat = null; if (i === me) { seat = cockpit(t); seat.group.visible = false; body.add(seat.group); }
    return { t, root, body, shell, helmet, flap, seat, spin: 0, px: 0, rz: 0, y: 0, open: 0, ph: i * 1.7, vis: true, d: 0 };
  });
  return {
    cars,
    // c: the simulated car; t: seconds; harvest: rear light blinks
    move(k, c, dt, t) { const q = cars[k], v = c.vx, a = Math.abs(v); q.root.position.set(c.x, c.y + .02, c.z); q.root.rotation.set(-atan(c.slope), c.h, 0);
      const e = min(1, dt * 11), bump = (c.rough || 0) * min(1, a / 25); q.px += (clamp(-c.ax * .00062, -.013, .024) - q.px) * e; q.rz += (clamp(-c.ay * .00042, -.022, .022) - q.rz) * e; const buzz = sin(t * 47 + q.ph) * .0016 * min(1, a / 60) + (Math.random() - .5) * .022 * bump; q.y += (-.012 * min(1, a / 80) + buzz - q.y) * min(1, dt * 30); q.body.rotation.set(q.px + bump * (Math.random() - .5) * .012, 0, q.rz + bump * (Math.random() - .5) * .014); q.body.position.y = q.y;
      q.spin = (q.spin + (c.lock > .5 ? .15 : 1) * v / AXLE.R * dt) % (PI * 2); q.blur = smooth(9, 42, a) * (c.lock > .5 ? .3 : 1); q.st = c.st; q.open += ((c.boost ? 1 : 0) - q.open) * min(1, dt * 12); q.flap.rotation.x = .62 - .50 * q.open; q.glow = a > 4 && (c.br > .15 || (c.th < .1 && a > 20)) ? (sin(t * 26) > 0 ? 1 : 0) : 0; },
    // fills the shared buffers for the cars this camera can see
    show(cam, { hide = -1, near = 12 } = {}) {
      cam.updateMatrixWorld(); fr.setFromProjectionMatrix(pv.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); for (const t of tiers) t.trim.count = t.F.count = t.R.count = 0; let u = 0;
      cars.forEach((q, k) => { const d = q.d = q.root.position.distanceTo(cam.position) * cam.fov / 62; ball.center.copy(q.root.position); q.vis = q.root.visible = d < 16 || fr.intersectsSphere(ball); if (!q.vis) return; const t = tiers[d < near ? 0 : tiers.length - 1]; q.shell.geometry = t.s.paint; q.helmet.geometry = t.s.helmet; q.helmet.visible = k !== hide; if (q.seat) q.seat.group.visible = k === hide; q.root.updateMatrixWorld(true);
        t.trim.setMatrixAt(t.trim.count++, q.body.matrixWorld); lights.setMatrixAt(u, q.body.matrixWorld); lights.setColorAt(u, q.glow ? ON : OFF); cast.setMatrixAt(u, q.body.matrixWorld); under.setMatrixAt(u++, q.root.matrixWorld);
        for (const [I, x, z, front] of [[t.F, AXLE.xf, AXLE.f, 1], [t.F, -AXLE.xf, AXLE.f, 1], [t.R, AXLE.xr, AXLE.r, 0], [t.R, -AXLE.xr, AXLE.r, 0]]) { e4.set(q.spin || 0, front ? -(q.st || 0) : 0, 0); I.geometry.attributes.aBlur.setX(I.count, q.blur || 0); I.setMatrixAt(I.count++, m4.compose(p4.set(x, AXLE.R, z), q4.setFromEuler(e4), one).premultiply(q.root.matrixWorld)); } });
      lights.count = under.count = cast.count = u; cast.instanceMatrix.needsUpdate = true; for (const t of tiers) for (const o of [t.trim, t.F, t.R]) { o.visible = o.count > 0; o.instanceMatrix.needsUpdate = true; if (o.geometry.attributes.aBlur) o.geometry.attributes.aBlur.needsUpdate = true; } lights.instanceMatrix.needsUpdate = under.instanceMatrix.needsUpdate = true; lights.instanceColor.needsUpdate = true;
    },
  };
}
