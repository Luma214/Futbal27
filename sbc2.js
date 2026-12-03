/* =====================================================================
   Football 27 – SBC AKO VO FIFA (v1.8.4)
   · múdrejší „Doplniť“: hráči na svojich pozíciách, tím okolo jednej
     ligy/národnosti, splní rating aj chémiu, najprv lacné a neobchod.
   · výber hráča z klubu s filtrami (pozícia, liga, klub, národnosť,
     rating, kvalita, vzácnosť…) a so zmenou chémie a ratingu
   ===================================================================== */
'use strict';
const SBX = {};
SBX.val = x => { const it = S.item(x.u); return Price.now(x.c) * (it.t ? 1 : 0.55) * (it.l === 'storage' ? 0.35 : it.l === 'unassigned' ? 0.45 : 1); }; /* najprv úložisko a nepriradené, až potom klub */

/* vyplní prázdne miesta pre jednu stratégiu (kotva = liga/národ/nič) */
SBX.fill = function (req, base, slots, pool, anchor, diverse, noPos) {
  const out = base.slice(); const used = new Set(out.filter(Boolean));
  const target = req.tr || 0;
  const tier = req.bronze ? 'bronze' : req.silver ? 'silver' : req.gold ? 'gold' : null;
  const lgCnt = {}, natCnt = {};
  out.filter(Boolean).forEach(u => { const c = S.card(u); lgCnt[c.league] = (lgCnt[c.league] || 0) + 1; natCnt[c.nat] = (natCnt[c.nat] || 0) + 1; });
  const rareHave = () => out.filter(Boolean).filter(u => S.card(u).rare).length;
  const score = (x, i, avgNeed) => {
    let s = x.v;
    if (!noPos && !Cards.inPos(x.c, slots[i])) s += 1e7;                       /* mimo pozície = žiadna chémia */
    if (anchor && x.c[anchor.k] !== anchor.v) s += anchor.k === 'league' ? 4e5 : anchor.k === 'club' ? 5e5 : 3e5;
    if (target && x.c.r < avgNeed - 1) s += (avgNeed - 1 - x.c.r) * 2e5;
    if (target && x.c.r > avgNeed + 3) s += (x.c.r - avgNeed - 3) * 1500;
    if (req.rare && rareHave() < req.rare && !x.c.rare) s += 8e4;
    if (diverse) s += (lgCnt[x.c.league] || 0) * 6e4 + (natCnt[x.c.nat] || 0) * 4e4;
    return s;
  };
  const order = out.map((u, i) => (u ? -1 : i)).filter(i => i >= 0);
  for (const i of order) {
    const filled = out.filter(Boolean).map(u => S.card(u));
    const left = out.filter(x => !x).length;
    const avgNeed = target ? (target * 11 - filled.reduce((a, c) => a + c.r, 0)) / Math.max(1, left) : 0;
    let best = null, bs = Infinity;
    for (const x of pool) {
      if (used.has(x.u)) continue;
      if (tier && (x.c.tier !== tier || x.c.special)) continue;
      if (req.minOvr && x.c.r < req.minOvr) continue;
      if (req.maxOvr && x.c.r > req.maxOvr) continue;
      const s = score(x, i, avgNeed);
      if (s < bs) { bs = s; best = x; }
    }
    if (!best) break;
    out[i] = best.u; used.add(best.u);
    lgCnt[best.c.league] = (lgCnt[best.c.league] || 0) + 1; natCnt[best.c.nat] = (natCnt[best.c.nat] || 0) + 1;
  }
  /* doladenie ratingu: najslabšieho z doplnených nahraď najlacnejším lepším na tej pozícii */
  if (target) {
    const fixed = new Set(base.filter(Boolean));
    for (let g = 0; g < 30; g++) {
      const cards = out.map(u => (u ? S.card(u) : null));
      if (Chem.rating(cards) >= target) break;
      let wi = -1, wr = 999;
      out.forEach((u, i) => { if (u && !fixed.has(u) && cards[i].r < wr) { wr = cards[i].r; wi = i; } });
      if (wi < 0) break;
      let best = null, bv = Infinity;
      for (const x of pool) {
        if (used.has(x.u) || x.c.r <= wr || (!noPos && !Cards.inPos(x.c, slots[wi]))) continue;
        if (tier && (x.c.tier !== tier || x.c.special)) continue;
        if (anchor && x.c[anchor.k] !== anchor.v && cards[wi][anchor.k] === anchor.v) continue;
        if (x.v < bv) { bv = x.v; best = x; }
      }
      if (!best) { /* skús aj mimo kotvy */
        for (const x of pool) { if (used.has(x.u) || x.c.r <= wr || (!noPos && !Cards.inPos(x.c, slots[wi]))) continue; if (tier && (x.c.tier !== tier || x.c.special)) continue; if (x.v < bv) { bv = x.v; best = x; } }
      }
      if (!best) break;
      used.delete(out[wi]); out[wi] = best.u; used.add(best.u);
    }
  }
  return out;
};
SBC.solve = function (req, chosen, slots) {
  const base = slots.map((_, i) => chosen[i] || null);
  const used = new Set(base.filter(Boolean));
  const pool = SBC.candidates().filter(it => !used.has(it.u)).map(it => ({ u: it.u, c: S.card(it.u) })).filter(x => x.c).map(x => Object.assign(x, { v: SBX.val(x) }));
  const lo = req.tr ? req.tr - 3 : 0;
  const tops = (k, n) => { const m = {}; pool.forEach(x => { if (x.c.r >= lo) m[x.c[k]] = (m[x.c[k]] || 0) + 1; }); return Object.entries(m).filter(e => e[1] >= 3).sort((a, b) => b[1] - a[1]).slice(0, n).map(e => e[0]); };
  const strategies = [null].concat(tops('league', 8).map(v => ({ k: 'league', v })), tops('nat', 8).map(v => ({ k: 'nat', v })), req.sameClub ? tops('club', 10).map(v => ({ k: 'club', v })) : []);
  let best = null;
  const evalSol = (out, diverse) => {
    const cards = out.map(u => (u ? S.card(u) : null));
    const chk = SBC.check(req, cards, slots);
    const passed = chk.lines.filter(l => l.ok).length;
    const cost = out.filter(u => u && !used.has(u)).reduce((a, u) => a + SBX.val({ u, c: S.card(u) }), 0);
    const ch = Chem.calc(cards, slots).total;
    const sc = (chk.ok ? 1e12 : 0) + passed * 1e9 + ch * 1e6 - cost;
    if (!best || sc > best.sc) best = { out, sc, chk };
  };
  for (const a of strategies) evalSol(SBX.fill(req, base, slots, pool, a, false));
  if (req.leagues && req.leagues.min || req.nations && req.nations.min) evalSol(SBX.fill(req, base, slots, pool, null, true));
  if (!req.chem) { evalSol(SBX.fill(req, base, slots, pool, null, false, true)); if (req.leagues && req.leagues.min || req.nations && req.nations.min) evalSol(SBX.fill(req, base, slots, pool, null, true, true)); }
  SBX.last = best && best.chk;
  return best ? best.out : base;
};
(function () {
  A.sbcAuto = function (d) {
    const s = SBC.find(d.id); const st = UI.sbcState[d.id]; const sq = s.squads[st.sq];
    const slots = C.FORMATIONS[sq.f || '4-4-2'].map(x => x[0]);
    const before = st.uids.filter(Boolean).length;
    st.uids = SBC.solve(sq.req, st.uids, slots);
    const chk = SBX.last;
    const had = sq && UI.sbcState[d.id] && before > 0;
    if (chk && !chk.ok) UI.toast('Z tvojho klubu sa nedá splniť: ' + chk.lines.filter(l => !l.ok).map(l => l.txt.replace(/\s*\(.*\)$/, '')).join(', ') + (had ? ' · hráčov, ktorých si dal sám, som nechal' : ''), 'err');
    else UI.toast('Doplnené ✓ Všetky podmienky splnené.', 'ok');
    UI.refresh();
  };
})();

/* ================== výber hráča s filtrami ================== */
const CPick = { st: null };
CPick.open = function (o) { /* o: { title, pos, list:[{u,c,it}], slots, cards, slot, onPick(u), clearable } */
  const f = CPick.f = Object.assign({ pos: o.pos || '', league: '', nat: '', club: '', rmin: '', rmax: '', q: '', rare: '', tr: '', sort: o.sortDefault || 'ra' }, CPick.keep || {});
  if (o.pos) f.pos = o.pos;
  if (o.q != null) f.q = o.q;
  CPick.o = o; CPick.page = 0; CPick.showF = false;
  const pf = U.$('.pad-focus'); CPick.from = pf && pf.dataset.act ? '[data-act="' + pf.dataset.act + '"]' + (pf.dataset.i != null ? '[data-i="' + pf.dataset.i + '"]' : '') + (pf.dataset.t ? '[data-t="' + pf.dataset.t + '"]' : '') : null;
  UI.modal('<div id="cp-box"></div>', { cls: 'full cp-m' });
  CPick.render();
};
CPick.opts = function () {
  const L = CPick.o.list; const uniq = k => Array.from(new Set(L.map(x => x.c[k]))).sort((a, b) => String(a).localeCompare(String(b), 'sk'));
  return { league: uniq('league'), nat: uniq('nat'), club: uniq('club') };
};
CPick.filtered = function () {
  const f = CPick.f;
  let L = CPick.o.list.filter(({ c, it }) => (!f.pos || Cards.inPos(c, f.pos)) && (!f.league || c.league === f.league) && (!f.nat || c.nat === f.nat) && (!f.club || c.club === f.club) &&
    (!f.rmin || c.r >= +f.rmin) && (!f.rmax || c.r <= +f.rmax) && (!f.q || (f.q === 'special' ? c.special || c.legend : c.tier === f.q && !c.special)) &&
    (!f.rare || (f.rare === '1' ? c.rare : !c.rare)) && (!f.tr || String(it.t ? 1 : 0) === f.tr));
  const so = { ra: (a, b) => a.c.r - b.c.r || Price.now(a.c) - Price.now(b.c), rd: (a, b) => b.c.r - a.c.r, pa: (a, b) => Price.now(a.c) - Price.now(b.c), ch: (a, b) => (b._d || 0) - (a._d || 0) || a.c.r - b.c.r };
  const o = CPick.o;
  if (o.slots && o.slot != null) {
    const base = Chem.calc(o.cards, o.slots).total;
    L.forEach(x => { const cs = o.cards.slice(); cs[o.slot] = x.c; x._ch = Chem.calc(cs, o.slots).total; x._d = x._ch - base; x._tr = Chem.rating(cs); });
  }
  return L.sort(so[f.sort] || so.ra);
};
CPick.render = function () {
  const box = U.$('#cp-box'); if (!box) return;
  const f = CPick.f, o = CPick.o, op = CPick.opts();
  const L = CPick.filtered(); const per = 40; const pages = Math.max(1, Math.ceil(L.length / per));
  CPick.page = Math.min(CPick.page, pages - 1);
  const sel = (k, label, arr, fmt) => '<label class="cp-f"><span>' + label + '</span><select class="inp" data-cpf="' + k + '"><option value="">Všetko</option>' + arr.map(v => '<option value="' + U.esc(v) + '"' + (String(f[k]) === String(v) ? ' selected' : '') + '>' + U.esc(fmt ? fmt(v) : v) + '</option>').join('') + '</select></label>';
  const rs = []; for (let r = 95; r >= 45; r--) rs.push(r);
  /* rýchle čipy pre chémiu: liga / národ najčastejší v tíme */
  let chips = '';
  if (o.cards) {
    const cnt = k => { const m = {}; o.cards.filter(Boolean).forEach(c => { m[c[k]] = (m[c[k]] || 0) + 1; }); return Object.entries(m).sort((a, b) => b[1] - a[1])[0]; };
    const tl = cnt('league'), tn = cnt('nat');
    if (tl) chips += '<button class="chip ' + (f.league === tl[0] ? 'on' : '') + '" data-act="cpQuick" data-k="league" data-v="' + U.esc(tl[0]) + '">Liga tímu: ' + U.esc(tl[0]) + '</button>';
    if (tn) chips += '<button class="chip ' + (f.nat === tn[0] ? 'on' : '') + '" data-act="cpQuick" data-k="nat" data-v="' + U.esc(tn[0]) + '">Národ tímu: ' + U.esc(U.nationName(tn[0])) + '</button>';
  }
  if (o.pos) chips = '<button class="chip ' + (f.pos ? 'on' : '') + '" data-act="cpQuick" data-k="pos" data-v="' + (f.pos ? '' : o.pos) + '">Len ' + C.posSk(o.pos) + '</button>' + chips;
  chips += '<button class="chip" data-act="cpReset">✕ Zrušiť filtre</button>';
  const show = L.slice(CPick.page * per, CPick.page * per + per);
  box.innerHTML = '<h3>' + U.esc(o.title) + '</h3>' +
    '<div class="chips cp-chips">' + chips + '</div>' +
    '<div class="cp-filters' + (CPick.showF ? ' open' : '') + '">' +
      sel('pos', 'Pozícia', C.POS_LIST, C.posSk) + sel('league', 'Liga', op.league) + sel('nat', 'Národnosť', op.nat, U.nationName) + sel('club', 'Klub', op.club) +
      sel('rmin', 'Rating od', rs.slice().reverse()) + sel('rmax', 'Rating do', rs) +
      sel('q', 'Kvalita', ['gold', 'silver', 'bronze', 'special'], v => ({ gold: 'Zlatí', silver: 'Strieborní', bronze: 'Bronzoví', special: 'Špeciálne/Ikony' })[v]) +
      sel('rare', 'Vzácnosť', ['1', '0'], v => v === '1' ? 'Vzácni' : 'Obyčajní') + sel('tr', 'Obchodovateľnosť', ['0', '1'], v => v === '1' ? 'Obchodovateľní' : 'Neobchodovateľní') +
    '</div>' +
    '<div class="row between cp-bar"><button class="btn sm ghost" data-act="cpToggleF">' + (CPick.showF ? '▲ Skryť filtre' : '⚙ Všetky filtre') + '</button>' +
      '<label class="cp-sort"><select class="inp" data-cpf="sort">' + [['ra', 'Rating ↑ (najslabší)'], ['rd', 'Rating ↓'], ['pa', 'Hodnota ↑'], ['ch', 'Najviac chémie']].filter(x => x[0] !== 'ch' || o.slots).map(([v, n]) => '<option value="' + v + '"' + (f.sort === v ? ' selected' : '') + '>' + n + '</option>').join('') + '</select></label>' +
      '<span class="muted small">' + L.length + ' hráčov</span></div>' +
    (o.clearable ? '<button class="btn sm ghost" data-act="cpClear">Vyprázdniť miesto</button>' : '') +
    (show.length ? '<div class="cp-grid">' + show.map(x => '<div class="cp-c" data-act="cpPick" data-u="' + x.u + '">' + UI.card(x.c, 's', { untr: !x.it.t }) +
      (x._d != null ? '<div class="cp-d"><span class="' + (x._d > 0 ? 'ok' : x._d < 0 ? 'bad' : '') + '">Chém. ' + (x._d > 0 ? '+' : '') + x._d + '</span><span>Tím ' + x._tr + '</span></div>' : '<div class="cp-d"><span>' + Cards.positions(x.c).map(C.posSk).join('/') + '</span></div>') + '</div>').join('') + '</div>' : '<div class="empty">Žiadny hráč nespĺňa filtre.</div>') +
    (pages > 1 ? '<div class="row gap cp-pages"><button class="btn sm ghost" data-act="cpPage" data-d="-1"' + (CPick.page ? '' : ' disabled') + '>‹ Späť</button><span class="muted small">Strana ' + (CPick.page + 1) + ' / ' + pages + '</span><button class="btn sm ghost" data-act="cpPage" data-d="1"' + (CPick.page < pages - 1 ? '' : ' disabled') + '>Ďalej ›</button></div>' : '');
  if (typeof Pad !== 'undefined' && Pad.on) setTimeout(() => { const t = U.$('#cp-box .cp-c') || U.$('#cp-box .chip'); if (t) Pad.setFocus(t); }, 60);
};
document.addEventListener('change', e => {
  const el = e.target.closest && e.target.closest('[data-cpf]'); if (!el || !CPick.f) return;
  CPick.f[el.dataset.cpf] = el.value; CPick.page = 0; CPick.render();
});
A.cpQuick = d => { CPick.f[d.k] = CPick.f[d.k] === d.v ? '' : d.v; CPick.page = 0; CPick.render(); };
A.cpReset = () => { const s = CPick.f.sort; CPick.f = { pos: '', league: '', nat: '', club: '', rmin: '', rmax: '', q: '', rare: '', tr: '', sort: s }; CPick.page = 0; CPick.render(); };
A.cpToggleF = () => { CPick.showF = !CPick.showF; CPick.render(); };
A.cpPage = d => { CPick.page += +d.d; CPick.render(); const m = U.$('.cp-m .modal-in'); if (m) m.scrollTop = 0; };
CPick.back = function () { if (typeof Pad === 'undefined' || !Pad.on) return; const sel = CPick.from; setTimeout(() => { const t = (sel && U.$(sel)) || Pad.firstContent && Pad.firstContent(); if (t) Pad.setFocus(t); }, 80); };
A.cpPick = d => { const o = CPick.o; UI.closeAll(); o.onPick(d.u); CPick.back(); };
A.cpClear = () => { const o = CPick.o; UI.closeAll(); o.onPick(null); CPick.back(); };
/* L3 v okne = filtre */
(function () {
  if (typeof Pad === 'undefined') return;
  const op = Pad.press;
  Pad.press = function (i) { if (i === 10 && U.$('#cp-box')) return A.cpToggleF(); return op.apply(this, arguments); };
})();

/* SBC: ťuknutie na miesto */
A.sbcSlot = function (d) {
  const s = SBC.find(d.id); const st = UI.sbcState[d.id]; const i = +d.i; const sq = s.squads[st.sq];
  const slots = C.FORMATIONS[sq.f || '4-4-2'].map(x => x[0]);
  const used = new Set(st.uids.filter(Boolean));
  const list = SBC.candidates().filter(it => !used.has(it.u)).map(it => ({ u: it.u, it, c: S.card(it.u) })).filter(x => x.c);
  const rq = sq.req; CPick.open({ q: rq.bronze ? 'bronze' : rq.silver ? 'silver' : rq.gold ? 'gold' : '', title: 'Hráč do výzvy · ' + C.posSk(slots[i]), pos: slots[i], list, slots, cards: slots.map((_, j) => (st.uids[j] ? S.card(st.uids[j]) : null)), slot: i, clearable: !!st.uids[i],
    onPick: u => { st.uids[i] = u; UI.refresh(); } });
};
/* Tím: nahradiť / prázdne miesto */
UI.playerPicker = function (pos) {
  const sq = S.squad(); const p = UI.pickerFor;
  const used = new Set(sq.xi.concat(sq.bench).filter(Boolean));
  const list = S.clubItems().filter(it => !used.has(it.u)).map(it => ({ u: it.u, it, c: S.card(it.u) })).filter(x => x.c);
  const slots = C.FORMATIONS[sq.f].map(s => s[0]);
  const isXi = p && p.t === 'xi';
  CPick.open({ title: pos ? 'Hráč na pozíciu ' + C.posSk(pos) : 'Vyber hráča', pos: pos || '', list, sortDefault: 'rd',
    slots: isXi ? slots : null, cards: isXi ? sq.xi.map(u => (u ? S.card(u) : null)) : null, slot: isXi ? p.i : null,
    onPick: u => { if (!u || !UI.pickerFor) return; A.pickPlayer({ u }); } });
  if (p) CPick.from = '[data-act="slotTap"][data-t="' + p.t + '"][data-i="' + p.i + '"]';
};
