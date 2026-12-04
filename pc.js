/* =====================================================================
   Football 27 – REŽIM POČÍTAČA (v1.9.0)
   Na počítači (myš, široké okno) hra beží v rozložení konzoly na celú
   obrazovku: celé rozhranie sa zväčší ako na PS5/TV (pevné plátno
   ~1100×620, ktoré sa prispôsobí oknu). Telefón sa nemení.
   Klávesnica: Esc späť / zavrieť, Q / E predchádzajúca / ďalšia záložka,
   1–6 priamo záložky menu.
   ===================================================================== */
'use strict';
const PC = { z: 1, fixed: new WeakSet() };
PC.mq = window.matchMedia('(hover: hover) and (pointer: fine) and (min-width: 960px) and (min-height: 540px)');
PC.get = (k, d) => { try { return localStorage.getItem('f27-' + k) || d; } catch (e) { return d; } };
PC.put = (k, v) => { try { localStorage.setItem('f27-' + k, v); } catch (e) {} };
PC.pref = () => PC.get('pc', 'auto');            /* auto | on | off */
PC.size = () => PC.get('pcsize', 'n');           /* s | n | l */
PC.on = () => { const p = PC.pref(); if (p === 'off') return false; if (p === 'on') return innerWidth >= 700 && innerHeight >= 420; return PC.mq.matches; };

/* výška logického plátna podľa veľkosti rozhrania */
PC.H = () => ({ s: 700, n: 620, l: 540 })[PC.size()] || 620;

/* vh/vw v CSS by pri zväčšení utiekli z obrazovky → prepočítajú sa cez premenné */
PC.fixSheets = function () {
  const re = /(-?\d*\.?\d+)(d|s|l)?(vh|vw)\b/g;
  const walk = rules => {
    for (const r of rules) {
      if (r.cssRules && !r.style) { walk(r.cssRules); continue; }
      if (!r.style) { if (r.cssRules) walk(r.cssRules); continue; }
      const st = r.style;
      for (let i = 0; i < st.length; i++) {
        const p = st[i]; const v = st.getPropertyValue(p);
        if (!v || v.indexOf('v') < 0 || !/\d(d|s|l)?v[hw]\b/.test(v)) continue;
        const nv = v.replace(re, (m, n, k, u) => 'calc(' + n + ' * var(--pc' + u + ', 1' + (k || '') + u + '))');
        st.setProperty(p, nv, st.getPropertyPriority(p));
      }
      if (r.cssRules) walk(r.cssRules);
    }
  };
  for (const sh of document.styleSheets) {
    if (PC.fixed.has(sh)) continue;
    let rules; try { rules = sh.cssRules; } catch (e) { continue; }
    if (!rules) continue;
    PC.fixed.add(sh);
    try { walk(rules); } catch (e) {}
  }
};

PC.apply = function () {
  const R = document.documentElement;
  const on = PC.on();
  const was = R.classList.contains('pc');
  if (on) {
    PC.fixSheets();
    const z = Math.max(1, Math.min(innerHeight / PC.H(), innerWidth / (PC.H() * 1.6)));
    PC.z = Math.round(z * 1000) / 1000;
    R.style.zoom = PC.z;
    R.style.setProperty('--pcvh', (innerHeight / PC.z / 100) + 'px');
    R.style.setProperty('--pcvw', (innerWidth / PC.z / 100) + 'px');
  } else {
    PC.z = 1;
    R.style.zoom = '';
    R.style.removeProperty('--pcvh'); R.style.removeProperty('--pcvw');
  }
  window.PCZ = PC.z;
  R.classList.toggle('pc', on);
  if (typeof Cons !== 'undefined') Cons.apply();
  if (was !== on && typeof UI !== 'undefined' && UI.route && !(UI.busy && UI.busy())) { try { UI.refresh(); } catch (e) {} }
  if (typeof FX !== 'undefined' && FX.top) setTimeout(FX.top, 30);
};

/* konzolové rozloženie platí aj na počítači */
(function () {
  if (typeof Cons === 'undefined') return;
  const o = Cons.on;
  Cons.on = () => o() || PC.on();
})();

/* pozícia ihriska pod lištou: rect je v px obrazovky, CSS potrebuje px plátna */
(function () {
  if (typeof FX === 'undefined' || !FX.top) return;
  FX.top = function () { const v = U.$('#view'); if (v) document.documentElement.style.setProperty('--fx-top', Math.round(v.getBoundingClientRect().top / (PC.z || 1)) + 'px'); };
})();

PC.mq.addEventListener ? PC.mq.addEventListener('change', PC.apply) : PC.mq.addListener(PC.apply);
let pcT = null;
window.addEventListener('resize', () => { clearTimeout(pcT); pcT = setTimeout(PC.apply, 80); });
PC.apply();
setTimeout(PC.apply, 400);  /* štýly pridané neskôr (hudba, intro) */

/* ---------- klávesnica ---------- */
document.addEventListener('keydown', function (e) {
  if (!PC.on()) return;
  const t = e.target;
  if (t && (t.matches('input, textarea, select') || t.isContentEditable)) { if (e.key === 'Escape') t.blur(); return; }
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key === 'Escape') {
    const m = U.$$('#modals .modal');
    if (m.length) { const x = m[m.length - 1].querySelector('.mx'); if (x) { x.click(); e.preventDefault(); return; } }
    const ring = U.$('.fx-ringm'); if (ring) { const x = ring.querySelector('.mx'); if (x) x.click(); e.preventDefault(); return; }
    if (typeof UI !== 'undefined' && UI.sel) { UI.sel = null; UI.refresh(); e.preventDefault(); return; }
    const b = U.$('#hdr-back'); if (b && b.offsetParent) { b.click(); e.preventDefault(); }
    return;
  }
  if (U.$$('#modals .modal').length || U.$('.pack-ov') || (U.$('#match') && U.$('#match').classList.contains('in'))) return;
  const nav = Array.from(document.querySelectorAll('#nav button'));
  if (!nav.length) return;
  const k = e.key.toLowerCase();
  if (k === 'q' || k === 'e') {
    const i = nav.findIndex(b => b.classList.contains('on'));
    const n = nav[(i + (k === 'e' ? 1 : -1) + nav.length) % nav.length];
    if (n) { n.click(); e.preventDefault(); }
  } else if (/^[1-9]$/.test(k) && nav[+k - 1]) { nav[+k - 1].click(); e.preventDefault(); }
});

/* ---------- Nastavenia: režim počítača ---------- */
(function () {
  const orig = UI.screens.settings;
  UI.screens.settings = function () {
    const html = orig.apply(this, arguments);
    if (!PC.mq.matches && PC.pref() === 'auto' && !PC.on()) return html;
    const p = PC.pref(), s = PC.size();
    const b = (k, v, t, cur) => '<button class="btn sm ' + (cur === v ? '' : 'ghost') + '" data-act="pcSet" data-k="' + k + '" data-v="' + v + '">' + t + '</button>';
    const sec = '<h4>🖥️ Režim počítača</h4><p class="muted small">Na počítači hra vyzerá ako na konzole: celá obrazovka, veľké menu a ovládanie myšou, klávesnicou (Esc späť, Q/E záložky, 1–6 menu) aj ovládačom.</p>' +
      '<div class="row gap">' + b('pc', 'auto', 'Automaticky', p) + b('pc', 'on', 'Zapnutý', p) + b('pc', 'off', 'Vypnutý', p) + '</div>' +
      (PC.on() ? '<div class="row gap" style="margin-top:8px;align-items:center"><span class="muted small">Veľkosť rozhrania</span>' + b('pcsize', 's', 'Menšie', s) + b('pcsize', 'n', 'Normálne', s) + b('pcsize', 'l', 'Väčšie', s) + '</div>' : '');
    if (html.includes('<h4>🎵 Soundtrack</h4>')) return html.replace('<h4>🎵 Soundtrack</h4>', sec + '<h4>🎵 Soundtrack</h4>');
    if (html.includes('<h4>Pomoc</h4>')) return html.replace('<h4>Pomoc</h4>', sec + '<h4>Pomoc</h4>');
    return html.replace('<h4>Nebezpečná zóna</h4>', sec + '<h4>Nebezpečná zóna</h4>');
  };
})();
A.pcSet = function (d) {
  PC.put(d.k, d.v);
  PC.apply();
  setTimeout(() => { try { UI.refresh(); } catch (e) {} }, 60);
};

/* aktuálna obrazovka ako atribút (štýly pre textové stránky na PC) */
(function () {
  const o = UI.go;
  UI.go = function () { const r = o.apply(this, arguments); try { document.documentElement.dataset.rt = UI.route || ''; } catch (e) {} return r; };
  try { document.documentElement.dataset.rt = UI.route || ''; } catch (e) {}
})();
