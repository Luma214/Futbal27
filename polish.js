/* =====================================================================
   Football 27 – DOLADENIE (v1.8.3)
   Ponuky na Domove: „Zobraziť všetky ponuky“, ◀ ▶ ovládačom, samé sa
   striedajú. △ na Domove = pokračovať v poslednom režime. Okná na šírku
   (logo a dresy) si držia výber ovládača.
   ===================================================================== */
'use strict';
const Hub = { touchAt: 0 };
/* ---------- Domov: tlačidlo všetkých ponúk ---------- */
(function () {
  const orig = UI.screens.home;
  UI.screens.home = function () {
    const h = orig.apply(this, arguments);
    const n = (h.match(/class="hb /g) || []).length;
    const i = h.indexOf('<div class="qgrid">');
    if (i < 0 || n < 2) return h;
    /* tlačidlo vložíme na koniec bloku .hub (pred mriežku) */
    const j = h.lastIndexOf('</div>', i - 1);
    return h.slice(0, j) + '<button class="btn sm ghost hub-all" data-act="hubAll">☰ Zobraziť všetky ponuky (' + n + ')</button>' + h.slice(j, i) + h.slice(i);
  };
})();
A.hubAll = function () {
  const list = U.$$('.hub-track .hb');
  if (!list.length) return;
  UI.modal('<h3>Aktuálne ponuky</h3><div class="hub-allg">' + list.map((el, i) => '<div class="' + el.className + ' hb-mini" data-act="hubGo" data-i="' + i + '">' + el.innerHTML + '</div>').join('') + '</div>', { cls: 'full hub-allm' });
};
A.hubGo = function (d) {
  const el = U.$$('.hub-track .hb')[+d.i];
  UI.closeAll();
  if (el) setTimeout(() => el.click(), 60);
};
Hub.go = function (dir, focus) {
  const tr = U.$('.hub-track'); if (!tr) return;
  const items = U.$$('.hb', tr); if (!items.length) return;
  const w = Math.max(1, tr.clientWidth);
  let i = Math.round(tr.scrollLeft / w) + dir;
  if (i >= items.length) i = 0; if (i < 0) i = items.length - 1;
  tr.scrollTo({ left: items[i].offsetLeft - (tr.clientWidth - items[i].offsetWidth) / 2, behavior: UI.isLite && UI.isLite() ? 'auto' : 'smooth' });
  if (focus && typeof Pad !== 'undefined') { Pad.focus && Pad.focus.classList.remove('pad-focus'); Pad.focus = items[i]; items[i].classList.add('pad-focus'); Pad.hints(); }
};
/* samé sa striedajú každých 6 s (nie keď na ne hráč siaha) */
document.addEventListener('pointerdown', e => { if (e.target.closest && e.target.closest('.hub')) Hub.touchAt = Date.now(); }, { passive: true, capture: true });
setInterval(function () {
  try {
    if (UI.route !== 'home' || document.hidden || UI.busy() || Date.now() - Hub.touchAt < 9000) return;
    if (typeof Pad !== 'undefined' && Pad.on && Pad.focus && Pad.focus.closest && Pad.focus.closest('.hub')) return;
    Hub.go(1, false);
  } catch (e) {}
}, 6000);

/* ---------- ovládač: ◀ ▶ na ponuke, △ na Domove = pokračovať ---------- */
Hub.ROUTE = { sb: ['sb'], rivals: ['rivals'], draft: ['draft'], rush: ['rush'], champsq: ['champs'], champs: ['champs'], friendly: ['friendly'], online: ['comp', 'orank'], cup: ['comp', 'cup'] };
Hub.NAME = { sb: 'Squad Battles', rivals: 'Divízie', draft: 'Draft', rush: 'Rush', champsq: 'Champions', champs: 'Champions', friendly: 'Priateľský zápas', online: 'Online Divízie', cup: 'Turnaj' };
(function () {
  const om = Modes.start;
  Modes.start = function (mode) { const r = om.apply(this, arguments); try { if (r && r.ok !== false && Hub.ROUTE[mode]) S.st.lastMode = mode; } catch (e) {} return r; };
  if (typeof Pad === 'undefined') return;
  const op = Pad.press;
  Pad.press = function (i) {
    if (!Pad.layer() && Pad.focus && Pad.focus.closest && Pad.focus.closest('.hub-track') && (i === 14 || i === 15)) return Hub.go(i === 15 ? 1 : -1, true);
    if (i === 3 && UI.route === 'home' && !Pad.layer() && S.st.lastMode && Hub.ROUTE[S.st.lastMode]) { const r = Hub.ROUTE[S.st.lastMode]; return UI.go(r[0], r.slice(1)); }
    return op.apply(this, arguments);
  };
  const oh = Pad.hints;
  Pad.hints = function () {
    oh.apply(this, arguments);
    const bar = U.$('#pad-bar'); if (!bar || !Pad.on || Pad.layer() || UI.route !== 'home' || U.$('.pack-ov')) return;
    let extra = '';
    if (Pad.focus && Pad.focus.closest && Pad.focus.closest('.hub-track')) extra += ' <i class="pb">◀ ▶</i> <span>Ponuky</span>';
    if (S.st.lastMode && Hub.NAME[S.st.lastMode]) extra += ' ' + Pad.b(3) + ' <span>Pokračovať: ' + Hub.NAME[S.st.lastMode] + '</span>';
    if (extra) bar.insertAdjacentHTML('beforeend', extra);
  };
  /* okno Logo a dresy: po zmene farby ostane výber na tom istom mieste */
  const oc = UI.crestModal;
  if (oc) UI.crestModal = function () {
    const sig = Pad.on && Pad.focus && Pad.sig ? Pad.sig(Pad.focus) : null;
    const r = oc.apply(this, arguments);
    if (sig) { const it = Pad.items(); const same = it.find(e => Pad.sig(e) === sig); Pad.setFocus(same || Pad.firstContent()); }
    return r;
  };
})();
