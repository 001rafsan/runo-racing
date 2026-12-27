// The three wild courses as numbers: a closed centre line, its height, the land around it and where things happen. No drawing.
const { PI, sin, cos, abs, min, max, hypot, floor, sqrt, atan2 } = Math;
export const clamp = (x, a, b) => (x < a ? a : x > b ? b : x), mix = (a, b, t) => a + (b - a) * t, step = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, wrap = a => atan2(sin(a), cos(a));
const hash = (x, y) => { const s = sin(x * 127.1 + y * 311.7) * 43758.5453; return s - floor(s); };
export const noise = (x, y) => { const i = floor(x), j = floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return mix(mix(hash(i, j), hash(i + 1, j), a), mix(hash(i, j + 1), hash(i + 1, j + 1), a), b); };
export const fbm = (x, y, n = 4) => { let s = 0, a = .5; for (let k = 0; k < n; k++) { s += a * noise(x, y); x = x * 2.03 + 17; y = y * 2.03 + 9; a *= .5; } return s; };

const DEF = {
  inferno: { name: 'INFERNO ROAD', half: 5.4, wall: [7.4, 7.4], sea: 0, R: t => 640 + 74 * sin(3 * t + 1) + 44 * sin(5 * t + .4) + 17 * sin(9 * t + 2), y: u => 3.3 + .9 * sin(u * PI * 6 + 1), at: { light: .085, erupt: .13, rocks: [.215, .30], wave: [.355, .425], jump: .52, fire: [.60, .68], tunnel: [.735, .825] } },
  jungle: { name: 'MONSOON STAGE', half: 3.7, wall: [5.6, 5.6], sea: -7.5, R: t => 330 + 62 * sin(2 * t + .6) + 48 * sin(5 * t + 1.4) + 25 * sin(8 * t) + 9 * sin(13 * t + 2), y: u => 4 + 3.2 * sin(u * PI * 4 + .4) + 1.6 * sin(u * PI * 10), at: { bridge: [.10, .142], fall: .121 } },
  lake: { name: 'EMERALD LAKE', half: 13, wall: [26, 26], sea: 0, R: t => 520 + 90 * sin(2 * t + 1) + 58 * sin(3 * t + 2.2) + 26 * sin(6 * t), y: () => 0, at: {} },
  // a ring road round a big city: long streets, a flyover, a lake
  dhaka: { name: 'DHAKA NIGHT RUN', half: 6.6, wall: [9, 9], sea: .6, R: t => 405 / ((abs(cos(t)) ** 8 + abs(sin(t)) ** 8) ** .125) + 24 * sin(4 * t + .8) + 20 * sin(7 * t + 2), y: u => 3 + 8.6 * (step(.26, .335, u) - step(.43, .505, u)), at: { metro: [.03, .235], fly: [.26, .505], lake: [.56, .72], old: [.75, .97] } },
  // a mountain pass above a valley: villages, blossom, red gates, a tunnel
  japan: { name: 'SAKURA PASS', half: 5.2, wall: [7.2, 7.2], sea: 0, R: t => 415 + 66 * sin(2 * t + .4) + 52 * sin(3 * t + 1) + 28 * sin(5 * t + 2) + 9 * sin(9 * t), y: u => 24 + 11 * sin(u * PI * 2 + .5) + 2.6 * sin(u * PI * 6), at: { town: [.015, .15], gates: [.20, .255], blossom: [.27, .47], tunnel: [.52, .60], town2: [.66, .80], blossom2: [.84, .97] } },
  // round a lake between high mountains at sunset; the water is on the left, inside
  sera: { name: 'PASSO TRAMONTO', half: 5.2, wall: [7.2, 7.2], sea: 0, R: t => 480 + 58 * sin(2 * t) + 44 * sin(3 * t + 2) + 25 * sin(6 * t + 1) + 9 * sin(10 * t), y: u => 10 + 5 * sin(u * PI * 2 + 2) + 1.8 * sin(u * PI * 8), at: { town: [.02, .15], cypress: [.17, .33], tunnel: [.36, .44], town2: [.55, .67], vines: [.70, .90] } },
};
export function makeRoute(key) {
  const D = DEF[key], ds = 2, P = []; for (let i = 0; i < 4000; i++) { const t = -i / 4000 * PI * 2, r = D.R(t); P.push([r * cos(t), r * sin(t)]); }
  let L = 0; const cum = [0]; for (let i = 1; i <= P.length; i++) { const a = P[i - 1], b = P[i % P.length]; L += hypot(b[0] - a[0], b[1] - a[1]); cum.push(L); }
  const N = floor(L / ds), st = L / N, X = new Float32Array(N), Z = new Float32Array(N), TX = new Float32Array(N), TZ = new Float32Array(N), K = new Float32Array(N), Y = new Float32Array(N); let j = 0;
  for (let i = 0; i < N; i++) { const s = i * st; while (cum[j + 1] < s) j++; const f = (s - cum[j]) / (cum[j + 1] - cum[j]), a = P[j], b = P[(j + 1) % P.length]; X[i] = mix(a[0], b[0], f); Z[i] = mix(a[1], b[1], f); Y[i] = D.y(i / N); }
  const w = i => ((i % N) + N) % N; for (let i = 0; i < N; i++) { const a = w(i - 1), b = w(i + 1), l = hypot(X[b] - X[a], Z[b] - Z[a]); TX[i] = (X[b] - X[a]) / l; TZ[i] = (Z[b] - Z[a]) / l; }
  // curvature: positive bends to the right (heading falls)
  for (let i = 0; i < N; i++) { const a = w(i - 3), b = w(i + 3); K[i] = -wrap(atan2(TX[b], TZ[b]) - atan2(TX[a], TZ[a])) / (6 * st); }
  // a jump: a rise, then a gap that ends a little lower
  const at = {}; for (const [k, v] of Object.entries(D.at)) at[k] = Array.isArray(v) ? v.map(x => floor(x * N)) : floor(v * N);
  let gap = null; if (at.jump) { const a = at.jump, n = 15, g = 17; for (let i = 0; i <= n; i++) Y[w(a + i)] += 2.5 * (i / n) ** 1.6; gap = [a + n + 1, a + n + g]; for (let i = 1; i <= 26; i++) Y[w(a + n + g + i)] += .8 * (1 - step(4, 26, i)); }
  const lerp = (A, k) => { const i = floor(k), f = k - i; return mix(A[w(i)], A[w(i + 1)], f); };
  // a coarse map from place to nearest point of the line
  const C = 40, R0 = 1500, G = Math.ceil(R0 * 2 / C), cell = new Map(), key_ = (a, b) => a * 1000 + b; for (let i = 0; i < N; i += 4) { const k = key_(floor((X[i] + R0) / C), floor((Z[i] + R0) / C)); if (!cell.has(k)) cell.set(k, []); cell.get(k).push(i); } void G;
  const T = { key, name: D.name, D, N, ds: st, L: N * st, X, Z, TX, TZ, K, Y, w, lerp, at, gap, half: D.half, sea: D.sea,
    pose(k, d = 0) { const i = floor(k), f = k - i, a = w(i), b = w(i + 1), tx = mix(TX[a], TX[b], f), tz = mix(TZ[a], TZ[b], f), l = hypot(tx, tz) || 1; return { x: mix(X[a], X[b], f) - tz / l * d, z: mix(Z[a], Z[b], f) + tx / l * d, y: mix(Y[a], Y[b], f), h: atan2(tx, tz), tx: tx / l, tz: tz / l }; },
    locate(x, z, i) { for (let k = 0; k < 40; k++) { const a = w(i), s = (x - X[a]) * TX[a] + (z - Z[a]) * TZ[a]; const m = Math.round(s / st); if (!m) { return { i: s < 0 ? w(a - 1) : a, f: s < 0 ? 1 + s / st : s / st, d: -(x - X[a]) * TZ[a] + (z - Z[a]) * TX[a] }; } i = w(a + clamp(m, -30, 30)); } const a = w(i); return { i: a, f: 0, d: -(x - X[a]) * TZ[a] + (z - Z[a]) * TX[a] }; },
    near(x, z) { let best = 1e9, bi = 0; const cx = floor((x + R0) / C), cz = floor((z + R0) / C); for (let r = 0; r < 40; r++) { for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) { if (max(abs(a), abs(b)) !== r) continue; const l = cell.get(key_(cx + a, cz + b)); if (l) for (const i of l) { const q = (x - X[i]) ** 2 + (z - Z[i]) ** 2; if (q < best) { best = q; bi = i; } } } if (best < 1e9 && sqrt(best) < (r - .5) * C) break; } const o = this.locate(x, z, bi); return o; },
    inside: (i, r) => r && ((r[0] <= r[1] && i >= r[0] && i <= r[1]) || false),
    slopeAt(i, f) { const n = w(i + 1); return gap && i >= gap[0] - 2 && i <= gap[1] ? 0 : (lerp(Y, n + f) - lerp(Y, i + f)) / st; },
    ground(k) { const i = floor(k); return gap && i >= gap[0] - 1 && i < gap[1] ? -50 : lerp(Y, k); },
  };
  // the volcano stands across the bay, straight ahead during the first kilometre
  T.vol = key === 'inferno' ? { x: 0, z: -1050, r: 385 } : { x: 0, z: 0, r: 0 };
  // how wide the water is at each point of the lake
  T.shore = (i, side) => { const u = i / N * PI * 2; return key === 'lake' ? 34 + 26 * (sin(u * 3 + side) + 1) * .5 + 70 * step(.55, 1, sin(u * 2 - 1.2 + (side > 0 ? 0 : 1.4))) + 7 * noise(i * .03, side * 9) : 0; };
  T.height = (x, z, o = T.near(x, z)) => {
    const a = abs(o.d), y = Y[o.i], n = fbm(x * .02, z * .02), nn = fbm(x * .11 + 5, z * .11, 3);
    if (key === 'inferno') {
      if (o.d > 0) { let h = y - .25 - max(0, a - 9.5) * .30 * (.55 + n) + (nn - .45) * min(3.4, max(0, a - 10) * .35); h = max(h, -9 + n * 4); const p = T.head; if (p) { const q = hypot(x - p.x, z - p.z); h = max(h, mix(4.4 + nn, -9, step(26, 74, q))); } const g = tun(o.i); if (lavaAt(o.i) > 0) h = mix(h, min(h, Y[w(gap[0] - 41)] - 2.8), lavaAt(o.i)); return a > 0 && g > 0 ? mix(h, y + 15 + n * 12 - max(0, a - 8) * .5, g) : h; }
      let h = y - .25 + max(0, a - 10) * (.10 + .16 * n) + (nn - .4) * min(4, max(0, a - 10) * .2); h = min(h, 58 + n * 20); h += step(34, 170, a) * max(0, fbm(x * .008 + 3, z * .008, 4) - .32) * 190; const g = tun(o.i); if (lavaAt(o.i) > 0) h = mix(h, Y[w(gap[0] - 41)] - 2.8 + max(0, a - 34) * .12, lavaAt(o.i)); return g > 0 ? mix(h, y + 15 + n * 12 + a * .2, g) : h;
    }
    if (key === 'jungle') { let h = y - .22 + (nn - .4) * min(1.6, max(0, a - 6) * .25) + max(0, a - 9) * (.10 + .30 * n) * (o.d > 0 ? .55 : 1); h = min(h, y + 26); const g = step(5, 1, abs(o.i + o.f - (T.at.bridge[0] + T.at.bridge[1]) / 2) * st / 9 - 1.2); return a < 260 ? mix(h, -9.5 + n * 2 + max(0, abs(o.i - (T.at.bridge[0] + T.at.bridge[1]) / 2) * st - 26) * .55, g * step(300, 60, a)) : h; }
    if (key === 'dhaka') { const k = lakeAt(o.i) * (o.d > 0 ? 1 : 0); return mix(2.72, 2.72 - clamp((a - 19) * .55, 0, 6.2) + clamp((a - 190) * .4, 0, 6.2), k) + (nn - .5) * .1 * step(12, 30, a); }
    if (key === 'japan' || key === 'sera') { const up = (key === 'japan') === (o.d < 0), fl = flatAt(o.i), e = max(0, a - 9 - 22 * fl), g = tun(o.i); let h = y - .28 + (nn - .45) * min(3.2, e * .2); if (up) { h += e * (.22 + .50 * n) * step(0, 22, e); h = min(h, y + 70 + n * 60); if (key === 'sera') h += step(60, 330, a) * max(0, fbm(x * .006 + 3, z * .006, 4) - .30) * 420; } else { h -= e * (.26 + .34 * n); h = max(h, key === 'sera' ? -9 + n * 4 : -7 + n * 9 + step(170, 420, a) * n * 60); } return g > 0 ? mix(h, y + 14 + n * 12 + (up ? a * .25 : -max(0, a - 9) * .5), g) : h; }
    const s = T.shore(o.i, o.d > 0 ? 1 : -1), q = a - s; return q < 0 ? max(-11, q * .17 * (.6 + n)) + (nn - .5) * min(1.8, -q * .12) : min(q * .16, 5) + max(0, q - 16) * (.16 + .55 * n) * (hypot(x, z) > 560 ? 1.3 : .55) * step(170, 40, max(0, q - 160)) + (nn - .4) * min(3, q * .2);
  };
  // how much of a stretch one is in: 0 outside, 1 inside, soft at the ends
  T.in = (k, i, soft = 12) => { const r = at[k]; return r ? step(r[0] - soft, r[0] + soft, i) * step(r[1] + soft, r[1] - soft, i) : 0; };
  const lakeAt = i => T.in('lake', i, 14), flatAt = i => max(T.in('town', i), T.in('town2', i));
  const tun = i => { const r = T.at.tunnel; return r ? step(r[0] - 1, r[0] + 3, i) * step(r[1] + 1, r[1] - 3, i) : 0; }, lavaAt = i => { const g = gap; return g ? step(g[0] - 40, g[0] - 26, i) * step(g[1] + 40, g[1] + 24, i) : 0; };
  T.wall = i => { const b = at.bridge; return b ? mix(D.wall[0], 3.75, step(b[0] - 9, b[0] - 1, i) * step(b[1] + 9, b[1] + 1, i)) : D.wall[0]; }; T.tun = tun; T.lavaAt = lavaAt; if (at.light) { const p = T.pose(at.light, 92); T.head = { x: p.x, z: p.z }; }
  return T;
}
