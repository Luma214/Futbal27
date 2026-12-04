/* =====================================================================
   Football 27 – KARTY A VŠETKY EDÍCIE (Krok 1, v1.9.1)
   Namiesto kreslených tvárí čistá silueta / tieň hráča (bez tváre).
   Rating, pozícia, meno, edícia, štatistiky a chémia ostávajú.
   Načíta sa hneď za faces.js, takže prepíše UI.face aj Faces.make
   pre všetky veľkosti kariet (xs, s, m, l), lavičku a kruhové menu.
   Pôvodné kreslené tváre ostávajú v Faces.makeArt (nepoužívajú sa).
   ===================================================================== */
'use strict';
const FC27 = {};
FC27.SIL = '<svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMax meet" aria-hidden="true">' +
  '<path d="M50 12c-10.6 0-17.6 8.1-17.6 19.3 0 7.6 3.2 14.1 7.9 17.8l-.6 6.7c-12 2.4-23.4 7.9-28.4 15-3.1 4.4-4.8 15.6-5.3 29.2h88c-.5-13.6-2.2-24.8-5.3-29.2-5-7.1-16.4-12.6-28.4-15l-.6-6.7c4.7-3.7 7.9-10.2 7.9-17.8C67.6 20.1 60.6 12 50 12z" fill="currentColor"/></svg>';
if (typeof Faces === 'undefined') window.Faces = {};
if (Faces.make && !Faces.makeArt) Faces.makeArt = Faces.make;
/* trieda "fc-face fx" ostáva kvôli lavičke a kruhovému menu (fcx.js ju nahrádza) */
Faces.make = function () { return '<div class="fc-face fx fc-sil">' + FC27.SIL + '</div>'; };
UI.face = function (c) { return Faces.make(c); };
