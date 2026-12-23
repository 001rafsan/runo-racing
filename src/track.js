// The RUNO circuit as numbers: centre line, heights, the fastest line round it, how fast each metre can be taken, where the
// walls, kerbs, gravel and run-off are. No drawing here, so tests can drive laps without a browser. Metres and seconds.
// Forward along the straight is +x, the driver's right is +z; `d` is the distance to the right of the centre line.
const { PI, sin, cos, hypot, abs, min, max, sqrt, atan2, tan, acos, floor, round } = Math;
export const CAR = { m: 798, P: 745e3, cda: 1.42, cla: 4.1, mu: 1.78, g: 9.81, brake: 5.2 }; // a modern single-seater, near enough
export const W = 13.6, HALF = W / 2, STEP = 2;

// corners of a rough shape, each rounded to a radius: x, z, radius, name
const PLAN = [
  [455, 0, 30, 'রুনো হেয়ারপিন'], [402, 118, 42], [548, 214, 62, 'শার্কি'], [492, 352, 95], [548, 470, 24, 'মন্সটু'], [330, 446, 210], [96, 498, 58, 'গেকো'], [58, 398, 40], [-92, 420, 120, 'ড্রাগি'], [-220, 316, 92], [-392, 356, 74, 'ক্যাটি'], [-452, 190, 106], [-404, 112, 44, 'পান্ডু'], [-500, 0, 48, 'বানি'],
];
const sm = (a, b, x) => { const t = min(1, max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

export function makeTrack() {
  // ---- straight lines and arcs, then a little smoothing so that no corner starts with a jerk
  const n = PLAN.length, pts = [], tags = [];
  const seg = PLAN.map(([x, z, r, name], i) => { const a = PLAN[(i + n - 1) % n], b = PLAN[(i + 1) % n]; let ux = a[0] - x, uz = a[1] - z, vx = b[0] - x, vz = b[1] - z; const lu = hypot(ux, uz), lv = hypot(vx, vz); ux /= lu; uz /= lu; vx /= lv; vz /= lv; const th = acos(ux * vx + uz * vz), t = r / tan(th / 2), side = Math.sign(-ux * vz + uz * vx) || 1; return { x, z, r, name, th, t, lu, a: [x + ux * t, z + uz * t], b: [x + vx * t, z + vz * t], c: [x + (ux + vx) / hypot(ux + vx, uz + vz) * r / sin(th / 2), z + (uz + vz) / hypot(ux + vx, uz + vz) * r / sin(th / 2)], turn: PI - th, side }; });
  seg.forEach((s, i) => { const q = seg[(i + 1) % n], room = hypot(q.a[0] - s.b[0], q.a[1] - s.b[1]); if (s.t + q.t > q.lu + .01) throw new Error('corner ' + i + ' overlaps the next one'); const a0 = atan2(s.a[1] - s.c[1], s.a[0] - s.c[0]), steps = max(2, round(s.r * s.turn)); for (let k = 0; k < steps; k++) { const a = a0 + s.side * s.turn * k / steps; pts.push([s.c[0] + cos(a) * s.r, s.c[1] + sin(a) * s.r]); if (k === floor(steps / 2) && s.name) tags.push({ i: pts.length - 1, name: s.name }); } const m = max(1, round(room)); for (let k = 0; k < m; k++) pts.push([s.b[0] + (q.a[0] - s.b[0]) * k / m, s.b[1] + (q.a[1] - s.b[1]) * k / m]); });
  const M = pts.length; let px_ = Float64Array.from(pts, p => p[0]), pz_ = Float64Array.from(pts, p => p[1]); for (let k = 0; k < 90; k++) { const x = new Float64Array(M), z = new Float64Array(M); for (let i = 0; i < M; i++) { const a = i ? i - 1 : M - 1, b = i + 1 < M ? i + 1 : 0; x[i] = (px_[a] + px_[i] * 2 + px_[b]) / 4; z[i] = (pz_[a] + pz_[i] * 2 + pz_[b]) / 4; } px_ = x; pz_ = z; } const P = Array.from(px_, (x, i) => [x, pz_[i]]);
  // even steps, starting on the straight
  const cum = [0]; for (let i = 0; i < M; i++) cum.push(cum[i] + hypot(P[(i + 1) % M][0] - P[i][0], P[(i + 1) % M][1] - P[i][1])); const L = cum[M]; let i0 = 0, bd = 1e9; P.forEach((p, i) => { if (abs(p[1]) < 3 && abs(p[0]) < bd) { bd = abs(p[0]); i0 = i; } });
  const N = round(L / STEP), ds = L / N, X = new Float64Array(N), Z = new Float64Array(N), at = s => { s = ((s % L) + L) % L; let lo = 0, hi = M; while (hi - lo > 1) { const m = (lo + hi) >> 1; cum[m] <= s ? lo = m : hi = m; } const f = (s - cum[lo]) / (cum[lo + 1] - cum[lo]), a = P[lo], b = P[(lo + 1) % M]; return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]; };
  for (let i = 0; i < N; i++) [X[i], Z[i]] = at(cum[i0] + i * ds);
  const w = i => ((i % N) + N) % N, corners = tags.map(t => ({ name: t.name, i: round((((cum[t.i] - cum[i0]) % L + L) % L) / ds) % N })).sort((a, b) => a.i - b.i);
  const TX = new Float64Array(N), TZ = new Float64Array(N), K = new Float64Array(N); for (let i = 0; i < N; i++) { const a = w(i - 1), b = w(i + 1), l = hypot(X[b] - X[a], Z[b] - Z[a]); TX[i] = (X[b] - X[a]) / l; TZ[i] = (Z[b] - Z[a]) / l; } for (let i = 0; i < N; i++) { const a = w(i - 2), b = w(i + 2); K[i] = atan2(TX[a] * TZ[b] - TZ[a] * TX[b], TX[a] * TX[b] + TZ[a] * TZ[b]) / (4 * ds); } // + turns right
  const nx = i => -TZ[i], nz = i => TX[i]; // to the driver's right

  // ---- the fastest line: the smoothest curve that stays between the white lines (coarse first, then finer)
  const line = new Float64Array(N); { const lim = HALF - 1.25; for (const g of [12, 6, 3, 1]) { const m = floor(N / g), id = i => (((i % m) + m) % m) * g, o = new Float64Array(m); for (let i = 0; i < m; i++) o[i] = line[id(i)]; const px = i => { const k = id(i); return X[k] + nx(k) * o[((i % m) + m) % m]; }, pz = i => { const k = id(i); return Z[k] + nz(k) * o[((i % m) + m) % m]; }; const it = g === 12 ? 2600 : g === 6 ? 1400 : g === 3 ? 700 : 160; for (let k = 0; k < it; k++) for (let i = 0; i < m; i++) { const j = id(i), tx = (-px(i - 2) + 4 * px(i - 1) + 4 * px(i + 1) - px(i + 2)) / 6, tz = (-pz(i - 2) + 4 * pz(i - 1) + 4 * pz(i + 1) - pz(i + 2)) / 6; const t = (tx - X[j]) * nx(j) + (tz - Z[j]) * nz(j); o[i] = max(-lim, min(lim, o[i] + (t - o[i]) * .9)); } for (let i = 0; i < N; i++) { const f = i / g, a = floor(f), u = f - a; line[i] = o[a % m] * (1 - u) + o[(a + 1) % m] * u; } } for (let k = 0; k < 6; k++) { const c = line.slice(); for (let i = 0; i < N; i++) line[i] = (c[w(i - 1)] + c[i] * 2 + c[w(i + 1)]) / 4; } }
  const LK = new Float64Array(N); { const lx = i => X[w(i)] + nx(w(i)) * line[w(i)], lz = i => Z[w(i)] + nz(w(i)) * line[w(i)]; for (let i = 0; i < N; i++) { const a = [lx(i - 3), lz(i - 3)], b = [lx(i), lz(i)], c = [lx(i + 3), lz(i + 3)], u = [b[0] - a[0], b[1] - a[1]], v = [c[0] - b[0], c[1] - b[1]]; LK[i] = atan2(u[0] * v[1] - u[1] * v[0], u[0] * v[0] + u[1] * v[1]) / ((hypot(...u) + hypot(...v)) / 2); } }
  // how fast: grip in the corner, brakes before it, engine after it
  const VM = profile(LK, ds, CAR); let lap = 0; for (let i = 0; i < N; i++) lap += ds / VM[i];

  // ---- heights: level at the start, a dip after the first corners, a climb to the hairpin, a drop at the back
  const Y = new Float64Array(N); { const bump = (c, wd, h) => { for (let i = 0; i < N; i++) { let u = (i / N - c + 1.5) % 1 - .5; Y[i] += h * Math.exp(-(u * u) / (2 * wd * wd)); } }; bump(.27, .055, -4.5); bump(.42, .07, 8.5); bump(.60, .06, 1.5); bump(.71, .05, -3.5); bump(.82, .055, 5.0); const edge = (Y[0] + Y[N - 1]) / 2; for (let i = 0; i < N; i++) { const u = min(i, N - i) / N; Y[i] = (Y[i] - edge) * sm(.05, .16, u); } }
  // ---- walls and what is in front of them: wide on the outside of corners, close on straights
  const wallL = new Float64Array(N), wallR = new Float64Array(N), sand = new Float64Array(N), tar = new Float64Array(N); // sand and tar: + on the right, - on the left, 0..1
  { const outR = new Float64Array(N), outL = new Float64Array(N); for (let i = 0; i < N; i++) { const k = K[i], tight = sm(.004, .018, abs(k)); if (tight > 0) { const o = k > 0 ? outL : outR, len = round((34 + 60 * tight) / ds); for (let j = -6; j < len; j++) { const u = j < 0 ? 1 + j / 6 : 1 - j / len, q = w(i + j); o[q] = max(o[q], tight * sm(0, .8, u)); } } }
    for (let i = 0; i < N; i++) { wallL[i] = 10.6 + 19 * outL[i]; wallR[i] = 10.6 + 19 * outR[i]; sand[i] = outR[i] - outL[i]; }
    // never past the middle of the inside of a corner, nor into another piece of road
    for (let i = 0; i < N; i += 2) for (const s of [-1, 1]) { const arr = s > 0 ? wallR : wallL; let m = arr[i]; for (let q = 10; q <= m + 8; q += 1.5) { const x = X[i] + nx(i) * s * q, z = Z[i] + nz(i) * s * q; let hit = false; for (let j = 0; j < N; j += 6) { const dx = X[j] - x, dz = Z[j] - z, e = dx * dx + dz * dz; if (e > 676 || e > q * q) continue; const gap = min(abs(j - i), N - abs(j - i)); if (gap * ds >= 26 + q) { hit = true; break; } } if (hit) { m = max(9.6, q - 7); break; } } const r = K[i] * s > .004 ? 1 / abs(K[i]) - 6 : 99; arr[i] = arr[w(i + 1)] = min(m, max(9.6, r)); }
    for (const arr of [wallL, wallR]) for (let k = 0; k < 14; k++) { const c = arr.slice(); for (let i = 0; i < N; i++) arr[i] = (c[w(i - 1)] + c[i] * 2 + c[w(i + 1)]) / 4; }
    // the pit side of the straight: wall close to the road
    for (let i = 0; i < N; i++) { const x = X[i], on = abs(Z[i]) < 6 ? sm(-352, -318, x) * (1 - sm(262, 300, x)) : 0; wallR[i] = wallR[i] * (1 - on) + 9.4 * on; if (on) sand[i] *= 1 - on; } }
  // ---- kerbs: at the apex, and outside where cars run wide
  const kerbL = new Float64Array(N), kerbR = new Float64Array(N); for (let i = 0; i < N; i++) { const k = K[i], q = sm(.006, .012, abs(k)); if (!q) continue; const a = k > 0 ? kerbR : kerbL, b = k > 0 ? kerbL : kerbR; for (let j = -5; j <= 5; j++) a[w(i + j)] = max(a[w(i + j)], q); const e = w(i + round(22 / ds)); for (let j = 0; j <= 9; j++) b[w(e + j)] = max(b[w(e + j)], q * (abs(K[w(e + j)]) < abs(k) * .9 ? 1 : 0)); }
  for (const a of [kerbL, kerbR]) { const c = a.slice(); for (let i = 0; i < N; i++) { let s = 0; for (let j = -4; j <= 4; j++) s += c[w(i + j)] > .5 ? 1 : 0; a[i] = s >= 5 ? 1 : 0; } }

  // ---- where is this point? start from the last known step
  function locate(x, z, h) { let b = h, bd = 1e18; if (h == null || h < 0) { for (let i = 0; i < N; i += 4) { const e = (X[i] - x) ** 2 + (Z[i] - z) ** 2; if (e < bd) { bd = e; b = i; } } h = b; bd = 1e18; } for (let j = -14; j <= 14; j++) { const i = w(h + j), e = (X[i] - x) ** 2 + (Z[i] - z) ** 2; if (e < bd) { bd = e; b = i; } } const dx = x - X[b], dz = z - Z[b]; return { i: b, f: (dx * TX[b] + dz * TZ[b]) / ds, d: dx * nx(b) + dz * nz(b) }; }
  const lerp = (A, s) => { const a = floor(s), u = s - a; return A[w(a)] * (1 - u) + A[w(a + 1)] * u; };
  const pose = (s, d = 0) => { const x = lerp(X, s), z = lerp(Z, s), tx = lerp(TX, s), tz = lerp(TZ, s), l = hypot(tx, tz); return { x: x - tz / l * d, z: z + tx / l * d, h: atan2(tx, tz), tx: tx / l, tz: tz / l }; }; // h: three.js heading, 0 looks along +z
  return { N, L, ds, X, Z, Y, TX, TZ, K, nx, nz, w, line, LK, VM, lap, wallL, wallR, sand, kerbL, kerbR, corners, locate, lerp, pose, sm };
}
// the speed limit of every step of a line, for a car with this much grip and power
export function profile(LK, ds, C, { grip = 1, power = 1, brake = 1 } = {}) {
  const N = LK.length, V = new Float64Array(N), a = .6125 * C.cla / C.m, dr = .6125 * C.cda / C.m, mu = C.mu * grip, vmax = Math.cbrt(C.P * power * .92 / (.6125 * C.cda));
  for (let i = 0; i < N; i++) { const k = abs(LK[i]) * 1.02 - mu * a; V[i] = k <= 1e-5 ? vmax : min(vmax, sqrt(mu * C.g / k)); }
  const cap = (v, k) => { const G = mu * (C.g + a * v * v), lat = v * v * abs(k); return sqrt(max(0, G * G - lat * lat)); };
  for (let r = 0; r < 2; r++) for (let i = N - 1; i >= 0; i--) { const j = (i + 1) % N, v = V[j], b = min(cap(v, LK[j]), C.brake * C.g) * .92 * brake + dr * v * v; V[i] = min(V[i], sqrt(v * v + 2 * b * ds)); }
  for (let r = 0; r < 2; r++) for (let i = 0; i < N; i++) { const j = (i + 1) % N, v = max(8, V[i]), f = min(C.P * power * .92 / v / C.m, cap(v, LK[i]) * .62) - dr * v * v; V[j] = min(V[j], sqrt(max(25, v * v + 2 * f * ds))); }
  return V;
}
