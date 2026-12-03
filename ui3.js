/* Football 27 – v1.2 rozhranie: hub, obchod s ponukami, trh s licitovaním, zápas s atmosférou, SBC s formáciou */
'use strict';

UI.titles.watch = 'Sledované';
UI.tabOf.watch = 'transfers';

/* =====================================================================
   DOMOV – hub s bannermi
   ===================================================================== */
UI.screens.home = function () {
  const p = Promo.period();
  const ed = Promo.edOf(p);
  const team = Promo.team(p).map(Cards.get).filter(Boolean).sort((a, b) => b.r - a.r);
  const totw = Promo.totw(p).map(Cards.get).filter(Boolean).sort((a, b) => b.r - a.r);
  const psbc = SBC.playerSbcs()[0];
  const offer = ShopX.offers()[0];
  const ob = Obj.claimable();
  const dailyDone = C.DAILY.filter(d => (S.st.obj.daily.prog[d.id] || 0) >= d.t).length;
  const need = C.xpForLevel(S.st.lvl);
  const banners = [
    '<div class="hb pr-' + C.EDITIONS[ed].theme + '" data-act="go" data-r="store" data-a="promo"><div class="hb-top"><span class="tag live">● LIVE</span><span>Končí za ' + UI.cd(Promo.nextAt()) + '</span></div><h2>' + C.EDITIONS[ed].n + '</h2><p>' + team.length + ' nových kariet v balíčkoch a výzvach</p><div class="hb-cards">' + team.slice(0, 3).map(c => UI.card(c, 's')).join('') + '</div><span class="hb-cta">Do obchodu ' + U.ico('chev') + '</span></div>',
    '<div class="hb hb-totw" data-act="showTotw"><div class="hb-top"><span class="tag">TÍM TÝŽDŇA</span><span>Nový za ' + UI.cd(Promo.nextAt()) + '</span></div><h2>Tím týždňa</h2><p>Najlepší hráči kola – v balíčkoch aj na trhu</p><div class="hb-cards">' + totw.slice(0, 3).map(c => UI.card(c, 's')).join('') + '</div><span class="hb-cta">Pozrieť tím ' + U.ico('chev') + '</span></div>',
    psbc ? '<div class="hb hb-sbc" data-act="go" data-r="sbcd" data-a="' + psbc.id + '"><div class="hb-top"><span class="tag">HRÁČSKA VÝZVA</span><span>Končí za ' + UI.cd(psbc.exp) + '</span></div><div class="hb-split"><div>' + UI.card(Cards.get(psbc.player), 'm') + '</div><div><h2>' + U.esc(psbc.n) + '</h2><p>' + psbc.squads.length + ' tímy na splnenie</p><span class="hb-cta">Otvoriť výzvu ' + U.ico('chev') + '</span></div></div></div>' : '',
    '<div class="hb hb-shop" data-act="go" data-r="store" data-a="offers"><div class="hb-top"><span class="tag">LIMITOVANÁ PONUKA</span><span>Končí za ' + UI.cd(offer.exp) + '</span></div><div class="hb-split"><div>' + UI.packArt(C.allPacks()[offer.pack].art, '', 'sm') + '</div><div><h2>' + U.esc(offer.n) + '</h2><p>' + U.esc(offer.d) + '</p><span class="hb-cta">' + UI.cost(offer.c, offer.fp) + '</span></div></div></div>',
    '<div class="hb hb-obj" data-act="go" data-r="obj"><div class="hb-top"><span class="tag">CIELE</span>' + (ob ? '<span class="pill hot">' + ob + ' na vyzdvihnutie</span>' : '') + '</div><h2>Denné ciele</h2><p>Splnené ' + dailyDone + ' z ' + C.DAILY.length + '</p>' + UI.bar(dailyDone, C.DAILY.length) + '<span class="hb-cta">Otvoriť ciele ' + U.ico('chev') + '</span></div>'
  ].filter(Boolean);
  UI.after = UI.bindHub;
  const t = (ico, n, sub, r, a, locked) => '<div class="qt ' + (locked ? 'lockedt' : '') + '" data-act="go" data-r="' + r + '"' + (a ? ' data-a="' + a + '"' : '') + '>' + U.ico(ico) + '<b>' + n + '</b><span>' + sub + '</span></div>';
  const sold = S.st.tl.filter(l => l.st === 'sold').length;
  const lead = (S.st.watch || []).filter(w => w.st === 'lead' || w.st === 'outbid').length;
  return '<div class="pad">' +
    (S.st.unassigned.length ? '<div class="alert" data-act="go" data-r="unassigned">' + U.ico('inbox') + 'Máš <b>' + S.st.unassigned.length + '</b> nepriradených predmetov.</div>' : '') +
    (S.st.packs.length ? '<div class="alert gold" data-act="go" data-r="mypacks">' + U.ico('pack') + 'Máš <b>' + S.st.packs.length + '</b> neotvorených balíčkov.</div>' : '') +
    '<div class="hub"><div class="hub-track">' + banners.join('') + '</div><div class="hub-dots">' + banners.map((_, i) => '<i class="' + (i ? '' : 'on') + '"></i>').join('') + '</div></div>' +
    '<div class="qgrid">' +
      t('target', 'Ciele', ob ? ob + ' nové' : 'Denné, týždenné', 'obj') +
      t('puzzle', 'Výzvy', 'SBC', 'sbc') +
      t('evo', 'Evolúcie', S.unlocked('evo') ? 'Vylepši karty' : 'Úroveň ' + C.featureLevel('evo'), 'evo', '', !S.unlocked('evo')) +
      t('list', 'Listina', sold ? sold + ' predané' : S.st.tl.length + ' kariet', 'tl') +
      t('search', 'Sledované', lead ? lead + ' aukcií' : 'Aukcie', 'watch') +
      t('gallery', 'Galéria', S.unlocked('gallery') ? (Gallery.readyCount() ? '<em class="hot-t">' + Gallery.readyCount() + ' na ohodnotenie</em>' : 'Úroveň ' + Gallery.level()) : 'Úroveň ' + C.featureLevel('gallery'), 'gallery', '', !S.unlocked('gallery')) +
    '</div>' +
    '<div class="tile wide" data-act="go" data-r="levels"><div class="row between"><h4>Úroveň sezóny ' + S.st.lvl + '</h4><span class="muted">' + S.st.xp + ' / ' + need + ' XP</span></div>' + UI.bar(S.st.xp, need, 'xp') +
      '<span class="muted small">' + (S.st.lvl < C.LEVEL_REWARD_MAX ? 'Ďalšia odmena: ' + (UI.rewText(C.levelReward(S.st.lvl + 1)) || '–') : 'Úrovne navyše – bez odmien') + '</span></div>' +
    '<div class="play-cta" data-act="go" data-r="play">' + U.ico('play') + '<div><b>Hraj teraz</b><span>Squad Battles, Divízie, Draft, Rush…</span></div></div>' +
    '</div>';
};
UI.bindHub = function () {
  const tr = U.$('.hub-track');
  if (!tr) return;
  const dots = U.$$('.hub-dots i');
  tr.addEventListener('scroll', () => {
    const i = Math.round(tr.scrollLeft / Math.max(1, tr.clientWidth));
    dots.forEach((d, j) => d.classList.toggle('on', j === i));
  }, { passive: true });
};

/* =====================================================================
   OBCHOD – ponuky, denný darček, otvoriť všetky
   ===================================================================== */
UI._storeOld = UI.screens.store;
UI.storeTabs = [['offers', 'Ponuky'], ['promo', 'Promo'], ['classic', 'Klasické'], ['coins', 'Mince'], ['fp', 'FC Pointy'], ['items', 'Predmety']];
UI.screens.store = function (tab) {
  tab = tab || 'offers';
  const bar = '<div class="tabs">' + UI.storeTabs.map(([k, n]) => '<button class="' + (k === tab ? 'on' : '') + '" data-act="go" data-r="store" data-a="' + k + '">' + n + '</button>').join('') + '</div>';
  if (tab !== 'offers') return bar + UI._storeOld(tab).replace(/^<div class="tabs">[\s\S]*?<\/div>/, '');
  const dl = ShopX.daily();
  const offers = ShopX.offers();
  const P = C.PACKS[dl.deal.k];
  return bar + '<div class="pad">' + (S.st.packs.length ? '<div class="alert gold" data-act="go" data-r="mypacks">' + U.ico('pack') + 'Moje balíčky: <b>' + S.st.packs.length + '</b> – ťukni a otvor</div>' : '') +
    '<div class="sec-h"><h4>Denná ponuka</h4><span class="muted small">Obnoví sa za ' + UI.cd(dl.end) + '</span></div>' +
    '<div class="offer">' + UI.packArt('gold', '', 'sm') + '<div class="pr-info"><h4>Denný darček</h4><p class="muted small">Zadarmo raz za deň: 1 vzácny + 5 zlatých hráčov.</p>' +
      (dl.free ? '<span class="tag ok">Vyzdvihnuté</span>' : '<button class="btn sm" data-act="dailyFree">Vyzdvihnúť zadarmo</button>') + '</div></div>' +
    '<div class="offer">' + UI.packArt(P.art, '', 'sm') + '<div class="pr-info"><h4>' + U.esc(dl.deal.n) + ' <span class="tag disc">−25 %</span></h4><p class="muted small">' + U.esc(P.desc) + ' Limit: 1× za deň.</p>' +
      (dl.dealBought ? '<span class="tag ok">Kúpené</span>' : '<div class="row gap"><button class="btn sm" data-act="dailyDeal" data-w="c">' + UI.coin + U.fmt(dl.deal.c) + ' <s>' + U.fmt(dl.deal.orig) + '</s></button>' + (dl.deal.fp ? '<button class="btn sm fp" data-act="dailyDeal" data-w="fp">' + UI.fpIco + U.fmt(dl.deal.fp) + '</button>' : '') + '</div>') + '</div></div>' +
    '<div class="sec-h"><h4>Limitované ponuky</h4><span class="muted small">Končia za ' + UI.cd(Promo.nextAt()) + '</span></div>' +
    offers.map((o, i) => {
      const b = ShopX.bought(o.key), full = b >= o.lim;
      const art = (C.allPacks()[o.pack] || {}).art || 'gold';
      return '<div class="offer ' + (full ? 'sold' : '') + '">' + UI.packArt(art, '', 'sm') + '<div class="pr-info"><h4>' + U.esc(o.n) + '</h4><p class="muted small">' + U.esc(o.d) + '</p>' +
        '<div class="offer-meta"><span>' + U.ico('users') + ' Limit: ' + b + '/' + o.lim + '</span><span>' + U.ico('stopwatch') + ' ' + UI.cd(o.exp) + '</span></div>' +
        (full ? '<span class="tag">Limit dosiahnutý</span>' : '<div class="row gap"><button class="btn sm" data-act="buyOffer" data-i="' + i + '" data-w="c">' + UI.coin + U.fmt(o.c) + '</button><button class="btn sm fp" data-act="buyOffer" data-i="' + i + '" data-w="fp">' + UI.fpIco + U.fmt(o.fp) + '</button></div>') +
        '</div></div>';
    }).join('') + '</div>';
};
A.dailyFree = function () {
  const dl = ShopX.daily();
  if (dl.free) return;
  S.st.dshop.free = 1; S.notify();
  UI.openPack('d_free', 'Denný darček');
};
A.dailyDeal = function (d) {
  const dl = ShopX.daily();
  if (dl.dealBought) return UI.toast('Dnešnú zľavu si už kúpil.', 'err');
  const cost = d.w === 'fp' ? { fp: dl.deal.fp } : { c: dl.deal.c };
  UI.confirm('Denná zľava', 'Kúpiť „' + U.esc(dl.deal.n) + '“ za ' + (d.w === 'fp' ? U.fmt(dl.deal.fp) + ' FC Pointov' : U.fmt(dl.deal.c) + ' mincí') + '?', 'Kúpiť', () => {
    if (!S.spend(cost)) return UI.toast('Nedostatok prostriedkov.', 'err');
    S.st.dshop.deal = 1; S.notify();
    UI.openPack(dl.deal.k, 'Denná zľava');
  });
};
A.buyOffer = function (d) {
  const o = ShopX.offers()[+d.i];
  UI.confirm('Kúpiť ponuku', 'Kúpiť „' + U.esc(o.n) + '“ za ' + (d.w === 'fp' ? U.fmt(o.fp) + ' FC Pointov' : U.fmt(o.c) + ' mincí') + '?', 'Kúpiť', () => {
    const r = ShopX.buyOffer(o, d.w);
    if (!r.ok) return UI.toast(r.msg, 'err');
    S.notify();
    UI.openPack(o.pack, 'Limitovaná ponuka');
  });
};
UI._myPacksOld = UI.screens.mypacks;
UI.screens.mypacks = function () {
  const html = UI._myPacksOld();
  const n = S.st.packs.filter(p => { const P = Packs.def(p.k); return P && !P.pick; }).length;
  if (n < 2) return html;
  return '<div class="pad" style="padding-bottom:0"><button class="btn wide big" data-act="openAll">Otvoriť všetky (' + n + ')</button><p class="muted small center">Balíčky s výberom hráča sa otvárajú zvlášť.</p></div>' + html;
};
A.openAll = function () {
  const list = S.st.packs.filter(p => { const P = Packs.def(p.k); return P && !P.pick; });
  if (!list.length) return;
  S.st.packs = S.st.packs.filter(p => !list.includes(p));
  let uids = [];
  for (const p of list) uids = uids.concat(Packs.receive(Packs.open(p.k)));
  S.notify();
  UI.resultsOverlay(list.length + ' balíčkov', uids);
};
UI.resultsOverlay = async function (title, uids) {
  if (U.$('.pack-ov')) return;
  const ctl = { skip: false, wake: null, phase: 'anim', done: false };
  const wait = ms => new Promise(r => { if (ctl.skip) return r(); const t = setTimeout(r, ms); ctl.wake = () => { clearTimeout(t); r(); }; });
  const ov = U.h('<div class="pack-ov"><div class="po-head"><span class="po-t">' + U.esc(title) + '</span><button class="po-x skip"><span>Preskočiť</span>' + U.ico('chev') + '</button></div><div class="po-body"><div class="po-stage"></div></div><div class="po-foot"></div></div>');
  document.body.appendChild(ov);
  const head = U.$('.po-x', ov), stage = U.$('.po-stage', ov), foot = U.$('.po-foot', ov);
  UI.pushNav('o'); UI._packNav = true;
  let resolveAct = null;
  const close = () => { if (ctl.done) return; ctl.done = true; UI._packBack = null; if (UI._packNav) { UI._packNav = false; UI.popNav(1); } ov.classList.add('out'); setTimeout(() => ov.remove(), 250); };
  const headAction = () => { if (ctl.phase === 'anim') { ctl.skip = true; if (ctl.wake) ctl.wake(); } else if (resolveAct) resolveAct('later'); };
  head.addEventListener('click', e => { e.stopPropagation(); headAction(); });
  UI._packBack = function () { UI._packNav = false; headAction(); if (!ctl.done) { UI.pushNav('o'); UI._packNav = true; } };
  const sorted = uids.filter(u => S.item(u)).sort((a, b) => S.card(b).r - S.card(a).r);
  const best = sorted.length ? S.card(sorted[0]) : null;
  if (best) {
    const color = best.legend ? 'icon' : best.special ? 'special' : best.r >= 86 ? 'walk' : best.tier;
    ov.classList.add('flash-' + color); Snd.whoosh();
    stage.innerHTML = '<div class="rays rays-' + color + '"></div><div class="burst burst-' + color + '"></div>';
    await wait(900);
    if (best.r >= 86 || best.special) await UI.walkout(ov, best, wait);
  }
  ctl.phase = 'result';
  head.classList.remove('skip'); head.innerHTML = U.ico('x');
  ov.classList.remove('flash-gold', 'flash-silver', 'flash-bronze', 'flash-special', 'flash-icon', 'flash-walk', 'walkout');
  stage.innerHTML = (best ? '<div class="po-best">' + UI.card(best, 'l', { untr: !S.item(sorted[0]).t }) + '<div class="po-bn">' + U.esc(best.fn || best.n) + '</div></div>' : '') +
    '<div class="po-sub">Spolu ' + sorted.length + ' predmetov</div><div class="po-grid">' + sorted.slice(1).map((u, i) => '<div class="po-card" style="animation-delay:' + Math.min(i, 20) * 30 + 'ms">' + UI.card(S.card(u), 'm', { untr: !S.item(u).t }) + (S.clubHasDup(S.item(u)) ? '<span class="dup">DUPLIKÁT</span>' : '') + '</div>').join('') + '</div>';
  foot.innerHTML = '<button class="btn" data-pa="club">Nové do klubu</button><button class="btn ghost" data-pa="later">Vyriešiť neskôr</button>';
  const act = await new Promise(r => { resolveAct = r; U.$$('[data-pa]', foot).forEach(b => b.addEventListener('click', () => r(b.dataset.pa))); });
  if (act === 'club') { let n = 0; for (const u of uids) if (S.item(u) && !S.clubHasDup(S.item(u))) { S.sendToClub(u); n++; } UI.toast(n + ' predmetov poslaných do klubu.'); }
  close(); S.notify();
  if (S.st.unassigned.length) UI.go('unassigned'); else UI.refresh();
};

/* =====================================================================
   PRESTUPY – hub, trh s dlaždicovými filtrami, licitovanie, sledované
   ===================================================================== */
UI.screens.transfers = function () {
  const tl = S.st.tl;
  const sold = tl.filter(l => l.st === 'sold').length, act = tl.filter(l => l.st === 'active').length;
  const w = S.st.watch || [];
  const lead = w.filter(x => x.st === 'lead').length, out = w.filter(x => x.st === 'outbid').length, won = w.filter(x => x.st === 'won').length;
  const mk = S.unlocked('market');
  return '<div class="pad"><div class="tr-hero ' + (mk ? '' : 'lockedt') + '" data-act="go" data-r="market">' + U.ico('search') + '<div><h3>Prestupový trh</h3><span class="muted">' + (mk ? 'Hľadaj, prihadzuj a kupuj hráčov' : 'Odomkne sa na úrovni ' + C.featureLevel('market')) + '</span></div></div>' +
    '<div class="grid2">' +
    '<div class="tile" data-act="go" data-r="tl"><h4>Prestupová listina</h4><span class="muted">' + tl.length + '/' + C.TL_MAX + '</span><div class="small">Predáva sa: <b>' + act + '</b> · Predané: <b class="ok">' + sold + '</b></div><div class="tile-ico">' + U.ico('list') + '</div></div>' +
    '<div class="tile" data-act="go" data-r="watch"><h4>Sledované</h4><span class="muted">' + w.length + '/' + Bid.MAX + '</span><div class="small">Vedieš: <b class="ok">' + lead + '</b> · Prehodený: <b class="bad">' + out + '</b>' + (won ? ' · Vyhrané: <b>' + won + '</b>' : '') + '</div><div class="tile-ico">' + U.ico('star') + '</div></div>' +
    '<div class="tile" data-act="go" data-r="unassigned"><h4>Nepriradené</h4><span class="muted">' + S.st.unassigned.length + ' predmetov</span><div class="tile-ico">' + U.ico('inbox') + '</div></div>' +
    '<div class="tile" data-act="go" data-r="storage"><h4>Úložisko SBC</h4><span class="muted">' + S.st.storage.length + '/' + C.STORAGE_MAX + '</span><div class="tile-ico">' + U.ico('box') + '</div></div>' +
    '</div></div>';
};
UI.mfOptions = function (key) {
  const f = UI.mf;
  switch (key) {
    case 'q': return [['gold', 'Zlatá'], ['silver', 'Strieborná'], ['bronze', 'Bronzová'], ['special', 'Špeciálna'], ['icon', 'Ikona'], ['hero', 'Hrdina']];
    case 'rare': return [['1', 'Vzácna'], ['0', 'Obyčajná']];
    case 'pos': return C.POS_LIST.map(p => [p, C.posSk(p)]);
    case 'ed': return Object.entries(C.EDITIONS).filter(([k]) => !['base', 'evo'].includes(k)).map(([k, v]) => [k, v.n]);
    case 'league': return DB.leagues.slice().sort().map(l => [l, l]);
    case 'club': return (f.league ? DB.clubs.filter(c => c.l === f.league) : DB.clubs).map(c => c.n).filter((x, i, a) => a.indexOf(x) === i).sort().map(c => [c, c]);
    case 'nat': return DB.nations.slice().sort((a, b) => U.nationName(a).localeCompare(U.nationName(b), 'sk')).map(n => [n, U.nationName(n)]);
    case 'g': return [['0', 'Muži'], ['1', 'Ženy']];
    case 'ps': return DB.ps.slice().sort().map(p => [p, C.PLAYSTYLE_SK[p] || p]);
    case 'foot': return [['0', 'Pravá'], ['1', 'Ľavá']];
    case 'sm': return [['3', '3★ a viac'], ['4', '4★ a viac'], ['5', '5★']];
    case 'wf': return [['3', '3★ a viac'], ['4', '4★ a viac'], ['5', '5★']];
    case 'sort': return [['ex', 'Končí najskôr'], ['pa', 'Cena ↑'], ['pd', 'Cena ↓'], ['rd', 'Rating ↓'], ['ra', 'Rating ↑']];
  }
  return [];
};
UI.mfLabels = { q: 'Kvalita', rare: 'Vzácnosť', pos: 'Pozícia', ed: 'Edícia', league: 'Liga', club: 'Klub', nat: 'Národnosť', g: 'Pohlavie', ps: 'PlayStyle', foot: 'Noha', sm: 'Skill moves', wf: 'Slabšia noha', sort: 'Zoradenie' };
UI.mfValue = function (key) {
  const v = UI.mf[key];
  if (!v) return key === 'sort' ? 'Končí najskôr' : 'Všetko';
  const o = UI.mfOptions(key).find(x => String(x[0]) === String(v));
  return o ? o[1] : v;
};
UI.screens.market = function () {
  if (!S.unlocked('market')) return UI.locked('market');
  const f = UI.mf;
  const tile = (key, ico) => '<button class="ft ' + (f[key] ? 'set' : '') + '" data-act="mfPick" data-k="' + key + '"><span>' + UI.mfLabels[key] + '</span><b>' + (key === 'nat' && f.nat ? U.flag(f.nat) + ' ' : key === 'league' && f.league ? U.leagueBadge(f.league) + ' ' : key === 'club' && f.club ? U.clubBadge(f.club, 'crest-sm') + ' ' : '') + U.esc(UI.mfValue(key)) + '</b></button>';
  const range = (a, b, label) => '<button class="ft ' + (f[a] || f[b] ? 'set' : '') + '" data-act="mfRange" data-a="' + a + '" data-b="' + b + '" data-l="' + label + '"><span>' + label + '</span><b>' + (f[a] || f[b] ? (f[a] ? U.fmt(+f[a]) : '…') + ' – ' + (f[b] ? U.fmt(+f[b]) : '…') : 'Všetko') + '</b></button>';
  let res = '';
  if (UI.mres) {
    res = '<div class="sec-h" id="mres"><h4>Výsledky (' + UI.mres.length + ')</h4><button class="btn sm ghost" data-act="mSearch">Obnoviť</button></div>' +
      (UI.mres.length ? UI.mres.map((l, i) => {
        const c = Cards.get(l.k);
        const w = (S.st.watch || []).find(x => x.id === l.id);
        return '<div class="irow mrow" data-act="mBuyInfo" data-i="' + i + '">' + UI.card(c, 'xs') + '<div class="ir-main"><div class="ir-n">' + U.esc(c.n) + (w ? ' <span class="tag sm-tag ' + (w.st === 'lead' ? 'ok' : '') + '">' + UI.watchLabel(w) + '</span>' : '') + '</div><div class="ir-s">' + U.clubBadge(c.club, 'crest-sm') + U.flag(c.nat) + ' <span class="muted small">' + U.esc(Cards.edName(c)) + '</span></div><div class="mprices"><span>Ponuka <b>' + U.fmt(w && w.cur ? w.cur : l.start) + '</b></span><span>Kúpiť <b>' + U.fmt(l.bin) + '</b></span></div></div><div class="ir-r"><span class="mexp">' + UI.cd(l.expAt) + '</span></div></div>';
      }).join('') : '<div class="empty">Nič sa nenašlo. Uprav filtre.</div>');
  }
  return '<div class="pad"><div class="mf-name"><input class="inp" placeholder="Meno hráča" value="' + U.esc(f.name) + '" data-mf="name"></div>' +
    '<div class="ftiles">' + tile('q') + tile('pos') + tile('league') + (f.league ? tile('club') : '') + tile('nat') + tile('ed') + range('minR', 'maxR', 'Rating') + range('minP', 'maxP', 'Cena') + tile('sort') + '</div>' +
    '<details class="more-f"><summary>Ďalšie filtre</summary><div class="ftiles">' + tile('rare') + tile('g') + tile('ps') + tile('foot') + tile('sm') + tile('wf') + range('', 'maxAge', 'Vek max.') + '</div></details>' +
    '<div class="row gap"><button class="btn ghost" data-act="mReset">Vymazať</button><button class="btn wide" data-act="mSearch">' + U.ico('search') + ' Hľadať</button></div>' + res + '</div>';
};
A.mfPick = function (d) {
  const opts = UI.mfOptions(d.k);
  UI._mfKey = d.k;
  const long = opts.length > 14;
  UI.modal('<h3>' + UI.mfLabels[d.k] + '</h3>' + (long ? '<input class="inp" id="mf-q" placeholder="Hľadať…" autocomplete="off">' : '') +
    '<div class="opt-list" id="mf-list"><button class="opt ' + (!UI.mf[d.k] ? 'on' : '') + '" data-act="mfSet" data-v="">Všetko</button>' +
    opts.map(([v, n]) => '<button class="opt ' + (String(UI.mf[d.k]) === String(v) ? 'on' : '') + '" data-act="mfSet" data-v="' + U.esc(v) + '" data-s="' + U.esc(U.norm(n)) + '">' + (d.k === 'nat' ? U.flag(v) + ' ' : d.k === 'league' ? U.leagueBadge(v) + ' ' : d.k === 'club' ? U.clubBadge(v, 'crest-sm') + ' ' : '') + U.esc(n) + '</button>').join('') + '</div>', { cls: 'full' });
  const q = U.$('#mf-q');
  if (q) q.addEventListener('input', () => { const t = U.norm(q.value); U.$$('#mf-list .opt').forEach(b => { b.style.display = !t || !b.dataset.s || b.dataset.s.includes(t) ? '' : 'none'; }); });
};
A.mfSet = function (d) {
  UI.mf[UI._mfKey] = d.v;
  if (UI._mfKey === 'league') UI.mf.club = '';
  UI.closeAll(); UI.refresh();
};
A.mfRange = function (d) {
  UI._mfR = d;
  UI.modal('<h3>' + d.l + '</h3><div class="row gap">' + (d.a ? '<input class="inp" type="number" inputmode="numeric" id="mr-a" placeholder="Od" value="' + U.esc(UI.mf[d.a] || '') + '">' : '') + '<input class="inp" type="number" inputmode="numeric" id="mr-b" placeholder="Do" value="' + U.esc(UI.mf[d.b] || '') + '"></div><div class="row gap" style="margin-top:12px"><button class="btn ghost" data-act="mfRangeClr">Vymazať</button><button class="btn wide" data-act="mfRangeOk">Použiť</button></div>', { cls: 'sm' });
};
A.mfRangeOk = function () { const d = UI._mfR; if (d.a) UI.mf[d.a] = U.$('#mr-a').value; UI.mf[d.b] = U.$('#mr-b').value; UI.closeAll(); UI.refresh(); };
A.mfRangeClr = function () { const d = UI._mfR; if (d.a) UI.mf[d.a] = ''; UI.mf[d.b] = ''; UI.closeAll(); UI.refresh(); };
A.mSearch = function () { UI.mres = Market.search(UI.mf); UI.refresh(); const el = U.$('#mres'); if (el) el.scrollIntoView({ behavior: 'smooth' }); };
UI.watchLabel = w => ({ watch: 'Sledované', lead: 'Vedieš', outbid: 'Prehodený', won: 'Vyhraté', lost: 'Prehraté', bought: 'Kúpené', expired: 'Skončené' })[w.st] || w.st;
UI.bidModal = function (w, l) {
  const c = Cards.get(w ? w.k : l.k);
  const ph = Price.history(c);
  const cur = w && w.cur ? w.cur : 0;
  const minB = w ? Bid.minBid(w) : l.start;
  const exp = w ? w.expAt : l.expAt;
  const done = w && ['won', 'lost', 'bought', 'expired'].includes(w.st);
  UI._bidRef = { w, l };
  UI.modal('<div class="center">' + UI.card(c, 'l') + '</div><h3 class="center">' + U.esc(c.fn || c.n) + '</h3>' +
    '<div class="bid-box"><div><span>Aktuálna ponuka</span><b>' + (cur ? U.fmt(cur) : '–') + '</b></div><div><span>Kúpiť hneď</span><b>' + U.fmt(w ? w.bin : l.bin) + '</b></div><div><span>Končí za</span><b>' + UI.cd(exp) + '</b></div></div>' +
    (w ? '<div class="note ' + (w.st === 'lead' || w.st === 'won' ? 'ok' : '') + '">Stav: <b>' + UI.watchLabel(w) + '</b>' + (w.mine ? ' · tvoja ponuka ' + U.fmt(w.mine) : '') + '</div>' : '') +
    '<div class="muted small center">Trhová cena okolo ' + U.fmt(ph.common) + ' · máš ' + U.fmt(S.st.coins) + ' mincí</div>' +
    (done ? '' : '<label class="lbl">Tvoja ponuka (licitovanie)</label><div class="stepper"><button data-act="lstStep" data-f="bidv" data-d="-1">−</button><input class="inp" type="number" inputmode="numeric" id="bidv" value="' + minB + '"><button data-act="lstStep" data-f="bidv" data-d="1">+</button></div>' +
      '<div class="bid-actions"><button class="btn ghost" data-act="bidWatch">' + U.ico('star') + ' Sledovať</button><button class="btn" data-act="bidPlace">Prihodiť</button><button class="btn wide" data-act="bidBuy">Kúpiť hneď za ' + U.fmt(w ? w.bin : l.bin) + '</button></div>' +
      '<p class="muted small">Pri licitovaní sa mince zablokujú. Ak ťa niekto prehodí, vrátia sa a môžeš prihodiť znova. Keď aukcia skončí a vedieš, karta je tvoja.</p>') +
    (w && w.st !== 'lead' ? '<button class="btn ghost wide" data-act="bidRemove" style="margin-top:8px">Odstrániť zo sledovaných</button>' : ''), { cls: 'sm' });
};
A.mBuyInfo = function (d) {
  const l = UI.mres[+d.i];
  UI._mresI = +d.i;
  const w = (S.st.watch || []).find(x => x.id === l.id);
  UI.bidModal(w || null, l);
};
A.bidWatch = function () {
  const { w, l } = UI._bidRef;
  if (w) return UI.toast('Karta už je v sledovaných.');
  const r = Bid.watch(l);
  if (!r.ok) return UI.toast(r.msg, 'err');
  S.notify(); UI.closeAll(); UI.toast('Pridané do Sledovaných.', 'ok'); UI.refresh();
};
A.bidPlace = function () {
  let { w, l } = UI._bidRef;
  if (!w) { const r = Bid.watch(l); if (!r.ok) return UI.toast(r.msg, 'err'); w = r.w; }
  const r = Bid.place(w, +U.$('#bidv').value);
  if (!r.ok) return UI.toast(r.msg, 'err');
  S.notify(); Snd.coin(); UI.closeAll();
  UI.toast(r.bought ? 'Kúpené! Hráč je v Nepriradených.' : 'Ponuka podaná – vedieš.', 'ok'); UI.refresh();
};
A.bidBuy = function () {
  let { w, l } = UI._bidRef;
  if (!w) {
    const r = Market.buy(l);
    UI.closeAll();
    if (!r.ok) { UI.toast(r.msg, 'err'); if (r.msg.indexOf('rýchlejší') >= 0 && UI.mres) { UI.mres.splice(UI._mresI, 1); UI.refresh(); } return; }
    if (UI.mres) UI.mres.splice(UI._mresI, 1);
    S.notify(); Snd.coin(); UI.toast('Kúpené! Hráč je v Nepriradených.', 'ok'); UI.refresh(); return;
  }
  const r = Bid.buyNow(w);
  UI.closeAll();
  if (!r.ok) return UI.toast(r.msg, 'err');
  S.notify(); Snd.coin(); UI.toast('Kúpené! Hráč je v Nepriradených.', 'ok'); UI.refresh();
};
A.bidRemove = function () { const { w } = UI._bidRef; if (w && Bid.remove(w.id)) { S.notify(); UI.closeAll(); UI.refresh(); } };
UI.screens.watch = function () {
  const w = (S.st.watch || []).slice().sort((a, b) => a.expAt - b.expAt);
  const groups = [['lead', 'Vedieš'], ['outbid', 'Prehodili ťa'], ['watch', 'Sledované'], ['done', 'Ukončené']];
  const inG = (x, g) => g === 'done' ? ['won', 'lost', 'bought', 'expired'].includes(x.st) : x.st === g;
  const row = x => { const c = Cards.get(x.k); return '<div class="irow" data-act="watchOpen" data-id="' + U.esc(x.id) + '">' + UI.card(c, 'xs') + '<div class="ir-main"><div class="ir-n">' + U.esc(c.n) + ' <span class="tag sm-tag ' + (x.st === 'lead' || x.st === 'won' ? 'ok' : x.st === 'outbid' || x.st === 'lost' ? 'bad-tag' : '') + '">' + UI.watchLabel(x) + '</span></div><div class="mprices"><span>Ponuka <b>' + (x.cur ? U.fmt(x.cur) : U.fmt(x.start)) + '</b></span>' + (x.mine ? '<span>Tvoja <b>' + U.fmt(x.mine) + '</b></span>' : '') + '<span>Kúpiť <b>' + U.fmt(x.bin) + '</b></span></div></div><div class="ir-r">' + (Date.now() < x.expAt && !['won', 'bought'].includes(x.st) ? '<span class="mexp">' + UI.cd(x.expAt) + '</span>' : '') + '</div></div>'; };
  if (!w.length) return '<div class="pad empty">Nesleduješ žiadne karty. Na trhu ťukni na kartu a daj Sledovať alebo Prihodiť.</div>';
  return '<div class="pad">' + groups.map(([g, n]) => { const arr = w.filter(x => inG(x, g)); return arr.length ? '<div class="sec-h"><h4>' + n + ' (' + arr.length + ')</h4>' + (g === 'done' ? '<button class="btn sm ghost" data-act="watchClear">Vyčistiť</button>' : '') + '</div>' + arr.map(row).join('') : ''; }).join('') + '</div>';
};
A.watchOpen = function (d) { const w = (S.st.watch || []).find(x => x.id === d.id); if (w) UI.bidModal(w, null); };
A.watchClear = function () { S.st.watch = (S.st.watch || []).filter(x => !['won', 'lost', 'bought', 'expired'].includes(x.st)); S.notify(); UI.refresh(); };

/* =====================================================================
   ZÁPAS – 2D ihrisko, moment, gól s kartou strelca, štatistiky
   ===================================================================== */
UI.showMatch = function () {
  const m = S.st.match;
  if (!m) return;
  let ov = U.$('#match');
  if (!ov) { ov = U.h('<div id="match"></div>'); document.body.appendChild(ov); }
  const hc = U.clubColors(m.home.club), ac = U.clubColors(m.away.club);
  ov.innerHTML = '<div class="mt-top" style="--h1:' + hc[0] + ';--a1:' + ac[0] + '"><div class="mt-team">' + U.clubBadge(m.home.club, 'crest-md') + '<b>' + U.esc(m.home.name) + '</b></div><div class="mt-score"><div id="mt-sc">0 : 0</div><div id="mt-min" class="mt-min">0\'</div></div><div class="mt-team">' + U.clubBadge(m.away.club, 'crest-md') + '<b>' + U.esc(m.away.name) + '</b></div></div>' +
    '<div class="mt-bar"><span class="mt-mode">' + ({ sb: 'Squad Battles', rivals: 'Divízie', champsq: 'Champions – kvalifikácia', champs: 'Champions – finále', draft: 'Draft', rush: 'Rush 5 na 5', friendly: 'Priateľský zápas' })[m.mode] + '</span><span class="mt-btns"><button class="mt-ff mt-pz" id="mt-pz" data-act="matchPause">⏸ Pauza</button><button class="mt-ff" id="mt-ff" data-act="forfeit">' + U.ico('flag') + 'Vzdať</button></span></div>' +
    '<div class="mp" style="--h1:' + hc[0] + ';--a1:' + ac[0] + '"><div class="mp-field"><i class="mp-c"></i><i class="mp-bl"></i><i class="mp-br"></i><i class="mp-gl"></i><i class="mp-gr"></i></div><div class="mp-lbl l">' + U.esc(U.clubAbbr(m.home.club)) + ' ⟶</div><div class="mp-lbl r">⟵ ' + U.esc(U.clubAbbr(m.away.club)) + '</div><div class="ball" id="mt-ball"></div><div class="mp-pop" id="mt-pop"></div></div>' +
    '<div class="mt-sec"><div class="mt-h">Moment zápasu</div><svg id="mt-mom" viewBox="0 0 300 60" preserveAspectRatio="none"></svg></div>' +
    '<div class="mt-sec"><div class="mt-stats" id="mt-stats"></div></div><div class="mt-h pad-h">Komentár</div><div class="mt-feed" id="mt-feed"></div><div class="mt-h pad-h">Známky naživo</div><div class="mt-live" id="mt-live"></div><div id="mt-end"></div>';
  ov.classList.add('in');
  clearInterval(UI._mt);
  UI._mtShown = -1; UI._mtPhase = null; UI._ball = { x: 50, y: 50 };
  const len = m.res.len;
  const W = { goal: 3, save: 2, miss: 1.2, yellow: -0.4, red: -1.5, ff: 0 };
  const xgW = { goal: 0.42, save: 0.21, miss: 0.08 };
  const tick = () => {
    const mm = S.st.match;
    if (!mm) { clearInterval(UI._mt); return; }
    if (mm.pausedAt && !U.$('.pause-m')) UI.pausePanel();
    const clk = Sim.clock(mm);
    const ev = Sim.visibleEvents(mm);
    if (UI._mtPhase !== clk.phase) {
      if (UI._mtPhase !== null && (clk.phase === 'ht' || clk.phase === 'ft' || clk.phase === 2)) Snd.whistle();
      if (UI._mtPhase === null && clk.phase === 1 && clk.mv < 2) Snd.whistle();
      UI._mtPhase = clk.phase;
    }
    const goals = ev.filter(e => e.type === 'goal');
    const sc = mm.forfeit ? mm.res.score : goals.length ? goals[goals.length - 1].sc : [0, 0];
    U.$('#mt-sc').textContent = sc[0] + ' : ' + sc[1];
    U.$('#mt-min').textContent = clk.phase === 'ht' ? 'Polčas' : clk.phase === 'ft' ? 'Koniec zápasu' : clk.min + '\'';
    /* lopta – smeruje k bráne tímu, ktorý ide do akcie */
    const upcoming = mm.res.events.find(e => !ev.includes(e) && e.type !== 'yellow' && e.type !== 'red' && e.m - clk.mv < 4 && e.m >= clk.mv);
    const lastG = goals[goals.length - 1];
    let tx, ty;
    const tt = Date.now() / 1000;
    if (clk.phase === 'ht' || clk.phase === 'ft') { tx = 50; ty = 50; }
    else if (lastG && clk.mv - lastG.m < 1.2 && lastG.h === clk.h) { tx = 50; ty = 50; }
    else if (upcoming) { const near = 1 - Math.min(1, (upcoming.m - clk.mv) / 4); tx = upcoming.t === 0 ? 60 + near * 33 : 40 - near * 33; ty = 50 + Math.sin(tt * 1.7) * (30 - near * 18); }
    else { const pos = mm.res.poss[0] / 100; tx = 50 + (pos - 0.5) * 30 + Math.sin(tt * 0.9) * 18; ty = 50 + Math.sin(tt * 1.3) * 30; }
    UI._ball.x += (tx - UI._ball.x) * 0.18; UI._ball.y += (ty - UI._ball.y) * 0.18;
    const ball = U.$('#mt-ball'); if (ball) { ball.style.left = UI._ball.x + '%'; ball.style.top = UI._ball.y + '%'; }
    /* štatistiky */
    const cnt = (t, types) => ev.filter(e => e.t === t && types.includes(e.type)).length;
    const xg = t => ev.filter(e => e.t === t).reduce((a, e) => a + (e.xg != null ? e.xg : (xgW[e.type] || 0)), 0);
    const rows = [['Držanie lopty', mm.res.poss[0] + '%', mm.res.poss[1] + '%', mm.res.poss[0], mm.res.poss[1]],
      ['Strely', cnt(0, ['goal', 'save', 'miss']), cnt(1, ['goal', 'save', 'miss'])], ['Na bránu', cnt(0, ['goal', 'save']), cnt(1, ['goal', 'save'])], ['Veľké šance', ev.filter(e => e.t === 0 && e.big).length, ev.filter(e => e.t === 1 && e.big).length],
      ['Očakávané góly (xG)', xg(0).toFixed(1), xg(1).toFixed(1), xg(0), xg(1)], ['Žlté karty', cnt(0, ['yellow']), cnt(1, ['yellow'])]];
    U.$('#mt-stats').innerHTML = rows.map(r => { const a = r[3] != null ? r[3] : +r[1], b = r[4] != null ? r[4] : +r[2], s = Math.max(0.0001, a + b); return '<div class="ms2"><div class="ms2-v"><b>' + r[1] + '</b><span>' + r[0] + '</span><b>' + r[2] + '</b></div><div class="ms2-b"><i style="width:' + (a / s * 100) + '%"></i><i style="width:' + (b / s * 100) + '%"></i></div></div>'; }).join('');
    /* moment */
    const nb = Math.ceil((len + 8) / 5); const bars = new Array(nb).fill(0);
    const rr = U.rng('mom' + mm.startAt);
    for (let i = 0; i < nb; i++) bars[i] = (rr() - 0.5) * 0.8 + (mm.res.poss[0] - 50) / 30;
    for (const e of ev) { const bi = Math.min(nb - 1, Math.floor(e.m / 5)); bars[bi] += (e.t === 0 ? 1 : -1) * (W[e.type] || 0); }
    const curB = clk.phase === 'ft' ? nb : Math.min(nb, Math.floor(clk.mv / 5) + 1);
    const bw = 300 / nb;
    U.$('#mt-mom').innerHTML = '<line x1="0" y1="30" x2="300" y2="30" stroke="#ffffff30"/>' + bars.slice(0, curB).map((v, i) => { const h = Math.min(28, Math.abs(v) * 7); return '<rect x="' + (i * bw + 1) + '" y="' + (v >= 0 ? 30 - h : 30) + '" width="' + (bw - 2) + '" height="' + Math.max(1, h) + '" rx="1.5" fill="' + (v >= 0 ? 'var(--acc)' : '#ff9f43') + '"/>'; }).join('');
    /* udalosti a gól */
    if (ev.length !== UI._mtShown) {
      const last = ev[ev.length - 1];
      if (last && last.type === 'goal' && UI._mtShown >= 0) {
        const keys = last.t === 0 ? mm.home.keys : mm.away.keys;
        const sc0 = Cards.get(keys[last.si]);
        const ov2 = U.$('#match'); ov2.classList.remove('goal-flash'); void ov2.offsetWidth; ov2.classList.add('goal-flash');
        U.vibrate(80); Snd.goal();
        const pop = U.$('#mt-pop');
        if (pop && sc0) { pop.innerHTML = '<div class="gp"><div class="gp-t">GÓÓÓL!</div>' + UI.card(sc0, 'm') + '<div class="gp-n">' + U.esc(sc0.n) + ' ' + last.m + '\'</div></div>'; pop.classList.add('on'); clearTimeout(UI._popT); UI._popT = setTimeout(() => pop.classList.remove('on'), 2600); }
      }
      if (UI._mtShown >= 0 && ev.length > UI._mtShown) ev.slice(UI._mtShown).forEach(e => Voice.event(e));
      UI._mtShown = ev.length;
      const slotsL = mm.home.slots || C.FORMATIONS[mm.home.f].map(s => s[0]);
      const rtL = Sim.rateTeam(0, mm.home.keys, slotsL, ev, mm.seed, clk.mv);
      const liveEl = U.$('#mt-live'); if (liveEl) liveEl.innerHTML = mm.home.keys.map((k, i) => k ? [Cards.get(k), rtL[i], slotsL[i]] : null).filter(x => x && x[0]).sort((a, b) => b[1] - a[1]).map(([c, v, sl]) => '<div class="lr"><span class="lr-p">' + C.posSk(sl) + '</span><span class="lr-n">' + U.esc(c.n) + '</span><b class="r' + Math.floor(v) + '">' + v.toFixed(1) + '</b></div>').join('');
      U.$('#mt-feed').innerHTML = ev.slice().reverse().map(e => '<div class="fe fe-' + e.type + ' t' + e.t + '"><span class="fe-m">' + (e.m > (len / 2) && e.h === 1 ? (len / 2) + '+' + (e.m - len / 2) : e.m > len ? len + '+' + (e.m - len) : e.m) + '\'</span><span class="fe-i">' + ({ goal: U.ico('ball'), save: U.ico('save'), miss: U.ico('miss'), yellow: '<i class="ycard"></i>', red: '<i class="rcard"></i>', ff: U.ico('flag'), info: '·', sub: '⇄', tac: '⚙' })[e.type] + '</span><span>' + U.esc(e.txt) + '</span></div>').join('');
    }
    if (clk.phase === 'ft') { clearInterval(UI._mt); const ff = U.$('#mt-ff'); if (ff) ff.remove(); const pz = U.$('#mt-pz'); if (pz) pz.remove(); UI.matchEnd(); }
  };
  tick();
  UI._mt = setInterval(tick, 200);
};

/* =====================================================================
   VÝZVY – denná záložka a zostava vo formácii s chémiou
   ===================================================================== */
UI._sbcOld = UI.screens.sbc;
UI.screens.sbc = function (tab) {
  tab = tab || 'players';
  const tabs = [['players', 'Hráči'], ['daily', 'Denné'], ['upgrades', 'Upgrady'], ['hybrid', 'Hybridné'], ['score', 'Výmeny']];
  const bar = '<div class="tabs">' + tabs.map(([k, n]) => '<button class="' + (k === tab ? 'on' : '') + '" data-act="go" data-r="sbc" data-a="' + k + '">' + n + '</button>').join('') + '</div>';
  let html = UI._sbcOld(tab).replace(/^<div class="tabs">[\s\S]*?<\/div>/, '');
  if (tab === 'daily') html = html.replace('<div class="pad">', '<div class="pad"><p class="muted small">Nové denné výzvy o polnoci. Každú môžeš splniť raz za deň.</p>');
  return bar + html;
};
UI._sbcdOld = UI.screens.sbcd;
UI.screens.sbcd = function (id) {
  if (C.SBC_SCORE.find(s => s.id === id)) return UI._sbcdOld(id);
  const s = SBC.find(id);
  if (!s) return '<div class="pad empty">Výzva už nie je dostupná.</div>';
  const pr = S.st.sbc.prog[s.id] || [];
  if (!SBC.available(s)) return '<div class="pad empty">Túto výzvu si už splnil.</div>';
  let st = UI.sbcState[id];
  if (!st) st = UI.sbcState[id] = { sq: s.squads.findIndex((_, i) => !pr[i]), uids: new Array(11).fill(null) };
  if (st.sq < 0) st.sq = 0;
  const squad = s.squads[st.sq];
  const f = squad.f || '4-4-2';
  const F = C.FORMATIONS[f];
  const slots = F.map(x => x[0]);
  st.uids = st.uids.map(u => (u && S.item(u) ? u : null)).concat(new Array(11).fill(null)).slice(0, 11);
  const cards = st.uids.map(u => (u ? S.card(u) : null));
  const chk = SBC.check(squad.req, cards, slots);
  const ch = Chem.calc(cards, slots);
  const tr = Chem.rating(cards);
  const pc = s.player ? Cards.get(s.player) : null;
  const pitch = F.map(([pos, x, y], i) => { const P = UI.persp(x, y); return '<div class="slot" style="left:' + P[0] + '%;top:' + P[1] + '%;z-index:' + Math.round(y) + '" data-act="sbcSlot" data-id="' + id + '" data-i="' + i + '">' + (cards[i] ? UI.card(cards[i], 's', { chem: ch.per[i], oop: !ch.inPos[i], slotPos: pos }) : UI.card(null, 's')) + '<span class="slot-pos">' + C.posSk(pos) + '</span></div>'; }).join('');
  return '<div class="pad">' + (pc ? '<div class="sbc-head">' + UI.card(pc, 'm', { attrs: ' data-act="cardInfo" data-k="' + pc.k + '"' }) + '<div><h3>' + U.esc(s.n) + '</h3><p class="muted small">' + U.esc(s.d) + '</p>' + (s.exp ? '<p class="small">Končí za ' + UI.cd(s.exp) + '</p>' : '') + '</div></div>' : '<div class="note">' + U.esc(s.d) + ' Odmena: ' + UI.rewText(s.rew) + '</div>') +
    (s.squads.length > 1 ? '<div class="chips">' + s.squads.map((q, i) => '<button class="chip ' + (i === st.sq ? 'on' : '') + (pr[i] ? ' done' : '') + '" data-act="sbcSq" data-id="' + id + '" data-i="' + i + '">' + (pr[i] ? '✓ ' : '') + U.esc(q.n) + '</button>').join('') + '</div>' : '') +
    (pr[st.sq] ? '<div class="note ok">Tento tím je už odoslaný.</div>' :
    '<div class="sbc-sum"><div><span>Formácia</span><b>' + f + '</b></div><div><span>Hodnotenie</span><b>' + tr + '</b></div><div><span>Chémia</span><b>' + ch.total + '/33</b></div></div>' +
    '<div class="sbc-req">' + chk.lines.map(l => '<div class="' + (l.ok ? 'ok' : 'bad') + '">' + (l.ok ? '✓' : '✗') + ' ' + l.txt + '</div>').join('') + '</div>' +
    '<div class="pitch3d sbc-pitch"><div class="turf"><div class="pitch-lines"></div></div>' + pitch + '</div>' +
    '<div class="row gap"><button class="btn ghost" data-act="sbcClear" data-id="' + id + '">Vyčistiť</button><button class="btn ghost" data-act="sbcAuto" data-id="' + id + '">Doplniť</button><button class="btn wide ' + (chk.ok ? '' : 'dis') + '" data-act="sbcSubmit" data-id="' + id + '">Odoslať</button></div>' +
    '<p class="muted small">Hráči na svojej pozícii dávajú chémiu. Použijú sa hráči z klubu (mimo aktívneho tímu), z úložiska a nepriradených.</p>') + '</div>';
};
A.sbcAuto = function (d) {
  const s = SBC.find(d.id); const st = UI.sbcState[d.id];
  const sq = s.squads[st.sq];
  st.uids = SBC.arrange(SBC.autofill(sq.req, st.uids), sq.f || '4-4-2');
  UI.refresh();
};
A.sbcSubmit = function (d) {
  const s = SBC.find(d.id); const st = UI.sbcState[d.id];
  const sq = s.squads[st.sq];
  const slots = C.FORMATIONS[sq.f || '4-4-2'].map(x => x[0]);
  const cards = st.uids.map(u => (u ? S.card(u) : null));
  if (!SBC.check(sq.req, cards, slots).ok) return UI.toast('Požiadavky nie sú splnené.', 'err');
  const hasTr = st.uids.filter(Boolean).some(u => S.item(u).t);
  UI.confirm('Odoslať tím?', 'Hráči budú natrvalo odobratí z klubu.' + (hasTr ? ' <b>Obsahuje aj obchodovateľných hráčov.</b>' : ''), 'Odoslať', () => {
    const r = SBC.submit(s, st.sq, st.uids);
    if (!r.ok) return UI.toast(r.msg, 'err');
    delete UI.sbcState[d.id];
    S.notify(); Snd.reveal();
    if (r.allDone) { UI.modal('<h2 class="center">Výzva splnená!</h2><p class="center">' + U.esc(r.got.join(', ')) + '</p><p class="muted center small">Balíčky nájdeš v Obchod → Moje balíčky.</p><button class="btn wide" data-act="mclose">Super</button>', { cls: 'sm' }); UI.go('sbc'); }
    else { UI.toast('Tím odoslaný. Pokračuj ďalším.', 'ok'); UI.refresh(); }
  });
};

/* =====================================================================
   v1.2.1 – pripomienka zálohy, nápoveda pri posúvaní kariet
   ===================================================================== */
UI.isHomeApp = () => !!(navigator.standalone || (window.matchMedia && matchMedia('(display-mode: standalone)').matches));
UI.backupDue = function () {
  if (!S.st || !S.st.started) return false;
  const now = Date.now(), MIN = 60000, DAY = 864e5;
  if (S.st.backupWanted) return true;
  if ((S.st.backupSnooze || 0) > now) return false;
  if (!S.st.lastBackup) return now - (S.st.created || now) > 30 * MIN;
  return now - S.st.lastBackup > 2 * DAY;
};
UI.busy = () => !!(U.$('.modal') || U.$('.pack-ov') || (U.$('#match') && U.$('#match').offsetParent !== null && S.st.match));
UI.backupCheck = function () {
  if (!S.st || !S.st.started || UI.busy()) return;
  /* jednorazové upozornenie pri prvom spustení z plochy */
  if (UI.isHomeApp() && !S.st.homeWarned) {
    S.st.homeWarned = true; S.save();
    UI.modal('<div class="backup-ico">' + U.ico('save') + '</div><h3 class="center">Hra je na ploche</h3>' +
      '<p class="center">Save sa ukladá priamo v tejto ikone. <b>Ikonu hry z plochy nemaž</b> – vymazal by si tým aj celý postup.</p>' +
      '<p class="muted small center">Ak ju niekedy musíš vymazať, najprv si v Klub → Nastavenia daj Exportovať a kód si ulož.</p><button class="btn wide" data-act="mclose">Rozumiem</button>', { cls: 'sm' });
    return;
  }
  if (!UI.backupDue()) return;
  const big = S.st.backupWanted;
  S.st.backupWanted = false; S.save();
  const code = S.exportCode();
  UI.modal('<div class="backup-ico">' + U.ico('save') + '</div><h3 class="center">' + (big ? 'Super úlovok – zálohuj si save' : 'Zálohuj si save') + '</h3>' +
    '<p class="muted small center">Save je uložený len v tomto zariadení. Keď vymažeš dáta prehliadača alebo ikonu hry z plochy, prídeš oň. Skopíruj si kód a ulož ho napr. do Poznámok – cez Klub → Nastavenia → Importovať ho kedykoľvek obnovíš.</p>' +
    '<textarea class="inp code" readonly id="exp-code">' + code + '</textarea>' +
    '<button class="btn wide" data-act="copyCode">Kopírovať kód</button><button class="btn wide ghost" data-act="backupLater">' + (big ? 'Teraz nie' : 'Pripomenúť zajtra') + '</button>', { cls: 'sm' });
};
/* veľký úlovok = ikona, hrdina, karta 88+ alebo veľká odmena */
(function () {
  const origR = Packs.receive;
  Packs.receive = function (res) {
    const out = origR(res);
    try { if ((res.cards || []).map(Cards.get).some(c => c && (c.legend || c.r >= 88))) S.st.backupWanted = true; } catch (e) {}
    return out;
  };
  const origG = S.grant;
  S.grant = function (rew, label) {
    const out = origG.apply(this, arguments);
    try { if (rew && ((rew.coins || 0) >= 40000 || /icon|hero|2x86/.test(rew.pack || ''))) S.st.backupWanted = true; } catch (e) {}
    return out;
  };
})();
setInterval(() => { if (S.st && S.st.backupWanted && !UI.busy()) UI.backupCheck(); }, 3000);
A.backupLater = function () { S.st.backupSnooze = Date.now() + (S.st.lastBackup ? 864e5 : 6 * 3600e3); S.save(); UI.closeModal(); };
(function () {
  const orig = A.copyCode;
  A.copyCode = function (d) { orig(d); S.st.lastBackup = Date.now(); S.st.backupSnooze = 0; S.save(); };
})();

UI.tabHints = function () {
  U.$$('.tabs').forEach(t => {
    const more = t.scrollWidth - t.clientWidth > 4;
    t.classList.toggle('more-r', more && t.scrollLeft + t.clientWidth < t.scrollWidth - 4);
    t.classList.toggle('more-l', more && t.scrollLeft > 4);
  });
};
document.addEventListener('scroll', e => { if (e.target.classList && e.target.classList.contains('tabs')) UI.tabHints(); }, true);
window.addEventListener('resize', () => UI.tabHints());
new MutationObserver(() => requestAnimationFrame(UI.tabHints)).observe(document.getElementById('view'), { childList: true });
