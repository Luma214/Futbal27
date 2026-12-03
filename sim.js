/* Football 27 – simulácia zápasov a herné režimy */
'use strict';

const Sim = {};

/* ---------- najlepšia jedenástka ---------- */
Sim.bestXI = function (pool, slots, getCard, idKey) {
  const used = new Set();
  const xi = new Array(slots.length).fill(null);
  const order = slots.map((p, i) => i).sort((a, b) => {
    const sa = (DB.byPos[slots[a]] || []).length, sb = (DB.byPos[slots[b]] || []).length;
    return (slots[a] === 'GK' ? -1 : 0) - (slots[b] === 'GK' ? -1 : 0) || sa - sb;
  });
  const sorted = pool.slice().sort((a, b) => getCard(b).r - getCard(a).r);
  for (const i of order) {
    const cand = sorted.find(x => !used.has(x[idKey]) && Cards.inPos(getCard(x), slots[i]));
    if (cand) { xi[i] = cand[idKey]; used.add(cand[idKey]); }
  }
  for (let i = 0; i < xi.length; i++) {
    if (xi[i]) continue;
    const cand = sorted.find(x => !used.has(x[idKey]) && (slots[i] === 'GK') === (getCard(x).pos === 'GK'));
    if (cand) { xi[i] = cand[idKey]; used.add(cand[idKey]); }
  }
  /* vylepšenie chémie – lokálne výmeny */
  const byId = new Map(pool.map(x => [x[idKey], x]));
  const score = arr => { const cards = arr.map(id => (id ? getCard(byId.get(id)) : null)); const ch = Chem.calc(cards, slots); return cards.reduce((a, c) => a + (c ? c.r : 0), 0) + ch.total * 1.6; };
  let cur = score(xi);
  for (let pass = 0; pass < 2; pass++) {
    for (let i = 0; i < xi.length; i++) {
      const cands = sorted.filter(x => !used.has(x[idKey]) && Cards.inPos(getCard(x), slots[i])).slice(0, 25);
      for (const cnd of cands) {
        const old = xi[i];
        xi[i] = cnd[idKey];
        const s = score(xi);
        if (s > cur + 0.01) { cur = s; used.delete(old); used.add(cnd[idKey]); } else xi[i] = old;
      }
    }
  }
  return { xi, score: cur };
};

/* ---------- tímy súpera ---------- */
Sim.clubTeam = function (ci, boost) {
  const club = DB.clubs[ci];
  const players = DB.list.filter(c => c.ci === ci);
  const f = U.pick(U.rng('cf' + ci), ['4-3-3', '4-2-3-1', '4-4-2', '4-3-3 (4)', '3-5-2', '4-1-2-1-2 (2)']);
  const slots = C.FORMATIONS[f].map(s => s[0]);
  const best = Sim.bestXI(players.map(c => ({ k: c.k, c })), slots, x => x.c, 'k');
  return { name: club.n, short: U.clubAbbr(club.n), club: club.n, f, keys: best.xi, boost: boost || 0 };
};
Sim.randomTeam = function (rating, seed, name) {
  const r = U.rng(seed);
  const f = U.pick(r, ['4-3-3', '4-2-3-1', '4-4-2', '4-3-3 (2)', '4-1-2-1-2 (2)', '3-4-3', '4-2-2-2', '5-2-1-2']);
  const slots = C.FORMATIONS[f].map(s => s[0]);
  const keys = slots.map(pos => {
    const target = rating + U.ri(r, -3, 3);
    const pool = (DB.byPos[pos] || []).filter(c => c.pos === pos && Math.abs(c.r - target) <= 2);
    let c = pool.length ? pool[Math.floor(r() * pool.length)] : null;
    if (rating >= 88 && r() < 0.25) {
      const sp = Promo.available().map(Cards.get).filter(x => x && x.pos === pos && Math.abs(x.r - target) <= 3);
      if (sp.length) c = sp[Math.floor(r() * sp.length)];
    }
    if (!c) c = (DB.byPos[pos] || []).slice().sort((a, b) => Math.abs(a.r - target) - Math.abs(b.r - target))[0];
    return c.k;
  });
  const nm = name || U.pick(r, C.AI_CLUB_NAMES);
  return { name: nm, short: U.clubAbbr(nm), club: nm, f, keys, boost: 0, ai: true };
};
Sim.userTeam = function (sq) {
  sq = sq || S.squad();
  const sc = S.squadCards(sq);
  return { name: S.st.name, short: U.clubAbbr(S.st.name), club: S.st.name, f: sq.f, uids: sq.xi.slice(), keys: sq.xi.map(u => (u ? S.item(u).k : null)), cards: sc.cards, tac: sq.tac || 'bal', user: true };
};

/* ---------- sila tímu ---------- */
Sim.strength = function (team) {
  const slots = (team.slots || C.FORMATIONS[team.f].map(s => s[0]));
  const cards = team.cards || team.keys.map(k => (k ? Cards.get(k) : null));
  const chem = Chem.calc(cards, slots);
  if (team.ai) { chem.per = chem.per.map(x => Math.max(x, 2)); chem.inPos = chem.inPos.map(() => true); }
  let A = 0, Aw = 0, M = 0, Mw = 0, D = 0, Dw = 0, G = 50;
  const roles = { att: [0.75, 0.25, 0], mid: [0.3, 0.6, 0.25], def: [0.05, 0.2, 0.8] };
  cards.forEach((c, i) => {
    if (!c) return;
    let f = c.f.slice();
    if (typeof Roles !== 'undefined') { const rb = Roles.bonus(c, slots[i]); if (rb) f = f.map(v => Math.min(99, v + rb)); }
    const cs = c.cs && C.CHEM_STYLES[c.cs];
    if (cs) f = f.map((v, j) => Math.min(99, v + Math.round(cs.b[j] * chem.per[i] / 3)));
    const mult = [0.86, 0.93, 0.98, 1.0][chem.per[i]] * (chem.inPos[i] ? 1 : 0.88);
    const slot = slots[i];
    if (slot === 'GK') { G = (c.pos === 'GK' ? (f[0] + f[1] + f[3] + f[5]) / 4 : 30) * mult; return; }
    let line = C.POS_LINE[slot];
    let w = roles[line];
    if (slot === 'CDM') w = [0.1, 0.5, 0.5];
    if (slot === 'CAM') w = [0.55, 0.45, 0.05];
    const av = (f[1] * 0.4 + f[0] * 0.25 + f[3] * 0.35) * mult, mv = (f[2] * 0.5 + f[3] * 0.3 + f[5] * 0.2) * mult, dv = (f[4] * 0.6 + f[5] * 0.25 + f[0] * 0.15) * mult;
    A += av * w[0]; Aw += w[0]; M += mv * w[1]; Mw += w[1]; D += dv * w[2]; Dw += w[2];
  });
  const b = team.boost || 0;
  let s = { A: (Aw ? A / Aw : 40) + b, M: (Mw ? M / Mw : 40) + b, D: (Dw ? D / Dw : 40) + b, G: G + b, chem: chem.total, tr: Chem.rating(cards) + b };
  if (team.tac === 'att') { s.A += 2; s.D -= 2.5; } else if (team.tac === 'def') { s.A -= 2.5; s.D += 2; }
  /* chýbajúci hráči */
  const missing = cards.filter(x => !x).length;
  if (missing) { s.A -= missing * 4; s.M -= missing * 4; s.D -= missing * 4; }
  return s;
};

/* ---------- simulácia zápasu ---------- */
const TXT = {
  goal: ['GÓÓÓL! {P} otvára účet!', 'GÓL! {P} to posiela pod brvno!', 'GÓL! {P} zakončuje chladnokrvne!', 'GÓL! Parádna strela – {P}!', 'GÓL! {P} sa presadil hlavou!', 'GÓL! {P} premieňa sám pred bránkarom!', 'GÓL! {P} z hranice šestnástky!'],
  assist: ['Prihrávka: {A}.', 'Asistencia od {A}.', 'Skvelá prihrávka – {A}.'],
  miss: ['{P} pálil vedľa.', 'Strela {P} tesne nad.', '{P} trafil žrď!', 'Šanca pre {P}, ale mimo.'],
  save: ['Skvelý zákrok brankára po strele {P}!', '{P} skúšal, brankár je na mieste.', 'Brankár vyráža pokus {P}.'],
  yellow: ['Žltá karta pre {P}.', '{P} vidí žltú kartu.'],
  red: ['ČERVENÁ! {P} ide predčasne pod sprchy.']
};
Sim.play = function (home, away, seed, opts) {
  opts = opts || {};
  const r = U.rng(seed);
  const SH = Sim.strength(home), SA = Sim.strength(away);
  const hCards = home.cards || home.keys.map(k => (k ? Cards.get(k) : null));
  const aCards = away.cards || away.keys.map(k => (k ? Cards.get(k) : null));
  const hSlots = home.slots || C.FORMATIONS[home.f].map(s => s[0]);
  const aSlots = away.slots || C.FORMATIONS[away.f].map(s => s[0]);
  const len = opts.rush ? 30 : 90;
  const st1 = U.ri(r, 1, 3), st2 = U.ri(r, 2, 5);
  const events = [];
  const score = [0, 0], shots = [0, 0], onT = [0, 0];
  const pl = [hCards.map(() => ({ g: 0, a: 0, y: 0, red: 0 })), aCards.map(() => ({ g: 0, a: 0, y: 0, red: 0 }))];
  const posH = Math.pow(SH.M, 3) / (Math.pow(SH.M, 3) + Math.pow(SA.M, 3));
  const chanceRate = opts.rush ? 0.2 : 0.105;
  const pickPlayer = (cards, slots, kind, exclude) => {
    const idx = cards.map((c, i) => i).filter(i => cards[i] && i !== exclude && slots[i] !== 'GK');
    return U.weighted(r, idx, i => {
      const c = cards[i], line = C.POS_LINE[slots[i]];
      if (kind === 'goal') return (line === 'att' ? 6 : slots[i] === 'CAM' ? 4 : line === 'mid' ? 1.6 : 0.5) * Math.pow(c.f[1] / 70, 4);
      if (kind === 'assist') return (line === 'mid' ? 4 : line === 'att' ? 3 : 1) * Math.pow(c.f[2] / 70, 3);
      return 1;
    });
  };
  const minutes = [];
  const half = len / 2;
  for (let m = 1; m <= half + st1; m++) minutes.push([m, 1]);
  for (let m = half + 1; m <= len + st2; m++) minutes.push([m, 2]);
  for (const [m, h] of minutes) {
    if (r() < chanceRate) {
      const pHome = U.clamp(posH * 0.6 + (SH.A / (SH.A + SA.A)) * 0.4, 0.15, 0.85);
      const t = r() < pHome ? 0 : 1;
      const att = t ? SA : SH, def = t ? SH : SA;
      const cards = t ? aCards : hCards, slots = t ? aSlots : hSlots;
      const q = att.A - (def.D * 0.65 + def.G * 0.35);
      let pGoal = U.clamp(0.27 + q * 0.017, 0.07, 0.62);
      /* strop: po 5 góloch sa skóruje ťažšie, viac ako 7 gólov v zápase nepadne */
      const tot = score[0] + score[1];
      if (tot >= 7) pGoal = 0; else if (tot >= 5) pGoal *= 0.5;
      const si = pickPlayer(cards, slots, 'goal');
      if (si === undefined) continue;
      const P = cards[si].n;
      shots[t]++;
      if (r() < pGoal) {
        onT[t]++; score[t]++; pl[t][si].g++;
        let A = null, ai = null;
        if (r() < 0.78) { ai = pickPlayer(cards, slots, 'assist', si); if (ai !== undefined) { pl[t][ai].a++; A = cards[ai].n; } }
        events.push({ m, h, t, type: 'goal', si, ai, txt: U.pick(r, TXT.goal).replace('{P}', P) + (A ? ' ' + U.pick(r, TXT.assist).replace('{A}', A) : ''), sc: score.slice() });
      } else if (r() < 0.5) { onT[t]++; events.push({ m, h, t, type: 'save', txt: U.pick(r, TXT.save).replace('{P}', P) }); }
      else events.push({ m, h, t, type: 'miss', txt: U.pick(r, TXT.miss).replace('{P}', P) });
    }
    if (r() < 0.013) {
      const t = r() < 0.5 ? 0 : 1; const cards = t ? aCards : hCards, slots = t ? aSlots : hSlots;
      const i = pickPlayer(cards, slots, 'card');
      if (i !== undefined) {
        pl[t][i].y++;
        if (pl[t][i].y >= 2 || r() < 0.04) { pl[t][i].red = 1; events.push({ m, h, t, type: 'red', txt: U.pick(r, TXT.red).replace('{P}', cards[i].n) }); if (t) { SA.A -= 3; SA.D -= 3; } else { SH.A -= 3; SH.D -= 3; } }
        else events.push({ m, h, t, type: 'yellow', txt: U.pick(r, TXT.yellow).replace('{P}', cards[i].n) });
      }
    }
  }
  /* hodnotenia hráčov */
  const rate = (t, cards, slots) => cards.map((c, i) => {
    if (!c) return 0;
    const my = score[t], op = score[1 - t];
    let v = 6.2 + (c.r - 78) * 0.03 + pl[t][i].g * 1.0 + pl[t][i].a * 0.6 + (my > op ? 0.45 : my < op ? -0.35 : 0) + (r() - 0.5) * 0.9;
    if ((C.POS_LINE[slots[i]] === 'def' || slots[i] === 'GK') && op === 0) v += 0.7;
    if (slots[i] === 'GK') v -= op * 0.25;
    if (pl[t][i].red) v -= 1.5;
    return Math.round(U.clamp(v, 4, 10) * 10) / 10;
  });
  const ratings = [rate(0, hCards, hSlots), rate(1, aCards, aSlots)];
  const poss = Math.round(U.clamp(posH * 100 + (r() - 0.5) * 8, 25, 75));
  let motm = { t: 0, i: 0, v: 0 };
  ratings.forEach((rs, t) => rs.forEach((v, i) => { if (v > motm.v) motm = { t, i, v }; }));
  return { score, shots, onT, poss: [poss, 100 - poss], events, pl, ratings, motm, st: [st1, st2], len, SH, SA };
};

/* ---------- priebeh zápasu v reálnom čase ---------- */
Sim.dur = m => (m.rush ? 2 * 20000 + C.HT_MS : 2 * C.HALF_MS + C.HT_MS);
Sim.halfMs = m => (m.rush ? 20000 : C.HALF_MS);
Sim.clock = function (m, now) {
  const el = (now || Date.now()) - m.startAt;
  const H = Sim.halfMs(m), len = m.res.len, half = len / 2;
  if (el < H) return { phase: 1, min: Math.floor((el / H) * (half + m.res.st[0])) + 1 > half ? half + '+' + (Math.floor((el / H) * (half + m.res.st[0])) + 1 - half) : String(Math.floor((el / H) * (half + m.res.st[0])) + 1), mv: (el / H) * (half + m.res.st[0]), h: 1 };
  if (el < H + C.HT_MS) return { phase: 'ht', min: 'Polčas', mv: half + m.res.st[0], h: 1.5 };
  const e2 = el - H - C.HT_MS;
  if (e2 < H) { const mm = half + (e2 / H) * (half + m.res.st[1]); const disp = Math.floor(mm) + 1; return { phase: 2, min: disp > len ? len + '+' + (disp - len) : String(disp), mv: mm, h: 2 }; }
  return { phase: 'ft', min: 'Koniec', mv: len + 99, h: 3 };
};
Sim.visibleEvents = function (m, now) {
  const c = Sim.clock(m, now);
  return m.res.events.filter(e => (e.h === 1 ? (c.h > 1 || e.m <= c.mv) : (c.h === 3 || (c.h === 2 && e.m <= c.mv))));
};

/* =====================================================================
   REŽIMY
   ===================================================================== */
const Modes = {};
Modes.start = function (mode, opp, ctx) {
  const sq = S.squad();
  let home;
  if (mode === 'draft') home = Modes.draftTeam();
  else if (mode === 'rush') home = Modes.rushTeam();
  else home = Sim.userTeam(sq);
  if (!home.keys.filter(Boolean).length) return { ok: false, msg: 'Tvoj tím je prázdny.' };
  const seed = Date.now() + ':' + mode;
  if (mode === 'rush') opp.slots = opp.slots || ['GK', 'CB', 'CM', 'ST', 'ST'];
  const res = Sim.play(home, opp, seed, { rush: mode === 'rush' });
  if (mode === 'draft' && res.score[0] === res.score[1]) {
    /* vyraďovací zápas – penalty */
    const r = U.rng(seed + 'pen');
    let a = 0, b = 0;
    for (let i = 0; i < 5; i++) { if (r() < 0.76) a++; if (r() < 0.74) b++; }
    while (a === b) { if (r() < 0.75) a++; if (r() < 0.75) b++; }
    res.pens = [a, b];
  }
  S.st.match = {
    mode, ctx: ctx || {}, startAt: Date.now(), rush: mode === 'rush',
    home: { name: home.name, club: home.club, f: home.f, keys: home.keys, uids: home.uids || null, slots: home.slots || null, tac: home.tac || 'bal', user: !!home.user, bench: (home.user && S.squad().bench || []).filter(u => u && S.item(u)) },
    away: { name: opp.name, club: opp.club, f: opp.f, keys: opp.keys, slots: opp.slots || null, boost: opp.boost || 0, ai: !!opp.ai, style: res.style || opp.style || null },
    seed, res, applied: false, subs: [], tacLog: []
  };
  S.save();
  return { ok: true };
};
Modes.finish = function () {
  const m = S.st.match;
  if (!m || m.applied || m.pausedAt) return null;
  if (Date.now() < m.startAt + Sim.dur(m)) return null;
  m.applied = true;
  const [gf, ga] = m.res.score;
  const result = gf > ga ? 'W' : gf === ga ? 'D' : 'L';
  const out = { result, gf, ga, rew: [], notes: [] };
  const st = S.st.stats;
  st.matches++; st.gf += gf; st.ga += ga;
  if (result === 'W') st.wins++; else if (result === 'D') st.draws++; else st.losses++;
  /* ciele */
  if (m.mode !== 'friendly') {
    Obj.ev('match', 1);
    if (result === 'W') Obj.ev('win', 1);
    if (gf) Obj.ev('goal', gf);
    if (ga === 0) Obj.ev('cleansheet', 1);
    m.res.events.filter(e => e.type === 'goal' && e.t === 0).forEach(e => {
      const c = Cards.get(m.home.keys[e.si]);
      if (c) { Obj.ev('goal_league', 1, { league: c.league }); Obj.ev('goal_nation', 1, { nat: c.nat }); }
      if (e.ai != null) { const a = Cards.get(m.home.keys[e.ai]); if (a) Obj.ev('assist_league', 1, { league: a.league }); }
    });
  }
  /* evolúcie */
  if (m.home.uids) {
    m.home.uids.forEach((u, i) => {
      if (!u || !S.item(u)) return;
      const evs = [['played', 1]];
      if (m.res.pl[0][i].g) evs.push(['goal', m.res.pl[0][i].g]);
      if (m.res.pl[0][i].a) evs.push(['assist', m.res.pl[0][i].a]);
      if (result === 'W') evs.push(['win', 1]);
      const slot = C.FORMATIONS[m.home.f][i][0];
      if (ga === 0 && (C.POS_LINE[slot] === 'def' || slot === 'GK')) evs.push(['cleansheet', 1]);
      for (const [e, n] of evs) { const r = Evo.progress(u, e, n); if (r && r.lvlUp) out.notes.push('Evolúcia: ' + r.n + (r.done ? ' – dokončená!' : ' – nová úroveň!')); }
    });
  }
  const R = (c, xp) => { c = Math.round(c * (C.MATCH_COIN_MULT || 1) / 10) * 10; out.rew = out.rew.concat(S.grant({ coins: c })); S.addXp(xp); out.coins = c; out.xp = xp; };
  if (m.mode === 'sb') {
    const d = C.SB_DIFF[m.ctx.diff];
    const pts = Math.round(d.w * (result === 'W' ? 1 : result === 'D' ? 0.45 : 0.15) + Math.max(0, gf - ga) * 12);
    S.st.sb.pts += pts; S.st.sb.played++;
    out.notes.push('+' + pts + ' bodov Squad Battles');
    R((result === 'W' ? 400 : result === 'D' ? 220 : 120) + m.ctx.diff * 90, result === 'W' ? 70 : 40);
    Obj.ev('sb_match', 1);
  } else if (m.mode === 'rivals') {
    const rv = S.st.rivals; rv.played++;
    const D = C.DIVISIONS[rv.div];
    if (result === 'W') { rv.pts++; rv.wins++; Obj.ev('rivals_win', 1); if (rv.div >= 5) { S.st.champs.quals++; } }
    else if (result === 'L') rv.pts = Math.max(0, rv.pts - 1);
    if (rv.pts >= D.need && rv.div < C.DIVISIONS.length - 1) { rv.div++; rv.pts = 0; out.notes.push('POSTUP! Si v ' + C.DIVISIONS[rv.div].n + '.'); }
    rv.best = Math.max(rv.best, rv.div);
    R(result === 'W' ? 700 + rv.div * 60 : result === 'D' ? 400 : 200, result === 'W' ? 90 : 50);
    Obj.ev('rivals_match', 1);
  } else if (m.mode === 'champsq') {
    const q = S.st.champs.q; q.played++; if (result === 'W') q.wins++;
    if (q.wins >= 4) { S.st.champs.fin = { played: 0, wins: 0, until: Promo.cycleEnd() }; S.st.champs.q = null; out.notes.push('Kvalifikovaný do finále Champions!'); }
    else if (q.played - q.wins > 1) { S.st.champs.q = null; out.notes.push('Kvalifikácia neúspešná. Skús to znova.'); }
    R(result === 'W' ? 900 : 300, 80);
  } else if (m.mode === 'champs') {
    const f = S.st.champs.fin; f.played++; if (result === 'W') f.wins++;
    R(result === 'W' ? 1200 : 400, 100);
    if (f.played >= 15) out.notes = out.notes.concat(Modes.champsRewards());
  } else if (m.mode === 'draft') {
    const d = S.st.draft;
    const won = result === 'W' || (result === 'D' && m.res.pens && m.res.pens[0] > m.res.pens[1]);
    if (won) d.wins++;
    if (!won) { d.stage = 'done'; }
    else if (d.wins >= 4) d.stage = 'done';
    Obj.ev('draft_match', 1);
    R(won ? 500 : 200, 70);
    if (d.stage === 'done') { const rew = C.DRAFT_REWARDS[d.wins]; out.rew = out.rew.concat(S.grant(rew, 'Draft')); out.notes.push('Draft skončil: ' + d.wins + ' výhier.'); }
  } else if (m.mode === 'rush') {
    const rr = C.RUSH_REWARDS[result === 'W' ? 'win' : result === 'D' ? 'draw' : 'loss'];
    S.st.rush.pts += rr.pts;
    R(rr.coins, rr.xp);
    for (const [need, rew] of C.RUSH_MILESTONES) if (S.st.rush.pts >= need && !S.st.rush.claimed[need]) { S.st.rush.claimed[need] = 1; out.rew = out.rew.concat(S.grant(rew, 'Rush')); out.notes.push('Míľnik Rush ' + need + ' bodov!'); }
    Obj.ev('rush_match', 1);
  } else if (m.mode === 'friendly') {
    S.addXp(15);
  }
  S.save();
  return out;
};
/* týždenné odmeny (24 h cyklus) */
Modes.cycleCheck = function () {
  const cy = Promo.cycle(); const msgs = [];
  const rv = S.st.rivals;
  if (rv.cycle !== cy) {
    if (rv.played > 0) { const D = C.DIVISIONS[rv.best]; msgs.push('Odmeny Divízií (' + D.n + '): ' + S.grant(D.rew, 'Divízie').join(', ')); }
    rv.cycle = cy; rv.played = 0; rv.wins = 0; rv.best = rv.div;
  }
  const sb = S.st.sb;
  if (sb.cycle !== cy) {
    if (sb.played > 0) { const T = C.SB_TIERS.find(t => sb.pts >= t.pts); if (T) msgs.push('Odmeny Squad Battles (' + T.n + '): ' + S.grant(T.rew, 'Squad Battles').join(', ')); }
    sb.cycle = cy; sb.pts = 0; sb.played = 0;
  }
  const f = S.st.champs.fin;
  if (f && Date.now() > f.until) msgs.push.apply(msgs, Modes.champsRewards());
  if (S.st.rush.cycle !== cy) { S.st.rush = { pts: 0, cycle: cy, claimed: {}, squad: S.st.rush.squad }; }
  return msgs;
};
Modes.champsRewards = function () {
  const f = S.st.champs.fin;
  if (!f) return [];
  const rew = C.CHAMPS_REWARDS.find(x => f.wins >= x[0])[1];
  const got = S.grant(rew, 'Champions');
  S.st.champs.fin = null;
  return ['Odmeny Champions (' + f.wins + ' výhier): ' + got.join(', ')];
};

/* ---------- Squad Battles súperi ---------- */
Modes.sbOpponents = function () {
  const p = Promo.period();
  const r = U.rng('sbop' + p);
  const clubs = U.shuffle(r, DB.topClubs.slice(0, 120)).slice(0, 4);
  const out = clubs.map(c => Sim.clubTeam(c.ci, 0));
  /* tím týždňa ako súper */
  const totw = Promo.totw(p);
  out.push({ name: 'Tím týždňa', short: 'TOTW', club: 'Tím týždňa', f: '4-3-3', keys: Sim.bestXI(totw.map(k => ({ k, c: Cards.get(k) })), C.FORMATIONS['4-3-3'].map(s => s[0]), x => x.c, 'k').xi, boost: 0, totw: true });
  return out;
};

/* ---------- Draft ---------- */
Modes.draftNew = function (payWith) {
  if (S.st.draft && S.st.draft.stage !== 'done') return { ok: false, msg: 'Draft už prebieha.' };
  if (payWith !== 'token') {
    const cost = payWith === 'fp' ? { fp: C.DRAFT_COST.fp } : { c: C.DRAFT_COST.c };
    if (!S.spend(cost)) return { ok: false, msg: 'Nemáš dosť ' + (payWith === 'fp' ? 'FC Pointov.' : 'mincí.') };
  }
  const seed = 'dr' + Date.now();
  const r = U.rng(seed);
  const capt = [];
  const pool = DB.list.filter(c => c.r >= 86).concat(Promo.available().map(Cards.get).filter(c => c && c.r >= 88));
  while (capt.length < 5) { const c = pool[Math.floor(r() * pool.length)]; if (!capt.includes(c.k)) capt.push(c.k); }
  S.st.draft = { stage: 'captain', seed, opts: capt, f: null, xi: new Array(11).fill(null), bench: [], slot: -1, wins: 0, fopts: U.shuffle(r, C.FORMATION_KEYS).slice(0, 5) };
  return { ok: true };
};
Modes.draftOptions = function (slotPos, n, seed) {
  const r = U.rng(seed);
  const d = S.st.draft;
  const used = new Set(d.xi.concat(d.bench).filter(Boolean).map(k => Cards.get(k).id));
  const pool = (DB.byPos[slotPos] || DB.list).filter(c => c.r >= 77 && !used.has(c.id));
  const sp = Promo.available().map(Cards.get).filter(c => c && Cards.inPos(c, slotPos) && !used.has(c.id));
  const out = [];
  let guard = 0;
  while (out.length < n && guard++ < 300) {
    let c;
    if (r() < 0.16 && sp.length) c = sp[Math.floor(r() * sp.length)];
    else if (r() < 0.04) c = U.pick(r, DB.icons.filter(x => Cards.inPos(x, slotPos))) || null;
    else c = U.weighted(r, [pool[Math.floor(r() * pool.length)], pool[Math.floor(r() * pool.length)]], x => Math.exp((x.r - 80) * 0.08));
    if (c && !out.includes(c.k)) out.push(c.k);
  }
  return out;
};
Modes.draftPick = function (key) {
  const d = S.st.draft;
  if (d.stage === 'captain') { d.captain = key; d.stage = 'formation'; d.opts = d.fopts; return; }
  if (d.stage === 'formation') {
    d.f = key; d.stage = 'pick';
    /* kapitán ide na svoju pozíciu */
    const slots = C.FORMATIONS[d.f].map(s => s[0]);
    const cap = Cards.get(d.captain);
    let idx = slots.findIndex(p => Cards.inPos(cap, p));
    if (idx < 0) idx = slots.findIndex(p => p !== 'GK');
    d.xi[idx] = d.captain;
    Modes.draftNextSlot();
    return;
  }
  if (d.stage === 'pick') {
    if (d.slot < 11) d.xi[d.slot] = key; else d.bench.push(key);
    Modes.draftNextSlot();
  }
};
Modes.draftNextSlot = function () {
  const d = S.st.draft;
  const slots = C.FORMATIONS[d.f].map(s => s[0]);
  const free = d.xi.findIndex(x => !x);
  if (free >= 0) { d.slot = free; d.opts = Modes.draftOptions(slots[free], 5, d.seed + ':' + free); return; }
  if (d.bench.length < 5) { d.slot = 11 + d.bench.length; const bp = ['GK', 'CB', 'CM', 'ST', 'LW'][d.bench.length]; d.opts = Modes.draftOptions(bp, 5, d.seed + ':b' + d.bench.length); return; }
  d.stage = 'play'; d.opts = null;
};
Modes.draftTeam = function () {
  const d = S.st.draft;
  const slots = C.FORMATIONS[d.f].map(s => s[0]);
  return { name: S.st.name + ' (Draft)', club: S.st.name, f: d.f, keys: d.xi.slice(), cards: d.xi.map(k => Cards.get(k)), slots, tac: 'bal' };
};
Modes.draftOpponent = function () {
  const d = S.st.draft;
  const R = [84, 86, 88, 90][d.wins] || 90;
  const names = ['Štvrťfinále', 'Semifinále', 'Finále', 'Superfinále'];
  const t = Sim.randomTeam(R, d.seed + 'op' + d.wins);
  t.round = names[d.wins];
  return t;
};

/* ---------- Rush (5 na 5) ---------- */
Modes.rushTeam = function () {
  const sel = (S.st.rush.squad || []).filter(u => S.item(u) && S.item(u).l === 'club');
  let uids = sel;
  if (uids.length < 5) {
    const sq = S.squad();
    const xi = sq.xi.filter(Boolean).map(u => ({ u, c: S.card(u) }));
    const gk = xi.find(x => x.c.pos === 'GK');
    const rest = xi.filter(x => x.c.pos !== 'GK').sort((a, b) => b.c.r - a.c.r).slice(0, 4);
    uids = (gk ? [gk.u] : []).concat(rest.map(x => x.u)).slice(0, 5);
  }
  const cards = uids.map(u => S.card(u));
  const slots = cards.map((c, i) => (i === 0 && c.pos === 'GK' ? 'GK' : (['CB', 'CM', 'ST', 'ST'][i - 1] || 'ST')));
  /* v Rush hrá každý na svojej pozícii (bez straty chémie) */
  const slots2 = cards.map((c, i) => (slots[i] === 'GK' ? 'GK' : c.pos === 'GK' ? 'ST' : c.pos));
  return { name: S.st.name, club: S.st.name, f: '4-3-3', keys: uids.map(u => S.item(u).k), uids: null, cards, slots: slots2, tac: 'att' };
};
Modes.rushOpponent = function () {
  const R = Math.round(Chem.rating(Modes.rushTeam().cards.concat(new Array(6).fill(null)).slice(0, 11)) || 80);
  const t = Sim.randomTeam(Math.max(70, R), 'rush' + Date.now());
  const cards = t.keys.map(Cards.get);
  const gk = cards.findIndex(c => c.pos === 'GK');
  const others = cards.map((c, i) => i).filter(i => i !== gk).sort((a, b) => cards[b].r - cards[a].r).slice(0, 4);
  const idx = [gk].concat(others);
  t.keys = idx.map(i => t.keys[i]);
  t.slots = idx.map(i => cards[i].pos);
  t.cards = null;
  return t;
};
