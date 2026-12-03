/* Football 27 – používateľské rozhranie (časť 1: základ, karty, domov, obchod, balíčky, klub) */
'use strict';

const UI = { route: 'home', args: [], acts: {}, history: [], modalStack: [] };
const A = UI.acts;

/* =====================================================================
   KOMPONENTY
   ===================================================================== */
UI.face = function (c) {
  const col = U.clubColors(c.club);
  const long = c.g === 1 && U.hash('l' + c.id) % 3 !== 0;
  return '<svg class="fc-face" viewBox="0 0 100 100" aria-hidden="true">' +
    (long ? '<path d="M31 30 C27 56 32 68 39 72 L61 72 C68 68 73 56 69 30 Z" fill="currentColor" opacity=".75"/>' : '') +
    '<path d="M8 100 C10 80 24 71 39 67 L43 59 L57 59 L61 67 C76 71 90 80 92 100 Z" fill="currentColor"/>' +
    '<ellipse cx="50" cy="35" rx="15.5" ry="19" fill="currentColor"/>' +
    '<path d="M39 67 L50 79 L61 67" fill="none" stroke="' + col[0] + '" stroke-width="3.2" stroke-linejoin="round" opacity=".9"/>' +
    '</svg>';
};
UI.card = function (c, size, opt) {
  if (!c) return '<div class="fc fc-empty sz-' + (size || 'm') + '"><span>+</span></div>';
  opt = opt || {};
  const gk = c.pos === 'GK';
  const labels = gk ? C.FACETS_GK : C.FACETS;
  const ed = C.EDITIONS[c.ed];
  const edLabel = c.ed === 'base' ? '' : (ed ? ed.short : '');
  let stats = '';
  if (size !== 'xs' && size !== 's') {
    const st = i => '<span><b>' + c.f[i] + '</b><i>' + labels[i] + '</i></span>';
    stats = '<div class="fc-stats"><div>' + st(0) + st(1) + st(2) + '</div><div>' + st(3) + st(4) + st(5) + '</div></div>';
  }
  const chem = opt.chem != null ? '<div class="fc-chem">' + [0, 1, 2].map(i => '<i class="' + (i < opt.chem ? 'on' : '') + '"></i>').join('') + '</div>' : '';
  const oop = opt.oop ? '<div class="fc-oop">!</div>' : '';
  const ut = opt.untr ? '<div class="fc-ut" title="Neobchodovateľná"></div>' : '';
  return '<div class="fc ' + Cards.tierClass(c) + ' sz-' + (size || 'm') + (opt.cls ? ' ' + opt.cls : '') + '"' + (opt.attrs || '') + '>' +
    '<div class="fc-bg"></div><div class="fc-frame"></div><div class="fc-shine"></div>' +
    UI.face(c) +
    '<div class="fc-r">' + c.r + '</div><div class="fc-p">' + C.posSk(opt.slotPos && Cards.inPos(c, opt.slotPos) ? opt.slotPos : c.pos) + '</div>' +
    (size === 'xs' ? '' : '<div class="fc-side">' + U.flag(c.nat, 'fc-flag') + (size === 's' ? '' : U.leagueBadge(c.league, 'fc-lgb')) + U.clubBadge(c.club, 'fc-crest') + '</div>') +
    (edLabel && size !== 'xs' && size !== 's' ? '<div class="fc-ed">' + edLabel + '</div>' : '') +
    (size === 'xs' ? '' : '<div class="fc-name">' + U.esc(c.n) + '</div>') + stats + chem + oop + ut +
    '</div>';
};
UI.coin = '<i class="ico-coin"></i>';
UI.fpIco = '<i class="ico-fp"></i>';
UI.cost = function (c, fp) {
  let s = '';
  if (c) s += '<span class="cst">' + UI.coin + U.fmt(c) + '</span>';
  if (fp) s += '<span class="cst">' + UI.fpIco + U.fmt(fp) + '</span>';
  return s || 'Zadarmo';
};
UI.packArt = function (art, label, sz) {
  return '<div class="pack pk-' + art + ' ' + (sz || '') + '"><div class="pk-foil"></div><div class="pk-crimp t"></div><div class="pk-crimp b"></div>' +
    '<div class="pk-emblem"><b>27</b><span>FOOTBALL</span></div>' + (label ? '<div class="pk-lbl">' + U.esc(label) + '</div>' : '') + '<div class="pk-sheen"></div></div>';
};
UI.bar = function (v, max, cls) { return '<div class="bar ' + (cls || '') + '"><i style="width:' + U.clamp((v / Math.max(1, max)) * 100, 0, 100) + '%"></i></div>'; };
UI.cd = function (ts, prefix) { return '<span class="cd" data-cd="' + ts + '" data-pre="' + U.esc(prefix || '') + '">' + U.esc(prefix || '') + U.time(ts - Date.now()) + '</span>'; };
UI.stars = function (n) { let s = ''; for (let i = 1; i <= 5; i++) s += n >= i ? '★' : n >= i - 0.5 ? '⯪' : '☆'; return '<span class="stars">' + s + '</span>'; };
UI.rewText = function (rew) {
  if (!rew) return '';
  const p = [];
  if (rew.coins) p.push(UI.coin + U.fmt(rew.coins));
  if (rew.fp) p.push(UI.fpIco + U.fmt(rew.fp));
  if (rew.pack) [].concat(rew.pack).forEach(k => p.push(U.ico('pack', 'i-in') + U.esc((C.allPacks()[k] || {}).n || k)));
  if (rew.item) { const c = Cards.get(rew.item); if (c) p.push(U.ico('cards', 'i-in') + U.esc(c.n)); }
  if (rew.xp) p.push(rew.xp + ' XP');
  return p.join(' · ');
};
UI.locked = function (f) {
  return '<div class="locked-box"><div class="lock-ico">' + U.ico('lock') + '</div><h3>' + C.FEATURE_NAMES[f] + '</h3><p>Odomkne sa na <b>úrovni ' + C.featureLevel(f) + '</b>. Hraj zápasy a plň ciele – prvé úrovne idú rýchlo.</p><button class="btn" data-act="go" data-r="levels">Úrovne sezóny</button></div>';
};

/* ---------- toast a modály ---------- */
UI.toast = function (msg, type) {
  const el = U.h('<div class="toast ' + (type || '') + '">' + msg + '</div>');
  U.$('#toasts').appendChild(el);
  setTimeout(() => el.classList.add('out'), 2800);
  setTimeout(() => el.remove(), 3300);
};
UI.modal = function (html, opt) {
  opt = opt || {};
  const el = U.h('<div class="modal ' + (opt.cls || '') + '"><div class="modal-bg" data-act="' + (opt.locked ? 'noop' : 'mclose') + '"></div><div class="modal-box">' +
    (opt.locked ? '' : '<div class="mhead"><span class="mgrab"></span><button class="mx" data-act="mclose" aria-label="Zavrieť">✕</button></div>') +
    '<div class="modal-in">' + html + '</div></div></div>');
  U.$('#modals').appendChild(el);
  UI.modalStack.push(el);
  UI.pushNav('m');
  requestAnimationFrame(() => el.classList.add('in'));
  return el;
};
UI._removeTop = function () {
  const el = UI.modalStack.pop();
  if (!el) return;
  el.classList.remove('in');
  setTimeout(() => el.remove(), 200);
};
UI.closeModal = function () {
  if (!UI.modalStack.length) return;
  UI.popNav(1);
  UI._removeTop();
};
UI.closeAll = function () {
  const n = UI.modalStack.length;
  if (!n) return;
  UI.popNav(n);
  while (UI.modalStack.length) UI._removeTop();
};
/* krok späť – prepojenie s gestom/tlačidlom Späť v prehliadači */
UI.navDepth = 0; UI._skipPop = 0;
UI._pendingPush = 0;
UI.pushNav = function (kind) { if (UI._skipPop > 0) { UI._pendingPush++; return; } try { history.pushState({ f27: kind, d: ++UI.navDepth }, ''); } catch (e) { /* nič */ } };
UI.popNav = function (n) {
  const back = Math.min(n, UI.navDepth);
  if (back > 0) { UI._skipPop++; UI.navDepth -= back; try { history.go(-back); } catch (e) { UI._skipPop--; } }
};
window.addEventListener('popstate', () => {
  if (UI._skipPop > 0) { UI._skipPop--; if (!UI._skipPop) { const n = UI._pendingPush; UI._pendingPush = 0; for (let i = 0; i < n; i++) UI.pushNav('s'); } return; }
  UI.navDepth = Math.max(0, UI.navDepth - 1);
  if (U.$('.pack-ov')) { if (UI._packBack) UI._packBack(); return; }
  if (UI.modalStack.length) { UI._removeTop(); return; }
  if (S.st && S.st.match && !S.st.match.applied) { UI.pushNav('x'); return; }
  UI.back(true);
});
UI.confirm = function (title, text, okLabel, onOk) {
  UI._confirmCb = onOk;
  UI.modal('<h3>' + title + '</h3><p class="muted">' + text + '</p><div class="row gap"><button class="btn ghost" data-act="mclose">Zrušiť</button><button class="btn" data-act="confirmOk">' + (okLabel || 'OK') + '</button></div>', { cls: 'sm' });
};
A.confirmOk = function () { UI.closeModal(); const cb = UI._confirmCb; UI._confirmCb = null; if (cb) cb(); };
A.mclose = () => UI.closeModal();
A.noop = () => {};

UI.levelUps = function (ups) {
  setTimeout(() => {
    const html = ups.map(u => '<div class="lvlup"><div class="lvl-num">' + u.lvl + '</div><div><b>Úroveň ' + u.lvl + '!</b>' +
      (u.got.length ? '<div class="muted">Odmena: ' + U.esc(u.got.join(', ')) + '</div>' : (u.lvl > C.LEVEL_REWARD_MAX ? '<div class="muted">Úroveň navyše – bez odmeny.</div>' : '')) +
      (u.un.length ? '<div class="unl">Odomknuté: ' + u.un.join(', ') + '</div>' : '') + '</div></div>').join('');
    UI.modal('<h2 class="center">Nová úroveň!</h2>' + html + '<button class="btn wide" data-act="mclose">Super</button>', { cls: 'sm lvl' });
    UI.updateHeader();
  }, 400);
};

/* =====================================================================
   ROUTER A HLAVIČKA
   ===================================================================== */
UI.titles = { home: 'Domov', play: 'Hrať', squad: 'Tím', transfers: 'Prestupy', store: 'Obchod', club: 'Klub', market: 'Prestupový trh', tl: 'Prestupová listina', unassigned: 'Nepriradené', storage: 'Úložisko SBC', sbc: 'Výzvy (SBC)', sbcd: 'Výzva', obj: 'Ciele', evo: 'Evolúcie', gallery: 'FUT Galéria', levels: 'Úrovne sezóny', settings: 'Nastavenia', players: 'Hráči', mypacks: 'Moje balíčky', sb: 'Squad Battles', rivals: 'Divízie', champs: 'Champions', draft: 'Draft', rush: 'Rush', friendly: 'Priateľský zápas', squads: 'Správa tímov', stats: 'Štatistiky', cons: 'Spotrebné predmety' };
UI.tabOf = { home: 'home', obj: 'home', evo: 'home', gallery: 'home', levels: 'home', sbc: 'home', sbcd: 'home', play: 'play', sb: 'play', rivals: 'play', champs: 'play', draft: 'play', rush: 'play', friendly: 'play', squad: 'squad', squads: 'squad', transfers: 'transfers', market: 'transfers', tl: 'transfers', unassigned: 'transfers', storage: 'transfers', store: 'store', mypacks: 'store', club: 'club', players: 'club', settings: 'club', stats: 'club', cons: 'club' };
UI.go = function (route, args, noPush) {
  if (S.st && S.st.match && !S.st.match.applied) { UI.showMatch(); return; }
  if (!noPush && (UI.route !== route || JSON.stringify(UI.args) !== JSON.stringify(args || []))) { UI.history.push([UI.route, UI.args]); UI.pushNav('s'); }
  if (UI.history.length > 30) UI.history.shift();
  UI.route = route; UI.args = args || [];
  UI.render();
  U.$('#view').scrollTop = 0;
};
UI.back = function (fromPop) {
  if (!fromPop && UI.history.length && UI.navDepth > 0) { UI.closeAll(); history.back(); return; }
  if (UI.modalStack.length) UI.closeAll();
  const h = UI.history.pop();
  if (h) UI.go(h[0], h[1], true); else UI.go('home', [], true);
};
A.go = d => UI.go(d.r, d.a ? d.a.split('|') : []);
A.back = () => UI.back();
A.tab = d => { UI.closeAll(); if (UI.navDepth > 0) UI.popNav(UI.navDepth); UI.history = []; UI.go(d.r, [], true); };

UI.fitTitle = function () {
  const t = U.$('#hdr-title'); if (!t) return;
  let fs = 21; t.style.fontSize = '';
  while (t.scrollWidth > t.clientWidth + 1 && fs > 14) { fs -= 1; t.style.fontSize = fs + 'px'; }
};
UI.updateHeader = function () {
  if (!S.st) return;
  U.$('#hdr-coins').textContent = U.fmtHdr(S.st.coins);
  U.$('#hdr-fp').textContent = U.fmtHdr(S.st.fp);
  U.$('#hdr-lvl').textContent = S.st.lvl;
  UI.fitTitle();
  const need = C.xpForLevel(S.st.lvl);
  U.$('#hdr-xp').style.width = U.clamp(S.st.xp / need * 100, 0, 100) + '%';
  const ob = Obj.claimable();
  const badge = U.$('#nav-home-badge'); badge.textContent = ob; badge.style.display = ob ? '' : 'none';
  const un = S.st.unassigned.length + S.st.tl.filter(l => l.st === 'sold').length;
  const b2 = U.$('#nav-tr-badge'); b2.textContent = un; b2.style.display = un ? '' : 'none';
  const pk = S.st.packs.length;
  const b3 = U.$('#nav-st-badge'); b3.textContent = pk; b3.style.display = pk ? '' : 'none';
};
UI.render = function () {
  const fn = UI.screens[UI.route] || UI.screens.home;
  const tab = UI.tabOf[UI.route] || 'home';
  U.$$('#nav button').forEach(b => b.classList.toggle('on', b.dataset.r === tab));
  const isRoot = ['home', 'play', 'squad', 'transfers', 'store', 'club'].includes(UI.route);
  U.$('#hdr-back').style.visibility = isRoot ? 'hidden' : 'visible';
  U.$('#hdr-title').textContent = UI.titles[UI.route] || '';
  U.$('#hdr-title').style.fontSize = '';
  let html;
  try { html = fn.apply(null, UI.args); } catch (e) { console.error(e); html = '<div class="pad"><p>Chyba obrazovky: ' + U.esc(e.message) + '</p></div>'; }
  const v = U.$('#view');
  v.innerHTML = '<div class="screen enter">' + html + '</div>';
  UI.updateHeader();
  UI.fitTitle();
  if (UI.after) { const f = UI.after; UI.after = null; f(); }
};
UI.refresh = function () { const st = U.$('#view').scrollTop; UI.render(); U.$('#view').scrollTop = st; };
UI.screens = {};

/* =====================================================================
   DOMOV
   ===================================================================== */
UI.screens.home = function () {
  const p = Promo.period();
  const ed = Promo.edOf(p);
  const team = Promo.team(p).map(Cards.get).filter(Boolean).sort((a, b) => b.r - a.r);
  const totw = Promo.totw(p).map(Cards.get).filter(Boolean).sort((a, b) => b.r - a.r);
  const need = C.xpForLevel(S.st.lvl);
  const ob = Obj.claimable();
  const evoActive = Object.values(S.st.items).filter(it => it.evo && !it.evo.done).length;
  const sold = S.st.tl.filter(l => l.st === 'sold').length;
  return '<div class="pad">' +
    (S.st.unassigned.length ? '<div class="alert" data-act="go" data-r="unassigned">' + U.ico('inbox') + ' Máš <b>' + S.st.unassigned.length + '</b> nepriradených predmetov. Ťukni a vyrieš ich.</div>' : '') +
    (S.st.packs.length ? '<div class="alert gold" data-act="go" data-r="mypacks">' + U.ico('pack') + ' Máš <b>' + S.st.packs.length + '</b> neotvorených balíčkov.</div>' : '') +
    '<div class="promo-hero ' + 'pr-' + C.EDITIONS[ed].theme + '" data-act="go" data-r="store">' +
      '<div class="ph-top"><span class="tag live">● LIVE</span><span class="ph-cd">Nové promo za ' + UI.cd(Promo.nextAt()) + '</span></div>' +
      '<h2>' + C.EDITIONS[ed].n + '</h2><p>' + team.length + ' nových kariet v balíčkoch a výzvach</p>' +
      '<div class="ph-cards">' + team.slice(0, 4).map(c => UI.card(c, 's', { attrs: ' data-act="cardInfo" data-k="' + c.k + '"' })).join('') + '</div></div>' +
    '<div class="grid2">' +
      '<div class="tile big" data-act="go" data-r="obj"><h4>Ciele</h4>' + (ob ? '<span class="pill hot">' + ob + ' na vyzdvihnutie</span>' : '<span class="muted">Denné, týždenné, začiatok</span>') + '<div class="tile-ico">' + U.ico('target') + '</div></div>' +
      '<div class="tile big" data-act="go" data-r="sbc"><h4>Výzvy (SBC)</h4><span class="muted">Hráčske, upgrady, výmeny</span><div class="tile-ico">' + U.ico('puzzle') + '</div></div>' +
      '<div class="tile totw-tile" data-act="showTotw"><h4>Tím týždňa</h4><span class="muted">Nový za ' + UI.cd(Promo.nextAt()) + '</span><div class="mini-row">' + totw.slice(0, 3).map(c => UI.card(c, 'xs')).join('') + '</div></div>' +
      '<div class="tile" data-act="go" data-r="evo"><h4>Evolúcie</h4><span class="muted">' + (S.unlocked('evo') ? (evoActive ? evoActive + ' aktívne' : 'Vylepši svoje karty') : '' + U.ico('lock') + ' Úroveň ' + C.featureLevel('evo')) + '</span><div class="tile-ico">' + U.ico('evo') + '</div></div>' +
      '<div class="tile" data-act="go" data-r="tl"><h4>Prestupová listina</h4><span class="muted">' + S.st.tl.length + ' predmetov' + (sold ? ' · <b class="ok">' + sold + ' predané</b>' : '') + '</span><div class="tile-ico">' + U.ico('transfers') + '</div></div>' +
      '<div class="tile" data-act="go" data-r="gallery"><h4>FUT Galéria</h4><span class="muted">' + (S.unlocked('gallery') ? 'Úroveň ' + Gallery.level() + ' · ' + S.st.gallery.tokens + ' žetónov' : '' + U.ico('lock') + ' Úroveň ' + C.featureLevel('gallery')) + '</span><div class="tile-ico">' + U.ico('gallery') + '</div></div>' +
    '</div>' +
    '<div class="tile wide" data-act="go" data-r="levels"><div class="row between"><h4>Úroveň sezóny ' + S.st.lvl + '</h4><span class="muted">' + S.st.xp + ' / ' + need + ' XP</span></div>' + UI.bar(S.st.xp, need, 'xp') +
      '<span class="muted small">' + (S.st.lvl < C.LEVEL_REWARD_MAX ? 'Ďalšia odmena: ' + (UI.rewText(C.levelReward(S.st.lvl + 1)) || '–') : 'Úrovne navyše – bez odmien') + '</span></div>' +
    '<div class="tile wide" data-act="go" data-r="play"><div class="row between"><div><h4>Hraj teraz</h4><span class="muted">Squad Battles, Divízie, Draft, Rush…</span></div><span class="big-arrow">▶</span></div></div>' +
    '</div>';
};
A.showTotw = function () {
  const p = Promo.period();
  const totw = Promo.totw(p).map(Cards.get).filter(Boolean).sort((a, b) => b.r - a.r);
  UI.modal('<h2>Tím týždňa</h2><p class="muted">Nový tím príde za ' + UI.cd(Promo.nextAt()) + '. Karty padajú v balíčkoch a dajú sa kúpiť na trhu.</p><div class="card-grid">' + totw.map(c => UI.card(c, 'm', { attrs: ' data-act="cardInfo" data-k="' + c.k + '"' })).join('') + '</div>', { cls: 'full' });
};

/* =====================================================================
   DETAIL KARTY
   ===================================================================== */
A.cardInfo = d => UI.cardDetail(d.k ? { k: d.k } : { u: d.u }, d.ctx);
UI.cardDetail = function (ref, ctx) {
  const it = ref.u ? S.item(ref.u) : null;
  const c = it ? S.card(it.u) : Cards.get(ref.k);
  if (!c) return;
  const gk = c.pos === 'GK';
  const groups = gk ? C.ATTR_GROUPS_GK : C.ATTR_GROUPS;
  const ph = Price.history(c);
  const mv = Price.now(c);
  const qs = Price.quickSell(c);
  const max = Math.max(...ph.pts), min = Math.min(...ph.pts);
  const pts = ph.pts.map((v, i) => (i * (300 / 23)).toFixed(1) + ',' + (90 - ((v - min) / Math.max(1, max - min)) * 75).toFixed(1)).join(' ');
  let actions = '';
  if (it) {
    const loc = it.l;
    const tl = S.st.tl.find(x => x.u === it.u);
    if (loc === 'unassigned' || loc === 'storage') actions += '<button class="btn" data-act="itemClub" data-u="' + it.u + '">Poslať do klubu</button>';
    if (it.t && loc !== 'tl') actions += '<button class="btn" data-act="itemList" data-u="' + it.u + '">Na prestupový trh</button>';
    if (loc === 'tl' && tl && tl.st !== 'sold') actions += '<button class="btn" data-act="itemList" data-u="' + it.u + '">' + (tl.st === 'active' ? 'Zmeniť ponuku' : 'Znovu na trh') + '</button><button class="btn ghost" data-act="itemUnlist" data-u="' + it.u + '">Stiahnuť do klubu</button>';
    if (!it.t && loc === 'unassigned') actions += '<button class="btn ghost" data-act="itemStorage" data-u="' + it.u + '">Do úložiska SBC</button>';
    if (loc === 'club' && !S.inActiveSquad(it.u)) actions += '<button class="btn ghost" data-act="itemToSquad" data-u="' + it.u + '">Do zostavy</button>';
    if (loc === 'club' || loc === 'unassigned') actions += '<button class="btn ghost" data-act="itemPos" data-u="' + it.u + '">Pozícia</button><button class="btn ghost" data-act="itemCS" data-u="' + it.u + '">Štýl chémie' + (c.cs ? ': ' + C.CHEM_STYLES[c.cs].n : '') + '</button>';
    if (!tl || tl.st !== 'active') actions += '<button class="btn danger" data-act="itemQS" data-u="' + it.u + '">Rýchly predaj ' + UI.coin + U.fmt(qs) + '</button>';
  }
  const evoInfo = it && it.evo ? '<div class="note">Evolúcia: ' + U.esc((C.EVOS.find(e => e.id === it.evo.id) || {}).n || '') + (it.evo.done ? ' – dokončená' : ' – úroveň ' + (it.evo.lvl + 1)) + '</div>' : '';
  const info = '<table class="kv">' +
      '<tr><td>Klub</td><td>' + U.clubBadge(c.club, 'crest-sm') + ' ' + U.esc(c.club) + '</td></tr>' +
      '<tr><td>Liga</td><td>' + U.leagueBadge(c.league) + ' ' + U.esc(c.league) + '</td></tr>' +
      '<tr><td>Národnosť</td><td>' + U.flag(c.nat) + ' ' + U.esc(U.nationName(c.nat)) + '</td></tr>' +
      '<tr><td>Pozície</td><td>' + Cards.positions(c).map(C.posSk).join(', ') + '</td></tr>' +
      '<tr><td>Roly</td><td>' + Roles.of(c).map(r => '<span class="role ' + (r.lvl === '++' ? 'pp' : r.lvl === '+' ? 'p' : '') + '">' + U.esc(r.n) + r.lvl + ' <i>' + C.posSk(r.pos) + '</i></span>').join(' ') + '</td></tr>' +
      '<tr><td>Vek</td><td>' + c.age + ' rokov</td></tr>' +
      '<tr><td>Silnejšia noha</td><td>' + (c.ft ? 'Ľavá' : 'Pravá') + '</td></tr>' +
      '<tr><td>Slabšia noha</td><td class="gold">' + '★'.repeat(c.wf) + '</td></tr>' +
      '<tr><td>Skill moves</td><td class="gold">' + '★'.repeat(c.sm) + '</td></tr>' +
      '<tr><td>Pohlavie</td><td>' + (c.g ? 'Ženy' : 'Muži') + '</td></tr>' +
    '</table>' + evoInfo +
    (c.ps.length ? '<h4>PlayStyles</h4><div class="ps-list">' + c.ps.map(p => '<span class="ps ' + (p.plus ? 'plus' : '') + '">' + U.esc(C.PLAYSTYLE_SK[p.n] || p.n) + (p.plus ? '+' : '') + '</span>').join('') + '</div>' : '');
  const attrs = '<div class="attrs">' + groups.map((g, gi) => '<div class="ag"><div class="ag-h"><span>' + g[0] + '</span><b>' + (gk && gi === 1 ? '' : c.f[gi]) + '</b></div>' +
      g[1].map(([ai, nm]) => '<div class="ar"><span>' + nm + '</span><i class="ab"><i style="width:' + c.a[ai] + '%" class="v' + Math.floor(c.a[ai] / 10) + 'b"></i></i><b class="v' + Math.floor(c.a[ai] / 10) + '">' + c.a[ai] + '</b></div>').join('') + '</div>').join('') + '</div>';
  const price = '<div class="price-box"><div class="pgrid"><div><span>Aktuálne</span><div class="pv">' + UI.coin + U.fmt(mv) + '</div></div>' +
      '<div><span>Najčastejšie</span><div class="pv">' + U.fmt(ph.common) + '</div></div><div><span>Najnižšie</span><div class="pv lo">' + U.fmt(ph.min) + '</div></div><div><span>Najvyššie</span><div class="pv hi">' + U.fmt(ph.max) + '</div></div></div>' +
      '<svg class="chart" viewBox="0 0 300 100" preserveAspectRatio="none"><polyline points="' + pts + '" fill="none" stroke="currentColor" stroke-width="2.5" vector-effect="non-scaling-stroke"/></svg><div class="muted small">Posledných 12 hodín · rýchly predaj: ' + U.fmt(qs) + '</div></div>';
  const html = '<div class="cd-top"><div class="cd-card">' + UI.card(c, 'l', { untr: it && !it.t }) + '</div>' +
    '<h2 class="cd-name">' + U.esc(c.fn || c.n) + '</h2><div class="cd-tags"><span class="tag ' + Cards.tierClass(c) + '-tag">' + Cards.edName(c) + '</span>' + (it ? '<span class="tag">' + (it.t ? 'Obchodovateľná' : 'Neobchodovateľná') + '</span>' : '') + '<span class="tag">' + UI.coin + U.fmtShort(mv) + '</span></div></div>' +
    '<div class="dtabs"><button class="on" data-act="dtab" data-t="0">Prehľad</button><button data-act="dtab" data-t="1">Atribúty</button><button data-act="dtab" data-t="2">Cena</button></div>' +
    '<div class="dpanel on">' + info + '</div><div class="dpanel">' + attrs + '</div><div class="dpanel">' + price + '</div>' +
    (actions ? '<div class="actions">' + actions + '</div>' : '') + '<button class="btn ghost wide" data-act="mclose" style="margin-top:12px">Zavrieť</button>';
  UI.modal(html, { cls: 'full detail' });
};
A.dtab = function (d, el) {
  const box = el.closest('.modal-in');
  U.$$('.dtabs button', box).forEach((b, i) => b.classList.toggle('on', i === +d.t));
  U.$$('.dpanel', box).forEach((p, i) => p.classList.toggle('on', i === +d.t));
};
A.itemClub = function (d) {
  const ok = S.sendToClub(d.u);
  if (!ok) UI.toast('Tento hráč už v klube je (duplikát).', 'err'); else UI.toast('Poslané do klubu.');
  UI.closeModal(); S.notify(); UI.refresh();
};
A.itemStorage = function (d) {
  if (S.sendToStorage(d.u)) UI.toast('Uložené do úložiska SBC.'); else UI.toast('Úložisko je plné alebo karta je obchodovateľná.', 'err');
  UI.closeModal(); S.notify(); UI.refresh();
};
A.itemQS = function (d) {
  const c = S.card(d.u);
  UI.confirm('Rýchly predaj', 'Predať ' + U.esc(c.n) + ' za ' + U.fmt(Price.quickSell(c)) + ' mincí? Karta zmizne.', 'Predať', () => {
    const v = S.quickSell(d.u); Snd.coin(); UI.toast('Predané za ' + U.fmt(v) + ' mincí.'); UI.closeAll(); S.notify(); UI.refresh();
  });
};
A.itemUnlist = function (d) { Market.unlist(d.u); UI.closeAll(); S.notify(); UI.refresh(); };
A.itemPos = function (d) {
  const c = S.card(d.u); const it = S.item(d.u);
  const base = Cards.get(it.k);
  const own = Cards.positions(base).concat(it.xpos || []).filter((x, i, a) => a.indexOf(x) === i);
  const others = C.POS_LIST.filter(p => !own.includes(p) && p !== 'GK' && base.pos !== 'GK');
  UI.modal('<h3>Pozícia – ' + U.esc(c.n) + '</h3><p class="muted">Vyber hlavnú pozíciu z tých, ktoré hráč ovláda (zadarmo):</p><div class="chips">' +
    own.map(p => '<button class="chip ' + (c.pos === p ? 'on' : '') + '" data-act="setPos" data-u="' + d.u + '" data-p="' + p + '">' + C.posSk(p) + '</button>').join('') + '</div>' +
    (others.length ? '<p class="muted">Naučiť novú pozíciu (spotrebuje 1× Zmena pozície, máš ' + (S.st.cons.poschange || 0) + '):</p><div class="chips">' + others.map(p => '<button class="chip" data-act="addPos" data-u="' + d.u + '" data-p="' + p + '">+ ' + C.posSk(p) + '</button>').join('') + '</div>' : ''), { cls: 'sm' });
};
A.setPos = function (d) { const it = S.item(d.u); it.pos = d.p; DB.cache.delete(it.k); UI.closeAll(); S.notify(); UI.toast('Pozícia nastavená: ' + C.posSk(d.p)); UI.refresh(); };
A.addPos = function (d) {
  if (!(S.st.cons.poschange > 0)) { UI.toast('Nemáš predmet Zmena pozície. Kúp ho v Obchode → Predmety.', 'err'); return; }
  const it = S.item(d.u); S.st.cons.poschange--; it.xpos = (it.xpos || []).concat([d.p]); it.pos = d.p;
  UI.closeAll(); S.notify(); UI.toast('Nová pozícia: ' + C.posSk(d.p)); UI.refresh();
};
A.itemCS = function (d) {
  const c = S.card(d.u);
  const gk = c.pos === 'GK';
  const list = Object.entries(C.CHEM_STYLES).filter(([, v]) => !!v.gk === gk);
  UI.modal('<h3>Štýl chémie – ' + U.esc(c.n) + '</h3><p class="muted">Bonus k štatistikám podľa chémie hráča v tíme. Každá zmena spotrebuje 1× Štýl chémie (máš ' + (S.st.cons.chemstyle || 0) + ').</p><div class="cs-list">' +
    list.map(([k, v]) => '<button class="cs ' + (c.cs === k ? 'on' : '') + '" data-act="setCS" data-u="' + d.u + '" data-cs="' + k + '"><b>' + v.n + '</b><span>' + v.b.map((x, i) => (x ? '+' + x + ' ' + (gk ? C.FACETS_GK : C.FACETS)[i] : '')).filter(Boolean).join(' ') + '</span></button>').join('') + '</div>', { cls: 'sm' });
};
A.setCS = function (d) {
  if (!(S.st.cons.chemstyle > 0)) { UI.toast('Nemáš predmet Štýl chémie. Kúp ho v Obchode → Predmety.', 'err'); return; }
  S.st.cons.chemstyle--; S.item(d.u).cs = d.cs; UI.closeAll(); S.notify(); UI.toast('Štýl chémie: ' + C.CHEM_STYLES[d.cs].n); UI.refresh();
};
A.itemToSquad = function (d) {
  const sq = S.squad(); const c = S.card(d.u);
  const slots = C.FORMATIONS[sq.f].map(s => s[0]);
  UI.modal('<h3>Do zostavy – ' + U.esc(c.n) + '</h3><p class="muted">Vyber miesto, ktoré nahradí:</p><div class="slot-list">' +
    slots.map((p, i) => { const o = sq.xi[i] ? S.card(sq.xi[i]) : null; return '<button class="slot-btn ' + (Cards.inPos(c, p) ? 'fit' : '') + '" data-act="putSquad" data-u="' + d.u + '" data-i="' + i + '"><b>' + C.posSk(p) + '</b> ' + (o ? U.esc(o.n) + ' (' + o.r + ')' : '– prázdne –') + '</button>'; }).join('') + '</div>', { cls: 'sm' });
};
A.putSquad = function (d) {
  const sq = S.squad(); const i = +d.i;
  const prev = sq.xi[i];
  const bi = sq.bench.indexOf(d.u);
  if (bi >= 0) sq.bench[bi] = prev; else { const ei = sq.bench.indexOf(null); if (prev && ei >= 0) sq.bench[ei] = prev; }
  sq.xi[i] = d.u;
  UI.closeAll(); S.notify(); UI.toast('Hráč pridaný do zostavy.'); UI.refresh();
};

/* =====================================================================
   OBCHOD
   ===================================================================== */
UI.screens.store = function (tab) {
  tab = tab || 'promo';
  const tabs = [['promo', 'Promo'], ['classic', 'Klasické'], ['coins', 'Mince'], ['fp', 'FC Pointy'], ['items', 'Predmety']];
  let body = '';
  if (tab === 'promo' || tab === 'classic') {
    const ed = Promo.edOf(Promo.period());
    body = (tab === 'promo' ? '<div class="note">Aktuálne promo: <b>' + C.EDITIONS[ed].n + '</b> · končí za ' + UI.cd(Promo.nextAt()) + '</div>' : '') +
      C.SHOP_PACKS[tab].map(k => {
        const P = C.PACKS[k];
        return '<div class="pack-row">' + UI.packArt(P.art, '', 'sm') + '<div class="pr-info"><h4>' + U.esc(P.n) + (P.tr ? '' : ' <span class="ut">⊘</span>') + '</h4><p class="muted small">' + U.esc(P.desc) + '</p><div class="row gap">' +
          (P.c ? '<button class="btn sm" data-act="buyPack" data-k="' + k + '" data-w="c">' + UI.coin + U.fmt(P.c) + '</button>' : '') +
          (P.fp ? '<button class="btn sm fp" data-act="buyPack" data-k="' + k + '" data-w="fp">' + UI.fpIco + U.fmt(P.fp) + '</button>' : '') +
          '<button class="btn sm ghost" data-act="packOdds" data-k="' + k + '">i</button></div></div></div>';
      }).join('');
  } else if (tab === 'coins') {
    body = '<p class="muted small">Simulovaný obchod – nič sa naozaj neplatí, mince sa pripíšu hneď.</p><div class="bundle-grid">' + C.COIN_BUNDLES.map(([n, pr]) => '<div class="bundle coins" data-act="buyBundle" data-t="c" data-n="' + n + '" data-p="' + pr + '"><div class="b-ico"><i class="ico-coin xl"></i></div><b>' + U.fmt(n) + '</b><span>mincí</span><div class="b-price">' + pr + '</div></div>').join('') + '</div>';
  } else if (tab === 'fp') {
    body = '<p class="muted small">Simulovaný obchod – nič sa naozaj neplatí, FC Pointy sa pripíšu hneď.</p><div class="bundle-grid">' + C.FP_BUNDLES.map(([n, pr, bonus]) => '<div class="bundle fpb" data-act="buyBundle" data-t="fp" data-n="' + (n + bonus) + '" data-p="' + pr + '"><div class="b-ico"><i class="ico-fp xl"></i></div><b>' + U.fmt(n) + '</b>' + (bonus ? '<span class="bonus">+' + U.fmt(bonus) + ' bonus</span>' : '<span>FC Pointov</span>') + '<div class="b-price">' + pr + '</div></div>').join('') + '</div>';
  } else if (tab === 'items') {
    body = Object.entries(C.CONSUMABLES).map(([k, v]) => '<div class="pack-row"><div class="cons-ico">' + (k === 'poschange' ? '' + U.ico('swap') + '' : '' + U.ico('flask') + '') + '</div><div class="pr-info"><h4>' + v.n + ' <span class="muted small">(máš ' + (S.st.cons[k] || 0) + ')</span></h4><p class="muted small">' + v.d + '</p><div class="row gap"><button class="btn sm" data-act="buyCons" data-k="' + k + '" data-w="c">' + UI.coin + U.fmt(v.c) + '</button><button class="btn sm fp" data-act="buyCons" data-k="' + k + '" data-w="fp">' + UI.fpIco + v.fp + '</button></div></div></div>').join('');
  }
  return '<div class="tabs">' + tabs.map(([k, n]) => '<button class="' + (k === tab ? 'on' : '') + '" data-act="go" data-r="store" data-a="' + k + '">' + n + '</button>').join('') + '</div>' +
    '<div class="pad">' + (S.st.packs.length ? '<div class="alert gold" data-act="go" data-r="mypacks">' + U.ico('pack') + ' Moje balíčky: <b>' + S.st.packs.length + '</b> – ťukni a otvor</div>' : '') + body + '</div>';
};
A.packOdds = function (d) {
  const P = Packs.def(d.k);
  const lines = [];
  if (P.pick) lines.push('Vyberáš ' + 1 + ' z ' + P.pick[0] + ' možností.');
  else P.slots.forEach(([n, tier, rare, minR]) => lines.push(n + '× ' + ({ gold: 'zlatý', silver: 'strieborný', bronze: 'bronzový', promo: 'promo', totw: 'Tím týždňa' })[tier] + (rare === 1 ? ' vzácny' : '') + (minR ? ' ' + minR + '+' : '')));
  if (P.sp) lines.push('Šanca na špeciálnu kartu: ' + (Math.round((1 - Math.pow(1 - P.sp, 12)) * 1000) / 10) + ' % na balíček');
  if (P.icon) lines.push('Šanca na Ikonu/Hrdinu: ' + (P.icon * 100).toFixed(1) + ' %');
  lines.push(P.tr ? 'Predmety sú obchodovateľné.' : 'Predmety sú neobchodovateľné.');
  UI.modal('<h3>' + U.esc(P.n) + '</h3><ul class="list">' + lines.map(l => '<li>' + l + '</li>').join('') + '</ul>', { cls: 'sm' });
};
A.buyPack = function (d) {
  const P = C.PACKS[d.k];
  const cost = d.w === 'fp' ? { fp: P.fp } : { c: P.c };
  UI.confirm('Kúpiť balíček', 'Naozaj chceš kúpiť „' + U.esc(P.n) + '“ za ' + (d.w === 'fp' ? U.fmt(P.fp) + ' FC Pointov' : U.fmt(P.c) + ' mincí') + '?', 'Kúpiť', () => {
    if (!S.spend(cost)) { UI.toast('Nedostatok ' + (d.w === 'fp' ? 'FC Pointov' : 'mincí') + '.', 'err'); return; }
    S.notify();
    UI.openPack(d.k, 'Kúpené v obchode');
  });
};
A.buyBundle = function (d) {
  UI.confirm('Simulovaný nákup', 'Pridať <b>' + U.fmt(+d.n) + ' ' + (d.t === 'c' ? 'mincí' : 'FC Pointov') + '</b> (cena v hre ' + d.p + ')? Nič sa nezaplatí – je to len simulácia.', 'Pridať', () => {
    if (d.t === 'c') S.addCoins(+d.n); else S.st.fp += +d.n;
    S.notify(); UI.toast('Pripísané: ' + U.fmt(+d.n) + (d.t === 'c' ? ' mincí' : ' FC Pointov'), 'ok'); UI.updateHeader();
  });
};
A.buyCons = function (d) {
  const v = C.CONSUMABLES[d.k];
  if (!S.spend(d.w === 'fp' ? { fp: v.fp } : { c: v.c })) { UI.toast('Nedostatok prostriedkov.', 'err'); return; }
  S.st.cons[d.k] = (S.st.cons[d.k] || 0) + 1; S.notify(); UI.toast('Kúpené: ' + v.n); UI.refresh();
};
UI.screens.mypacks = function () {
  if (!S.st.packs.length) return '<div class="pad empty">Nemáš žiadne neotvorené balíčky. Získaš ich z cieľov, výziev, úrovní a súťaží.</div>';
  return '<div class="pad"><div class="pack-grid">' + S.st.packs.map(p => { const P = Packs.def(p.k) || { n: p.k, art: 'gold' }; return '<div class="pg-item" data-act="openOwned" data-id="' + p.id + '">' + UI.packArt(P.art, '', 'sm') + '<b>' + U.esc(P.n) + '</b><span class="muted small">' + U.esc(p.src || '') + '</span></div>'; }).join('') + '</div></div>';
};
A.openOwned = function (d) {
  const i = S.st.packs.findIndex(p => p.id === +d.id);
  if (i < 0) return;
  const p = S.st.packs.splice(i, 1)[0];
  S.notify();
  UI.openPack(p.k, p.src);
};

/* =====================================================================
   OTVÁRANIE BALÍČKOV + WALKOUT
   ===================================================================== */
UI.openPack = async function (key, src) {
  if (U.$('.pack-ov')) return;
  const P = Packs.def(key);
  const ctl = { skip: false, wake: null, phase: 'ready', done: false };
  const wait = ms => new Promise(r => { if (ctl.skip) return r(); const t = setTimeout(r, ms); ctl.wake = () => { clearTimeout(t); r(); }; });
  const ov = U.h('<div class="pack-ov"><div class="po-head"><span class="po-t">' + U.esc(P.n) + '</span><button class="po-x">' + U.ico('x') + '</button></div><div class="po-body"><div class="po-stage"></div></div><div class="po-foot"></div></div>');
  document.body.appendChild(ov);
  const head = U.$('.po-x', ov), stage = U.$('.po-stage', ov), foot = U.$('.po-foot', ov);
  UI.pushNav('o'); UI._packNav = true;
  let resolveAct = null;
  const close = () => {
    if (ctl.done) return; ctl.done = true;
    UI._packBack = null;
    if (UI._packNav) { UI._packNav = false; UI.popNav(1); }
    ov.classList.add('out'); setTimeout(() => ov.remove(), 250);
  };
  const setHead = (label, isSkip) => { head.innerHTML = isSkip ? '<span>Preskočiť</span>' + U.ico('chev') : U.ico('x'); head.classList.toggle('skip', !!isSkip); };
  /* tlačidlo hore / gesto späť */
  const headAction = () => {
    if (ctl.phase === 'ready' || ctl.phase === 'pick') {
      /* balíček sa neotvoril – odloží sa */
      S.addPack(key, src || 'Odložené'); S.notify();
      UI.toast('Balíček je uložený v Obchod → Moje balíčky.');
      close(); UI.refresh();
      if (resolveAct) resolveAct('cancel');
    } else if (ctl.phase === 'anim') { ctl.skip = true; if (ctl.wake) ctl.wake(); }
    else if (ctl.phase === 'result') { if (resolveAct) resolveAct('later'); }
  };
  head.addEventListener('click', e => { e.stopPropagation(); headAction(); });
  UI._packBack = function () { UI._packNav = false; headAction(); if (!ctl.done) { UI.pushNav('o'); UI._packNav = true; } };

  stage.innerHTML = '<div class="po-ready">' + UI.packArt(P.art, P.n, 'big float') + '<div class="po-hint">Ťukni na balíček</div></div>';
  setHead('', false);
  const go = await new Promise(r => { resolveAct = r; U.$('.po-ready', stage).addEventListener('click', () => r('open')); });
  if (go !== 'open') return;
  resolveAct = null;
  const res = Packs.open(key);
  U.vibrate(30);
  if (res.pick) {
    ctl.phase = 'pick';
    stage.innerHTML = '<h2 class="po-title">Vyber si hráča</h2><div class="pick-row">' + res.opts.map(k => '<div class="pick-opt" data-k="' + k + '">' + UI.card(Cards.get(k), 'm') + '</div>').join('') + '</div><p class="muted center">Ťukni na kartu, ktorú si chceš nechať.</p>';
    const chosen = await new Promise(r => { resolveAct = r; U.$$('.pick-opt', stage).forEach(el => el.addEventListener('click', () => r(el.dataset.k))); });
    if (chosen === 'cancel') return;
    resolveAct = null;
    res.cards = [chosen]; res.extras = [];
    if (S.st.pickLock) delete S.st.pickLock[key];
  }
  /* príjem kariet hneď – nič sa nestratí, ani pri zatvorení */
  const uids = Packs.receive(res);
  const best = Packs.best(res.cards);
  ctl.phase = 'anim'; setHead('', true);
  if (!res.pick) {
    const color = best.legend ? 'icon' : best.special ? 'special' : best.r >= 86 ? 'walk' : best.tier;
    stage.innerHTML = '<div class="po-ready">' + UI.packArt(P.art, '', 'big shake') + '</div>'; Snd.whoosh();
    await wait(900);
    ov.classList.add('flash-' + color);
    stage.innerHTML = '<div class="rays rays-' + color + '"></div><div class="burst burst-' + color + '"></div>';
    await wait(1000);
    if (best.r >= 86 || best.special) await UI.walkout(ov, best, wait);
  } else if (best.r >= 86 || best.special) await UI.walkout(ov, best, wait);
  /* výsledok */
  ctl.phase = 'result'; setHead('', false);
  ov.classList.remove('flash-gold', 'flash-silver', 'flash-bronze', 'flash-special', 'flash-icon', 'flash-walk', 'walkout');
  const sorted = uids.filter(u => S.item(u)).sort((a, b) => S.card(b).r - S.card(a).r);
  const top = sorted[0];
  stage.innerHTML = '<div class="po-best">' + UI.card(S.card(top), 'l', { untr: !S.item(top).t }) + '<div class="po-bn">' + U.esc(S.card(top).fn || S.card(top).n) + '</div><div class="muted small">' + U.esc(Cards.edName(S.card(top))) + ' · ' + U.esc(S.card(top).club) + '</div></div>' +
    (sorted.length > 1 ? '<div class="po-sub">Ďalšie predmety (' + (sorted.length - 1) + ')</div><div class="po-grid">' + sorted.slice(1).map((u, i) => '<div class="po-card" style="animation-delay:' + Math.min(i, 20) * 40 + 'ms">' + UI.card(S.card(u), 'm', { untr: !S.item(u).t }) + (S.clubHasDup(S.item(u)) ? '<span class="dup">DUPLIKÁT</span>' : '') + '</div>').join('') + '</div>' : '') +
    (res.extras && res.extras.length ? '<p class="center">+ ' + res.extras.map(e => C.CONSUMABLES[e].n).join(', ') + '</p>' : '');
  foot.innerHTML = '<button class="btn" data-pa="club">Nové do klubu</button><button class="btn ghost" data-pa="later">Vyriešiť neskôr</button>';
  U.$('.po-body', ov).scrollTop = 0;
  const act = await new Promise(r => { resolveAct = r; U.$$('[data-pa]', foot).forEach(b => b.addEventListener('click', () => r(b.dataset.pa))); });
  if (act === 'club') { let n = 0; for (const u of uids) if (S.item(u) && !S.clubHasDup(S.item(u))) { S.sendToClub(u); n++; } UI.toast(n + ' predmetov poslaných do klubu.'); }
  close();
  S.notify();
  if (S.st.unassigned.length) UI.go('unassigned'); else UI.refresh();
};
UI.walkout = async function (ov, c, wait) {
  wait = wait || U.sleep;
  const stage = U.$('.po-stage', ov);
  ov.classList.add('walkout');
  const col = U.clubColors(c.club);
  stage.innerHTML = '<div class="rays rays-walk"></div><div class="wo wo-flag">' + U.flag(c.nat, 'wo-big-flag') + '<div class="wo-cap">' + U.esc(U.nationName(c.nat)) + '</div></div>';
  U.vibrate(40); Snd.boom();
  await wait(1300);
  stage.innerHTML = '<div class="rays rays-walk"></div><div class="wo wo-pos"><b>' + C.posSk(c.pos) + '</b><span>' + U.leagueBadge(c.league, 'big') + '</span><div class="wo-cap">' + U.esc(c.league) + '</div></div>'; Snd.boom();
  await wait(1200);
  stage.innerHTML = '<div class="rays rays-walk"></div><div class="wo wo-club" style="--c1:' + col[0] + ';--c2:' + col[1] + '">' + U.clubBadge(c.club, 'crest-xl') + '<div class="wo-cap">' + U.esc(c.club) + '</div></div>'; Snd.boom();
  await wait(1300);
  stage.innerHTML = '<div class="rays rays-walk"></div><div class="wo wo-card">' + UI.card(c, 'l') + '<div class="wo-name">' + U.esc(c.fn || c.n) + '</div></div>';
  U.vibrate([30, 60, 30]); Snd.reveal();
  await wait(1700);
};
UI.itemRow = function (u, extraBtns) {
  const c = S.card(u); const it = S.item(u);
  if (!c) return '';
  const gk = c.pos === 'GK';
  return '<div class="irow" data-act="cardInfo" data-u="' + u + '">' + UI.card(c, 'xs', { untr: !it.t }) +
    '<div class="ir-main"><div class="ir-n">' + U.esc(c.n) + (it.t ? '' : ' <span class="ut">⊘</span>') + '</div><div class="ir-s">' + (gk ? C.FACETS_GK : C.FACETS).map((l, i) => '<span><i>' + l + '</i>' + c.f[i] + '</span>').join('') + '</div></div>' +
    '<div class="ir-r">' + (extraBtns || '<span class="chev">›</span>') + '</div></div>';
};
UI.screens.unassigned = function () {
  const list = S.st.unassigned.filter(u => S.item(u));
  if (!list.length) return '<div class="pad empty">Nič tu nie je. </div>';
  const nw = list.filter(u => !S.clubHasDup(S.item(u)));
  const dupT = list.filter(u => S.clubHasDup(S.item(u)) && S.item(u).t);
  const dupU = list.filter(u => S.clubHasDup(S.item(u)) && !S.item(u).t);
  const qsDup = dupU.reduce((a, u) => a + Price.quickSell(S.card(u)), 0);
  const sec = (t, arr, btns) => arr.length ? '<div class="sec-h"><h4>' + t + ' (' + arr.length + ')</h4>' + btns + '</div>' + arr.map(u => UI.itemRow(u)).join('') : '';
  return '<div class="pad">' +
    sec('Nové predmety', nw, '<button class="btn sm" data-act="unAllClub">Všetko do klubu</button>') +
    sec('Obchodovateľné duplikáty', dupT, '<button class="btn sm" data-act="unAllTL">Na prestupovú listinu</button>') +
    sec('Neobchodovateľné duplikáty', dupU, '<button class="btn sm ghost" data-act="unAllStore">Do úložiska SBC</button><button class="btn sm danger" data-act="unQSDup">Rýchly predaj ' + UI.coin + U.fmt(qsDup) + '</button>') +
    '<p class="muted small">Úložisko SBC: ' + S.st.storage.length + '/' + C.STORAGE_MAX + ' · Prestupová listina: ' + S.st.tl.length + '/' + C.TL_MAX + '</p></div>';
};
A.unAllClub = function () { let n = 0; S.st.unassigned.slice().forEach(u => { if (!S.clubHasDup(S.item(u)) && S.sendToClub(u)) n++; }); UI.toast(n + ' poslaných do klubu.'); S.notify(); UI.refresh(); };
A.unAllTL = function () {
  if (!S.unlocked('market')) { UI.toast('Prestupový trh sa odomkne na úrovni ' + C.featureLevel('market') + '.', 'err'); return; }
  let n = 0; S.st.unassigned.slice().forEach(u => { const it = S.item(u); if (it.t && S.clubHasDup(it) && Market.addToTL(u)) n++; }); UI.toast(n + ' presunutých na prestupovú listinu.'); S.notify(); UI.refresh();
};
A.unAllStore = function () { let n = 0; S.st.unassigned.slice().forEach(u => { const it = S.item(u); if (!it.t && S.clubHasDup(it) && S.sendToStorage(u)) n++; }); UI.toast(n + ' uložených do úložiska SBC.'); S.notify(); UI.refresh(); };
A.unQSDup = function () {
  const list = S.st.unassigned.filter(u => S.clubHasDup(S.item(u)) && !S.item(u).t);
  UI.confirm('Rýchly predaj', 'Predať ' + list.length + ' neobchodovateľných duplikátov?', 'Predať', () => { let s = 0; list.forEach(u => { s += S.quickSell(u); }); UI.toast('Získané ' + U.fmt(s) + ' mincí.'); S.notify(); UI.refresh(); });
};
UI.screens.storage = function () {
  const list = S.st.storage.filter(u => S.item(u));
  return '<div class="pad"><p class="muted">Neobchodovateľné duplikáty na použitie vo výzvach (SBC). ' + list.length + '/' + C.STORAGE_MAX + '</p>' + (list.length ? list.map(u => UI.itemRow(u)).join('') : '<div class="empty">Úložisko je prázdne.</div>') + '</div>';
};

/* =====================================================================
   KLUB
   ===================================================================== */
UI.screens.club = function () {
  const n = S.clubItems().length;
  return '<div class="pad"><div class="club-hero"><div>' + U.clubBadge(S.st.name, 'crest-xl') + '</div><div><h2>' + U.esc(S.st.name) + '</h2><span class="muted">Úroveň ' + S.st.lvl + ' · ' + S.st.stats.wins + ' výhier</span></div></div>' +
    '<div class="grid2">' +
    '<div class="tile big" data-act="go" data-r="players"><h4>Hráči</h4><span class="pill">' + n + ' predmetov</span><div class="tile-ico">' + U.ico('users') + '</div></div>' +
    '<div class="tile" data-act="go" data-r="cons"><h4>Spotrebné predmety</h4><span class="muted">' + ((S.st.cons.poschange || 0) + (S.st.cons.chemstyle || 0)) + ' ks</span><div class="tile-ico">' + U.ico('flask') + '</div></div>' +
    '<div class="tile" data-act="go" data-r="storage"><h4>Úložisko SBC</h4><span class="muted">' + S.st.storage.length + '/' + C.STORAGE_MAX + '</span><div class="tile-ico">' + U.ico('box') + '</div></div>' +
    '<div class="tile" data-act="go" data-r="gallery"><h4>FUT Galéria</h4><span class="muted">' + (Gallery.readyCount() ? '<em class="hot-t">' + Gallery.readyCount() + ' sád na ohodnotenie</em>' : Object.keys(S.st.owned).length + ' kariet v zbierke') + '</span><div class="tile-ico">' + U.ico('gallery') + '</div></div>' +
    '<div class="tile" data-act="go" data-r="stats"><h4>Štatistiky</h4><span class="muted">' + S.st.stats.matches + ' zápasov</span><div class="tile-ico">' + U.ico('stats') + '</div></div>' +
    '<div class="tile" data-act="go" data-r="settings"><h4>Nastavenia</h4><span class="muted">Save, záloha, meno</span><div class="tile-ico">' + U.ico('gear') + '</div></div>' +
    '</div></div>';
};
UI.clubFilter = { q: '', pos: '', tier: '', sort: 'rd', tr: '', ed: '', league: '' };
UI.screens.players = function () {
  const f = UI.clubFilter;
  let list = S.clubItems().map(it => ({ it, c: S.card(it.u) })).filter(x => x.c);
  const nq = U.norm(f.q);
  list = list.filter(({ it, c }) => (!nq || U.norm(c.n).includes(nq) || U.norm(c.fn).includes(nq)) && (!f.pos || Cards.inPos(c, f.pos)) &&
    (!f.tier || (f.tier === 'special' ? c.special : c.tier === f.tier && !c.special)) && (!f.tr || String(it.t) === f.tr) && (!f.league || c.league === f.league));
  const so = { rd: (a, b) => b.c.r - a.c.r, ra: (a, b) => a.c.r - b.c.r, nw: (a, b) => b.it.at - a.it.at, pr: (a, b) => Price.now(b.c) - Price.now(a.c), pac: (a, b) => b.c.f[0] - a.c.f[0] };
  list.sort(so[f.sort] || so.rd);
  const leagues = Array.from(new Set(S.clubItems().map(it => S.card(it.u).league))).sort();
  return '<div class="pad"><div class="filters">' +
    '<input class="inp" placeholder="Hľadať meno…" value="' + U.esc(f.q) + '" data-fin="q">' +
    '<select class="inp" data-fsel="pos"><option value="">Pozícia</option>' + C.POS_LIST.map(p => '<option value="' + p + '"' + (f.pos === p ? ' selected' : '') + '>' + C.posSk(p) + '</option>').join('') + '</select>' +
    '<select class="inp" data-fsel="tier"><option value="">Kvalita</option>' + [['gold', 'Zlatí'], ['silver', 'Strieborní'], ['bronze', 'Bronzoví'], ['special', 'Špeciálne']].map(([v, n]) => '<option value="' + v + '"' + (f.tier === v ? ' selected' : '') + '>' + n + '</option>').join('') + '</select>' +
    '<select class="inp" data-fsel="league"><option value="">Liga</option>' + leagues.map(l => '<option' + (f.league === l ? ' selected' : '') + '>' + U.esc(l) + '</option>').join('') + '</select>' +
    '<select class="inp" data-fsel="tr"><option value="">Obchodovateľnosť</option><option value="1"' + (f.tr === '1' ? ' selected' : '') + '>Obchodovateľné</option><option value="0"' + (f.tr === '0' ? ' selected' : '') + '>Neobchodovateľné</option></select>' +
    '<select class="inp" data-fsel="sort">' + [['rd', 'Rating ↓'], ['ra', 'Rating ↑'], ['nw', 'Najnovšie'], ['pr', 'Cena ↓'], ['pac', 'Rýchlosť ↓']].map(([v, n]) => '<option value="' + v + '"' + (f.sort === v ? ' selected' : '') + '>' + n + '</option>').join('') + '</select>' +
    '</div><p class="muted small">' + list.length + ' hráčov</p><div class="card-grid">' + list.slice(0, 300).map(({ it, c }) => '<div class="cg-item">' + UI.card(c, 'm', { untr: !it.t, attrs: ' data-act="cardInfo" data-u="' + it.u + '"' }) + '</div>').join('') + '</div>' +
    (list.length > 300 ? '<p class="muted center">Zobrazených prvých 300 – použi filtre.</p>' : '') + '</div>';
};
UI.screens.cons = function () {
  return '<div class="pad">' + Object.entries(C.CONSUMABLES).map(([k, v]) => '<div class="pack-row"><div class="cons-ico">' + (k === 'poschange' ? '' + U.ico('swap') + '' : '' + U.ico('flask') + '') + '</div><div class="pr-info"><h4>' + v.n + ' × ' + (S.st.cons[k] || 0) + '</h4><p class="muted small">' + v.d + ' Použiješ v detaile karty.</p></div></div>').join('') +
    '<button class="btn wide" data-act="go" data-r="store" data-a="items">Kúpiť v obchode</button></div>';
};
UI.screens.stats = function () {
  const s = S.st.stats;
  const rows = [['Zápasy', s.matches], ['Výhry', s.wins], ['Remízy', s.draws], ['Prehry', s.losses], ['Strelené góly', s.gf], ['Inkasované góly', s.ga], ['Otvorené balíčky', s.packs], ['Dokončené SBC', s.sbc], ['Predané na trhu', s.sold], ['Kúpené na trhu', s.bought], ['Kariet v zbierke', Object.keys(S.st.owned).length], ['Najvyššia divízia', C.DIVISIONS[S.st.rivals.best].n]];
  return '<div class="pad"><table class="kv big">' + rows.map(r => '<tr><td>' + r[0] + '</td><td><b>' + (typeof r[1] === 'number' ? U.fmt(r[1]) : U.esc(r[1])) + '</b></td></tr>').join('') + '</table></div>';
};
UI.screens.settings = function () {
  return '<div class="pad"><h4>Názov klubu</h4><div class="row gap"><input class="inp" id="set-name" value="' + U.esc(S.st.name) + '" maxlength="24"><button class="btn" data-act="setName">Uložiť</button></div>' +
    '<h4>Záloha savu</h4><p class="muted small">Skopíruj kód a ulož si ho (napr. do poznámok). Pri update hry sa save prevedie automaticky – kód je pre istotu, alebo na prenos do iného mobilu.</p>' +
    '<p class="muted small">Posledná záloha: ' + (S.st.lastBackup ? (Date.now() - S.st.lastBackup < 864e5 ? 'dnes' : 'pred ' + Math.floor((Date.now() - S.st.lastBackup) / 864e5) + ' d') : 'ešte nikdy') + '</p><div class="row gap"><button class="btn" data-act="exportSave">Exportovať</button><button class="btn ghost" data-act="importSave">Importovať</button></div>' +
    '<h4>Zvuky</h4><div class="row gap"><button class="btn ' + (S.st.settings.sound !== false ? '' : 'ghost') + '" data-act="setSound" data-v="1">Zapnuté</button><button class="btn ' + (S.st.settings.sound === false ? '' : 'ghost') + '" data-act="setSound" data-v="0">Vypnuté</button></div>' +
    '<h4>Nebezpečná zóna</h4><button class="btn danger" data-act="resetSave">Zmazať save a začať odznova</button>' +
    '<h4>O hre</h4><p class="muted small">Football 27 v' + C.VERSION + ' · save v' + S.st.v + ' · databáza FC 27 (' + DB.list.length + ' hráčov, stav ' + U.esc(DB.snapshot || '') + ').<br>Neoficiálna fanúšikovská hra. Mená hráčov, klubov a líg sú z verejnej databázy EA SPORTS FC 27, dizajn kariet, štíty a ikony sú vlastné. Vlajky: flagcdn.com.</p></div>';
};
A.setSound = function (d) { S.st.settings.sound = d.v === '1'; S.notify(); if (d.v === '1') Snd.coin(); UI.refresh(); };
A.setName = function () { const v = U.$('#set-name').value.trim(); if (v) { S.st.name = v.slice(0, 24); S.notify(); UI.toast('Uložené.'); UI.refresh(); } };
A.exportSave = function () {
  const code = S.exportCode();
  UI.modal('<h3>Kód savu</h3><textarea class="inp code" readonly id="exp-code">' + code + '</textarea><button class="btn wide" data-act="copyCode">Kopírovať</button>', { cls: 'sm' });
};
A.copyCode = function () { const t = U.$('#exp-code'); t.select(); try { navigator.clipboard.writeText(t.value); UI.toast('Skopírované.'); } catch (e) { document.execCommand('copy'); UI.toast('Skopírované.'); } };
A.importSave = function () { UI.modal('<h3>Import savu</h3><p class="muted small">Vlož kód. Aktuálny save sa prepíše.</p><textarea class="inp code" id="imp-code"></textarea><button class="btn wide" data-act="doImport">Importovať</button>', { cls: 'sm' }); };
A.doImport = function () { try { S.importCode(U.$('#imp-code').value); UI.closeAll(); UI.toast('Save importovaný.', 'ok'); UI.go('home', [], true); } catch (e) { UI.toast('Neplatný kód.', 'err'); } };
A.resetSave = function () { UI.confirm('Zmazať save?', 'Prídeš o všetky karty a postup. Toto sa nedá vrátiť.', 'Zmazať', () => { S.reset(); location.reload(); }); };

/* ---------- filtre (všeobecné) ---------- */
document.addEventListener('change', e => {
  const s = e.target.closest('[data-fsel]');
  if (s && UI.route === 'players') { UI.clubFilter[s.dataset.fsel] = s.value; UI.refresh(); }
});
document.addEventListener('input', e => {
  const s = e.target.closest('[data-fin]');
  if (s && UI.route === 'players') { UI.clubFilter[s.dataset.fin] = s.value; clearTimeout(UI._ft); UI._ft = setTimeout(() => { UI.refresh(); const el = U.$('[data-fin="q"]'); if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); } }, 350); }
});
