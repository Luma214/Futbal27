/* =====================================================================
   Football 27 – SQUAD BUILDER SHOWDOWN S KOLESOM ŠŤASTIA (v1.9.2)
   Dvaja hráči skladajú tím po častiach (brankár, obrana, stred, útok).
   Koleso určí podmienku, hráči sa vyberajú potajomky z celej databázy,
   súper hádá – uhádnutý hráč sa zmení na bronzového. Na konci zápas.
   · Online: otázky a odpovede cez hotové tlačidlá (bez chatu)
   · Spolu: kamaráti/rodina – otázky ústne, v hre len tipy
   Server (sbsd_*) drží výbery v tajnosti a vyhodnocuje tipy.
   Nič neberie ani nedáva – tvoj klub, karty a mince sa nemenia.
   ===================================================================== */
'use strict';
const SB = { g: null, id: null, sel: {}, tips: {}, spun: {}, answered: {}, skew: 0, loop: null, started: {}, seenInv: {}, poolCache: null };

/* ---------- údaje ---------- */
SB.NATS = ['Brazil', 'France', 'England', 'Spain', 'Argentina', 'Germany', 'Portugal', 'Holland', 'Italy', 'Belgium', 'Croatia', 'Uruguay', 'Colombia', 'United States', 'Japan', 'Morocco', 'Senegal', 'Nigeria', 'Denmark', 'Norway', 'Sweden', 'Poland'];
SB.LEAGUES = ['Premier League', 'LALIGA EA SPORTS', 'Bundesliga', 'Serie A Enilive', "Ligue 1 McDonald's", 'Eredivisie', 'Liga Portugal', 'Barclays WSL', 'Liga F Moeve', 'NWSL', 'Trendyol Süper Lig', 'ROSHN Saudi League', 'MLS'];
SB.CLUBS = ['Real Madrid', 'FC Barcelona', 'Manchester City', 'FC Bayern München', 'Paris SG', 'Liverpool', 'Arsenal', 'Chelsea', 'Juventus', 'Borussia Dortmund', 'Atlético de Madrid', 'Manchester Utd', 'SSC Napoli', 'Leverkusen'];
SB.SA = ['Brazil', 'Argentina', 'Uruguay', 'Colombia', 'Chile', 'Ecuador', 'Paraguay', 'Peru', 'Venezuela', 'Bolivia'];
SB.EU = ['Spain', 'France', 'Norway', 'Belgium', 'England', 'Portugal', 'Italy', 'Poland', 'Georgia', 'Slovenia', 'Holland', 'Germany', 'Switzerland', 'Denmark', 'Sweden', 'Hungary', 'Scotland', 'Republic of Ireland', 'Croatia', 'Turkey', 'Austria', 'Serbia', 'Iceland', 'Greece', 'Slovakia', 'Czech Republic', 'Russia', 'Kosovo', 'Armenia', 'Wales', 'Bosnia and Herzegovina', 'Ukraine', 'Romania', 'Finland', 'Albania', 'Northern Ireland', 'Montenegro', 'Luxembourg', 'North Macedonia', 'Bulgaria', 'Azerbaijan', 'Estonia', 'Lithuania', 'Cyprus', 'Malta', 'Latvia', 'Andorra', 'Kazakhstan', 'Moldova', 'Faroe Islands', 'Belarus', 'Liechtenstein', 'Gibraltar'];
SB.LINES = ['gk', 'def', 'mid', 'att'];
SB.LINE_N = { gk: '🧤 Brankár', def: '🛡️ Obrana', mid: '⚙️ Stred', att: '⚡ Útok' };
/* koleso: 20 políčok */
SB.WHEEL = ['sp', 'nat', 'rmax', 'ed', 'lg', 'sp', 'club', 'rrange', 'nat', 'g', 'sp', 'ed', 'rmin', 'lg', 'bad', 'sp', 'nat', 'club', 'ed', 'free'];
SB.SEG = {
  sp: { ico: '🌟', col: '#7c3aed', n: 'Špeciálna' }, ed: { ico: '🎨', col: '#db2777', n: 'Edícia' }, rmax: { ico: '⬇️', col: '#0891b2', n: 'Rating max' },
  rrange: { ico: '↔️', col: '#0e7490', n: 'Rating od–do' }, rmin: { ico: '⬆️', col: '#0369a1', n: 'Rating min' }, nat: { ico: '🏳️', col: '#16a34a', n: 'Krajina' },
  lg: { ico: '🏟️', col: '#ca8a04', n: 'Liga' }, club: { ico: '🔴', col: '#dc2626', n: 'Klub' }, g: { ico: '👫', col: '#9333ea', n: 'Muž / žena' },
  bad: { ico: '😬', col: '#57534e', n: 'Smola' }, free: { ico: '🎁', col: '#059669', n: 'Voľný výber' }
};
/* otázky áno/nie (online) – odpovedá hra automaticky podľa skutočnej karty */
SB.Q = [
  { id: 'r85', t: 'Má rating 85 alebo viac?', f: c => c.r >= 85 },
  { id: 'r80', t: 'Má rating 80 alebo viac?', f: c => c.r >= 80 },
  { id: 'fem', t: 'Je to žena?', f: c => c.g === 1 },
  { id: 'sp', t: 'Je to špeciálna (farebná) karta?', f: c => !!c.special },
  { id: 'eu', t: 'Je z Európy?', f: c => SB.EU.includes(c.nat) },
  { id: 'sa', t: 'Je z Južnej Ameriky?', f: c => SB.SA.includes(c.nat) },
  { id: 'old', t: 'Je starší ako 28 rokov?', f: c => (c.age || 25) > 28 },
  { id: 'left', t: 'Je ľavák?', f: c => c.ft === 1 },
  { id: 'eng', t: 'Hrá v Anglicku?', f: c => /Premier League|Barclays WSL|EFL/.test(c.league || '') }
];
SB.q = id => SB.Q.find(x => x.id === id) || { t: id, f: () => false };

/* ---------- pool všetkých kariet (rovnaký pre oboch hráčov) ---------- */
SB.pool = function (p0) {
  if (SB.poolCache && SB.poolCache.p0 === p0) return SB.poolCache;
  const keys = new Set();
  const list = [];
  const add = c => { if (c && !keys.has(c.k)) { keys.add(c.k); list.push(c); } };
  DB.list.forEach(add); DB.icons.forEach(add); DB.heroes.forEach(add);
  for (let p = p0 - 45; p <= p0; p++) {
    try { Promo.team(p).forEach(k => add(Cards.get(k))); Promo.totw(p).forEach(k => add(Cards.get(k))); } catch (e) { /* nič */ }
  }
  const eds = {};
  list.forEach(c => { if (c.ed && c.ed !== 'base' && c.ed !== 'evo') eds[c.ed] = (eds[c.ed] || 0) + 1; });
  SB.poolCache = { p0, list, eds: Object.keys(eds).filter(e => eds[e] >= 25).sort() };
  return SB.poolCache;
};

/* ---------- podmienka z kolesa ---------- */
SB.cond = function (g, round, side) {
  const jk = g.state.jr && g.state.jr[side] === round;
  const r = U.rng(g.seed + ':r' + round + (jk ? ':j' + side : ''));
  const idx = Math.floor(r() * SB.WHEEL.length);
  const t = SB.WHEEL[idx];
  const P = SB.pool(g.p0);
  let c;
  if (t === 'sp') c = { t, label: 'Špeciálna karta', sub: 'Iba farebné, lesklé karty – všetko okrem obyčajných bronzových, strieborných a zlatých.', test: x => !!x.special };
  else if (t === 'ed') { const e = P.eds[Math.floor(r() * P.eds.length)] || 'totw'; c = { t, label: 'Edícia: ' + ((C.EDITIONS[e] || {}).n || e), sub: 'Hráč musí mať kartu tejto edície.', test: x => x.ed === e }; }
  else if (t === 'rmax') { const n = 76 + Math.floor(r() * 7); c = { t, label: 'Rating najviac ' + n, sub: 'Veľké číslo na karte musí byť ' + n + ' alebo menšie.', test: x => x.r <= n }; }
  else if (t === 'rrange') { const lo = 80 + Math.floor(r() * 8); const hi = lo + 4; c = { t, label: 'Rating od ' + lo + ' do ' + hi, sub: 'Veľké číslo na karte musí byť medzi ' + lo + ' a ' + hi + '.', test: x => x.r >= lo && x.r <= hi }; }
  else if (t === 'rmin') { const n = 86 + Math.floor(r() * 4); c = { t, label: 'Rating aspoň ' + n, sub: 'Veľké číslo na karte musí byť ' + n + ' alebo viac – samé hviezdy!', test: x => x.r >= n }; }
  else if (t === 'nat') { const n = SB.NATS[Math.floor(r() * SB.NATS.length)]; c = { t, label: 'Krajina: ' + U.nationName(n), sub: 'Hráč musí byť z tejto krajiny (vlajka na karte).', test: x => x.nat === n, flag: n }; }
  else if (t === 'lg') { const n = SB.LEAGUES[Math.floor(r() * SB.LEAGUES.length)]; c = { t, label: 'Liga: ' + n, sub: 'Hráč musí hrať v tejto lige.', test: x => x.league === n }; }
  else if (t === 'club') { const n = SB.CLUBS[Math.floor(r() * SB.CLUBS.length)]; c = { t, label: 'Klub: ' + n, sub: 'Hráč musí hrať za tento klub.', test: x => x.club === n }; }
  else if (t === 'g') { const w = r() < 0.5; c = { t, label: w ? 'Iba ženy' : 'Iba muži', sub: w ? 'Vyber hráčku.' : 'Vyber hráča – muža.', test: x => x.g === (w ? 1 : 0) }; }
  else if (t === 'bad') c = { t, label: 'Smola – iba strieborní', sub: 'Tentoraz smieš len strieborné karty. Nevadí, aj tak sa dá vyhrať!', test: x => x.tier === 'silver' && !x.special };
  else c = { t: 'free', label: 'Voľný výber', sub: 'Hocikto! Vyber si koho chceš.', test: () => true };
  c.idx = idx; c.ico = SB.SEG[t].ico; c.joker = jk;
  return c;
};
SB.count = function (g, cond) { const ids = new Set(); for (const c of SB.pool(g.p0).list) if (cond.test(c)) ids.add(c.id); return ids.size; };

/* ---------- formácia, hviezda, miesta ---------- */
SB.star = function (g) {
  if (SB._star && SB._star.seed === g.seed) return SB._star.c;
  const pool = DB.list.filter(c => c.r >= 88 && c.pos !== 'GK').concat(DB.icons.filter(c => c.pos !== 'GK'));
  pool.sort((a, b) => a.id - b.id);
  const r = U.rng(g.seed + ':star');
  const c = pool[Math.floor(r() * pool.length)];
  SB._star = { seed: g.seed, c };
  return c;
};
SB.lines = function (f) {
  const L = { gk: [], def: [], mid: [], att: [] };
  (C.FORMATIONS[f] || []).forEach(([pos], i) => L[C.POS_LINE[pos]].push(i));
  return L;
};
SB.starSlot = function (g, f) {
  const st = SB.star(g); const L = SB.lines(f);
  let line = C.POS_LINE[st.pos];
  if (!L[line] || L[line].length < 2) line = L.mid.length >= 2 ? 'mid' : 'def';
  const F = C.FORMATIONS[f];
  const i = L[line].find(i => Cards.inPos(st, F[i][0]));
  return i != null ? i : L[line][0];
};
SB.slots = function (g, f, round) {
  const ss = SB.starSlot(g, f);
  return SB.lines(f)[SB.LINES[round - 1]].filter(i => i !== ss);
};
SB.bronze = function (g, side, s, pos) {
  const pool = DB.list.filter(c => c.tier === 'bronze' && !c.special && Cards.inPos(c, pos));
  const p = pool.length ? pool : DB.list.filter(c => c.tier === 'bronze');
  const r = U.rng(g.seed + ':br:' + side + ':' + s);
  return p[Math.floor(r() * p.length)];
};
SB.teamKeys = function (g, side) {
  const f = g.state.forms[side]; const F = C.FORMATIONS[f]; if (!F) return [];
  const keys = new Array(F.length).fill(null);
  keys[SB.starSlot(g, f)] = SB.star(g).k;
  for (const rv of g.state.rev || []) {
    const x = rv[side]; if (!x) continue;
    for (const p of x.picks || []) keys[p.s] = (x.hits || []).map(Number).includes(+p.s) ? SB.bronze(g, side, p.s, F[p.s][0]).k : p.k;
  }
  return keys;
};
SB.cands = function (g, cond, pos, usedPids) {
  const all = SB.pool(g.p0).list.filter(c => cond.test(c) && !usedPids.has(String(c.id)));
  let list = all.filter(c => Cards.inPos(c, pos)), wide = false;
  if (list.length < 3) { list = all.filter(c => C.POS_LINE[c.pos] === C.POS_LINE[pos]); wide = true; }
  if (list.length < 3) { list = all; wide = true; }
  list.sort((a, b) => b.r - a.r);
  return { list, wide };
};

/* ---------- server ---------- */
SB.rpc = (n, a) => Cloud.rpc(n, a || {});
SB.side = () => (SB.g ? SB.g.side : 'a');
SB.op = () => (SB.side() === 'a' ? 'b' : 'a');
SB.nick = s => (SB.g ? (s === 'a' ? SB.g.a_nick : SB.g.b_nick) || 'Súper' : '');
SB.act = async function (kind, data) {
  try {
    const r = await SB.rpc('sbsd_act', { p_id: SB.id, p_kind: kind, p_data: data || {} });
    if (!r || !r.ok) { UI.toast((r && r.msg) || 'Nepodarilo sa.', 'err'); return false; }
    await SB.poll(true); return true;
  } catch (e) { UI.toast('Bez spojenia.', 'err'); return false; }
};
SB.poll = async function (force) {
  if (!SB.id) return;
  let g;
  try { g = await SB.rpc('sbsd_get', { p_id: SB.id }); } catch (e) { return; }
  if (!g || !g.ok) return;
  if (g.now) SB.skew = Date.parse(g.now) - Date.now();
  const sig = JSON.stringify([g.status, g.state, g.my, g.myform]);
  const ch = sig !== SB._sig;
  SB._sig = sig; SB.g = g;
  SB.autoAnswer();
  if (g.state.phase === 'match') SB.startMatch();
  if ((ch || force) && UI.route === 'sbsdg' && !U.$('#match.in')) UI.refresh();
};
SB.startLoop = function () {
  clearInterval(SB.loop);
  SB.loop = setInterval(() => { if (UI.route !== 'sbsdg') { clearInterval(SB.loop); SB.loop = null; return; } SB.poll(); }, 1500);
};
/* súper sa pýta → hra odpovie podľa skutočnej karty (bez klamania, bez čakania) */
SB.autoAnswer = function () {
  const g = SB.g; if (!g || g.mode !== 'online' || g.status !== 'active') return;
  const st = g.state, me = SB.side();
  (st.qs || []).forEach((q, i) => {
    if (q.by === me || q.ans !== null || q.r !== st.round || SB.answered[g.id + ':' + i]) return;
    const p = ((g.my && g.my.picks) || []).find(x => +x.s === +q.s); if (!p) return;
    const c = Cards.get(p.k); if (!c) return;
    SB.answered[g.id + ':' + i] = 1;
    SB.rpc('sbsd_act', { p_id: g.id, p_kind: 'answer', p_data: { i, ans: !!SB.q(q.q).f(c) } }).catch(() => { delete SB.answered[g.id + ':' + i]; });
  });
};

/* ---------- zápas na konci (rovnaký výpočet na oboch telefónoch) ---------- */
SB.startMatch = function () {
  const g = SB.g; if (!g || SB.started[g.id] || UI.route !== 'sbsdg') return;
  const om = S.st.match;
  if (om && !om.applied && om.mode !== 'sbsd') {
    if (!Modes.finish()) { UI.toast('Najprv dohraj rozohratý zápas.', 'err'); return; }
  }
  SB.started[g.id] = true;
  const mk = s => ({ name: SB.nick(s), club: SB.nick(s), f: g.state.forms[s], keys: SB.teamKeys(g, s), tac: 'bal', ai: false, style: 'none', subbed: true });
  const A = mk('a'), B = mk('b');
  let res = Sim.play(A, B, g.seed + ':match', {});
  const me = g.side === 'a' ? A : B, op = g.side === 'a' ? B : A;
  if (g.side === 'b' && typeof Online !== 'undefined' && Online.mirror) res = Online.mirror(res);
  S.st.match = {
    mode: 'sbsd', ctx: { gid: g.id }, rush: false, seed: g.seed + ':match', applied: false, subs: [], tacLog: [],
    home: { name: me.name, club: me.club, f: me.f, keys: me.keys, tac: 'bal', user: true, bench: [] },
    away: { name: op.name, club: op.club, f: op.f, keys: op.keys, tac: 'bal', ai: false, style: null },
    startAt: Date.parse(g.state.match_at) - SB.skew, res
  };
  S.save();
  const wait = S.st.match.startAt - Date.now();
  const go = () => { UI.closeAll(); UI.showMatch(); };
  if (wait > 400) {
    UI.modal('<div class="center"><h3>⚽ ' + U.esc(me.name) + ' vs ' + U.esc(op.name) + '</h3><p class="muted">Tímy sú hotové! Zápas sa hrá sám – fandi!</p><div class="big-cd" id="sb-cd">' + Math.ceil(wait / 1000) + '</div></div>', { cls: 'sm', locked: true });
    const t = setInterval(() => { const l = S.st.match.startAt - Date.now(); const el = U.$('#sb-cd'); if (el) el.textContent = Math.max(0, Math.ceil(l / 1000)); if (l <= 0) { clearInterval(t); go(); } }, 250);
  } else go();
};
(function () {
  const of = Modes.finish;
  Modes.finish = function () {
    const m = S.st.match;
    if (!m || m.mode !== 'sbsd') return of.apply(this, arguments);
    if (m.applied || Date.now() < m.startAt + Sim.dur(m)) return null;
    m.applied = true;
    const [gf, ga] = m.res.score;
    return { result: gf > ga ? 'W' : gf === ga ? 'D' : 'L', gf, ga, rew: [], notes: ['Squad Builder Showdown – hrá sa pre zábavu, bez odmien.'] };
  };
  const os = UI.showMatch;
  UI.showMatch = function () {
    os.apply(this, arguments);
    const m = S.st.match;
    if (m && m.mode === 'sbsd') {
      const el = U.$('.mt-mode'); if (el) el.textContent = '🎡 Squad Builder Showdown';
      const ov = U.$('#match'); if (ov) ov.classList.add('sbsd-m');
    } else { const ov = U.$('#match'); if (ov) ov.classList.remove('sbsd-m'); }
  };
})();

/* ---------- koleso (SVG) ---------- */
SB.wheel = function (cond, key) {
  const N = SB.WHEEL.length, R = 100, seg = 360 / N;
  const pt = (a, r) => { const t = (a - 90) * Math.PI / 180; return [(110 + r * Math.cos(t)).toFixed(2), (110 + r * Math.sin(t)).toFixed(2)]; };
  let s = '';
  SB.WHEEL.forEach((t, i) => {
    const a0 = i * seg, a1 = a0 + seg, p0 = pt(a0, R), p1 = pt(a1, R), m = pt(a0 + seg / 2, 74);
    s += '<path d="M110 110 L' + p0 + ' A' + R + ' ' + R + ' 0 0 1 ' + p1 + ' Z" fill="' + SB.SEG[t].col + '" stroke="#0b1520" stroke-width="1.5"/>' +
      '<text x="' + m[0] + '" y="' + m[1] + '" font-size="15" text-anchor="middle" dominant-baseline="central" transform="rotate(' + (a0 + seg / 2) + ' ' + m[0] + ' ' + m[1] + ')">' + SB.SEG[t].ico + '</text>';
  });
  const final = 360 * 6 - (cond.idx + 0.5) * seg;
  if (!SB.spinT[key]) SB.spinT[key] = Date.now();
  const el = Date.now() - SB.spinT[key];
  const done = el >= SB.spinMs();
  return '<div class="sb-wheel"><div class="sb-ptr">▼</div><svg viewBox="0 0 220 220" class="sb-wsvg' + (done ? '' : ' sb-go') + '" style="--rot:' + final + 'deg;' + (done ? 'transform:rotate(' + final + 'deg)' : 'animation-delay:-' + el + 'ms') + '"><circle cx="110" cy="110" r="106" fill="#0b1520"/>' + s + '<circle cx="110" cy="110" r="16" fill="#f3d27a" stroke="#0b1520" stroke-width="3"/></svg></div>';
};
SB.SPIN_MS = 3600; SB.spinT = {};
SB.spinMs = () => (UI.isLite && UI.isLite() ? 700 : SB.SPIN_MS);
SB.markSpun = function (key) {
  if (!SB.spinT[key]) SB.spinT[key] = Date.now();
  const left = SB.spinMs() - (Date.now() - SB.spinT[key]);
  if (left <= 0) { SB.spun[key] = true; return; }
  clearTimeout(SB._spT);
  SB._spT = setTimeout(() => { SB.spun[key] = true; const el = U.$('.sb-cond'); if (el) el.classList.add('show'); try { Snd.reveal(); } catch (e) {} }, left + 60);
};

/* ---------- sprievodca a pravidlá ---------- */
SB.GUIDE = [
  ['⚽', 'O čo ide?', 'Hráte dvaja. Každý si poskladá futbalový tím z kartičiek. Keď sú tímy hotové, zahrajú si zápas. Kto dá viac gólov, vyhral! Futbal poznať netreba.'],
  ['🃏', 'Kartička hráča', '<b>Veľké číslo vľavo hore</b> hovorí, aký dobrý je hráč. Čím vyššie, tým lepší (60 slabší, 80 dobrý, 90 hviezda). <b>Farba:</b> hnedá = bronzová (najslabšia), strieborná, zlatá a farebná lesklá = špeciálna, najvzácnejšia.'],
  ['📍', 'Kde hráč hrá', '<b>BR</b> brankár chytá v bránke. <b>Obrancovia</b> (SO, ĽO, PO) bránia. <b>Záložníci</b> (SZ, OSZ…) behajú v strede. <b>Útočníci</b> (HÚ, ĽK, PK) strieľajú góly.'],
  ['⭐', '1. Hviezda', 'Hra vyberie jednu hviezdu. Tú budete mať v tíme obaja.'],
  ['🧩', '2. Rozostavenie', 'Vyberieš si, koľko budeš mať obrancov, záložníkov a útočníkov (napr. 4-3-3). Ak má súper rovnaké, jeden z vás si ho musí zmeniť – rozhodne hod mincou.'],
  ['🎡', '3. Koleso šťastia', 'Tím sa skladá v 4 kolách: brankár, obrana, stred, útok. V každom kole sa zatočí koleso a povie podmienku – napríklad krajinu, ligu, klub, rating alebo špeciálnu kartu.'],
  ['🤫', '4. Potajomky vyber', 'Hra ti ukáže len hráčov, ktorí sa hodia. Vyber si ich – súper ich nevidí. Tip: vyššie číslo = lepší hráč!'],
  ['❓', '5. Hádanie', 'Online: smieš sa spýtať 2 otázky (áno/nie) – hra za súpera odpovie pravdivo. Spolu: pýtate sa ústne. Potom tipni, koho si súper vybral. Stačí uhádnuť hráča, edícia karty nevadí.'],
  ['🥉', '6. Uhádnutý = bronzový', 'Keď súper uhádne tvojho hráča, dostaneš namiesto neho slabého bronzového. Keď uhádneš ty, dostane ho súper!'],
  ['🃏', '7. Žolík', 'Raz za hru môžeš zatočiť kolesom znova, keď padne niečo, čo sa ti nepáči.'],
  ['🏆', '8. Zápas!', 'Keď máte obaja 11 hráčov, zápas sa odohrá sám. Nič neovládaš – len sa pozeráš a fandíš. Kto dá viac gólov, vyhral!']
];
SB.guide = function (i) {
  i = Math.max(0, Math.min(SB.GUIDE.length - 1, i || 0));
  const [ico, h, t] = SB.GUIDE[i];
  UI.closeAll();
  UI.modal('<div class="sb-guide"><div class="sb-gi">' + ico + '</div><h3>' + h + '</h3><p>' + t + '</p><div class="sb-dots">' + SB.GUIDE.map((_, k) => '<i class="' + (k === i ? 'on' : '') + '"></i>').join('') + '</div>' +
    '<div class="row gap">' + (i > 0 ? '<button class="btn ghost" data-act="sbGuide" data-i="' + (i - 1) + '">‹ Späť</button>' : '') +
    (i < SB.GUIDE.length - 1 ? '<button class="btn wide" data-act="sbGuide" data-i="' + (i + 1) + '">Ďalej ›</button>' : '<button class="btn wide" data-act="sbGuideEnd">Rozumiem, ideme hrať! ⚽</button>') + '</div></div>', { cls: 'sm' });
};
A.sbGuide = d => SB.guide(+d.i);
A.sbGuideEnd = () => { try { localStorage.setItem('f27-sbsd-guide', '1'); } catch (e) {} UI.closeAll(); };
A.sbRules = () => {
  UI.modal('<h3>📖 Pravidlá – Squad Builder Showdown</h3>' + SB.GUIDE.map(([ico, h, t]) => '<div class="sb-rule"><b>' + ico + ' ' + h + '</b><p>' + t + '</p></div>').join('') +
    '<div class="sb-rule"><b>❓ Otázky (online)</b><p>Smieš položiť len hotové otázky áno/nie – na meno sa pýtať nedá. Hra odpovedá za súpera sama a vždy pravdivo.</p></div>' +
    '<div class="sb-rule"><b>🤝 Férovosť</b><p>Koleso točí server, výbery drží v tajnosti a sám vyhodnotí tipy. Obaja máte rovnaké pravidlá aj rovnakú ponuku hráčov – vlastný klub nehrá rolu. Hra nič neberie ani nedáva.</p></div>', { cls: 'sm' });
};

/* ---------- predsieň ---------- */
UI.titles.sbsd = 'Squad Builder Showdown'; UI.tabOf.sbsd = 'play';
UI.titles.sbsdg = 'Showdown'; UI.tabOf.sbsdg = 'play';
UI.screens.sbsd = function () {
  const logged = typeof Online !== 'undefined' && Online.ready();
  setTimeout(SB.loadMine, 30);
  let first = false; try { first = !localStorage.getItem('f27-sbsd-guide'); } catch (e) {}
  if (first) setTimeout(() => { if (UI.route === 'sbsd' && !U.$('#modals .modal')) SB.guide(0); }, 400);
  return '<div class="pad sb-lobby"><div class="sb-hero"><div class="sb-hero-w">🎡</div><div><h2>Squad Builder Showdown</h2><p>Poskladaj tím podľa kolesa šťastia, hádaj súperových hráčov a vyhraj zápas! Rovnaké šance pre každého – hráči sa berú z celej hry, nie z tvojho klubu.</p></div></div>' +
    '<div class="row gap"><button class="btn ghost wide" data-act="sbGuide" data-i="0">🧒 Ako sa hrá (sprievodca)</button><button class="btn ghost wide" data-act="sbRules">📖 Pravidlá</button></div>' +
    (logged ? '<h4>Nová hra</h4>' +
      '<div class="mode-tile" data-act="sbFind"><div class="mt-ico">🌍</div><div><h4>Online – náhodný súper</h4><span class="muted small">Otázky a odpovede cez hotové tlačidlá, bez chatu</span></div><span class="chev">›</span></div>' +
      '<div class="mode-tile" data-act="sbInvite" data-m="online"><div class="mt-ico">📨</div><div><h4>Online – pozvať priateľa</h4><span class="muted small">Hráte každý zo svojho zariadenia, všetko cez hru</span></div><span class="chev">›</span></div>' +
      '<div class="mode-tile" data-act="sbInvite" data-m="spolu"><div class="mt-ico">🏠</div><div><h4>Spolu – kamaráti a rodina</h4><span class="muted small">Sedíte vedľa seba alebo si voláte – pýtate sa ústne</span></div><span class="chev">›</span></div>' +
      '<h4>Moje hry</h4><div id="sb-mine"><p class="muted small">Načítavam…</p></div>'
      : '<div class="note">Na Showdown sa treba prihlásiť a mať prezývku (Klub → Nastavenia → Účet a cloud).</div><button class="btn wide" data-act="go" data-r="account">Prihlásiť sa</button>') +
    '</div>';
};
SB.loadMine = async function () {
  const box = U.$('#sb-mine'); if (!box) return;
  let rows; try { rows = await SB.rpc('sbsd_mine'); } catch (e) { box.innerHTML = '<p class="muted small">Bez spojenia.</p>'; return; }
  rows = rows || [];
  if (!rows.length) { box.innerHTML = '<p class="muted small">Zatiaľ žiadne hry.</p>'; return; }
  box.innerHTML = rows.map(r => {
    const opp = r.side === 'a' ? r.b_nick : r.a_nick;
    const md = r.mode === 'spolu' ? '🏠 Spolu' : '🌍 Online';
    let st = '', btn = '';
    if (r.status === 'invite' && r.side === 'b') { st = '📨 Pozvánka od ' + U.esc(opp || '?'); btn = '<button class="btn sm" data-act="sbResp" data-id="' + r.id + '" data-v="1">Prijať</button><button class="btn sm ghost" data-act="sbResp" data-id="' + r.id + '" data-v="0">Odmietnuť</button>'; }
    else if (r.status === 'invite' || r.status === 'wait') { st = r.status === 'wait' ? '🔎 Hľadám súpera…' : '⏳ Čakám na ' + U.esc(opp || 'súpera'); btn = '<button class="btn sm" data-act="sbOpen" data-id="' + r.id + '">Otvoriť</button><button class="btn sm ghost" data-act="sbCancel" data-id="' + r.id + '">Zrušiť</button>'; }
    else if (r.status === 'active') { st = '▶ vs ' + U.esc(opp || '?') + ' · ' + (r.phase === 'round' ? r.rnd + '. kolo' : 'rozostavenie'); btn = '<button class="btn sm" data-act="sbOpen" data-id="' + r.id + '">Pokračovať</button>'; }
    else { st = '🏁 vs ' + U.esc(opp || '?') + ' · dohraté'; btn = '<button class="btn sm ghost" data-act="sbOpen" data-id="' + r.id + '">Pozrieť</button>'; }
    return '<div class="sb-row"><div><b>' + st + '</b><span class="muted small">' + md + '</span></div><div class="row gap">' + btn + '</div></div>';
  }).join('');
};
A.sbFind = async function () {
  try { const r = await SB.rpc('sbsd_find'); if (!r || !r.ok) return UI.toast((r && r.msg) || 'Nepodarilo sa.', 'err'); SB.open(r.id); } catch (e) { UI.toast('Bez spojenia.', 'err'); }
};
A.sbInvite = async function (d) {
  let fr; try { fr = await Cloud.rpc('my_friends'); } catch (e) { return UI.toast('Bez spojenia.', 'err'); }
  fr = (fr || []).filter(f => f.status === 'accepted');
  if (!fr.length) return UI.toast('Najprv si pridaj priateľa (Hrať → Online → Priatelia).', 'err');
  UI.modal('<h3>' + (d.m === 'spolu' ? '🏠 Spolu' : '📨 Online') + ' – koho pozveš?</h3>' + fr.map(f => '<div class="irow" data-act="sbInv2" data-id="' + f.id + '" data-m="' + d.m + '"><div class="ir-main"><div class="ir-n">' + (f.online ? '🟢 ' : '') + U.esc(f.nickname) + '</div><div class="ir-s muted small">' + (f.online ? 'online' : 'offline') + '</div></div><span class="chev">›</span></div>').join(''), { cls: 'sm' });
};
A.sbInv2 = async function (d) {
  try { const r = await SB.rpc('sbsd_invite', { p_to: d.id, p_mode: d.m }); if (!r || !r.ok) return UI.toast((r && r.msg) || 'Nepodarilo sa.', 'err'); UI.closeAll(); UI.toast('Pozvánka odoslaná!', 'ok'); SB.open(r.id); } catch (e) { UI.toast('Bez spojenia.', 'err'); }
};
A.sbResp = async function (d) {
  try { const r = await SB.rpc('sbsd_respond', { p_id: +d.id, p_accept: d.v === '1' }); if (!r || !r.ok) return UI.toast((r && r.msg) || 'Pozvánka už neplatí.', 'err'); UI.closeAll(); if (d.v === '1') SB.open(+d.id); else SB.loadMine(); } catch (e) { UI.toast('Bez spojenia.', 'err'); }
};
A.sbCancel = async function (d) { try { await SB.rpc('sbsd_cancel', { p_id: +d.id }); } catch (e) {} if (UI.route === 'sbsdg') UI.go('sbsd'); else SB.loadMine(); };
A.sbOpen = d => SB.open(+d.id);
SB.open = function (id) {
  if (SB.id !== id) { SB.id = id; SB.g = null; SB._sig = null; SB.sel = {}; SB.tips = {}; }
  UI.go('sbsdg', [id]);
  SB.poll(true); SB.startLoop();
};

/* ---------- herná obrazovka ---------- */
SB.hint = t => '<div class="sb-hint">💡 ' + t + '</div>';
SB.head = function (g) {
  const st = g.state, me = g.side, op = SB.op();
  const star = SB.star(g);
  const done = s => (st.done && st.done[s] ? '<i class="sb-ok">✓</i>' : '<i class="sb-wait">…</i>');
  return '<div class="sb-head"><div class="sb-pl me"><b>' + U.esc(SB.nick(me)) + '</b> ' + done(me) + '<small>ty</small></div><div class="sb-vs">' + (g.mode === 'spolu' ? '🏠' : '🌍') + '<small>' + (st.phase === 'round' ? st.round + '/4 · ' + SB.LINE_N[SB.LINES[st.round - 1]] : st.phase === 'match' ? 'Zápas' : 'Rozostavenie') + '</small></div><div class="sb-pl"><b>' + U.esc(SB.nick(op)) + '</b> ' + done(op) + '<small>súper</small></div></div>' +
    '<div class="sb-star">' + UI.card(star, 'xs') + '<div><small class="muted">⭐ Hviezda zápasu – majú ju obaja</small><b>' + U.esc(star.n) + '</b><span class="muted small">' + C.posSk(star.pos) + ' · ' + star.r + ' · začína: ' + U.esc(SB.nick(g.first)) + ' 🪙</span></div><button class="btn sm ghost" data-act="sbRules">📖</button></div>';
};
UI.screens.sbsdg = function (id) {
  if (id && SB.id !== +id) { SB.id = +id; SB.g = null; SB._sig = null; SB.poll(true); SB.startLoop(); }
  if (!SB.loop) SB.startLoop();
  const g = SB.g;
  if (!g) return '<div class="pad center"><p class="muted">Načítavam hru…</p></div>';
  const me = g.side, op = SB.op(), st = g.state;
  const back = '<button class="btn ghost wide" data-act="go" data-r="sbsd">‹ Späť do Showdownu</button>';
  if (g.status === 'wait') return '<div class="pad center sb-wait-s"><div class="sb-spin">🎡</div><h3>Hľadám súpera…</h3><p class="muted">Keď niekto ďalší klikne na „Online – náhodný súper“, hra sa spustí.</p><button class="btn ghost" data-act="sbCancel" data-id="' + g.id + '">Zrušiť</button></div>';
  if (g.status === 'invite') return me === 'a'
    ? '<div class="pad center sb-wait-s"><div class="sb-spin">📨</div><h3>Čakám, kým ' + U.esc(SB.nick('b')) + ' prijme pozvánku…</h3><p class="muted">' + (g.mode === 'spolu' ? '🏠 Režim Spolu – otázky sa pýtate ústne.' : '🌍 Online – všetko cez hru.') + '</p><button class="btn ghost" data-act="sbCancel" data-id="' + g.id + '">Zrušiť pozvánku</button></div>'
    : '<div class="pad center"><h3>📨 ' + U.esc(SB.nick('a')) + ' ťa pozýva na Showdown</h3><div class="row gap"><button class="btn wide" data-act="sbResp" data-id="' + g.id + '" data-v="1">Prijať</button><button class="btn ghost" data-act="sbResp" data-id="' + g.id + '" data-v="0">Odmietnuť</button></div></div>';
  if (g.status === 'cancel' || g.status === 'declined') return '<div class="pad center"><h3>Hra bola zrušená</h3>' + back + '</div>';
  let body = '';
  if (st.phase === 'form' || st.phase === 'form_fix') body = SB.viewForm(g);
  else if (st.phase === 'round') body = st.step === 'pick' ? SB.viewPick(g) : st.step === 'guess' ? SB.viewGuess(g) : SB.viewReveal(g);
  else if (st.phase === 'match') body = SB.viewEnd(g);
  return '<div class="pad sb-game">' + SB.head(g) + body + SB.viewTeams(g) +
    (g.status === 'active' ? '<button class="btn ghost sm sb-leave" data-act="sbLeave">Opustiť hru</button>' : back) + '</div>';
};
A.sbLeave = () => UI.confirm('Opustiť hru?', 'Hra sa ukončí aj súperovi.', 'Opustiť', () => A.sbCancel({ id: SB.id }));

SB.formGrid = function (except, cur) {
  return '<div class="form-grid sb-forms">' + C.FORMATION_KEYS.map(f => '<button class="form-opt ' + (cur === f ? 'on' : '') + (f === except ? ' dis' : '') + '" ' + (f === except ? 'disabled' : 'data-act="sbForm" data-f="' + f + '"') + '><svg viewBox="0 0 100 100">' + C.FORMATIONS[f].map(([, x, y]) => '<circle cx="' + x + '" cy="' + y + '" r="5"/>').join('') + '</svg><span>' + f + '</span></button>').join('') + '</div>';
};
SB.viewForm = function (g) {
  const st = g.state, me = g.side;
  if (st.phase === 'form_fix') {
    if (st.fixer !== me) return SB.hint('Máte rovnaké rozostavenie (' + st.forms[me] + '). Hod mincou rozhodol – súper si teraz vyberá iné.') + '<p class="center muted">Čakám na súpera…</p>';
    return SB.hint('Súper má tiež ' + st.forms[me] + '. Hod mincou rozhodol, že si vyberáš ty iné rozostavenie.') + SB.formGrid(st.forms[SB.op()], '');
  }
  if (st.done && st.done[me]) return SB.hint('Vybral si ' + (g.myform || '') + '. Čakáme na súpera – potom sa ukážu naraz.') + '<p class="center muted">Čakám na súpera…</p>';
  return SB.hint('Vyber si rozostavenie – koľko budeš mať obrancov, záložníkov a útočníkov. Napríklad 4-3-3 = 4 obrancovia, 3 v strede, 3 útočníci. Žiadne nie je zlé!') + SB.formGrid('', '');
};
A.sbForm = d => SB.act('form', { f: d.f });

SB.myRoundSlots = g => SB.slots(g, g.state.forms[g.side], g.state.round);
SB.usedPids = function (g, side) {
  const u = new Set([String(SB.star(g).id)]);
  for (const rv of g.state.rev || []) for (const p of (rv[side] || {}).picks || []) u.add(String(p.pid));
  return u;
};
SB.condBox = function (g, side, key) {
  const c = SB.cond(g, g.state.round, side);
  const n = SB.count(g, c);
  SB.markSpun(key);
  const w = SB.wheel(c, key);
  return '<div class="sb-wc">' + w + '<div class="sb-cond ' + (SB.spun[key] ? 'show' : '') + '"><div class="sb-ci">' + c.ico + '</div><div><b>' + U.esc(c.label) + '</b>' + (c.joker ? ' <span class="tag">🃏 žolík</span>' : '') + '<p>' + U.esc(c.sub) + '</p><span class="muted small">' + U.fmt(n) + ' hráčov spĺňa podmienku</span></div></div></div>';
};
SB.viewPick = function (g) {
  const st = g.state, me = g.side, F = C.FORMATIONS[st.forms[me]];
  const key = g.id + ':' + st.round + ':' + (st.jr && st.jr[me] === st.round ? 'j' : 'n');
  if (st.done && st.done[me]) {
    return SB.condBox(g, me, key) + SB.hint('Hotovo! Súper ešte vyberá. Potom príde hádanie.') + '<div class="sb-slots">' + ((g.my && g.my.picks) || []).map(p => '<div class="sb-slot">' + UI.card(Cards.get(p.k), 's') + '<span>' + C.posSk(F[p.s][0]) + '</span></div>').join('') + '</div>';
  }
  const sk = g.id + ':' + st.round;
  if (SB.selKey !== sk) { SB.selKey = sk; SB.sel = {}; }
  const slots = SB.myRoundSlots(g);
  const all = slots.every(s => SB.sel[s]);
  const jok = !(st.jk && st.jk[me]);
  return SB.condBox(g, me, key) + SB.hint('Ťukni na prázdne miesto a vyber hráča, ktorý spĺňa podmienku. Súper to neuvidí! Tip: vyššie číslo = lepší hráč.') +
    '<div class="sb-slots">' + slots.map(s => '<div class="sb-slot" data-act="sbPick" data-s="' + s + '">' + (SB.sel[s] ? UI.card(Cards.get(SB.sel[s]), 's') : UI.card(null, 's')) + '<span>' + C.posSk(F[s][0]) + '</span></div>').join('') + '</div>' +
    '<div class="row gap">' + (jok ? '<button class="btn ghost" data-act="sbJoker">🃏 Žolík – točiť znova</button>' : '') + '<button class="btn wide ' + (all ? '' : 'dis') + '" data-act="sbPickDone">Potvrdiť výber</button></div>';
};
SB.listModal = function (title, list, wide, act, s) {
  SB._list = { list, act, s };
  UI.modal('<h3>' + title + '</h3>' + (wide ? '<p class="muted small">Na túto pozíciu je málo hráčov – ukazujem aj iné pozície.</p>' : '') +
    '<input class="inp" id="sb-q" placeholder="Hľadať meno…" autocomplete="off"><div id="sb-list" class="sb-list"></div>');
  const draw = () => {
    const q = U.norm((U.$('#sb-q') || {}).value || '');
    const L = q ? list.filter(c => U.norm(c.n).includes(q) || U.norm(c.fn || '').includes(q)) : list;
    const box = U.$('#sb-list'); if (!box) return;
    box.innerHTML = L.slice(0, 60).map(c => '<div class="sb-li" data-act="' + act + '" data-k="' + U.esc(c.k) + '" data-s="' + s + '">' + UI.card(c, 's') + '</div>').join('') + (L.length > 60 ? '<p class="muted small center">…a ďalších ' + (L.length - 60) + '. Napíš meno.</p>' : '') + (!L.length ? '<p class="muted center">Nikto sa nenašiel.</p>' : '');
  };
  draw();
  const inp = U.$('#sb-q'); if (inp) inp.addEventListener('input', draw);
};
A.sbPick = function (d) {
  const g = SB.g; const s = +d.s; const F = C.FORMATIONS[g.state.forms[g.side]];
  const used = SB.usedPids(g, g.side); Object.entries(SB.sel).forEach(([k, v]) => { if (+k !== s) used.add(String(Cards.get(v).id)); });
  const { list, wide } = SB.cands(g, SB.cond(g, g.state.round, g.side), F[s][0], used);
  SB.listModal('Hráč na pozíciu ' + C.posSk(F[s][0]), list, wide, 'sbPickC', s);
};
A.sbPickC = d => { SB.sel[+d.s] = d.k; UI.closeAll(); UI.refresh(); };
A.sbJoker = () => UI.confirm('Použiť žolíka?', 'Koleso sa ti zatočí znova. Žolík máš len raz za hru.', 'Točiť znova', () => { SB.sel = {}; SB.act('joker'); });
A.sbPickDone = function () {
  const g = SB.g; const slots = SB.myRoundSlots(g);
  if (!slots.every(s => SB.sel[s])) return UI.toast('Vyber hráča na každé miesto.', 'err');
  SB.act('pick', { picks: slots.map(s => ({ s, k: SB.sel[s], pid: String(Cards.get(SB.sel[s]).id) })) });
};

SB.viewGuess = function (g) {
  const st = g.state, me = g.side, op = SB.op();
  const Fo = C.FORMATIONS[st.forms[op]];
  const oslots = SB.slots(g, st.forms[op], st.round);
  const oc = SB.cond(g, st.round, op);
  const tk = g.id + ':' + st.round;
  if (SB.tipKey !== tk) { SB.tipKey = tk; SB.tips = {}; }
  if (st.done && st.done[me]) return '<div class="sb-cond show"><div class="sb-ci">' + oc.ico + '</div><div><b>Súperova podmienka: ' + U.esc(oc.label) + '</b></div></div>' + SB.hint('Tipy sú odoslané. Čakáme na súpera – potom sa všetko odhalí!') + SB.viewQs(g);
  let qs = '';
  if (g.mode === 'online') {
    const mine = (st.qs || []).filter(q => q.r === st.round && q.by === me);
    qs = '<h4>❓ Otázky pre súpera (' + (2 - mine.length) + ' zostáva)</h4>' + (mine.length < 2 ? '<p class="muted small">Najprv ťukni na súperovo miesto, potom na otázku.</p><div class="sb-qslots">' + oslots.map(s => '<button class="chip ' + (SB.qslot === s ? 'on' : '') + '" data-act="sbQs" data-s="' + s + '">' + C.posSk(Fo[s][0]) + '</button>').join('') + '</div>' +
      (SB.qslot != null && oslots.includes(SB.qslot) ? '<div class="sb-qlist">' + SB.Q.map(q => '<button class="btn sm ghost" data-act="sbAsk" data-q="' + q.id + '">' + U.esc(q.t) + '</button>').join('') + '</div>' : '') : '');
  }
  return '<div class="sb-cond show"><div class="sb-ci">' + oc.ico + '</div><div><b>Súper vyberal: ' + U.esc(oc.label) + '</b><p>' + U.esc(oc.sub) + '</p></div></div>' +
    SB.hint(g.mode === 'online' ? 'Pýtaj sa súpera (2 otázky, odpovede áno/nie) a potom tipni, koho si vybral. Stačí uhádnuť hráča – edícia karty nevadí.' : 'Pýtajte sa ústne, koľko chcete podľa dohody. Potom tipni, koho si súper vybral. Stačí uhádnuť hráča – edícia nevadí.') +
    qs + SB.viewQs(g) +
    '<h4>🎯 Tvoje tipy</h4><div class="sb-slots">' + oslots.map(s => '<div class="sb-slot" data-act="sbTip" data-s="' + s + '">' + (SB.tips[s] ? UI.card(Cards.get(SB.tips[s]), 's') : '<div class="fc fc-empty sz-s"><span>?</span></div>') + '<span>' + C.posSk(Fo[s][0]) + '</span></div>').join('') + '</div>' +
    '<button class="btn wide" data-act="sbTipDone">Odoslať tipy</button><p class="muted small center">Miesto môžeš nechať aj bez tipu.</p>';
};
SB.viewQs = function (g) {
  if (g.mode !== 'online') return '';
  const st = g.state, me = g.side, F = { a: C.FORMATIONS[st.forms.a], b: C.FORMATIONS[st.forms.b] };
  const qs = (st.qs || []).filter(q => q.r === st.round);
  if (!qs.length) return '';
  return '<div class="sb-qa">' + qs.map(q => {
    const who = q.by === me ? 'Ty' : 'Súper';
    const target = q.by === me ? F[SB.op()] : F[me];
    return '<div class="sb-qr ' + (q.by === me ? 'me' : '') + '"><small>' + who + ' · ' + C.posSk(target[q.s][0]) + '</small><span>' + U.esc(SB.q(q.q).t) + '</span><b class="' + (q.ans === null ? '' : q.ans ? 'yes' : 'no') + '">' + (q.ans === null ? '…' : q.ans ? 'ÁNO' : 'NIE') + '</b></div>';
  }).join('') + '</div>';
};
A.sbQs = d => { SB.qslot = +d.s; UI.refresh(); };
A.sbAsk = d => { if (SB.qslot == null) return; SB.act('ask', { s: SB.qslot, q: d.q }); };
A.sbTip = function (d) {
  const g = SB.g, st = g.state, op = SB.op(); const s = +d.s; const Fo = C.FORMATIONS[st.forms[op]];
  const used = SB.usedPids(g, op);
  const { list, wide } = SB.cands(g, SB.cond(g, st.round, op), Fo[s][0], used);
  SB.listModal('Tip: kto je na ' + C.posSk(Fo[s][0]) + '?', list, wide, 'sbTipC', s);
};
A.sbTipC = d => { SB.tips[+d.s] = d.k; UI.closeAll(); UI.refresh(); };
A.sbTipDone = function () {
  const g = SB.g; const oslots = SB.slots(g, g.state.forms[SB.op()], g.state.round);
  SB.act('tip', { tips: oslots.filter(s => SB.tips[s]).map(s => ({ s, k: SB.tips[s], pid: String(Cards.get(SB.tips[s]).id) })) });
};

SB.viewReveal = function (g) {
  const st = g.state, me = g.side, op = SB.op();
  const rv = (st.rev || []).find(x => x.r === st.round); if (!rv) return '';
  const side = (s, title) => {
    const F = C.FORMATIONS[st.forms[s]]; const x = rv[s] || {}; const hits = (x.hits || []).map(Number);
    const tips = (rv[s === 'a' ? 'b' : 'a'] || {}).tips || [];
    return '<h4>' + title + '</h4><div class="sb-slots">' + (x.picks || []).map(p => {
      const hit = hits.includes(+p.s); const tip = tips.find(t => +t.s === +p.s);
      return '<div class="sb-slot rv ' + (hit ? 'hit' : '') + '">' + UI.card(Cards.get(p.k), 's') + (hit ? '<div class="sb-bz">' + UI.card(SB.bronze(g, s, p.s, F[p.s][0]), 'xs') + '</div>' : '') + '<span>' + C.posSk(F[p.s][0]) + '</span><small>' + (hit ? '🎯 uhádnutý → 🥉' : tip ? '✗ tip: ' + U.esc((Cards.get(tip.k) || {}).n || '?') : 'bez tipu') + '</small></div>';
    }).join('') + '</div>';
  };
  const myHits = ((rv[op] || {}).hits || []).length, lost = ((rv[me] || {}).hits || []).length;
  const msg = myHits && !lost ? '🎉 Uhádol si ' + myHits + '× – súper dostal bronzového!' : lost && !myHits ? '😬 Súper ťa uhádol ' + lost + '× – dostal si bronzového.' : myHits && lost ? '⚔ Uhádli ste sa navzájom!' : '🤫 Nikto nikoho neuhádol.';
  return '<div class="sb-msg">' + msg + '</div>' + side(me, 'Tvoji hráči') + side(op, 'Súperovi hráči') +
    (st.done && st.done[me] ? '<p class="center muted">Čakám na súpera…</p>' : '<button class="btn wide" data-act="sbAck">' + (st.round < 4 ? 'Ďalšie kolo ›' : 'Na zápas! ⚽') + '</button>');
};
A.sbAck = () => SB.act('ack');
SB.viewEnd = function (g) {
  const m = S.st.match;
  const done = m && m.mode === 'sbsd' && m.ctx && m.ctx.gid === g.id;
  return SB.hint('Tímy sú hotové! Zápas sa hrá sám – nič neovládaš, len fandíš.') + (done ? '<button class="btn wide big" data-act="sbWatch">⚽ Pozerať zápas</button>' : '<p class="center muted">Zápas sa pripravuje…</p>');
};
A.sbWatch = () => { if (S.st.match && S.st.match.mode === 'sbsd') UI.showMatch(); };
SB.viewTeams = function (g) {
  const st = g.state; if (!st.forms || !st.forms.a || !st.forms.b) return '';
  const row = s => { const keys = SB.teamKeys(g, s); return '<div class="sb-team"><small>' + U.esc(SB.nick(s)) + ' · ' + st.forms[s] + '</small><div class="sb-tk">' + keys.map(k => (k ? UI.card(Cards.get(k), 'xs') : '<div class="fc fc-empty sz-xs"><span></span></div>')).join('') + '</div></div>'; };
  return '<details class="sb-teams"><summary>👕 Tímy doteraz</summary>' + row(g.side) + row(SB.op()) + '</details>';
};

/* ---------- pozvánky (vyskočia kdekoľvek v hre) ---------- */
SB.checkInv = async function () {
  if (typeof Cloud === 'undefined' || !Cloud.logged() || UI.route === 'sbsdg' || document.hidden || U.$('#modals .modal') || U.$('#match.in')) return;
  let rows; try { rows = await SB.rpc('sbsd_mine'); } catch (e) { return; }
  const inv = (rows || []).find(r => r.status === 'invite' && r.side === 'b' && !SB.seenInv[r.id]);
  if (!inv) return;
  SB.seenInv[inv.id] = 1;
  UI.modal('<div class="center"><div class="sb-gi">🎡</div><h3>' + U.esc(inv.a_nick || 'Priateľ') + ' ťa pozýva na Squad Builder Showdown</h3><p class="muted">' + (inv.mode === 'spolu' ? '🏠 Spolu – otázky sa pýtate ústne' : '🌍 Online – všetko cez hru') + '</p><div class="row gap"><button class="btn wide" data-act="sbResp" data-id="' + inv.id + '" data-v="1">Prijať</button><button class="btn ghost" data-act="sbResp" data-id="' + inv.id + '" data-v="0">Neskôr</button></div></div>', { cls: 'sm' });
};
setInterval(SB.checkInv, 20000);

/* ---------- Hrať: dlaždica Showdownu ---------- */
(function () {
  const op = UI.screens.play;
  UI.screens.play = function () {
    const html = op.apply(this, arguments);
    const tile = '<div class="mode-tile sb-tile" data-act="go" data-r="sbsd"><div class="mt-ico">🎡</div><div><h4>Squad Builder Showdown <span class="tag live">NOVÉ</span></h4><span class="muted small">Koleso šťastia, hádanie hráčov a zápas proti kamarátovi</span></div><span class="chev">›</span></div>';
    const i = html.indexOf('<div class="mode-tile');
    return i > 0 ? html.slice(0, i) + tile + html.slice(i) : html;
  };
})();

/* ---------- Klub: Admin menu ako prvá dlaždica (len admin) ---------- */
(function () {
  const oc = UI.screens.club;
  UI.screens.club = function () {
    const h = oc.apply(this, arguments);
    if (!(typeof Cloud !== 'undefined' && Cloud.isAdmin && Cloud.isAdmin())) return h;
    const tile = '<div class="tile big sb-admin" data-act="go" data-r="admin"><h4>👑 Admin menu</h4><span class="muted">Darčeky, hráči, správy</span><div class="tile-ico">👑</div></div>';
    const i = h.indexOf('<div class="grid2">');
    return i < 0 ? h : h.slice(0, i + 19) + tile + h.slice(i + 19);
  };
})();
