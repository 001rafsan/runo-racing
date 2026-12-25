// Opens a drive. The four worlds are separate pieces, so the menu stays light: three wild ones (wild.js) and the formula
// race (race.js). The film in the menu's window goes on while the world is built, then the game fades in over it.
const WORLD = { 5: 'inferno', 6: 'jungle', 7: 'lake', 8: 'formula' }, menu = import.meta.glob('./menu/*', { query: '?url', import: 'default', eager: true }), pic = f => menu['./menu/' + f];
export const modes = [5, 6, 7, 8];
export const show = {
  home: 'গ্যারেজ', label: 'গাড়ি:', level: 'স্তর',
  list: Object.fromEntries([[5, 'সুপারকার'], [6, 'র‍্যালি কার'], [7, 'স্পিড বোট'], [8, 'ফর্মুলা কার']].map(([m, name]) => [m, { name, img: pic(WORLD[m] + '.webp'), film: pic(WORLD[m] + '.mp4') }])),
  cars: Object.keys(menu).filter(k => /\/car\d/.test(k)).sort().map(k => menu[k]),
};
const open = {}, load = f => open[f] ??= (f ? import('./race.js') : import('./wild.js')).catch(e => { delete open[f]; throw e; });
const formula = m => WORLD[m] === 'formula' ? 1 : 0;
// the files of the chosen world come while the player looks at the menu; the others when they are chosen
const FILES = { inferno: ['super.glb', 'flora.webp', 'wrock.webp', 'wsoil.webp', 'wbark.webp', 'asphalt.jpg', 'sky_inferno.webp'], jungle: ['flora.webp', 'wrock.webp', 'wsoil.webp', 'wbark.webp', 'wmud.webp', 'sky_jungle.webp'], lake: ['flora.webp', 'wrock.webp', 'wsoil.webp', 'wbark.webp', 'sky_lake.webp'], formula: ['asphalt.jpg', 'asphalt_n.jpg', 'grass.jpg', 'gravel.jpg', 'gravel_n.jpg', 'sky.jpg', 'trees.webp', 'crowd.webp', 'env.hdr'] };
const files = import.meta.glob('./real/*', { query: '?url', import: 'default', eager: true });
export const early = m => { for (const f of FILES[WORLD[m]] || []) fetch(files['./real/' + f], { priority: 'low' }).then(r => r.blob()).catch(() => {}); };
export const preload = m => load(formula(m)).then(k => k.warm(WORLD[m])).catch(() => {});
export function start(o) {
  let live = true, game = null; const f = formula(o.mode), easy = o.rules !== 'quick', S = o.show;
  const hooks = { key: WORLD[o.mode], alive: () => live, progress: v => { if (live) S?.wait(v); }, ready: () => { if (live) S?.leave(); } };
  S?.wait(.02);
  // one breath first, so the window's last step is on screen before the heavy work starts
  new Promise(r => setTimeout(r, 60)).then(() => load(f)).then(k => { if (!live) return null; return f ? k.race({ ...o, mode: easy ? 2 : 4, rules: 'classic' }, hooks) : k.wild(o, hooks); }).then(g => { if (live) game = g; else g?.stop(); }).catch(e => { console.error(e); if (live) { o.note?.('রাস্তা খোলা গেল না। ইন্টারনেট দেখে আবার চেষ্টা করো।'); setTimeout(() => { if (live) o.back(); }, 1800); } });
  return { stop() { live = false; game?.stop(); game = null; } };
}
