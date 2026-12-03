/* =====================================================================
   Football 27 – ONLINE ZÁPASY (v1.5)
   Priatelia, zápas naživo (rovnaká simulácia na oboch telefónoch),
   zápas proti uloženému tímu, rýchly zápas, Rivali, týždenný rebríček.
   ===================================================================== */
'use strict';
const Online = { skew: 0, friends: null, invSeen: {}, _loop: null };
C.ONLINE_HALF_MS = 90000; C.ONLINE_HT_MS = 30000; C.ONLINE_PAUSE_MS = 30000; C.ONLINE_PAUSES = 2;
C.ONLINE_REW = { live: { W: 1500, D: 700, L: 300 }, async: { W: 600, D: 300, L: 150 } };
C.WEEKLY_REW = [[1, { coins: 100000, pack: 'u_icon88' }], [3, { coins: 60000, pack: 'u_2x86' }], [10, { coins: 30000, pack: 'u_5x84' }], [50, { coins: 12000, pack: 'u_rare' }], [1e9, { coins: 4000 }]];

/* ---------- čas servera ---------- */
Online.now = () => Date.now() + Online.skew;
Online.syncTime = async function () {
  try { const t0 = Date.now(); const s = await Cloud.rpc('server_now'); const t1 = Date.now(); Online.skew = Date.parse(s) - (t0 + t1) / 2; } catch (e) {}
};
Online.local = iso => Date.parse(iso) - Online.skew;

/* ---------- môj tím (snímka) ---------- */
Online.team = function () {
  const t = Sim.userTeam();
  const sq = S.squad();
  const bench = (sq.bench || []).filter(u => u && S.item(u)).map(u => S.item(u).k);
  const cards = t.keys.map(k => (k ? Cards.get(k) : null));
  return { name: S.st.name, club: S.st.name, f: t.f, keys: t.keys, tac: t.tac || 'bal', bench, ovr: Chem.rating(cards.filter(Boolean)), nick: Cloud.profile && Cloud.profile.nickname };
};
Online.pushTeam = function () {
  if (!Cloud.logged() || !S.st || !S.st.started) return;
  const t = Online.team();
  if (!t.keys.filter(Boolean).length) return;
  const sig = JSON.stringify(t);
  if (sig === Online._lastTeam) return;
  Online._lastTeam = sig;
  Cloud.rpc('set_team', { p_team: t, p_ovr: t.ovr }).catch(() => { Online._lastTeam = null; });
};
Online.ready = () => Cloud.logged() && Cloud.profile && Cloud.profile.nickname;

/* ---------- kanonický výpočet zápasu naživo ---------- */
Online.asTeam = t => ({ name: t.nick || t.name, club: t.club || t.name, f: t.f, keys: t.keys.slice(), tac: t.tac || 'bal', ai: false, style: 'none', subbed: true });
Sim._halfOrig = Sim.halfMs; Sim._durOrig = Sim.dur;
Sim.halfMs = m => (m.online && m.online.kind === 'live' ? C.ONLINE_HALF_MS : Sim._halfOrig(m));
Sim.dur = m => (m.online && m.online.kind === 'live' ? 2 * C.ONLINE_HALF_MS + C.ONLINE_HT_MS : Sim._durOrig(m));
(function () {
  const orig = Sim._clockOrig;
  Sim._clockOrig = function (m, now) {
    if (!(m.online && m.online.kind === 'live')) return orig(m, now);
    const save = C.HT_MS; C.HT_MS = C.ONLINE_HT_MS;
    try { return orig(m, now); } finally { C.HT_MS = save; }
  };
})();
Online.compute = function (row, actions) {
  const H = Online.asTeam(row.home_team), Aw = Online.asTeam(row.away_team);
  let res = Sim.play(H, Aw, row.seed, {});
  const start = Date.parse(row.start_at);
  const pauses = actions.filter(a => a.kind === 'pause').map(a => ({ at: Date.parse(a.at), by: a.by, id: a.id })).sort((a, b) => a.at - b.at);
  const subsUsed = { home: 0, away: 0 }, benchUsed = { home: [], away: [] };
  let shift = 0;
  pauses.forEach((p, i) => {
    const m0 = { online: { kind: 'live' }, startAt: start + shift, res, rush: false };
    const clk = Sim._clockOrig(m0, p.at);
    p.min = clk.phase === 'ht' ? 'Polčas' : clk.min;
    shift += C.ONLINE_PAUSE_MS;
    if (clk.phase === 'ft') return;
    const ch = actions.filter(a => a.kind !== 'pause' && Date.parse(a.at) >= p.at - 500 && Date.parse(a.at) < p.at + C.ONLINE_PAUSE_MS + 1500 && (i === pauses.length - 1 || Date.parse(a.at) < pauses[i + 1].at));
    if (!ch.length) return;
    const info = [];
    for (const a of ch) {
      const side = a.by === row.home ? 'home' : 'away', T = side === 'home' ? H : Aw, t = side === 'home' ? 0 : 1;
      if (a.kind === 'tac' && C.TACTICS[a.data.tac]) { T.tac = a.data.tac; info.push({ t, type: 'tac', txt: T.name + ': taktika ' + C.TACTICS[a.data.tac].n + '.' }); }
      if (a.kind === 'sub' && subsUsed[side] < C.MAX_SUBS) {
        const tm = side === 'home' ? row.home_team : row.away_team;
        const i2 = +a.data.i, inK = a.data.inK;
        if (!T.keys[i2] || !(tm.bench || []).includes(inK) || benchUsed[side].includes(inK) || !Cards.get(inK)) continue;
        const outN = (Cards.get(T.keys[i2]) || { n: '?' }).n;
        T.keys[i2] = inK; subsUsed[side]++; benchUsed[side].push(inK);
        info.push({ t, type: 'sub', txt: T.name + ': ' + Cards.get(inK).n + ' za ' + outN + '.' });
      }
    }
    if (!info.length) return;
    const vis = Sim._visOrig(m0, p.at);
    const from = clk.phase === 'ht' ? { h: 1, mv: 999 } : { h: clk.h, mv: Math.floor(clk.mv) };
    const mm = Math.max(1, Math.floor(clk.mv)), hh = clk.h > 1 ? 2 : 1;
    const prev = vis.concat(info.map(x => Object.assign({ m: clk.phase === 'ht' ? 45 : mm, h: clk.phase === 'ht' ? 1 : hh }, x)));
    const poss = res.poss;
    res = Sim.play(Object.assign({}, H, { keys: H.keys.slice() }), Object.assign({}, Aw, { keys: Aw.keys.slice() }), row.seed + '#' + i, { st: res.st, prev, from });
    res.poss = poss;
  });
  return { res, H, A: Aw, pauses, start, subsUsed, benchUsed };
};
Online.mirror = function (res) {
  const sw = a => (Array.isArray(a) ? [a[1], a[0]] : a);
  const r = Object.assign({}, res);
  r.events = res.events.map(e => Object.assign({}, e, { t: e.t === 0 ? 1 : e.t === 1 ? 0 : e.t, sc: e.sc ? [e.sc[1], e.sc[0]] : e.sc }));
  ['score', 'shots', 'onT', 'big', 'xg', 'pl', 'ratings', 'poss', 'chem', 'str'].forEach(k => { if (res[k]) r[k] = sw(res[k]); });
  r.SH = res.SA; r.SA = res.SH; r.motm = Object.assign({}, res.motm, { t: 1 - res.motm.t }); r.outPos = []; r.missing = 0;
  return r;
};
/* z dát servera poskladá lokálny zápas (z môjho pohľadu) */
Online.apply = function () {
  const m = S.st.match; if (!m || !m.online || m.online.kind !== 'live' || !Online._row) return;
  const row = Online._row, acts = Online._acts || [];
  const sig = acts.length + ':' + (acts.length ? acts[acts.length - 1].id : 0);
  if (sig !== Online._sig || !Online._calc) { Online._calc = Online.compute(row, acts); Online._sig = sig; }
  const c = Online._calc, home = m.online.side === 'home';
  const now = Online.now();
  let shift = 0, paused = null;
  for (const p of c.pauses) { if (p.at + C.ONLINE_PAUSE_MS <= now) shift += C.ONLINE_PAUSE_MS; else if (p.at <= now) paused = p; }
  m.res = home ? c.res : Online.mirror(c.res);
  const me = home ? c.H : c.A, op = home ? c.A : c.H;
  m.home = Object.assign(m.home, { keys: me.keys.slice(), tac: me.tac, f: me.f });
  m.away = Object.assign(m.away, { keys: op.keys.slice(), tac: op.tac, f: op.f });
  m.startAt = c.start + shift - Online.skew;
  if (paused) { m.pausedAt = paused.at - Online.skew; m.online.pause = paused; } else { delete m.pausedAt; m.online.pause = null; }
  m.online.myPauses = c.pauses.filter(p => p.by === Cloud.uid()).length;
  m.online.subsLeft = C.MAX_SUBS - c.subsUsed[m.online.side];
  m.online.benchUsed = c.benchUsed[m.online.side];
};
Online.poll = async function () {
  const m = S.st && S.st.match;
  if (!m || !m.online || m.online.kind !== 'live' || m.applied) { clearInterval(Online._loop); Online._loop = null; return; }
  try {
    if (!Online._row || Online._row.id !== m.online.id) { const r = await Cloud.fetch('/rest/v1/matches?select=*&id=eq.' + m.online.id); Online._row = r && r[0]; Online._acts = []; Online._calc = null; }
    const last = (Online._acts || []).length ? Online._acts[Online._acts.length - 1].id : 0;
    const na = await Cloud.fetch('/rest/v1/match_actions?select=id,by,kind,data,at&match_id=eq.' + m.online.id + '&id=gt.' + last + '&order=id');
    if (na && na.length) {
      Online._acts = (Online._acts || []).concat(na);
      for (const a of na) if (a.kind === 'pause' && a.by !== Cloud.uid()) { Snd.whistle(); UI.toast('⏸ Súper si dal pauzu (30 s).'); }
    }
  } catch (e) { /* výpadok – skúsi znova */ }
  Online.apply();
  const pm = U.$('.pause-m');
  if (m.pausedAt && !pm) UI.pausePanel(); else if (m.pausedAt && pm) Online.pausePanel(); else if (!m.pausedAt && pm) UI.closeAll();
};
Online.startLoop = function () {
  clearInterval(Online._loop);
  Online._loop = setInterval(Online.poll, 1500);
  Online.poll();
};

/* ---------- pauza v online zápase ---------- */
(function () {
  const origPause = A.matchPause, origPanel = UI.pausePanel;
  A.matchPause = async function () {
    const m = S.st.match;
    if (!(m && m.online && m.online.kind === 'live')) return origPause.apply(this, arguments);
    if (m.pausedAt) return Online.pausePanel();
    if ((m.online.myPauses || 0) >= C.ONLINE_PAUSES) return UI.toast('Už si využil obe pauzy.', 'err');
    try {
      const r = await Cloud.rpc('match_action', { p_id: m.online.id, p_kind: 'pause', p_data: {} });
      if (!r.ok) return UI.toast(r.msg, 'err');
      Online.poll();
    } catch (e) { UI.toast('Bez spojenia – pauza sa nepodarila.', 'err'); }
  };
  UI.pausePanel = function () {
    const m = S.st.match;
    if (m && m.online && m.online.kind === 'live') return Online.pausePanel();
    return origPanel.apply(this, arguments);
  };
})();
Online.pausePanel = function () {
  const m = S.st.match; if (!m || !m.pausedAt) return;
  const p = m.online.pause;
  const left = Math.max(0, Math.ceil((m.pausedAt + C.ONLINE_PAUSE_MS - Date.now()) / 1000));
  const slots = C.FORMATIONS[m.home.f].map(s => s[0]);
  const myTeam = m.online.side === 'home' ? Online._row.home_team : Online._row.away_team;
  const bench = (myTeam.bench || []).filter(k => !(m.online.benchUsed || []).includes(k) && Cards.get(k));
  const tab = UI._pTab || 'subs';
  let body = '';
  if (tab === 'subs') {
    body = '<p class="muted small">Striedania: <b>' + m.online.subsLeft + '/' + C.MAX_SUBS + '</b>' + (UI._subPick != null ? ' · vyber hráča z lavičky' : ' · ťukni na hráča, ktorého chceš vystriedať') + '</p><div class="sub-list">' +
      m.home.keys.map((k, i) => { if (!k) return ''; const c = Cards.get(k); return '<div class="sub-row ' + (UI._subPick === i ? 'sel' : '') + '" ' + (m.online.subsLeft ? 'data-act="oSubPick" data-i="' + i + '"' : '') + '><span class="sub-pos">' + C.posSk(slots[i]) + '</span><span class="sub-n">' + U.esc(c.n) + '</span><span class="sub-ovr">' + c.r + '</span></div>'; }).join('') + '</div>' +
      (UI._subPick != null ? '<h4>Lavička</h4><div class="sub-list">' + (bench.map(k => { const c = Cards.get(k); return '<div class="sub-row" data-act="oSubDo" data-k="' + U.esc(k) + '"><span class="sub-pos">' + C.posSk(c.pos) + '</span><span class="sub-n">' + U.esc(c.n) + '</span><span class="sub-ovr">' + c.r + '</span></div>'; }).join('') || '<p class="muted small">Lavička je prázdna.</p>') + '</div>' : '');
  } else {
    body = '<div class="tac-pick">' + Object.entries(C.TACTICS).map(([k, t]) => '<button class="btn ' + ((m.home.tac || 'bal') === k ? '' : 'ghost') + '" data-act="oTac" data-k="' + k + '">' + t.n + '</button>').join('') + '</div><p class="muted small">Zmena platí od konca pauzy.</p>';
  }
  const html = '<div class="pause-h"><h3>⏸ Pauza · ' + left + ' s</h3><span class="muted">' + (p && p.by === Cloud.uid() ? 'tvoja pauza' : 'pauza súpera') + '</span></div>' +
    '<p class="muted small">Zápas sa obom zastavil. Po 30 sekundách sa hrá ďalej automaticky.</p><div class="tabs">' +
    [['subs', 'Striedania'], ['tac', 'Taktika']].map(([k, n]) => '<button class="' + (k === tab ? 'on' : '') + '" data-act="oPauseTab" data-t="' + k + '">' + n + '</button>').join('') + '</div>' + body;
  const box = U.$('.modal.pause-m .modal-in');
  if (box) box.innerHTML = html; else UI.modal(html, { cls: 'sm pause-m', locked: true });
};
A.oPauseTab = d => { UI._pTab = d.t; UI._subPick = null; Online.pausePanel(); };
A.oSubPick = d => { UI._subPick = +d.i; Online.pausePanel(); };
A.oSubDo = async function (d) {
  const m = S.st.match; const i = UI._subPick; if (i == null) return;
  UI._subPick = null;
  try { const r = await Cloud.rpc('match_action', { p_id: m.online.id, p_kind: 'sub', p_data: { i, inK: d.k } }); if (!r.ok) UI.toast(r.msg, 'err'); else UI.toast('Striedanie potvrdené.', 'ok'); }
  catch (e) { UI.toast('Bez spojenia.', 'err'); }
  Online.poll();
};
A.oTac = async function (d) {
  const m = S.st.match;
  try { const r = await Cloud.rpc('match_action', { p_id: m.online.id, p_kind: 'tac', p_data: { tac: d.k } }); if (!r.ok) UI.toast(r.msg, 'err'); else UI.toast('Taktika: ' + C.TACTICS[d.k].n, 'ok'); }
  catch (e) { UI.toast('Bez spojenia.', 'err'); }
  Online.poll();
};

/* ---------- štart zápasov ---------- */
Online.begin = async function (row) {
  await Online.syncTime();
  const side = row.home === Cloud.uid() ? 'home' : 'away';
  const me = side === 'home' ? row.home_team : row.away_team, op = side === 'home' ? row.away_team : row.home_team;
  Online._row = row; Online._acts = []; Online._calc = null; Online._sig = null;
  S.st.match = {
    mode: 'online', ctx: {}, rush: false, seed: row.seed, applied: false, subs: [], tacLog: [],
    online: { kind: 'live', id: row.id, side, oppNick: op.nick || op.name, oppId: side === 'home' ? row.away : row.home },
    home: { name: me.nick || me.name, club: me.club || me.name, f: me.f, keys: me.keys.slice(), tac: me.tac, user: true, bench: [] },
    away: { name: op.nick || op.name, club: op.club || op.name, f: op.f, keys: op.keys.slice(), tac: op.tac, ai: false, style: null },
    startAt: Online.local(row.start_at), res: null
  };
  Online.apply();
  S.save();
  const wait = Online.local(row.start_at) - Date.now();
  UI.closeAll();
  if (wait > 400) {
    UI.modal('<div class="center"><h3>⚔ ' + U.esc(S.st.match.home.name) + ' vs ' + U.esc(S.st.match.away.name) + '</h3><p class="muted">Zápas naživo začína o</p><div class="big-cd" id="o-cd">' + Math.ceil(wait / 1000) + '</div></div>', { cls: 'sm', locked: true });
    const t = setInterval(() => { const l = Online.local(row.start_at) - Date.now(); const el = U.$('#o-cd'); if (el) el.textContent = Math.max(0, Math.ceil(l / 1000)); if (l <= 0) { clearInterval(t); UI.closeAll(); UI.showMatch(); Online.startLoop(); } }, 250);
  } else { UI.showMatch(); Online.startLoop(); }
};
Online.challenge = async function (opp) {
  if (!Online.ready()) return Online.needAccount();
  if (S.st.match && !S.st.match.applied) return UI.toast('Najprv dohraj rozohratý zápas.', 'err');
  const team = Online.team();
  if (team.keys.filter(Boolean).length < 11) return UI.toast('Doplň si zostavu na 11 hráčov.', 'err');
  Online.pushTeam();
  let id;
  try { id = await Cloud.rpc('create_live', { p_to: opp.id, p_team: team }); } catch (e) { return UI.toast('Nepodarilo sa poslať výzvu.', 'err'); }
  Online._waitId = id;
  UI.modal('<div class="center"><h3>Výzva odoslaná</h3><p>Čakám, kým <b>' + U.esc(opp.nickname) + '</b> prijme zápas naživo…</p><div class="spin"></div><p class="muted small" id="o-wait">60 s</p><button class="btn ghost wide" data-act="oCancel">Zrušiť</button></div>', { cls: 'sm', locked: true });
  const t0 = Date.now();
  clearInterval(Online._waitT);
  Online._waitT = setInterval(async () => {
    if (Online._waitId !== id) return clearInterval(Online._waitT);
    const el = U.$('#o-wait'); if (el) el.textContent = Math.max(0, 60 - Math.floor((Date.now() - t0) / 1000)) + ' s';
    let row; try { row = (await Cloud.fetch('/rest/v1/matches?select=*&id=eq.' + id))[0]; } catch (e) { return; }
    if (!row) return;
    if (row.status === 'playing') { clearInterval(Online._waitT); Online._waitId = null; Online.begin(row); }
    else if (['declined', 'expired', 'cancelled'].includes(row.status) || Date.now() - t0 > 62000) {
      clearInterval(Online._waitT); Online._waitId = null; UI.closeAll();
      UI.confirm(row.status === 'declined' ? 'Súper odmietol' : 'Súper neodpovedal', 'Chceš si zahrať proti jeho uloženému tímu? (bez čakania, 2 × 30 s)', 'Hrať proti tímu', () => Online.async(opp));
    }
  }, 2000);
};
A.oCancel = function () { const id = Online._waitId; Online._waitId = null; clearInterval(Online._waitT); if (id) Cloud.rpc('cancel_live', { p_id: id }).catch(() => {}); UI.closeAll(); };
Online.async = async function (opp) {
  if (!Online.ready()) return Online.needAccount();
  if (S.st.match && !S.st.match.applied) return UI.toast('Najprv dohraj rozohratý zápas.', 'err');
  let t; try { t = await Cloud.rpc('get_team', { p_id: opp.id }); } catch (e) { return UI.toast('Bez spojenia.', 'err'); }
  if (!t || !t.team || !t.team.keys) return UI.toast('Tento hráč ešte nemá uložený tím.', 'err');
  const o = { name: t.nickname, club: t.team.club || t.nickname, f: t.team.f, keys: t.team.keys.map(k => (k && Cards.get(k) ? k : null)), tac: t.team.tac, ai: false, style: 'none', boost: 0 };
  const r = Modes.start('online', o, {});
  if (!r.ok) return UI.toast(r.msg, 'err');
  S.st.match.online = { kind: 'async', oppId: opp.id, oppNick: t.nickname, oppTeam: t.team };
  S.save(); UI.closeAll(); UI.showMatch();
};
Online.quick = async function () {
  if (!Online.ready()) return Online.needAccount();
  let list; try { list = await Cloud.rpc('quick_candidates'); } catch (e) { return UI.toast('Bez spojenia.', 'err'); }
  if (!list || !list.length) return UI.toast('Zatiaľ nie sú iní hráči s tímom – skús neskôr alebo pozvi kamaráta.', 'err');
  const on = list.filter(x => x.online);
  if (on.length) Online.challenge(on[0]); else Online.async(list[0]);
};
Online.needAccount = function () {
  if (!Cloud.logged()) UI.confirm('Online potrebuje účet', 'Prihlás sa cez Google – zápasy, priatelia a rebríček sú viazané na účet.', 'Prihlásiť', () => Cloud.login());
  else A.cloudNick();
};

/* ---------- pozvánky (kontrola každých 8 s) ---------- */
Online.checkInvites = async function () {
  if (!Online.ready() || document.hidden || (S.st && S.st.match && !S.st.match.applied) || U.$('.inv-m')) return;
  let inv; try { inv = await Cloud.rpc('my_invites'); } catch (e) { return; }
  const i = (inv || []).find(x => !Online.invSeen[x.id]); if (!i) return;
  Online.invSeen[i.id] = 1;
  Snd.whistle(); U.vibrate(120);
  Online._inv = i;
  UI.modal('<div class="center inv-m"><div class="inv-ico">⚔</div><h3>' + U.esc(i.nickname) + ' ťa vyzýva!</h3><p class="muted">Zápas naživo · tím OVR ' + (i.ovr || '?') + ' · 2 × 1,5 min</p><div class="row gap"><button class="btn ghost" data-act="oDecline">Odmietnuť</button><button class="btn" data-act="oAccept">Prijať</button></div></div>', { cls: 'sm inv-m' });
};
A.oAccept = async function () {
  const i = Online._inv; if (!i) return;
  const team = Online.team();
  if (team.keys.filter(Boolean).length < 11) { UI.closeAll(); return UI.toast('Doplň si zostavu na 11 hráčov.', 'err'); }
  if (S.st.match && !S.st.match.applied) { UI.closeAll(); return UI.toast('Najprv dohraj rozohratý zápas.', 'err'); }
  try {
    const r = await Cloud.rpc('respond_live', { p_id: i.id, p_accept: true, p_team: team });
    if (!r.ok) { UI.closeAll(); return UI.toast(r.msg, 'err'); }
    const row = (await Cloud.fetch('/rest/v1/matches?select=*&id=eq.' + i.id))[0];
    Online.begin(row);
  } catch (e) { UI.closeAll(); UI.toast('Bez spojenia.', 'err'); }
};
A.oDecline = function () { const i = Online._inv; UI.closeAll(); if (i) Cloud.rpc('respond_live', { p_id: i.id, p_accept: false, p_team: {} }).catch(() => {}); };

/* ---------- koniec zápasu: odmeny + výsledok na server ---------- */
(function () {
  const orig = Modes.finish;
  Modes.finish = function () {
    const m = S.st.match;
    const out = orig.apply(this, arguments);
    if (!out || !m || m.mode !== 'online' || !m.online) return out;
    const R = C.ONLINE_REW[m.online.kind === 'live' ? 'live' : 'async'][out.result];
    out.rew = out.rew.concat(S.grant({ coins: R }));
    S.addXp(out.result === 'W' ? 90 : 50); out.coins = R; out.xp = out.result === 'W' ? 90 : 50;
    const sc = m.res.score;
    if (m.online.kind === 'live') {
      const canon = m.online.side === 'home' ? sc : [sc[1], sc[0]];
      Cloud.rpc('finish_match', { p_id: m.online.id, p_score: canon }).catch(() => {});
      out.notes.push('Online zápas proti ' + m.online.oppNick + ' – započítaný do rebríčka.');
    } else {
      Cloud.rpc('create_async', { p_opp: m.online.oppId, p_score: sc, p_team: Online.team(), p_opp_team: m.online.oppTeam }).catch(() => {});
      out.notes.push('Výsledok poslaný hráčovi ' + m.online.oppNick + ' (do Rivali).');
    }
    S.save();
    return out;
  };
  const origShow = UI.showMatch;
  UI.showMatch = function () {
    origShow.apply(this, arguments);
    const m = S.st.match;
    if (m && m.mode === 'online') {
      const el = U.$('.mt-mode'); if (el) el.innerHTML = (m.online.kind === 'live' ? '🟢 Naživo vs ' : 'Proti tímu ') + U.esc(m.online.oppNick) + ' <button class="mt-rules" data-act="oRules">📜</button>';
      const ff = U.$('#mt-ff'); if (ff && m.online.kind === 'live') ff.remove();
      if (m.online.kind === 'live') Online.startLoop();
    }
  };
  const origClose = A.matchClose;
  A.matchClose = function () { const m = S.st.match; const sh = m && m.mode === 'online' ? { m: JSON.parse(JSON.stringify({ score: m.res.score, home: m.home.name, away: m.away.name, kind: m.online.kind })) } : null; origClose.apply(this, arguments); if (sh) UI._lastOnline = sh.m; };
})();

/* ---------- pravidlá ---------- */
A.oRules = function () {
  UI.modal('<h3>📜 Pravidlá online</h3><ul class="list rules">' +
    '<li><b>Zápas naživo:</b> 2 × 1,5 minúty, prestávka 30 sekúnd. Obaja vidíte ten istý zápas v rovnakom čase.</li>' +
    '<li><b>Pauza:</b> každý hráč má <b>2 pauzy po 30 s</b>. Zápas sa zastaví obom. Pauza sa nedá skončiť skôr – po 30 s sa hrá ďalej.</li>' +
    '<li><b>Striedania:</b> max. 5 za zápas, len počas pauzy (aj súperovej). Taktiku meníš tiež len v pauze.</li>' +
    '<li><b>Odpojenie:</b> zápas beží ďalej a výsledok platí. Po návrate sa naň automaticky pripojíš.</li>' +
    '<li><b>Rebríček:</b> body len za zápasy naživo – výhra 3, remíza 1. Týždeň začína v pondelok. Admin a testeri sa nepočítajú.</li>' +
    '<li><b>Zápas proti tímu:</b> keď je kamarát offline, hráš proti jeho poslednej zostave (2 × 30 s). Do rebríčka sa neráta, do Rivali áno.</li>' +
    '<li><b>Fair play:</b> prezývky bez vulgarizmov. Podvádzanie = zmazanie účtu.</li></ul><button class="btn wide" data-act="mclose">Rozumiem</button>', { cls: 'sm' });
};

/* ---------- obrazovka ONLINE ---------- */
UI.titles.online = 'Online'; UI.tabOf.online = 'play';
UI.screens.online = function (tab) {
  tab = tab || UI._oTab || 'play'; UI._oTab = tab;
  const tabs = [['play', 'Hrať'], ['friends', 'Priatelia'], ['rivals', 'Rivali'], ['lb', 'Rebríček']];
  const bar = '<div class="tabs">' + tabs.map(([k, n]) => '<button class="' + (k === tab ? 'on' : '') + '" data-act="go" data-r="online" data-a="' + k + '">' + n + '</button>').join('') + '</div>';
  if (!Online.ready()) return bar + '<div class="pad"><div class="acc-hero"><div class="acc-ico">🌐</div><h3>Online zápasy</h3><p class="muted">' + (Cloud.logged() ? 'Nastav si prezývku – podľa nej ťa nájdu kamaráti.' : 'Prihlás sa cez Google a hraj naživo proti kamarátom, zbieraj body v týždennom rebríčku.') + '</p></div><button class="btn wide" data-act="oNeedAcc">' + (Cloud.logged() ? 'Nastaviť prezývku' : 'Prihlásiť sa') + '</button><button class="btn wide ghost" data-act="oRules">📜 Pravidlá</button></div>';
  Online.pushTeam();
  let body = '';
  if (tab === 'play') {
    body = '<div class="o-hero"><h3>⚔ Rýchly online zápas</h3><p class="muted small">Nájdeme súpera, ktorý je práve online. Ak nikto nie je, zahráš si proti tímu iného hráča.</p><button class="btn wide big" data-act="oQuick">Hľadať súpera</button></div>' +
      '<div class="o-row"><button class="btn ghost" data-act="go" data-r="online" data-a="friends">👥 Vyzvať kamaráta</button><button class="btn ghost" data-act="oRules">📜 Pravidlá</button></div>' +
      '<div class="note small">Naživo: 2 × 1,5 min · 2 pauzy po 30 s · body do rebríčka · výhra ' + U.fmt(C.ONLINE_REW.live.W) + ' mincí</div>';
  } else if (tab === 'friends') {
    body = '<div class="row gap"><input class="inp" id="o-q" placeholder="Prezývka kamaráta…" maxlength="16"><button class="btn" data-act="oSearch">Hľadať</button></div><div id="o-sres"></div><h4>Priatelia</h4><div id="o-fr" class="muted">Načítavam…</div>';
    UI.after = Online.loadFriends;
  } else if (tab === 'rivals') {
    body = '<div id="o-rv" class="muted">Načítavam…</div>'; UI.after = Online.loadRivals;
  } else if (tab === 'lb') {
    body = '<div id="o-lb" class="muted">Načítavam…</div>'; UI.after = Online.loadLb;
  }
  return bar + '<div class="pad">' + body + '</div>';
};
A.oNeedAcc = () => Online.needAccount();
A.oQuick = () => Online.quick();
A.oSearch = async function () {
  const q = (U.$('#o-q').value || '').trim(); if (q.length < 2) return UI.toast('Napíš aspoň 2 znaky.', 'err');
  const box = U.$('#o-sres'); box.innerHTML = '<p class="muted small">Hľadám…</p>';
  try {
    const r = await Cloud.rpc('search_players', { p_q: q });
    box.innerHTML = (r || []).map(p => '<div class="fr-row"><span class="dot ' + (p.online ? 'on' : '') + '"></span><b>' + U.esc(p.nickname) + '</b><span class="muted small">OVR ' + (p.ovr || '?') + '</span><button class="btn sm" data-act="oAdd" data-id="' + p.id + '">+ Pridať</button></div>').join('') || '<p class="muted small">Nikto s takou prezývkou.</p>';
  } catch (e) { box.innerHTML = '<p class="muted small">Bez spojenia.</p>'; }
};
A.oAdd = async function (d) {
  try { const r = await Cloud.rpc('friend_request', { p_id: d.id }); UI.toast(r === 'accepted' ? 'Ste priatelia! ✓' : r === 'sent' ? 'Žiadosť odoslaná.' : r === 'pending' ? 'Žiadosť už čaká.' : 'Už ste priatelia.', 'ok'); Online.loadFriends(); }
  catch (e) { UI.toast('Nepodarilo sa.', 'err'); }
};
Online.loadFriends = async function () {
  const el = U.$('#o-fr'); if (!el) return;
  try {
    const r = await Cloud.rpc('my_friends'); Online.friends = r || [];
    el.classList.remove('muted');
    el.innerHTML = Online.friends.map(f => {
      if (f.status === 'pending') return '<div class="fr-row"><span class="dot"></span><b>' + U.esc(f.nickname || '?') + '</b>' + (f.incoming ? '<span class="muted small">chce byť tvoj priateľ</span><button class="btn sm" data-act="oResp" data-r="' + f.req + '" data-v="1">Prijať</button><button class="btn sm ghost" data-act="oResp" data-r="' + f.req + '" data-v="0">✕</button>' : '<span class="muted small">čaká na prijatie</span>') + '</div>';
      return '<div class="fr-row"><span class="dot ' + (f.online ? 'on' : '') + '"></span><b>' + U.esc(f.nickname || '?') + '</b><span class="muted small">OVR ' + (f.ovr || '?') + '</span>' +
        (f.online ? '<button class="btn sm" data-act="oChal" data-id="' + f.id + '" data-n="' + U.esc(f.nickname) + '">⚔ Naživo</button>' : '') + '<button class="btn sm ghost" data-act="oAsync" data-id="' + f.id + '" data-n="' + U.esc(f.nickname) + '">Proti tímu</button></div>';
    }).join('') || '<p class="muted small">Zatiaľ nemáš priateľov. Nájdi kamaráta podľa prezývky hore.</p>';
  } catch (e) { el.textContent = 'Bez spojenia.'; }
};
A.oResp = async function (d) { try { await Cloud.rpc('friend_respond', { p_req: +d.r, p_accept: d.v === '1' }); Online.loadFriends(); } catch (e) {} };
A.oChal = d => Online.challenge({ id: d.id, nickname: d.n });
A.oAsync = d => Online.async({ id: d.id, nickname: d.n });
Online.loadRivals = async function () {
  const el = U.$('#o-rv'); if (!el) return;
  try {
    const r = await Cloud.rpc('my_matches', { p_limit: 100 }) || [];
    if (!r.length) { el.innerHTML = '<p class="muted small">Zatiaľ žiadne online zápasy. Vyzvi kamaráta!</p>'; return; }
    const g = {};
    for (const x of r) { const k = x.opp; g[k] = g[k] || { n: x.opp_nick, w: 0, d: 0, l: 0, gf: 0, ga: 0, list: [] }; const o = g[k]; o.gf += x.gf; o.ga += x.ga; if (x.gf > x.ga) o.w++; else if (x.gf === x.ga) o.d++; else o.l++; o.list.push(x); }
    Online._rv = g;
    el.classList.remove('muted');
    el.innerHTML = Object.entries(g).map(([id, o]) => '<div class="rv-card" data-act="oRv" data-id="' + id + '"><div class="rv-top"><b>' + U.esc(o.n || '?') + '</b><span class="muted small">' + o.list.length + ' zápasov</span></div><div class="rv-rec"><span class="w">' + o.w + ' V</span><span class="d">' + o.d + ' R</span><span class="l">' + o.l + ' P</span><span class="muted small">skóre ' + o.gf + ':' + o.ga + '</span></div></div>').join('');
  } catch (e) { el.textContent = 'Bez spojenia.'; }
};
A.oRv = function (d) {
  const o = Online._rv && Online._rv[d.id]; if (!o) return;
  UI.modal('<h3>Rivali: ' + U.esc(o.n) + '</h3><div class="rv-rec big"><span class="w">' + o.w + ' výhier</span><span class="d">' + o.d + ' remíz</span><span class="l">' + o.l + ' prehier</span></div><div class="rv-list">' +
    o.list.map(x => '<div class="rv-m ' + (x.gf > x.ga ? 'w' : x.gf === x.ga ? 'd' : 'l') + '"><span>' + new Date(x.at).toLocaleDateString('sk-SK') + '</span><span class="muted small">' + (x.mode === 'live' ? 'naživo' : 'proti tímu') + '</span><b>' + x.gf + ' : ' + x.ga + '</b></div>').join('') + '</div>' +
    '<div class="row gap"><button class="btn" data-act="oAsync" data-id="' + d.id + '" data-n="' + U.esc(o.n) + '">Hrať znova</button><button class="btn ghost" data-act="oShareRv" data-id="' + d.id + '">📤 Zdieľať</button></div>', { cls: 'sm' });
};
Online.loadLb = async function () {
  const el = U.$('#o-lb'); if (!el) return;
  try {
    const r = await Cloud.rpc('leaderboard');
    const row = x => '<tr class="' + (x.me ? 'me' : '') + '"><td>' + x.rk + '.</td><td>' + U.esc(x.nick || '?') + '</td><td>' + x.w + '/' + x.d + '/' + x.l + '</td><td><b>' + x.pts + '</b></td></tr>';
    el.classList.remove('muted');
    el.innerHTML = '<div class="note small">Týždeň končí za <b data-cd="' + Date.parse(r.ends) + '">' + U.time(Date.parse(r.ends) - Date.now()) + '</b> · body len za zápasy naživo (V 3, R 1)</div>' +
      (r.me ? '<div class="lb-me">Tvoje miesto: <b>' + r.me.rk + '.</b> z ' + r.n + ' · ' + r.me.pts + ' bodov</div>' : (Cloud.isFree() ? '<p class="muted small">Ako ' + Cloud.role() + ' sa do rebríčka nepočítaš.</p>' : '<p class="muted small">Odohraj zápas naživo a objavíš sa v rebríčku.</p>')) +
      (r.top.length ? '<table class="kv lb"><tr><th>#</th><th>Hráč</th><th>V/R/P</th><th>Body</th></tr>' + r.top.map(row).join('') + '</table>' : '<p class="muted small">Tento týždeň ešte nikto nehral naživo.</p>') +
      '<h4>Odmeny na konci týždňa</h4><table class="kv small"><tr><td>1. miesto</td><td>100 000 mincí + Ikona 88+</td></tr><tr><td>2.–3.</td><td>60 000 + 2× 86+</td></tr><tr><td>4.–10.</td><td>30 000 + 5× 84+</td></tr><tr><td>11.–50.</td><td>12 000 + vzácny balíček</td></tr><tr><td>Ostatní</td><td>4 000 mincí</td></tr></table>';
  } catch (e) { el.textContent = 'Bez spojenia.'; }
};
Online.claimWeekly = async function () {
  if (!Online.ready() || Online._claimed) return; Online._claimed = true;
  let r; try { r = await Cloud.rpc('claim_weekly'); } catch (e) { Online._claimed = false; return; }
  if (!r || !r.rk) return;
  const rew = C.WEEKLY_REW.find(([lim]) => r.rk <= lim)[1];
  const got = S.grant(rew, 'Týždenný rebríček'); S.notify(); UI.updateHeader();
  UI.modal('<div class="center"><div class="inv-ico">🏆</div><h3>Týždenný rebríček</h3><p>Minulý týždeň si skončil na <b>' + r.rk + '. mieste</b> (' + r.pts + ' bodov).</p><p>Odmena: <b>' + U.esc(got.join(', ')) + '</b></p><button class="btn wide" data-act="mclose">Super!</button></div>', { cls: 'sm' });
};

/* ---------- zdieľanie výsledku (obrázok) ---------- */
Online.shareImg = async function (title, line1, line2) {
  const c = document.createElement('canvas'); c.width = 1080; c.height = 1350;
  const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 1080, 1350); g.addColorStop(0, '#07131f'); g.addColorStop(1, '#0c3a3a'); x.fillStyle = g; x.fillRect(0, 0, 1080, 1350);
  x.fillStyle = '#3ef0b4'; x.font = 'italic 900 110px "Barlow Condensed", Arial'; x.textAlign = 'center'; x.fillText('FOOTBALL 27', 540, 200);
  x.fillStyle = '#ffffff'; x.font = '800 70px "Barlow Condensed", Arial'; x.fillText(title, 540, 420);
  x.font = '900 230px "Barlow Condensed", Arial'; x.fillText(line1, 540, 720);
  x.fillStyle = '#8fa6b6'; x.font = '600 56px Barlow, Arial'; x.fillText(line2, 540, 860);
  x.fillStyle = '#2cc6ff'; x.font = '700 50px Barlow, Arial'; x.fillText('luma214.github.io/Futbal27', 540, 1220);
  const blob = await new Promise(r => c.toBlob(r, 'image/png'));
  const file = new File([blob], 'Football27_vysledok.png', { type: 'image/png' });
  try { if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file] }); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = file.name; a.click();
};
A.oShareRv = function (d) { const o = Online._rv[d.id]; Online.shareImg('Rivali: ' + (Cloud.profile.nickname || '') + ' vs ' + o.n, o.w + ' – ' + o.d + ' – ' + o.l, 'výhry – remízy – prehry · skóre ' + o.gf + ':' + o.ga); };
(function () {
  const origEnd = UI.matchEnd;
  UI.matchEnd = function () {
    origEnd.apply(this, arguments);
    const m = S.st.match;
    if (m && m.mode === 'online') {
      const box = U.$('#mt-end .mt-res'); const btn = box && box.querySelector('[data-act="matchClose"]');
      if (btn) btn.insertAdjacentHTML('beforebegin', '<button class="btn wide ghost" data-act="oShareRes">📤 Zdieľať výsledok</button>');
    }
  };
})();
A.oShareRes = function () { const m = S.st.match; if (!m) return; Online.shareImg(m.home.name + ' vs ' + m.away.name, m.res.score[0] + ' : ' + m.res.score[1], m.online.kind === 'live' ? 'Online zápas naživo' : 'Zápas proti tímu'); };

/* ---------- dlaždica v menu Hrať ---------- */
(function () {
  const orig = UI.screens.play;
  UI.screens.play = function () {
    const html = orig.apply(this, arguments);
    const tile = '<div class="mode-tile online-tile" data-act="go" data-r="online"><div class="mt-ico">🌐</div><div><h4>Online <span class="tag live">NOVÉ</span></h4><span class="muted small">Naživo proti kamarátom · rebríček</span></div><span class="chev">›</span></div>';
    return html.replace('<div class="pad">', '<div class="pad">' + tile);
  };
})();

/* ---------- štart ---------- */
setInterval(Online.checkInvites, 8000);
setTimeout(() => { Online.checkInvites(); Online.pushTeam(); Online.claimWeekly(); }, 6000);
setInterval(() => { if (Online.ready() && !document.hidden) Online.pushTeam(); }, 120000);
setTimeout(() => { const m = S.st && S.st.match; if (m && m.mode === 'online' && m.online && m.online.kind === 'live' && !m.applied) Online.startLoop(); }, 7000);
