// The menu's window for a 3D game: a picture and a short film of the real game play behind the portal. When the player
// goes in, the film fills the screen while the game is being built, and the game then fades in over it.
export function createShow(D) {
  const el = document.createElement('div'); el.id = 'show'; el.setAttribute('aria-hidden', 'true');
  el.innerHTML = '<div class="pic"><img alt="" decoding="async"><video muted loop playsinline disablepictureinpicture></video></div><i class="bar"></i>';
  document.getElementById('intro').before(el);
  const pic = el.firstChild, img = pic.children[0], film = pic.children[1], bar = el.children[1]; film.muted = true;
  const still = navigator.connection?.saveData || matchMedia('(prefers-reduced-motion:reduce)').matches;
  let on = true, now = null, last = '', timer = 0, first; const ready = new Promise(r => { first = r; setTimeout(r, 5000); });
  film.addEventListener('playing', () => pic.classList.add('live')); const play = () => { if (!still && on) film.play().catch(() => {}); };
  const cars = D.cars.map(() => null), soft = (i, w, h) => { const k = document.createElement('canvas'), q = .42; k.width = w * q; k.height = h * q; const g = k.getContext('2d'); g.filter = 'blur(4px)'; g.drawImage(i, 6, 6, k.width - 12, k.height - 12); return k; };
  return {
    ready, cars, get on() { return on; }, info: m => D.list[m],
    set(m) { if (m === now) return; now = m; const S = D.list[m]; img.onload = img.onerror = first; img.src = S.img; pic.classList.remove('live'); film.pause(); if (!still) { film.poster = ''; film.src = S.film; play(); } },
    // the flying cars come one by one after the first picture
    async load() { await ready; for (let i = 0; i < D.cars.length; i++) await new Promise(r => { const p = new Image(); p.onload = () => { const w = p.naturalWidth, h = p.naturalHeight; cars[i] = { cut: p, soft: soft(p, w, h), r: h / w }; setTimeout(r, 30); }; p.onerror = r; p.src = D.cars[i]; }); },
    box(x, y, w, h) { const k = `${x | 0},${y | 0},${w | 0},${h | 0}`; if (k === last) return; last = k; const s = pic.style; s.left = x + 'px'; s.top = y + 'px'; s.width = w + 'px'; s.height = h + 'px'; },
    open() { clearTimeout(timer); on = true; el.hidden = false; el.classList.remove('gone', 'wait'); play(); },
    close() { clearTimeout(timer); on = false; el.hidden = true; film.pause(); },
    // the game is being built: a thin line shows how far it is
    wait(v) { el.classList.add('wait'); bar.style.setProperty('--v', v); },
    leave() { el.classList.remove('wait'); el.classList.add('gone'); timer = setTimeout(() => this.close(), 750); },
  };
}
