// How the cars move. Yours is a two-axle model with real forces: tyres that give up when asked for too much, wings that press
// the car down at speed, weight moving forward under braking, eight gears. The others follow the fastest line with the same
// limits and plan their passes. Distances in metres, seconds, newtons; no drawing here.
import { CAR, HALF, profile } from './track.js';
const { PI, sin, cos, tan, hypot, abs, min, max, sqrt, atan2, atan, sign, floor, random } = Math;
export const clamp = (x, a, b) => (x < a ? a : x > b ? b : x), mix = (a, b, t) => a + (b - a) * t, wrap = a => atan2(sin(a), cos(a));
export const TOP = [0, 92, 132, 170, 207, 243, 277, 309, 345].map(v => v / 3.6), RED = 12000, IDLE = 4200; // top speed of each gear at the red line
export const SIZE = { a: 1.98, b: 1.62, L: 3.6, half: 1.0, nose: 3.0, tail: 2.55 }; // axles from the middle, half width, ends
const IZ = 1150, HCG = .13, BAL = .435, Cs = 1.5, Bs = 15.5, peak = tan(PI / 2 / Cs) / Bs;
const grip = v => CAR.mu * (CAR.g + .6125 * CAR.cla * v * v / CAR.m); // the most sideways pull at this speed
export const steerAt = (u, v, lock = 1) => clamp(u * atan(SIZE.L * grip(v) / max(30, v * v)) + u * u * u * peak * .62 * lock, -.42, .42);
const torque = r => clamp(.50 + .50 * sin(clamp((r - 3000) / 8200, 0, 1.12) * PI / 2), .3, 1); // share of full power at these revs

// what is under a wheel: how much it grips, how much it drags, and what to show and play
export const SURF = { road: { mu: 1, drag: 0 }, kerb: { mu: .96, drag: .02, rough: .55 }, tar: { mu: .97, drag: 0 }, grass: { mu: .52, drag: .16, rough: .5 }, sand: { mu: .56, drag: .62, rough: .9 } };
export function surface(T, i, d) { const a = abs(d), r = d > 0; if (a < HALF + .05) return 'road'; if (a < HALF + 1.35 && (r ? T.kerbR : T.kerbL)[i]) return 'kerb'; const s = T.sand[i] * (r ? 1 : -1); if (s > .35) return a < HALF + 5.2 ? 'tar' : 'sand'; return a < HALF + .4 ? 'road' : 'grass'; }

export class Car { // the player
  constructor(T, lv) { this.T = T; this.lv = lv; this.put(0, 0); }
  put(s, d) { const T = this.T, p = T.pose(s / T.ds, d); Object.assign(this, { x: p.x, z: p.z, h: p.h, vx: 0, vy: 0, r: 0, st: 0, u: 0, th: 0, br: 0, gear: 1, rpm: IDLE, cut: 0, i: floor(s / T.ds) % T.N, f: 0, s, d, lap: 0, ax: 0, ay: 0, slipF: 0, slipR: 0, lock: 0, spin: 0, surf: ['road', 'road', 'road', 'road'], bat: 1, boost: false, tow: 0, hitV: 0, hitX: 0, hitZ: 0, wall: 0, y: T.lerp(T.Y, s / T.ds), slope: 0, off: false, wrong: 0, manual: false, rough: 0, stuck: 0 }); return this; }
  get v() { return hypot(this.vx, this.vy); }
  // c: { steer -1..1 (right +), gas 0..1, brake 0..1, boost, up, down }
  step(dt, c) {
    const T = this.T, C = CAR, L = this.lv, v = abs(this.vx), m = C.m, S = SIZE; this.hitV *= Math.exp(-dt * 7);
    // pedals and wheel move at the speed of a foot and a hand; full lock is what the tyres can use at this speed
    this.th += clamp((c.gas ?? 0) - this.th, -dt * 9, dt * 6); this.br += clamp((c.brake ?? 0) - this.br, -dt * 10, dt * 7.5);
    // the wheel asks for a share of the cornering the tyres can give at this speed, so a tap is a small correction at any pace
    const u0 = clamp(c.steer ?? 0, -1, 1), back_ = abs(u0) < abs(this.u) || u0 * this.u < 0, rate = c.fine ? 7 : (back_ ? 5.2 : 2.5) * (1 - .38 * clamp(v / 85, 0, 1)); this.u += clamp(u0 - this.u, -rate * dt, rate * dt); this.st = steerAt(this.u, v, L.lock);
    // surfaces under the four wheels: front left, front right, rear left, rear right
    const fx = sin(this.h), fz = cos(this.h), rx = -fz, rz = fx, wh = [[S.a, -.82], [S.a, .82], [-S.b, -.78], [-S.b, .78]]; let muF = 0, muR = 0, drag = 0, rough = 0, outs = 0; const loc = T.locate(this.x, this.z, this.i); this.i = loc.i; const tx = T.TX[loc.i], tz = T.TZ[loc.i];
    for (let k = 0; k < 4; k++) { const [a, b] = wh[k], px = this.x + fx * a + rx * b - T.X[loc.i], pz = this.z + fz * a + rz * b - T.Z[loc.i], d = px * -tz + pz * tx, su = this.surf[k] = surface(T, loc.i, d), q = SURF[su]; if (k < 2) muF += q.mu / 2; else muR += q.mu / 2; drag += q.drag / 4; rough = max(rough, q.rough || 0); if (su === 'grass' || su === 'sand' || su === 'tar') outs++; } this.off = outs === 4; this.rough = rough;
    // loads on the axles
    const q = .6125 * v * v, down = q * C.cla * (this.boost ? .93 : 1), W0 = m * C.g, tr = clamp(this.ax, -60, 25) * m * HCG / S.L, FzF = max(400, W0 * S.b / S.L + down * BAL - tr), FzR = max(400, W0 * S.a / S.L + down * (1 - BAL) + tr), DF = C.mu * muF * FzF * .985, DR = C.mu * muR * FzR * 1.05;
    // engine
    const g = this.gear; this.cut -= dt; const wr = v / TOP[max(1, g)] * RED; if (g > 0) { const auto = !this.manual; if (this.cut <= 0) { if ((auto && wr > 11750 && g < 8 && this.th > .2) || (c.up && g < 8)) { this.gear++; this.cut = .055; this.shift = 1; } else if ((auto && g > 1 && v / TOP[g - 1] * RED < (this.br > .1 ? 10900 : 9300)) || (c.down && g > 1 && v / TOP[g - 1] * RED < 12600)) { this.gear--; this.cut = .05; this.shift = -1; } } }
    const G = max(1, this.gear), rw = v / TOP[G] * RED, slipping = G === 1 && rw < 7600 ? max(rw, 7600 * (.55 + .45 * this.th)) : rw; this.rpm += ((this.cut > 0 ? rw * .93 : max(IDLE, slipping)) - this.rpm) * min(1, dt * 22); if (this.rpm > RED + 250) this.rpm = RED + 250 - random() * 300;
    this.boost = !!c.boost && this.bat > .01 && this.th > .5 && v > 14; this.bat = clamp(this.bat + dt * (this.boost ? -1 / 7.5 : this.br > .2 && v > 20 ? .16 : .012), 0, 1);
    let drive = this.gear > 0 && this.cut <= 0 && rw < RED + 60 ? this.th * min(C.P * (this.boost ? 1.22 : 1) * torque(max(rw, 6500)) / max(v, 9), 14500) : 0; if (this.gear > 0 && this.th < .06 && v > 3) drive -= 900 + rw * .16;
    const back = this.vx < 1.2 && c.brake > .5 && c.gas < .1; if (back) { this.gear = -1; } else if (this.gear < 0 && (c.gas > .1 || c.brake < .5)) this.gear = 1; if (this.gear < 0) drive = this.vx > -9 ? -5200 : 0;
    let brake = this.gear < 0 ? 0 : this.br * C.brake * C.g * m * .98 * sign(this.vx || 1);
    // tyres: sideways force from the slip angle, sharing the grip with driving and braking
    const u = max(3.2, abs(this.vx)), dir = this.vx < -.5 ? -1 : 1, aF = atan2(this.vy + S.a * this.r, u) - this.st * dir, aR = atan2(this.vy - S.b * this.r, u), mf = a => -sin(Cs * atan(Bs * a)); let FyF = mf(aF) * DF, FyR = mf(aR) * DR; this.slipF = aF; this.slipR = aR;
    let FxF = -brake * .57, FxR = drive - brake * .43; const capF = sqrt(max(DF * DF * .12, DF * DF - FyF * FyF * L.abs)), capR = sqrt(max(DR * DR * .10, DR * DR - FyR * FyR * L.tc)); this.lock = clamp((abs(FxF) / capF - .99) * 3, 0, 1) * (v > 8 ? 1 : 0); this.spin = clamp((FxR / capR - .97) * 2.2, 0, 1); FxF = clamp(FxF, -capF, capF); FxR = clamp(FxR, -capR, capR * (this.spin > 0 ? .98 : 1));
    FyF *= sqrt(max(.05, 1 - (FxF / DF) ** 2 * (1 - L.abs * .9))); FyR *= sqrt(max(.05, 1 - (FxR / DR) ** 2 * (1 - L.tc * .97)));
    const air = q * C.cda * (1 - .30 * this.tow) * (this.boost ? .93 : 1), roll = 130 + drag * m * C.g * min(1, v / 6), gx = -this.slope * m * C.g, FX = FxR + FxF * cos(this.st) - FyF * sin(this.st) - (air + roll) * sign(this.vx) * min(1, abs(this.vx) * 2) + gx, FY = FyF * cos(this.st) + FyR + FxF * sin(this.st);
    const axn = FX / m, ayn = FY / m; this.ax += (axn - this.ax) * min(1, dt * 14); this.ay += (ayn - this.ay) * min(1, dt * 14);
    let vx = this.vx + (axn + this.r * this.vy) * dt, vy = this.vy + (ayn - this.r * this.vx) * dt, r = this.r + (S.a * (FyF * cos(this.st) + FxF * sin(this.st)) - S.b * FyR) / IZ * dt; if (brake && this.vx > 0 && vx < 0) vx = 0;
    // help: damp a slide before it becomes a spin; at walking pace the wheels simply roll where they point
    { const over = clamp((abs(aR) - .075) / .13, 0, 1) * L.save; if (over > 0 && v > 5) { const ref = clamp(ayn / max(12, v), -2, 2) * .7 + this.u * grip(v) / max(14, v) * .3; r += (ref - r) * min(1, over * dt * 11); vy -= vy * min(1, over * dt * 4.5); } } r *= 1 - dt * .6;
    const slow = 1 - clamp((v - 2) / 4, 0, 1); if (slow > 0) { const rk = vx * tan(this.st) / S.L; r = mix(r, rk, slow * min(1, dt * 12)); vy = mix(vy, rk * S.b, slow * min(1, dt * 12)); if (v < .25 && !drive && c.gas < .05) vx *= 1 - dt * 6; }
    this.vx = vx; this.vy = vy; this.r = clamp(r, -4.5, 4.5); this.h = wrap(this.h - this.r * dt); const f2x = sin(this.h), f2z = cos(this.h); this.x += (f2x * vx - f2z * vy) * dt; this.z += (f2z * vx + f2x * vy) * dt;
    this.place(); this.walls(dt); this.progress();
  }
  place() { const T = this.T, l = T.locate(this.x, this.z, this.i); this.i = l.i; this.f = l.f; this.d = l.d; const y = T.lerp(T.Y, l.i + l.f), y2 = T.lerp(T.Y, l.i + l.f + 3), al = sin(this.h) * T.TX[l.i] + cos(this.h) * T.TZ[l.i]; this.y = y; this.slope = (y2 - y) / (3 * T.ds) * al; this.along = al; }
  progress() { const T = this.T, s = (this.i + this.f) * T.ds, D = s - this.s; if (D < -T.L / 2) this.lap++; else if (D > T.L / 2) this.lap--; this.s = s; this.wrong = this.along < -.4 && this.vx > 6 ? this.wrong + 1 : 0; }
  walls() { // the four corners of the car against the barrier on each side
    const T = this.T, S = SIZE, fx = sin(this.h), fz = cos(this.h), rx = -fz, rz = fx; this.wall = 0;
    for (const [a, b] of [[S.nose, -.9], [S.nose, .9], [-S.tail, -.95], [-S.tail, .95]]) { const px = this.x + fx * a + rx * b, pz = this.z + fz * a + rz * b, l = T.locate(px, pz, this.i), lim = (l.d > 0 ? T.wallR : T.wallL)[l.i], over = abs(l.d) - lim; if (over <= 0) continue;
      const sd = sign(l.d), nx = T.TZ[l.i] * sd, nz = -T.TX[l.i] * sd; this.x += nx * over; this.z += nz * over; // n points back to the road
      const wx = this.vx * fx + this.vy * rx, wz = this.vx * fz + this.vy * rz, ox = px - this.x, oz = pz - this.z, pvx = wx + this.r * (ox * 0 - oz), pvz = wz + this.r * ox, vn = pvx * nx + pvz * nz; if (vn >= 0) continue; // speed of that corner (turning right is clockwise from above)
      const rn = ox * nz - oz * nx, k = 1 / CAR.m + rn * rn / (IZ * 1.6), J = -(1 + .22) * vn / k, tX = -nz, tZ = nx, vt = pvx * tX + pvz * tZ, Jt = clamp(-vt * CAR.m * .25, -J * .22, J * .22), jx = nx * J + tX * Jt, jz = nz * J + tZ * Jt; const nwx = wx + jx / CAR.m, nwz = wz + jz / CAR.m; this.vx = nwx * fx + nwz * fz; this.vy = nwx * rx + nwz * rz; this.r = clamp(this.r + (ox * jz - oz * jx) / (IZ * 1.6), -3.2, 3.2); this.hit(-vn, px, pz); this.wall = 1; }
  }
  hit(v, x, z) { if (v > this.hitV) { this.hitV = v; this.hitX = x; this.hitZ = z; } this.bump = max(this.bump || 0, v); }
}

export class Bot { // follows the line of the track with its own pace, and goes round slower cars
  constructor(T, { pace = .95, line = 0, grit = .5 } = {}) { this.T = T; this.pace = pace; this.grit = grit; this.own = line; this.VM = profile(T.LK, T.ds, CAR, { grip: pace * pace, power: .90 + .1 * pace, brake: .86 + .14 * pace }); this.bot = true; this.put(0, 0); }
  put(s, d) { const T = this.T; Object.assign(this, { s, d, v: 0, vd: 0, off: 0, want: 0, lap: 0, i: floor(s / T.ds) % T.N, st: 0, r: 0, ax: 0, ay: 0, gear: 1, rpm: IDLE, th: 0, br: 0, lock: 0, spin: 0, tow: 0, boost: false, wob: 0, wobV: 0, kick: 0, ease: 1, side: 0, think: random(), hitV: 0, bump: 0, wall: 0, surf: ['road', 'road', 'road', 'road'], grid: 1, bat: 1, slipR: 0, slipF: 0, rough: 0 }); this.pose(); return this; }
  get vx() { return this.v; }
  pose() { const T = this.T, k = this.s / T.ds, p = T.pose(k, this.d); this.i = floor(k) % T.N; this.x = p.x; this.z = p.z; const kc = T.lerp(T.K, k); this.y = T.lerp(T.Y, k); this.slope = (T.lerp(T.Y, k + 3) - this.y) / (3 * T.ds); const slip = this.v > 3 ? atan2(this.vd, this.v) : 0, kt = T.lerp(T.LK, k); this.h = wrap(p.h - slip - clamp(kt * 1.1, -.03, .03) - this.wob); this.st += (clamp(kt * SIZE.L + clamp(kt * 2.2, -.05, .05) + (this.wob * 1.1), -.4, .4) - this.st) * .2; void kc; }
  // others: every car; push: how much faster or slower than its own pace it is told to go
  step(dt, others, push = 1) {
    const T = this.T, C = CAR, k = this.s / T.ds, v = this.v, L = T.L; this.hitV *= Math.exp(-dt * 7);
    // look round: who is in front, who is beside
    this.think -= dt; let slow = 1e9, tow = 0, squeeze = 0; for (const o of others) { if (o === this) continue; let g = o.s - this.s; if (g > L / 2) g -= L; else if (g < -L / 2) g += L; const e = o.d - this.d, ov = o.v ?? hypot(o.vx, o.vy); if (g > 3 && g < 46 && abs(e) < 2.2 && v > 40) tow = max(tow, 1 - g / 46);
      if (g > 0 && g < 9 + max(0, v - ov) * 1.5 + v * .16) { const side = abs(o.d - (this.d + this.vd * .4)); if (g > 5.4 && side < 2.5) { const room = max(0, g - 6.2 - v * .035); slow = min(slow, ov + room * 1.6); if (this.think <= 0) { this.think = .5 + random() * .5; const l = HALF - 1.3, left = o.d - 2.7, right = o.d + 2.7, okL = left > -l, okR = right < l, turn = T.lerp(T.LK, k + 30); this.side = okL && okR ? (abs(turn) > .003 ? sign(turn) : left - this.d > this.d - right ? -1 : 1) : okL ? -1 : okR ? 1 : 0; this.want = this.side ? (this.side < 0 ? left : right) - T.lerp(T.line, k + v * .3 / T.ds) : this.want; this.hold = 1.2 + random(); } } }
      if (abs(g) < 6.2 && abs(e) < 2.6) squeeze += -sign(e || (random() - .5)) * (2.6 - abs(e)); }
    this.tow += (tow - this.tow) * min(1, dt * 3); this.hold = (this.hold ?? 0) - dt; if (this.hold < 0) this.want += (this.own - this.want) * min(1, dt * .8);
    // across the road
    const lim = HALF - 1.05, tgt = clamp(mix(this.grid ? this.d : 0, T.lerp(T.line, k + v * .22 / T.ds) + this.want, this.grid ? 0 : 1) + squeeze * 1.4, -lim, lim), acc = clamp((tgt - this.d) * 5.2 - this.vd * 3.4, -13, 13) * clamp(v / 18, 0, 1); this.vd += acc * dt; this.vd = clamp(this.vd, -v * .16 - .01, v * .16 + .01);
    // along the road
    const lineLoss = clamp(abs(this.d - T.lerp(T.line, k)) - .8, 0, 5) * .010 * clamp(abs(T.lerp(T.K, k)) * 120, 0, 1), vm = this.VM[T.w(floor(k + v * .012 / T.ds))] * push * (1 - lineLoss), tv = min(vm, slow), a = .6125 * C.cla / C.m, G = C.mu * this.pace * (C.g + a * v * v), dr = .6125 * C.cda * (1 - .30 * this.tow) / C.m * v * v;
    let ax; if (v > tv + .3) { ax = -min(G * .9, C.brake * C.g, (v - tv) * 9) - dr * .3; this.br = clamp(-ax / 30, 0, 1); this.th = 0; } else { const full = min(C.P * (.90 + .1 * this.pace) * .92 * this.ease / max(v, 9) / C.m, G * .62, 14500 / C.m) - dr; ax = min(full, (tv - v) * 6 + .2); this.th = clamp(ax / max(.5, full), 0, 1) * (v < tv - .2 || full < 4 ? 1 : .6); this.br = 0; } if (this.kick > 0) { this.kick -= dt; ax -= 9; }
    ax -= this.slope * C.g; this.v = clamp(v + ax * dt, 0, 100); this.ax += (ax - this.ax) * min(1, dt * 12); const kk = T.lerp(T.LK, k); this.ay += (v * v * kk - this.ay) * min(1, dt * 10); this.r = v * kk;
    this.wobV += (-this.wob * 60 - this.wobV * 7) * dt; this.wob += this.wobV * dt; const gN = v * dt, stretch = 1 / max(.55, 1 - this.d * T.lerp(T.K, k)); this.s += gN * stretch; this.d = clamp(this.d + this.vd * dt, -HALF - 3, HALF + 3); if (this.s >= L) { this.s -= L; this.lap++; }
    let g = this.gear; if (v / TOP[g] * RED > 11750 && g < 8) { this.gear++; this.shift = 1; } else if (g > 1 && v / TOP[g - 1] * RED < (this.br ? 10900 : 9300)) { this.gear--; this.shift = -1; } g = this.gear; this.rpm += (max(g === 1 ? 7200 * (.55 + .45 * this.th) : IDLE, v / TOP[g] * RED) - this.rpm) * min(1, dt * 20); this.lock = this.br > .95 && v > 25 && this.grit > .7 && random() < .02 ? .6 : this.lock * .9; for (let w = 0; w < 4; w++) this.surf[w] = surface(T, this.i, this.d + (w % 2 ? .8 : -.8)); this.pose();
  }
}
// two cars touching: each is three circles; the push goes where it hurts
export function contact(a, b) {
  const dx = b.x - a.x, dz = b.z - a.z; if (dx * dx + dz * dz > 40) return 0; let best = 0, bx = 0, bz = 0, pa = 0, pb = 0; const R = 1.93;
  for (const p of [2.1, .1, -1.7]) for (const q of [2.1, .1, -1.7]) { const ex = b.x + sin(b.h) * q - a.x - sin(a.h) * p, ez = b.z + cos(b.h) * q - a.z - cos(a.h) * p, e = hypot(ex, ez), o = R - e; if (o > best) { best = o; bx = ex / (e || 1); bz = ez / (e || 1); pa = p; pb = q; } } if (!best) return 0;
  const va = vel(a), vb = vel(b), rel = (vb[0] - va[0]) * bx + (vb[1] - va[1]) * bz, J = rel < 0 ? -rel * .62 : 0; shove(a, -bx, -bz, best / 2, J, pa); shove(b, bx, bz, best / 2, J, pb); if (J > .4) { const x = a.x + sin(a.h) * pa + bx, z = a.z + cos(a.h) * pa + bz; for (const c of [a, b]) { c.hitV = max(c.hitV, J * 1.4); c.hitX = x; c.hitZ = z; c.bump = max(c.bump || 0, J); } } return J;
}
const vel = c => { const fx = sin(c.h), fz = cos(c.h); if (!c.bot) return [c.vx * fx - c.vy * fz, c.vx * fz + c.vy * fx]; return [c.v * fx, c.v * fz]; };
function shove(c, nx, nz, push, J, arm) { const fx = sin(c.h), fz = cos(c.h), along = nx * fx + nz * fz, side = -nx * fz + nz * fx; if (c.bot) { const T = c.T, tx = T.TX[c.i], tz = T.TZ[c.i]; c.s = (c.s + (nx * tx + nz * tz) * push + T.L) % T.L; c.d += (-nx * tz + nz * tx) * push; c.v = max(0, c.v + along * J); c.vd += side * J * .8; c.wobV += side * J * arm * .22; if (J > 5) c.kick = min(.8, J * .06); c.pose(); } else { c.x += nx * push; c.z += nz * push; c.vx += along * J; c.vy += side * J; c.r = clamp(c.r + side * J * arm * .16, -3, 3); c.place(); } }

// a driver for the player's car: keeps it on the line (after the flag, and in tests)
export function auto(c, k = .97, off = 0) { const T = c.T, v = max(4, c.vx), look = (5 + v * .30) / T.ds, i = c.i + c.f, p = T.pose(i + look, off ? clamp(T.lerp(T.line, i + look) + off, 1.1 - HALF, HALF - 1.1) : T.lerp(T.line, i + look)), ex = p.x - c.x, ez = p.z - c.z, fx = sin(c.h), fz = cos(c.h), y = -ex * fz + ez * fx, x = ex * fx + ez * fz, D2 = x * x + y * y, vt = min(T.VM[T.w(floor(i + v * .02))], T.VM[T.w(floor(i + v * .06))]) * k; return { steer: clamp(2 * y / D2 * v * v / grip(v) * (v < 14 ? 1.6 : 1.12), -1, 1), gas: v < vt ? clamp((vt - v) * .8, 0, 1) : 0, brake: v > vt + .5 ? clamp((v - vt) * .35, 0, 1) : 0, fine: true }; }
// what your hands ask for, with the help of the chosen level. The helper holds the lane you picked and slides back to the fast
// line when your hands are still, never at a steep angle. Steer with it: you meet in the middle. Steer against it: you decide.
// Let go: on easy it keeps the road, on medium it only leans that way.
// On easy it also brakes in time, and drives more carefully while nobody is at the wheel.
export function assist(c, q, dt = 1 / 120) {
  const L = c.lv, T = c.T, out = { ...q }, v = c.vx, i = c.i + c.f, u = q.steer, on = abs(u) > .12; c.busy = clamp((c.busy ?? 0) + (on || q.brake > .2 ? dt * 1.2 : -dt / 9), 0, 1); c.lane = on ? clamp(c.d - T.lerp(T.line, i), -6, 6) : (c.lane ?? 0) * (1 - dt / 2.2);
  if (L.steer && v > 3 && c.along > .3) { const gap = c.d - T.lerp(T.line, i), m = (5 + v * .3) * .07, a = auto(c, 1, gap + clamp(c.lane - gap, -m, m)).steer, wide = clamp((abs(c.d) - HALF + 1.5) / 3, 0, 1), k = min(.95, mix(L.idle, L.steer, clamp(abs(u) / .25, 0, 1)) * (1 + wide * .7)); out.steer = u * a >= -.02 ? clamp(mix(u, a, k), -1, 1) : clamp(u * (1 - k * L.against) + a * k * L.pull, -1, 1); }
  if (L.help && v > 12 && c.along > .5) { const vt = min(T.VM[T.w(floor(i + v * .02))], T.VM[T.w(floor(i + v * .05))]) * mix(L.slow, L.help, c.busy); if (v > vt) { out.brake = max(q.brake, clamp((v - vt) * .4, 0, 1)); out.gas = 0; } }
  return out;
}
export const LEVEL = { 2: { name: 'সহজ', tc: 1, abs: 1, save: 1, lock: .95, help: .86, slow: .73, steer: .8, idle: .92, against: .55, pull: .6, bots: [.75, .832], push: .5 }, 3: { name: 'মাঝারি', tc: 1, abs: 1, save: .9, lock: 1.05, help: 0, steer: .45, idle: .5, against: .4, pull: .5, bots: [.81, .888], push: .3 }, 4: { name: 'কঠিন', tc: .86, abs: .92, save: .55, lock: 1.15, help: 0, steer: 0, bots: [.87, .948], push: .12 } };
