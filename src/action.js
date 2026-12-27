// Opens a drive. The four worlds are separate pieces, so the menu stays light: three wild ones (wild.js) and the formula
// race (race.js). The film in the menu's window goes on while the world is built, then the game fades in over it.
const WORLD = { 5: 'inferno', 6: 'jungle', 7: 'lake', 8: 'formula', 9: 'dhaka', 10: 'japan', 11: 'sera' }, menu = import.meta.glob('./menu/*', { query: '?url', import: 'default', eager: true }), pic = f => menu['./menu/' + f];
import { WORLDS } from './meta.js';
export const modes = WORLDS.map(w => w.n);
export const show = {
  home: 'গ্যারেজ', label: 'গাড়ি:', level: 'স্তর',
  list: Object.fromEntries(WORLDS.map(({ n: m, ride: name }) => [m, { name, img: pic(WORLD[m] + '.webp'), film: pic(WORLD[m] + '.mp4') }])),
  cars: Object.keys(menu).filter(k => /\/car\d/.test(k)).sort().map(k => menu[k]),
};
const code = {}, load = f => code[f] ??= (f ? import('./race.js') : import('./wild.js')).catch(e => { delete code[f]; throw e; });
const formula = m => WORLD[m] === 'formula' ? 1 : 0;
// the files of the chosen world come while the player looks at the menu; the others when they are chosen
const pc = !matchMedia('(hover: none), (pointer: coarse)').matches, HD = ['wrock.webp', 'wsoil.webp', 'wmud.webp', 'flora.webp'], best = f => pc && HD.includes(f) ? f.replace('.webp', f[0] === 'f' ? '4.webp' : '2.webp') : f;
const FILES = { inferno: ['super.glb', 'flora.webp', 'wrock.webp', 'wsoil.webp', 'wbark.webp', 'asphalt.jpg', 'sky_inferno.webp'], jungle: ['flora.webp', 'wrock.webp', 'wsoil.webp', 'wbark.webp', 'wmud.webp', 'sky_jungle.webp'], lake: ['flora.webp', 'wrock.webp', 'wsoil.webp', 'wbark.webp', 'sky_lake.webp'], dhaka: ['super.glb', 'flora.webp', 'wrock.webp', 'wsoil.webp', 'wbark.webp', 'asphalt.jpg', 'wconc.webp', 'crowd.webp', 'sky_dhaka.webp', 'sky_dhaka2.webp', 'sky_dhaka3.webp'], japan: ['super.glb', 'flora.webp', 'wrock.webp', 'wsoil.webp', 'wbark.webp', 'asphalt.jpg', 'wplast.webp', 'wtile.webp', 'wjwall.webp', 'crowd.webp', 'sky_japan.webp', 'sky_japan2.webp', 'sky_japan3.webp'], sera: ['super.glb', 'flora.webp', 'wrock.webp', 'wsoil.webp', 'wbark.webp', 'asphalt.jpg', 'wplast.webp', 'wclay.webp', 'wstone.webp', 'crowd.webp', 'sky_sera.webp', 'sky_sera2.webp'], formula: ['asphalt.jpg', 'asphalt_n.jpg', 'grass.jpg', 'gravel.jpg', 'gravel_n.jpg', 'sky.jpg', 'trees.webp', 'crowd.webp', 'env.hdr'] };
const files = import.meta.glob('./real/*', { query: '?url', import: 'default', eager: true });
export const early = m => { for (const f of [...(FILES[WORLD[m]] || []), ...(pc && +m !== 8 ? ['near.bin', 'near.webp', 'near_n.webp'] : [])]) fetch(files['./real/' + best(f)], { priority: 'low' }).then(r => r.blob()).catch(() => {}); };
// The chosen world is built in small steps behind the menu and then waits, asleep. One click, and it is simply there.
// Phones with little memory only get the files early.
const small = matchMedia('(hover: none), (pointer: coarse)').matches && (navigator.deviceMemory || 4) < 6 || navigator.deviceMemory < 4;
let slot = null; const name = o => o.mode + (formula(o.mode) ? '|' + o.rules + o.char + o.name : '');
// while the menu is open the finished world runs behind it, with the chosen car
let window_ = null; const wake = () => { if (inside || !window_?.on || document.body.classList.contains('login-on')) return; if (slot?.game?.attract?.(true)) window_.awake(true); }, rest = () => { if (!inside) slot?.game?.attract?.(false); };
export const car = c => slot?.game?.dress?.(c);
function drop() { const s = slot; slot = null; if (s) { s.live = false; s.game?.stop(); s.game = null; } }
function build(o) {
  if (o.show && !window_) { window_ = o.show; window_.hook = v => v ? wake() : rest(); }
  const k = name(o); if (slot?.k === k) return slot; drop(); const s = slot = { k, live: true, hurry: false, v: 0, on: null, game: null }, f = formula(o.mode);
  const hooks = { key: WORLD[o.mode], park: true, alive: () => s.live, hurry: () => s.hurry, progress: v => { s.v = v; s.on?.(v); } };
  s.job = load(f).then(g => s.live ? f ? g.race({ ...o, mode: o.rules !== 'quick' ? 2 : 4, rules: 'classic' }, hooks) : g.wild(o, hooks) : null).then(g => { if (!s.live) { g?.stop(); return null; } s.game = g; setTimeout(wake, 30); return g; }); s.job.catch(() => { if (slot === s) slot = null; }); return s;
}
let inside = false; if (import.meta.env.DEV) globalThis.slot_ = () => slot;
export const preload = (m, o) => { if (inside) return; if (small || !o) load(formula(m)).then(k => k.warm(WORLD[m])).catch(() => {}); else if (build(o).game) wake(); };
// the click: the world wakes up while the window is still opening
export function open(o) { const s = build(o); inside = s.hurry = true; if (s.game) { s.in = true; s.game.enter(o); } }
export function start(o) {
  let live = true; const s = build(o), S = o.show; inside = s.hurry = true;
  const go = g => { if (!live || !g) return; if (!s.in) { s.in = true; g.enter(o); } g.begin(); S?.leave(); };
  if (s.game) go(s.game); else { s.on = v => { if (live) S?.wait(v); }; S?.wait(Math.max(.02, s.v)); s.job.then(go).catch(e => { console.error(e); if (live) { o.note?.('রাস্তা খোলা গেল না। ইন্টারনেট দেখে আবার চেষ্টা করো।'); setTimeout(() => { if (live) o.back(); }, 1800); } }); }
  return { stop() { live = inside = false; s.on = null; s.in = false; s.hurry = false; if (s.game?.leave && !small) s.game.leave(); else { drop(); if (!small) setTimeout(() => { if (!inside && !slot) build(o); }, 2600); } } };
}
