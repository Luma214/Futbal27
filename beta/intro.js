/* =====================================================================
   Football 27 – Úvodná obrazovka updatu (od v1.6.3, od v1.7 pri každom update)
   Tma → svetlo reflektora → logo → fotka autora → VEĽKÝ UPDATE 1.3–1.6
   → 4 karty noviniek → HRAŤ. Raz pre každého hráča, znova v „O hre“.
   ===================================================================== */
'use strict';
const Intro = {
  IMG: 'img/intro-michal.jpg',
  /* novinky ku každému updatu – úvod sa ukáže raz po každej verzii, ktorá tu má záznam */
  NOTES: {
    '1.7.0': { t: 'NOVÝ VZHĽAD', items: [
      ['🏟️', 'Vzhľad', 'Štadión, sklenené panely, záložky hore'],
      ['🎁', 'Balíčky', 'Tunel, zástavy a žiariaca karta ako vo FIFA'],
      ['📦', 'Nové predmety', 'Ponechať, na trh, rýchly predaj'],
      ['📋', 'Úlohy a Tím', 'Úlohy s odmenou, veľká formácia']
    ] },
    '1.8.0': { t: 'NOVÁ SEZÓNA', items: [
      ['🏆', 'Súťaže', 'Online Divízie, Champions, ligy a turnaj'],
      ['📈', 'Sezónny pas', '50 úrovní, sezóny po 6 týždňoch'],
      ['🔄', 'Výmena a album', 'Karty s priateľmi, album, wishlist'],
      ['🌟', 'Karty 92–99', 'Promá podľa kalendára, TOTY, Prime Ikony']
    ] },
    '1.8.5': { t: 'KONZOLA A VÝZVY', items: [
      ['🎮', 'Konzola', 'L1/R1 menu, výber hneď, všetko na šírku'],
      ['📝', 'Draft ako vo FIFA', 'Celé ihrisko, 1 z 5 so zmenou chémie'],
      ['🏠', 'Domov', 'Všetky ponuky, △ = pokračovať v hre'],
      ['🧩', 'Výzvy (SBC)', 'Filtre, chémia a múdrejšie Doplniť']
    ] },
    '1.8.6': { t: 'HROMADNÝ VÝBER', items: [
      ['☑', 'Vybrať viac', 'Všetko, bronzoví, duplikáty…'],
      ['💰', 'Naraz', 'Rýchly predaj, listina, klub, úložisko'],
      ['📦', 'Viac miesta', 'Úložisko SBC 1 500, listina 500'],
      ['🧩', 'Výzvy', 'Doplniť berie najprv Nepriradené']
    ] },
    '1.8.7': { t: 'DARČEKY', items: [
      ['🎁', 'Darčeky', 'Mince, FC Pointy, balíčky aj hráči'],
      ['📬', 'Pri otvorení', 'Darček ťa počká, prevezmeš ťuknutím'],
      ['☑', 'Hromadný výber', 'Predaj a presun viac hráčov naraz'],
      ['📦', 'Viac miesta', 'Úložisko SBC 1 500, listina 500']
    ] },
    '1.8.8': { t: 'TÍM AKO VO FC', items: [
      ['🏟️', 'Štadión', 'Nočný štadión v pozadí celej hry'],
      ['⭕', 'Kruhové menu', 'Ťukni na hráča – všetky akcie okolo'],
      ['🔄', 'Výmena', 'Veľké karty s porovnaním +/−'],
      ['🙂', 'Postavičky', 'Každý hráč a hráčka má svoju tvár']
    ] },
    '1.8.9': { t: 'KONZOLA VYLADENÁ', items: [
      ['🪑', 'Náhradníci', 'Tvár, rating, pozícia – karta vyskočí'],
      ['👕', 'Ihrisko', 'Viac miesta, karty sa neprekrývajú'],
      ['⭕', 'Kruhové menu', 'Údaje vľavo, kruh vpravo'],
      ['🎮', 'Okná', 'V strede, menšie, bez skákania']
    ] },
    '1.9.0': { t: 'HRA NA POČÍTAČI', items: [
      ['🖥️', 'Celá obrazovka', 'Na PC vyzerá hra ako na konzole'],
      ['🖱️', 'Myš', 'Zvýraznenie, ťahanie, kruhové menu'],
      ['⌨️', 'Klávesnica', 'Esc späť · Q/E záložky · 1–6 menu'],
      ['📐', 'Veľkosť', 'Nastavenia → Režim počítača']
    ] },
    '1.9.1': { t: 'NOVÉ KARTY', items: [
      ['🛡️', 'Štít', 'Nový tvar s dvojitým rámom'],
      ['🎨', 'Edície', 'Každá edícia vlastné farby a textúru'],
      ['👤', 'Silueta', 'Čistý tieň hráča namiesto tváre'],
      ['📊', 'Štatistiky', 'Prehľadne v dvoch stĺpcoch']
    ] },
    '1.9.2': { t: 'SQUAD BUILDER SHOWDOWN', items: [
      ['🎡', 'Koleso šťastia', 'Podmienka pre každé kolo'],
      ['🤫', 'Tajný výber', 'Hráči z celej hry, rovnaké šance'],
      ['❓', 'Hádanie', 'Uhádnutý hráč = bronzový'],
      ['🏠', 'Online aj Spolu', 'Hraj s kamarátom či rodinou']
    ] }
  },
  el: null, timers: [], done: false
};
/* posledný update s novinkami (opravy typu 1.7.1 úvod nemajú, ale kto nevidel 1.7.0, uvidí ho) */
/* od 1.8.4: úvod má KAŽDÝ update – keď chýba vlastný záznam, zoberie sa zo zoznamu „Čo je nové“ */
Intro.ver = () => (Intro.NOTES[C.VERSION] || (C.CHANGELOG && C.CHANGELOG[C.VERSION])) ? C.VERSION : Object.keys(Intro.NOTES).pop();
Intro.note = () => {
  const v = Intro.ver(); if (Intro.NOTES[v]) return Intro.NOTES[v];
  return { t: 'NOVÝ UPDATE', items: C.CHANGELOG[v].slice(0, 4).map(x => { const m = x.match(/^(\S+)\s+(.*)$/) || ['', '🆕', x]; const p = m[2].split(/ – | - |: /); return [m[1], p[0], p.slice(1).join(' – ')]; }) };
};
Intro.ID = 'u' + Intro.ver();
Intro.isBeta = () => /\/beta\//.test(location.pathname);
Intro.img = () => (Intro.isBeta() ? '../' : '') + Intro.IMG;

Intro.css = `
#intro{position:fixed;inset:0;z-index:9999;background:#000;overflow:hidden;color:#fff;font-family:'Barlow Condensed','Barlow',sans-serif;-webkit-user-select:none;user-select:none;touch-action:manipulation}
#intro *{box-sizing:border-box}
#intro .io-beam{position:absolute;top:-30%;left:-60%;width:45%;height:160%;transform:rotate(18deg) translateX(-60%);background:linear-gradient(90deg,transparent,rgba(190,255,235,.10) 35%,rgba(235,255,248,.42) 50%,rgba(190,255,235,.10) 65%,transparent);filter:blur(6px);opacity:0;pointer-events:none;z-index:4}
#intro.s1 .io-beam{animation:ioBeam 1.35s cubic-bezier(.5,0,.3,1) forwards}
@keyframes ioBeam{0%{opacity:0;transform:rotate(18deg) translateX(-60%)}15%{opacity:1}85%{opacity:1}100%{opacity:0;transform:rotate(18deg) translateX(420%)}}
#intro .io-logo{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-weight:900;font-style:italic;font-size:44px;letter-spacing:.02em;opacity:0;z-index:5;pointer-events:none}
#intro .io-logo b{color:var(--acc,#3ef0b4);margin-left:.18em;text-shadow:0 0 18px #3ef0b4aa}
#intro.s1 .io-logo{animation:ioLogo 1.5s ease forwards .25s}
@keyframes ioLogo{0%{opacity:0;transform:scale(.92);filter:blur(8px)}30%{opacity:1;transform:scale(1);filter:blur(0)}70%{opacity:1}100%{opacity:0;transform:scale(1.06);filter:blur(4px)}}
#intro .io-ph{position:absolute;left:0;right:0;top:0;height:100%;overflow:hidden;opacity:0;transition:opacity 1.1s ease,height 1s cubic-bezier(.6,0,.2,1);z-index:1}
#intro .io-ph img{width:100%;height:100%;object-fit:cover;object-position:50% 38%;transform:scale(1.14);filter:brightness(.15) saturate(.8);transition:transform 9s cubic-bezier(.2,.6,.3,1),filter 1.6s ease}
#intro .io-ph::after{content:'';position:absolute;inset:0;background:linear-gradient(180deg,rgba(0,0,0,.25) 0%,transparent 22%,transparent 60%,#000 100%)}
#intro .io-glow{position:absolute;left:50%;top:62%;width:90%;height:45%;transform:translate(-50%,-50%);background:radial-gradient(closest-side,rgba(62,240,180,.38),rgba(62,240,180,.12) 55%,transparent);mix-blend-mode:screen;opacity:0;z-index:2;pointer-events:none}
#intro.s2 .io-ph{opacity:1}
#intro.s2 .io-ph img{transform:scale(1.0);filter:brightness(1) saturate(1.05)}
#intro.s2 .io-glow{animation:ioGlow 3s ease-in-out infinite 1s}
@keyframes ioGlow{0%,100%{opacity:.35}50%{opacity:.85}}
#intro .io-pt{position:absolute;width:3px;height:3px;border-radius:50%;background:#bfffe9;box-shadow:0 0 6px #3ef0b4;opacity:0;z-index:3;pointer-events:none}
#intro.s2 .io-pt{animation:ioPt linear infinite}
@keyframes ioPt{0%{opacity:0;transform:translateY(0)}15%{opacity:.9}100%{opacity:0;transform:translateY(-140px)}}
#intro .io-hero{position:absolute;left:0;right:0;top:78%;text-align:center;opacity:0;z-index:6;transition:top .9s cubic-bezier(.6,0,.2,1)}
#intro .io-hero small{display:block;font-size:15px;font-weight:800;letter-spacing:.32em;color:var(--acc,#3ef0b4);text-shadow:0 0 12px #3ef0b488}
#intro .io-hero big{display:inline-block;max-width:none;white-space:nowrap;font-size:min(54px,12.5vw);font-weight:900;font-style:italic;line-height:.95;text-shadow:0 4px 24px #000c}
#intro.s3 .io-hero{animation:ioSlam .5s cubic-bezier(.2,1.4,.4,1) forwards}
@keyframes ioSlam{0%{opacity:0;transform:scale(2.6)}60%{opacity:1}100%{opacity:1;transform:scale(1)}}
#intro.shake{animation:ioShake .35s ease}
@keyframes ioShake{0%,100%{transform:none}20%{transform:translate(-6px,3px)}40%{transform:translate(5px,-4px)}60%{transform:translate(-3px,2px)}80%{transform:translate(2px,-1px)}}
#intro.s4 .io-ph{height:54%}
#intro.s4 .io-hero{top:calc(54% + 2px)}
#intro .io-cards{position:absolute;left:14px;right:14px;top:calc(54% + 84px);display:grid;grid-template-columns:1fr 1fr;gap:8px;z-index:6}
#intro .io-c{display:flex;gap:8px;align-items:center;padding:9px 10px;border-radius:12px;background:linear-gradient(135deg,#ffffff14,#ffffff06);border:1px solid #3ef0b433;opacity:0;transform:translateY(24px);transition:opacity .45s ease,transform .5s cubic-bezier(.2,1.3,.4,1)}
#intro .io-c.on{opacity:1;transform:none}
#intro .io-c i{font-style:normal;font-size:24px;line-height:1}
#intro .io-c b{display:block;color:var(--acc,#3ef0b4);font-size:15px;font-weight:900}
#intro .io-c span{display:block;font-family:'Barlow',sans-serif;font-size:12.5px;line-height:1.2;color:#dfe9ef}
#intro .io-go{position:absolute;left:50%;bottom:calc(18px + env(safe-area-inset-bottom,0px));transform:translate(-50%,20px);min-width:200px;padding:13px 30px;border:0;border-radius:14px;background:var(--acc,#3ef0b4);color:#04201a;font-family:'Barlow Condensed',sans-serif;font-size:22px;font-weight:900;letter-spacing:.06em;opacity:0;z-index:7;transition:opacity .4s,transform .5s cubic-bezier(.2,1.4,.4,1);box-shadow:0 0 0 0 #3ef0b4aa}
#intro .io-go.on{opacity:1;transform:translate(-50%,0);animation:ioPulse 1.6s ease-out infinite .6s}
#intro .io-go kbd{display:none;margin-right:8px;font-family:inherit}
html.pad-on #intro .io-go kbd{display:inline}
@keyframes ioPulse{0%{box-shadow:0 0 0 0 #3ef0b499}100%{box-shadow:0 0 0 18px #3ef0b400}}
#intro .io-skip{position:absolute;right:14px;top:calc(12px + env(safe-area-inset-top,0px));z-index:8;font-family:'Barlow',sans-serif;font-size:12px;color:#ffffffaa;padding:6px 10px;border-radius:20px;background:#00000066}
#intro.end .io-skip{display:none}
#intro .io-all{position:absolute;right:calc(14px + env(safe-area-inset-right,0px));top:calc(12px + env(safe-area-inset-top,0px));z-index:8;border:1px solid #3ef0b466;border-radius:20px;background:#00000080;color:#fff;font-family:'Barlow Condensed',sans-serif;font-size:15px;font-weight:800;letter-spacing:.04em;padding:7px 14px;opacity:0;pointer-events:none;transition:opacity .4s}
#intro .io-all.on{opacity:1;pointer-events:auto}
#intro .io-all kbd{display:none;margin-right:6px;font-family:inherit;color:var(--acc,#3ef0b4)}
html.pad-on #intro .io-all kbd{display:inline}
#intro.out{opacity:0;transform:scale(1.04);transition:opacity .45s ease,transform .45s ease}
@media (orientation:landscape) and (max-height:600px){
 #intro .io-ph,#intro.s4 .io-ph{width:44%;height:100%;right:auto}
 #intro .io-ph::after{background:linear-gradient(90deg,transparent 60%,#000 100%)}
 #intro .io-glow{left:22%;width:44%}
 #intro .io-hero,#intro.s4 .io-hero{left:44%;top:calc(8px + env(safe-area-inset-top,0px));padding-top:10px}
 #intro .io-hero big{font-size:46px}
 #intro .io-cards{left:calc(44% + 18px);right:calc(18px + env(safe-area-inset-right,0px));top:96px}
 #intro .io-skip{top:auto;right:auto;left:12px;bottom:calc(10px + env(safe-area-inset-bottom,0px))}
 #intro .io-go{left:72%;bottom:calc(14px + env(safe-area-inset-bottom,0px))}
 #intro .io-all{top:auto;right:auto;left:calc(12px + env(safe-area-inset-left,0px));bottom:calc(12px + env(safe-area-inset-bottom,0px))}
}
@media (max-height:680px) and (orientation:portrait){
 #intro .io-hero big{font-size:46px}
 #intro.s4 .io-ph{height:50%}
 #intro.s4 .io-hero{top:calc(50% + 2px)}
 #intro .io-cards{top:calc(50% + 72px)}
 #intro .io-c{padding:7px 8px}
}
html.lite #intro .io-pt{display:none}
html.lite #intro.s1 .io-beam{animation-duration:1.35s!important}
html.lite #intro.s1 .io-logo{animation-duration:1.5s!important}
html.lite #intro.s2 .io-glow{animation-duration:3s!important;animation-iteration-count:infinite!important}
html.lite #intro.s3 .io-hero{animation-duration:.5s!important}
html.lite #intro.shake{animation-duration:.35s!important}
html.lite #intro .io-ph{transition-duration:1.1s,1s!important}
html.lite #intro .io-ph img{transition-duration:9s,1.6s!important}
html.lite #intro .io-hero{transition-duration:.9s!important}
html.lite #intro .io-c{transition-duration:.45s,.5s!important}
html.lite #intro .io-go{transition-duration:.4s,.5s!important}
html.lite #intro .io-all{transition-duration:.4s!important}
html.lite #intro .io-go.on{animation-duration:1.6s!important;animation-iteration-count:infinite!important}
html.lite #intro.out{transition-duration:.45s!important}
@media (prefers-reduced-motion:reduce){#intro *{animation-duration:.01s!important;transition-duration:.01s!important}}
`;

Intro.show = function () {
  if (Intro.el) return;
  if (!U.$('#intro-css')) { const st = document.createElement('style'); st.id = 'intro-css'; st.textContent = Intro.css; document.head.appendChild(st); }
  const pts = UI.isLite && UI.isLite() ? '' : Array.from({ length: 18 }, () =>
    '<i class="io-pt" style="left:' + (8 + Math.random() * 84).toFixed(1) + '%;top:' + (35 + Math.random() * 45).toFixed(1) + '%;animation-duration:' + (2.6 + Math.random() * 3).toFixed(2) + 's;animation-delay:' + (Math.random() * 3).toFixed(2) + 's"></i>').join('');
  const el = document.createElement('div');
  el.id = 'intro';
  el.innerHTML =
    '<div class="io-ph"><img src="' + Intro.img() + '" alt=""></div><div class="io-glow"></div>' + pts +
    '<div class="io-beam"></div><div class="io-logo">FOOTBALL<b>27</b></div>' +
    '<div class="io-hero"><small>UPDATE ' + U.esc(Intro.ver().replace(/\.0$/, '')) + '</small><big>' + U.esc(Intro.note().t) + '</big></div>' +
    '<div class="io-cards">' + Intro.note().items.map(x => '<div class="io-c"><i>' + x[0] + '</i><div><b>' + U.esc(x[1]) + '</b><span>' + U.esc(x[2]) + '</span></div></div>').join('') + '</div>' +
    '<button class="io-go"><kbd>✕</kbd>HRAŤ</button><button class="io-all"><kbd>△</kbd>Všetky novinky</button><div class="io-skip">Ťukni pre preskočenie</div>';
  document.body.appendChild(el);
  /* nadpis sa vždy zmestí na šírku (dlhé názvy, malé telefóny, náhradné písmo) */
  const fit = () => { const bg = el.querySelector('.io-hero big'); if (!bg) return; bg.style.fontSize = ''; let fs = parseFloat(getComputedStyle(bg).fontSize), n = 0; const max = bg.parentElement.clientWidth - 16; while (bg.offsetWidth > max && fs > 22 && n++ < 40) { fs -= 1; bg.style.fontSize = fs + 'px'; } };
  fit(); if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
  el._fit = fit; window.addEventListener('resize', fit);
  Intro.el = el; Intro.done = false; Intro.timers = [];
  el.addEventListener('click', e => { if (e.target.closest('.io-all') && Intro.done) return Intro.all(); if (e.target.closest('.io-go') && Intro.done) return Intro.close(); Intro.next(); });
  const img = el.querySelector('img');
  const start = () => {
    const at = (ms, fn) => Intro.timers.push(setTimeout(fn, ms));
    requestAnimationFrame(() => el.classList.add('s1'));
    at(1500, () => el.classList.add('s2'));
    at(2900, () => { el.classList.add('s3'); Intro.thump(); });
    at(4300, () => el.classList.add('s4'));
    U.$$('.io-c', el).forEach((c, i) => at(5000 + i * 380, () => c.classList.add('on')));
    at(5000 + 4 * 380 + 200, Intro.finish);
  };
  if (img.complete) start(); else { img.onload = start; img.onerror = start; Intro.timers.push(setTimeout(() => { img.onload = null; start(); }, 2500)); }
};
Intro.thump = function () {
  const el = Intro.el; if (!el) return;
  el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake');
  if (typeof Pad !== 'undefined' && Pad.on && Pad.rumble) Pad.rumble(220, 0.8);
  try { navigator.vibrate && navigator.vibrate(40); } catch (e) {}
};
Intro.finish = function () {
  const el = Intro.el; if (!el || Intro.done) return;
  Intro.timers.forEach(clearTimeout); Intro.timers = [];
  el.classList.add('s1', 's2', 's3', 's4', 'end');
  U.$$('.io-c', el).forEach(c => c.classList.add('on'));
  el.querySelector('.io-go').classList.add('on');
  const al = el.querySelector('.io-all'); if (al) al.classList.add('on');
  Intro.done = true;
};
Intro.next = function () { if (Intro.done) Intro.close(); else Intro.finish(); };
Intro.close = function () {
  const el = Intro.el; if (!el) return;
  Intro.timers.forEach(clearTimeout); Intro.timers = [];
  el.classList.add('out');
  if (el._fit) window.removeEventListener('resize', el._fit);
  Intro.el = null;
  setTimeout(() => el.remove(), 480);
};
A.introShow = () => Intro.show();
Intro.all = function () { Intro.close(); setTimeout(() => A.whatsNew && A.whatsNew(), 500); };

/* ovládač: ✕ / ◯ / Options = ďalej, kým je úvod otvorený */
(function () {
  if (typeof Pad === 'undefined' || !Pad.press) return;
  const orig = Pad.press;
  Pad.press = function (i) {
    if (Intro.el) { if (i === 1 && !Intro.done) return Intro.finish(); if (i === 3 && Intro.done) return Intro.all(); if ([0, 1, 9].includes(i)) return Intro.next(); return; }
    return orig.apply(this, arguments);
  };
})();

/* tlačidlo v „O hre“ */
(function () {
  const orig = UI.screens.about;
  UI.screens.about = function () {
    const h = orig.apply(this, arguments);
    return h.replace('<h4>Požiadavky</h4>', '<p><button class="btn ghost sm" data-act="introShow">▶ Úvod posledného updatu</button></p><h4>Požiadavky</h4>');
  };
})();

/* po štarte: raz pre každého existujúceho hráča (v bete vždy) */
setTimeout(function introBoot() {
  if (!S.st || !S.st.started || U.$('#loading')) return setTimeout(introBoot, 600);
  const isNew = !S.st.tut && !((S.st.stats && S.st.stats.matches) > 0) && !(S.st.lvl > 1);
  if (Intro.isBeta()) { if (!isNew) Intro.show(); return; }
  if (S.st.introSeen === Intro.ID) return;
  S.st.introSeen = Intro.ID; S.save();
  if (!isNew) Intro.show();
}, 700);
