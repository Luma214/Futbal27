/* Football 27 – v1.2: roly, ponuky v obchode, licitovanie, denné SBC, zvuky */
'use strict';

/* =====================================================================
   ROLY (Role+ / Role++)
   ===================================================================== */
const Roles = { cache: new Map() };
Roles.DEF = {
  GK: [['gk', 'Brankár'], ['sk', 'Brankár-libero']],
  CB: [['def', 'Obranca'], ['stp', 'Stopér'], ['bpd', 'Rozohrávajúci stopér']],
  LB: [['fb', 'Krajný obranca'], ['wb', 'Útočný krajný'], ['ifb', 'Vtiahnutý krajný']],
  RB: [['fb', 'Krajný obranca'], ['wb', 'Útočný krajný'], ['ifb', 'Vtiahnutý krajný']],
  CDM: [['hold', 'Defenzívny štít'], ['dlp', 'Hlboký rozohrávač'], ['b2b', 'Box-to-box']],
  CM: [['b2b', 'Box-to-box'], ['pm', 'Rozohrávač'], ['dlp', 'Hlboký rozohrávač']],
  CAM: [['pm', 'Tvorca hry'], ['ss', 'Tieňový útočník'], ['ten', 'Klasická desiatka']],
  LM: [['wng', 'Krídelník'], ['wm', 'Široký tvorca']],
  RM: [['wng', 'Krídelník'], ['wm', 'Široký tvorca']],
  LW: [['wng', 'Krídelník'], ['if', 'Vtiahnuté krídlo'], ['wm', 'Široký tvorca']],
  RW: [['wng', 'Krídelník'], ['if', 'Vtiahnuté krídlo'], ['wm', 'Široký tvorca']],
  ST: [['af', 'Hrotový útočník'], ['tf', 'Cieľový útočník'], ['f9', 'Falošná deviatka'], ['poa', 'Lovec gólov']]
};
Roles.FIT = {
  gk: (a, f) => (f[3] + f[1] + f[0]) / 3, sk: (a, f) => (f[2] + f[4] + f[5]) / 3,
  def: a => (a[26] + a[27] + a[2]) / 3, stp: a => (a[20] + a[18] + a[27]) / 3, bpd: a => (a[3] + a[8] + a[26]) / 3,
  fb: a => (a[26] + a[27] + a[11]) / 3, wb: a => (a[11] + a[0] + a[17]) / 3, ifb: a => (a[3] + a[23] + a[25]) / 3,
  hold: a => (a[21] + a[26] + a[27]) / 3, dlp: a => (a[8] + a[23] + a[3]) / 3, b2b: a => (a[17] + a[3] + a[21] + a[1]) / 4,
  pm: a => (a[23] + a[3] + a[9]) / 3, ss: a => (a[22] + a[1] + a[10]) / 3, ten: a => (a[23] + a[5] + a[6] + a[7]) / 4,
  wng: a => (a[11] + a[0] + a[5]) / 3, wm: a => (a[3] + a[23] + a[17]) / 3, if: a => (a[1] + a[5] + a[12]) / 3,
  af: a => (a[22] + a[1] + a[11]) / 3, tf: a => (a[18] + a[2] + a[1]) / 3, f9: a => (a[23] + a[9] + a[1]) / 3, poa: a => (a[22] + a[1] + a[13]) / 3
};
Roles.of = function (c) {
  const ck = c.k + '|' + c.pos + '|' + c.r + '|' + c.alt.join(',');
  if (Roles.cache.has(ck)) return Roles.cache.get(ck);
  const sp = c.special || c.legend;
  const out = [];
  const best = pos => (Roles.DEF[pos] || []).map(([id, n]) => ({ pos, id, n, fit: Roles.FIT[id](c.a, c.f) })).sort((x, y) => y.fit - x.fit);
  const prim = best(c.pos);
  if (prim[0]) out.push(Object.assign(prim[0], { lvl: sp ? '++' : (c.r >= 80 || prim[0].fit >= 80 ? '+' : '') }));
  if (prim[1]) out.push(Object.assign(prim[1], { lvl: sp ? '++' : (c.r >= 86 && prim[1].fit >= 78 ? '+' : '') }));
  if (c.alt[0]) { const s = best(c.alt[0]).filter(x => !out.find(o => o.id === x.id)); if (s[0]) out.push(Object.assign(s[0], { lvl: sp ? '++' : (c.r >= 84 ? '+' : '') })); }
  Roles.cache.set(ck, out);
  if (Roles.cache.size > 4000) Roles.cache.clear();
  return out;
};
Roles.bonus = function (c, slotPos) {
  if (!c) return 0;
  const r = Roles.of(c).filter(x => x.pos === slotPos || Cards.inPos(c, slotPos));
  if (!r.length || !Cards.inPos(c, slotPos)) return 0;
  const lv = r.reduce((m, x) => Math.max(m, x.lvl === '++' ? 2 : x.lvl === '+' ? 1 : 0), 0);
  return lv;
};
Roles.text = c => Roles.of(c).map(r => r.n + r.lvl).join(', ');

/* =====================================================================
   OBCHOD – časovo obmedzené ponuky a denná ponuka
   ===================================================================== */
Object.assign(C.REWARD_PACKS, {
  o_3x82: { n: 'Energetický balíček', tr: 0, art: 'mega', slots: [[3, 'gold', null, 82]], sp: 0.02 },
  o_10x82: { n: 'Prémiový energetický balíček', tr: 0, art: 'mega', slots: [[10, 'gold', null, 82]], sp: 0.02 },
  o_promo: { n: 'Balíček s garanciou promo', tr: 0, art: 'promo', slots: [[1, 'promo', null], [10, 'gold', 1, 82]] },
  o_2promo: { n: 'Balíček s garanciou 2× promo', tr: 0, art: 'promo', slots: [[2, 'promo', null], [10, 'gold', 1, 83]] },
  o_totw2: { n: 'Dvojitý Tím týždňa', tr: 0, art: 'totw', slots: [[2, 'totw', null], [6, 'gold', 1, 81]] },
  o_pick85: { n: 'Výber hráča 85+ (1 z 3)', tr: 0, art: 'pick', pick: [3, 85, 99, 'gold'] },
  d_free: { n: 'Denný darček', tr: 0, art: 'gold', slots: [[1, 'gold', 1], [5, 'gold', null]], sp: 0.01 }
});
const ShopX = {};
ShopX.TEMPLATES = [
  { id: 'of_3x82', pack: 'o_3x82', c: 10000, fp: 100, lim: 1, d: 'Obsahuje 3 zlaté hráčske predmety 82+. Neobchodovateľné.' },
  { id: 'of_10x82', pack: 'o_10x82', c: 60000, fp: 600, lim: 1, d: 'Obsahuje 10 zlatých hráčskych predmetov 82+. Neobchodovateľné.' },
  { id: 'of_promo', pack: 'o_promo', c: 200000, fp: 2000, lim: 3, d: '1 garantovaná karta aktuálneho promo a 10 vzácnych zlatých 82+. Neobchodovateľné.' },
  { id: 'of_2promo', pack: 'o_2promo', c: 380000, fp: 3500, lim: 2, d: '2 garantované promo karty a 10 vzácnych zlatých 83+. Neobchodovateľné.' },
  { id: 'of_totw2', pack: 'o_totw2', c: 120000, fp: 1200, lim: 2, d: '2 hráči Tímu týždňa a 6 vzácnych zlatých 81+. Neobchodovateľné.' },
  { id: 'of_pick85', pack: 'o_pick85', c: 75000, fp: 750, lim: 1, d: 'Vyber si 1 z 3 hráčov 85+. Neobchodovateľné.' },
  { id: 'of_hero', pack: 'u_hero', c: 300000, fp: 2500, lim: 1, d: 'Vyber si 1 z 2 Hrdinov. Neobchodovateľné.' }
];
ShopX.offers = function () {
  const p = Promo.period();
  const r = U.rng('offers' + p);
  const list = U.shuffle(r, ShopX.TEMPLATES).slice(0, 4);
  return list.map(t => Object.assign({}, t, { key: t.id + ':' + p, exp: Promo.nextAt(), n: C.allPacks()[t.pack].n }));
};
ShopX.bought = key => ((S.st.shopLim || {})[key] || 0);
ShopX.buyOffer = function (o, w) {
  if (ShopX.bought(o.key) >= o.lim) return { ok: false, msg: 'Dosiahol si limit nákupov tejto ponuky.' };
  if (!S.spend(w === 'fp' ? { fp: o.fp } : { c: o.c })) return { ok: false, msg: 'Nedostatok ' + (w === 'fp' ? 'FC Pointov.' : 'mincí.') };
  S.st.shopLim = S.st.shopLim || {};
  S.st.shopLim[o.key] = ShopX.bought(o.key) + 1;
  /* starých záznamov sa zbavíme */
  const p = Promo.period();
  for (const k in S.st.shopLim) if (+k.split(':')[1] < p - 2) delete S.st.shopLim[k];
  return { ok: true };
};
ShopX.daily = function () {
  const day = Obj.today();
  if (!S.st.dshop || S.st.dshop.day !== day) S.st.dshop = { day, free: 0, deal: 0 };
  const r = U.rng('deal' + day);
  const k = U.pick(r, ['jumbo', 'jrare', 'mega', 'rare', 'ultimate']);
  const P = C.PACKS[k];
  return { day, free: S.st.dshop.free, dealBought: S.st.dshop.deal, deal: { k, n: P.n, c: Math.round(P.c * 0.75 / 100) * 100, fp: Math.round(P.fp * 0.75 / 10) * 10, orig: P.c, origFp: P.fp }, end: (() => { const d = new Date(); d.setHours(24, 0, 0, 0); return d.getTime(); })() };
};

/* =====================================================================
   TRH – licitovanie a sledované karty
   ===================================================================== */
const Bid = {};
Bid.MAX = 50;
Bid.inc = p => U.priceStep(p, 1) - p;
Bid.watch = function (l) {
  S.st.watch = S.st.watch || [];
  if (S.st.watch.find(w => w.id === l.id)) return { ok: true, w: S.st.watch.find(w => w.id === l.id) };
  if (S.st.watch.length >= Bid.MAX) return { ok: false, msg: 'Sledovaných kariet môže byť max ' + Bid.MAX + '.' };
  const w = { id: l.id, k: l.k, start: l.start, cur: 0, bin: l.bin, expAt: l.expAt || (Date.now() + l.exp), mine: 0, st: 'watch', aiAt: null };
  S.st.watch.push(w);
  return { ok: true, w };
};
Bid.minBid = w => (w.cur ? U.priceStep(w.cur, 1) : w.start);
Bid.place = function (w, amount) {
  if (!S.unlocked('market')) return { ok: false, msg: 'Prestupový trh je zamknutý.' };
  if (Date.now() >= w.expAt) return { ok: false, msg: 'Aukcia už skončila.' };
  amount = U.roundPrice(amount);
  if (amount < Bid.minBid(w)) return { ok: false, msg: 'Ponuka musí byť aspoň ' + U.fmt(Bid.minBid(w)) + '.' };
  if (amount >= w.bin) return Bid.buyNow(w);
  const refund = w.st === 'lead' ? w.mine : 0;
  if (S.st.coins + refund < amount) return { ok: false, msg: 'Nemáš dosť mincí.' };
  S.addCoins(refund - amount);
  w.mine = amount; w.cur = amount; w.st = 'lead';
  /* skrytá hodnota – koľko sú ochotní dať ostatní */
  const c = Cards.get(w.k);
  const reserve = Price.now(c) * (0.9 + (U.hash(w.id) % 1000) / 1000 * 0.16);
  const left = w.expAt - Date.now();
  if (amount < reserve && left > 4000) w.aiAt = Date.now() + Math.min(left - 2000, 3000 + Math.random() * Math.min(left * 0.7, 300000));
  else w.aiAt = null;
  return { ok: true };
};
Bid.buyNow = function (w) {
  if (!S.unlocked('market')) return { ok: false, msg: 'Prestupový trh je zamknutý.' };
  if (Date.now() >= w.expAt) return { ok: false, msg: 'Aukcia už skončila.' };
  const refund = w.st === 'lead' ? w.mine : 0;
  if (S.st.coins + refund < w.bin) return { ok: false, msg: 'Nemáš dosť mincí.' };
  S.addCoins(refund - w.bin);
  S.addItem(w.k, 1, false);
  w.st = 'bought'; w.cur = w.bin; w.aiAt = null;
  S.st.stats.bought++; Obj.ev('market_buy', 1);
  return { ok: true, bought: true };
};
Bid.remove = function (id) {
  const w = (S.st.watch || []).find(x => x.id === id);
  if (!w) return;
  if (w.st === 'lead') return false; // nedá sa odstrániť, keď vedieš
  S.st.watch = S.st.watch.filter(x => x.id !== id);
  return true;
};
Bid.process = function () {
  const now = Date.now(); const msgs = [];
  for (const w of S.st.watch || []) {
    if (w.st === 'lead' && w.aiAt && now >= w.aiAt && now < w.expAt) {
      S.addCoins(w.mine);
      w.cur = U.priceStep(w.mine, 1 + Math.floor(Math.random() * 3)); w.st = 'outbid'; w.aiAt = null;
      msgs.push({ t: 'out', n: Cards.get(w.k).n });
    }
    if (now >= w.expAt && (w.st === 'lead' || w.st === 'outbid' || w.st === 'watch')) {
      if (w.st === 'lead') { S.addItem(w.k, 1, false); w.st = 'won'; S.st.stats.bought++; Obj.ev('market_buy', 1); msgs.push({ t: 'won', n: Cards.get(w.k).n, p: w.mine }); }
      else w.st = w.st === 'watch' ? 'expired' : 'lost';
    }
  }
  return msgs;
};

/* =====================================================================
   DENNÉ VÝZVY (SBC)
   ===================================================================== */
const DailySBC = {};
DailySBC.list = function () {
  const day = Obj.today();
  const r = U.rng('dsbc' + day);
  const L = U.pick(r, ['Premier League', 'LALIGA EA SPORTS', 'Bundesliga', 'Serie A Enilive', "Ligue 1 McDonald's"]);
  const t2 = 77 + U.ri(r, 0, 3);
  const end = (() => { const d = new Date(); d.setHours(24, 0, 0, 0); return d.getTime(); })();
  return [
    { id: 'dy_' + day + '_1', n: 'Denná výzva: strieborný mix', d: 'Aspoň 6 strieborných hráčov a 4 národnosti.', rep: false, exp: end, squads: [{ n: 'Strieborný mix', f: '4-4-2', req: { n: 11, silver: 6, nations: { min: 4 } } }], rew: { pack: 'u_gold', coins: 500 } },
    { id: 'dy_' + day + '_2', n: 'Denná výzva: ' + L, d: 'Aspoň 3 hráči z ligy ' + L + ', hodnotenie ' + t2 + ', chémia 12.', rep: false, exp: end, squads: [{ n: L, f: '4-3-3', req: { n: 11, tr: t2, sameLeague: 3, chem: 12 } }], rew: { pack: U.pick(r, ['u_rare', 'u_10x80', 'u_pick81']) } },
    { id: 'dy_' + day + '_3', n: 'Denná výzva: vysoká chémia', d: 'Chémia 25 a hodnotenie 75.', rep: false, exp: end, squads: [{ n: 'Súhra', f: '4-4-2', req: { n: 11, tr: 75, chem: 25 } }], rew: { pack: 'u_pgold', coins: 1500 } }
  ];
};

/* =====================================================================
   ZVUKY (syntetizované, bez súborov)
   ===================================================================== */
const Snd = { ctx: null };
Snd.on = () => !S.st || !S.st.settings || S.st.settings.sound !== false;
Snd.ac = function () {
  if (!Snd.ctx) { try { Snd.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; } }
  if (Snd.ctx.state === 'suspended') Snd.ctx.resume();
  return Snd.ctx;
};
Snd.tone = function (freq, dur, type, vol, delay, slide) {
  const ac = Snd.ac(); if (!ac || !Snd.on()) return;
  const t = ac.currentTime + (delay || 0);
  const o = ac.createOscillator(), g = ac.createGain();
  o.type = type || 'sine'; o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol || 0.15, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + dur + 0.02);
};
Snd.noise = function (dur, vol, delay, hp) {
  const ac = Snd.ac(); if (!ac || !Snd.on()) return;
  const t = ac.currentTime + (delay || 0);
  const buf = ac.createBuffer(1, Math.floor(ac.sampleRate * dur), ac.sampleRate);
  const d = buf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
  const s = ac.createBufferSource(); s.buffer = buf;
  const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = hp || 1200; f.Q.value = 0.7;
  const g = ac.createGain(); g.gain.value = vol || 0.2;
  s.connect(f); f.connect(g); g.connect(ac.destination); s.start(t);
};
Snd.tap = () => Snd.tone(1400, 0.035, 'triangle', 0.05);
Snd.coin = () => { Snd.tone(1320, 0.09, 'square', 0.06); Snd.tone(1980, 0.16, 'square', 0.06, 0.08); };
Snd.whoosh = () => Snd.noise(0.6, 0.25, 0, 900);
Snd.boom = () => { Snd.tone(110, 0.6, 'sine', 0.35, 0, 45); Snd.noise(0.4, 0.15, 0, 300); };
Snd.reveal = () => { [523, 659, 784, 1047].forEach((f, i) => Snd.tone(f, 0.25, 'triangle', 0.09, i * 0.09)); };
Snd.goal = () => { Snd.noise(1.6, 0.25, 0, 1600); Snd.tone(880, 0.3, 'triangle', 0.08, 0.05); Snd.tone(1175, 0.5, 'triangle', 0.08, 0.3); };
Snd.whistle = () => { Snd.tone(2400, 0.25, 'sine', 0.07); Snd.tone(2400, 0.45, 'sine', 0.07, 0.32); };
document.addEventListener('pointerdown', () => { if (Snd.on()) Snd.ac(); }, { once: true });
