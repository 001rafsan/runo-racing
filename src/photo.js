// Photo mode: the race stands still, the camera walks round the car, and the picture is saved in 8K, 4K or QHD.
// Every kind of world brings its own way of drawing and saving:
//   can() may it open now, open() / close() stop and go on, place(out, right, up, ahead) a point beside the car,
//   draw(camera, soft) a new picture, refine() a finer one while nothing moves (true when done), save(side, tell) -> { blob, w, h }
import { Vector3 } from 'three';
import { turned, bn } from './act.js';
const { sin, cos, min, max, hypot, PI, round } = Math, clamp = (v, a, b) => min(b, max(a, v));
export const SIZES = [['8K', 7680], ['4K', 3840], ['QHD', 2560]];
const CSS = `
#act .a-cam { position: absolute; top: 82px; right: 19px; width: 48px; height: 48px; border-radius: 50%; border: 0; background: #0a0c12a6; box-shadow: inset 0 0 0 2px #ffffff3d; color: #fff; display: grid; place-items: center; cursor: pointer; z-index: 3; padding: 0; } #act .a-cam svg { width: 24px; fill: none; stroke: currentColor; stroke-width: 2; stroke-linejoin: round; }
#act.shoot > :not(canvas.view):not(.a-ph) { visibility: hidden !important; } #act.shoot .a-end * { visibility: hidden !important; }
.a-ph { position: absolute; inset: 0; z-index: 6; touch-action: none; cursor: grab; } .a-ph:active { cursor: grabbing; }
.a-ph p { position: absolute; left: 0; right: 0; top: 18px; margin: 0 auto; width: max-content; max-width: calc(var(--w) * .8); padding: 7px 16px; border-radius: 999px; background: #0a0c12b8; color: #fff; font: 500 15px/1.4 "Anek Bangla","Hind Siliguri",sans-serif; text-align: center; pointer-events: none; }
.a-ph div { position: absolute; left: 0; right: 0; bottom: 18px; margin: 0 auto; width: max-content; max-width: calc(var(--w) * .96); display: flex; gap: 8px; cursor: default; } .a-ph button { min-height: 46px; padding: 0 18px; border: 0; border-radius: 999px; background: #0a0c12cc; box-shadow: inset 0 0 0 1px #ffffff40; color: #fff; font: 600 16px/1 "Anek Bangla","Hind Siliguri",sans-serif; white-space: nowrap; cursor: pointer; } .a-ph button.main { background: #fff; color: #111; } .a-ph button:focus-visible, #act .a-cam:focus-visible { outline: 3px solid #ff8a1e; outline-offset: 2px; } .a-ph.busy button { opacity: .55; pointer-events: none; } .a-ph.busy button.main { opacity: 1; }
@media (max-width: 480px), (max-height: 480px) { .a-ph button { padding: 0 13px; font-size: 14.5px; } .a-ph p { font-size: 13.5px; top: 12px; } .a-ph div { bottom: 12px; } }`;
export function photoMode(A, W) {
  if (!document.getElementById('photo-css')) document.head.append(Object.assign(document.createElement('style'), { id: 'photo-css', textContent: CSS }));
  const el = A.el, btn = Object.assign(document.createElement('button'), { className: 'a-cam', type: 'button', title: 'ফটো মোড (F)', innerHTML: '<svg viewBox="0 0 24 24"><path d="M9 5h6l1.6 2.6H20a1.5 1.5 0 0 1 1.5 1.5v8.4A1.5 1.5 0 0 1 20 19H4a1.5 1.5 0 0 1-1.5-1.5V9.1A1.5 1.5 0 0 1 4 7.6h3.4z"/><circle cx="12" cy="13" r="3.6"/></svg>' }); btn.setAttribute('aria-label', 'ফটো মোড'); el.append(btn);
  const eye = new Vector3(), aim = new Vector3(), big = matchMedia('(hover: none), (pointer: coarse)').matches ? 1 : 0; let ui = null, raf = 0, dirty = false, fine = true, busy = false, size = big, soft = 0, v = null; const pts = new Map();
  const pose = () => { camera(cam0); return { p: eye, l: aim, f: cam0.fov }; }, cam0 = { aspect: 1.6, position: new Vector3(), up: new Vector3(), lookAt() {} };
  const camera = c => { const r = v.r * cos(v.p); W.place(eye, sin(v.a) * r, .55 + v.r * sin(v.p), -cos(v.a) * r); W.keep?.(eye); W.place(aim, 0, .62, 0); c.near = .1; c.up.set(0, 1, 0); c.position.copy(eye); c.lookAt(aim); c.fov = clamp(v.f * max(1, 1.3 / c.aspect), 14, 80); };
  const loop = () => { raf = requestAnimationFrame(loop); if (busy) return; if (dirty) { dirty = false; fine = false; W.draw(camera, soft, pose); } else if (!fine) fine = W.refine?.() ?? true; };
  const names = () => { const b = ui.querySelectorAll('button'); b[1].textContent = SIZES[size][0]; if (W.lens) b[2].textContent = ['পুরোটা স্পষ্ট', 'পেছনটা ঝাপসা', 'অনেক ঝাপসা'][soft]; }, say = t => { ui.querySelector('p').textContent = t; };
  async function save() {
    if (busy) return; busy = true; ui.classList.add('busy'); const b = ui.querySelector('button.main'); b.textContent = 'তোলা হচ্ছে…'; await new Promise(r => setTimeout(r, 60));
    let got = null; for (let i = size; i < SIZES.length && !got && ui; i++) try { got = await W.save(SIZES[i][1], k => { b.textContent = `${SIZES[i][0]} · ${bn(round(k * 100))}%`; }); if (got) got.name = SIZES[i][0]; } catch (e) { console.warn('photo', SIZES[i][0], e); }
    if (!ui) return; busy = false; ui.classList.remove('busy'); b.textContent = 'ছবি সেভ'; dirty = true;
    if (!got) return say('ছবি তোলা গেল না, আবার চেষ্টা করো'); const a = document.createElement('a'); a.href = URL.createObjectURL(got.blob); a.download = `RUNO Racing - ${got.name} ${got.w}x${got.h} - ${Date.now()}.jpg`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 8000);
    say(`সেভ হয়েছে: ${got.name}, ${bn(got.w)} × ${bn(got.h)}` + (got.name !== SIZES[size][0] ? ' (এই ডিভাইসে এর বড় ধরে না)' : ''));
  }
  const key = e => { if (!ui) return; const k = e.key.toLowerCase(); e.stopImmediatePropagation(); if (['escape', 'f'].includes(k)) close(); else if (k === 'enter' && e.target.tagName !== 'BUTTON') save(); else if (k === 'h') { size = (size + 1) % SIZES.length; names(); } else if (k.startsWith('arrow')) { e.preventDefault(); if (k === 'arrowleft') v.a -= .08; if (k === 'arrowright') v.a += .08; if (k === 'arrowup') v.p = clamp(v.p + .04, -.06, 1.3); if (k === 'arrowdown') v.p = clamp(v.p - .04, -.06, 1.3); dirty = true; } };
  function open() {
    if (ui || !W.can()) return; W.open(); v = { a: 2.5, p: .10, r: 6.4, f: 38 }; soft = 0; el.classList.add('shoot'); ui = document.createElement('div'); ui.className = 'a-ph';
    ui.innerHTML = `<p>টেনে ক্যামেরা ঘোরাও, ${big ? 'দুই আঙুলে' : 'স্ক্রলে'} কাছে-দূরে করো</p><div><button type="button" class="main">ছবি সেভ</button><button type="button" title="ছবির মাপ (H)"></button>${W.lens ? '<button type="button"></button>' : ''}<button type="button">ফিরে যাও</button></div>`; el.append(ui);
    const b = [...ui.querySelectorAll('button')]; b[0].onclick = save; b[1].onclick = () => { size = (size + 1) % SIZES.length; names(); }; if (W.lens) b[2].onclick = () => { soft = (soft + 1) % 3; names(); dirty = true; }; b.at(-1).onclick = close; names();
    ui.onpointerdown = e => { if (e.target !== ui) return; pts.set(e.pointerId, [e.clientX, e.clientY]); ui.setPointerCapture(e.pointerId); }; ui.onpointerup = ui.onpointercancel = e => pts.delete(e.pointerId);
    ui.onpointermove = e => { const q = pts.get(e.pointerId); if (!q || busy) return; let dx = e.clientX - q[0], dy = e.clientY - q[1]; if (turned()) [dx, dy] = [dy, -dx]; if (pts.size === 2) { const o = [...pts].find(x => x[0] !== e.pointerId)[1], was = hypot(q[0] - o[0], q[1] - o[1]), now = hypot(e.clientX - o[0], e.clientY - o[1]); zoom(was / max(20, now)); } else { v.a -= dx * .006; v.p = clamp(v.p + dy * .005, -.06, 1.3); } q[0] = e.clientX; q[1] = e.clientY; dirty = true; };
    ui.onwheel = e => { e.preventDefault(); if (!busy) zoom(e.deltaY > 0 ? 1.08 : .926); }; addEventListener('keydown', key, true); dirty = true; raf = requestAnimationFrame(loop);
  }
  const zoom = k => { const r = v.r * k; v.r = clamp(r, 3.1, 16); if (r < 3.1 || v.f < 38) v.f = clamp(v.f * k, 16, 38); dirty = true; };
  function close(quiet) { if (!ui || busy && quiet !== true) return; cancelAnimationFrame(raf); removeEventListener('keydown', key, true); pts.clear(); ui.remove(); ui = null; busy = false; el.classList.remove('shoot'); if (quiet !== true) W.close(); }
  btn.onclick = open; return { open, stop: () => close(true), get on() { return !!ui; }, get view() { return v; }, touch() { dirty = true; } };
}
// Did the canvas and the graphics card really take this size?
export function held(gl, canvas, w, h) { if (gl.isContextLost()) return false; let oom = false; for (let i = 0; i < 8; i++) { const e = gl.getError(); if (!e) break; if (e === gl.OUT_OF_MEMORY) oom = true; } return !oom && canvas.width === w && canvas.height === h && gl.drawingBufferWidth === w && gl.drawingBufferHeight === h; }
export const frameOf = (canvas, side) => { const w = canvas.clientWidth, h = canvas.clientHeight, k = side / max(w, h); return [round(w * k), round(h * k)]; };
export const jpeg = canvas => new Promise((ok, no) => canvas.toBlob(b => b ? ok(b) : no(Error('empty picture')), 'image/jpeg', .95));
// the picture quality chosen in the settings: '' as before, 'ultra' everything the engine has
export const GFX = 'runo-racing-gfx', ultra = () => { try { return localStorage.getItem(GFX) === 'ultra'; } catch { return false; } };
