/* =====================================================================
   Football 27 – DARČEKY OD ADMINA (v1.8.7)
   Admin pri priateľovi ťukne 🎁 Darovať → mince, FC Pointy, balíčky,
   hráči. Server (admin_gift) overí admina, priateľ si darček prevezme
   (gift_claim – len raz) a pripíše sa mu do hry.
   ===================================================================== */
'use strict';
const Gift = { d: null, busy: false };

/* ---------- admin: zostavenie darčeka ---------- */
A.gfOpen = function (d) {
  if (!Cloud.isAdmin()) return UI.toast('Darovať môže len admin.', 'err');
  Gift.d = { to: d.id, name: d.n, coins: 0, fp: 0, packs: [], cards: [], note: '' };
  Gift.modal();
};
Gift.read = function () {
  const g = Gift.d; if (!g) return;
  const n = id => { const e = U.$(id); return e ? Math.max(0, Math.round(+e.value || 0)) : 0; };
  if (U.$('#gf-c')) g.coins = Math.min(1e8, n('#gf-c'));
  if (U.$('#gf-f')) g.fp = Math.min(1e6, n('#gf-f'));
  if (U.$('#gf-note')) g.note = U.$('#gf-note').value.slice(0, 200);
};
Gift.modal = function () {
  const g = Gift.d; const packs = C.allPacks();
  const list = [].concat(
    g.packs.map((k, i) => '<span class="chip on">🎁 ' + U.esc((packs[k] || {}).n || k) + ' <b data-act="gfDel" data-t="p" data-i="' + i + '">✕</b></span>'),
    g.cards.map((k, i) => { const c = Cards.get(k); return '<span class="chip on">' + (c ? c.r + ' ' + U.esc(c.n) : k) + ' <b data-act="gfDel" data-t="c" data-i="' + i + '">✕</b></span>'; }));
  const html = '<h3>🎁 Darček pre ' + U.esc(g.name) + '</h3>' +
    '<div class="gf-grid"><label class="cp-f"><span>Mince</span><input class="inp" id="gf-c" type="number" inputmode="numeric" min="0" placeholder="0" value="' + (g.coins || '') + '"></label>' +
    '<label class="cp-f"><span>FC Pointy</span><input class="inp" id="gf-f" type="number" inputmode="numeric" min="0" placeholder="0" value="' + (g.fp || '') + '"></label></div>' +
    '<div class="gf-quick">' + [10000, 50000, 100000, 500000].map(v => '<button class="chip" data-act="gfQuick" data-v="' + v + '">+' + U.fmt(v) + ' 🪙</button>').join('') + '</div>' +
    '<h4>Balíček</h4><div class="row gap"><select class="inp" id="gf-pack">' + Object.keys(packs).map(k => '<option value="' + k + '">' + U.esc(packs[k].n || k) + '</option>').join('') + '</select><button class="btn sm" data-act="gfPack">+ Pridať</button></div>' +
    '<h4>Hráč</h4><input class="inp" id="gf-q" placeholder="Meno hráča (napr. Mbappé)" autocomplete="off"><div id="gf-res" class="ad-res"></div>' +
    '<h4>Odkaz (nepovinné)</h4><input class="inp" id="gf-note" maxlength="200" placeholder="Napr. Vitaj v hre!" value="' + U.esc(g.note) + '">' +
    '<div class="gf-list">' + (list.length ? list.join('') : '<span class="muted small">Balíčky a hráči sa zobrazia tu.</span>') + '</div>' +
    '<button class="btn wide gold-btn" data-act="gfSend">Poslať darček</button>';
  const box = U.$('#gf-box');
  if (box) { box.innerHTML = html; } else UI.modal('<div id="gf-box">' + html + '</div>', { cls: 'gf-m' });
  const q = U.$('#gf-q'); if (q) q.addEventListener('input', () => { clearTimeout(Gift._t); Gift._t = setTimeout(Gift.search, 250); });
};
Gift.search = function () {
  const q = U.norm((U.$('#gf-q') || {}).value || ''); const box = U.$('#gf-res'); if (!box) return;
  if (q.length < 2) { box.innerHTML = ''; return; }
  const hits = DB.list.filter(c => U.norm(c.n).includes(q) || U.norm(c.fn || '').includes(q)).sort((a, b) => b.r - a.r).slice(0, 10);
  box.innerHTML = hits.map(c => '<div class="ad-hit"><span><b>' + c.r + '</b> ' + U.esc(c.n) + ' <span class="muted small">' + U.esc(c.club) + '</span></span><button class="btn sm" data-act="gfCard" data-k="' + c.k + '">+ Pridať</button></div>').join('') || '<p class="muted small">Nič sa nenašlo.</p>';
};
A.gfQuick = d => { Gift.read(); Gift.d.coins = Math.min(1e8, Gift.d.coins + (+d.v)); Gift.modal(); };
A.gfPack = () => { Gift.read(); const k = U.$('#gf-pack').value; if (Gift.d.packs.length >= 50) return UI.toast('Max 50 balíčkov.', 'err'); Gift.d.packs.push(k); Gift.modal(); UI.toast('Balíček pridaný.'); };
A.gfCard = d => { Gift.read(); if (Gift.d.cards.length >= 50) return UI.toast('Max 50 hráčov.', 'err'); Gift.d.cards.push(d.k); const qv = (U.$('#gf-q') || {}).value; Gift.modal(); if (qv && U.$('#gf-q')) { U.$('#gf-q').value = qv; Gift.search(); } UI.toast('Hráč pridaný.'); };
A.gfDel = d => { Gift.read(); (d.t === 'p' ? Gift.d.packs : Gift.d.cards).splice(+d.i, 1); Gift.modal(); };
Gift.sum = g => [g.coins ? U.fmt(g.coins) + ' mincí' : '', g.fp ? U.fmt(g.fp) + ' FC Pointov' : '', g.packs.length ? g.packs.length + '× balíček' : '', g.cards.length ? g.cards.length + '× hráč' : ''].filter(Boolean).join(', ');
A.gfSend = async function () {
  Gift.read(); const g = Gift.d;
  if (!g.coins && !g.fp && !g.packs.length && !g.cards.length) return UI.toast('Darček je prázdny.', 'err');
  if (Gift.busy) return; Gift.busy = true;
  try {
    await Cloud.rpc('admin_gift', { p_to: g.to, p_coins: g.coins, p_fp: g.fp, p_packs: g.packs, p_cards: g.cards, p_note: g.note || null });
    UI.closeAll(); UI.toast('🎁 Darček pre ' + g.name + ' odoslaný: ' + Gift.sum(g) + '. Dostane ho pri ďalšom otvorení hry.', 'ok'); Gift.d = null;
  } catch (e) { UI.toast('Nepodarilo sa poslať: ' + U.esc(String(e.message || e)), 'err'); }
  finally { Gift.busy = false; }
};

/* ---------- príjemca: kontrola a prevzatie ---------- */
Gift.check = async function () {
  if (Gift.busy || U.$('.gf-rm') || typeof Online === 'undefined' || !Online.ready()) return;
  if (!S.st || !S.st.started || (S.st.match && !S.st.match.applied) || U.$('#intro') || U.$('.pack-ov') || UI.modalStack.length) return;
  let r; try { r = await Cloud.rpc('my_gifts'); } catch (e) { return; }
  if (!r || !r.length || U.$('.gf-rm') || UI.modalStack.length || U.$('#intro')) return;
  Gift.list = r;
  const packs = C.allPacks();
  const tot = { coins: 0, fp: 0, packs: [], cards: [] }; const notes = [];
  r.forEach(x => { tot.coins += x.coins || 0; tot.fp += x.fp || 0; tot.packs = tot.packs.concat(x.packs || []); tot.cards = tot.cards.concat(x.cards || []); if (x.note) notes.push(x.note); });
  const rows = [];
  if (tot.coins) rows.push('<div class="gf-row">' + UI.coin + ' <b>' + U.fmt(tot.coins) + '</b> mincí</div>');
  if (tot.fp) rows.push('<div class="gf-row">💎 <b>' + U.fmt(tot.fp) + '</b> FC Pointov</div>');
  tot.packs.forEach(k => rows.push('<div class="gf-row">🎁 ' + U.esc((packs[k] || {}).n || k) + '</div>'));
  const cards = tot.cards.map(k => Cards.get(k)).filter(Boolean);
  UI.modal('<div class="gf-recv"><div class="gf-ico">🎁</div><h2 class="center">Darček od admina</h2>' +
    (r[0].from ? '<p class="center muted">Od: <b>' + U.esc(r[0].from) + '</b></p>' : '') +
    notes.map(n => '<p class="center gf-note">„' + U.esc(n) + '“</p>').join('') +
    rows.join('') + (cards.length ? '<div class="cp-grid gf-cards">' + cards.map(c => UI.card(c, 's')).join('') + '</div>' : '') +
    '<button class="btn wide gold-btn" data-act="gfClaim">Prevziať</button><p class="muted small center">Keď okno zavrieš, darček počká – ukáže sa znova o chvíľu.</p></div>', { cls: 'sm gf-rm' });
};
A.gfClaim = async function () {
  if (Gift.busy) return; Gift.busy = true;
  const packs = C.allPacks(); let got = { coins: 0, fp: 0, packs: 0, cards: 0 };
  try {
    for (const x of Gift.list || []) {
      let r; try { r = await Cloud.rpc('gift_claim', { p_id: x.id }); } catch (e) { continue; }
      if (!r || !r.ok) continue;
      if (r.coins) { S.addCoins(r.coins); got.coins += r.coins; }
      if (r.fp) { S.st.fp += r.fp; got.fp += r.fp; }
      (r.packs || []).forEach(k => { if (packs[k]) { S.addPack(k, 'Darček'); got.packs++; } });
      (r.cards || []).forEach(k => { if (S.addItem(k, 0, true)) got.cards++; });
      S.save();
    }
  } finally { Gift.busy = false; }
  S.notify(); UI.updateHeader(); UI.closeAll(); Gift.list = null;
  try { Cloud.upload && Cloud.upload(true); } catch (e) {}
  const t = [got.coins ? '+' + U.fmt(got.coins) + ' mincí' : '', got.fp ? '+' + U.fmt(got.fp) + ' FC Pointov' : '', got.packs ? got.packs + ' balíčkov (Moje balíčky)' : '', got.cards ? got.cards + ' hráčov (Klub / Nepriradené)' : ''].filter(Boolean).join(' · ');
  UI.toast(t ? '🎁 Prevzaté: ' + t : 'Darček už bol prevzatý.', t ? 'ok' : '');
  if (typeof Snd !== 'undefined' && Snd.coin) try { Snd.coin(); } catch (e) {}
  UI.refresh();
};

/* ---------- napojenie: tlačidlo pri priateľovi, pravidelná kontrola ---------- */
(function () {
  const oLoad = Online.loadFriends;
  Online.loadFriends = async function () {
    const r = await oLoad.apply(this, arguments);
    if (Cloud.isAdmin()) U.$$('#o-fr .fr-row').forEach(row => {
      const b = row.querySelector('[data-act="oAsync"]'); if (!b || row.querySelector('[data-act="gfOpen"]')) return;
      b.insertAdjacentHTML('afterend', '<button class="btn sm gold-btn" data-act="gfOpen" data-id="' + b.dataset.id + '" data-n="' + U.esc(b.dataset.n) + '">🎁 Darovať</button>');
    });
    return r;
  };
  setTimeout(Gift.check, 6000);
  setInterval(() => { if (!document.hidden) Gift.check(); }, 45000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) setTimeout(Gift.check, 1500); });
})();
