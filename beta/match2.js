/* =====================================================================
   Football 27 – ZÁPAS 2.0 (v1.4)
   Nový engine (súboje útok × obrana × brankár), štýly AI súperov,
   komentár po slovensky (text + voliteľný hlas), známky naživo,
   pauza so striedaním a taktikou, „Prečo si vyhral/prehral“.
   ===================================================================== */
'use strict';

/* ---------- štýly AI súperov ---------- */
C.AI_STYLES = {
  press:   { n: 'Presingový',  d: 'Vysoký presing, veľa šancí na oboch stranách', pos: 0.03, rate: 1.1, big: 0, foul: 1.5, defAdj: -2.6 },
  park:    { n: 'Defenzívny',  d: 'Zatiahnutá obrana, málo šancí',               pos: -0.07, rate: 0.85, big: -0.01, foul: 1.1, defAdj: 3 },
  counter: { n: 'Kontrový',    d: 'Prenechá loptu, trestá rýchlymi kontrami',    pos: -0.08, rate: 0.95, big: 0.11, foul: 1.0, defAdj: 0.3 },
  tiki:    { n: 'Technický',   d: 'Drží loptu, trpezlivo kombinuje',            pos: 0.03, rate: 0.95, big: 0, foul: 0.8, defAdj: -0.6 }
};
C.TACTICS = {
  att: { n: 'Útočná', rate: 1.1, A: 2.5, D: -2.5, big: 0.02 },
  bal: { n: 'Vyvážená', rate: 1, A: 0, D: 0, big: 0 },
  def: { n: 'Obranná', rate: 0.9, A: -2.5, D: 2.5, big: -0.02 }
};
C.MAX_SUBS = 5;
Sim.styleOf = team => team.style || (team.ai ? Object.keys(C.AI_STYLES)[U.hash('st' + team.name) % 4] : null);

/* ---------- komentár ---------- */
const KOM = {
  goal: ['GÓÓÓL! {P} otvára účet!', 'GÓL! {P} to posiela pod brvno!', 'GÓL! {P} zakončuje chladnokrvne!', 'GÓL! Parádna strela – {P}!', 'GÓL! {P} sa presadil hlavou!', 'GÓL! {P} premieňa sám pred brankárom!', 'GÓL! {P} z hranice šestnástky!', 'GÓL! {P} to tam napálil k žrdi!', 'GÓL! {P} si nabehol na center a nemýli sa!', 'GÓL! {P} kľučkou obišiel obrancu a zakončil!', 'GÓL! {P} – prízemná strela k vzdialenejšej žrdi!', 'GÓL! Štadión šalie, {P} skóruje!', 'GÓL! {P} dorážka do prázdnej bránky!', 'GÓL! {P} – nádherná vaselínka!'],
  goalBig: ['GÓL! {P} premenil gólovku, toto si nenechal ujsť!', 'GÓL! {P} sám pred brankárom – a je to tam!'],
  pen: ['PENALTA! {P} premieňa istou strelou!', 'Penalta – {P} posiela brankára na opačnú stranu. GÓL!'],
  assist: ['Prihrávka: {A}.', 'Asistencia od {A}.', 'Skvelá prihrávka – {A}.', 'Na gól nahral {A}.', 'Center od {A} bol presný.', '{A} to výborne pripravil.'],
  miss: ['{P} pálil vedľa.', 'Strela {P} tesne nad.', 'Šanca pre {P}, ale mimo.', '{P} zakončoval, lopta letí ďaleko od bránky.', '{P} to skúsil z diaľky – vysoko nad.', 'Hlavička {P} tesne vedľa žrde.'],
  missBig: ['Obrovská šanca! {P} sám pred bránkou… a vedľa!', 'Ako to nedal?! {P} netrafil prázdnu bránku!', '{P} trafil žrď! To bolo blízko!', '{P} trafil brvno! Smola!'],
  save: ['Skvelý zákrok brankára po strele {P}!', '{P} skúšal, brankár je na mieste.', 'Brankár vyráža pokus {P}.', '{G} chytá strelu {P}.', '{G} si poradil so strelou {P}.'],
  saveBig: ['Čo to chytil {G}! Zákrok zápasu proti {P}!', '{G} drží svoj tím – fantastický reflex po strele {P}!', 'Neuveriteľné! {G} vytiahol strelu {P} z šibenice!'],
  yellow: ['Žltá karta pre {P}.', '{P} vidí žltú kartu.', 'Rozhodca trestá {P} žltou kartou.', '{P} to prehnal so zákrokom – žltá.'],
  red: ['ČERVENÁ! {P} ide predčasne pod sprchy.', 'Druhá žltá a červená – {P} končí!', 'Priama červená pre {P}! Tvrdý zákrok.'],
  info: ['{T} kombinuje na polovici súpera.', '{T} trpezlivo drží loptu.', 'Rohový kop pre {T}.', '{T} tlačí, súper sa bráni v šestnástke.', 'Priamy kop pre {T}, ale bez nebezpečenstva.', 'Tempo hry sa spomalilo.', 'Súboj v strede ihriska, lopta mení majiteľa.', '{T} sa dostáva do protiútoku.', 'Ofsajd – {T} prichádza o sľubnú akciu.', 'Divácka kulisa je fantastická.', '{T} skúša centrovať, obrana odvracia.', 'Rýchla akcia {T} po krídle.']
};
Sim.say = (r, arr, map) => { let t = U.pick(r, arr); for (const k in map) t = t.split('{' + k + '}').join(map[k]); return t; };

/* ---------- ENGINE ---------- */
Sim.minutes = function (len, st) {
  const out = [], half = len / 2;
  for (let m = 1; m <= half + st[0]; m++) out.push([m, 1]);
  for (let m = half + 1; m <= len + st[1]; m++) out.push([m, 2]);
  return out;
};
Sim.prep = function (team) {
  const slots = team.slots || C.FORMATIONS[team.f].map(s => s[0]);
  const cards = team.cards && !team.subbed ? team.cards : team.keys.map(k => (k ? Cards.get(k) : null));
  const S0 = Sim.strength(Object.assign({}, team, { cards, slots, tac: 'bal' }));
  const chem = Chem.calc(cards, slots);
  const style = Sim.styleOf(team);
  return { team, slots, cards, S: S0, chem, style: style ? C.AI_STYLES[style] : null, styleKey: style, tac: C.TACTICS[team.tac || 'bal'] || C.TACTICS.bal, red: 0 };
};
Sim.play = function (home, away, seed, opts) {
  opts = opts || {};
  const r = U.rng(seed);
  const T = [Sim.prep(home), Sim.prep(away)];
  const rush = !!opts.rush;
  const len = rush ? 30 : 90;
  const st = opts.st || [U.ri(r, 1, 3), U.ri(r, 2, 5)];
  const prev = opts.prev || [];
  const from = opts.from || null; /* {h, mv} – pokračovanie po pauze */
  const events = prev.slice();
  const score = [0, 0];
  const yel = {};
  for (const e of prev) {
    if (e.type === 'goal') score[e.t]++;
    if (e.type === 'yellow') yel[e.t + ':' + e.k] = 1;
    if (e.type === 'red') T[e.t].red++;
  }
  const eff = t => {
    const me = T[t], op = T[1 - t];
    const A = me.S.A + me.tac.A - me.red * 3 + (me.style ? -me.style.defAdj * 0.3 : 0);
    const D = op.S.D + op.tac.D - op.red * 3 + (op.style ? op.style.defAdj : 0);
    return { A, D, G: op.S.G - op.red * 0.5 };
  };
  const mPos = () => {
    let p = 1 / (1 + Math.exp(-((T[0].S.M - T[0].red * 3) - (T[1].S.M - T[1].red * 3)) / 8));
    p += (T[0].style ? T[0].style.pos : 0) - (T[1].style ? T[1].style.pos : 0);
    return U.clamp(p, 0.28, 0.72);
  };
  const rateMul = (T[0].style ? T[0].style.rate : 1) * (T[1].style ? T[1].style.rate : 1) * Math.sqrt(T[0].tac.rate * T[1].tac.rate);
  const base = (rush ? 0.2 : 0.13) * rateMul;
  const pick = (t, kind, exclude) => {
    const { cards, slots } = T[t];
    const idx = cards.map((c, i) => i).filter(i => cards[i] && i !== exclude && slots[i] !== 'GK');
    return U.weighted(r, idx, i => {
      const c = cards[i], line = C.POS_LINE[slots[i]];
      if (kind === 'goal') return (line === 'att' ? 6 : slots[i] === 'CAM' ? 4 : line === 'mid' ? 1.5 : 0.45) * Math.pow(c.f[1] / 70, 4);
      if (kind === 'assist') return (line === 'mid' ? 4 : line === 'att' ? 3 : 1.1) * Math.pow(c.f[2] / 70, 3);
      if (kind === 'foul') return line === 'def' ? 3 : line === 'mid' ? 2.4 : 1;
      return 1;
    });
  };
  const gkName = t => { const i = T[t].slots.indexOf('GK'); const c = i >= 0 ? T[t].cards[i] : null; return c ? c.n : 'brankár'; };
  const gkKey = t => { const i = T[t].slots.indexOf('GK'); const c = i >= 0 ? T[t].cards[i] : null; return c ? c.k : null; };
  let lastInfo = -10;
  for (const [m, h] of Sim.minutes(len, st)) {
    if (from && (h < from.h || (h === from.h && m <= from.mv))) continue;
    const posH = mPos();
    if (r() < base) {
      const eh = eff(0), ea = eff(1);
      const pr0 = posH * Math.exp((eh.A - eh.D) / 19), pr1 = (1 - posH) * Math.exp((ea.A - ea.D) / 19);
      const t = r() < pr0 / (pr0 + pr1) ? 0 : 1;
      const E = t ? ea : eh;
      const me = T[t];
      const si = pick(t, 'goal');
      if (si === undefined) continue;
      const shooter = me.cards[si];
      const penalty = r() < 0.035;
      const big = penalty || r() < U.clamp(0.27 + (E.A - E.D) * 0.009 + (me.style ? me.style.big : 0) + me.tac.big, 0.08, 0.55);
      const fin = shooter.f[1] * 0.75 + shooter.f[0] * 0.1 + shooter.r * 0.15;
      let pG = penalty ? U.clamp(0.74 + (shooter.f[1] - 75) * 0.004, 0.6, 0.88)
        : big ? U.clamp(0.4 + (fin - E.G) * 0.007, 0.22, 0.64) : U.clamp(0.075 + (fin - E.G) * 0.0022, 0.035, 0.15);
      const tot = score[0] + score[1];
      if (tot >= 7) pG = 0; else if (tot >= 5) pG *= 0.55;
      const xg = Math.round((penalty ? 0.76 : big ? 0.38 : 0.07) * 100) / 100;
      const P = shooter.n;
      if (r() < pG) {
        score[t]++;
        let ai = null, A = null, ak = null;
        if (!penalty && r() < 0.78) { ai = pick(t, 'assist', si); if (ai !== undefined) { A = me.cards[ai].n; ak = me.cards[ai].k; } else ai = null; }
        const txt = Sim.say(r, penalty ? KOM.pen : big && r() < 0.35 ? KOM.goalBig : KOM.goal, { P }) + (A ? ' ' + Sim.say(r, KOM.assist, { A }) : '');
        events.push({ m, h, t, type: 'goal', si, ai, k: shooter.k, ak, big, pen: penalty, xg, txt, sc: score.slice() });
      } else {
        const onT = r() < (big ? 0.58 : 0.42);
        if (onT) events.push({ m, h, t, type: 'save', k: shooter.k, gk: gkKey(1 - t), big, xg, txt: Sim.say(r, big ? KOM.saveBig : KOM.save, { P, G: gkName(1 - t) }) });
        else events.push({ m, h, t, type: 'miss', k: shooter.k, big, xg, txt: Sim.say(r, big ? KOM.missBig : KOM.miss, { P }) });
      }
      continue;
    }
    const fm = 0.014 * ((T[0].style ? T[0].style.foul : 1) + (T[1].style ? T[1].style.foul : 1)) / 2;
    if (r() < fm) {
      const t = r() < 0.5 ? 0 : 1;
      const i = pick(t, 'foul');
      if (i !== undefined) {
        const c = T[t].cards[i], key = t + ':' + c.k;
        if (yel[key] || r() < 0.035) {
          if (!events.some(e => e.type === 'red' && e.t === t && e.k === c.k)) { T[t].red++; events.push({ m, h, t, type: 'red', k: c.k, txt: Sim.say(r, KOM.red, { P: c.n }) }); }
        } else { yel[key] = 1; events.push({ m, h, t, type: 'yellow', k: c.k, txt: Sim.say(r, KOM.yellow, { P: c.n }) }); }
      }
      continue;
    }
    if (m - lastInfo > 5 && r() < 0.16) {
      lastInfo = m;
      const t = r() < posH ? 0 : 1;
      events.push({ m, h, t, type: 'info', txt: Sim.say(r, KOM.info, { T: T[t].team.name }) });
    }
  }
  const res = { score, events, st, len, style: T[1].styleKey, SH: T[0].S, SA: T[1].S };
  Sim.finalize(res, home, away, seed, T);
  return res;
};
/* štatistiky, známky, hráč zápasu – z udalostí (dá sa volať aj priebežne) */
Sim.teamStats = function (events) {
  const s = [0, 1].map(() => ({ shots: 0, onT: 0, big: 0, xg: 0, y: 0, rc: 0 }));
  for (const e of events) {
    const x = s[e.t]; if (!x) continue;
    if (['goal', 'save', 'miss'].includes(e.type)) { x.shots++; x.xg += e.xg || 0; if (e.big) x.big++; if (e.type !== 'miss') x.onT++; }
    if (e.type === 'yellow') x.y++; if (e.type === 'red') x.rc++;
  }
  return s;
};
Sim.rateTeam = function (t, keys, slots, events, seed, minuteNow, extra) {
  const my = events.filter(e => e.type === 'goal' && e.t === t).length, op = events.filter(e => e.type === 'goal' && e.t !== t).length;
  const ts = Sim.teamStats(events);
  const dom = (ts[t].xg - ts[1 - t].xg);
  const prog = U.clamp((minuteNow || 90) / 90, 0.15, 1);
  return keys.map((k, i) => {
    if (!k) return 0;
    const c = Cards.get(k); if (!c) return 0;
    const slot = slots[i], line = slot === 'GK' ? 'gk' : C.POS_LINE[slot];
    const evs = events.filter(e => e.t === t && e.k === k);
    const g = evs.filter(e => e.type === 'goal').length;
    const a = events.filter(e => e.t === t && e.type === 'goal' && e.ak === k).length;
    const bigMiss = evs.filter(e => e.type === 'miss' && e.big).length;
    const saves = events.filter(e => e.t !== t && e.type === 'save' && e.gk === k);
    let v = 6.2 + (c.r - 78) * 0.025 + g * 1.0 + a * 0.6 - bigMiss * 0.3;
    v += U.clamp((my - op) * 0.18 + dom * 0.12, -0.7, 0.7) * prog;
    if ((line === 'def' || line === 'gk')) v += (op === 0 ? 0.6 * prog : -op * 0.18);
    if (line === 'gk') v += saves.reduce((s, e) => s + (e.big ? 0.45 : 0.15), 0);
    if (evs.some(e => e.type === 'red')) v -= 1.6; else if (evs.some(e => e.type === 'yellow')) v -= 0.15;
    v += ((U.hash(seed + ':' + k) % 100) / 100 - 0.5) * 0.6;
    if (extra && extra[k]) v += extra[k];
    return Math.round(U.clamp(v, 4, 10) * 10) / 10;
  });
};
Sim.finalize = function (res, home, away, seed, T) {
  const hSlots = home.slots || C.FORMATIONS[home.f].map(s => s[0]);
  const aSlots = away.slots || C.FORMATIONS[away.f].map(s => s[0]);
  const ts = Sim.teamStats(res.events);
  res.shots = [ts[0].shots, ts[1].shots]; res.onT = [ts[0].onT, ts[1].onT]; res.big = [ts[0].big, ts[1].big]; res.xg = [ts[0].xg, ts[1].xg];
  const pl = (keys, t) => keys.map(k => ({ g: res.events.filter(e => e.t === t && e.type === 'goal' && e.k === k && k).length, a: res.events.filter(e => e.t === t && e.type === 'goal' && e.ak === k && k).length, y: res.events.filter(e => e.t === t && e.type === 'yellow' && e.k === k && k).length, red: res.events.some(e => e.t === t && e.type === 'red' && e.k === k && k) ? 1 : 0 }));
  res.pl = [pl(home.keys, 0), pl(away.keys, 1)];
  res.ratings = [Sim.rateTeam(0, home.keys, hSlots, res.events, seed, res.len), Sim.rateTeam(1, away.keys, aSlots, res.events, seed, res.len)];
  let motm = { t: 0, i: 0, v: 0 };
  res.ratings.forEach((rs, t) => rs.forEach((v, i) => { if (v > motm.v) motm = { t, i, v }; }));
  res.motm = motm;
  if (T) {
    const p = 1 / (1 + Math.exp(-((T[0].S.M) - (T[1].S.M)) / 6)) + (T[0].style ? T[0].style.pos : 0) - (T[1].style ? T[1].style.pos : 0);
    const pp = Math.round(U.clamp(p * 100 + ((U.hash(seed + 'pp') % 9) - 4), 27, 73));
    res.poss = res.poss && res.keepPoss ? res.poss : [pp, 100 - pp];
    res.chem = [T[0].chem.total, T[1].chem.total];
    res.outPos = T[0].chem.inPos.map((ok, i) => (!ok && T[0].cards[i] ? T[0].cards[i].n : null)).filter(Boolean);
    res.missing = T[0].cards.filter(c => !c).length;
    res.str = [Chem.rating(T[0].cards.filter(Boolean)), Chem.rating(T[1].cards.filter(Boolean)) + (away.boost || 0)];
  }
};

/* ---------- pauza, striedania, taktika ---------- */
Sim._clockOrig = Sim.clock;
Sim.clock = function (m, now) { return Sim._clockOrig(m, m.pausedAt || now || Date.now()); };
Sim._visOrig = Sim.visibleEvents;
Sim.visibleEvents = function (m, now) { return Sim._visOrig(m, m.pausedAt || now || Date.now()); };
Sim.resim = function (m) {
  const now = m.pausedAt || Date.now();
  const clk = Sim._clockOrig(m, now);
  if (clk.phase === 'ft') return;
  const vis = Sim._visOrig(m, now);
  const from = clk.phase === 'ht' ? { h: 1, mv: 999 } : { h: clk.h, mv: Math.floor(clk.mv) };
  m._n = (m._n || 0) + 1;
  const home = Object.assign({}, m.home, { subbed: true });
  const away = Object.assign({}, m.away);
  const res = Sim.play(home, away, m.seed + '#' + m._n, { rush: m.rush, st: m.res.st, prev: vis, from });
  res.poss = m.res.poss; res.keepPoss = true; res.pens = null;
  if (m.mode === 'draft' && res.score[0] === res.score[1]) {
    const rr = U.rng(m.seed + 'pen' + m._n); let a = 0, b = 0;
    for (let i = 0; i < 5; i++) { if (rr() < 0.76) a++; if (rr() < 0.74) b++; }
    while (a === b) { if (rr() < 0.75) a++; if (rr() < 0.75) b++; }
    res.pens = [a, b];
  }
  Sim.finalize(res, home, away, m.seed, null);
  res.poss = m.res.poss; res.chem = m.res.chem; res.str = m.res.str; res.missing = m.res.missing;
  res.outPos = m.res.outPos;
  m.res = res;
};
UI.canPause = m => m && !m.applied && !m.forfeit && Sim._clockOrig(m, m.pausedAt || Date.now()).phase !== 'ft';
A.matchPause = function () {
  const m = S.st.match; if (!UI.canPause(m)) return;
  if (!m.pausedAt) { m.pausedAt = Date.now(); m._dirty = false; S.save(); }
  UI.pausePanel();
};
UI.pausePanel = function (tab) {
  const m = S.st.match; if (!m) return;
  tab = tab || UI._pTab || 'subs'; UI._pTab = tab;
  const canSub = m.home.user && (m.home.bench || []).length && m.home.uids;
  const subsLeft = C.MAX_SUBS - (m.subs || []).length;
  const slots = m.home.slots || C.FORMATIONS[m.home.f].map(s => s[0]);
  const vis = Sim.visibleEvents(m);
  const clk = Sim.clock(m);
  const rts = Sim.rateTeam(0, m.home.keys, slots, vis, m.seed, clk.mv);
  const sentOff = new Set(vis.filter(e => e.type === 'red' && e.t === 0).map(e => e.k));
  let body = '';
  if (tab === 'subs') {
    if (!canSub) body = '<p class="muted">V tomto režime sa nedá striedať.</p>';
    else {
      body = '<p class="muted small">Zostáva striedaní: <b>' + subsLeft + '/' + C.MAX_SUBS + '</b>' + (UI._subPick != null ? ' · vyber hráča z lavičky' : ' · ťukni na hráča, ktorého chceš vystriedať') + '</p><div class="sub-list">' +
        m.home.keys.map((k, i) => { if (!k) return ''; const c = Cards.get(k); const off = sentOff.has(k); return '<div class="sub-row ' + (UI._subPick === i ? 'sel' : '') + (off ? ' off' : '') + '" ' + (off || !subsLeft ? '' : 'data-act="subPick" data-i="' + i + '"') + '><span class="sub-pos">' + C.posSk(slots[i]) + '</span><span class="sub-n">' + U.esc(c.n) + (off ? ' 🟥' : '') + '</span><b class="r' + Math.floor(rts[i]) + '">' + rts[i].toFixed(1) + '</b><span class="sub-ovr">' + c.r + '</span></div>'; }).join('') + '</div>';
      if (UI._subPick != null) {
        body += '<h4>Lavička</h4><div class="sub-list">' + m.home.bench.map(u => { const it = S.item(u); if (!it) return ''; const c = Cards.get(it.k); const fits = Cards.inPos(c, slots[UI._subPick]); return '<div class="sub-row" data-act="subDo" data-u="' + u + '"><span class="sub-pos">' + C.posSk(c.pos) + '</span><span class="sub-n">' + U.esc(c.n) + (fits ? '' : ' <span class="muted small">(mimo pozície)</span>') + '</span><span class="sub-ovr">' + c.r + '</span></div>'; }).join('') + '</div>';
      }
    }
  } else {
    body = '<p class="muted small">Taktika ovplyvní zvyšok zápasu.</p><div class="tac-pick">' + Object.entries(C.TACTICS).map(([k, t]) => '<button class="btn ' + ((m.home.tac || 'bal') === k ? '' : 'ghost') + '" data-act="tacSet" data-k="' + k + '">' + t.n + '</button>').join('') + '</div>' +
      '<p class="muted small">Útočná = viac šancí, ale otvorenejšia obrana. Obranná = menej inkasuješ, menej strieľaš.</p>' +
      (m.away.style && C.AI_STYLES[m.away.style] ? '<div class="note">Súper hrá: <b>' + C.AI_STYLES[m.away.style].n + '</b> – ' + C.AI_STYLES[m.away.style].d + '</div>' : '');
  }
  const html = '<div class="pause-h"><h3>⏸ Pauza</h3><span class="muted">' + U.esc(clk.min) + (clk.phase === 'ht' || clk.phase === 'ft' ? '' : '\'') + '</span></div><div class="tabs">' +
    [['subs', 'Striedania'], ['tac', 'Taktika']].map(([k, n]) => '<button class="' + (k === tab ? 'on' : '') + '" data-act="pauseTab" data-t="' + k + '">' + n + '</button>').join('') + '</div>' + body +
    '<button class="btn wide big" data-act="matchResume">▶ Pokračovať v zápase</button>';
  const box = U.$('.modal.pause-m .modal-in');
  if (box) box.innerHTML = html; else UI.modal(html, { cls: 'sm pause-m', locked: true });
};
A.pauseTab = d => { UI._subPick = null; UI.pausePanel(d.t); };
A.subPick = d => { UI._subPick = +d.i; UI.pausePanel('subs'); };
A.subDo = function (d) {
  const m = S.st.match; const i = UI._subPick; if (i == null) return;
  if ((m.subs || []).length >= C.MAX_SUBS) return UI.toast('Už si vystriedal ' + C.MAX_SUBS + '-krát.', 'err');
  const it = S.item(d.u); if (!it) return;
  const slots = m.home.slots || C.FORMATIONS[m.home.f].map(s => s[0]);
  const vis = Sim.visibleEvents(m), clk = Sim.clock(m);
  const outK = m.home.keys[i];
  const rt = Sim.rateTeam(0, m.home.keys, slots, vis, m.seed, clk.mv)[i];
  m.subs.push({ i, outK, outU: m.home.uids[i], inK: it.k, inU: d.u, min: clk.phase === 'ht' ? '46' : clk.min, rt });
  m.home.bench = m.home.bench.filter(u => u !== d.u);
  if (m.home.uids[i]) m.home.bench.push(m.home.uids[i]);
  m.home.keys[i] = it.k; m.home.uids[i] = d.u;
  m.res.events.push({ m: Math.max(1, Math.floor(clk.mv)), h: clk.h > 1 ? 2 : 1, t: 0, type: 'sub', txt: 'Striedanie: ' + Cards.get(it.k).n + ' za ' + (Cards.get(outK) || { n: '?' }).n + '.' });
  m.res.events.sort((a, b) => a.h - b.h || a.m - b.m);
  m._dirty = true; UI._subPick = null; S.save(); UI.pausePanel('subs');
};
A.tacSet = function (d) {
  const m = S.st.match; if (!m || (m.home.tac || 'bal') === d.k) return;
  m.home.tac = d.k; m._dirty = true;
  const clk = Sim.clock(m);
  m.res.events.push({ m: Math.max(1, Math.floor(clk.mv)), h: clk.h > 1 ? 2 : 1, t: 0, type: 'tac', txt: 'Zmena taktiky: ' + C.TACTICS[d.k].n + '.' });
  m.res.events.sort((a, b) => a.h - b.h || a.m - b.m);
  S.save(); UI.pausePanel('tac');
};
A.matchResume = function () {
  const m = S.st.match; if (!m) return;
  if (m._dirty) { Sim.resim(m); m._dirty = false; }
  if (m.pausedAt) { m.startAt += Date.now() - m.pausedAt; delete m.pausedAt; }
  UI._subPick = null; S.save(); UI.closeAll();
  if (UI._mtShown != null) UI._mtShown = -2; /* prekresliť feed */
};

/* ---------- hlasový komentár ---------- */
const Voice = { ok: typeof speechSynthesis !== 'undefined', v: null };
Voice.on = () => Voice.ok && S.st && S.st.settings && S.st.settings.voice;
Voice.pick = function () {
  if (!Voice.ok) return null;
  const vs = speechSynthesis.getVoices().filter(v => /^sk/i.test(v.lang));
  Voice.v = vs.find(v => /enhanced|premium|vylepš|natural/i.test(v.name)) || vs.find(v => /laura/i.test(v.name)) || vs[0] || null;
  return Voice.v;
};
if (Voice.ok) { try { speechSynthesis.onvoiceschanged = Voice.pick; Voice.pick(); } catch (e) {} }
Voice.say = function (txt) {
  if (!Voice.on()) return;
  try {
    const u = new SpeechSynthesisUtterance(txt.replace(/GÓÓÓL!?/g, 'Góóól!').replace(/[–—]/g, ','));
    u.lang = 'sk-SK'; if (Voice.v || Voice.pick()) u.voice = Voice.v; u.rate = 1.08; u.pitch = 1.05;
    try { speechSynthesis.cancel(); speechSynthesis.resume(); } catch (e) {}
    speechSynthesis.speak(u);
  } catch (e) {}
};
/* iPhone pustí hlas až po ťuknutí – pri prvom ťuknutí ho „odomkneme“ */
Voice.unlock = function () {
  if (Voice._ul || !Voice.on()) return;
  try { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; u.lang = 'sk-SK'; speechSynthesis.speak(u); Voice._ul = true; } catch (e) {}
};
document.addEventListener('click', Voice.unlock, true);
document.addEventListener('touchend', Voice.unlock, true);
Voice.event = e => { if (['goal', 'red'].includes(e.type) || (e.big && ['save', 'miss'].includes(e.type))) Voice.say(e.txt); };

/* ---------- „Prečo si vyhral / prehral“ ---------- */
Sim.why = function (m) {
  const res = m.res, [gf, ga] = res.score, ts = Sim.teamStats(res.events);
  const won = gf > ga, lost = gf < ga, out = [];
  const b0 = ts[0].big, b1 = ts[1].big;
  if (b0 !== b1) out.push((b0 > b1 ? 'Mal si viac veľkých šancí' : 'Súper mal viac veľkých šancí') + ' (' + b0 + ' : ' + b1 + ').');
  const xg0 = ts[0].xg.toFixed(1), xg1 = ts[1].xg.toFixed(1);
  if (lost && ts[0].xg > ts[1].xg + 0.5) out.push('Podľa šancí (xG ' + xg0 + ' : ' + xg1 + ') si mal skórovať viac – zlyhalo zakončenie alebo chytal ich brankár.');
  else if (won && ts[1].xg > ts[0].xg + 0.5) out.push('Súper mal lepšie šance (xG ' + xg1 + ' : ' + xg0 + '), ale tvoja efektivita rozhodla.');
  else if (Math.abs(ts[0].xg - ts[1].xg) >= 0.4) out.push('Očakávané góly ' + xg0 + ' : ' + xg1 + ' – ' + (ts[0].xg > ts[1].xg ? 'bol si nebezpečnejší.' : 'súper bol nebezpečnejší.'));
  const gkSaves = res.events.filter(e => e.type === 'save' && e.big);
  const bigSaveOpp = gkSaves.filter(e => e.t === 0).length, bigSaveMe = gkSaves.filter(e => e.t === 1).length;
  if (bigSaveOpp >= 2) out.push('Súperov brankár vychytal ' + bigSaveOpp + ' veľké šance.');
  if (bigSaveMe >= 2) out.push('Tvoj brankár ťa podržal – ' + bigSaveMe + ' veľké zákroky.');
  if (res.str && Math.abs(res.str[0] - res.str[1]) >= 3) out.push((res.str[0] > res.str[1] ? 'Tvoj tím bol silnejší' : 'Súper bol silnejší') + ' (OVR ' + res.str[0] + ' : ' + res.str[1] + ').');
  if (res.chem && res.chem[0] < 20) out.push('Nízka súhra (' + res.chem[0] + '/33) ti brala výkon – skús hráčov z rovnakej ligy/klubu/národa.');
  if (res.outPos && res.outPos.length) out.push('Mimo pozície: ' + res.outPos.slice(0, 3).join(', ') + ' – hrajú horšie.');
  if (res.missing) out.push('Hral si bez ' + res.missing + ' hráča/hráčov v zostave!');
  if (ts[0].rc) out.push('Červená karta ťa oslabila.'); if (ts[1].rc) out.push('Súper hral po červenej v oslabení.');
  if (m.away.style && C.AI_STYLES[m.away.style]) out.push('Súper hral štýlom: ' + C.AI_STYLES[m.away.style].n.toLowerCase() + '.');
  return out.slice(0, 4);
};

/* ---------- nastavenia: hlas + úsporný režim ---------- */
(function () {
  const orig = UI.screens.settings;
  UI.screens.settings = function () {
    let html = orig.apply(this, arguments);
    const st = S.st.settings;
    const voice = '<h4>Hlasový komentár</h4><p class="muted small">Telefón prečíta góly a veľké šance po slovensky.' + (Voice.ok ? (Voice.pick() ? ' Hlas: ' + U.esc(Voice.v.name) + '.' : ' Slovenský hlas sa nenašiel – na iPhone: Nastavenia → Prístupnosť → Hovorený obsah → Hlasy → Slovenčina → Laura (vylepšený).') : ' Tento prehliadač hlas nepodporuje.') + '</p><div class="row gap"><button class="btn ' + (st.voice ? '' : 'ghost') + '" data-act="setVoice" data-v="1">Zapnutý</button><button class="btn ' + (st.voice ? 'ghost' : '') + '" data-act="setVoice" data-v="0">Vypnutý</button></div>';
    const lite = '<h4>Úsporný režim</h4><p class="muted small">Menej animácií a efektov – plynulejšie na slabších telefónoch.' + (UI.liteAuto ? ' Odporúčaný pre tento telefón.' : '') + '</p><div class="row gap"><button class="btn ' + (UI.isLite() ? '' : 'ghost') + '" data-act="setLite" data-v="1">Zapnutý</button><button class="btn ' + (UI.isLite() ? 'ghost' : '') + '" data-act="setLite" data-v="0">Vypnutý</button></div>';
    return html.includes('<h4>Pomoc</h4>') ? html.replace('<h4>Pomoc</h4>', voice + lite + '<h4>Pomoc</h4>') : html.replace('<h4>Nebezpečná zóna</h4>', voice + lite + '<h4>Nebezpečná zóna</h4>');
  };
})();
A.setVoice = function (d) { S.st.settings.voice = d.v === '1'; S.notify(); if (S.st.settings.voice) { Voice.pick(); Voice.say('Hlasový komentár je zapnutý.'); } UI.refresh(); };
UI.liteAuto = (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4) || (navigator.deviceMemory && navigator.deviceMemory <= 3);
UI.isLite = () => S.st && S.st.settings && S.st.settings.lite != null ? S.st.settings.lite : !!UI.liteAuto;
UI.applyLite = () => document.documentElement.classList.toggle('lite', UI.isLite());
A.setLite = function (d) { S.st.settings.lite = d.v === '1'; S.notify(); UI.applyLite(); UI.refresh(); };
setTimeout(UI.applyLite, 500); setInterval(() => { if (S.st) UI.applyLite(); }, 5000);
