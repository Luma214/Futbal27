/* =====================================================================
   Football 27 – NOVÝ VZHĽAD (v1.7)
   Ciele v štýle FIFA, veľká formácia na ihrisku, otváranie balíčka
   ako vo FIFA (tunel → zástavy → žiariaca karta) a obrazovka
   „Nové predmety“ (ponechať / prestupová listina / rýchly predaj).
   ===================================================================== */
'use strict';
const Look = {};

/* ---------- Tím: veľký nápis formácie ---------- */
(function () {
  const orig = UI.screens.squad;
  UI.screens.squad = function () {
    const h = orig.apply(this, arguments);
    const sq = S.squad(); if (!sq) return h;
    return h.replace('<div class="pitch3d"><div class="turf">', '<div class="pitch3d"><div class="lk-form">' + U.esc(sq.f) + '</div><div class="turf">');
  };
})();

/* ---------- Ciele ---------- */
UI.screens.obj = function (tab) {
  tab = tab || 'daily';
  const o = S.st.obj;
  const ready = k => (k === 'found' ? C.FOUNDATIONS.filter(f => !o.foundClaimed[f.id] && (o.found[f.id] || 0) >= f.t).length : k === 'daily' ? C.DAILY.filter(d => !o.daily.claimed[d.id] && (o.daily.prog[d.id] || 0) >= d.t).length : o.weekly.list.filter(w => !o.weekly.claimed[w.id] && (o.weekly.prog[w.id] || 0) >= w.t).length);
  const left = k => (k === 'found' ? C.FOUNDATIONS.filter(f => !o.foundClaimed[f.id]).length : k === 'daily' ? C.DAILY.filter(d => !o.daily.claimed[d.id]).length : o.weekly.list.filter(w => !o.weekly.claimed[w.id]).length);
  const cats = [['daily', 'Denné', '1', ''], ['weekly', 'Týždenné', '7', ''], ['found', 'Začiatok', '★', 'star']];
  let list, kind, title, sub;
  if (tab === 'found') { list = C.FOUNDATIONS.map(f => [f, o.found[f.id] || 0, o.foundClaimed[f.id]]); kind = 'f'; title = 'Začiatočné úlohy'; sub = 'Prevedú ťa celou hrou'; }
  else if (tab === 'daily') { list = C.DAILY.map(d => [d, o.daily.prog[d.id] || 0, o.daily.claimed[d.id]]); kind = 'd'; title = 'Denné úlohy'; sub = 'Nové o polnoci'; }
  else { list = o.weekly.list.map(w => [w, o.weekly.prog[w.id] || 0, o.weekly.claimed[w.id]]); kind = 'w'; title = 'Týždenné úlohy'; sub = 'Nové za ' + UI.cd(Promo.cycleEnd()); }
  const done = list.filter(x => x[2]).length;
  /* veľká odmena: najbližšia nevyzdvihnutá úloha */
  const next = list.find(x => !x[2] && x[1] >= x[0].t) || list.find(x => !x[2]);
  const rewIco = r => r.pack ? '<div class="lk-rew-ico">' + UI.packArt((C.allPacks()[[].concat(r.pack)[0]] || {}).art || 'gold', '', 'sm') + '</div>' : r.fp ? '<div class="lk-rew-ico"><div class="hex">FP</div></div>' : '<div class="lk-rew-ico"><div class="hex" style="background:linear-gradient(160deg,#ffe28a,#c98a10)">' + U.fmt(r.coins || 0).replace(/\s/g, '') + '</div></div>';
  const rew = next ? '<div class="lk-rew">' + rewIco(next[0].rew) + '<div><small>Odmena za úlohu</small><b>' + U.esc(UI.rewText(next[0].rew).replace(/<[^>]+>/g, '')) + '</b><span>' + U.esc(next[0].n) + '</span></div></div>' : '<div class="lk-rew"><div class="lk-rew-ico"><div class="hex">✓</div></div><div><small>Hotovo</small><b>Všetko splnené</b><span>Príď znova pre nové úlohy.</span></div></div>';
  const rows = list.map(([def, prog, claimed]) => {
    const can = !claimed && prog >= def.t;
    const r = def.rew || {};
    const rt = (r.xp ? '<span class="xp">' + r.xp + ' XP</span>' : '') + (r.coins ? ' ' + UI.coin + U.fmt(r.coins) : '') + (r.pack ? ' ' + U.ico('pack') : '') + (r.fp ? ' ' + r.fp + ' FP' : '');
    return '<div class="lk-o ' + (claimed ? 'done' : can ? 'ready' : '') + '"><div class="lk-o-m"><b>' + U.esc(def.n) + '</b><span>' + U.esc(def.d) + '</span>' + (claimed ? '' : UI.bar(prog, def.t)) + '</div>' +
      (claimed ? '<span class="ok">✓</span>' : can ? '<button class="btn sm" data-act="objClaim" data-k="' + kind + '" data-id="' + def.id + '">Vyzdvihnúť</button>' : '<div class="lk-o-p">' + prog + '/' + def.t + '</div>') +
      '<div class="lk-o-r">' + rt + '</div></div>';
  }).join('');
  return '<div class="lk-objcats">' + cats.map(([k, n, ic, cl]) => '<div class="lk-cat ' + (k === tab ? 'on' : '') + '" data-act="go" data-r="obj" data-a="' + k + '"><div class="lk-cal ' + cl + '">' + ic + '</div><div><b>' + n + '</b><small>' + left(k) + ' zostáva</small></div>' + (ready(k) ? '<i class="dot">' + ready(k) + '</i>' : '') + '</div>').join('') + '</div>' +
    '<div class="lk-objh"><h3>' + title + '</h3><span>' + done + '/' + list.length + ' · ' + U.esc(sub) + '</span></div>' + rew +
    '<div class="lk-olist">' + rows + '</div>';
};

/* ---------- farba balíčka podľa najlepšej karty ---------- */
Look.col = c => (c.legend ? 'icon' : c.special ? 'special' : c.r >= 86 ? 'walk' : c.tier);
Look.walk = c => c.r >= 86 || c.special || c.legend;

/* tunel + záblesk farby */
Look.anim = async function (ov, stage, best, wait, P) {
  const col = Look.col(best);
  const lines = Array.from({ length: 22 }, (_, i) => '<i class="ln" style="--a:' + Math.round(i * 360 / 22 + (Math.random() * 8 - 4)) + 'deg;animation-delay:' + (Math.random() * .35).toFixed(2) + 's"></i>').join('') +
    Array.from({ length: 6 }, (_, i) => '<b class="rg" style="animation-delay:' + (i * 0.17).toFixed(2) + 's"></b>').join('');
  stage.innerHTML = '<div class="lk-tunnel lk-' + col + '">' + lines + '<div class="lk-tlight"></div></div>' + (P ? '<div class="po-ready lk-packfly">' + UI.packArt(P.art, '', 'big') + '</div>' : '');
  ov.classList.add('lk-tun');
  requestAnimationFrame(() => { const t = U.$('.lk-tunnel', stage); if (t) t.classList.add('go'); });
  Snd.whoosh();
  await wait(1300);
  stage.innerHTML = '<div class="lk-flare on lk-' + col + '"></div>';
  U.vibrate(40);
  await wait(450);
  if (Look.walk(best)) await UI.walkout(ov, best, wait);
  else {
    stage.innerHTML = '<div class="lk-rev lk-' + col + '"><div class="lk-rays"></div><div class="lk-frame"></div><div class="lk-shape"></div></div>';
    await wait(950);
  }
  ov.classList.remove('lk-tun');
};

/* walkout: visiace zástavy národ → liga → klub, potom žiariaca karta */
UI.walkout = async function (ov, c, wait) {
  wait = wait || U.sleep;
  const stage = U.$('.po-stage', ov);
  const col = Look.col(c);
  const cc = U.clubColors(c.club) || ['#1a2a3a', '#0b1420'];
  const bans = [
    ['#16324a', '#08131f', U.flag(c.nat, 'wo-big-flag'), U.nationName(c.nat)],
    ['#1d1f2e', '#0a0b12', U.leagueBadge(c.league, 'big'), c.league],
    [cc[0], cc[1], U.clubBadge(c.club, 'crest-xl'), c.club]
  ];
  if (typeof Pad !== 'undefined' && Pad.rumble) Pad.rumble(400, 0.8);
  for (const [b1, b2, ico, name] of bans) {
    stage.innerHTML = '<div class="lk-ban-wrap"><div class="lk-ban-light"></div><div class="lk-ban" style="--b1:' + b1 + ';--b2:' + b2 + '"><div class="lk-bi">' + ico + '</div><div class="lk-bt">' + U.esc(name) + '</div></div></div>';
    Snd.boom(); U.vibrate(30);
    await wait(1350);
  }
  stage.innerHTML = '<div class="lk-rev lk-' + col + '"><div class="lk-rays"></div><div class="lk-frame"></div><div class="lk-frame f2"></div><div class="lk-shape"></div></div>';
  Snd.whoosh();
  await wait(1150);
  const rev = U.$('.lk-rev', stage);
  if (rev) { const sh = U.$('.lk-shape', rev); if (sh) sh.outerHTML = '<div class="lk-card-in">' + UI.card(c, 'l') + '<div class="lk-cn">' + U.esc(c.fn || c.n) + '</div></div>'; }
  U.vibrate([30, 60, 30]); Snd.reveal();
  if (typeof Pad !== 'undefined' && Pad.rumble) Pad.rumble(300, 1);
  await wait(1800);
};

/* „Nové predmety“ – vráti 'club' / 'later' */
Look.result = function (ov, stage, foot, uids, extras, ctlSet) {
  const items = uids.filter(u => S.item(u)).sort((a, b) => S.card(b).r - S.card(a).r);
  const top = items[0];
  const groups = () => {
    const live = items.filter(u => S.item(u) && S.item(u).l === 'unassigned');
    return {
      keep: live.filter(u => !S.clubHasDup(S.item(u))),
      tl: live.filter(u => S.clubHasDup(S.item(u)) && S.item(u).t),
      qs: live.filter(u => S.clubHasDup(S.item(u)) && !S.item(u).t)
    };
  };
  const mini = arr => '<div class="lk-sec-c">' + arr.map((u, i) => '<div class="po-card" style="animation-delay:' + Math.min(i, 16) * 35 + 'ms">' + UI.card(S.card(u), 's', { untr: !S.item(u).t }) + '</div>').join('') + '</div>';
  let qsArm = false;
  const render = () => {
    const g = groups();
    const qsSum = g.qs.reduce((a, u) => a + Price.quickSell(S.card(u)), 0);
    const tc = top && S.card(top);
    stage.classList.add('top');
    stage.innerHTML = '<div class="lk-ni">' +
      (tc ? '<div class="lk-ni-top">' + UI.card(tc, 'm', { untr: S.item(top) ? !S.item(top).t : false }) + '<div><div class="muted">Najlepší ťah</div><div class="lk-nb">' + U.esc(tc.fn || tc.n) + '</div><div class="muted">' + U.esc(Cards.edName(tc)) + ' · ' + U.esc(tc.club) + '</div></div></div>' : '') +
      '<h3>Nové predmety · ' + items.length + '</h3>' +
      (g.keep.length ? '<div class="lk-sec"><div class="lk-sec-h"><div><b>Ponechať v klube</b><br><span>' + g.keep.length + ' nových predmetov</span></div><button class="btn sm" data-lk="club">Do klubu</button></div>' + mini(g.keep) + '</div>' : '') +
      (g.tl.length ? '<div class="lk-sec"><div class="lk-sec-h"><div><b>Poslať na prestupovú listinu</b><br><span>' + S.st.tl.length + '/' + C.TL_MAX + ' · duplikáty na predaj</span></div><button class="btn sm ghost" data-lk="tl">Na listinu</button></div>' + mini(g.tl) + '</div>' : '') +
      (g.qs.length ? '<div class="lk-sec"><div class="lk-sec-h"><div><b>Rýchlo predať</b><br><span>Neobchodovateľné duplikáty · <span class="lk-qs">' + UI.coin + U.fmt(qsSum) + '</span></span></div><button class="btn sm ' + (qsArm ? 'danger' : 'ghost') + '" data-lk="qs">' + (qsArm ? 'Potvrdiť predaj' : 'Predať') + '</button></div>' + mini(g.qs) + '</div>' : '') +
      (!g.keep.length && !g.tl.length && !g.qs.length ? '<div class="note ok">Všetko vybavené ✓</div>' : '') +
      (extras && extras.length ? '<p class="center muted">+ ' + extras.map(e => C.CONSUMABLES[e].n).join(', ') + '</p>' : '') +
      '</div>';
    const left = g.keep.length + g.tl.length + g.qs.length;
    foot.innerHTML = left ? '<button class="btn" data-pa="club">' + (qsArm && g.qs.length ? 'Potvrdiť a vybaviť' : 'Vybaviť všetko') + '</button><button class="btn ghost" data-pa="later">Neskôr</button>' : '<button class="btn" data-pa="later">Hotovo</button>';
  };
  render();
  U.$('.po-body', ov).scrollTop = 0;
  return new Promise(resolve => {
    ctlSet(resolve);
    stage.addEventListener('click', e => {
      const b = e.target.closest('[data-lk]'); if (!b) return;
      e.stopPropagation();
      const g = groups(); const k = b.dataset.lk;
      if (k === 'club') { let n = 0; g.keep.forEach(u => { if (S.sendToClub(u)) n++; }); UI.toast(n + ' do klubu.'); }
      else if (k === 'tl') {
        if (!S.unlocked('market')) UI.toast('Prestupový trh sa odomkne na úrovni ' + C.featureLevel('market') + '.', 'err');
        else { let n = 0; g.tl.forEach(u => { if (Market.addToTL(u)) n++; }); UI.toast(n + ' na prestupovú listinu.'); }
      } else if (k === 'qs') {
        if (!qsArm) { qsArm = true; render(); return; }
        let s = 0; g.qs.forEach(u => { s += S.quickSell(u); }); Snd.coin(); UI.toast('Získané ' + U.fmt(s) + ' mincí.'); qsArm = false;
      }
      S.notify(); render();
    });
    foot.addEventListener('click', e => {
      const b = e.target.closest('[data-pa]'); if (!b) return;
      if (b.dataset.pa === 'club') {
        const g = groups();
        g.keep.forEach(u => S.sendToClub(u));
        if (S.unlocked('market')) g.tl.forEach(u => Market.addToTL(u));
        if (g.qs.length && !qsArm) { qsArm = true; S.notify(); render(); UI.toast('Rýchly predaj duplikátov – potvrď ešte raz.'); return; }
        if (g.qs.length) { let s = 0; g.qs.forEach(u => { s += S.quickSell(u); }); Snd.coin(); UI.toast('Získané ' + U.fmt(s) + ' mincí.'); }
        S.notify(); resolve('later');
      } else resolve('later');
    });
  });
};

/* ---------- otvorenie jedného balíčka ---------- */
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
  const setHead = isSkip => { head.innerHTML = isSkip ? '<span>Preskočiť</span>' + U.ico('chev') : U.ico('x'); head.classList.toggle('skip', !!isSkip); };
  const headAction = () => {
    if (ctl.phase === 'ready' || ctl.phase === 'pick') {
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
  setHead(false);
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
  ctl.phase = 'anim'; setHead(true);
  if (!res.pick) await Look.anim(ov, stage, best, wait, P);
  else if (Look.walk(best)) await UI.walkout(ov, best, wait);
  ctl.phase = 'result'; setHead(false);
  ov.classList.remove('walkout', 'lk-tun');
  await Look.result(ov, stage, foot, uids, res.extras, r => { resolveAct = r; });
  close(); S.notify();
  if (S.st.unassigned.length) UI.go('unassigned'); else UI.refresh();
};

/* ---------- viac balíčkov naraz ---------- */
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
  if (best) await Look.anim(ov, stage, best, wait, null);
  ctl.phase = 'result';
  head.classList.remove('skip'); head.innerHTML = U.ico('x');
  ov.classList.remove('walkout', 'lk-tun');
  await Look.result(ov, stage, foot, uids, [], r => { resolveAct = r; });
  close(); S.notify();
  if (S.st.unassigned.length) UI.go('unassigned'); else UI.refresh();
};
