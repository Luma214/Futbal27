/* =====================================================================
   Football 27 – Soundtrack (v1.6.4)
   Pesničky v náhodnom poradí, plynulý prechod 3 s bez ticha (Web Audio),
   pásik „Práve hrá“ ako vo FIFA, hlasitosť, stíšenie pri komentári,
   v zápase len ak si to hráč zapne. Súbory sa sťahujú až keď hrajú.
   ===================================================================== */
'use strict';
const Music = {
  DIR: 'music/',
  XF: 3,                                   /* dĺžka prechodu v sekundách */
  TRACKS: [
    /* f: súbor, t: názov, a: autor, s: začiatok zvuku, e: koniec zvuku (bez ticha na konci) */
    { f: 'make-believe.mp3', t: 'Make Believe', a: 'Infraction', s: 0, e: 110.5 },
    { f: 'football-mania.mp3', t: 'Football Mania', a: 'Infraction', s: 0, e: 124.8 },
    { f: 'and-still.mp3', t: 'And Still', a: 'Infraction', s: 0, e: 141.8 },
    { f: 'long-road.mp3', t: 'Long Road', a: 'Infraction', s: 0, e: 110.2 },
    { f: 'izindaba.mp3', t: 'Izindaba', a: 'Infraction & Emerel Gray', s: 0, e: 139.8 },
    { f: 'robot-robot.mp3', t: 'Robot Robot', a: 'Infraction', s: 0, e: 142.4 },
    { f: 'football.mp3', t: 'Football', a: 'Infraction', s: 0.3, e: 65.5 }
  ],
  ctx: null, master: null, slots: [], cur: -1, order: [], pos: 0,
  playing: false, unlocked: false, xfading: false, duck: 1, place: 1
};
Music.base = () => (/\/beta\//.test(location.pathname) ? '../' : '') + Music.DIR;
Music.set = () => { const s = (S.st && S.st.settings) || {}; return { on: s.music !== false, vol: s.musicVol != null ? s.musicVol : 60, match: !!s.musicMatch }; };

Music.init = function () {
  if (Music.ctx) return true;
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return false;
  try {
    Music.ctx = new AC();
    Music.master = Music.ctx.createGain(); Music.master.gain.value = 0; Music.master.connect(Music.ctx.destination);
    for (let i = 0; i < 2; i++) {
      const el = new Audio(); el.preload = 'none'; el.crossOrigin = 'anonymous'; el.setAttribute('playsinline', '');
      const src = Music.ctx.createMediaElementSource(el); const g = Music.ctx.createGain(); g.gain.value = 0;
      src.connect(g); g.connect(Music.master);
      el.addEventListener('ended', () => { if (Music.slots[Music.cur] && Music.slots[Music.cur].el === el && !Music.xfading) Music.next(true); });
      el.addEventListener('error', () => { if (Music.slots[Music.cur] && Music.slots[Music.cur].el === el) setTimeout(() => Music.next(true), 800); });
      Music.slots.push({ el, g, tr: null });
    }
    return true;
  } catch (e) { Music.ctx = null; return false; }
};
Music.shuffle = function () {
  const a = Music.TRACKS.map((_, i) => i);
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  if (Music.order.length && a[0] === Music.order[Music.order.length - 1]) a.push(a.shift()); /* nie tá istá dvakrát po sebe */
  Music.order = a; Music.pos = 0;
};
Music.pick = function () { if (Music.pos >= Music.order.length) Music.shuffle(); return Music.TRACKS[Music.order[Music.pos++]]; };
Music.load = function (slot, tr) {
  slot.tr = tr; slot.el.preload = 'auto'; slot.el.src = Music.base() + tr.f; slot.ready = false;
  slot.el.addEventListener('loadedmetadata', function h() { slot.el.removeEventListener('loadedmetadata', h); try { slot.el.currentTime = tr.s || 0; } catch (e) {} slot.ready = true; });
};
Music.ramp = (g, to, sec) => { const t = Music.ctx.currentTime; g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(to, t + Math.max(0.02, sec)); };

/* spustí ďalšiu pesničku; fade=true → plynulý prechod */
Music.next = function (fade) {
  if (!Music.ctx) return;
  const oldI = Music.cur, old = Music.slots[oldI];
  const ni = oldI === 0 ? 1 : 0, nw = Music.slots[ni];
  if (!nw.tr || nw.el.src.indexOf(nw.tr.f) < 0 || nw.used) Music.load(nw, Music.pick());
  nw.used = true;
  Music.cur = ni;
  const p = nw.el.play(); if (p && p.catch) p.catch(() => {});
  Music.xfading = true;
  Music.ramp(nw.g, 1, fade ? Music.XF : 0.4);
  if (old && old.tr) { Music.ramp(old.g, 0, fade ? Music.XF : 0.4); const el = old.el; setTimeout(() => { if (Music.slots[Music.cur].el !== el) { el.pause(); } }, (fade ? Music.XF : 0.4) * 1000 + 100); }
  setTimeout(() => { Music.xfading = false; }, Music.XF * 1000 + 200);
  /* pripraviť ďalšiu do voľného slotu po prechode */
  if (old) { old.used = true; Music._preT && clearTimeout(Music._preT); Music._preT = setTimeout(function pre() { if (Music.slots[Music.cur] !== nw) return; if (nw.el.currentTime < 15) { Music._preT = setTimeout(pre, 3000); return; } old.used = false; Music.load(old, Music.pick()); }, Music.XF * 1000 + 600); }
  Music.banner(nw.tr);
};
Music.tick = function () {
  if (!Music.ctx) return;
  const st = Music.set();
  const inMatch = !!(S.st && S.st.match && !S.st.match.applied && document.getElementById('match'));
  const talk = typeof speechSynthesis !== 'undefined' && speechSynthesis.speaking;
  const want = st.on && !document.hidden && !U.$('#loading') && !(inMatch && !st.match) && !U.$('#intro .io-go:not(.on)');
  const target = want ? (st.vol / 100) * (talk ? 0.25 : 1) * (inMatch ? 0.6 : 1) : 0;
  if (Math.abs((Music._tg || 0) - target) > 0.001) { Music._tg = target; Music.ramp(Music.master, target, target > (Music._last || 0) ? 1.2 : 0.6); Music._last = target; }
  const cur = Music.slots[Music.cur];
  if (want && !Music.playing) { Music.playing = true; if (Music.ctx.state === 'suspended') Music.ctx.resume(); if (!cur || !cur.tr) Music.next(false); else { const p = cur.el.play(); if (p && p.catch) p.catch(() => {}); } }
  else if (!want && Music.playing && target === 0) { if (!Music._stopT) Music._stopT = setTimeout(() => { Music._stopT = null; if (Music._tg === 0) { Music.playing = false; Music.slots.forEach(s => s.el.pause()); } }, 900); return; }
  if (want && cur && cur.tr && !Music.xfading && cur.el.currentTime > 0 && cur.el.currentTime >= (cur.tr.e - Music.XF)) Music.next(true);
};
Music.unlock = function () {
  if (Music.unlocked) { Music.wake(); return; }
  if (U.$('#loading')) return; /* počas načítania hry nič nesťahuj */
  if (!Music.init()) return;
  Music.unlocked = true;
  if (Music.ctx.state === 'suspended') Music.ctx.resume();
  /* iOS: prvé play() musí byť v ťuknutí */
  Music.slots.forEach(s => { const p = s.el.play(); if (p && p.catch) p.catch(() => {}); s.el.pause(); });
  Music.playing = false; Music.tick();
};
/* iOS po návrate z pozadia / zamknutí „uspí“ zvuk – každé ťuknutie ho prebudí */
Music.wake = function () {
  if (!Music.ctx) return;
  if (Music.ctx.state !== 'running') { try { Music.ctx.resume(); } catch (e) {} }
  const cur = Music.slots[Music.cur];
  if (Music.playing && cur && cur.tr && cur.el.paused) { const p = cur.el.play(); if (p && p.catch) p.catch(() => {}); }
};
/* strážca: ak pesnička stojí (sieť, iOS), skúsi ju rozbehnúť, inak preskočí */
Music.guard = function () {
  if (!Music.ctx || !Music.playing || Music.xfading) { Music._stall = 0; return; }
  const cur = Music.slots[Music.cur]; if (!cur || !cur.tr) return;
  if (Music.ctx.state !== 'running') { try { Music.ctx.resume(); } catch (e) {} }
  const t = cur.el.currentTime;
  if (Math.abs(t - (Music._lt || 0)) < 0.05) Music._stall = (Music._stall || 0) + 1; else Music._stall = 0;
  Music._lt = t;
  if (Music._stall === 2 && cur.el.paused) { const p = cur.el.play(); if (p && p.catch) p.catch(() => {}); }
  if (Music._stall >= 8) { Music._stall = 0; cur.used = true; Music.next(true); }
};
setInterval(Music.guard, 1000);
['pointerdown', 'touchend', 'keydown'].forEach(ev => document.addEventListener(ev, Music.unlock, { capture: true, passive: true }));
document.addEventListener('visibilitychange', () => { if (Music.ctx) { if (document.hidden) { Music.slots.forEach(s => s.el.pause()); Music.playing = false; Music._tg = -1; } else { Music.ctx.resume && Music.ctx.resume(); Music._tg = -1; Music.tick(); } } });
setInterval(Music.tick, 250);

/* pásik „Práve hrá“ */
Music.banner = function (tr) {
  if (!tr) return;
  let b = document.getElementById('np-bar');
  if (!b) { b = document.createElement('div'); b.id = 'np-bar'; document.body.appendChild(b); }
  b.innerHTML = '<i>♪</i><div><small>PRÁVE HRÁ</small><b>' + U.esc(tr.t) + '</b><span>' + U.esc(tr.a) + '</span></div>';
  b.classList.remove('on'); void b.offsetWidth; b.classList.add('on');
  clearTimeout(Music._bT); Music._bT = setTimeout(() => b.classList.remove('on'), 4500);
};
(function () {
  const st = document.createElement('style');
  st.textContent = `
#np-bar{position:fixed;left:12px;bottom:calc(70px + var(--safe-b,0px));z-index:95;display:flex;gap:10px;align-items:center;padding:8px 14px 8px 10px;border-radius:12px;background:linear-gradient(90deg,#062a22f2,#07131ff2);border:1px solid #3ef0b455;box-shadow:0 6px 20px #0008;color:#fff;transform:translateX(-130%);transition:transform .5s cubic-bezier(.2,1.2,.4,1);pointer-events:none;max-width:80vw}
#np-bar.on{transform:none}
#np-bar i{font-style:normal;font-size:22px;color:var(--acc,#3ef0b4);animation:npB 1s ease-in-out infinite}
#np-bar small{display:block;font-family:'Barlow Condensed',sans-serif;font-weight:800;font-size:10px;letter-spacing:.2em;color:var(--acc,#3ef0b4)}
#np-bar b{display:block;font-family:'Barlow Condensed',sans-serif;font-size:17px;line-height:1.05;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#np-bar span{display:block;font-size:11.5px;color:#b9cad6}
@keyframes npB{0%,100%{transform:scale(1)}50%{transform:scale(1.18)}}
html.cons #np-bar{bottom:calc(52px + var(--safe-b,0px));left:calc(12px + var(--safe-l,0px))}
html.lite #np-bar{transition-duration:.3s!important}`;
  document.head.appendChild(st);
})();

/* ---------- Nastavenia ---------- */
(function () {
  const orig = UI.screens.settings;
  UI.screens.settings = function () {
    const html = orig.apply(this, arguments);
    const m = Music.set();
    const cur = Music.slots[Music.cur] && Music.slots[Music.cur].tr;
    const sec = '<h4>🎵 Soundtrack</h4><p class="muted small">Hudba v menu s plynulým prechodom medzi pesničkami. Pesnička sa stiahne, až keď hrá.' + (cur && Music.playing ? ' Práve hrá: <b>' + U.esc(cur.t) + '</b> – ' + U.esc(cur.a) + '.' : '') + '</p>' +
      '<div class="row gap"><button class="btn ' + (m.on ? '' : 'ghost') + '" data-act="musicSet" data-k="on" data-v="1">Zapnutý</button><button class="btn ' + (m.on ? 'ghost' : '') + '" data-act="musicSet" data-k="on" data-v="0">Vypnutý</button></div>' +
      '<div class="row gap stepper" style="align-items:center;margin-top:8px"><span class="muted small">Hlasitosť</span><button class="btn ghost sm" data-act="musicVolStep" data-d="-1">−</button><b style="min-width:44px;text-align:center">' + m.vol + ' %</b><button class="btn ghost sm" data-act="musicVolStep" data-d="1">+</button></div>' +
      '<div class="row gap" style="margin-top:8px"><button class="btn ghost sm" data-act="musicSkip">⏭ Ďalšia pesnička</button><button class="btn sm ' + (m.match ? '' : 'ghost') + '" data-act="musicSet" data-k="match" data-v="' + (m.match ? '0' : '1') + '">' + (m.match ? '✓ ' : '') + 'Hrať aj počas zápasu</button></div>';
    if (html.includes('<h4>Hlasový komentár</h4>')) return html.replace('<h4>Hlasový komentár</h4>', sec + '<h4>Hlasový komentár</h4>');
    if (html.includes('<h4>Pomoc</h4>')) return html.replace('<h4>Pomoc</h4>', sec + '<h4>Pomoc</h4>');
    return html.replace('<h4>Nebezpečná zóna</h4>', sec + '<h4>Nebezpečná zóna</h4>');
  };
})();
A.musicSet = function (d) {
  const s = S.st.settings;
  if (d.k === 'on') s.music = d.v === '1'; else if (d.k === 'match') s.musicMatch = d.v === '1';
  S.notify(); Music.unlock(); Music.tick(); UI.refresh();
};
A.musicVolStep = function (d) {
  const s = S.st.settings; const v = Music.set().vol + (d.d === '1' ? 10 : -10);
  s.musicVol = Math.max(0, Math.min(100, v)); S.notify(); Music.tick(); UI.refresh();
};
A.musicSkip = function () { Music.unlock(); if (!Music.set().on) return UI.toast('Najprv zapni soundtrack.'); if (Music.ctx) Music.next(true); };

/* ---------- O hre: autori hudby ---------- */
(function () {
  const orig = UI.screens.about;
  UI.screens.about = function () {
    const h = orig.apply(this, arguments);
    const cr = '<h4>🎵 Hudba</h4><ul class="list">' + Music.TRACKS.map(t => '<li><b>' + U.esc(t.t) + '</b> – ' + U.esc(t.a) + '</li>').join('') + '</ul><p class="muted small">Hudba: Infraction (inaudio.org). Všetky práva patria autorom.</p>';
    return h.replace('<h4>Offline a updaty</h4>', cr + '<h4>Offline a updaty</h4>');
  };
})();
