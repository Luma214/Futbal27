/* =====================================================================
   Football 27 – POSTAVIČKY NA KARTÁCH (v1.8.8)
   Každý hráč má vlastnú vygenerovanú tvár podľa svojho ID (vždy rovnakú).
   Nie sú to podobizne skutočných ľudí. Hráčky majú ženské črty a účesy.
   Bez rozmazávacích filtrov – rýchle aj pri desiatkach kariet naraz.
   ===================================================================== */
'use strict';
const Faces = {};
Faces.SK = [['#f8dcc4', '#e5b593', '#c58f6c'], ['#f0c8a4', '#d9a37d', '#b47d58'], ['#dcae86', '#c08a62', '#9a6642'], ['#bf8761', '#9c6645', '#79482d'], ['#93603f', '#74472c', '#54311d'], ['#6a4430', '#4f3120', '#362015']];
Faces.HC = [['#1b130e', '#3b2a1f'], ['#2f1f14', '#5a3d27'], ['#4e321c', '#7d5532'], ['#7a4d26', '#a8733f'], ['#b88a4e', '#e0bd7f'], ['#151515', '#3a3a3a'], ['#8c3a1c', '#c4683a']];
Faces.EY = ['#4a2f1c', '#5d3b20', '#2f5f7a', '#3f6a3a', '#6b5a3a'];
Faces.make = function (c) {
  const key = String(c.id != null ? c.id : c.k);
  const r = k => (U.hash(k + key) % 1000) / 1000;
  const fem = c.g === 1;
  const si = Math.min(5, Math.floor(r('s') * 6));
  const sk = Faces.SK[si];
  const hc = Faces.HC[Math.min(6, Math.floor(r('h') * (si >= 3 ? 3 : 7)))];
  const id = 'fx' + key.replace(/\W/g, '');
  const w = fem ? 15.4 + r('w') * 1.6 : 16.5 + r('w') * 2.6, j = fem ? 9.2 + r('j') * 1.6 : 11 + r('j') * 3, cy = 38;
  const top = cy - 22;
  const col = U.clubColors(c.club);
  const ink = '#1a120c';
  const H = `M50,${top} C${50 + w},${top} ${50 + w + 1},${cy - 6} ${50 + w},${cy + 4} C${50 + w - .5},${cy + 14} ${50 + j},${cy + 22} 50,${cy + 24} C${50 - j},${cy + 22} ${50 - w + .5},${cy + 14} ${50 - w},${cy + 4} C${50 - w - 1},${cy - 6} ${50 - w},${top} 50,${top}Z`;
  /* ----- účesy ----- */
  let back = '', front = '', curls = '';
  const hs = Math.floor(r('hs') * (fem ? 5 : 8));
  if (fem) {
    if (hs === 0) { /* dlhé rovné */ back = `M${50 - w - 3},${cy - 4} C${50 - w - 5},${cy + 22} ${50 - w - 3},${cy + 34} ${50 - w + 3},${cy + 38} L${50 + w - 3},${cy + 38} C${50 + w + 3},${cy + 34} ${50 + w + 5},${cy + 22} ${50 + w + 3},${cy - 4}Z`; front = `M${50 - w - 2},${cy + 8} C${50 - w - 3},${top - 4} ${50 - w * .3},${top - 6} 50,${top - 6} C${50 + w * .3},${top - 6} ${50 + w + 3},${top - 4} ${50 + w + 2},${cy + 8} C${50 + w},${cy - 4} ${50 + w * .55},${cy - 11} ${50 + 1},${cy - 12} C${50 - w * .5},${cy - 11} ${50 - w},${cy - 4} ${50 - w - 2},${cy + 8}Z`; }
    else if (hs === 1) { /* cop vzadu */ back = `M${50 + w - 2},${cy - 6} C${50 + w + 8},${cy - 2} ${50 + w + 7},${cy + 22} ${50 + w + 2},${cy + 30} C${50 + w + 1},${cy + 18} ${50 + w},${cy + 6} ${50 + w - 4},${cy}Z`; front = `M${50 - w - 1},${cy + 2} C${50 - w - 2},${top - 3} ${50 - w * .4},${top - 5} 50,${top - 5} C${50 + w * .4},${top - 5} ${50 + w + 2},${top - 3} ${50 + w + 1},${cy + 2} C${50 + w - 1},${cy - 9} ${50 + w * .4},${cy - 13} ${50 - 3},${cy - 13} C${50 - w * .5},${cy - 12} ${50 - w + 1},${cy - 7} ${50 - w - 1},${cy + 2}Z`; }
    else if (hs === 2) { /* drdol */ back = `M${50 - 7},${top - 2} a7,6 0 1,1 14,0 a7,6 0 1,1 -14,0Z`; front = `M${50 - w - .5},${cy} C${50 - w - 1},${top - 2} ${50 - w * .4},${top - 4} 50,${top - 4} C${50 + w * .4},${top - 4} ${50 + w + 1},${top - 2} ${50 + w + .5},${cy} C${50 + w - 2},${cy - 11} ${50 + 6},${cy - 14} 50,${cy - 14} C${50 - 6},${cy - 14} ${50 - w + 2},${cy - 11} ${50 - w - .5},${cy}Z`; }
    else if (hs === 3) { /* mikádo po bradu */ back = `M${50 - w - 3},${cy - 2} C${50 - w - 4},${cy + 14} ${50 - w - 2},${cy + 22} ${50 - w + 2},${cy + 24} L${50 + w - 2},${cy + 24} C${50 + w + 2},${cy + 22} ${50 + w + 4},${cy + 14} ${50 + w + 3},${cy - 2}Z`; front = `M${50 - w - 3},${cy + 14} C${50 - w - 4},${top - 3} ${50 - w * .3},${top - 6} 50,${top - 6} C${50 + w * .3},${top - 6} ${50 + w + 4},${top - 3} ${50 + w + 3},${cy + 14} C${50 + w + 1},${cy - 2} ${50 + w * .6},${cy - 10} ${50 - w * .2},${cy - 11} L${50 - w * .7},${cy - 6} C${50 - w},${cy} ${50 - w - 1},${cy + 6} ${50 - w - 3},${cy + 14}Z`; }
    else { /* kučery dlhšie */ for (let k = 0; k < 18; k++) { const a = Math.PI * (.85 + k / 17 * 1.3); const rr = w + 3; const x = 50 + Math.cos(a) * rr, y = cy + 2 + Math.sin(a) * (rr + 6); curls += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(4.6 + r('c' + k) * 1.6).toFixed(1)}"/>`; } for (let k = 0; k < 7; k++) curls += `<circle cx="${(50 + (r('x' + k) - .5) * w * 1.5).toFixed(1)}" cy="${(top - 1 + r('y' + k) * 7).toFixed(1)}" r="${(4.4 + r('z' + k) * 1.4).toFixed(1)}"/>`; }
  } else {
    front = [
      `M${50 - w - 1},${cy - 1} C${50 - w - 2},${top - 2} ${50 - w * .3},${top - 6} 50,${top - 6} C${50 + w * .4},${top - 6} ${50 + w + 2},${top - 2} ${50 + w + 1},${cy - 1} L${50 + w - 1},${cy - 6} L${50 + w * .6},${cy - 10} L${50 + w * .35},${cy - 8} L${50 + w * .1},${cy - 12} L${50 - w * .15},${cy - 9} L${50 - w * .4},${cy - 12} L${50 - w * .65},${cy - 8} L${50 - w + 1},${cy - 6}Z`,
      `M${50 - w - 1},${cy} C${50 - w - 3},${top - 4} ${50 - w * .2},${top - 9} ${50 + 4},${top - 8} C${50 + w},${top - 7} ${50 + w + 3},${top} ${50 + w + 1},${cy} C${50 + w - 2},${cy - 9} ${50 + w * .5},${cy - 13} ${50 - w * .15},${cy - 12} C${50 - w * .45},${cy - 12} ${50 - w + 2},${cy - 9} ${50 - w - 1},${cy}Z`,
      `M${50 - w},${cy - 2} C${50 - w - 1},${top + 2} ${50 - w * .6},${top - 10} ${50 + 2},${top - 13} C${50 + w * .8},${top - 14} ${50 + w + 2},${top - 2} ${50 + w},${cy - 2} C${50 + w - 2},${cy - 10} ${50 + w * .4},${cy - 14} 50,${cy - 13} C${50 - w * .4},${cy - 14} ${50 - w + 2},${cy - 10} ${50 - w},${cy - 2}Z`,
      '',
      `M${50 - w - .5},${cy} C${50 - w - 1},${top - 3} ${50 - w * .5},${top - 5} 50,${top - 5} C${50 + w * .5},${top - 5} ${50 + w + 1},${top - 3} ${50 + w + .5},${cy} C${50 + w - 2},${cy - 12} ${50 + 6},${cy - 15} 50,${cy - 15} C${50 - 6},${cy - 15} ${50 - w + 2},${cy - 12} ${50 - w - .5},${cy}Z`,
      `M${50 - w + 1.5},${cy - 4} C${50 - w + 1},${top - 2} ${50 - w * .5},${top - 8} 50,${top - 8} C${50 + w * .5},${top - 8} ${50 + w - 1},${top - 2} ${50 + w - 1.5},${cy - 4} C${50 + w - 3},${cy - 12} ${50 + w * .4},${cy - 14} 50,${cy - 14} C${50 - w * .4},${cy - 14} ${50 - w + 3},${cy - 12} ${50 - w + 1.5},${cy - 4}Z`,
      `M${50 - w - .5},${cy - 2} C${50 - w - 1},${top - 1} ${50 - w * .5},${top - 3} 50,${top - 3} C${50 + w * .5},${top - 3} ${50 + w + 1},${top - 1} ${50 + w + .5},${cy - 2} C${50 + w - 2},${cy - 11} ${50 + w * .4},${cy - 13} 50,${cy - 13} C${50 - w * .4},${cy - 13} ${50 - w + 2},${cy - 11} ${50 - w - .5},${cy - 2}Z`,
      ''][hs];
    if (hs === 3) { for (let k = 0; k < 15; k++) { const a = Math.PI * (1.02 + k / 14 * .96); const rr = w + 1.5; const x = 50 + Math.cos(a) * rr, y = cy - 4 + Math.sin(a) * (rr + 5); curls += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(4.2 + r('c' + k) * 1.6).toFixed(1)}"/>`; } for (let k = 0; k < 7; k++) curls += `<circle cx="${(50 + (r('x' + k) - .5) * w * 1.5).toFixed(1)}" cy="${(top - 1 + r('y' + k) * 8).toFixed(1)}" r="${(4.5 + r('z' + k) * 1.5).toFixed(1)}"/>`; }
    if (hs === 4) back = `M${50 + w * .55 - 4.6},${top + 2} a4.6,4.6 0 1,1 9.2,0 a4.6,4.6 0 1,1 -9.2,0Z`;
  }
  const bald = !fem && hs === 7;
  const bd = fem ? 0 : (r('bd') < .45 ? 0 : Math.floor(r('bd2') * 3) + 1);
  const beard = ['',
    `<path d="M${50 - w + 1},${cy + 6} C${50 - w + 2},${cy + 16} ${50 - j},${cy + 22} 50,${cy + 24} C${50 + j},${cy + 22} ${50 + w - 2},${cy + 16} ${50 + w - 1},${cy + 6} C${50 + w - 5},${cy + 14} ${50 + 7},${cy + 16} 50,${cy + 16} C${50 - 7},${cy + 16} ${50 - w + 5},${cy + 14} ${50 - w + 1},${cy + 6}Z" fill="${hc[0]}" opacity=".32"/>`,
    `<path d="M${50 - w + .5},${cy + 3} C${50 - w + 1},${cy + 17} ${50 - j},${cy + 25} 50,${cy + 27} C${50 + j},${cy + 25} ${50 + w - 1},${cy + 17} ${50 + w - .5},${cy + 3} C${50 + w - 4},${cy + 12} ${50 + 8},${cy + 15} 50,${cy + 15} C${50 - 8},${cy + 15} ${50 - w + 4},${cy + 12} ${50 - w + .5},${cy + 3}Z" fill="url(#${id}h)"/><path d="M43,${cy + 13.6} C47,${cy + 11.5} 53,${cy + 11.5} 57,${cy + 13.6} C53,${cy + 12.8} 47,${cy + 12.8} 43,${cy + 13.6}Z" fill="${hc[0]}"/>`,
    `<path d="M43.5,${cy + 13.4} C47,${cy + 11.4} 53,${cy + 11.4} 56.5,${cy + 13.4} C53,${cy + 12.6} 47,${cy + 12.6} 43.5,${cy + 13.4}Z" fill="${hc[0]}"/><path d="M46,${cy + 19} C47,${cy + 25} 53,${cy + 25} 54,${cy + 19} C52,${cy + 20.5} 48,${cy + 20.5} 46,${cy + 19}Z" fill="${hc[0]}"/>`][bd];
  /* ----- oči, obočie ----- */
  const eyeC = Faces.EY[U.hash('e' + key) % 5];
  let eyes = '';
  for (const sx of [-1, 1]) {
    const x = 50 + sx * 7.3, y = cy + 1;
    eyes += `<path d="M${x - 3.8},${y} C${x - 2},${y - 2.7} ${x + 2},${y - 2.7} ${x + 3.8},${y} C${x + 2},${y + 1.8} ${x - 2},${y + 1.8} ${x - 3.8},${y}Z" fill="#fbf8f3"/>` +
      `<circle cx="${x + sx * .2}" cy="${y + .1}" r="1.8" fill="${eyeC}"/><circle cx="${x + sx * .2}" cy="${y + .1}" r=".85" fill="#0a0806"/><circle cx="${x - .5}" cy="${y - .6}" r=".5" fill="#fff"/>` +
      `<path d="M${x - 4.1},${y + .2} C${x - 2},${y - 3} ${x + 2},${y - 3} ${x + 4.1},${y - .1}" stroke="${ink}" stroke-width="${fem ? 1.15 : .9}" fill="none" stroke-linecap="round"/>` +
      (fem ? `<path d="M${x + sx * 3.9},${y - .3} l${sx * 1.4},-1.2 M${x + sx * 3},${y - 1.4} l${sx * 1.1},-1.4" stroke="${ink}" stroke-width=".6" stroke-linecap="round"/>` : '') +
      `<path d="M${x - 2.8},${y + 1.7} C${x - 1},${y + 2.4} ${x + 1},${y + 2.4} ${x + 2.8},${y + 1.7}" stroke="${sk[2]}" stroke-width=".45" fill="none"/>` +
      (fem
        ? `<path d="M${x - sx * 4.6},${y - 4.6} C${x - sx * 1.5},${y - 7.2} ${x + sx * 2},${y - 7} ${x + sx * 4.8},${y - 5.2} L${x + sx * 4.6},${y - 4.7} C${x + sx * 2},${y - 6.2} ${x - sx * 1.5},${y - 6.3} ${x - sx * 4.5},${y - 4}Z" fill="${hc[0]}"/>`
        : `<path d="M${x - sx * 5},${y - 5} C${x - sx * 2},${y - 7.4} ${x + sx * 2},${y - 7.4} ${x + sx * 5},${y - 5.6} L${x + sx * 4.8},${y - 4.6} C${x + sx * 2},${y - 6} ${x - sx * 2},${y - 5.8} ${x - sx * 4.8},${y - 3.9}Z" fill="${bald && U.hash('b' + key) % 2 ? '#3a2616' : hc[0]}"/>`);
  }
  const sm = .6 + r('m') * 1.4;
  const lipC = fem ? '#b9555a' : '#a85c4e', lipW = fem ? 5 : 5.4, lipH = fem ? 3 : 2.4;
  const g = (n, a, o) => `<radialGradient id="${id}${n}"><stop offset="0" stop-color="${a}" stop-opacity="${o}"/><stop offset="1" stop-color="${a}" stop-opacity="0"/></radialGradient>`;
  return `<svg class="fc-face fx" viewBox="0 0 100 100" aria-hidden="true"><defs>
<radialGradient id="${id}s" cx=".38" cy=".32" r=".8"><stop offset="0" stop-color="${sk[0]}"/><stop offset=".55" stop-color="${sk[1]}"/><stop offset="1" stop-color="${sk[2]}"/></radialGradient>
<linearGradient id="${id}h" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${hc[1]}"/><stop offset=".55" stop-color="${hc[0]}"/><stop offset="1" stop-color="${hc[0]}"/></linearGradient>
<linearGradient id="${id}j" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${col[0]}"/><stop offset=".7" stop-color="${col[0]}"/><stop offset="1" stop-color="#000" stop-opacity=".45"/></linearGradient>
${g('d', sk[2], .67)}${g('l', '#ffffff', .25)}${g('b', '#e38c7a', .25)}
<clipPath id="${id}c"><path d="${H}"/></clipPath></defs>
${back ? `<path d="${back}" fill="url(#${id}h)" stroke="${ink}" stroke-width=".7"/>` : ''}
<path d="M2,102 C3,84 16,76 36,72 L64,72 C84,76 97,84 98,102Z" fill="url(#${id}j)" stroke="${ink}" stroke-width=".7"/>
<path d="M2,102 C3,84 16,76 36,72 L42,72 C28,78 18,88 14,102Z" fill="#fff" opacity=".13"/>
<path d="M38,72 L50,82 L62,72" fill="none" stroke="${col[1]}" stroke-width="2.6" stroke-linejoin="round"/>
<path d="M${fem ? 44 : 43},${cy + 18} L${fem ? 44 : 43},73 C46,79 54,79 ${fem ? 56 : 57},73 L${fem ? 56 : 57},${cy + 18}Z" fill="url(#${id}s)" stroke="${ink}" stroke-width=".7"/>
<path d="M43,${cy + 20} C46,${cy + 27} 54,${cy + 27} 57,${cy + 20} L57,${cy + 18} L43,${cy + 18}Z" fill="${sk[2]}" opacity=".7"/>
${[-1, 1].map(sx => `<ellipse cx="${50 + sx * (w + .3)}" cy="${cy + 3}" rx="${fem ? 2.2 : 2.6}" ry="${fem ? 4 : 4.6}" fill="url(#${id}s)" stroke="${ink}" stroke-width=".6"/>`).join('')}
<path d="${H}" fill="url(#${id}s)" stroke="${ink}" stroke-width=".8"/>
<g clip-path="url(#${id}c)">
<ellipse cx="${50 + w * .75}" cy="${cy + 4}" rx="${w * .6}" ry="26" fill="url(#${id}d)"/>
<ellipse cx="50" cy="${cy + 26}" rx="${w * 1.2}" ry="9" fill="url(#${id}d)"/>
<ellipse cx="${50 - w * .35}" cy="${cy - 12}" rx="${w * .6}" ry="8" fill="url(#${id}l)"/>
<ellipse cx="41" cy="${cy + 9}" rx="4.5" ry="3" fill="url(#${id}b)"/><ellipse cx="59" cy="${cy + 9}" rx="4.5" ry="3" fill="url(#${id}b)"/>
<path d="M${50 + w - .5},${cy - 8} C${50 + w + .5},${cy + 6} ${50 + j + 2},${cy + 18} 54,${cy + 23}" stroke="#cfe6ff" stroke-width=".9" fill="none" opacity=".45"/>
${beard}</g>
${eyes}
<path d="M49,${cy + 2} C48.4,${cy + 7} ${fem ? 47.4 : 46.6},${cy + 9.5} ${fem ? 47.5 : 46.8},${cy + 10.6} C48,${cy + 12} 52,${cy + 12} ${fem ? 52.5 : 53.2},${cy + 10.6} C${fem ? 52.6 : 53.4},${cy + 9.5} 51.6,${cy + 7} 51,${cy + 2}" fill="${sk[2]}" opacity=".45"/>
<path d="M50,${cy + 3} L50.4,${cy + 9}" stroke="#fff" stroke-opacity=".35" stroke-width=".9" stroke-linecap="round"/>
<path d="M${fem ? 47.6 : 46.8},${cy + 10.6} q1.2,1.1 2.2,.4 M${fem ? 52.4 : 53.2},${cy + 10.6} q-1.2,1.1 -2.2,.4" stroke="#2a1a10" stroke-opacity=".7" stroke-width=".6" fill="none" stroke-linecap="round"/>
<path d="M${50 - lipW},${cy + 15} C${50 - 2},${cy + 13.6 + sm * .3} ${50 + 2},${cy + 13.6 + sm * .3} ${50 + lipW},${cy + 15} C${50 + 2.5},${cy + 15 + lipH + sm * .4} ${50 - 2.5},${cy + 15 + lipH + sm * .4} ${50 - lipW},${cy + 15}Z" fill="${lipC}"/>
<path d="M${50 - lipW},${cy + 15} C${50 - 2},${cy + 15.6 + sm * .5} ${50 + 2},${cy + 15.6 + sm * .5} ${50 + lipW},${cy + 15}" stroke="#4a2219" stroke-width=".7" fill="none" stroke-linecap="round"/>
<ellipse cx="50" cy="${cy + 16.6 + (fem ? .6 : 0)}" rx="2" ry=".55" fill="#fff" opacity=".35"/>
${front ? `<path d="${front}" fill="url(#${id}h)" stroke="${ink}" stroke-width=".8" stroke-linejoin="round"/><path d="M${50 - w * .5},${top - 2} C47,${top - 5} ${50 + w * .3},${top - 5} ${50 + w * .55},${top - 1}" stroke="#fff" stroke-opacity=".22" stroke-width="1.4" fill="none" stroke-linecap="round"/><path d="M${50 - w * .2},${top - 3} q3,2 7,1.4 M${50 + w * .1},${top - 3.6} q2.4,2.6 5.6,2.6 M${50 - w * .55},${top} q2.2,1.6 5,1.2" stroke="${hc[1]}" stroke-width=".55" fill="none" opacity=".8"/>` : ''}
${curls ? `<g fill="url(#${id}h)" stroke="${ink}" stroke-width=".6">${curls}</g>` : ''}
${bald ? `<ellipse cx="${50 - w * .3}" cy="${top + 5}" rx="6" ry="3" fill="url(#${id}l)"/>` : ''}
</svg>`;
};
/* náhrada starej siluety – ikony/hrdinovia majú tiež tvár */
UI.face = function (c) { return Faces.make(c); };
