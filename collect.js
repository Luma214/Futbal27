/* =====================================================================
   Football 27 – ZBIERANIE A VÝMENA (v1.8)
   Výmena kariet s priateľmi (len obchodovateľné, obaja potvrdia,
   karty sú počas výmeny „v úschove“), album s odmenami, wishlist
   s upozornením na cenu, online draft proti kamarátovi.
   ===================================================================== */
'use strict';
const Coll = {};

/* ================== VÝMENA ================== */
Coll.tradeable = () => Object.values(S.st.items).filter(it => it.t && (it.l === 'club' || it.l === 'unassigned') && !S.inActiveSquad(it.u) && !(S.st.tl || []).find(x => x.u === it.u)).map(it => ({ it, c: S.card(it.u) })).filter(x => x.c).sort((a, b) => b.c.r - a.c.r);
/* úschova: karty zmiznú zo savu a vrátia sa cez server (trade_claim) */
Coll.escrow = uids => uids.map(u => { const it = S.item(u); const o = { k: it.k, t: 1 }; S.removeItem(u); return o; });
Coll.restore = items => (items || []).forEach(o => { if (Cards.get(o.k)) S.addItem(o.k, 1, false); });
Coll.pickCards = function (title, cb) {
  const list = Coll.tradeable();
  UI._tSel = []; UI._tCb = cb;
  UI.modal('<h3>' + U.esc(title) + '</h3><p class="muted small">Vyber 1 – 3 obchodovateľné karty (nie z aktívneho tímu).</p>' +
    (list.length ? '<div class="t-grid">' + list.slice(0, 60).map(x => '<div class="t-pick" data-act="tPick" data-u="' + x.it.u + '">' + UI.card(x.c, 's') + '</div>').join('') + '</div><button class="btn wide" data-act="tPickDone">Potvrdiť výber</button>' : '<p>Nemáš žiadne obchodovateľné karty mimo tímu.</p>'), { cls: 'full' });
};
A.tPick = function (d) {
  const i = UI._tSel.indexOf(d.u);
  if (i >= 0) UI._tSel.splice(i, 1); else { if (UI._tSel.length >= 3) return UI.toast('Najviac 3 karty.', 'err'); UI._tSel.push(d.u); }
  U.$$('.t-pick').forEach(el => el.classList.toggle('on', UI._tSel.includes(el.dataset.u)));
};
A.tPickDone = function () { if (!UI._tSel.length) return UI.toast('Vyber aspoň 1 kartu.', 'err'); const sel = UI._tSel.slice(); UI.closeAll(); UI._tCb(sel); };
A.tNew = async function () {
  if (!Online.ready()) return Online.needAccount();
  let fr; try { fr = await Cloud.rpc('my_friends'); } catch (e) { return UI.toast('Bez spojenia.', 'err'); }
  fr = (fr || []).filter(f => f.status === 'accepted');
  if (!fr.length) return UI.toast('Najprv si pridaj priateľa v Online → Priatelia.', 'err');
  UI._tFr = fr;
  UI.modal('<h3>S kým vymieňať?</h3>' + fr.map((f, i) => '<div class="irow" data-act="tFriend" data-i="' + i + '"><div class="ir-main"><div class="ir-n">' + U.esc(f.nickname || '?') + '</div></div><span class="chev">›</span></div>').join(''), { cls: 'sm' });
};
A.tFriend = function (d) {
  const f = UI._tFr[+d.i]; UI.closeAll();
  Coll.pickCards('Čo ponúkaš hráčovi ' + (f.nickname || ''), async sel => {
    const items = Coll.escrow(sel); S.notify();
    try {
      const r = await Cloud.rpc('trade_create', { p_to: f.id, p_offer: items });
      if (!r || !r.ok) { Coll.restore(items); S.notify(); return UI.toast((r && r.msg) || 'Nepodarilo sa.', 'err'); }
      Cloud.upload && Cloud.upload(true);
      UI.toast('Ponuka odoslaná. Karty sú v úschove, kým kamarát neodpovie.', 'ok'); UI.go('trades');
    } catch (e) { Coll.restore(items); S.notify(); UI.toast('Bez spojenia – karty sa vrátili.', 'err'); }
  });
};
A.tCounter = function (d) {
  Coll.pickCards('Čo dáš na oplátku', async sel => {
    const items = Coll.escrow(sel); S.notify();
    try {
      const r = await Cloud.rpc('trade_act', { p_id: +d.id, p_act: 'counter', p_back: items });
      if (!r || !r.ok) { Coll.restore(items); S.notify(); return UI.toast((r && r.msg) || 'Nepodarilo sa.', 'err'); }
      Cloud.upload && Cloud.upload(true);
      UI.toast('Protiponuka odoslaná.', 'ok'); UI.refresh();
    } catch (e) { Coll.restore(items); S.notify(); UI.toast('Bez spojenia – karty sa vrátili.', 'err'); }
  });
};
A.tAct = async function (d) {
  try { const r = await Cloud.rpc('trade_act', { p_id: +d.id, p_act: d.a }); if (!r.ok) return UI.toast(r.msg, 'err'); await Coll.claimAll(); UI.refresh(); } catch (e) { UI.toast('Bez spojenia.', 'err'); }
};
/* vyzdvihnutie kariet z hotových / zrušených výmen */
Coll.claimAll = async function () {
  if (!Online.ready() || Coll._busy) return;
  Coll._busy = true;
  try {
    const ts = await Cloud.rpc('my_trades'); Coll._trades = ts || [];
    for (const t of Coll._trades) {
      if (t.got || !['done', 'declined', 'cancelled'].includes(t.status)) continue;
      const r = await Cloud.rpc('trade_claim', { p_id: t.id });
      const items = (r && r.items) || [];
      if (items.length) { Coll.restore(items); S.notify(); Cloud.upload && Cloud.upload(true); UI.toast((t.status === 'done' ? 'Výmena dokončená: ' : 'Karty sa vrátili: ') + items.map(o => (Cards.get(o.k) || {}).n).join(', ') + ' (v Nepriradených)', 'ok'); }
    }
  } catch (e) {} finally { Coll._busy = false; }
};
setInterval(() => { if (S.st && S.st.started && !document.hidden && !(S.st.match && !S.st.match.applied)) Coll.claimAll(); }, 20000);

UI.titles.trades = 'Výmeny'; UI.tabOf.trades = 'club';
UI.screens.trades = function () {
  if (!Online.ready()) return '<div class="pad"><div class="acc-hero"><div class="acc-ico">🔄</div><h3>Výmena kariet</h3><p class="muted">Vymieňaj obchodovateľné karty s priateľmi. Potrebuješ účet a prezývku.</p></div><button class="btn wide" data-act="oNeedAcc">' + (Cloud.logged() ? 'Nastaviť prezývku' : 'Prihlásiť sa') + '</button></div>';
  UI.after = async () => {
    await Coll.claimAll();
    const box = U.$('#t-list'); if (!box) return;
    const st = { open: 'čaká na odpoveď', countered: 'protiponuka', done: 'dokončená ✓', declined: 'odmietnutá', cancelled: 'zrušená' };
    const cards = arr => '<div class="t-cards">' + (arr || []).map(o => Cards.get(o.k) ? UI.card(Cards.get(o.k), 'xs') : '').join('') + '</div>';
    box.innerHTML = (Coll._trades || []).map(t => {
      const who = t.mine ? 'Ty → ' + U.esc(t.to_nick || '?') : U.esc(t.from_nick || '?') + ' → ty';
      let btns = '';
      if (t.status === 'open' && !t.mine) btns = '<button class="btn sm" data-act="tAct" data-id="' + t.id + '" data-a="accept">Prijať ako darček</button><button class="btn sm ghost" data-act="tCounter" data-id="' + t.id + '">Dať niečo späť</button><button class="btn sm ghost" data-act="tAct" data-id="' + t.id + '" data-a="decline">Odmietnuť</button>';
      else if (t.status === 'countered' && t.mine) btns = '<button class="btn sm" data-act="tAct" data-id="' + t.id + '" data-a="accept">Potvrdiť výmenu</button><button class="btn sm ghost" data-act="tAct" data-id="' + t.id + '" data-a="decline">Zrušiť</button>';
      else if (t.status === 'open' && t.mine) btns = '<button class="btn sm ghost" data-act="tAct" data-id="' + t.id + '" data-a="decline">Zrušiť ponuku</button>';
      return '<div class="t-row"><div class="row between"><b>' + who + '</b><span class="muted small">' + st[t.status] + '</span></div><div class="t-sw"><div><small>Ponuka</small>' + cards(t.offer) + '</div><span>⇄</span><div><small>Späť</small>' + (t.back ? cards(t.back) : '<span class="muted small">—</span>') + '</div></div><div class="row gap">' + btns + '</div></div>';
    }).join('') || '<p class="muted small">Zatiaľ žiadne výmeny.</p>';
  };
  return '<div class="pad"><div class="o-hero"><h3>🔄 Výmena kariet</h3><p class="muted small">Ponúkni až 3 obchodovateľné karty priateľovi. Môže ich prijať ako darček alebo poslať niečo späť – potom výmenu potvrdíš ty. Kým sa nerozhodne, karty sú v úschove a pri zrušení sa vrátia.</p><button class="btn wide" data-act="tNew">Nová výmena</button></div><h4>Moje výmeny</h4><div id="t-list" class="muted">Načítavam…</div></div>';
};

/* ================== ALBUM ================== */
Coll.ALB_REW = { league: [[0.1, { coins: 2000 }], [0.25, { pack: 'u_rare' }], [0.5, { pack: 'u_5x84', coins: 10000 }]], nation: [[0.1, { coins: 1500 }], [0.25, { pack: 'u_pgold' }], [0.5, { pack: 'u_rare', coins: 5000 }]], club: [[1, { pack: 'u_pgold', coins: 3000 }]], ed: [[5, { coins: 3000 }], [15, { pack: 'u_rare' }], [30, { pack: 'u_sp88' }]] };
Coll.album = function () {
  if (Coll._alb && Coll._albAt === Object.keys(S.st.owned).length) return Coll._alb;
  const own = id => S.st.owned[DB.base.get(id) ? DB.base.get(id).k : ''];
  const lg = {}, na = {}, cl = {}, ed = {};
  for (const c of DB.list) {
    const o = S.st.owned[c.k] ? 1 : 0;
    (lg[c.league] = lg[c.league] || [0, 0]); lg[c.league][0] += o; lg[c.league][1]++;
    (na[c.nat] = na[c.nat] || [0, 0]); na[c.nat][0] += o; na[c.nat][1]++;
    if (c.tier === 'gold') { (cl[c.club] = cl[c.club] || [0, 0, c.league]); cl[c.club][0] += o; cl[c.club][1]++; }
  }
  for (const k in S.st.owned) { const c = Cards.get(k); if (c && c.special && c.ed && C.EDITIONS[c.ed]) ed[c.ed] = (ed[c.ed] || 0) + 1; }
  Coll._alb = { lg, na, cl, ed }; Coll._albAt = Object.keys(S.st.owned).length;
  return Coll._alb;
};
Coll.albLvl = (kind, have, tot) => Coll.ALB_REW[kind].filter(([t]) => kind === 'ed' ? have >= t : have / tot >= t).length;
UI.titles.album = 'Album'; UI.tabOf.album = 'club';
UI.screens.album = function (tab) {
  tab = tab || 'league';
  const a = Coll.album(); S.st.album = S.st.album || {};
  const tabs = [['league', 'Ligy'], ['club', 'Kluby'], ['nation', 'Národy'], ['ed', 'Edície']];
  const row = (kind, key, name, have, tot) => {
    const lv = Coll.albLvl(kind, have, tot), got = S.st.album[kind + ':' + key] || 0;
    const nextT = Coll.ALB_REW[kind][got];
    const can = lv > got;
    const pct = kind === 'ed' ? null : Math.round(have / tot * 100);
    return '<div class="alb-r"><div class="ir-main"><div class="ir-n">' + U.esc(name) + '</div><div class="muted small">' + (kind === 'ed' ? have + ' kariet' : have + ' / ' + tot + ' · ' + pct + ' %') + (nextT ? ' · ďalšia odmena pri ' + (kind === 'ed' ? nextT[0] + ' kartách' : Math.round(nextT[0] * 100) + ' %') : ' · všetko ✓') + '</div>' + (kind === 'ed' ? '' : UI.bar(have, tot)) + '</div>' +
      (can ? '<button class="btn sm" data-act="albClaim" data-k="' + U.esc(kind + ':' + key) + '">' + UI.rewText(Coll.ALB_REW[kind][got][1]) + '</button>' : '') + '</div>';
  };
  let body = '';
  if (tab === 'league') body = Object.entries(a.lg).filter(x => x[1][1] >= 40).sort((x, y) => y[1][1] - x[1][1]).map(([k, v]) => row('league', k, k, v[0], v[1])).join('');
  else if (tab === 'nation') body = Object.entries(a.na).filter(x => x[1][1] >= 60).sort((x, y) => y[1][1] - x[1][1]).map(([k, v]) => row('nation', k, U.nationName(k), v[0], v[1])).join('');
  else if (tab === 'club') body = Object.entries(a.cl).filter(x => x[1][1] >= 8).sort((x, y) => (y[1][0] / y[1][1]) - (x[1][0] / x[1][1]) || y[1][1] - x[1][1]).slice(0, 80).map(([k, v]) => row('club', k, k + ' (' + v[2] + ')', v[0], v[1])).join('');
  else body = Object.keys(C.EDITIONS).filter(k => !['base', 'icon', 'hero', 'evo'].includes(k)).map(k => row('ed', k, C.EDITIONS[k].n, a.ed[k] || 0, 0)).join('');
  return '<div class="tabs">' + tabs.map(([k, n]) => '<button class="' + (k === tab ? 'on' : '') + '" data-act="go" data-r="album" data-a="' + k + '">' + n + '</button>').join('') + '</div><div class="pad"><p class="muted small">Každá karta, ktorú kedy získaš, sa počíta do albumu – aj keď ju neskôr predáš. Kluby: všetci zlatí hráči klubu.</p>' + body + '</div>';
};
A.albClaim = function (d) {
  const [kind, ...rest] = d.k.split(':'); const key = rest.join(':'); const a = Coll.album();
  const v = kind === 'league' ? a.lg[key] : kind === 'nation' ? a.na[key] : kind === 'club' ? a.cl[key] : [a.ed[key] || 0, 0];
  const lv = Coll.albLvl(kind, v[0], v[1]); const got = S.st.album[d.k] || 0;
  if (lv <= got) return;
  const res = S.grant(Coll.ALB_REW[kind][got][1], 'Album'); S.st.album[d.k] = got + 1;
  S.notify(); Snd.coin(); UI.toast('Album: ' + res.join(', '), 'ok'); UI.refresh();
};

/* ================== WISHLIST ================== */
Coll.wish = () => (S.st.wish = S.st.wish || []);
A.wishAdd = function (d) {
  const c = Cards.get(d.k); if (!c) return;
  const w = Coll.wish(); if (w.find(x => x.k === d.k)) return UI.toast('Už je na wishliste.');
  if (w.length >= 20) return UI.toast('Wishlist je plný (20).', 'err');
  w.push({ k: d.k, max: U.roundPrice(Price.now(c) * 0.9), seen: 0 }); S.notify();
  UI.toast('❤ ' + c.n + ' na wishliste – dám vedieť, keď cena klesne.', 'ok');
};
A.wishDel = d => { S.st.wish = Coll.wish().filter(x => x.k !== d.k); S.notify(); UI.refresh(); };
A.wishMax = d => { const w = Coll.wish().find(x => x.k === d.k); if (!w) return; w.max = Math.max(100, U.roundPrice(w.max * (d.d === '1' ? 1.1 : 0.9))); S.notify(); UI.refresh(); };
A.wishFind = d => { const c = Cards.get(d.k); if (!c) return; UI.mf = Object.assign(UI.mf || {}, { name: c.n, q: '', pos: '', minR: '', maxR: '' }); UI.go('market'); };
UI.titles.wish = 'Wishlist'; UI.tabOf.wish = 'transfers';
UI.screens.wish = function () {
  const w = Coll.wish();
  return '<div class="pad"><p class="muted small">Pridaj hráča z detailu karty (❤). Keď jeho cena klesne pod tvoj limit, dostaneš upozornenie.</p>' + (w.length ? w.map(x => {
    const c = Cards.get(x.k); if (!c) return '';
    const p = Price.now(c); const ok = p <= x.max;
    return '<div class="irow">' + UI.card(c, 'xs') + '<div class="ir-main"><div class="ir-n">' + U.esc(c.n) + ' ' + (ok ? '<span class="tag ok">CENA DOLE!</span>' : '') + '</div><div class="small">Teraz ' + UI.coin + U.fmt(p) + ' · limit ' + UI.coin + U.fmt(x.max) + '</div>' +
      '<div class="row gap wish-b"><button class="btn sm ghost" data-act="wishMax" data-k="' + x.k + '" data-d="0">− limit</button><button class="btn sm ghost" data-act="wishMax" data-k="' + x.k + '" data-d="1">+ limit</button><button class="btn sm" data-act="wishFind" data-k="' + x.k + '">Na trh</button><button class="btn sm ghost" data-act="wishDel" data-k="' + x.k + '">✕</button></div></div></div>';
  }).join('') : '<div class="empty">Wishlist je prázdny.</div>') + '</div>';
};
setInterval(function () {
  try {
    if (!S.st || !S.st.started) return; const p = Promo.period();
    for (const x of Coll.wish()) { const c = Cards.get(x.k); if (c && Price.now(c) <= x.max && x.seen !== p) { x.seen = p; UI.toast('❤ Wishlist: ' + c.n + ' za ' + U.fmt(Price.now(c)) + ' mincí!', 'ok'); S.saveSoon(); break; } }
  } catch (e) {}
}, 60000);
/* ❤ v detaile karty */
(function () {
  const orig = UI.cardDetail;
  UI.cardDetail = function (ref) {
    orig.apply(this, arguments);
    const mod = UI.modalStack[UI.modalStack.length - 1]; if (!mod) return;
    const box = mod.querySelector('.modal-in'); if (!box) return;
    const k = ref.u ? (S.item(ref.u) || {}).k : ref.k; if (!k) return;
    box.insertAdjacentHTML('beforeend', '<button class="btn ghost wide" data-act="wishAdd" data-k="' + U.esc(k) + '">❤ Pridať na wishlist</button>');
  };
})();

/* ================== ONLINE DRAFT PROTI KAMARÁTOVI ================== */
Coll.DRAFT_F = '4-3-3';
Coll.draftOpts = function (seed, i, pos) {
  const r = U.rng('od' + seed + ':' + i);
  const pool = (DB.byPos[pos] || []).filter(c => c.pos === pos && c.r >= 80);
  const out = []; let g = 0;
  while (out.length < 3 && g++ < 80) { const c = U.weighted(r, [pool[Math.floor(r() * pool.length)], pool[Math.floor(r() * pool.length)]], x => Math.exp(-(x.r - 82) * 0.35)); if (c && !out.find(o => o.k === c.k)) out.push(c); }
  return out;
};
Coll.draftRun = function (seed, done) {
  const slots = C.FORMATIONS[Coll.DRAFT_F].map(s => s[0]); const keys = [];
  const step = () => {
    const i = keys.length;
    if (i >= slots.length) { UI.closeAll(); return done(keys); }
    const opts = Coll.draftOpts(seed, i, slots[i]);
    UI._odPick = k => { keys.push(k); step(); };
    UI.modal('<h3>Draft ' + (i + 1) + '/11 · ' + C.posSk(slots[i]) + '</h3><p class="muted small">Vyber hráča. Kamarát vyberá z tých istých kariet.</p><div class="pick-row">' + opts.map(c => '<div class="pick-opt" data-act="odPick" data-k="' + c.k + '">' + UI.card(c, 'm') + '</div>').join('') + '</div>', { cls: 'full', locked: true });
  };
  step();
};
A.odPick = d => { UI.closeAll(); UI._odPick(d.k); };
Coll.draftTeam = (keys, name) => ({ name, club: name, f: Coll.DRAFT_F, keys, tac: 'bal', ai: false, style: 'none', boost: 0 });
A.odNew = async function () {
  if (!Online.ready()) return Online.needAccount();
  let fr; try { fr = await Cloud.rpc('my_friends'); } catch (e) { return UI.toast('Bez spojenia.', 'err'); }
  fr = (fr || []).filter(f => f.status === 'accepted');
  if (!fr.length) return UI.toast('Najprv si pridaj priateľa v Online → Priatelia.', 'err');
  UI._odFr = fr;
  UI.modal('<h3>Draft proti kamarátovi</h3><p class="muted small">Obaja vyberáte z rovnakých kariet. Kto poskladá lepší tím, vyhrá. Výhra: ' + UI.rewText(Coll.OD_REW.W) + '.</p>' + fr.map((f, i) => '<div class="irow" data-act="odFriend" data-i="' + i + '"><div class="ir-main"><div class="ir-n">' + U.esc(f.nickname || '?') + '</div></div><span class="chev">›</span></div>').join(''), { cls: 'sm' });
};
Coll.OD_REW = { W: { coins: 6000, pack: 'u_rare' }, D: { coins: 3000 }, L: { coins: 1500 } };
A.odFriend = function (d) {
  const f = UI._odFr[+d.i]; UI.closeAll();
  const seed = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  Coll.draftRun(seed, async keys => {
    try { const r = await Cloud.rpc('odraft_create', { p_to: f.id, p_seed: seed, p_team: { keys } }); if (!r.ok) return UI.toast(r.msg, 'err'); UI.toast('Draft odoslaný. Čaká sa na kamaráta.', 'ok'); UI.go('odraft'); } catch (e) { UI.toast('Bez spojenia.', 'err'); }
  });
};
A.odPlay = function (d) {
  const x = (Coll._ods || []).find(o => o.id === +d.id); if (!x) return;
  Coll.draftRun(x.seed, async keys => {
    try { const r = await Cloud.rpc('odraft_submit', { p_id: x.id, p_team: { keys } }); if (!r.ok) return UI.toast('Nepodarilo sa.', 'err'); UI.toast('Hotovo! Pozri výsledok.', 'ok'); UI.refresh(); } catch (e) { UI.toast('Bez spojenia.', 'err'); }
  });
};
Coll.odResult = function (x) { /* rovnaký výsledok u oboch – deterministická simulácia */
  const A1 = Coll.draftTeam(x.a_team.keys, x.a_nick || 'A'), B1 = Coll.draftTeam(x.b_team.keys, x.b_nick || 'B');
  const res = Sim.play(A1, B1, 'odraft' + x.seed, {});
  return res.score;
};
A.odClaim = async function (d) {
  const x = (Coll._ods || []).find(o => o.id === +d.id); if (!x) return;
  try {
    const r = await Cloud.rpc('odraft_claim', { p_id: x.id }); if (!r.ok) return UI.toast('Už vyzdvihnuté.', 'err');
    const sc = Coll.odResult(x); const my = x.mine ? sc[0] - sc[1] : sc[1] - sc[0];
    const got = S.grant(Coll.OD_REW[my > 0 ? 'W' : my === 0 ? 'D' : 'L'], 'Draft s kamarátom'); S.notify(); Snd.coin(); UI.toast('Získané: ' + got.join(', '), 'ok'); UI.refresh();
  } catch (e) { UI.toast('Bez spojenia.', 'err'); }
};
UI.titles.odraft = 'Draft s kamarátom'; UI.tabOf.odraft = 'play';
UI.screens.odraft = function () {
  if (!Online.ready()) return '<div class="pad"><button class="btn wide" data-act="oNeedAcc">Prihlásiť sa</button></div>';
  UI.after = async () => {
    const box = U.$('#od-list'); if (!box) return;
    try { Coll._ods = await Cloud.rpc('my_odrafts') || []; } catch (e) { box.innerHTML = '<p class="muted">Bez spojenia.</p>'; return; }
    box.innerHTML = Coll._ods.map(x => {
      const opp = x.mine ? x.b_nick : x.a_nick;
      let st;
      if (!x.b_team) st = x.mine ? '<span class="muted small">čaká na ' + U.esc(opp || '?') + '</span>' : '<button class="btn sm" data-act="odPlay" data-id="' + x.id + '">Draftovať</button>';
      else {
        const sc = Coll.odResult(x); const s = x.mine ? sc : [sc[1], sc[0]];
        st = '<b class="' + (s[0] > s[1] ? 'ok' : s[0] < s[1] ? 'bad' : '') + '">' + s[0] + ' : ' + s[1] + '</b>' + (x.got ? ' <span class="muted small">✓</span>' : ' <button class="btn sm" data-act="odClaim" data-id="' + x.id + '">Odmena</button>');
      }
      return '<div class="irow"><div class="ir-main"><div class="ir-n">Ty vs ' + U.esc(opp || '?') + '</div><div class="muted small">' + new Date(x.created_at).toLocaleDateString('sk') + '</div></div><div class="ir-r">' + st + '</div></div>';
    }).join('') || '<p class="muted small">Zatiaľ žiadne drafty.</p>';
  };
  return '<div class="pad"><div class="o-hero"><h3>🎲 Draft proti kamarátovi</h3><p class="muted small">Vyber 11 hráčov (1 z 3 na každú pozíciu). Kamarát vyberá z tých istých kariet – rozhoduje, kto lepšie poskladá tím a chémiu.</p><button class="btn wide" data-act="odNew">Nový draft</button></div><h4>Moje drafty</h4><div id="od-list" class="muted">Načítavam…</div></div>';
};

/* ---------- odkazy: Klub (Výmeny, Album), Prestupy (Wishlist), Hrať (Draft s kamarátom) ---------- */
(function () {
  const oc = UI.screens.club;
  UI.screens.club = function () {
    const h = oc.apply(this, arguments);
    const tiles = '<div class="grid2 coll-tiles"><div class="tile" data-act="go" data-r="trades"><h4>🔄 Výmeny</h4><span class="muted small">Vymieňaj karty s priateľmi</span></div><div class="tile" data-act="go" data-r="album"><h4>📒 Album</h4><span class="muted small">Zbieraj ligy, kluby, národy</span></div></div>';
    const i = h.lastIndexOf('</div>');
    return i < 0 ? h : h.slice(0, i) + tiles + h.slice(i);
  };
  const ot = UI.screens.transfers;
  UI.screens.transfers = function () {
    const h = ot.apply(this, arguments);
    const n = Coll.wish().length;
    const i = h.lastIndexOf('</div></div>');
    return i < 0 ? h : h.slice(0, i) + '<div class="tile" data-act="go" data-r="wish"><h4>❤ Wishlist</h4><span class="muted">' + n + '/20</span><div class="small">Upozornenie na cenu</div></div>' + h.slice(i);
  };
  const op = UI.screens.play;
  UI.screens.play = function () {
    const html = op.apply(this, arguments);
    const tile = '<div class="mode-tile" data-act="go" data-r="odraft"><div class="mt-ico">🎲</div><div><h4>Draft s kamarátom <span class="tag live">NOVÉ</span></h4><span class="muted small">Rovnaké karty – kto poskladá lepší tím?</span></div><span class="chev">›</span></div>';
    const i = html.indexOf('<div class="mode-tile', html.indexOf('comp-tile') + 10);
    return i > 0 ? html.slice(0, i) + tile + html.slice(i) : html;
  };
})();
