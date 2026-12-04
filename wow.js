/* =====================================================================
   Football 27 – WOW (v1.6)
   Walkout+, zdieľanie karty a zostavy, najlepšie ťahy, štatistiky kariet,
   profil klubu (logo, dresy, zbierka), úvod pre nových, O hre, Čo je nové.
   ===================================================================== */
'use strict';
C.CHANGELOG = {
  '1.9.2': ['🎡 Nový režim Squad Builder Showdown (Hrať): koleso šťastia určí podmienku, hráčov vyberáš potajomky z celej hry a súper hádá – uhádnutý hráč sa zmení na bronzového', '🌍 Online s náhodným hráčom alebo priateľom – otázky áno/nie cez hotové tlačidlá, hra odpovedá pravdivo sama', '🏠 Spolu – pre kamarátov a rodinu, otázky sa pýtate ústne', '🧒 Sprievodca krok za krokom aj pre úplných začiatočníkov a pravidlá kedykoľvek pod 📖', '🤝 Férové: koleso točí server, výbery sú tajné, rovnaké šance pre všetkých a nič sa neberie ani nedáva'],
  '1.9.1': ['🛡️ Nové karty: štítový tvar s dvojitým rámom a odznakom navrchu', '🎨 Všetky edície prefarbené – bronz, striebro, zlato (aj vzácne), Ikona, Hrdina, Tím týždňa, Hráč mesiaca, promo edície, Tím sezóny, Tím roka, Sieň slávy, Evolúcia', '👤 Namiesto kreslených tvárí čistý tieň hráča – rating, pozícia, meno, edícia, štatistiky a chémia ostávajú', '📊 Štatistiky na karte prehľadne v dvoch stĺpcoch'],
  '1.9.0': ['🖥️ Režim počítača: na PC hra vyzerá ako na konzole – celá obrazovka, veľké menu, Tím, výzvy, obchod aj zápas cez celú šírku', '🖱️ Ovládanie myšou: zvýraznenie pri prejdení, kliknutie na hráča otvorí kruhové menu, hráčov môžeš ťahať', '⌨️ Klávesnica: Esc späť a zavrieť okno, Q/E prepínanie záložiek, 1–6 priamo menu', '📐 Nastavenia → Režim počítača: Automaticky/Zapnutý/Vypnutý a veľkosť rozhrania', '📋 Dlhé zoznamy (súperi, odmeny, úrovne, album) v dvoch stĺpcoch', '⚽ Zápas na PC s veľkým ihriskom, otváranie balíčka so všetkými kartami vedľa seba'],
  '1.8.9': ['🪑 Náhradníci s tvárou, ratingom a pozíciou – pri výbere karta vyskočí', '👕 Viac miesta na ihrisku, karty sa neprekrývajú', '⭕ Kruhové menu prehľadnejšie – údaje vľavo, kruh vpravo', '🎮 Okná na šírku v strede, menšie a bez skákania zdola'],
  '1.8.8': ['🏟️ Nočný štadión v pozadí celej hry', '👕 Tím ako vo FC – ihrisko v perspektíve, rozpis súhry, štatistiky hráča, lavička dole', '⭕ Ťuk na hráča = kruhové menu: vymeniť, presunúť, detail, pozícia, predaj, listina, cena', '🔄 Výmena hráča s veľkými kartami a porovnaním +/−', '🙂 Každý hráč a hráčka má vlastnú postavičku', '🎮 Nové tlačidlá PlayStationu a čistejšie oznámenia v menu'],
  '1.8.7': ['🎁 Darčeky od admina – mince, FC Pointy, balíčky a hráči', '📬 Darček príde pri ďalšom otvorení hry, prevezmeš ho jedným ťuknutím', '🔒 Darček sa dá prevziať len raz'],
  '1.8.6': ['☑ Hromadný výber v Nepriradených, Úložisku SBC a Hráčoch – Označiť všetko alebo skupinu (bronzoví, strieborní, duplikáty…)', '💰 Rýchly predaj, na prestupovú listinu, do klubu alebo do úložiska naraz', '📦 Úložisko SBC až 1 500 hráčov, prestupová listina 500', '🧩 Doplniť vo výzvach berie najprv hráčov z Nepriradených a Úložiska', '⚡ Dlhé zoznamy sa načítavajú po častiach – bez sekania', '🎮 Ovládač: ▢ vybrať viac, △ akcie, ◯ hotovo', '🔧 Oprava: „Všetko znovu na trh“ funguje aj pri plnej prestupovej listine'],
  '1.8.5': ['🎬 Úvodné okno sa ukáže pri každom update', '🆕 Čo je nové – aktuálna verzia aj všetky staršie', '🎵 Okienko Práve hrá na šírku opravené', '📱 Kontrola na iPhone, Androide aj s ovládačom na šírku'],
  '1.8.4': ['🧩 Výzvy (SBC) ako vo FIFA – výber hráča z klubu s filtrami (pozícia, liga, klub, národnosť, rating, kvalita, vzácnosť)', '⚗️ Pri každom hráčovi vidíš, ako zmení chémiu a rating tímu', '✨ Múdrejšie Doplniť – pozície, chémia, rating, najprv lacní hráči; povie, čo chýba', '👕 Rovnaký výber aj v Tím → Nahradiť (L3 = filtre)'],
  '1.8.3': ['🏠 Domov – Zobraziť všetky ponuky, ◀ ▶ a samé striedanie ponúk', '△ Pokračovať v poslednom režime jedným tlačidlom', '📱 Domov, Klub, Logo a dresy aj Detail karty upravené na šírku', '💬 Hlášky dole, oprava lišty tlačidiel ovládača'],
  '1.8.2': ['📝 Draft ako vo FIFA – celé ihrisko, výber 1 z 5 so zmenou chémie, 7 náhradníkov', '🔁 Výmeny hráčov v drafte aj medzi zápasmi', '⚡ Rýchlejšie karty, bez blikania a ochrana pred dvojklikom', '🎯 Rámik výberu sa už neoreže'],
  '1.8.1': ['🎮 Konzolový režim – jeden horný riadok, L1/R1 vždy menu, D-pad v obsahu', '🎯 Výber hneď po otvorení a v strede obrazovky', '🧩 Výzvy (SBC) na šírku, filtre hráčov pod L3', '👕 Väčšie ihrisko v Tíme'],
  '1.8.0': ['🏆 Online Divízie, Champions, vlastné ligy a týždenný turnaj', '📈 Sezónny pas – 50 úrovní, sezóny po 6 týždňoch', '🔄 Výmena kariet s priateľmi, album a wishlist', '🌟 Karty 92–99, promá podľa kalendára, TOTY a Prime Ikony', '🤝 Online draft s kamarátom'],
  '1.7.0': ['🏟️ Nový vzhľad – štadión, sklenené panely, záložky hore', '🎁 Balíčky ako vo FIFA – tunel, zástavy, žiariaca karta', '📦 Nové predmety – ponechať, na trh, rýchly predaj', '📋 Úlohy s odmenou a veľká formácia v Tíme'],
  '1.6.0': ['🎬 Nový walkout pri vzácnych hráčoch', '📸 Zdieľaj kartu a zostavu na Instagram', '🏆 Najlepšie ťahy z balíčkov', '📊 Štatistiky každého hráča (góly, asistencie, známky)', '🛡️ Vlastné logo a dresy klubu + percento zbierky', '🎮 Ovládač PS5 / Xbox s lištou tlačidiel ako vo FIFA', '📱 Režim na šírku', 'ℹ️ Obrazovka O hre']
};


/* ---------- najlepšie ťahy ---------- */
(function () {
  const orig = Packs.receive;
  Packs.receive = function (res) {
    const out = orig.apply(this, arguments);
    try {
      S.st.pulls = S.st.pulls || [];
      for (const k of res.cards || []) { const c = Cards.get(k); if (c && (c.r >= 84 || c.special || c.legend)) S.st.pulls.push({ k, r: c.r, at: Date.now(), p: res.key || res.pack || '' }); }
      S.st.pulls.sort((a, b) => b.r - a.r || b.at - a.at); S.st.pulls = S.st.pulls.slice(0, 30);
    } catch (e) {}
    return out;
  };
})();

/* ---------- štatistiky kariet ---------- */
(function () {
  const orig = Modes.finish;
  Modes.finish = function () {
    const m = S.st.match;
    const out = orig.apply(this, arguments);
    try {
      if (out && m && m.home && m.home.uids && m.res && m.mode !== 'friendly') {
        S.st.cstats = S.st.cstats || {};
        const add = (u, g, a, rt, motm) => { if (!u) return; const s = S.st.cstats[u] = S.st.cstats[u] || { m: 0, g: 0, a: 0, rs: 0, motm: 0 }; s.m++; s.g += g; s.a += a; s.rs += rt; s.motm += motm ? 1 : 0; };
        m.home.uids.forEach((u, i) => add(u, (m.res.pl[0][i] || {}).g || 0, (m.res.pl[0][i] || {}).a || 0, m.res.ratings[0][i] || 6, m.res.motm.t === 0 && m.res.motm.i === i));
        (m.subs || []).forEach(sb => add(sb.outU, 0, 0, sb.rt || 6, false));
      }
    } catch (e) {}
    return out;
  };
})();
UI.cstat = u => (S.st.cstats || {})[u];
(function () {
  const orig = UI.cardDetail;
  UI.cardDetail = function (ref, ctx) {
    orig.apply(this, arguments);
    const mod = UI.modalStack[UI.modalStack.length - 1]; if (!mod) return;
    const box = mod.querySelector('.modal-in'); if (!box) return;
    const s = ref.u ? UI.cstat(ref.u) : null;
    const k = ref.u ? (S.item(ref.u) || {}).k : ref.k;
    const html = (s && s.m ? '<div class="cstat"><div><b>' + s.m + '</b><span>Zápasy</span></div><div><b>' + s.g + '</b><span>Góly</span></div><div><b>' + s.a + '</b><span>Asist.</span></div><div><b>' + (s.rs / s.m).toFixed(1) + '</b><span>Ø známka</span></div><div><b>' + s.motm + '</b><span>Hráč zápasu</span></div></div>' : '') +
      '<div class="row gap"><button class="btn ghost" data-act="shareCard" data-k="' + U.esc(k || '') + '">📸 Zdieľať kartu</button><button class="btn ghost" data-act="padCompare" data-k="' + U.esc(k || '') + '">⚖ Porovnať</button></div>';
    box.insertAdjacentHTML('beforeend', html);
  };
})();

/* ---------- kreslenie (canvas) ---------- */
const Art = {};
Art.canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
Art.bg = function (x, w, h) { const g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#07131f'); g.addColorStop(1, '#0c3a3a'); x.fillStyle = g; x.fillRect(0, 0, w, h); };
Art.tierCol = c => c.legend ? ['#f7e7b0', '#b08d3c'] : c.special ? ['#ff6ad5', '#5b2bd6'] : c.tier === 'gold' ? ['#f3d36b', '#a8781e'] : c.tier === 'silver' ? ['#e4e9ee', '#8b97a3'] : ['#d9a273', '#7a4a26'];
Art.card = function (x, c, cx, cy, s) {
  const w = 420 * s, h = 600 * s, l = cx - w / 2, t = cy - h / 2;
  const [a, b] = Art.tierCol(c);
  const g = x.createLinearGradient(l, t, l + w, t + h); g.addColorStop(0, a); g.addColorStop(1, b);
  x.save(); x.beginPath();
  x.moveTo(l + w * 0.12, t); x.lineTo(l + w * 0.88, t); x.lineTo(l + w, t + h * 0.1); x.lineTo(l + w, t + h * 0.82); x.lineTo(l + w / 2, t + h); x.lineTo(l, t + h * 0.82); x.lineTo(l, t + h * 0.1); x.closePath();
  x.shadowColor = a; x.shadowBlur = 60 * s; x.fillStyle = g; x.fill(); x.restore();
  const dark = c.special ? '#ffffff' : '#1c1405';
  x.fillStyle = dark; x.textAlign = 'left';
  x.font = '900 ' + (110 * s) + 'px "Barlow Condensed", Arial'; x.fillText(String(c.r), l + 40 * s, t + 130 * s);
  x.font = '800 ' + (46 * s) + 'px "Barlow Condensed", Arial'; x.fillText(C.posSk(c.pos), l + 44 * s, t + 180 * s);
  x.textAlign = 'center'; x.font = '900 ' + (58 * s) + 'px "Barlow Condensed", Arial'; x.fillText((c.n || '').toUpperCase().slice(0, 16), cx, t + 370 * s);
  x.font = '600 ' + (26 * s) + 'px Barlow, Arial'; x.fillText((c.club || '').slice(0, 26), cx, t + 410 * s);
  const lab = c.pos === 'GK' ? C.FACETS_GK : C.FACETS;
  x.font = '800 ' + (34 * s) + 'px "Barlow Condensed", Arial';
  lab.forEach((n, i) => { const col = i % 3, row = Math.floor(i / 3); x.fillText(c.f[i] + ' ' + n, l + w * (0.22 + col * 0.28), t + (470 + row * 50) * s); });
  x.font = '700 ' + (24 * s) + 'px Barlow, Arial'; x.fillText(U.nationName ? U.nationName(c.nat) : '', cx, t + 570 * s);
};
Art.share = async function (canvas, name, title) {
  const blob = await new Promise(r => canvas.toBlob(r, 'image/png'));
  const file = new File([blob], name, { type: 'image/png' });
  try { if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title }); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click();
  UI.toast('Obrázok stiahnutý.', 'ok');
};
Art.footer = function (x, w, h) {
  x.textAlign = 'center'; x.fillStyle = '#3ef0b4'; x.font = 'italic 900 80px "Barlow Condensed", Arial'; x.fillText('FOOTBALL 27', w / 2, 130);
  x.fillStyle = '#2cc6ff'; x.font = '700 40px Barlow, Arial'; x.fillText('luma214.github.io/Futbal27', w / 2, h - 70);
};
A.shareCard = function (d) {
  const c = Cards.get(d.k); if (!c) return;
  const [cv, x] = Art.canvas(1080, 1920); Art.bg(x, 1080, 1920); Art.footer(x, 1080, 1920);
  x.fillStyle = '#ffffff'; x.font = '800 54px "Barlow Condensed", Arial'; x.textAlign = 'center'; x.fillText('V MOJOM KLUBE: ' + (S.st.name || '').toUpperCase(), 540, 260);
  Art.card(x, c, 540, 960, 1.6);
  const s = Object.entries(S.st.cstats || {}).find(([u]) => S.item(u) && S.item(u).k === d.k);
  if (s && s[1].m) { x.fillStyle = '#eef4f8'; x.font = '700 46px Barlow, Arial'; x.fillText(s[1].m + ' zápasov · ' + s[1].g + ' gólov · ' + s[1].a + ' asist.', 540, 1560); }
  Art.share(cv, 'Football27_' + (c.n || 'karta').replace(/\W+/g, '_') + '.png', c.n);
};
A.shareSquad = function () {
  const sq = S.squad(); const sc = S.squadCards(sq); const F = C.FORMATIONS[sq.f];
  const [cv, x] = Art.canvas(1080, 1920); Art.bg(x, 1080, 1920); Art.footer(x, 1080, 1920);
  x.textAlign = 'center'; x.fillStyle = '#fff'; x.font = '900 70px "Barlow Condensed", Arial'; x.fillText((S.st.name || '').toUpperCase(), 540, 250);
  x.fillStyle = '#8fa6b6'; x.font = '700 42px Barlow, Arial'; x.fillText(sq.f + ' · OVR ' + sc.tr + ' · súhra ' + sc.chem.total + '/33', 540, 315);
  const px = 90, py = 380, pw = 900, ph = 1360;
  const gr = x.createLinearGradient(0, py, 0, py + ph); gr.addColorStop(0, '#1d6b45'); gr.addColorStop(1, '#14523a'); x.fillStyle = gr;
  x.beginPath(); x.roundRect ? x.roundRect(px, py, pw, ph, 30) : x.rect(px, py, pw, ph); x.fill();
  x.strokeStyle = '#ffffff40'; x.lineWidth = 4; x.strokeRect(px + 20, py + 20, pw - 40, ph - 40); x.beginPath(); x.moveTo(px + 20, py + ph / 2); x.lineTo(px + pw - 20, py + ph / 2); x.stroke();
  x.beginPath(); x.arc(540, py + ph / 2, 110, 0, Math.PI * 2); x.stroke();
  F.forEach(([pos, fx, fy], i) => {
    const c = sc.cards[i]; if (!c) return;
    const cx = px + 60 + (fx / 100) * (pw - 120), cy = py + 70 + (fy / 100) * (ph - 140);
    Art.card(x, c, cx, cy, 0.36);
  });
  Art.share(cv, 'Football27_zostava.png', 'Moja zostava');
};
(function () {
  const orig = UI.screens.squad;
  UI.screens.squad = function () {
    const html = orig.apply(this, arguments);
    return html + '<div class="pad"><button class="btn wide ghost" data-act="shareSquad">📸 Zdieľať zostavu</button></div>';
  };
})();

/* ---------- porovnanie kariet ---------- */
A.padCompare = function (d) {
  const c = Cards.get(d.k); if (!c) return;
  const sq = S.squad(); const sc = S.squadCards(sq); const slots = C.FORMATIONS[sq.f].map(s => s[0]);
  let i = slots.findIndex((p, j) => sc.cards[j] && Cards.inPos(c, p) && sc.cards[j].k !== c.k);
  if (i < 0) i = sc.cards.findIndex(x => x && x.pos === c.pos && x.k !== c.k);
  let o = i >= 0 ? sc.cards[i] : null;
  if (!o) { /* karta je v zostave – porovnaj s najlepšou náhradou z klubu */
    const inXI = new Set(sc.cards.filter(Boolean).map(x => x.k));
    o = S.clubItems().map(it => S.card(it.u)).filter(x => x && !inXI.has(x.k) && x.k !== c.k && Cards.inPos(x, c.pos)).sort((a, b) => b.r - a.r)[0] || null;
  }
  if (!o) return UI.toast('Nemáš hráča na rovnakej pozícii na porovnanie.', 'err');
  const lab = c.pos === 'GK' ? C.FACETS_GK : C.FACETS;
  const row = (n, a, b) => '<tr><td class="' + (a > b ? 'up' : a < b ? 'dn' : '') + '">' + a + '</td><td>' + n + '</td><td class="' + (b > a ? 'up' : b < a ? 'dn' : '') + '">' + b + '</td></tr>';
  UI.modal('<h3>⚖ Porovnanie</h3><div class="cmp-h"><div>' + UI.card(c, 's') + '</div><span>vs</span><div>' + UI.card(o, 's') + '</div></div><table class="kv cmp">' + row('Rating', c.r, o.r) + lab.map((n, j) => row(n, c.f[j], o.f[j])).join('') + row('Slabšia noha', c.wf, o.wf) + row('Kľučky', c.sm, o.sm) + '</table>', { cls: 'sm' });
};

/* ---------- profil klubu: logo, dresy, zbierka ---------- */
C.CREST_SHAPES = { shield: 'Štít', round: 'Kruh', diamond: 'Diamant', square: 'Štvorec' };
C.CREST_COLORS = ['#3ef0b4', '#2cc6ff', '#e63946', '#f3c74d', '#7b2cbf', '#ff7f11', '#ffffff', '#111827', '#1d4ed8', '#16a34a', '#db2777', '#9ca3af'];
(function () {
  const oc = U.clubColors, ob = U.clubBadge;
  U.clubColors = function (club) { if (S.st && S.st.crest && club === S.st.name) return [S.st.crest.c1, S.st.crest.c2]; return oc.apply(this, arguments); };
  U.clubBadge = function (club, cls) { const h = ob.apply(this, arguments); return S.st && S.st.crest && club === S.st.name ? h.replace('class="crest ', 'class="crest cs-' + (S.st.crest.shape || 'shield') + ' ') : h; };
})();
UI.collection = function () {
  const owned = new Set(Object.keys(S.st.owned || {}).map(k => String(k).split('~')[0]));
  const total = DB.list.length;
  const byL = {};
  for (const c of DB.list) { const L = byL[c.league] = byL[c.league] || { n: 0, h: 0 }; L.n++; if (owned.has(String(c.id))) L.h++; }
  const have = DB.list.filter(c => owned.has(String(c.id))).length;
  return { have, total, pct: Math.round(have / total * 1000) / 10, byL };
};
(function () {
  const orig = UI.screens.club;
  UI.screens.club = function () {
    let html = orig.apply(this, arguments);
    const col = UI.collection();
    const extra = '<div class="club-ex"><div class="coll"><div class="coll-t"><b>Zbierka</b><span>' + U.fmt(col.have) + ' / ' + U.fmt(col.total) + ' (' + col.pct + ' %)</span></div>' + UI.bar(col.have, col.total) + '</div>' +
      '<div class="row gap"><button class="btn ghost sm" data-act="clubEdit">🛡️ Logo a dresy</button><button class="btn ghost sm" data-act="go" data-r="pulls">🏆 Najlepšie ťahy</button><button class="btn ghost sm" data-act="go" data-r="scorers">📊 Strelci</button></div></div>';
    return html.replace('<div class="grid2">', extra + '<div class="grid2">');
  };
})();
A.clubEdit = function () {
  const cr = S.st.crest || { c1: U.clubColors(S.st.name)[0], c2: U.clubColors(S.st.name)[1], shape: 'shield', k1: '#e63946', k2: '#ffffff' };
  UI._crest = Object.assign({}, cr);
  UI.crestModal();
};
UI.crestModal = function () {
  const cr = UI._crest;
  const sw = (key) => '<div class="sw-row">' + C.CREST_COLORS.map(c => '<i class="sw ' + (cr[key] === c ? 'on' : '') + '" style="background:' + c + '" data-act="crestSet" data-k="' + key + '" data-v="' + c + '"></i>').join('') + '</div>';
  const prev = '<span class="crest crest-xl cs-' + cr.shape + '" style="--c1:' + cr.c1 + ';--c2:' + cr.c2 + '"><b>' + U.esc(U.clubAbbr(S.st.name)) + '</b></span>';
  const kit = '<svg viewBox="0 0 60 60" class="kit"><path d="M18 6 L24 4 Q30 9 36 4 L42 6 L54 16 L48 25 L44 22 L44 56 L16 56 L16 22 L12 25 L6 16 Z" fill="' + cr.k1 + '" stroke="#0006"/><path d="M24 4 Q30 9 36 4" fill="none" stroke="' + cr.k2 + '" stroke-width="3"/><rect x="16" y="28" width="28" height="5" fill="' + cr.k2 + '"/></svg>';
  const html = '<h3>Logo a dresy</h3><div class="crest-prev">' + prev + kit + '</div><h4>Tvar loga</h4><div class="chips">' + Object.entries(C.CREST_SHAPES).map(([k, n]) => '<button class="chip ' + (cr.shape === k ? 'on' : '') + '" data-act="crestSet" data-k="shape" data-v="' + k + '">' + n + '</button>').join('') + '</div>' +
    '<h4>Farba loga</h4>' + sw('c1') + '<h4>Druhá farba</h4>' + sw('c2') + '<h4>Dres</h4>' + sw('k1') + '<h4>Doplnky dresu</h4>' + sw('k2') + '<button class="btn wide" data-act="crestSave">Uložiť</button>';
  const box = U.$('.modal.crest-m .modal-in'); if (box) box.innerHTML = html; else UI.modal(html, { cls: 'sm crest-m' });
};
A.crestSet = d => { UI._crest[d.k] = d.v; UI.crestModal(); };
A.crestSave = () => { S.st.crest = UI._crest; S.notify(); UI.closeAll(); UI.toast('Logo a dresy uložené.', 'ok'); UI.refresh(); };
UI.titles.pulls = 'Najlepšie ťahy'; UI.tabOf.pulls = 'club';
UI.screens.pulls = function () {
  const p = (S.st.pulls || []).slice(0, 10);
  if (!p.length) return '<div class="pad empty">Zatiaľ žiadne veľké ťahy. Hráči 84+, ikony a špeciálne karty z balíčkov sa ukážu tu.</div>';
  return '<div class="pad"><div class="pull-list">' + p.map((x, i) => { const c = Cards.get(x.k); return c ? '<div class="pull" data-act="cardInfo" data-k="' + U.esc(x.k) + '"><span class="pull-rk">' + (i + 1) + '.</span>' + UI.card(c, 's') + '<div><b>' + U.esc(c.n) + '</b><span class="muted small">' + new Date(x.at).toLocaleDateString('sk-SK') + '</span></div></div>' : ''; }).join('') + '</div></div>';
};
UI.titles.scorers = 'Štatistiky hráčov'; UI.tabOf.scorers = 'club';
UI.screens.scorers = function (sort) {
  sort = sort || 'g';
  const rows = Object.entries(S.st.cstats || {}).filter(([u]) => S.item(u)).map(([u, s]) => ({ u, c: S.card(u), s })).filter(x => x.c && x.s.m);
  const key = { g: x => x.s.g, a: x => x.s.a, m: x => x.s.m, r: x => x.s.rs / x.s.m };
  rows.sort((a, b) => key[sort](b) - key[sort](a));
  const tabs = [['g', 'Góly'], ['a', 'Asistencie'], ['m', 'Zápasy'], ['r', 'Ø známka']];
  return '<div class="tabs">' + tabs.map(([k, n]) => '<button class="' + (k === sort ? 'on' : '') + '" data-act="go" data-r="scorers" data-a="' + k + '">' + n + '</button>').join('') + '</div><div class="pad">' +
    (rows.length ? '<table class="kv sc-t"><tr><th>Hráč</th><th>Z</th><th>G</th><th>A</th><th>Ø</th></tr>' + rows.slice(0, 50).map(x => '<tr data-act="cardInfo" data-u="' + x.u + '"><td>' + U.esc(x.c.n) + '</td><td>' + x.s.m + '</td><td>' + x.s.g + '</td><td>' + x.s.a + '</td><td>' + (x.s.rs / x.s.m).toFixed(1) + '</td></tr>').join('') + '</table>' : '<p class="muted">Štatistiky sa zbierajú od verzie 1.6 – odohraj zápas.</p>') + '</div>';
};

/* ---------- O hre + Čo je nové ---------- */
UI.titles.about = 'O hre'; UI.tabOf.about = 'club';
UI.screens.about = function () {
  const save = (() => { try { return Math.round((localStorage.getItem(S.KEY) || '').length / 1024); } catch (e) { return '?'; } })();
  return '<div class="pad prose"><h3>Football 27 v' + C.VERSION + '</h3><p class="muted">Neoficiálna fanúšikovská hra – Ultimate Team na mobil. Autor: Michal Erdélyi.</p>' +
    '<h4>Požiadavky</h4><ul class="list"><li><b>iPhone:</b> iOS 15 alebo novší (Safari)</li><li><b>Android:</b> Android 9+ s Chrome</li><li>Odporúčané aspoň 3 GB RAM – na slabších telefónoch zapni Úsporný režim.</li></ul>' +
    '<h4>Veľkosť</h4><ul class="list"><li>Hra: približne 5 MB (prvé stiahnutie ~1,5 MB vďaka kompresii)</li><li>Tvoj save: ' + save + ' kB</li></ul>' +
    '<h4>Offline a updaty</h4><p>Po prvom spustení funguje hra aj bez internetu. Keď si online, update sa stiahne sám – stačí hru zavrieť a znova otvoriť. Online zápasy, cloud save a rebríček potrebujú internet.</p>' +
    '<h4>Pridať na plochu</h4><ul class="list"><li><b>iPhone:</b> Safari → Zdieľať → Pridať na plochu</li><li><b>Android:</b> Chrome → ⋮ → Pridať na plochu / Inštalovať aplikáciu</li></ul>' +
    '<p class="muted small"><a href="#" data-act="whatsNew">Čo je nové</a> · <a href="#" data-act="go" data-r="privacy">Ochrana súkromia</a></p></div>';
};
A.whatsNew = function (d) {
  const num = v => v.split('.').map(n => String(+n).padStart(3, '0')).join('.');
  const vers = Object.keys(C.CHANGELOG).sort((a, b) => num(b) < num(a) ? -1 : 1);
  const all = d && d.all;
  if (all) UI.closeAll();
  UI.modal('<h3>🆕 Čo je nové</h3>' + vers.slice(0, all ? 99 : 1).map(v => '<h4>Verzia ' + v + (v === C.VERSION ? ' <span class="muted small">(aktuálna)</span>' : '') + '</h4><ul class="list">' + C.CHANGELOG[v].map(x => '<li>' + U.esc(x) + '</li>').join('') + '</ul>').join('') +
    (!all && vers.length > 1 ? '<button class="btn wide ghost" data-act="whatsNew" data-all="1">Staršie verzie</button>' : '') + '<button class="btn wide" data-act="mclose">Super!</button>', { cls: 'sm' });
};
(function () {
  const orig = UI.screens.settings;
  UI.screens.settings = function () {
    const html = orig.apply(this, arguments);
    return html.replace('<h4>O hre</h4>', '<h4>O hre</h4><div class="row gap"><button class="btn ghost sm" data-act="go" data-r="about">ℹ️ O hre</button><button class="btn ghost sm" data-act="whatsNew">🆕 Čo je nové</button><button class="btn ghost sm" data-act="go" data-r="padhelp">🎮 Ovládač</button></div>');
  };
})();

/* ---------- úvod pre nových hráčov ---------- */
C.TUT = [
  ['👋 Vitaj v Football 27!', 'Toto je Ultimate Team na mobil. Zbieraš karty, skladáš tím a hráš zápasy. Prejdeme to za 1 minútu.', 'home'],
  ['🎁 Obchod', 'Každý deň máš v Obchode <b>Denný darček zadarmo</b>. Balíčky kupuješ za mince, ktoré zarábaš hraním.', 'store'],
  ['👕 Tvoj tím', 'Tu skladáš jedenástku. Ťukni na hráča a vymeň ho. <b>Súhra</b> (hráči z rovnakej ligy, klubu, národa) robí tím silnejším.', 'squad'],
  ['⚽ Hrať', 'Začni v <b>Squad Battles</b> proti AI. V zápase môžeš dať <b>⏸ Pauzu</b>, striedať a meniť taktiku. Na konci uvidíš, prečo si vyhral či prehral.', 'play'],
  ['🌐 Online a cloud', 'Prihlás sa cez Google (Klub → Nastavenia) – progres sa uloží do cloudu a môžeš hrať <b>naživo proti kamarátom</b>.', 'club'],
  ['🏁 Hotovo!', 'Za dokončenie úvodu dostávaš <b>5 000 mincí a zlatý balíček</b>. Veľa šťastia pri balíčkoch!', 'home']
];
UI.tutStep = function (i) {
  const t = C.TUT[i]; if (!t) return;
  UI.go(t[2], [], true);
  setTimeout(() => {
    UI.closeAll();
    const last = i === C.TUT.length - 1;
    UI.modal('<div class="tut"><div class="tut-dots">' + C.TUT.map((_, j) => '<i class="' + (j === i ? 'on' : '') + '"></i>').join('') + '</div><h3>' + t[0] + '</h3><p>' + t[1] + '</p><div class="row gap">' + (last ? '' : '<button class="btn ghost" data-act="tutSkip">Preskočiť</button>') + '<button class="btn" data-act="' + (last ? 'tutDone' : 'tutNext') + '" data-i="' + (i + 1) + '">' + (last ? 'Vyzdvihnúť odmenu' : 'Ďalej') + '</button></div></div>', { cls: 'sm tut-m', locked: true });
  }, 250);
};
A.tutNext = d => UI.tutStep(+d.i);
A.tutSkip = () => { S.st.tut = 'skip'; S.save(); UI.closeAll(); };
A.tutDone = () => { S.st.tut = 'done'; S.grant({ coins: 5000, pack: 'u_gold' }, 'Úvod'); S.notify(); UI.closeAll(); UI.updateHeader(); UI.toast('+5 000 mincí a zlatý balíček!', 'ok'); };

/* po štarte: úvod pre nového / Čo je nové pre existujúceho */
setTimeout(function wowBoot() {
  if (!S.st || !S.st.started || U.$('.modal') || U.$('#loading')) return setTimeout(wowBoot, 1500);
  if (!S.st.tut) {
    if ((S.st.stats.matches || 0) > 0 || S.st.lvl > 1) { S.st.tut = 'old'; }
    else { UI.tutStep(0); S.st.seenVer = C.VERSION; S.save(); return; }
  }
  /* novinky ukazuje úvodné okno updatu (intro.js) – tu len zapamätáme verziu */
  if (S.st.seenVer !== C.VERSION) { const show = !!C.CHANGELOG[C.VERSION] && typeof Intro === 'undefined'; S.st.seenVer = C.VERSION; S.save(); if (show) A.whatsNew(); }
}, 3000);
