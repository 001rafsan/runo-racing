// What RUNO Grand Prix shows: lap, place, gear and tyres, the next corner's limit, and one button per gear with its odds
import { GEARS, CORNERS, T, odds, cornerAt } from './engine.js';
import { COL } from './board.js';
const bn = n => String(n).replace(/\d/g, d => '০১২৩৪৫৬৭৮৯'[d]), CN = ['লাল', 'নীল', 'সবুজ', 'হলুদ'];
const pct = x => bn(Math.round(x * 100)) + '%';
function nextCorner(G, p) { for (let k = 1; k <= T; k++) { const c = cornerAt(G.space(G.pos[p] + k)); if (c >= 0) return { k, lim: CORNERS[c].lim }; } return null; }
export default {
  tapRolls: false,
  badge: (G, p) => bn(G.place(p)),
  made: (G, p) => G.place(p) === 1,
  color: (G, p) => COL[p],
  status(G, p, me, on) { if (G.home[p]) return 'ফিনিশ!'; if (on && !G.over) return 'চালাচ্ছে'; return `গিয়ার ${bn(G.gear[p])} · টায়ার ${bn(G.tyre[p])}`; },
  score(G, name, me) {
    const c = nextCorner(G, me);
    let h = `<b>ল্যাপ ${bn(G.lap(me))}/${bn(G.laps)}</b> · তুমি (${CN[me]}) ${bn(G.place(me))} নম্বরে · গিয়ার ${bn(G.gear[me])} · টায়ার ${bn(G.tyre[me])}/${bn(G.maxTyre)}`;
    if (c) h += `<br>সামনের বাঁক ${bn(c.k)} ঘর পরে, গতিসীমা ${bn(c.lim)}`;
    if (!G.over && G.turn === me) h += '<br>গিয়ার বেছে নাও: ছক্কা গিয়ার অনুযায়ী দূরত্ব দেবে';
    return h;
  },
  buttons(G, me) {
    if (G.over || G.turn !== me) return [];
    return G.shifts(me).map(g => { const o = odds(G, me, g), [lo, hi] = GEARS[g], d = g - G.gear[me];
      return { html: `গিয়ার ${bn(g)}<small>${d > 0 ? '▲ ' : d < 0 ? '▼ ' : ''}${bn(lo)}-${bn(hi)} ঘর${d === -2 ? ' · টায়ার −১' : ''}${o.spin ? ' · স্পিন ' + pct(o.spin) : o.wear ? ' · ক্ষয় ' + pct(o.wear) : ''}</small>`, a: { t: 'gear', g }, cls: o.spin > .3 ? 'red' : o.spin || o.wear ? '' : 'green' }; });
  },
  key(G, me, k) { const g = +k; if (g >= 1 && g <= 5 && G.turn === me && G.shifts(me).includes(g)) return { t: 'gear', g }; return null; },
  botWait: () => 600,
  why: () => 'এখন তোমার পালা নয়',
  async show(ctx, p, a, res) {
    const { sfx } = ctx; if (!res) return;
    if (res.spin) { sfx.boom(); ctx.say(p, 'স্পিন! গাড়ি ঘুরে গেল', 'cry'); ctx.burst('স্পিন!', COL[p]); }
    else if (res.cost) { sfx.no(); ctx.say(p, `বাঁকে জোরে! টায়ার −${bn(res.cost)}`, 'cry'); }
    else { sfx.whoosh?.() ?? sfx.tick(); if (res.v >= 10) ctx.say(p, `${bn(res.v)} ঘর! ফুল স্পিড`, 'joy'); }
    if (res.home) { sfx.special(); ctx.burst('ফিনিশ!', COL[p]); }
    await ctx.sleep(120);
  },
  end(G) { const rows = [...Array(G.n).keys()].sort((a, b) => (G.winners.includes(b) - G.winners.includes(a)) || G.pos[b] - G.pos[a]).map(p => [p, G.winners.includes(p) ? 'জয়ী' : `${bn(G.place(p))} নম্বর`, `টায়ার ${bn(G.tyre[p])} · ${bn(G.spins[p])} বার স্পিন`]); return { rows, goal: 'সবার আগে শেষ ল্যাপ শেষ করো' }; },
};
