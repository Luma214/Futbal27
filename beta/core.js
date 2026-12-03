/* Football 27 – jadro: databáza, karty, ceny, chémia, save, balíčky, trh, výzvy, evolúcie */
'use strict';

const DB = { ready: false, base: new Map(), list: [], clubs: [], leagues: [], nations: [], ps: [], icons: [], heroes: [], cache: new Map() };
const SEASON_YEAR = 2026;
const NEAR = { GK: [], CB: ['CDM', 'RB', 'LB'], LB: ['LM', 'CB', 'LW'], RB: ['RM', 'CB', 'RW'], CDM: ['CM', 'CB'], CM: ['CDM', 'CAM'], CAM: ['CM', 'ST', 'LW', 'RW'], LM: ['LW', 'LB', 'CM'], RM: ['RW', 'RB', 'CM'], LW: ['LM', 'ST', 'CAM'], RW: ['RM', 'ST', 'CAM'], ST: ['CAM', 'LW', 'RW'] };
const fixPos = p => (p === 'CF' ? 'ST' : p === 'LWB' ? 'LB' : p === 'RWB' ? 'RB' : p);

/* =====================================================================
   DATABÁZA
   ===================================================================== */
DB.tierOf = r => (r < 65 ? 'bronze' : r < 75 ? 'silver' : 'gold');

DB.load = async function (onProgress) {
  const res = await fetch('../players.json?v=fc27-20260912');
  if (!res.ok) throw new Error('Nepodarilo sa načítať databázu hráčov (' + res.status + ')');
  const j = await res.json();
  if (onProgress) onProgress(0.6);
  DB.leagues = j.leagues; DB.nations = j.nations; DB.ps = j.ps; DB.snapshot = j.snapshot;
  DB.clubs = j.clubs.map(c => ({ n: c[0], l: j.leagues[c[1]] }));
  for (const p of j.p) {
    const [id, n, fn, r, pos, alt, ci, ni, ft, sm, wf, by, pls, f, a, g] = p;
    const club = DB.clubs[ci];
    const tier = DB.tierOf(r);
    const rare = r >= 84 || (U.hash('r' + id) % 100) < (tier === 'gold' ? 42 : 36);
    const card = {
      id, k: String(id), n, fn, r, pos, alt: alt ? alt.split(' ').map(fixPos).filter(x => x !== pos) : [],
      ci, club: club.n, league: club.l, nat: j.nations[ni], g, ft, sm, wf, by, age: by ? SEASON_YEAR - by : 25,
      ps: pls.map(x => ({ n: j.ps[x % 1000], plus: x >= 1000 })), f, a, ed: 'base', p: 0, tier, rare, special: false
    };
    DB.base.set(id, card);
    DB.list.push(card);
  }
  DB.buildLegends();
  DB.buildIndexes();
  DB.ready = true;
  if (onProgress) onProgress(1);
};

DB.deriveAttrs = function (f, gk, seed) {
  const r = U.rng(seed);
  const v = (x, d) => U.clamp(Math.round(x + U.ri(r, -d, d)), 10, 99);
  const [pac, sho, pas, dri, def, phy] = f;
  if (gk) {
    const [div, han, kic, ref, spd, pos] = f;
    const a = new Array(34).fill(0).map(() => U.ri(r, 12, 30));
    a[29] = div; a[30] = han; a[31] = kic; a[32] = pos; a[33] = ref; a[10] = v(spd, 3); a[11] = v(spd, 3); a[13] = v(ref - 2, 3); a[3] = v(kic - 15, 5); a[8] = v(kic - 8, 5); a[18] = v(70, 8); a[16] = v(75, 6); a[17] = v(45, 8); a[25] = v(70, 8);
    return a;
  }
  const a = [];
  a[0] = v(pas - 2, 4); a[1] = v(sho + 1, 2); a[2] = v((sho + phy + def) / 3, 6); a[3] = v(pas + 2, 2); a[4] = v(sho - 3, 4);
  a[5] = v(dri + 1, 2); a[6] = v(pas - 3, 4); a[7] = v(pas - 6, 6); a[8] = v(pas - 2, 3); a[9] = v(dri + 1, 2);
  a[10] = v(pac + 1, 2); a[11] = v(pac - 1, 2); a[12] = v(dri, 3); a[13] = v((dri + pas) / 2 + 4, 3); a[14] = v(dri - 4, 5);
  a[15] = v(sho + 1, 3); a[16] = v(phy - 2, 6); a[17] = v(phy + 2, 4); a[18] = v(phy, 5); a[19] = v(sho - 1, 3);
  a[20] = v(phy - 4, 6); a[21] = v(def + 1, 3); a[22] = v(sho + 2, 3); a[23] = v(pas + 2, 2); a[24] = v(sho, 4); a[25] = v((dri + pas) / 2 + 3, 3);
  a[26] = v(def, 2); a[27] = v(def + 1, 2); a[28] = v(def - 2, 3);
  for (let i = 29; i < 34; i++) a[i] = U.ri(r, 6, 16);
  return a;
};

DB.buildLegends = function () {
  const mk = (row, idx, kind) => {
    const [n, nat, pos0, alt, r, f, ft, sm, wf, by, g, league] = row;
    const pos = fixPos(pos0);
    const id = (kind === 'icon' ? 900000 : 950000) + idx + 1;
    const card = {
      id, k: String(id), n, fn: n, r, pos, alt: alt ? alt.split(' ').map(fixPos).filter((x, i, arr) => x !== pos && arr.indexOf(x) === i) : [],
      ci: -1, club: kind === 'icon' ? 'Ikony' : 'Hrdinovia', league: kind === 'icon' ? 'Ikony' : league, nat, g, ft, sm, wf, by, age: SEASON_YEAR - by,
      ps: [], f: f.slice(), a: DB.deriveAttrs(f, pos === 'GK', id), ed: kind, p: 0, tier: 'gold', rare: true, special: true, legend: kind
    };
    const psPool = pos === 'GK' ? ['Far Reach', 'Rush Out', 'Cross Claimer', 'Far Throw'] : ['Finesse Shot', 'Technical', 'First Touch', 'Incisive Pass', 'Rapid', 'Power Shot', 'Anticipate', 'Intercept', 'Tiki Taka', 'Quick Step', 'Gamechanger', 'Long Ball Pass', 'Bruiser', 'Aerial Fortress'];
    const rr = U.rng(id);
    card.ps = U.shuffle(rr, psPool).slice(0, 4).map((x, i) => ({ n: x, plus: i === 0 }));
    DB.base.set(id, card);
    return card;
  };
  DB.icons = C.ICONS.map((r, i) => mk(r, i, 'icon'));
  DB.heroes = C.HEROES.map((r, i) => mk(r, i, 'hero'));
};

DB.buildIndexes = function () {
  /* buckets[tier][rareFlag][rating] = [karty] */
  DB.buckets = { bronze: [{}, {}], silver: [{}, {}], gold: [{}, {}] };
  DB.byPos = {};
  for (const c of DB.list) {
    const b = DB.buckets[c.tier][c.rare ? 1 : 0];
    (b[c.r] = b[c.r] || []).push(c);
    for (const p of [c.pos].concat(c.alt)) (DB.byPos[p] = DB.byPos[p] || []).push(c);
  }
  /* zoznam klubov podľa sily (pre Squad Battles) */
  const byClub = new Map();
  for (const c of DB.list) { if (!byClub.has(c.ci)) byClub.set(c.ci, []); byClub.get(c.ci).push(c.r); }
  DB.topClubs = Array.from(byClub.entries()).filter(([, rs]) => rs.length >= 14).map(([ci, rs]) => ({ ci, s: rs.sort((a, b) => b - a).slice(0, 11).reduce((x, y) => x + y, 0) / 11 }))
    .sort((a, b) => b.s - a.s).slice(0, 160);
  /* Tím roka – pevný (11 mužov + 11 žien podľa pozícií 4-3-3) */
  DB.toty = [];
  for (const g of [0, 1]) {
    const need = { GK: 1, CB: 2, LB: 1, RB: 1, CM: 2, CDM: 1, ST: 1, LW: 1, RW: 1 };
    const used = new Set();
    const sorted = DB.list.filter(c => c.g === g).sort((a, b) => b.r - a.r);
    for (const pos in need) {
      let n = need[pos];
      for (const c of sorted) { if (n <= 0) break; if (c.pos === pos && !used.has(c.id)) { used.add(c.id); DB.toty.push(c.id); n--; } }
    }
  }
};

/* =====================================================================
   KARTY A EDÍCIE
   ===================================================================== */
const Cards = {};
Cards.key = (id, ed, p) => (ed === 'base' || ed === 'icon' || ed === 'hero' ? String(id) : id + '~' + ed + '~' + (p || 0));

Cards.get = function (key) {
  key = String(key);
  if (DB.cache.has(key)) return DB.cache.get(key);
  let card;
  if (key.indexOf('~') < 0) card = DB.base.get(+key);
  else {
    const [id, ed, p] = key.split('~');
    const base = DB.base.get(+id);
    if (!base) return null;
    card = Cards.makeSpecial(base, ed, +p, key);
  }
  if (card) DB.cache.set(key, card);
  return card || null;
};

Cards.makeSpecial = function (base, ed, p, key) {
  const E = C.EDITIONS[ed] || C.EDITIONS.ee;
  const r = U.rng('sp' + key);
  const c = Object.assign({}, base);
  c.k = key; c.ed = ed; c.p = p; c.special = true; c.rare = true; c.tier = 'gold';
  c.alt = base.alt.slice(); c.ps = base.ps.map(x => Object.assign({}, x)); c.f = base.f.slice(); c.a = base.a.slice();
  let boost;
  if (ed === 'toty') {
    const order = DB.toty.indexOf(base.id);
    boost = Math.max(2, Math.min(99, 98 - (order % 11 < 3 ? 0 : 1) - ((order % 11) % 3)) - base.r);
  } else {
    boost = U.ri(r, E.boost ? E.boost[0] : 3, E.boost ? E.boost[1] : 5);
    if (base.legend) boost = Math.min(boost, 5);
  }
  c.r = Math.min(99, base.r + boost);
  if (E.minR && c.r < E.minR) { boost += E.minR - c.r; c.r = E.minR; }
  const fb = boost + (base.r < 75 ? 2 : 0);
  c.f = c.f.map((v, i) => U.clamp(v + fb + U.ri(r, -1, 2) + (E.shuffle && i === U.ri(r, 0, 5) ? 4 : 0), 1, 99));
  c.a = c.a.map(v => U.clamp(v + Math.round(fb * 0.9) + U.ri(r, -1, 1), 1, 99));
  if (E.extraPos || ed === 'ss') {
    const opts = (NEAR[c.pos] || []).filter(x => !c.alt.includes(x));
    if (opts.length) c.alt.push(opts[Math.floor(r() * opts.length)]);
    if (ed === 'ss' && opts.length > 1) { const o2 = opts.filter(x => !c.alt.includes(x)); if (o2.length) c.alt.push(o2[0]); }
  }
  if (E.newPos && c.pos !== 'GK') {
    const opts = (NEAR[c.pos] || []).concat(['ST', 'CAM', 'CB', 'CM']).filter(x => x !== c.pos && x !== 'GK');
    const np = opts[Math.floor(r() * opts.length)];
    c.alt = [c.pos].concat(c.alt.filter(x => x !== np));
    c.pos = np;
  }
  if (E.psPlus || ed === 'toty' || ed === 'tots' || ed === 'hall') {
    const nonPlus = c.ps.filter(x => !x.plus);
    if (nonPlus.length) nonPlus[0].plus = true;
    else if (c.pos !== 'GK') c.ps.push({ n: 'Gamechanger', plus: true });
  }
  if (c.sm < 5 && (ed === 'toty' || ed === 'tots' || ed === 'ss')) c.sm = Math.min(5, c.sm + 1);
  if (c.wf < 5 && (ed === 'toty' || ed === 'fb')) c.wf = Math.min(5, c.wf + 1);
  return c;
};

Cards.isGK = c => c.pos === 'GK';
Cards.tierClass = function (c) {
  if (c.ed === 'evo') return 'ed-evo';
  if (c.ed && c.ed !== 'base') return 'ed-' + (C.EDITIONS[c.ed] ? C.EDITIONS[c.ed].theme : 'ee');
  return 'ed-' + c.tier + (c.rare ? '-rare' : '');
};
Cards.edName = function (c) {
  if (c.ed === 'base') return (c.tier === 'gold' ? 'Zlatá' : c.tier === 'silver' ? 'Strieborná' : 'Bronzová') + (c.rare ? ' vzácna' : '');
  return (C.EDITIONS[c.ed] || {}).n || c.ed;
};
Cards.positions = c => [c.pos].concat(c.alt);
Cards.inPos = (c, slotPos) => c.pos === slotPos || c.alt.includes(slotPos);

/* =====================================================================
   PROMO KALENDÁR (od v1.8 každý deň, edícia podľa mesiaca)
   ===================================================================== */
const Promo = { cache: new Map() };
Promo.period = () => Math.floor(Date.now() / C.PERIOD_MS);
Promo.nextAt = () => (Promo.period() + 1) * C.PERIOD_MS;
/* v1.8: promo podľa kalendára ako vo FIFA – každý mesiac dve polovice */
C.PROMO_CAL = { 1: ['ee', 'toty'], 2: ['fs', 'trb'], 3: ['fb', 'sp'], 4: ['trb', 'rtf'], 5: ['tots', 'tots'], 6: ['ss', 'ss'], 7: ['ss', 'hall'], 8: ['hall', 'otw'], 9: ['otw', 'ee'], 10: ['hw', 'hw'], 11: ['rtf', 'tb'], 12: ['wc', 'wc'] };
Promo.edOf = function (p) {
  const d = new Date(p * C.PERIOD_MS + 12 * 3600000);
  const m = d.getUTCMonth() + 1, day = d.getUTCDate();
  if (m === 1 && day < 12) return 'ee';
  return C.PROMO_CAL[m][day < 16 ? 0 : 1];
};
Promo.cycle = () => Math.floor(Date.now() / C.REWARD_CYCLE_MS);
Promo.cycleEnd = () => (Promo.cycle() + 1) * C.REWARD_CYCLE_MS;

Promo.pickPlayers = function (seed, count, filter, minR, wPow) {
  const r = U.rng(seed);
  const pool = DB.list.filter(filter);
  const chosen = new Set(); const out = [];
  let guard = 0;
  while (out.length < count && guard++ < count * 60 && pool.length) {
    const c = U.weighted(r, [pool[Math.floor(r() * pool.length)], pool[Math.floor(r() * pool.length)], pool[Math.floor(r() * pool.length)]], x => Math.pow(Math.max(1, x.r - minR + 3), wPow));
    if (!chosen.has(c.id)) { chosen.add(c.id); out.push(c); }
  }
  return out;
};

/* hráči promo udalosti v perióde p */
Promo.team = function (p) {
  const ck = 'team' + p;
  if (Promo.cache.has(ck)) return Promo.cache.get(ck);
  const ed = Promo.edOf(p);
  let keys = [];
  if (ed === 'toty') keys = DB.toty.map(id => Cards.key(id, 'toty', 0));
  else {
    const E = C.EDITIONS[ed];
    const lo = ed === 'hall' ? 82 : ed === 'otw' ? 75 : 77;
    const men = Promo.pickPlayers('pm' + p, ed === 'hall' ? 10 : 20, c => c.g === 0 && c.r >= lo && (!E.young || c.age <= 23), lo, 1.6);
    const wom = Promo.pickPlayers('pw' + p, ed === 'hall' ? 3 : 6, c => c.g === 1 && c.r >= lo - 1 && (!E.young || c.age <= 23), lo - 1, 1.4);
    keys = men.concat(wom).map(c => Cards.key(c.id, ed, p));
  }
  /* každé promo má aj 2 Ikony a 1 Hrdinu v špeciálnej verzii */
  const r = U.rng('leg' + p);
  const ic = U.shuffle(r, DB.icons).slice(0, 2), he = U.shuffle(r, DB.heroes).slice(0, 1);
  keys = keys.concat(ic.concat(he).map(c => Cards.key(c.id, ed, p)));
  Promo.cache.set(ck, keys);
  return keys;
};
Promo.totw = function (p) {
  const ck = 'totw' + p;
  if (Promo.cache.has(ck)) return Promo.cache.get(ck);
  const men = Promo.pickPlayers('tm' + p, 18, c => c.g === 0 && c.r >= 68, 68, 1.3);
  const wom = Promo.pickPlayers('tw' + p, 5, c => c.g === 1 && c.r >= 68, 68, 1.2);
  const keys = men.concat(wom).map(c => Cards.key(c.id, 'totw', p));
  Promo.cache.set(ck, keys);
  return keys;
};
Promo.potm = function (m) { // mesiac = 4 periódy
  const ck = 'potm' + m;
  if (Promo.cache.has(ck)) return Promo.cache.get(ck);
  const keys = [];
  ['Premier League', 'LALIGA EA SPORTS', 'Bundesliga', 'Serie A Enilive', "Ligue 1 McDonald's", 'Barclays WSL', 'Liga F Moeve'].forEach((lg, i) => {
    const pool = DB.list.filter(c => c.league === lg && c.r >= 78);
    if (pool.length) { const c = pool[U.hash('potm' + m + lg) % pool.length]; keys.push(Cards.key(c.id, 'potm', m)); }
  });
  Promo.cache.set(ck, keys);
  return keys;
};
/* všetky špeciály dostupné v balíčkoch a na trhu (posledných 24 h) */
Promo.available = function () {
  const p = Promo.period();
  const ck = 'avail' + p;
  if (Promo.cache.has(ck)) return Promo.cache.get(ck);
  const set = new Set();
  for (let q = p - 47; q <= p; q++) {
    for (const k of Promo.team(q)) set.add(k);
    for (const k of Promo.totw(q)) set.add(k);
    if (q % 4 === 0) for (const k of Promo.potm(Math.floor(q / 4))) set.add(k);
  }
  const arr = Array.from(set);
  Promo.cache.set(ck, arr);
  if (Promo.cache.size > 400) Promo.cache.clear();
  return arr;
};

/* =====================================================================
   CENY A TRH
   ===================================================================== */
const Price = {};
Price.GOLD = { 75: 400, 76: 450, 77: 500, 78: 600, 79: 700, 80: 900, 81: 1300, 82: 2100, 83: 4200, 84: 8500, 85: 14500, 86: 23000, 87: 35000, 88: 54000, 89: 82000, 90: 125000, 91: 175000, 92: 270000, 93: 410000, 94: 620000, 95: 900000, 96: 1300000, 97: 1850000, 98: 2600000, 99: 3600000 };
Price.ICON = r => Math.round(260000 * Math.pow(1.34, Math.max(0, r - 85)));
Price.SPECIAL_MULT = { totw: 1.35, potm: 1.6, ee: 1.7, otw: 1.4, sp: 1.6, fs: 1.8, trb: 1.7, hw: 1.7, tb: 1.8, wc: 1.8, fb: 1.9, rtf: 1.6, ss: 2.1, tots: 2.2, toty: 2.6, hall: 2.3 };

Price.base = function (c) {
  let v;
  if (c.legend) {
    v = Price.ICON(c.r) * (c.legend === 'hero' ? 0.42 : 1);
    if (c.ed !== 'icon' && c.ed !== 'hero') v *= 1.6;
  } else if (c.tier === 'bronze' && !c.special) v = 150 + Math.max(0, c.r - 45) * 6 + (c.rare ? 150 : 0);
  else if (c.tier === 'silver' && !c.special) v = 200 + (c.r - 65) * 25 + (c.rare ? 250 : 0);
  else {
    v = Price.GOLD[U.clamp(c.r, 75, 99)];
    if (!c.rare && !c.special && c.r < 84) v *= 0.8;
    if (c.r >= 83 && c.pos !== 'GK') {
      const meta = 1 + (c.f[0] - 82) * 0.022 + (c.f[3] - 82) * 0.012 + (c.sm >= 4 ? 0.06 : 0) + (c.wf >= 4 ? 0.05 : 0);
      v *= U.clamp(meta, 0.55, 2.2);
    }
    if (c.pos === 'GK' && c.r >= 83) v *= 0.55;
    if (c.g === 1) v *= 0.85;
    if (c.special) v *= Price.SPECIAL_MULT[c.ed] || 1.6;
  }
  return v;
};
/* dynamická zložka – plynulý pohyb v čase (deterministický) */
Price.dyn = function (c, p) {
  const h = U.hash(c.k);
  const a = (h % 1000) / 159, b = ((h >> 10) % 1000) / 159;
  let m = 1 + 0.08 * Math.sin(a + p * 0.61) + 0.05 * Math.sin(b + p * 1.73);
  const ed = Promo.edOf(p);
  if (!c.special && c.r >= 83 && (ed === 'toty' || ed === 'tots' || ed === 'ss')) m *= 0.9; // počas veľkých promo padajú
  if (c.special && c.p && !c.legend) { const age = Promo.period() - c.p; if (age > 0) m *= 1 + Math.min(age, 24) * 0.006; }
  return m;
};
Price.at = (c, p) => U.roundPrice(Price.base(c) * Price.dyn(c, p));
Price.now = c => Price.at(c, Promo.period());
Price.history = function (c) {
  const p = Promo.period(); const pts = [];
  for (let q = p - 23; q <= p; q++) pts.push(Price.at(c, q));
  const sorted = pts.slice().sort((a, b) => a - b);
  return { pts, min: sorted[0], max: sorted[sorted.length - 1], common: sorted[Math.floor(sorted.length / 2)] };
};
Price.range = function (c) { const v = Price.now(c); return [U.roundPrice(v * 0.45), U.roundPrice(v * 3)]; };
Price.quickSell = function (c) {
  if (c.legend) return Math.round(c.r * 120);
  if (c.tier === 'bronze' && !c.special) return 15 + Math.max(0, c.r - 50) * 2 + (c.rare ? 20 : 0);
  if (c.tier === 'silver' && !c.special) return 60 + (c.r - 65) * 8 + (c.rare ? 50 : 0);
  let v = 250 + Math.max(0, c.r - 75) * 70 + (c.rare ? 150 : 0);
  if (c.r >= 83) v += (c.r - 82) * 180;
  if (c.special) v = Math.round(v * 1.5);
  return Math.round(v / 5) * 5;
};

/* =====================================================================
   CHÉMIA A HODNOTENIE TÍMU
   ===================================================================== */
const Chem = {};
Chem.calc = function (cards, slots) {
  /* cards: pole 11 kariet (alebo null), slots: pozície slotov */
  const club = {}, nat = {}, lg = {};
  const inPos = cards.map((c, i) => !!c && Cards.inPos(c, slots[i]));
  cards.forEach((c, i) => {
    if (!c || !inPos[i]) return;
    const ICON = c.legend === 'icon', HERO = c.legend === 'hero';
    if (!ICON && !HERO) club[c.ci + '|' + c.club] = (club[c.ci + '|' + c.club] || 0) + 1;
    nat[c.nat] = (nat[c.nat] || 0) + (ICON ? 2 : 1);
    if (!ICON) lg[c.league] = (lg[c.league] || 0) + (HERO ? 2 : 1);
  });
  const th = (n, a, b, d) => (n >= d ? 3 : n >= b ? 2 : n >= a ? 1 : 0);
  const per = cards.map((c, i) => {
    if (!c) return 0;
    if (!inPos[i]) return 0;
    if (c.legend) return 3;
    const s = th(club[c.ci + '|' + c.club] || 0, 2, 5, 8) + th(nat[c.nat] || 0, 2, 5, 8) + th(lg[c.league] || 0, 3, 5, 8);
    return Math.min(3, s);
  });
  return { per, total: per.reduce((a, b) => a + b, 0), inPos };
};
Chem.rating = function (cards) {
  const rs = cards.filter(Boolean).map(c => c.r);
  if (!rs.length) return 0;
  while (rs.length < 11) rs.push(0);
  const sum = rs.reduce((a, b) => a + b, 0);
  const avg = sum / 11;
  const corr = rs.reduce((a, r) => a + Math.max(0, r - avg), 0);
  return Math.min(99, Math.floor((sum + corr) / 11 + 1e-9));
};
Chem.stars = function (tr) { // hviezdičky tímu
  if (tr >= 85) return 5; if (tr >= 80) return 4.5; if (tr >= 76) return 4; if (tr >= 72) return 3.5; if (tr >= 68) return 3; if (tr >= 64) return 2.5; if (tr >= 60) return 2; return 1;
};

/* =====================================================================
   STAV HRY (SAVE)
   ===================================================================== */
const S = { st: null, dirty: false, listeners: [] };
S.KEY = 'football27_save';
S.newState = function (clubName) {
  return {
    v: C.SAVE_VERSION, created: Date.now(), name: clubName || 'Môj klub', coins: C.START_COINS, fp: 0, xp: 0, lvl: 1,
    items: {}, nextUid: 1, squads: [], active: 0, tl: [], unassigned: [], storage: [], packs: [], packSeq: 1,
    cons: { poschange: 0, chemstyle: 0 }, owned: {}, shopLim: {}, dshop: null, watch: [],
    obj: { found: {}, foundClaimed: {}, daily: { day: '', prog: {}, claimed: {} }, weekly: { cycle: -1, list: [], prog: {}, claimed: {} } },
    sbc: { done: {}, prog: {} },
    rivals: { cycle: Promo.cycle(), div: 0, pts: 0, best: 0, wins: 0, played: 0, cpb: 0 },
    sb: { cycle: Promo.cycle(), pts: 0, played: 0 },
    champs: { q: null, fin: null, quals: 0 },
    draft: null, rush: { pts: 0, cycle: Promo.cycle(), claimed: {}, squad: null }, match: null,
    evo: { done: {} }, gallery: { grades: {}, tokens: 0, score: 0, bought: {} },
    stats: { matches: 0, wins: 0, draws: 0, losses: 0, gf: 0, ga: 0, packs: 0, sbc: 0, sold: 0, bought: 0 },
    log: [], settings: { sound: true }, started: false, lastSeen: Date.now()
  };
};
S.migrate = function (st) {
  /* tu sa budú prevádzať staré savy pri updatoch (v1 → v2 …) */
  if (!st.v) st.v = 1;
  const def = S.newState(st.name);
  for (const k in def) if (st[k] === undefined) st[k] = def[k];
  for (const k of ['obj', 'sbc', 'rivals', 'sb', 'champs', 'rush', 'evo', 'gallery', 'stats', 'cons', 'settings'])
    if (st[k] && typeof st[k] === 'object' && def[k] && typeof def[k] === 'object') for (const kk in def[k]) if (st[k][kk] === undefined) st[k][kk] = def[k][kk];
  st.v = C.SAVE_VERSION;
  return st;
};
S.load = function () {
  try {
    const raw = localStorage.getItem(S.KEY);
    if (raw) { S.st = S.migrate(JSON.parse(raw)); return true; }
  } catch (e) { console.warn('Save sa nepodarilo načítať', e); }
  S.st = null;
  return false;
};
S.save = function () {
  if (!S.st) return;
  S.st.lastSeen = Date.now();
  try { localStorage.setItem(S.KEY, JSON.stringify(S.st)); } catch (e) { console.warn('Uloženie zlyhalo', e); }
};
S.saveSoon = function () { if (S._t) return; S._t = setTimeout(() => { S._t = null; S.save(); }, 250); };
S.exportCode = () => btoa(unescape(encodeURIComponent(JSON.stringify(S.st))));
S.importCode = function (code) {
  const st = JSON.parse(decodeURIComponent(escape(atob(code.trim()))));
  if (!st || !st.items || !st.squads) throw new Error('Neplatný kód savu');
  S.st = S.migrate(st); S.save();
};
S.reset = function () { try { localStorage.removeItem(S.KEY); } catch (e) { /* nič */ } S.st = null; };
S.notify = function () { S.saveSoon(); for (const f of S.listeners) try { f(); } catch (e) { console.error(e); } };

/* ---------- peniaze a odmeny ---------- */
S.addCoins = function (n) { S.st.coins = Math.max(0, Math.round(S.st.coins + n)); };
S.spend = function (cost) { // {c, fp}
  if (cost.c && S.st.coins < cost.c) return false;
  if (cost.fp && S.st.fp < cost.fp) return false;
  if (cost.c) S.st.coins -= cost.c; if (cost.fp) S.st.fp -= cost.fp;
  return true;
};
S.grant = function (rew, label) {
  if (!rew) return [];
  const out = [];
  if (rew.coins) { S.addCoins(rew.coins); out.push(U.fmt(rew.coins) + ' mincí'); }
  if (rew.fp) { S.st.fp += rew.fp; out.push(rew.fp + ' FC Pointov'); }
  if (rew.pack) { const packs = [].concat(rew.pack); for (const pk of packs) { S.addPack(pk, label); out.push((C.allPacks()[pk] || {}).n || pk); } }
  if (rew.item) { const it = S.addItem(rew.item, 0, true); out.push(Cards.get(rew.item).n + ' (' + Cards.edName(Cards.get(rew.item)) + ')'); if (it) { /* pridané */ } }
  if (rew.hall) {
    const p = Promo.period();
    const pool = DB.list.filter(c => c.r >= 84);
    const c = pool[U.hash('hall' + p + S.st.nextUid) % pool.length];
    const k = Cards.key(c.id, 'hall', p); S.addItem(k, 0, true); out.push(c.n + ' (Sieň slávy FUT)');
  }
  if (rew.xp) { S.addXp(rew.xp); }
  return out;
};
S.addPack = function (key, src) { S.st.packs.push({ id: S.st.packSeq++, k: key, src: src || '', at: Date.now() }); };

/* ---------- úrovne ---------- */
S.addXp = function (n) {
  S.st.xp += n;
  const ups = [];
  while (S.st.xp >= C.xpForLevel(S.st.lvl)) {
    S.st.xp -= C.xpForLevel(S.st.lvl);
    S.st.lvl++;
    const rew = C.levelReward(S.st.lvl);
    const got = rew ? S.grant(rew, 'Úroveň ' + S.st.lvl) : [];
    const un = (C.UNLOCKS[S.st.lvl] || []).map(f => C.FEATURE_NAMES[f]);
    ups.push({ lvl: S.st.lvl, got, un });
  }
  if (ups.length && typeof UI !== 'undefined') UI.levelUps(ups);
};
S.unlocked = f => S.st.lvl >= C.featureLevel(f);

/* ---------- predmety ---------- */
S.newUid = () => 'i' + (S.st.nextUid++);
S.addItem = function (key, tradeable, toClub) {
  const card = Cards.get(key);
  if (!card) return null;
  const u = S.newUid();
  const it = { u, k: key, t: tradeable ? 1 : 0, l: 'unassigned', at: Date.now() };
  S.st.items[u] = it;
  S.st.owned[key] = 1;
  if (toClub && !S.clubHasDup(it)) it.l = 'club';
  else S.st.unassigned.push(u);
  return it;
};
S.clubHasDup = function (it) {
  for (const u in S.st.items) { const o = S.st.items[u]; if (o.u !== it.u && o.l === 'club' && o.k === it.k) return o; }
  return null;
};
S.item = u => S.st.items[u];
S.card = function (u) { // karta predmetu vrátane evolúcií a zmien pozície
  const it = S.st.items[u];
  if (!it) return null;
  const base = Cards.get(it.k);
  if (!base) return null;
  if (!it.evo && !it.xpos && !it.pos && !it.cs) return base;
  const c = Object.assign({}, base);
  c.alt = base.alt.slice(); c.f = base.f.slice(); c.a = base.a.slice(); c.ps = base.ps.map(x => Object.assign({}, x));
  if (it.evo && it.evo.up) {
    const up = it.evo.up;
    c.r = Math.min(99, c.r + (up.r || 0));
    c.f = c.f.map((v, i) => Math.min(99, v + ((up.f || [])[i] || 0)));
    c.a = c.a.map(v => Math.min(99, v + Math.round((up.r || 0) * 0.8)));
    for (const p of up.ps || []) { const ex = c.ps.find(x => x.n === p); if (ex) ex.plus = true; else c.ps.push({ n: p, plus: false }); }
    for (const p of up.pos || []) if (p !== c.pos && !c.alt.includes(p)) c.alt.push(p);
    if (up.r) { c.ed = 'evo'; c.special = true; c.tier = c.r >= 75 ? 'gold' : c.tier; }
  }
  for (const p of it.xpos || []) if (p !== c.pos && !c.alt.includes(p)) c.alt.push(p);
  if (it.pos && it.pos !== c.pos && c.alt.includes(it.pos)) { c.alt = [c.pos].concat(c.alt.filter(x => x !== it.pos)); c.pos = it.pos; }
  c.cs = it.cs;
  c.k = base.k;
  return c;
};
S.removeItem = function (u) {
  const it = S.st.items[u];
  if (!it) return;
  delete S.st.items[u];
  S.st.unassigned = S.st.unassigned.filter(x => x !== u);
  S.st.storage = S.st.storage.filter(x => x !== u);
  S.st.tl = S.st.tl.filter(x => x.u !== u);
  for (const sq of S.st.squads) {
    sq.xi = sq.xi.map(x => (x === u ? null : x));
    sq.bench = sq.bench.map(x => (x === u ? null : x));
  }
};
S.quickSell = function (u) {
  const c = S.card(u);
  if (!c) return 0;
  const v = Price.quickSell(c);
  S.removeItem(u); S.addCoins(v);
  return v;
};
S.sendToClub = function (u) {
  const it = S.st.items[u];
  if (!it) return false;
  const dup = S.clubHasDup(it);
  if (dup) {
    /* ak je v klube neobchodovateľná a nová obchodovateľná – vymeň */
    if (it.t && !dup.t) { dup.l = 'unassigned'; S.st.unassigned.push(dup.u); }
    else return false;
  }
  it.l = 'club';
  S.st.unassigned = S.st.unassigned.filter(x => x !== u);
  S.st.storage = S.st.storage.filter(x => x !== u);
  return true;
};
S.sendToStorage = function (u) {
  const it = S.st.items[u];
  if (!it || it.t || S.st.storage.length >= C.STORAGE_MAX) return false;
  it.l = 'storage';
  S.st.unassigned = S.st.unassigned.filter(x => x !== u);
  if (!S.st.storage.includes(u)) S.st.storage.push(u);
  return true;
};
S.clubItems = () => Object.values(S.st.items).filter(it => it.l === 'club');
S.inActiveSquad = function (u) { const sq = S.squad(); return sq && (sq.xi.includes(u) || sq.bench.includes(u)); };

/* ---------- tímy ---------- */
S.squad = () => S.st.squads[S.st.active] || S.st.squads[0];
S.squadCards = function (sq) {
  sq = sq || S.squad();
  const slots = C.FORMATIONS[sq.f].map(s => s[0]);
  const cards = sq.xi.map(u => (u ? S.card(u) : null));
  const chem = Chem.calc(cards, slots);
  return { slots, cards, chem, tr: Chem.rating(cards) };
};
S.autoSquad = function (sq, onlyIfEmpty) {
  /* generátor tímu – najlepšia zostava s ohľadom na pozície a chémiu */
  sq = sq || S.squad();
  const slots = C.FORMATIONS[sq.f].map(s => s[0]);
  const pool = S.clubItems().map(it => ({ u: it.u, c: S.card(it.u) })).filter(x => x.c);
  const best = Sim.bestXI(pool, slots, x => x.c, 'u');
  sq.xi = best.xi;
  const rest = pool.filter(x => !sq.xi.includes(x.u)).sort((a, b) => b.c.r - a.c.r);
  sq.bench = rest.slice(0, 7).map(x => x.u);
  while (sq.bench.length < 7) sq.bench.push(null);
};
S.newSquad = function (name) {
  const sq = { id: 's' + Date.now(), name: name || 'Tím ' + (S.st.squads.length + 1), f: '4-3-3', xi: new Array(11).fill(null), bench: new Array(7).fill(null), tac: 'bal' };
  S.st.squads.push(sq);
  return sq;
};

/* ---------- štartovací tím ---------- */
S.starter = function (league) {
  const r = U.rng('start' + Date.now());
  const pool = DB.list.filter(c => c.league === league);
  const pick = (pos, lo, hi, n) => {
    const cand = U.shuffle(r, pool.filter(c => (c.pos === pos) && c.r >= lo && c.r <= hi));
    return cand.slice(0, n);
  };
  const keys = [];
  const add = arr => arr.forEach(c => { if (!keys.includes(c.k)) keys.push(c.k); });
  add(pick('GK', 66, 77, 2)); add(pick('CB', 66, 78, 4)); add(pick('LB', 65, 77, 2)); add(pick('RB', 65, 77, 2));
  add(pick('CDM', 66, 78, 1)); add(pick('CM', 66, 78, 3)); add(pick('CAM', 66, 78, 1)); add(pick('LW', 65, 78, 1)); add(pick('RW', 65, 78, 1));
  add(pick('LM', 65, 77, 1)); add(pick('RM', 65, 77, 1)); add(pick('ST', 66, 79, 3));
  /* 1 lepší hráč na začiatok */
  const star = U.shuffle(r, pool.filter(c => c.r >= 79 && c.r <= 82));
  if (star.length) add([star[0]]);
  /* doplň do 23 */
  const more = U.shuffle(r, pool.filter(c => c.r >= 64 && c.r <= 76));
  for (const c of more) { if (keys.length >= 23) break; add([c]); }
  for (const k of keys) S.addItem(k, 0, true);
  const sq = S.newSquad(S.st.name);
  sq.f = '4-3-3';
  S.autoSquad(sq);
  S.st.active = 0;
};

/* =====================================================================
   BALÍČKY
   ===================================================================== */
const Packs = {};
Packs.def = k => C.allPacks()[k];
Packs.sampleBase = function (r, tier, rare, minR, maxR) {
  const lo = Math.max(minR || 0, tier === 'gold' ? 75 : tier === 'silver' ? 65 : 40);
  const hi = Math.min(maxR || 99, tier === 'gold' ? 99 : tier === 'silver' ? 74 : 64);
  const rates = []; const ws = [];
  for (let x = lo; x <= hi; x++) {
    const arr0 = DB.buckets[tier][0][x] || [], arr1 = DB.buckets[tier][1][x] || [];
    const n = rare === 1 ? arr1.length : rare === 0 ? arr0.length : arr0.length + arr1.length;
    if (!n) continue;
    let w = tier === 'gold' ? Math.exp(-(x - lo) * 0.5) * Math.sqrt(n) : Math.sqrt(n);
    rates.push(x); ws.push(w);
  }
  if (!rates.length) return null;
  let tot = ws.reduce((a, b) => a + b, 0), q = r() * tot, rating = rates[rates.length - 1];
  for (let i = 0; i < rates.length; i++) { q -= ws[i]; if (q <= 0) { rating = rates[i]; break; } }
  const arr = rare === 1 ? DB.buckets[tier][1][rating] : rare === 0 ? DB.buckets[tier][0][rating] : (DB.buckets[tier][0][rating] || []).concat(DB.buckets[tier][1][rating] || []);
  return arr[Math.floor(r() * arr.length)];
};
Packs.sampleSpecial = function (r, minR) {
  const av = Promo.available().map(k => Cards.get(k)).filter(c => c && !c.legend && c.r >= (minR || 0));
  if (!av.length) return null;
  return U.weighted(r, [av[Math.floor(r() * av.length)], av[Math.floor(r() * av.length)], av[Math.floor(r() * av.length)]], c => Math.exp(-(c.r - 80) * 0.25));
};
Packs.sampleLegend = function (r, kind, maxR) {
  const pool = (kind === 'hero' ? DB.heroes : DB.icons).filter(c => !maxR || c.r <= maxR);
  const c = U.weighted(r, pool, x => Math.exp(-(x.r - 85) * 0.45));
  /* malá šanca na promo verziu Ikony */
  if (!maxR && r() < 0.15) {
    const promoLeg = Promo.available().map(k => Cards.get(k)).filter(x => x && x.legend === kind);
    if (promoLeg.length) return promoLeg[Math.floor(r() * promoLeg.length)];
  }
  return c;
};
Packs.open = function (key) {
  const P = Packs.def(key);
  const r = U.rng(Date.now() + ':' + key + ':' + S.st.nextUid);
  const cards = [];
  const p = Promo.period();
  if (P.pick) {
    /* ponuka sa uloží – zatvorenie a nové otvorenie ukáže tých istých hráčov */
    S.st.pickLock = S.st.pickLock || {};
    const lock = S.st.pickLock[key];
    if (lock && lock.opts && lock.opts.every(k => Cards.get(k))) return { pick: true, opts: lock.opts.slice(), tr: P.tr };
    const [n, lo, hi, kind] = P.pick; const opts = []; let guard = 0;
    while (opts.length < n && guard++ < 200) {
      let c;
      if (kind === 'icon') c = Packs.sampleLegend(r, 'icon', hi < 99 ? hi : 0);
      else if (kind === 'hero') c = Packs.sampleLegend(r, 'hero', 0);
      else c = r() < 0.08 ? Packs.sampleSpecial(r, lo) : Packs.sampleBase(r, 'gold', null, lo, hi);
      if (c && !opts.find(o => o.k === c.k)) opts.push(c);
    }
    S.st.pickLock[key] = { opts: opts.map(c => c.k), at: Date.now() }; S.save();
    return { pick: true, opts: opts.map(c => c.k), tr: P.tr };
  }
  for (const [n, tier, rare, minR, maxR] of P.slots) {
    for (let i = 0; i < n; i++) {
      let c = null;
      if (tier === 'promo') { const t = Promo.team(p).map(Cards.get).filter(Boolean); c = U.weighted(r, t, x => Math.exp(-(x.r - 85) * 0.3) * (x.legend ? 0.15 : 1)); }
      else if (tier === 'totw') { const t = Promo.totw(p).map(Cards.get).filter(Boolean); c = U.weighted(r, t, x => Math.exp(-(x.r - 80) * 0.3)); }
      else if (P.sp && tier === 'gold' && r() < P.sp) c = Packs.sampleSpecial(r, minR);
      if (!c) c = Packs.sampleBase(r, tier, rare, minR, maxR);
      if (c) cards.push(c.k);
    }
  }
  if (P.icon && r() < P.icon) {
    const leg = Packs.sampleLegend(r, r() < 0.7 ? 'icon' : 'hero', 0);
    if (leg) cards[cards.length - 1] = leg.k;
  }
  /* spotrebné predmety */
  const extras = [];
  if (r() < 0.12) extras.push(r() < 0.5 ? 'poschange' : 'chemstyle');
  return { pick: false, cards, extras, tr: P.tr };
};
Packs.receive = function (res) {
  /* pridá karty do „Nepriradené“ a vráti uid */
  const uids = [];
  for (const k of res.cards) { const it = S.addItem(k, res.tr, false); if (it) uids.push(it.u); }
  for (const e of res.extras || []) S.st.cons[e] = (S.st.cons[e] || 0) + 1;
  S.st.stats.packs++;
  Obj.ev('pack_open', 1);
  S.addXp(10);
  return uids;
};
Packs.best = keys => keys.map(Cards.get).filter(Boolean).sort((a, b) => (b.legend ? 1 : 0) - (a.legend ? 1 : 0) || (b.special ? 1 : 0) - (a.special ? 1 : 0) || b.r - a.r)[0];

/* =====================================================================
   PRESTUPOVÝ TRH
   ===================================================================== */
const Market = {};
Market.search = function (f) {
  const all = DB.list.concat(DB.icons, DB.heroes);
  const specials = Promo.available().map(Cards.get).filter(Boolean);
  let pool;
  if (f.q === 'special') pool = specials.filter(c => !c.legend);
  else if (f.q === 'icon') pool = DB.icons.concat(specials.filter(c => c.legend === 'icon'));
  else if (f.q === 'hero') pool = DB.heroes.concat(specials.filter(c => c.legend === 'hero'));
  else if (f.q) pool = DB.list.filter(c => c.tier === f.q);
  else pool = all.concat(specials);
  const nq = f.name ? U.norm(f.name) : '';
  const res = pool.filter(c => {
    if (nq && U.norm(c.n).indexOf(nq) < 0 && U.norm(c.fn).indexOf(nq) < 0) return false;
    if (f.rare === '1' && !c.rare) return false;
    if (f.rare === '0' && c.rare) return false;
    if (f.pos && c.pos !== f.pos && !(f.alt && c.alt.includes(f.pos))) return false;
    if (f.league && c.league !== f.league) return false;
    if (f.nat && c.nat !== f.nat) return false;
    if (f.club && c.club !== f.club) return false;
    if (f.ed && c.ed !== f.ed) return false;
    if (f.g !== undefined && f.g !== '' && c.g !== +f.g) return false;
    if (f.minR && c.r < +f.minR) return false;
    if (f.maxR && c.r > +f.maxR) return false;
    if (f.ps && !c.ps.find(x => x.n === f.ps)) return false;
    if (f.foot && String(c.ft) !== f.foot) return false;
    if (f.sm && c.sm < +f.sm) return false;
    if (f.wf && c.wf < +f.wf) return false;
    if (f.maxAge && c.age > +f.maxAge) return false;
    return true;
  });
  const seed = Math.floor(Date.now() / 45000) + ':' + JSON.stringify(f);
  const r = U.rng(seed);
  let listings = [];
  for (const c of res.slice(0, 4000)) {
    const mv = Price.now(c);
    if (f.minP && mv * 1.2 < +f.minP) continue;
    if (f.maxP && mv * 0.9 > +f.maxP) continue;
    const scarce = c.legend ? 0.5 : c.special ? 0.7 : c.r >= 88 ? 0.6 : 1;
    const n = r() < scarce ? 1 + Math.floor(r() * (c.r >= 85 ? 2 : 4)) : 0;
    for (let i = 0; i < n; i++) {
      const bargain = r() < 0.05;
      const bin = U.roundPrice(mv * (bargain ? 0.86 + r() * 0.08 : 0.98 + r() * 0.22));
      if (f.minP && bin < +f.minP) continue;
      if (f.maxP && bin > +f.maxP) continue;
      const exp = 60000 + Math.floor(r() * 3600000);
      listings.push({ id: c.k + ':' + i + ':' + seed, k: c.k, bin, start: U.roundPrice(bin * (0.75 + r() * 0.15)), exp, expAt: Date.now() + exp, bargain });
    }
  }
  const sorts = { pa: (a, b) => a.bin - b.bin, pd: (a, b) => b.bin - a.bin, ra: (a, b) => Cards.get(a.k).r - Cards.get(b.k).r, rd: (a, b) => Cards.get(b.k).r - Cards.get(a.k).r, ex: (a, b) => a.exp - b.exp };
  listings.sort(sorts[f.sort || 'ex']);
  return listings.slice(0, 120);
};
Market.buy = function (lst) {
  if (!S.unlocked('market')) return { ok: false, msg: 'Prestupový trh sa odomkne na úrovni ' + C.featureLevel('market') + '.' };
  if (S.st.coins < lst.bin) return { ok: false, msg: 'Nemáš dosť mincí.' };
  if (lst.bargain && Math.random() < 0.45) return { ok: false, msg: 'Niekto bol rýchlejší! Kartu kúpil iný hráč.' };
  S.st.coins -= lst.bin;
  const it = S.addItem(lst.k, 1, false);
  S.st.stats.bought++;
  Obj.ev('market_buy', 1);
  return { ok: true, it };
};
Market.saleModel = function (c, start, bin, dur, now) {
  const mv = Price.now(c);
  const r = Math.random;
  const ratio = bin / mv;
  let pSell = ratio <= 1 ? 0.97 : ratio <= 1.1 ? 0.85 : ratio <= 1.25 ? 0.5 : ratio <= 1.5 ? 0.15 : 0.02;
  let price = bin;
  if (start < mv * 0.95 && r() < 0.8) { price = Math.max(start, U.roundPrice(Math.min(bin, mv * (0.9 + r() * 0.1)))); pSell = Math.max(pSell, 0.92); }
  if (r() > pSell) return { saleAt: null, price: 0 };
  let lo, hi; // minúty
  if (mv < 2000) { lo = 0.25; hi = 2; } else if (mv < 20000) { lo = 0.5; hi = 6; } else if (mv < 100000) { lo = 1; hi = 15; } else if (mv < 500000) { lo = 2; hi = 90; } else { lo = 2; hi = 300; }
  let mins = Math.exp(Math.log(lo) + r() * (Math.log(hi) - Math.log(lo)));
  if (ratio > 1) mins *= 1 + (ratio - 1) * 4;
  const at = now + mins * 60000;
  if (at > now + dur) return { saleAt: null, price: 0 };
  return { saleAt: at, price };
};
Market.list = function (u, start, bin, durMs) {
  const it = S.item(u);
  if (!it || !it.t) return { ok: false, msg: 'Táto karta je neobchodovateľná.' };
  if (!S.unlocked('market')) return { ok: false, msg: 'Prestupový trh je zamknutý.' };
  if (!S.st.tl.some(x => x.u === u) && S.st.tl.length >= C.TL_MAX) return { ok: false, msg: 'Prestupová listina je plná (max ' + C.TL_MAX + ').' };
  const c = S.card(u);
  const [lo, hi] = Price.range(c);
  if (bin < lo || bin > hi) return { ok: false, msg: 'Cena musí byť v rozsahu ' + U.fmt(lo) + ' – ' + U.fmt(hi) + '.' };
  if (start > bin) start = bin;
  const now = Date.now();
  const m = Market.saleModel(c, start, bin, durMs, now);
  S.st.tl = S.st.tl.filter(x => x.u !== u);
  S.st.tl.push({ u, start, bin, at: now, dur: durMs, saleAt: m.saleAt, price: m.price, st: 'active' });
  for (const sq of S.st.squads) { sq.xi = sq.xi.map(x => (x === u ? null : x)); sq.bench = sq.bench.map(x => (x === u ? null : x)); }
  it.l = 'tl';
  S.st.unassigned = S.st.unassigned.filter(x => x !== u);
  Obj.ev('market_list', 1);
  return { ok: true };
};
Market.addToTL = function (u) { // presun bez listovania
  const it = S.item(u);
  if (!it || !it.t) return false;
  if (S.st.tl.length >= C.TL_MAX) return false;
  S.st.tl.push({ u, start: 0, bin: 0, at: 0, dur: 0, saleAt: null, price: 0, st: 'idle' });
  for (const sq of S.st.squads) { sq.xi = sq.xi.map(x => (x === u ? null : x)); sq.bench = sq.bench.map(x => (x === u ? null : x)); }
  it.l = 'tl';
  S.st.unassigned = S.st.unassigned.filter(x => x !== u);
  return true;
};
Market.process = function () {
  /* dopočíta predaje (aj keď bola hra zavretá) */
  const now = Date.now(); const sold = [];
  for (const l of S.st.tl) {
    if (l.st !== 'active') continue;
    if (l.saleAt && l.saleAt <= now) {
      l.st = 'sold';
      const net = Math.floor(l.price * (1 - C.TAX));
      S.addCoins(net);
      S.st.stats.sold++;
      const c = S.card(l.u);
      sold.push({ n: c ? c.n : '?', price: l.price, net });
      l.net = net;
    } else if (now >= l.at + l.dur) l.st = 'expired';
  }
  return sold;
};
Market.clearSold = function () {
  const soldU = S.st.tl.filter(l => l.st === 'sold').map(l => l.u);
  S.st.tl = S.st.tl.filter(l => l.st !== 'sold');
  for (const u of soldU) delete S.st.items[u];
};
Market.unlist = function (u) {
  const l = S.st.tl.find(x => x.u === u);
  if (!l || l.st === 'sold') return false;
  S.st.tl = S.st.tl.filter(x => x.u !== u);
  const it = S.item(u); it.l = 'club';
  if (S.clubHasDup(it)) { it.l = 'unassigned'; S.st.unassigned.push(u); }
  return true;
};

/* =====================================================================
   CIELE
   ===================================================================== */
const Obj = {};
Obj.today = () => { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
Obj.refresh = function () {
  const o = S.st.obj;
  if (o.daily.day !== Obj.today()) { o.daily = { day: Obj.today(), prog: {}, claimed: {} }; Obj.ev('login', 1); }
  const cy = Promo.cycle();
  if (o.weekly.cycle !== cy) {
    const r = U.rng('wk' + cy);
    const L = U.pick(r, C.WEEKLY_LEAGUES), N = U.pick(r, C.WEEKLY_NATIONS);
    o.weekly = {
      cycle: cy, prog: {}, claimed: {},
      list: C.WEEKLY_TEMPLATES.map((t, i) => ({ id: 'w' + i, n: t.n.replace('{L}', L).replace('{N}', U.nationName(N)), d: t.d.replace('{L}', L).replace('{N}', U.nationName(N)), ev: t.ev, t: t.t, rew: t.rew, L, N }))
    };
  }
};
Obj.ev = function (ev, n, ctx) {
  const o = S.st.obj;
  if (!o) return;
  for (const f of C.FOUNDATIONS) if (f.ev === ev && !o.foundClaimed[f.id]) o.found[f.id] = Math.min(f.t, (o.found[f.id] || 0) + n);
  for (const d of C.DAILY) if (d.ev === ev && !o.daily.claimed[d.id]) o.daily.prog[d.id] = Math.min(d.t, (o.daily.prog[d.id] || 0) + n);
  for (const w of o.weekly.list || []) {
    if (o.weekly.claimed[w.id]) continue;
    let match = w.ev === ev;
    if (ev === 'goal_league' && w.ev === 'goal_league') match = ctx && ctx.league === w.L;
    if (ev === 'assist_league' && w.ev === 'assist_league') match = ctx && ctx.league === w.L;
    if (ev === 'goal_nation' && w.ev === 'goal_nation') match = ctx && ctx.nat === w.N;
    if (match) o.weekly.prog[w.id] = Math.min(w.t, (o.weekly.prog[w.id] || 0) + n);
  }
};
Obj.claimable = function () {
  const o = S.st.obj; let n = 0;
  for (const f of C.FOUNDATIONS) if (!o.foundClaimed[f.id] && (o.found[f.id] || 0) >= f.t) n++;
  for (const d of C.DAILY) if (!o.daily.claimed[d.id] && (o.daily.prog[d.id] || 0) >= d.t) n++;
  for (const w of o.weekly.list || []) if (!o.weekly.claimed[w.id] && (o.weekly.prog[w.id] || 0) >= w.t) n++;
  return n;
};
Obj.claim = function (kind, id) {
  const o = S.st.obj;
  let def, prog, claimed;
  if (kind === 'f') { def = C.FOUNDATIONS.find(x => x.id === id); prog = o.found[id] || 0; claimed = o.foundClaimed; }
  else if (kind === 'd') { def = C.DAILY.find(x => x.id === id); prog = o.daily.prog[id] || 0; claimed = o.daily.claimed; }
  else { def = o.weekly.list.find(x => x.id === id); prog = o.weekly.prog[id] || 0; claimed = o.weekly.claimed; }
  if (!def || claimed[id] || prog < def.t) return null;
  claimed[id] = 1;
  return S.grant(def.rew, def.n);
};

/* =====================================================================
   VÝZVY (SBC)
   ===================================================================== */
const SBC = {};
SBC.playerSbcs = function () {
  /* hráčske a ikonové SBC aktuálnej promo udalosti */
  const p = Promo.period();
  const ed = Promo.edOf(p);
  const team = Promo.team(p).map(Cards.get).filter(c => c && !c.legend).sort((a, b) => b.r - a.r);
  const out = [];
  const r = U.rng('psbc' + p);
  const picks = [team[2], team[5 + Math.floor(r() * 5)]].filter(Boolean);
  for (const c of picks) {
    const t = Math.min(88, c.r - 5);
    out.push({ id: 'p_' + c.k, n: c.n, d: 'Získaj špeciálnu kartu ' + c.n + ' z edície ' + C.EDITIONS[ed].n + '.', rep: false, player: c.k, exp: Promo.nextAt(),
      squads: [{ n: 'Hodnotenie ' + (t - 1), f: '4-3-3', req: { n: 11, tr: t - 1, chem: 15 } }, { n: 'Hodnotenie ' + t, f: '4-4-2', req: { n: 11, tr: t, rare: 4, chem: 18 } }].concat(c.r >= 90 ? [{ n: 'Hodnotenie ' + (t + 1), req: { n: 11, tr: t + 1, leagues: { min: 3 } } }] : []),
      rew: { item: c.k } });
  }
  const legs = Promo.team(p).map(Cards.get).filter(c => c && c.legend);
  if (legs[0]) {
    const c = legs[0]; const t = Math.min(89, c.r - 4);
    out.push({ id: 'p_' + c.k, n: c.n, d: (c.legend === 'icon' ? 'Ikona' : 'Hrdina') + ' z edície ' + C.EDITIONS[ed].n + '.', rep: false, player: c.k, exp: Promo.nextAt(),
      squads: [{ n: 'Ikonický základ', req: { n: 11, tr: t - 2 } }, { n: 'Hodnotenie ' + (t - 1), req: { n: 11, tr: t - 1 } }, { n: 'Hodnotenie ' + t, req: { n: 11, tr: t } }, { n: 'Ligy a národy', req: { n: 11, tr: t - 1, nations: { min: 5 }, leagues: { min: 3 } } }],
      rew: { item: c.k } });
  }
  return out;
};
SBC.all = function () {
  return { players: SBC.playerSbcs(), daily: (typeof DailySBC !== 'undefined' ? DailySBC.list() : []), upgrades: C.SBC_UPGRADES, hybrid: C.SBC_HYBRID, score: C.SBC_SCORE };
};
SBC.find = function (id) {
  const a = SBC.all();
  return a.players.concat(a.daily, a.upgrades, a.hybrid).find(s => s.id === id);
};
SBC.check = function (req, cards, slots) {
  const res = [];
  const filled = cards.filter(Boolean);
  const add = (ok, txt) => res.push({ ok, txt });
  add(filled.length >= (req.n || 11), 'Počet hráčov: ' + filled.length + '/' + (req.n || 11));
  if (req.tr) { const tr = Chem.rating(cards); add(tr >= req.tr, 'Hodnotenie tímu: min. ' + req.tr + ' (' + tr + ')'); }
  const cnt = key => { const m = {}; filled.forEach(c => { m[c[key]] = (m[c[key]] || 0) + 1; }); return m; };
  if (req.leagues) { const n = Object.keys(cnt('league')).length; if (req.leagues.min) add(n >= req.leagues.min, 'Ligy: min. ' + req.leagues.min + ' (' + n + ')'); if (req.leagues.max) add(n <= req.leagues.max, 'Ligy: max. ' + req.leagues.max + ' (' + n + ')'); }
  if (req.nations) { const n = Object.keys(cnt('nat')).length; if (req.nations.min) add(n >= req.nations.min, 'Národnosti: min. ' + req.nations.min + ' (' + n + ')'); if (req.nations.max) add(n <= req.nations.max, 'Národnosti: max. ' + req.nations.max + ' (' + n + ')'); }
  if (req.sameLeague) { const n = Math.max(0, ...Object.values(cnt('league'))); add(n >= req.sameLeague, 'Hráči z jednej ligy: min. ' + req.sameLeague + ' (' + n + ')'); }
  if (req.sameNation) { const n = Math.max(0, ...Object.values(cnt('nat'))); add(n >= req.sameNation, 'Rovnaká národnosť: min. ' + req.sameNation + ' (' + n + ')'); }
  if (req.sameClub) { const n = Math.max(0, ...Object.values(cnt('club'))); add(n >= req.sameClub, 'Hráči z jedného klubu: min. ' + req.sameClub + ' (' + n + ')'); }
  if (req.chem) { const sl = slots || C.FORMATIONS[req.f || '4-4-2'].map(s => s[0]); const ch = Chem.calc(cards.concat(new Array(11).fill(null)).slice(0, 11), sl).total; add(ch >= req.chem, 'Chémia tímu: min. ' + req.chem + ' (' + ch + ')'); }
  if (req.rare) { const n = filled.filter(c => c.rare).length; add(n >= req.rare, 'Vzácni hráči: min. ' + req.rare + ' (' + n + ')'); }
  for (const t of ['bronze', 'silver', 'gold']) if (req[t]) { const n = filled.filter(c => c.tier === t && !c.special).length; add(n >= req[t], ({ bronze: 'Bronzoví', silver: 'Strieborní', gold: 'Zlatí' })[t] + ' hráči: ' + n + '/' + req[t]); }
  return { ok: res.every(x => x.ok), lines: res };
};
SBC.candidates = function () {
  /* predmety použiteľné vo výzvach (klub mimo aktívneho tímu + úložisko + nepriradené) */
  return Object.values(S.st.items).filter(it => (it.l === 'club' && !S.inActiveSquad(it.u)) || it.l === 'storage' || it.l === 'unassigned');
};
SBC.autofill = function (req, chosen) {
  const used = new Set(chosen.filter(Boolean));
  let pool = SBC.candidates().filter(it => !used.has(it.u)).map(it => ({ u: it.u, c: S.card(it.u) })).filter(x => x.c);
  /* uprednostni neobchodovateľné a lacné */
  const val = x => Price.now(x.c) * (S.item(x.u).t ? 1 : 0.6) * (S.item(x.u).l === 'storage' ? 0.4 : 1);
  pool.sort((a, b) => val(a) - val(b));
  const out = chosen.slice();
  const tier = req.bronze ? 'bronze' : req.silver ? 'silver' : req.gold ? 'gold' : null;
  if (tier) pool = pool.filter(x => x.c.tier === tier && !x.c.special);
  const target = req.tr || 0;
  const free = () => out.map((x, i) => (x ? -1 : i)).filter(i => i >= 0);
  for (const i of free()) {
    const curCards = out.filter(Boolean).map(u => S.card(u));
    const remaining = free().length;
    const need = target ? (target * 11 - curCards.reduce((a, c) => a + c.r, 0)) / remaining : 0;
    let pickIdx = pool.findIndex(x => !target || x.c.r >= Math.floor(need) - 1);
    if (req.rare && out.filter(Boolean).map(u => S.card(u)).filter(c => c.rare).length < req.rare) {
      const ri = pool.findIndex(x => x.c.rare && (!target || x.c.r >= Math.floor(need) - 1));
      if (ri >= 0) pickIdx = ri;
    }
    if (pickIdx < 0) pickIdx = pool.length - 1;
    if (pickIdx < 0) break;
    out[i] = pool[pickIdx].u;
    pool.splice(pickIdx, 1);
  }
  return out;
};
/* rozmiestni hráčov na pozície formácie (kvôli chémii) */
SBC.arrange = function (uids, f) {
  const slots = C.FORMATIONS[f || '4-4-2'].map(s => s[0]);
  const items = uids.filter(Boolean).map(u => ({ u, c: S.card(u) }));
  const res = Sim.bestXI(items, slots, x => x.c, 'u').xi;
  const rest = items.filter(x => !res.includes(x.u)).map(x => x.u);
  return res.map(u => u || rest.shift() || null);
};
SBC.submit = function (sbc, sqIdx, uids) {
  const cards = uids.map(u => (u ? S.card(u) : null));
  const chk = SBC.check(sbc.squads[sqIdx].req, cards, C.FORMATIONS[sbc.squads[sqIdx].f || '4-4-2'].map(s => s[0]));
  if (!chk.ok) return { ok: false, msg: 'Nesplnené požiadavky.' };
  for (const u of uids) if (u) S.removeItem(u);
  const pr = S.st.sbc.prog[sbc.id] = S.st.sbc.prog[sbc.id] || [];
  pr[sqIdx] = 1;
  S.addXp(30);
  const allDone = sbc.squads.every((_, i) => pr[i]);
  let got = [];
  if (allDone) {
    got = S.grant(sbc.rew, sbc.n);
    S.st.sbc.done[sbc.id] = (S.st.sbc.done[sbc.id] || 0) + 1;
    delete S.st.sbc.prog[sbc.id];
    S.st.stats.sbc++;
    Obj.ev('sbc_done', 1);
  }
  return { ok: true, allDone, got };
};
SBC.available = sbc => sbc.rep || !S.st.sbc.done[sbc.id];
SBC.submitScore = function (def, uids) {
  const total = uids.reduce((a, u) => a + C.itemScore(S.card(u)), 0);
  if (total < def.score) return { ok: false, msg: 'Nedostatočné skóre.' };
  for (const u of uids) S.removeItem(u);
  const got = S.grant(def.rew, def.n);
  S.st.sbc.done[def.id] = (S.st.sbc.done[def.id] || 0) + 1;
  S.st.stats.sbc++; Obj.ev('sbc_done', 1); S.addXp(30);
  return { ok: true, got };
};

/* =====================================================================
   EVOLÚCIE
   ===================================================================== */
const Evo = {};
Evo.eligible = function (def, it) {
  const c = S.card(it.u);
  if (!c || c.legend) return false;
  if (it.evo && !it.evo.done) return false;
  if (it.evo && it.evo.done && it.evo.id === def.id) return false;
  const q = def.req;
  if (q.maxR && c.r > q.maxR) return false;
  if (q.pos && !q.pos.includes(c.pos)) return false;
  if (q.maxFacet && c.f[q.maxFacet[0]] > q.maxFacet[1]) return false;
  if (q.tier && (c.tier !== q.tier || c.special)) return false;
  if (q.maxAge && c.age > q.maxAge) return false;
  return true;
};
Evo.start = function (def, u) {
  const it = S.item(u);
  if (!Evo.eligible(def, it)) return { ok: false, msg: 'Táto karta nespĺňa požiadavky.' };
  if (!S.spend(def.cost)) return { ok: false, msg: 'Nemáš dosť mincí alebo FC Pointov.' };
  const prevUp = it.evo && it.evo.up ? it.evo.up : null;
  it.t = 0; // evolúcia robí kartu neobchodovateľnou
  it.evo = { id: def.id, lvl: 0, prog: 0, branch: null, done: false, up: prevUp || { r: 0, f: [0, 0, 0, 0, 0, 0], ps: [], pos: [] } };
  S.st.tl = S.st.tl.filter(x => x.u !== u);
  if (it.l === 'tl') it.l = 'club';
  Obj.ev('evo_start', 1);
  return { ok: true };
};
Evo.levelDef = function (def, it) {
  const L = def.levels[it.evo.lvl];
  if (!L) return null;
  if (L.choose) return it.evo.branch != null ? L.choose[it.evo.branch] : { choose: L.choose };
  return L;
};
Evo.progress = function (u, ev, n) {
  const it = S.item(u);
  if (!it || !it.evo || it.evo.done) return null;
  const def = C.EVOS.find(d => d.id === it.evo.id);
  if (!def) return null;
  const L = Evo.levelDef(def, it);
  if (!L || L.choose || L.task.ev !== ev) return null;
  it.evo.prog += n;
  if (it.evo.prog >= L.task.t) {
    const up = it.evo.up;
    up.r = (up.r || 0) + (L.up.r || 0);
    up.f = up.f.map((v, i) => v + ((L.up.f || [])[i] || 0));
    up.ps = (up.ps || []).concat(L.up.ps || []);
    up.pos = (up.pos || []).concat(L.up.pos || []);
    it.evo.lvl++; it.evo.prog = 0; it.evo.branch = null;
    if (it.evo.lvl >= def.levels.length) { it.evo.done = true; S.st.evo.done[def.id] = (S.st.evo.done[def.id] || []).concat([u]); }
    return { lvlUp: true, done: it.evo.done, n: S.card(u).n };
  }
  return null;
};

/* =====================================================================
   GALÉRIA
   ===================================================================== */
const Gallery = {};
Gallery.setCards = function (set) {
  const best = new Map();
  for (const k in S.st.owned) {
    const c = Cards.get(k);
    if (!c) continue;
    const f = set.f;
    if (f.league && c.league !== f.league) continue;
    if (f.nation && c.nat !== f.nation) continue;
    if (f.tier && (c.tier !== f.tier || c.special)) continue;
    if (f.special && (!c.special || c.legend)) continue;
    if (f.iconHero && !c.legend) continue;
    const prev = best.get(c.id);
    if (!prev || prev.r < c.r) best.set(c.id, c);
  }
  return Array.from(best.values()).sort((a, b) => b.r - a.r).slice(0, 11);
};
Gallery.grade = function (cards) {
  if (cards.length < 11) return null;
  const avg = cards.reduce((a, c) => a + c.r, 0) / 11;
  for (const [g, min, tok] of C.GALLERY_GRADES) if (avg >= min) return { g, tok, avg };
  return null;
};
Gallery.regrade = function (set) {
  const cards = Gallery.setCards(set);
  const gr = Gallery.grade(cards);
  if (!gr) return { ok: false, msg: 'Sada potrebuje 11 hráčov.' };
  const prev = S.st.gallery.grades[set.id];
  const prevTok = prev ? (C.GALLERY_GRADES.find(x => x[0] === prev) || [0, 0, 0])[2] : 0;
  const gain = Math.max(0, gr.tok - prevTok);
  S.st.gallery.grades[set.id] = gr.g;
  S.st.gallery.tokens += gain;
  S.st.gallery.score += gain;
  if (gain > 0) S.addXp(40);
  Obj.ev('gallery_grade', 1);
  return { ok: true, g: gr.g, gain };
};
Gallery.isReady = function (set) {
  const gr = Gallery.grade(Gallery.setCards(set)); if (!gr) return false;
  const prev = S.st.gallery.grades[set.id];
  const prevTok = prev ? (C.GALLERY_GRADES.find(x => x[0] === prev) || [0, 0, 0])[2] : 0;
  return gr.tok > prevTok;
};
Gallery.readyCount = () => (S.unlocked('gallery') ? C.GALLERY_SETS.filter(Gallery.isReady).length : 0);
Gallery.level = () => 1 + Math.floor(S.st.gallery.score / 100);
