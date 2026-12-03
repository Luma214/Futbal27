/* =====================================================================
   Football 27 – DLHÝ PROGRES (v1.8)
   Sezóny po 6 týždňoch so Sezónnym pasom (50 úrovní), pokles divízie
   o 2 na začiatku sezóny, veľké výzvy (TOTY, Prime Ikona, Špeciál 90+),
   nové výberové balíčky. Kalendár prom a ekonomika sú v content/core.
   ===================================================================== */
'use strict';
const Season = {
  MS: 42 * 24 * 3600 * 1000,
  START: Date.UTC(2026, 10, 30),       /* 30. 11. 2026 – 1. sezóna */
  LEVELS: 50,
  XP: 1500                              /* XP na jednu úroveň pasu */
};
Season.id = () => Math.max(1, Math.floor((Date.now() - Season.START) / Season.MS) + 1);
Season.end = () => Season.START + Season.id() * Season.MS;
Season.left = () => { const ms = Season.end() - Date.now(); const d = Math.floor(ms / 864e5); return d >= 1 ? d + (d === 1 ? ' deň' : d < 5 ? ' dni' : ' dní') : UI.cd(Season.end()); };
Season.reward = function (l) {
  const fixed = {
    5: { pack: 'u_rare' }, 10: { pack: 'u_10x80', coins: 5000 }, 15: { pack: 'u_pick84' }, 20: { pack: 'u_10x82', coins: 10000 },
    25: { pack: 'u_sp88' }, 30: { pack: 'u_5x84', coins: 15000 }, 35: { pack: 'u_2x86' }, 40: { pack: 'u_sp90', coins: 20000 },
    45: { pack: 'u_5x84', coins: 25000 }, 50: { pack: 'u_iconsp', coins: 50000 }
  };
  if (fixed[l]) return fixed[l];
  if (l % 3 === 0) return { pack: l < 20 ? 'u_pgold' : 'u_rare' };
  return { coins: 1500 + l * 120 };
};
Season.st = function () {
  if (!S.st) return null;
  const id = Season.id();
  let s = S.st.season;
  if (!s || s.id !== id) {
    const first = !s;
    s = S.st.season = { id, xp: 0, claimed: {} };
    /* nová sezóna: divízia klesne o 2 (nie pri prvom spustení) */
    if (!first && S.st.rivals) {
      const was = S.st.rivals.div;
      S.st.rivals.div = Math.max(0, was - 2); S.st.rivals.pts = 0;
      Season._news = 'Začala ' + id + '. sezóna! Nový Sezónny pas a Divízie sa posunuli o 2 nižšie (' + C.DIVISIONS[S.st.rivals.div].n + ').';
    }
  }
  return s;
};
Season.lvl = () => { const s = Season.st(); return s ? Math.min(Season.LEVELS, Math.floor(s.xp / Season.XP)) : 0; };
Season.claimable = () => { const s = Season.st(); if (!s) return 0; let n = 0; for (let l = 1; l <= Season.lvl(); l++) if (!s.claimed[l]) n++; return n; };

/* každé XP ide aj do pasu */
(function () {
  const orig = S.addXp;
  S.addXp = function (n) {
    const out = orig.apply(this, arguments);
    try { const s = Season.st(); if (s && n > 0) s.xp = Math.min(Season.LEVELS * Season.XP, s.xp + n); } catch (e) {}
    return out;
  };
})();

/* ---------- nové výberové balíčky ---------- */
Object.assign(C.PACKS, {
  u_toty: { n: 'Výber hráča Tímu roka (1 z 3)', tr: 0, art: 'icon', pick: [3, 0, 99, 'toty'], hidden: true },
  u_iconsp: { n: 'Výber Prime Ikony 93+ (1 z 3)', tr: 0, art: 'icon', pick: [3, 93, 99, 'iconsp'], hidden: true },
  u_sp90: { n: 'Výber špeciálu 90+ (1 z 3)', tr: 0, art: 'pick', pick: [3, 90, 99, 'sp'], hidden: true },
  u_sp88: { n: 'Výber špeciálu 88+ (1 z 3)', tr: 0, art: 'pick', pick: [3, 88, 99, 'sp'], hidden: true }
});
(function () {
  const orig = Packs.open;
  Packs.open = function (key) {
    const P = Packs.def(key);
    if (!P || !P.pick || !['toty', 'iconsp', 'sp'].includes(P.pick[3])) return orig.apply(this, arguments);
    S.st.pickLock = S.st.pickLock || {};
    const lock = S.st.pickLock[key];
    if (lock && lock.opts && lock.opts.every(k => Cards.get(k))) return { pick: true, opts: lock.opts.slice(), tr: P.tr };
    const [n, lo, hi, kind] = P.pick;
    let pool;
    if (kind === 'toty') pool = DB.toty.map(id => Cards.key(id, 'toty', 0));
    else if (kind === 'iconsp') {
      pool = Promo.available().filter(k => { const c = Cards.get(k); return c && c.legend === 'icon' && c.r >= lo; });
      if (pool.length < n) pool = pool.concat(DB.icons.filter(c => c.r >= 90).map(c => c.k));
    } else pool = Promo.available().filter(k => { const c = Cards.get(k); return c && !c.legend && c.r >= lo && c.r <= hi; });
    const r = U.rng(Date.now() + ':' + key + ':' + S.st.nextUid);
    const opts = U.shuffle(r, pool.filter(k => Cards.get(k))).slice(0, n);
    S.st.pickLock[key] = { opts, at: Date.now() }; S.save();
    return { pick: true, opts, tr: P.tr };
  };
})();

/* ---------- veľké výzvy – mince a karty sa majú na čo minúť ---------- */
C.SBC_UPGRADES.push(
  { id: 'big_sp88', n: 'Špeciál 88+ (výber)', d: 'Výber 1 z 3 aktuálnych špeciálnych kariet 88+.', rep: true, squads: [{ n: 'Hodnotenie 86', req: { n: 11, tr: 86, chem: 18 } }, { n: 'Hodnotenie 87', req: { n: 11, tr: 87, rare: 5 } }], rew: { pack: 'u_sp88' } },
  { id: 'big_sp90', n: 'Špeciál 90+ (výber)', d: 'Výber 1 z 3 aktuálnych špeciálov 90+ (TOTS, Letné hviezdy, Narodeniny…).', rep: true, squads: [{ n: 'Hodnotenie 88', req: { n: 11, tr: 88, chem: 20 } }, { n: 'Hodnotenie 89', req: { n: 11, tr: 89 } }], rew: { pack: 'u_sp90' } },
  { id: 'big_toty', n: 'Hráč Tímu roka', d: 'Výber 1 z 3 kariet TOTY (95–98). Najťažšia výzva sezóny.', rep: false, squads: [{ n: 'Hodnotenie 89', req: { n: 11, tr: 89, chem: 22 } }, { n: 'Hodnotenie 90', req: { n: 11, tr: 90 } }, { n: 'Hodnotenie 91', req: { n: 11, tr: 91, rare: 8 } }], rew: { pack: 'u_toty' } },
  { id: 'big_icon', n: 'Prime Ikona 93+', d: 'Výber 1 z 3 Ikon v promo verzii 93+.', rep: false, squads: [{ n: 'Hodnotenie 89', req: { n: 11, tr: 89 } }, { n: 'Hodnotenie 90', req: { n: 11, tr: 90, nations: { min: 5 } } }, { n: 'Hodnotenie 91', req: { n: 11, tr: 91 } }], rew: { pack: 'u_iconsp' } }
);

/* ---------- obrazovka Sezónny pas ---------- */
UI.screens.season = function () {
  const s = Season.st(); const L = Season.lvl();
  const rows = [];
  for (let l = 1; l <= Season.LEVELS; l++) {
    const rew = Season.reward(l); const got = s.claimed[l]; const can = l <= L && !got;
    rows.push('<div class="sp-row ' + (got ? 'done' : can ? 'ready' : l <= L ? '' : 'lock') + (l % 5 === 0 ? ' big' : '') + '"><b class="sp-l">' + l + '</b><span class="sp-r">' + UI.rewText(rew) + '</span>' +
      (got ? '<span class="ok">✓</span>' : can ? '<button class="btn sm" data-act="spClaim" data-l="' + l + '">Vyzdvihnúť</button>' : '<span class="muted small">' + (l <= L ? '' : '🔒') + '</span>') + '</div>');
  }
  const inLvl = s.xp - L * Season.XP;
  const cnt = Season.claimable();
  return '<div class="pad"><div class="sp-hero"><small>SEZÓNA ' + s.id + ' · KONČÍ ZA ' + Season.left() + '</small><h2>Sezónny pas</h2>' +
    '<div class="row between"><b>Úroveň ' + L + ' / ' + Season.LEVELS + '</b><span class="muted small">' + (L >= Season.LEVELS ? 'Max' : inLvl + ' / ' + Season.XP + ' XP') + '</span></div>' + UI.bar(L >= Season.LEVELS ? 1 : inLvl, L >= Season.LEVELS ? 1 : Season.XP, 'xp') +
    '<p class="muted small">XP získavaš za každý zápas a splnené úlohy. Na konci sezóny sa Divízie posunú o 2 nižšie a začína nový pas.</p>' +
    (cnt ? '<button class="btn wide" data-act="spClaimAll">Vyzdvihnúť všetko (' + cnt + ')</button>' : '') + '</div>' +
    rows.join('') + '</div>';
};
A.spClaim = function (d) {
  const s = Season.st(); const l = +d.l;
  if (l > Season.lvl() || s.claimed[l]) return;
  s.claimed[l] = 1; const got = S.grant(Season.reward(l), 'Sezónny pas');
  S.notify(); Snd.coin(); UI.toast('Získané: ' + got.join(', '), 'ok'); UI.refresh();
};
A.spClaimAll = function () {
  const s = Season.st(); const got = [];
  for (let l = 1; l <= Season.lvl(); l++) if (!s.claimed[l]) { s.claimed[l] = 1; got.push.apply(got, S.grant(Season.reward(l), 'Sezónny pas')); }
  S.notify(); Snd.coin(); UI.toast('Získané: ' + got.length + ' odmien', 'ok'); UI.refresh();
};
UI.titles.season = 'Sezónny pas'; UI.tabOf.season = 'home';

/* dlaždica na Domov */
(function () {
  const orig = UI.screens.home;
  UI.screens.home = function () {
    let h = orig.apply(this, arguments);
    const s = Season.st(); if (!s) return h;
    const L = Season.lvl(); const inLvl = s.xp - L * Season.XP; const cnt = Season.claimable();
    const tile = '<div class="tile wide sp-tile" data-act="go" data-r="season"><div class="row between"><h4>Sezónny pas · Sezóna ' + s.id + '</h4><span class="muted">' + (cnt ? '<i class="dot">' + cnt + '</i> ' : '') + 'Úroveň ' + L + '/' + Season.LEVELS + '</span></div>' + UI.bar(L >= Season.LEVELS ? 1 : inLvl, L >= Season.LEVELS ? 1 : Season.XP, 'xp') + '<div class="small muted">Končí za ' + Season.left() + ' · ďalšia odmena: ' + UI.rewText(Season.reward(Math.min(Season.LEVELS, L + 1))) + '</div></div>';
    h = h.replace('Úroveň sezóny ', 'Úroveň klubu ');
    const anchor = '<div class="tile wide" data-act="go" data-r="levels">';
    return h.includes(anchor) ? h.replace(anchor, tile + anchor) : h;
  };
})();

/* správa o novej sezóne */
setInterval(function () {
  try { if (S.st && S.st.started) { Season.st(); if (Season._news && !UI.busy()) { UI.toast(Season._news, 'ok'); Season._news = null; S.notify(); } } } catch (e) {}
}, 3000);
