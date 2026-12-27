// Small moving things over a game's menu picture. Each motif makes a painter: (g, W, H, dt, state) => {}
const R = Math.random, PI = Math.PI;
const flock = (n, make, draw) => () => { let L = null; return (g, W, H, dt, s) => { L ??= Array.from({ length: matchMedia('(pointer: coarse)').matches ? Math.ceil(n * .5) : n }, () => make({}, W, H, true)); const a = g.globalAlpha; for (const p of L) { p.t += dt; draw(g, p, dt, W, H, s, a); if (p.out) { p.out = false; make(p, W, H, false); } } g.globalAlpha = a; }; };
export const motifs = {
  // racing: thin streaks of light rushing past and a few sparks
  speed: flock(26, (p, W, H, first) => Object.assign(p, { t: 0, a: R() * PI * 2, r: first ? R() : .12 + R() * .2, v: .35 + R() * .9, w: .6 + R() * 1.4, hot: R() < .35 }), (g, p, dt, W, H, s, a) => {
    p.r += dt * p.v * (.35 + s.rush * 3) * (.3 + p.r); if (p.r > 1.3) { p.out = true; return; } const cx = W * .66 + s.x * 2, cy = H * .5 - s.y * 2, R_ = Math.hypot(W, H) * .6, x = Math.cos(p.a), y = Math.sin(p.a) * .8, r1 = p.r * R_, r0 = r1 * (1 - .05 - s.rush * .16); if (p.r < .3) return;
    g.globalAlpha = a * Math.min(1, (p.r - .3) * 2) * (.10 + s.rush * .45); g.strokeStyle = p.hot ? s.a : '#fff'; g.lineWidth = p.w * (1 + p.r); g.beginPath(); g.moveTo(cx + x * r0, cy + y * r0); g.lineTo(cx + x * r1, cy + y * r1); g.stroke();
  }),
};
