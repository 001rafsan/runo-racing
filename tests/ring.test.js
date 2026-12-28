// The four big roads: every circuit closes on itself, keeps its distance from its own other side, is never too steep or too
// tight, and a computer driver gets round it, on the road, in a sensible time. One process for each road.
import { spawnSync } from 'node:child_process';
import A from 'node:assert';
const id = process.argv[2];
if (!id) { for (const k of ['dhaka', 'japan', 'sylhet', 'sera']) { const r = spawnSync(process.execPath, [process.argv[1], k], { encoding: 'utf8' }); process.stdout.write(r.stdout); A.equal(r.status, 0, k + '\n' + r.stderr.slice(-1500)); } process.exit(0); }
if (id !== 'sera') globalThis.riderMap = id;
const R = await import('../src/rr/route.js'), { track } = await import('../src/rr/track.js'), { Rival } = await import('../src/wdrive.js');
const { abs, max, min, hypot } = Math; let grade = 0, bend = 0;
const T = id === 'sera' ? track({ name: 'x', from: 15900, length: 8400, at: {} }) : track({ name: 'x', at: {} });
if (T.loop) {
  const L = R.land.loop, a = R.roadPoint(0), b = R.roadPoint(L), P = []; A.ok(a.distanceTo(b) < .01, 'the lap does not close'); for (let s = 0; s < L; s += 10) { const q = R.roadPoint(s); P.push([q.x, q.z]); grade = max(grade, abs(R.grade(s))); bend = max(bend, abs(R.curve(s))); }
  let near = 1e9; for (let i = 0; i < P.length; i++) for (let j = i + 120; j < min(P.length, i + P.length - 120); j++) near = min(near, hypot(P[i][0] - P[j][0], P[i][1] - P[j][1])); A.ok(near > 600, 'two parts of the road are close: ' + near); A.ok(grade < .08 && bend < .009, 'grade ' + grade + ' bend ' + bend);
}
const kind = { sylhet: 'jungle' }[id] || id, f = new Rival(T, kind, { pace: 1 }); f.rig.lap = 0; f.put(20, 0); const far = { s: -1e4, d: 0, v: 0 }; let t = 0, out = 0; const goal = T.loop ? T.L * 2 : 8000, at = () => T.loop ? f.rig.lap * T.L + f.rig.s : f.rig.s;
while (at() < goal && t < 400) { f.step(1 / 60, far, 0); t += 1 / 60; if (abs(f.rig.d) > T.half + 1) out += 1 / 60; A.ok(Number.isFinite(f.rig.x + f.rig.z + f.rig.y)); }
A.ok(t < 330 && t > 90, `${id}: ${t} s`); A.ok(out < 3, 'off the road for ' + out + ' s'); console.log(`${id}: ok, ${goal} m in ${t.toFixed(0)} s`);
