/* =====================================================================
   Football 27 – SÚŤAŽE (v1.8)
   Online Divízie (body proti tímom živých hráčov, sezónny pokles),
   víkendový online FUT Champions (10 zápasov), súkromné ligy s kódom,
   týždenný turnaj s pavúkom (8 tímov, proti AI).
   ===================================================================== */
'use strict';
const Comp = {};
Comp.wk = function () { /* ISO týždeň, napr. 2026-W49 */
  const d = new Date(); const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const day = t.getUTCDay() || 7; t.setUTCDate(t.getUTCDate() + 4 - day);
  const y0 = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
  return t.getUTCFullYear() + '-W' + String(Math.ceil(((t - y0) / 864e5 + 1) / 7)).padStart(2, '0');
};
Comp.weekend = () => [5, 6, 0].includes(new Date().getDay());
Comp.CHAMPS_REW = [[10, { coins: 60000, pack: 'u_sp90' }], [8, { coins: 35000, pack: 'u_2x86' }], [6, { coins: 22000, pack: 'u_5x84' }], [4, { coins: 12000, pack: 'u_10x82' }], [2, { coins: 6000, pack: 'u_rare' }], [0, { coins: 2500 }]];
Comp.CUP_REW = [{ coins: 1500 }, { coins: 4000, pack: 'u_gold' }, { coins: 9000, pack: 'u_rare' }]; /* vypadol vo ŠF / SF / F */
Comp.CUP_WIN = { coins: 25000, pack: 'u_5x84' };

/* zápas proti tímu živého hráča so značkou súťaže */
Comp.play = async function (opp, comp) {
  if (!Online.ready()) return Online.needAccount();
  if (Online.team().keys.filter(Boolean).length < 11) return UI.toast('Doplň si zostavu na 11 hráčov.', 'err');
  await Online.async(opp);
  if (S.st.match && S.st.match.online && !S.st.match.applied) { S.st.match.online.comp = comp; S.save(); }
};
(function () {
  const orig = Modes.finish;
  Modes.finish = function () {
    const m = S.st.match;
    const out = orig.apply(this, arguments);
    if (!out || !m) return out;
    try {
      if (m.mode === 'online' && m.online && m.online.comp) {
        const c = m.online.comp, res = out.result, sc = m.res.score;
        if (res === 'W') { out.rew = out.rew.concat(S.grant({ coins: 400 })); }
        if (c === 'orank') {
          Cloud.rpc('orank_report', { p_res: res, p_season: Season.id(), p_wk: Comp.wk() }).then(r => { if (r && r.up) UI.toast('POSTUP v online Divíziách! ' + Comp.divName(r.div), 'ok'); }).catch(() => {});
          out.notes.push('Online Divízie: ' + (res === 'W' ? '+1 bod' : res === 'L' ? '−1 bod' : 'remíza'));
        } else if (c === 'champs') {
          Cloud.rpc('champs_report', { p_wk: Comp.wk(), p_res: res }).catch(() => {});
          out.notes.push('FUT Champions: zápas započítaný.');
        } else if (c.startsWith('league:')) {
          Cloud.rpc('league_report', { p_id: c.slice(7), p_opp: m.online.oppId, p_gf: sc[0], p_ga: sc[1] }).then(r => { if (r && !r.ok) UI.toast(r.msg, 'err'); }).catch(() => {});
          out.notes.push('Liga: výsledok zapísaný do tabuľky.');
        }
      } else if (m.mode === 'cup') {
        const cup = S.st.cup; let won = out.result === 'W';
        if (out.result === 'D') { const r = U.rng('pen' + m.seed); won = r() < 0.5; out.notes.push('Penalty: ' + (won ? 'vyhral si!' : 'prehral si.')); }
        if (cup && !cup.done) {
          if (won) { cup.round++; if (cup.round >= 3) { cup.done = 'win'; out.rew = out.rew.concat(S.grant(Comp.CUP_WIN, 'Turnaj')); out.notes.push('🏆 VYHRAL SI TURNAJ!'); } else out.notes.push('Postup do ' + Comp.CUP_NAMES[cup.round] + '!'); }
          else { cup.done = 'out'; out.rew = out.rew.concat(S.grant(Comp.CUP_REW[cup.round], 'Turnaj')); out.notes.push('Koniec v turnaji – ' + Comp.CUP_NAMES[cup.round] + '.'); }
        }
        S.addXp(won ? 70 : 40);
        S.save();
      }
    } catch (e) { console.error(e); }
    return out;
  };
})();
Comp.divName = d => (C.DIVISIONS[Math.min(d, 10)] || C.DIVISIONS[0]).n;

/* ---------- turnaj (offline, týždenný) ---------- */
Comp.CUP_NAMES = ['Štvrťfinále', 'Semifinále', 'Finále'];
Comp.cup = function () {
  const wk = Comp.wk();
  let c = S.st.cup;
  if (!c || c.wk !== wk) {
    const tr = Math.round(S.squadCards().tr || 75);
    const r = U.rng('cup' + wk + (S.st.club || ''));
    const names = U.shuffle(r, C.AI_CLUB_NAMES.slice()).slice(0, 7);
    c = S.st.cup = { wk, round: 0, done: null, tries: 0, teams: names.map((n, i) => ({ n, r: tr - 3 + i })) };
  }
  return c;
};
Comp.cupOpp = c => c.teams[[2, 4, 6][Math.min(2, c.round)]];
A.cupPlay = function () {
  const c = Comp.cup(); if (c.done) return;
  const o = Comp.cupOpp(c);
  UI.kickoff('cup', Sim.randomTeam(o.r, 'cup' + c.wk + c.round + c.tries, o.n), { round: c.round });
};
A.cupRetry = function () { const c = Comp.cup(); if (!c.done || c.tries >= 2) return; c.tries++; c.done = null; c.round = 0; S.notify(); UI.refresh(); };

/* ---------- obrazovka Súťaže ---------- */
UI.titles.comp = 'Súťaže'; UI.tabOf.comp = 'play';
UI.screens.comp = function (tab) {
  tab = tab || UI._cTab || 'orank'; UI._cTab = tab;
  const tabs = [['orank', 'Online Divízie'], ['champs', 'Champions'], ['league', 'Ligy'], ['cup', 'Turnaj']];
  const bar = '<div class="tabs">' + tabs.map(([k, n]) => '<button class="' + (k === tab ? 'on' : '') + '" data-act="go" data-r="comp" data-a="' + k + '">' + n + '</button>').join('') + '</div>';
  let body = '';
  if (tab === 'cup') {
    const c = Comp.cup();
    const tr = Math.round(S.squadCards().tr || 75);
    const rows = [0, 1, 2].map(i => {
      const o = c.teams[[2, 4, 6][i]];
      const st = c.round > i ? '<span class="ok">✓ postup</span>' : c.round === i ? (c.done === 'out' ? '<span class="bad">✕ vypadol</span>' : c.done ? '' : '<span class="tag live">NA RADE</span>') : '<span class="muted">🔒</span>';
      return '<div class="cup-r ' + (c.round === i && !c.done ? 'on' : '') + '"><small>' + Comp.CUP_NAMES[i] + '</small><div class="row between"><b>Ty (' + tr + ') vs ' + U.esc(o.n) + ' (' + o.r + ')</b>' + st + '</div></div>';
    }).join('');
    body = '<div class="o-hero"><h3>🏆 Týždenný turnaj</h3><p class="muted small">Vyraďovací pavúk 8 tímov proti AI. Remíza = penalty. Každý týždeň nový turnaj, máš 3 pokusy.</p></div>' +
      '<div class="cup-br">' + rows + (c.done === 'win' ? '<div class="cup-r win"><small>VÍŤAZ</small><b>🏆 Tvoj klub</b></div>' : '') + '</div>' +
      (!c.done ? '<button class="btn wide big" data-act="cupPlay">Hrať ' + Comp.CUP_NAMES[c.round] + '</button>' : c.done === 'out' && c.tries < 2 ? '<button class="btn wide" data-act="cupRetry">Skúsiť znova (' + (2 - c.tries) + ' pokusy)</button>' : '<div class="note">Nový turnaj začne v pondelok.</div>') +
      '<h4>Odmeny</h4><div class="rew-row"><b>Víťaz</b><span>' + UI.rewText(Comp.CUP_WIN) + '</span></div>' + [2, 1, 0].map(i => '<div class="rew-row"><b>Koniec – ' + Comp.CUP_NAMES[i] + '</b><span>' + UI.rewText(Comp.CUP_REW[i]) + '</span></div>').join('');
    return bar + '<div class="pad">' + body + '</div>';
  }
  if (!Online.ready()) return bar + '<div class="pad"><div class="acc-hero"><div class="acc-ico">🏆</div><h3>Online súťaže</h3><p class="muted">Divízie, Champions a ligy hráš proti tímom živých hráčov. Potrebuješ účet a prezývku.</p></div><button class="btn wide" data-act="oNeedAcc">' + (Cloud.logged() ? 'Nastaviť prezývku' : 'Prihlásiť sa') + '</button></div>';
  Online.pushTeam();
  body = '<div id="c-box" class="muted">Načítavam…</div>';
  UI.after = () => Comp.load(tab);
  return bar + '<div class="pad">' + body + '</div>';
};
Comp.load = async function (tab) {
  const box = U.$('#c-box'); if (!box) return;
  try {
    if (tab === 'orank') {
      const me = await Cloud.rpc('orank_me', { p_season: Season.id(), p_wk: Comp.wk() });
      const top = await Cloud.rpc('orank_top');
      Comp._me = me;
      const pips = me.need < 50 ? '<div class="pips">' + Array.from({ length: me.need }, (_, i) => '<i class="' + (i < me.pts ? 'on' : '') + '"></i>').join('') + '</div>' : '<p>Elite – zbieraj čo najviac výhier.</p>';
      Comp.orankWeekly(me);
      box.className = '';
      box.innerHTML = '<div class="mode-hero rivals"><div class="div-badge">' + (me.div < 10 ? 10 - me.div : 'E') + '</div><h3>' + Comp.divName(me.div) + ' · online</h3>' + pips +
        '<p class="muted small">Hráš proti uloženým tímom skutočných hráčov. Výhra +1, prehra −1. Na začiatku sezóny klesneš o 2 divízie.</p>' +
        '<div class="row between small"><span>Tento týždeň: ' + me.wk_wins + ' výhier</span><span>Celkovo: ' + me.wins + '/' + me.played + '</span></div>' +
        '<div class="note small">Týždenná odmena podľa najvyššej divízie: ' + UI.rewText(C.DIVISIONS[Math.min(me.div, 10)].rew) + ' · výhra +400 mincí navyše</div></div>' +
        '<button class="btn wide big" data-act="cOrank">Hrať zápas online Divízií</button>' +
        '<h4>Rebríček online Divízií</h4>' + ((top || []).map((t, i) => '<div class="lb-row ' + (t.me ? 'me' : '') + '"><b>' + (i + 1) + '.</b><span>' + U.esc(t.nickname) + '</span><span class="muted small">' + Comp.divName(t.div) + ' · ' + t.pts + ' b.</span></div>').join('') || '<p class="muted small">Zatiaľ nikto. Buď prvý!</p>');
    } else if (tab === 'champs') {
      const me = await Cloud.rpc('orank_me', { p_season: Season.id(), p_wk: Comp.wk() });
      const ch = await Cloud.rpc('champs_me', { p_wk: Comp.wk() });
      Comp._ch = ch;
      const rew = Comp.CHAMPS_REW.map(([w, r]) => '<div class="rew-row ' + (ch.in && ch.played >= 10 && ch.wins >= w ? 'cur' : '') + '"><b>' + w + '+ výhier</b><span>' + UI.rewText(r) + '</span></div>').join('');
      let main;
      if (!ch.in) main = '<div class="note">Kvalifikácia: <b>' + Math.min(me.wk_wins, 5) + '/5</b> výhier v online Divíziách tento týždeň.</div>' + (me.wk_wins >= 5 ? (Comp.weekend() ? '<button class="btn wide big" data-act="cChJoin">Vstúpiť do Champions</button>' : '<div class="note ok">Si kvalifikovaný ✓ Champions sa hrá piatok – nedeľa.</div>') : '<button class="btn wide" data-act="go" data-r="comp" data-a="orank">Hrať Divízie</button>');
      else if (ch.played < 10) main = '<div class="ch-prog"><b>' + ch.wins + '</b> výhier · ' + ch.played + '/10 zápasov</div>' + (Comp.weekend() ? '<button class="btn wide big" data-act="cChPlay">Hrať zápas Champions</button>' : '<div class="note">Champions sa hrá piatok – nedeľa.</div>');
      else main = '<div class="ch-prog"><b>' + ch.wins + '</b> výhier z 10</div>' + (ch.claimed ? '<div class="note ok">Odmeny vyzdvihnuté ✓</div>' : '<button class="btn wide big" data-act="cChClaim">Vyzdvihnúť odmeny</button>');
      box.className = '';
      box.innerHTML = '<div class="o-hero"><h3>🏆 FUT Champions – víkend</h3><p class="muted small">10 zápasov proti tímom živých hráčov počas víkendu. Čím viac výhier, tým lepšie odmeny.</p></div>' + main + '<h4>Odmeny</h4>' + rew;
    } else if (tab === 'league') {
      const ls = await Cloud.rpc('my_leagues');
      box.className = '';
      if (UI._league) {
        const L = (ls || []).find(x => x.id === UI._league);
        if (L) {
          const t = await Cloud.rpc('league_table', { p_id: L.id });
          box.innerHTML = '<div class="row between"><button class="btn sm ghost" data-act="cLgBack">‹ Ligy</button><span class="muted small">Kód: <b class="lg-code">' + L.code + '</b> <button class="btn sm ghost" data-act="cLgShare" data-c="' + L.code + '" data-n="' + U.esc(L.name) + '">Zdieľať</button></span></div>' +
            '<h3>' + U.esc(L.name) + '</h3><p class="muted small">Proti každému hráčovi môžeš hrať raz týždenne. Výhra 3 body, remíza 1.</p>' +
            '<div class="lg-t"><div class="lg-h"><span>#</span><span>Hráč</span><span>Z</span><span>V</span><span>R</span><span>P</span><span>Skóre</span><span>B</span><span></span></div>' +
            (t || []).map((r, i) => '<div class="lg-r ' + (r.me ? 'me' : '') + '"><span>' + (i + 1) + '</span><span><b>' + U.esc(r.nickname || '?') + '</b><small>OVR ' + (r.ovr || '?') + '</small></span><span>' + r.pl + '</span><span>' + r.w + '</span><span>' + r.d + '</span><span>' + r.l + '</span><span>' + r.gf + ':' + r.ga + '</span><span><b>' + r.pts + '</b></span><span>' + (r.me ? '' : r.played_wk ? '<small class="muted">✓</small>' : '<button class="btn sm" data-act="cLgPlay" data-id="' + r.id + '" data-n="' + U.esc(r.nickname || '') + '">Hrať</button>') + '</span></div>').join('') + '</div>' +
            '<button class="btn sm ghost" data-act="cLgLeave" data-id="' + L.id + '">Opustiť ligu</button>';
          return;
        }
        UI._league = null;
      }
      box.innerHTML = '<div class="o-hero"><h3>👥 Súkromné ligy</h3><p class="muted small">Založ ligu, pošli kamarátom kód a hrajte o prvé miesto v tabuľke. Až 16 hráčov.</p></div>' +
        '<div class="row gap"><input class="inp" id="lg-n" placeholder="Názov ligy" maxlength="24"><button class="btn" data-act="cLgNew">Založiť</button></div>' +
        '<div class="row gap" style="margin-top:8px"><input class="inp" id="lg-c" placeholder="Kód ligy (6 znakov)" maxlength="6" style="text-transform:uppercase"><button class="btn ghost" data-act="cLgJoin">Pridať sa</button></div>' +
        '<h4>Moje ligy</h4>' + ((ls || []).map(l => '<div class="irow" data-act="cLgOpen" data-id="' + l.id + '"><div class="ir-main"><div class="ir-n">' + U.esc(l.name) + '</div><div class="muted small">' + l.members + ' hráčov · kód ' + l.code + (l.owner ? ' · zakladateľ' : '') + '</div></div><span class="chev">›</span></div>').join('') || '<p class="muted small">Zatiaľ nie si v žiadnej lige.</p>');
    }
  } catch (e) { box.innerHTML = '<p class="muted">Bez spojenia so serverom. Skús znova.</p>'; }
};
/* týždenná odmena online Divízií (lokálne, raz za týždeň podľa najvyššej divízie) */
Comp.orankWeekly = function (me) {
  const wk = Comp.wk(); const o = S.st.orankWk = S.st.orankWk || { wk, best: me.div, played: 0 };
  if (o.wk !== wk) {
    if (o.played > 0) { const got = S.grant(C.DIVISIONS[Math.min(o.best, 10)].rew, 'Online Divízie'); UI.toast('Týždenné odmeny online Divízií: ' + got.join(', '), 'ok'); }
    S.st.orankWk = { wk, best: me.div, played: 0 }; S.notify();
  } else { o.best = Math.max(o.best, me.div); }
};
(function () { /* počítadlo odohraných pre týždennú odmenu */
  const orig = Modes.finish;
  Modes.finish = function () { const m = S.st.match; const out = orig.apply(this, arguments); try { if (out && m && m.online && m.online.comp === 'orank' && S.st.orankWk) S.st.orankWk.played++; } catch (e) {} return out; };
})();

A.cOrank = async function () {
  let list; try { list = await Cloud.rpc('orank_opps'); } catch (e) { return UI.toast('Bez spojenia.', 'err'); }
  if (!list || !list.length) return UI.toast('Zatiaľ nie sú iní hráči s tímom. Pozvi kamarátov!', 'err');
  UI._cOpps = list;
  UI.modal('<h3>Vyber súpera</h3><p class="muted small">Tímy hráčov blízko tvojej divízie.</p>' + list.map((p, i) => '<div class="irow" data-act="cOrankGo" data-i="' + i + '"><div class="ir-main"><div class="ir-n">' + U.esc(p.nickname) + (p.online ? ' <span class="tag ok">online</span>' : '') + '</div><div class="muted small">' + Comp.divName(p.div) + ' · OVR ' + (p.ovr || '?') + '</div></div><span class="chev">›</span></div>').join(''), { cls: 'sm' });
};
A.cOrankGo = d => { const p = UI._cOpps[+d.i]; UI.closeAll(); Comp.play({ id: p.id, nickname: p.nickname }, 'orank'); };
A.cChJoin = async function () { try { const r = await Cloud.rpc('champs_join', { p_wk: Comp.wk() }); if (!r.ok) return UI.toast(r.msg, 'err'); UI.toast('Si v Champions! Veľa šťastia.', 'ok'); UI.refresh(); } catch (e) { UI.toast('Bez spojenia.', 'err'); } };
A.cChPlay = async function () {
  let list; try { list = await Cloud.rpc('orank_opps'); } catch (e) { return UI.toast('Bez spojenia.', 'err'); }
  if (!list || !list.length) return UI.toast('Nie sú súperi.', 'err');
  Comp.play({ id: list[0].id, nickname: list[0].nickname }, 'champs');
};
A.cChClaim = async function () {
  try {
    const r = await Cloud.rpc('champs_claim', { p_wk: Comp.wk() });
    if (!r.ok) return UI.toast('Odmeny už boli vyzdvihnuté.', 'err');
    const rew = Comp.CHAMPS_REW.find(([w]) => r.wins >= w)[1];
    const got = S.grant(rew, 'FUT Champions'); S.notify(); Snd.coin(); UI.toast('Champions: ' + got.join(', '), 'ok'); UI.refresh();
  } catch (e) { UI.toast('Bez spojenia.', 'err'); }
};
A.cLgNew = async function () {
  const n = (U.$('#lg-n').value || '').trim(); if (n.length < 2) return UI.toast('Napíš názov ligy.', 'err');
  try { const r = await Cloud.rpc('league_create', { p_name: n }); if (!r.ok) return UI.toast(r.msg, 'err'); UI._league = r.id; UI.toast('Liga založená. Kód: ' + r.code, 'ok'); UI.refresh(); } catch (e) { UI.toast('Bez spojenia.', 'err'); }
};
A.cLgJoin = async function () {
  const c = (U.$('#lg-c').value || '').trim(); if (c.length !== 6) return UI.toast('Kód má 6 znakov.', 'err');
  try { const r = await Cloud.rpc('league_join', { p_code: c }); if (!r.ok) return UI.toast(r.msg, 'err'); UI._league = r.id; UI.toast('Si v lige ' + r.name + '!', 'ok'); UI.refresh(); } catch (e) { UI.toast('Bez spojenia.', 'err'); }
};
A.cLgOpen = d => { UI._league = d.id; UI.refresh(); };
A.cLgBack = () => { UI._league = null; UI.refresh(); };
A.cLgPlay = d => Comp.play({ id: d.id, nickname: d.n }, 'league:' + UI._league);
A.cLgLeave = d => UI.confirm('Opustiť ligu?', 'Tvoje zápasy v tabuľke ostanú.', 'Opustiť', async () => { try { await Cloud.rpc('league_leave', { p_id: d.id }); UI._league = null; UI.refresh(); } catch (e) {} });
A.cLgShare = async function (d) {
  const txt = 'Pridaj sa do mojej ligy „' + d.n + '“ vo Football 27! Kód: ' + d.c + ' – ' + location.origin + location.pathname;
  try { if (navigator.share) await navigator.share({ text: txt }); else { await navigator.clipboard.writeText(txt); UI.toast('Skopírované.', 'ok'); } } catch (e) {}
};

/* dlaždica v Hrať */
(function () {
  const orig = UI.screens.play;
  UI.screens.play = function () {
    const html = orig.apply(this, arguments);
    const tile = '<div class="mode-tile comp-tile" data-act="go" data-r="comp"><div class="mt-ico">🏆</div><div><h4>Súťaže <span class="tag live">NOVÉ</span></h4><span class="muted small">Online Divízie · Champions · Ligy · Turnaj</span></div><span class="chev">›</span></div>';
    return html.replace('<div class="pad">', '<div class="pad">' + tile);
  };
})();
