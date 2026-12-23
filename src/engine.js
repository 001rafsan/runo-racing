// RUNO Grand Prix (গাড়ির রেস): a gear-and-dice race round a circuit. Pure rules: no screen, no network.
// Each turn: shift (up one, stay, down one, or down two for one tyre point), then roll one die: your gear decides how far
// that roll takes you. Every corner has a speed limit; drive through it faster and you lose a tyre point for every space
// too fast. Run out of tyres and you spin: you stop at the corner entry in first gear. Each space holds two cars.
// Cross the line after the last lap; the round is played out so everyone has the same turns, and the furthest past the line wins.
export function seeded(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export const GEARS = [null, [1, 3], [3, 5], [5, 8], [7, 11], [10, 14]];
export const T = 44;
// corner zones on the 44-space loop: first space, last space, speed limit
export const CORNERS = [{ a: 8, b: 10, lim: 6 }, { a: 19, b: 21, lim: 8 }, { a: 30, b: 32, lim: 5 }, { a: 39, b: 41, lim: 7 }];
export const RULES = { classic: { laps: 2, tyres: 6 }, quick: { laps: 1, tyres: 4 } };
export const dist = (g, d) => { const [lo, hi] = GEARS[g]; return lo + Math.floor((d - 1) * (hi - lo + 1) / 6); };
export const cornerAt = s => CORNERS.findIndex(c => s >= c.a && s <= c.b);

export class Game {
  constructor({ n = 2, rnd = Math.random, rules = 'classic' } = {}) {
    n = Math.max(2, Math.min(4, n | 0)); const R = RULES[rules] || RULES.classic;
    Object.assign(this, { n, rnd, rules, laps: R.laps, maxTyre: R.tyres, goal: R.laps * T, round: 1, over: false, winner: -1, winners: [], gained: 0, prize: 0, phase: 'drive', die: 0, last: null });
    // everyone starts side by side on the line; who drives first is drawn at random
    const order = [...Array(n).keys()].sort(() => rnd() - .5);
    this.pos = Array(n); this.lane = Array(n); order.forEach((p, k) => { this.pos[p] = 0; this.lane[p] = k % 2; });
    this.gear = Array(n).fill(1); this.tyre = Array(n).fill(R.tyres); this.spins = Array(n).fill(0); this.home = Array(n).fill(false);
    this.turn = order[0]; this.first = this.turn;
  }
  space(x) { return ((x % T) + T) % T; }
  lap(p) { return Math.min(this.laps, Math.max(1, Math.floor(this.pos[p] / T) + 1)); }
  shifts(p) { const g = this.gear[p], out = []; for (const d of [1, 0, -1, -2]) { const ng = g + d; if (ng < 1 || ng > 5) continue; if (d === -2 && this.tyre[p] < 1) continue; out.push(ng); } return out; }
  full(x, p) { return [...Array(this.n).keys()].filter(q => q !== p && !this.home[q] && this.pos[q] === x).length >= 2; }
  // what a move of v spaces would do: where it ends, which corners it crosses too fast, the tyre cost
  drive(p, v) {
    const from = this.pos[p]; let to = from + v, over = [];
    for (let x = from + 1; x <= from + v; x++) { const c = cornerAt(this.space(x)); if (x >= 1 && c >= 0 && v > CORNERS[c].lim && !over.some(o => o.c === c && o.lap === Math.floor(x / T))) over.push({ c, lap: Math.floor(x / T), x, cost: v - CORNERS[c].lim }); }
    while (to > from && this.full(to, p)) to--;
    return { to, over, cost: over.reduce((s, o) => s + o.cost, 0) };
  }
  moves() { if (this.over) return []; return this.shifts(this.turn).map(g => ({ t: 'gear', g })); }
  act(p, a) {
    if (this.over || p !== this.turn || !a || a.t !== 'gear' || !this.shifts(p).includes(a.g)) return false;
    const g0 = this.gear[p]; if (a.g === g0 - 2) this.tyre[p]--; this.gear[p] = a.g;
    const d = 1 + Math.floor(this.rnd() * 6); this.die = d; const v = dist(a.g, d), m = this.drive(p, v);
    const res = { t: 'gear', g0, g: a.g, die: d, v, from: this.pos[p], brake: a.g === g0 - 2 };
    let to = m.to;
    if (m.cost) { if (m.cost > this.tyre[p]) { const o = m.over.find(o => true); let x = o.x; while (x > this.pos[p] && cornerAt(this.space(x - 1)) === o.c) x--; to = Math.max(this.pos[p], x); while (to > this.pos[p] && this.full(to, p)) to--; this.tyre[p] = 0; this.gear[p] = 1; this.spins[p]++; res.spin = true; }
      else { this.tyre[p] -= m.cost; res.cost = m.cost; } }
    res.to = to; this.pos[p] = to; this.lane[p] = [...Array(this.n).keys()].some(q => q !== p && this.pos[q] === to && this.lane[q] === 0) ? 1 : 0; res.lane = this.lane[p];
    this.last = { p, ...res };
    if (this.pos[p] >= this.goal) { this.home[p] = true; res.home = true; }
    this.pass(res); return res;
  }
  pass(res) {
    let q = this.turn;
    for (let i = 0; i < this.n; i++) { q = (q + 1) % this.n; if (q === this.first) { this.round++; if (this.home.some(Boolean)) { const hs = [...Array(this.n).keys()].filter(p => this.home[p]), top = Math.max(...hs.map(p => this.pos[p] * 10 + this.tyre[p])); this.finish(hs.filter(p => this.pos[p] * 10 + this.tyre[p] === top)); res.end = true; return; } }
      if (!this.home[q]) break; }
    this.turn = q;
  }
  place(p) { return 1 + [...Array(this.n).keys()].filter(q => this.pos[q] > this.pos[p]).length; }
  finish(w) { this.phase = 'over'; this.over = true; this.winners = w; this.winner = w[0]; this.turn = this.winner; this.gained = 30 + this.tyre[this.winner] * 3; this.prize = this.gained; }
  snapshot() { const { rnd, ...s } = this; return JSON.parse(JSON.stringify(s)); }
  static fromSnapshot(s, rnd = Math.random) { const g = Object.create(Game.prototype); Object.assign(g, JSON.parse(JSON.stringify(s)), { rnd }); return g; }
}
export const viewFor = g => g.snapshot();
export const adopt = s => Game.fromSnapshot(s);
export function legal(g, p) { return g.over || p !== g.turn ? [] : g.moves(); }
// how a gear choice could go: average spaces, chance of tyre wear, chance of a spin
export function odds(g, p, ng) {
  let sum = 0, wear = 0, spin = 0; const t = g.tyre[p] - (ng === g.gear[p] - 2 ? 1 : 0);
  for (let d = 1; d <= 6; d++) { const m = g.drive(p, dist(ng, d)); if (m.cost > t) spin++; else { sum += m.to - g.pos[p]; if (m.cost) wear++; } }
  return { avg: sum / 6, wear: wear / 6, spin: spin / 6 };
}
// bots: expected spaces, tyres are worth more when few are left, a spin is a disaster, and look at the next corner
export function think(g, rnd = Math.random) {
  if (g.over) return null; const p = g.turn; let best = null, s = -Infinity;
  for (const ng of g.shifts(p)) { let v = 0; const t = g.tyre[p] - (ng === g.gear[p] - 2 ? 1 : 0), keep = 1.2 + (g.maxTyre - t) * .35;
    for (let d = 1; d <= 6; d++) { const m = g.drive(p, dist(ng, d)); if (m.cost > t) v -= 6; else { v += m.to - g.pos[p] - m.cost * keep;
      // ending close before a slow corner in a high gear is risky for next turn
      const ahead = (() => { for (let k = 1; k <= 12; k++) { const c = cornerAt(g.space(m.to + k)); if (c >= 0) return { k, lim: CORNERS[c].lim }; } return null; })();
      if (ahead && GEARS[Math.max(1, ng - 2)][0] > ahead.lim && ahead.k <= GEARS[Math.max(1, ng - 2)][1]) v -= 1.2; } }
    v = v / 6 - (ng === g.gear[p] - 2 ? .6 : 0) + rnd() * .2; if (v > s) { s = v; best = { t: 'gear', g: ng }; } }
  return best;
}
export function applyMove(g, p, a) { if (!a || a.t !== 'gear') return false; return g.act(p, a); }
export function sanitize(m) { if (String(m?.t) !== 'gear') return null; return { t: 'gear', g: Math.max(1, Math.min(5, m.g | 0)) }; }
export function waitFor(g, a, res) { return 1600; }
export const GAME = { id: 'racing', min: 2, max: 4, modes: [2, 3, 4], mode: 2 };
export const VARIANTS = ['classic', 'quick'];
export const create = ({ n, rnd, rules }) => new Game({ n, rnd, rules });
