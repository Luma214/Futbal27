/* Football 27 – herný obsah: formácie, edície, balíčky, výzvy, evolúcie */
'use strict';

const C = {};

C.VERSION = '1.9.0';
C.MATCH_COIN_MULT = 1.25; /* v1.8: pomalší progres (predtým 1.6) */
C.SAVE_VERSION = 1;
C.PERIOD_MS = 24 * 60 * 60 * 1000;     // v1.8: promo „deň“ – každý deň nové karty, edícia podľa kalendára
C.REWARD_CYCLE_MS = 7 * 24 * 60 * 60 * 1000; // v1.8: týždenné odmeny naozaj raz za 7 dní
C.HALF_MS = 30000;                       // jeden polčas = 30 sekúnd
C.HT_MS = 4000;                          // prestávka
C.TAX = 0.05;
C.TL_MAX = 500;
C.STORAGE_MAX = 1500;
C.START_COINS = 5000;

C.FACETS = ['RÝC', 'STR', 'PRI', 'DRI', 'OBR', 'FYZ'];
C.FACETS_GK = ['SKO', 'CHY', 'VÝK', 'REF', 'RÝC', 'POZ'];
C.FACET_NAMES = ['Rýchlosť', 'Streľba', 'Prihrávky', 'Driblovanie', 'Obrana', 'Fyzička'];
C.FACET_NAMES_GK = ['Skákanie', 'Chytanie', 'Výkop', 'Reflexy', 'Rýchlosť', 'Postavenie'];

C.ATTR_GROUPS = [
  ['Rýchlosť', [[10, 'Zrýchlenie'], [11, 'Šprint']]],
  ['Streľba', [[22, 'Umiestnenie'], [1, 'Zakončenie'], [15, 'Sila strely'], [19, 'Strely z diaľky'], [4, 'Volej'], [24, 'Penalty']]],
  ['Prihrávky', [[23, 'Prehľad'], [0, 'Center'], [7, 'Priame kopy'], [3, 'Krátke prihrávky'], [8, 'Dlhé prihrávky'], [6, 'Falš']]],
  ['Driblovanie', [[12, 'Obratnosť'], [14, 'Rovnováha'], [13, 'Reakcie'], [9, 'Kontrola lopty'], [5, 'Driblovanie'], [25, 'Pokoj']]],
  ['Obrana', [[21, 'Zachytávanie'], [2, 'Hlavičky'], [26, 'Povedomie'], [27, 'Odoberanie'], [28, 'Skĺznutie']]],
  ['Fyzička', [[16, 'Výskok'], [17, 'Výdrž'], [18, 'Sila'], [20, 'Agresivita']]]
];
C.ATTR_GROUPS_GK = [
  ['Brankár', [[29, 'Skákanie'], [30, 'Chytanie'], [31, 'Výkop'], [32, 'Postavenie'], [33, 'Reflexy']]],
  ['Ostatné', [[13, 'Reakcie'], [10, 'Zrýchlenie'], [11, 'Šprint'], [3, 'Krátke prihrávky'], [8, 'Dlhé prihrávky'], [18, 'Sila']]]
];

C.POS_SK = { GK: 'BR', CB: 'SO', LB: 'ĽO', RB: 'PO', CDM: 'DSZ', CM: 'SZ', CAM: 'OSZ', LM: 'ĽZ', RM: 'PZ', LW: 'ĽK', RW: 'PK', ST: 'HÚ' };
C.POS_LIST = ['GK', 'CB', 'LB', 'RB', 'CDM', 'CM', 'CAM', 'LM', 'RM', 'LW', 'RW', 'ST'];
C.POS_LINE = { GK: 'gk', CB: 'def', LB: 'def', RB: 'def', CDM: 'mid', CM: 'mid', CAM: 'mid', LM: 'mid', RM: 'mid', LW: 'att', RW: 'att', ST: 'att' };
C.posSk = p => C.POS_SK[p] || p;

C.PLAYSTYLE_SK = {
  'Aerial Fortress': 'Vzdušná pevnosť', 'Long Ball Pass': 'Dlhá lopta', 'Technical': 'Technik', 'Rapid': 'Blesk', 'Intercept': 'Zachytávač', 'Precision Header': 'Presná hlavička', 'Finesse Shot': 'Technická strela', 'Slide Tackle': 'Skĺznutie', 'Whipped Pass': 'Ostrý center', 'Quick Step': 'Rýchly krok', 'Relentless': 'Neúnavný', 'Incisive Pass': 'Prenikavá prihrávka', 'Bruiser': 'Silák', 'Jockey': 'Strážca', 'Anticipate': 'Predvídavosť', 'Press Proven': 'Odolný voči presingu', 'Block': 'Blok', 'Long Throw': 'Dlhý aut', 'Inventive': 'Vynaliezavý', 'Dead Ball': 'Štandardky', 'Footwork': 'Práca nôh', 'First Touch': 'Prvý dotyk', 'Low Driven Shot': 'Prízemná strela', 'Gamechanger': 'Rozhodovač', 'Enforcer': 'Tvrďas', 'Power Shot': 'Delovka', 'Cross Claimer': 'Lapač centrov', 'Far Throw': 'Ďaleký výhod', 'Pinged Pass': 'Presná prihrávka', 'Tiki Taka': 'Tiki-taka', 'Acrobatic': 'Akrobat', 'Chip Shot': 'Lob', 'Trickster': 'Kúzelník', 'Deflector': 'Odrážač', 'Rush Out': 'Výbehy', 'Far Reach': 'Dlhé ruky'
};

/* ---------- formácie (x: 0 vľavo – 100 vpravo, y: 0 útok – 100 brána) ---------- */
C.FORMATIONS = {
  '4-3-3': [['GK', 50, 92], ['LB', 12, 70], ['CB', 37, 74], ['CB', 63, 74], ['RB', 88, 70], ['CM', 25, 47], ['CM', 50, 52], ['CM', 75, 47], ['LW', 15, 20], ['ST', 50, 13], ['RW', 85, 20]],
  '4-3-3 (2)': [['GK', 50, 92], ['LB', 12, 70], ['CB', 37, 74], ['CB', 63, 74], ['RB', 88, 70], ['CM', 28, 47], ['CDM', 50, 58], ['CM', 72, 47], ['LW', 15, 20], ['ST', 50, 13], ['RW', 85, 20]],
  '4-3-3 (3)': [['GK', 50, 92], ['LB', 12, 70], ['CB', 37, 74], ['CB', 63, 74], ['RB', 88, 70], ['CDM', 32, 56], ['CM', 50, 44], ['CDM', 68, 56], ['LW', 15, 20], ['ST', 50, 13], ['RW', 85, 20]],
  '4-3-3 (4)': [['GK', 50, 92], ['LB', 12, 70], ['CB', 37, 74], ['CB', 63, 74], ['RB', 88, 70], ['CM', 28, 50], ['CAM', 50, 38], ['CM', 72, 50], ['LW', 15, 20], ['ST', 50, 13], ['RW', 85, 20]],
  '4-3-3 (5)': [['GK', 50, 92], ['LB', 12, 70], ['CB', 37, 74], ['CB', 63, 74], ['RB', 88, 70], ['CDM', 50, 58], ['CM', 28, 46], ['CM', 72, 46], ['LW', 15, 20], ['ST', 50, 13], ['RW', 85, 20]],
  '4-2-3-1': [['GK', 50, 92], ['LB', 12, 70], ['CB', 37, 74], ['CB', 63, 74], ['RB', 88, 70], ['CDM', 35, 55], ['CDM', 65, 55], ['CAM', 20, 33], ['CAM', 50, 33], ['CAM', 80, 33], ['ST', 50, 12]],
  '4-2-3-1 (2)': [['GK', 50, 92], ['LB', 12, 70], ['CB', 37, 74], ['CB', 63, 74], ['RB', 88, 70], ['CDM', 35, 55], ['CDM', 65, 55], ['LM', 12, 36], ['CAM', 50, 33], ['RM', 88, 36], ['ST', 50, 12]],
  '4-4-2': [['GK', 50, 92], ['LB', 12, 70], ['CB', 37, 74], ['CB', 63, 74], ['RB', 88, 70], ['LM', 12, 42], ['CM', 37, 47], ['CM', 63, 47], ['RM', 88, 42], ['ST', 35, 14], ['ST', 65, 14]],
  '4-4-2 (2)': [['GK', 50, 92], ['LB', 12, 70], ['CB', 37, 74], ['CB', 63, 74], ['RB', 88, 70], ['LM', 12, 42], ['CDM', 37, 54], ['CDM', 63, 54], ['RM', 88, 42], ['ST', 35, 14], ['ST', 65, 14]],
  '4-1-2-1-2': [['GK', 50, 92], ['LB', 12, 70], ['CB', 37, 74], ['CB', 63, 74], ['RB', 88, 70], ['CDM', 50, 58], ['LM', 15, 44], ['RM', 85, 44], ['CAM', 50, 34], ['ST', 35, 13], ['ST', 65, 13]],
  '4-1-2-1-2 (2)': [['GK', 50, 92], ['LB', 12, 70], ['CB', 37, 74], ['CB', 63, 74], ['RB', 88, 70], ['CDM', 50, 58], ['CM', 30, 46], ['CM', 70, 46], ['CAM', 50, 34], ['ST', 35, 13], ['ST', 65, 13]],
  '4-1-4-1': [['GK', 50, 92], ['LB', 12, 70], ['CB', 37, 74], ['CB', 63, 74], ['RB', 88, 70], ['CDM', 50, 58], ['LM', 12, 38], ['CM', 32, 41], ['CM', 68, 41], ['RM', 88, 38], ['ST', 50, 12]],
  '4-2-2-2': [['GK', 50, 92], ['LB', 12, 70], ['CB', 37, 74], ['CB', 63, 74], ['RB', 88, 70], ['CDM', 35, 55], ['CDM', 65, 55], ['CAM', 22, 33], ['CAM', 78, 33], ['ST', 37, 13], ['ST', 63, 13]],
  '4-3-1-2': [['GK', 50, 92], ['LB', 12, 70], ['CB', 37, 74], ['CB', 63, 74], ['RB', 88, 70], ['CM', 25, 49], ['CM', 50, 53], ['CM', 75, 49], ['CAM', 50, 33], ['ST', 35, 13], ['ST', 65, 13]],
  '4-3-2-1': [['GK', 50, 92], ['LB', 12, 70], ['CB', 37, 74], ['CB', 63, 74], ['RB', 88, 70], ['CM', 25, 50], ['CM', 50, 53], ['CM', 75, 50], ['CAM', 32, 30], ['CAM', 68, 30], ['ST', 50, 12]],
  '4-4-1-1': [['GK', 50, 92], ['LB', 12, 70], ['CB', 37, 74], ['CB', 63, 74], ['RB', 88, 70], ['LM', 12, 44], ['CM', 37, 49], ['CM', 63, 49], ['RM', 88, 44], ['CAM', 50, 30], ['ST', 50, 12]],
  '4-5-1': [['GK', 50, 92], ['LB', 12, 70], ['CB', 37, 74], ['CB', 63, 74], ['RB', 88, 70], ['LM', 12, 40], ['CM', 35, 50], ['CAM', 50, 36], ['CM', 65, 50], ['RM', 88, 40], ['ST', 50, 12]],
  '4-2-4': [['GK', 50, 92], ['LB', 12, 70], ['CB', 37, 74], ['CB', 63, 74], ['RB', 88, 70], ['CM', 35, 50], ['CM', 65, 50], ['LW', 12, 22], ['ST', 37, 13], ['ST', 63, 13], ['RW', 88, 22]],
  '3-4-3': [['GK', 50, 92], ['CB', 25, 72], ['CB', 50, 75], ['CB', 75, 72], ['LM', 12, 45], ['CM', 37, 50], ['CM', 63, 50], ['RM', 88, 45], ['LW', 18, 20], ['ST', 50, 13], ['RW', 82, 20]],
  '3-5-2': [['GK', 50, 92], ['CB', 25, 72], ['CB', 50, 75], ['CB', 75, 72], ['CDM', 35, 56], ['CDM', 65, 56], ['LM', 10, 42], ['CAM', 50, 36], ['RM', 90, 42], ['ST', 35, 13], ['ST', 65, 13]],
  '3-4-1-2': [['GK', 50, 92], ['CB', 25, 72], ['CB', 50, 75], ['CB', 75, 72], ['LM', 12, 46], ['CM', 37, 51], ['CM', 63, 51], ['RM', 88, 46], ['CAM', 50, 32], ['ST', 35, 13], ['ST', 65, 13]],
  '3-4-2-1': [['GK', 50, 92], ['CB', 25, 72], ['CB', 50, 75], ['CB', 75, 72], ['LM', 12, 46], ['CM', 37, 51], ['CM', 63, 51], ['RM', 88, 46], ['CAM', 32, 30], ['CAM', 68, 30], ['ST', 50, 12]],
  '3-1-4-2': [['GK', 50, 92], ['CB', 25, 72], ['CB', 50, 75], ['CB', 75, 72], ['CDM', 50, 58], ['LM', 10, 42], ['CM', 35, 45], ['CM', 65, 45], ['RM', 90, 42], ['ST', 35, 13], ['ST', 65, 13]],
  '5-3-2': [['GK', 50, 92], ['LB', 8, 62], ['CB', 28, 74], ['CB', 50, 76], ['CB', 72, 74], ['RB', 92, 62], ['CM', 28, 45], ['CM', 50, 49], ['CM', 72, 45], ['ST', 35, 14], ['ST', 65, 14]],
  '5-2-1-2': [['GK', 50, 92], ['LB', 8, 62], ['CB', 28, 74], ['CB', 50, 76], ['CB', 72, 74], ['RB', 92, 62], ['CM', 35, 49], ['CM', 65, 49], ['CAM', 50, 33], ['ST', 35, 14], ['ST', 65, 14]],
  '5-2-3': [['GK', 50, 92], ['LB', 8, 62], ['CB', 28, 74], ['CB', 50, 76], ['CB', 72, 74], ['RB', 92, 62], ['CM', 35, 48], ['CM', 65, 48], ['LW', 18, 21], ['ST', 50, 13], ['RW', 82, 21]],
  '5-4-1': [['GK', 50, 92], ['LB', 8, 62], ['CB', 28, 74], ['CB', 50, 76], ['CB', 72, 74], ['RB', 92, 62], ['LM', 15, 40], ['CM', 37, 46], ['CM', 63, 46], ['RM', 85, 40], ['ST', 50, 13]]
};
C.FORMATION_KEYS = Object.keys(C.FORMATIONS);

/* ---------- štýly chémie (bonus pri plnej chémii, škáluje sa 1–3) ---------- */
C.CHEM_STYLES = {
  basic: { n: 'Základ', b: [3, 3, 3, 3, 3, 3] },
  hunter: { n: 'Lovec', b: [6, 6, 0, 0, 0, 0] },
  sniper: { n: 'Ostreľovač', b: [0, 6, 0, 6, 0, 0] },
  finisher: { n: 'Zakončovateľ', b: [0, 6, 0, 0, 0, 6] },
  hawk: { n: 'Jastrab', b: [4, 4, 0, 0, 0, 4] },
  marksman: { n: 'Strelec', b: [0, 4, 0, 4, 0, 4] },
  engine: { n: 'Motor', b: [4, 0, 4, 4, 0, 0] },
  artist: { n: 'Umelec', b: [0, 0, 6, 6, 0, 0] },
  architect: { n: 'Architekt', b: [0, 0, 6, 0, 0, 6] },
  maestro: { n: 'Maestro', b: [0, 4, 4, 4, 0, 0] },
  catalyst: { n: 'Katalyzátor', b: [6, 0, 6, 0, 0, 0] },
  powerhouse: { n: 'Elektráreň', b: [0, 0, 4, 0, 4, 4] },
  shadow: { n: 'Tieň', b: [6, 0, 0, 0, 6, 0] },
  anchor: { n: 'Kotva', b: [4, 0, 0, 0, 4, 4] },
  sentinel: { n: 'Strážca', b: [0, 0, 0, 0, 6, 6] },
  guardian: { n: 'Ochranca', b: [0, 0, 0, 4, 6, 0] },
  gk_basic: { n: 'GK Základ', b: [3, 3, 3, 3, 3, 3], gk: true },
  wall: { n: 'Múr', b: [6, 6, 0, 0, 0, 0], gk: true },
  glove: { n: 'Rukavica', b: [0, 6, 6, 0, 0, 0], gk: true },
  cat: { n: 'Mačka', b: [0, 0, 0, 6, 0, 6], gk: true }
};

/* ---------- edície kariet ---------- */
/* chem: n = normálna, icon = vždy plná chémia, 2× národnosť; hero = vždy plná chémia, 2× liga */
C.EDITIONS = {
  base: { n: 'Základ', short: '', theme: 'base' },
  icon: { n: 'Ikona', short: 'IKONA', theme: 'icon', chem: 'icon' },
  hero: { n: 'Hrdina', short: 'HRDINA', theme: 'hero', chem: 'hero' },
  totw: { n: 'Tím týždňa', short: 'TÍM TÝŽDŇA', theme: 'totw', boost: [1, 3], minR: 70 },
  potm: { n: 'Hráč mesiaca', short: 'HRÁČ MESIACA', theme: 'potm', boost: [3, 4], minR: 80 },
  ee: { n: 'Extra energia', short: 'EXTRA ENERGIA', theme: 'ee', boost: [3, 5], minR: 80 },
  otw: { n: 'Sledované hviezdy', short: 'SLEDOVANÍ', theme: 'otw', boost: [1, 2], minR: 77 },
  sp: { n: 'Hviezdny výkon', short: 'HVIEZDNY VÝKON', theme: 'sp', boost: [2, 4], minR: 79 },
  fs: { n: 'Budúce hviezdy', short: 'BUDÚCE HVIEZDY', theme: 'fs', boost: [4, 7], minR: 74, young: true },
  trb: { n: 'Priekopníci', short: 'PRIEKOPNÍCI', theme: 'trb', boost: [3, 5], minR: 80, extraPos: true },
  hw: { n: 'Strašidelní', short: 'STRAŠIDELNÍ', theme: 'hw', boost: [4, 6], minR: 78, shuffle: true },
  tb: { n: 'Búrka', short: 'BÚRKA', theme: 'tb', boost: [4, 6], minR: 79 },
  wc: { n: 'Divoká karta', short: 'DIVOKÁ KARTA', theme: 'wc', boost: [3, 5], minR: 78, newPos: true },
  fb: { n: 'Narodeniny', short: 'NARODENINY', theme: 'fb', boost: [4, 6], minR: 80, psPlus: true },
  rtf: { n: 'Cesta k finále', short: 'CESTA K FINÁLE', theme: 'rtf', boost: [2, 4], minR: 80 },
  ss: { n: 'Letné hviezdy', short: 'LETNÉ HVIEZDY', theme: 'ss', boost: [5, 8], minR: 80, extraPos: true },
  tots: { n: 'Tím sezóny', short: 'TÍM SEZÓNY', theme: 'tots', boost: [5, 8], minR: 82 },
  toty: { n: 'Tím roka', short: 'TÍM ROKA', theme: 'toty', fixed: true },
  hall: { n: 'Sieň slávy FUT', short: 'SIEŇ SLÁVY', theme: 'hall', boost: [6, 8], minR: 84 },
  evo: { n: 'Evolúcia', short: 'EVOLÚCIA', theme: 'evo' }
};
/* edície prom – od v1.8 sa vyberajú podľa kalendára (Promo.edOf), tento zoznam ostáva pre staršie odkazy */
C.PROMO_CYCLE = ['otw', 'ee', 'sp', 'fs', 'trb', 'hw', 'tb', 'rtf', 'wc', 'toty', 'fb', 'tots', 'ss', 'hall'];

/* ---------- Ikony a Hrdinovia (vlastné hodnotenia) ---------- */
/* [meno, národnosť, poz, alt, ovr, facety, noha(1=ľavá), sm, wf, rok narodenia, pohlavie] */
C.ICONS = [
  ['Pelé', 'Brazil', 'CAM', 'ST CF', 92, [93, 94, 89, 95, 58, 77], 0, 5, 4, 1940, 0],
  ['Ronaldo Nazário', 'Brazil', 'ST', '', 92, [95, 95, 79, 93, 45, 80], 0, 5, 4, 1976, 0],
  ['Maradona', 'Argentina', 'CAM', 'CF ST', 92, [91, 90, 91, 96, 40, 73], 1, 5, 3, 1960, 0],
  ['Zinedine Zidane', 'France', 'CAM', 'CM', 91, [81, 87, 91, 93, 73, 85], 0, 5, 4, 1972, 0],
  ['Johan Cruyff', 'Holland', 'CF', 'ST CAM', 91, [91, 90, 88, 94, 41, 70], 0, 5, 4, 1947, 0],
  ['Ronaldinho', 'Brazil', 'LW', 'CAM ST', 91, [91, 89, 90, 95, 39, 79], 0, 5, 5, 1980, 0],
  ['Paolo Maldini', 'Italy', 'CB', 'LB', 91, [84, 52, 75, 71, 93, 85], 0, 2, 4, 1968, 0],
  ['Thierry Henry', 'France', 'ST', 'LW', 90, [94, 90, 83, 90, 50, 79], 0, 4, 4, 1977, 0],
  ['Ruud Gullit', 'Holland', 'CAM', 'CF CM', 90, [86, 87, 86, 88, 75, 88], 0, 4, 4, 1962, 0],
  ['Lev Yashin', 'Russia', 'GK', '', 90, [91, 89, 85, 92, 60, 90], 0, 1, 3, 1929, 0],
  ['Franz Beckenbauer', 'Germany', 'CB', 'CDM', 90, [78, 68, 85, 80, 91, 84], 0, 3, 4, 1945, 0],
  ['Eusébio', 'Portugal', 'ST', '', 90, [92, 91, 79, 89, 38, 80], 0, 4, 4, 1942, 0],
  ['Ferenc Puskás', 'Hungary', 'ST', 'CF', 90, [80, 94, 83, 88, 35, 74], 1, 4, 3, 1927, 0],
  ['Marco van Basten', 'Holland', 'ST', '', 89, [85, 92, 78, 87, 41, 80], 0, 4, 4, 1964, 0],
  ['Zico', 'Brazil', 'CAM', 'CF', 89, [83, 88, 91, 91, 39, 66], 0, 5, 4, 1953, 0],
  ['Bobby Charlton', 'England', 'CM', 'CAM', 89, [83, 89, 88, 86, 62, 75], 0, 4, 5, 1937, 0],
  ['Kaká', 'Brazil', 'CAM', 'CF', 89, [91, 87, 87, 90, 46, 77], 0, 5, 4, 1982, 0],
  ['Andrea Pirlo', 'Italy', 'CM', 'CDM CAM', 88, [64, 80, 93, 87, 67, 66], 0, 4, 4, 1979, 0],
  ['Xavi', 'Spain', 'CM', 'CAM', 88, [72, 76, 93, 90, 66, 68], 0, 4, 4, 1980, 0],
  ['Andrés Iniesta', 'Spain', 'CM', 'CAM LW', 88, [80, 78, 91, 93, 61, 65], 0, 5, 4, 1984, 0],
  ['Steven Gerrard', 'England', 'CM', 'CAM CDM', 88, [80, 87, 89, 84, 75, 85], 0, 4, 4, 1980, 0],
  ['Frank Lampard', 'England', 'CM', 'CAM', 87, [75, 88, 86, 82, 70, 80], 0, 4, 4, 1978, 0],
  ['Roberto Carlos', 'Brazil', 'LB', 'LM', 87, [93, 82, 83, 84, 81, 83], 1, 4, 3, 1973, 0],
  ['Cafu', 'Brazil', 'RB', 'RM', 87, [91, 70, 81, 83, 83, 82], 0, 3, 4, 1970, 0],
  ['Patrick Vieira', 'France', 'CDM', 'CM', 87, [77, 72, 81, 80, 87, 89], 0, 3, 4, 1976, 0],
  ['Rio Ferdinand', 'England', 'CB', '', 87, [82, 51, 70, 72, 89, 84], 0, 2, 3, 1978, 0],
  ['Carles Puyol', 'Spain', 'CB', 'RB', 87, [79, 55, 68, 70, 90, 86], 0, 2, 3, 1978, 0],
  ['Peter Schmeichel', 'Denmark', 'GK', '', 87, [88, 85, 84, 89, 55, 86], 0, 1, 3, 1963, 0],
  ['Gianluigi Buffon', 'Italy', 'GK', '', 88, [88, 87, 76, 91, 56, 90], 0, 1, 3, 1978, 0],
  ['Iker Casillas', 'Spain', 'GK', '', 87, [89, 82, 74, 92, 63, 86], 0, 1, 3, 1981, 0],
  ['Wayne Rooney', 'England', 'ST', 'CAM CF', 87, [82, 88, 85, 85, 52, 84], 0, 4, 4, 1985, 0],
  ['Didier Drogba', 'Côte d\'Ivoire', 'ST', '', 87, [83, 88, 72, 80, 45, 91], 0, 3, 4, 1978, 0],
  ['Zlatan Ibrahimović', 'Sweden', 'ST', '', 88, [79, 90, 80, 86, 40, 88], 0, 4, 4, 1981, 0],
  ['Pavel Nedvěd', 'Czech Republic', 'CM', 'CAM LM', 87, [84, 86, 84, 86, 66, 82], 1, 4, 5, 1972, 0],
  ['Marek Hamšík', 'Slovakia', 'CM', 'CAM', 86, [78, 83, 85, 85, 66, 75], 0, 4, 4, 1987, 0],
  ['Paul Scholes', 'England', 'CM', 'CAM', 86, [70, 84, 89, 84, 69, 74], 0, 3, 4, 1974, 0],
  ['Lothar Matthäus', 'Germany', 'CM', 'CDM', 88, [80, 84, 85, 84, 82, 86], 0, 4, 5, 1961, 0],
  ['Michael Ballack', 'Germany', 'CM', 'CAM', 86, [74, 85, 84, 81, 76, 86], 0, 3, 5, 1976, 0],
  ['Ashley Cole', 'England', 'LB', '', 86, [88, 64, 79, 82, 85, 78], 1, 3, 3, 1980, 0],
  ['Alessandro Nesta', 'Italy', 'CB', '', 88, [76, 50, 70, 70, 92, 82], 0, 2, 3, 1976, 0],
  ['Fabio Cannavaro', 'Italy', 'CB', '', 87, [83, 47, 68, 70, 91, 85], 0, 2, 3, 1973, 0],
  ['Philipp Lahm', 'Germany', 'RB', 'LB CDM', 87, [84, 66, 83, 84, 87, 73], 0, 3, 4, 1983, 0],
  ['Dunga', 'Brazil', 'CDM', 'CM', 86, [70, 72, 83, 77, 85, 85], 0, 3, 4, 1963, 0],
  ['Roberto Baggio', 'Italy', 'CF', 'CAM ST', 88, [84, 89, 86, 91, 35, 68], 0, 5, 4, 1967, 0],
  ['Marta', 'Brazil', 'CAM', 'ST LW', 90, [88, 90, 85, 93, 40, 75], 1, 5, 4, 1986, 1],
  ['Mia Hamm', 'United States', 'ST', '', 89, [89, 90, 81, 88, 38, 76], 0, 4, 4, 1972, 1],
  ['Abby Wambach', 'United States', 'ST', '', 88, [79, 89, 75, 80, 44, 88], 0, 3, 4, 1980, 1],
  ['Birgit Prinz', 'Germany', 'ST', '', 88, [82, 89, 76, 83, 40, 86], 0, 3, 4, 1977, 1],
  ['Homare Sawa', 'Japan', 'CM', 'CAM', 87, [76, 80, 88, 87, 70, 72], 0, 4, 4, 1978, 1],
  ['Kelly Smith', 'England', 'CAM', 'ST', 87, [83, 87, 85, 89, 38, 70], 0, 4, 4, 1978, 1],
  ['Nadine Angerer', 'Germany', 'GK', '', 87, [88, 86, 78, 88, 52, 87], 0, 1, 3, 1978, 1],
  ['Carli Lloyd', 'United States', 'CM', 'CAM ST', 87, [78, 87, 83, 84, 62, 82], 0, 4, 4, 1982, 1]
];
C.HEROES = [
  ['Ji-Sung Park', 'Korea Republic', 'CM', 'RM LM', 86, [85, 76, 80, 83, 72, 82], 0, 3, 4, 1981, 0, 'Premier League'],
  ['Tim Cahill', 'Australia', 'CAM', 'ST', 86, [78, 85, 76, 80, 60, 84], 0, 3, 4, 1979, 0, 'Premier League'],
  ['Robbie Keane', 'Republic of Ireland', 'ST', '', 86, [84, 86, 77, 84, 40, 74], 0, 4, 4, 1980, 0, 'Premier League'],
  ['Jamie Carragher', 'England', 'CB', '', 86, [72, 45, 67, 64, 88, 85], 0, 2, 3, 1978, 0, 'Premier League'],
  ['Yaya Touré', 'Côte d\'Ivoire', 'CM', 'CDM CAM', 88, [80, 84, 86, 84, 78, 90], 0, 4, 4, 1983, 0, 'Premier League'],
  ['David Ginola', 'France', 'LM', 'LW', 86, [86, 82, 83, 89, 38, 74], 0, 5, 4, 1967, 0, 'Premier League'],
  ['Fernando Morientes', 'Spain', 'ST', '', 86, [76, 87, 72, 80, 42, 83], 0, 3, 4, 1976, 0, 'LALIGA EA SPORTS'],
  ['Joaquín', 'Spain', 'RM', 'RW', 86, [88, 78, 82, 87, 40, 68], 0, 4, 4, 1981, 0, 'LALIGA EA SPORTS'],
  ['Diego Forlán', 'Uruguay', 'ST', 'CF', 87, [82, 89, 80, 83, 40, 76], 0, 4, 5, 1979, 0, 'LALIGA EA SPORTS'],
  ['Lúcio', 'Brazil', 'CB', '', 87, [79, 55, 68, 72, 88, 88], 0, 3, 3, 1978, 0, 'Bundesliga'],
  ['Hidetoshi Nakata', 'Japan', 'CAM', 'CM', 86, [79, 80, 86, 85, 62, 74], 0, 4, 4, 1977, 0, 'Serie A Enilive'],
  ['Antonio Di Natale', 'Italy', 'ST', '', 87, [83, 89, 79, 87, 30, 66], 0, 4, 4, 1977, 0, 'Serie A Enilive'],
  ['Jean-Pierre Papin', 'France', 'ST', '', 87, [83, 89, 70, 81, 38, 76], 0, 3, 5, 1963, 0, "Ligue 1 McDonald's"],
  ['Jürgen Kohler', 'Germany', 'CB', '', 86, [76, 46, 64, 65, 89, 84], 0, 2, 3, 1965, 0, 'Bundesliga'],
  ['Landon Donovan', 'United States', 'CAM', 'LW RW', 86, [88, 82, 84, 85, 40, 66], 0, 4, 4, 1982, 0, 'MLS'],
  ['Rafael Márquez', 'Mexico', 'CB', 'CDM', 86, [70, 66, 82, 74, 86, 80], 0, 3, 4, 1979, 0, 'Liga BBVA MX'],
  ['Juan Román Riquelme', 'Argentina', 'CAM', '', 88, [68, 82, 90, 89, 40, 70], 0, 5, 4, 1978, 0, 'LPF'],
  ['Martin Škrtel', 'Slovakia', 'CB', '', 85, [74, 50, 60, 62, 86, 87], 0, 2, 3, 1984, 0, 'Premier League'],
  ['Sun Wen', 'China PR', 'ST', 'CAM', 87, [84, 88, 82, 87, 38, 72], 0, 4, 4, 1973, 1, 'NWSL'],
  ['Kim Little', 'Scotland', 'CM', 'CAM', 86, [78, 82, 87, 86, 66, 70], 0, 4, 4, 1990, 1, 'Barclays WSL'],
  ['Verónica Boquete', 'Spain', 'CAM', 'LW', 86, [82, 83, 85, 88, 40, 68], 0, 4, 4, 1987, 1, 'Liga F Moeve']
];

/* ---------- balíčky ---------- */
/* slots: [počet, tier('bronze'|'silver'|'gold'|'any'), rare(0/1/null), minR, maxR]
   sp: šanca na špeciálnu kartu na slot; icon: šanca na ikonu na balíček; tr: obchodovateľné */
C.PACKS = {
  bronze: { n: 'Bronzový balíček', c: 400, fp: 0, tr: 1, art: 'bronze', slots: [[12, 'bronze', null]], desc: '12 bronzových predmetov.' },
  pbronze: { n: 'Prémiový bronzový', c: 750, fp: 0, tr: 1, art: 'bronze', slots: [[12, 'bronze', 1]], desc: '12 vzácnych bronzových predmetov.' },
  silver: { n: 'Strieborný balíček', c: 2500, fp: 0, tr: 1, art: 'silver', slots: [[12, 'silver', null]], desc: '12 strieborných predmetov.' },
  psilver: { n: 'Prémiový strieborný', c: 3750, fp: 0, tr: 1, art: 'silver', slots: [[12, 'silver', 1]], desc: '12 vzácnych strieborných predmetov.' },
  gold: { n: 'Zlatý balíček', c: 5000, fp: 100, tr: 1, art: 'gold', slots: [[1, 'gold', 1], [11, 'gold', null]], sp: 0.004, desc: '12 zlatých predmetov, 1 vzácny.' },
  pgold: { n: 'Prémiový zlatý', c: 7500, fp: 150, tr: 1, art: 'gold', slots: [[3, 'gold', 1], [9, 'gold', null]], sp: 0.007, desc: '12 zlatých predmetov, 3 vzácne.' },
  rare: { n: 'Vzácni hráči', c: 15000, fp: 300, tr: 1, art: 'goldrare', slots: [[12, 'gold', 1]], sp: 0.012, icon: 0.002, desc: '12 vzácnych zlatých hráčov.' },
  jumbo: { n: 'Jumbo prémiový zlatý', c: 25000, fp: 500, tr: 1, art: 'jumbo', slots: [[6, 'gold', 1], [18, 'gold', null]], sp: 0.012, icon: 0.003, desc: '24 zlatých predmetov, 6 vzácnych.' },
  jrare: { n: 'Jumbo vzácnych hráčov', c: 40000, fp: 800, tr: 1, art: 'jumbo', slots: [[24, 'gold', 1]], sp: 0.016, icon: 0.006, desc: '24 vzácnych zlatých hráčov.' },
  mega: { n: 'Mega balíček', c: 60000, fp: 1200, tr: 1, art: 'mega', slots: [[10, 'gold', 1, 80], [20, 'gold', null]], sp: 0.022, icon: 0.01, desc: '30 zlatých predmetov, 10 vzácnych 80+.' },
  ultimate: { n: 'Ultimate balíček', c: 125000, fp: 2500, tr: 1, art: 'ultimate', slots: [[30, 'gold', 1, 79]], sp: 0.035, icon: 0.025, desc: '30 vzácnych zlatých hráčov 79+, vyššia šanca na špeciál.' },
  promo: { n: 'Promo balíček', c: 150000, fp: 3000, tr: 0, art: 'promo', slots: [[1, 'promo', null], [10, 'gold', 1, 82]], desc: '1 garantovaná karta aktuálneho promo + 10 hráčov 82+. Neobchodovateľné.' },
  totwp: { n: 'Balíček Tímu týždňa', c: 75000, fp: 1500, tr: 0, art: 'totw', slots: [[1, 'totw', null], [5, 'gold', 1, 80]], desc: '1 garantovaný hráč Tímu týždňa + 5 hráčov 80+. Neobchodovateľné.' },
  pick83: { n: 'Výber hráča 83+ (1 z 3)', c: 30000, fp: 600, tr: 0, art: 'pick', pick: [3, 83, 99, 'gold'], desc: 'Vyber si 1 z 3 hráčov 83+. Neobchodovateľné.' },
  iconpick: { n: 'Výber Ikony (1 z 3)', c: 0, fp: 12000, tr: 0, art: 'icon', pick: [3, 0, 99, 'icon'], desc: 'Vyber si 1 z 3 základných Ikon. Neobchodovateľné.' },
  heropick: { n: 'Výber Hrdinu (1 z 2)', c: 0, fp: 5000, tr: 0, art: 'hero', pick: [2, 0, 99, 'hero'], desc: 'Vyber si 1 z 2 Hrdinov. Neobchodovateľné.' }
};
C.SHOP_PACKS = {
  promo: ['promo', 'totwp', 'pick83', 'iconpick', 'heropick'],
  classic: ['bronze', 'pbronze', 'silver', 'psilver', 'gold', 'pgold', 'rare', 'jumbo', 'jrare', 'mega', 'ultimate']
};
/* odmenové (neobchodovateľné) balíčky */
C.REWARD_PACKS = {
  u_gold: { n: 'Malý zlatý balíček', tr: 0, art: 'gold', slots: [[6, 'gold', null]], sp: 0.004 },
  u_pgold: { n: 'Prémiový zlatý (neobch.)', tr: 0, art: 'gold', slots: [[3, 'gold', 1], [9, 'gold', null]], sp: 0.007 },
  u_rare: { n: 'Vzácni hráči (neobch.)', tr: 0, art: 'goldrare', slots: [[12, 'gold', 1]], sp: 0.012, icon: 0.002 },
  u_jumbo: { n: 'Jumbo vzácnych (neobch.)', tr: 0, art: 'jumbo', slots: [[24, 'gold', 1]], sp: 0.016, icon: 0.005 },
  u_3x79: { n: 'Balíček 3 zlatých 79+', tr: 0, art: 'gold', slots: [[3, 'gold', null, 79]] },
  u_10x80: { n: 'Balíček 10 zlatých 80+', tr: 0, art: 'goldrare', slots: [[10, 'gold', null, 80]], sp: 0.01 },
  u_10x82: { n: 'Balíček 10 zlatých 82+', tr: 0, art: 'goldrare', slots: [[10, 'gold', null, 82]], sp: 0.015 },
  u_5x84: { n: 'Balíček 5 zlatých 84+', tr: 0, art: 'mega', slots: [[5, 'gold', null, 84]], sp: 0.02 },
  u_2x86: { n: 'Balíček 2 hráčov 86+', tr: 0, art: 'mega', slots: [[2, 'gold', null, 86]], sp: 0.03 },
  u_pick81: { n: 'Výber hráča 81+ (1 z 3)', tr: 0, art: 'pick', pick: [3, 81, 99, 'gold'] },
  u_pick84: { n: 'Výber hráča 84+ (1 z 3)', tr: 0, art: 'pick', pick: [3, 84, 99, 'gold'] },
  u_pick86: { n: 'Výber hráča 86+ (1 z 2)', tr: 0, art: 'pick', pick: [2, 86, 99, 'gold'] },
  u_totw: { n: 'Hráč Tímu týždňa', tr: 0, art: 'totw', slots: [[1, 'totw', null]] },
  u_promo: { n: 'Hráč aktuálneho promo', tr: 0, art: 'promo', slots: [[1, 'promo', null]] },
  u_icon88: { n: 'Výber Ikony max. 88 (1 z 3)', tr: 0, art: 'icon', pick: [3, 0, 88, 'icon'] },
  u_icon90: { n: 'Výber Ikony max. 90 (1 z 3)', tr: 0, art: 'icon', pick: [3, 0, 90, 'icon'] },
  u_hero: { n: 'Výber Hrdinu (1 z 2)', tr: 0, art: 'hero', pick: [2, 0, 99, 'hero'] },
  u_silver: { n: 'Strieborný balíček (neobch.)', tr: 0, art: 'silver', slots: [[12, 'silver', null]] },
  u_bronze: { n: 'Bronzový balíček (neobch.)', tr: 0, art: 'bronze', slots: [[12, 'bronze', null]] },
  t_gold: { n: 'Prémiový zlatý', tr: 1, art: 'gold', slots: [[3, 'gold', 1], [9, 'gold', null]], sp: 0.007 },
  t_rare: { n: 'Vzácni hráči', tr: 1, art: 'goldrare', slots: [[12, 'gold', 1]], sp: 0.012, icon: 0.002 },
  t_jumbo: { n: 'Jumbo prémiový zlatý', tr: 1, art: 'jumbo', slots: [[6, 'gold', 1], [18, 'gold', null]], sp: 0.012, icon: 0.003 },
  t_mega: { n: 'Mega balíček', tr: 1, art: 'mega', slots: [[10, 'gold', 1, 80], [20, 'gold', null]], sp: 0.022, icon: 0.01 }
};
C.allPacks = () => Object.assign({}, C.PACKS, C.REWARD_PACKS);

/* ---------- obchod: mince a FC Pointy (simulovaný nákup – zadarmo) ---------- */
C.COIN_BUNDLES = [[50000, '4,99 €'], [150000, '9,99 €'], [500000, '24,99 €'], [1500000, '49,99 €'], [5000000, '99,99 €']];
C.FP_BUNDLES = [[100, '0,99 €', 0], [500, '4,99 €', 0], [1050, '9,99 €', 50], [2800, '24,99 €', 300], [5900, '49,99 €', 900], [12000, '99,99 €', 2000]];
C.CONSUMABLES = {
  poschange: { n: 'Zmena pozície', d: 'Pridá kartičke novú pozíciu (natrvalo).', c: 2000, fp: 40 },
  chemstyle: { n: 'Štýl chémie', d: 'Nasadí kartičke ľubovoľný štýl chémie.', c: 1500, fp: 30 }
};

/* ---------- úrovne – prvé rýchlo, potom pomaly, potom navyše ---------- */
C.UNLOCKS = {
  1: ['sb', 'friendly', 'sbc', 'shop'],
  2: ['market'],
  3: ['rivals'],
  4: ['draft'],
  5: ['rush'],
  6: ['evo'],
  7: ['gallery'],
  8: ['champs']
};
C.FEATURE_NAMES = { sb: 'Squad Battles', friendly: 'Priateľské zápasy', sbc: 'Výzvy (SBC)', shop: 'Obchod', market: 'Prestupový trh', rivals: 'Divízie', draft: 'Draft', rush: 'Rush', evo: 'Evolúcie', gallery: 'FUT Galéria', champs: 'Champions' };
C.featureLevel = function (f) { for (const l in C.UNLOCKS) if (C.UNLOCKS[l].includes(f)) return +l; return 1; };
C.LEVEL_REWARD_MAX = 40;
C.xpForLevel = function (lvl) { // XP potrebné na postup z lvl na lvl+1
  if (lvl < 10) return 60 + lvl * 40;          // 1–10: rýchlo
  if (lvl < 40) return 1200 + (lvl - 10) * 140; // 11–40: pomaly
  return 6000 + (lvl - 40) * 250;               // 41+: navyše, bez odmien
};
C.levelReward = function (lvl) {
  if (lvl > C.LEVEL_REWARD_MAX) return null;
  const t = {
    2: { coins: 1500 }, 3: { pack: 'u_gold' }, 4: { coins: 2500 }, 5: { pack: 'u_3x79' }, 6: { coins: 3000 }, 7: { pack: 'u_pgold' }, 8: { coins: 5000 }, 9: { pack: 'u_pick81' }, 10: { pack: 'u_rare', coins: 5000 },
    15: { pack: 'u_10x80' }, 20: { pack: 'u_pick84', coins: 10000 }, 25: { pack: 'u_10x82' }, 30: { pack: 'u_2x86', coins: 15000 }, 35: { pack: 'u_5x84' }, 40: { pack: 'u_icon88', coins: 25000 }
  };
  if (t[lvl]) return t[lvl];
  if (lvl > 10) return lvl % 2 ? { coins: 1500 + lvl * 50 } : { pack: lvl % 4 === 0 ? 'u_rare' : 'u_pgold' };
  return { coins: 1000 };
};

/* ---------- divízie ---------- */
C.DIVISIONS = [
  { n: 'Divízia 10', need: 3, r: 64, rew: { coins: 1500, pack: 'u_gold' } },
  { n: 'Divízia 9', need: 3, r: 68, rew: { coins: 2000, pack: 'u_gold' } },
  { n: 'Divízia 8', need: 4, r: 72, rew: { coins: 3000, pack: 'u_pgold' } },
  { n: 'Divízia 7', need: 5, r: 75, rew: { coins: 4000, pack: 'u_pgold' } },
  { n: 'Divízia 6', need: 5, r: 78, rew: { coins: 5000, pack: 'u_rare' } },
  { n: 'Divízia 5', need: 7, r: 81, rew: { coins: 7000, pack: 'u_rare' } },
  { n: 'Divízia 4', need: 8, r: 83, rew: { coins: 9000, pack: 'u_10x80' } },
  { n: 'Divízia 3', need: 10, r: 85, rew: { coins: 12000, pack: 'u_10x82' } },
  { n: 'Divízia 2', need: 12, r: 87, rew: { coins: 16000, pack: 'u_jumbo' } },
  { n: 'Divízia 1', need: 14, r: 89, rew: { coins: 22000, pack: 'u_5x84' } },
  { n: 'Elite', need: 999, r: 91, rew: { coins: 35000, pack: 'u_2x86' } }
];
/* Squad Battles – obtiažnosti a body */
C.SB_DIFF = [
  { n: 'Začiatočník', d: -10, w: 60 }, { n: 'Amatér', d: -6, w: 90 }, { n: 'Poloprofesionál', d: -3, w: 130 }, { n: 'Profesionál', d: 0, w: 180 },
  { n: 'Svetová trieda', d: 3, w: 240 }, { n: 'Legendárny', d: 6, w: 320 }, { n: 'Ultimate', d: 9, w: 420 }
];
C.SB_TIERS = [
  { n: 'Elite 1', pts: 9000, rew: { coins: 30000, pack: 'u_2x86' } }, { n: 'Elite 2', pts: 7500, rew: { coins: 22000, pack: 'u_5x84' } },
  { n: 'Gold 1', pts: 6000, rew: { coins: 15000, pack: 'u_10x82' } }, { n: 'Gold 2', pts: 4500, rew: { coins: 10000, pack: 'u_10x80' } },
  { n: 'Gold 3', pts: 3000, rew: { coins: 7000, pack: 'u_rare' } }, { n: 'Silver 1', pts: 2000, rew: { coins: 4500, pack: 'u_pgold' } },
  { n: 'Silver 2', pts: 1200, rew: { coins: 3000, pack: 'u_gold' } }, { n: 'Bronze', pts: 400, rew: { coins: 1500, pack: 'u_gold' } }
];
C.CHAMPS_REWARDS = [
  [15, { coins: 120000, pack: 'u_icon90' }], [13, { coins: 80000, pack: 'u_2x86' }], [11, { coins: 55000, pack: 'u_5x84' }], [9, { coins: 40000, pack: 'u_10x82' }],
  [7, { coins: 28000, pack: 'u_jumbo' }], [5, { coins: 18000, pack: 'u_rare' }], [3, { coins: 10000, pack: 'u_pgold' }], [0, { coins: 4000 }]
];
C.DRAFT_REWARDS = [
  { coins: 2000, pack: 'u_gold' }, { coins: 5000, pack: 'u_pgold' }, { coins: 9000, pack: 'u_rare' }, { coins: 15000, pack: 'u_jumbo' }, { coins: 30000, pack: 'u_10x82', fp: 0 }
];
C.DRAFT_COST = { c: 15000, fp: 300 };
C.RUSH_REWARDS = { win: { coins: 900, xp: 60, pts: 3 }, draw: { coins: 500, xp: 40, pts: 1 }, loss: { coins: 250, xp: 25, pts: 0 } };
C.RUSH_MILESTONES = [[6, { pack: 'u_gold' }], [15, { pack: 'u_pgold' }], [30, { pack: 'u_rare' }], [50, { pack: 'u_10x80' }]];

/* ---------- AI kluby pre Divízie (vymyslené mená) ---------- */
C.AI_CLUB_NAMES = ['FC Galaktik', 'Dynamo Neón', 'Sporting Turbo', 'AC Diamant', 'Inter Kométa', 'Real Búrka', 'Atlético Fénix', 'Olympia Orol', 'FC Tornádo', 'Union Titán', 'Rapid Meteor', 'Spartak Plameň', 'FC Hviezdoslav', 'Victoria Laser', 'Slávia Komando', 'Akadémia Zenit', 'FC Bumerang', 'Athletico Vlk', 'United Grizzly', 'FC Kobra', 'Lokomotíva Turbo', 'Racing Pantera', 'FC Maják', 'Calcio Vulkán'];

/* ---------- výzvy (SBC) ---------- */
/* req: tr (rating tímu), leagues {min,max}, nations {min,max}, clubs{max}, sameLeague, sameNation, sameClub, rare, gold, silver, bronze, minOvr, maxOvr, special, n (počet) */
C.SBC_UPGRADES = [
  { id: 'up_bronze', n: 'Bronzový upgrade', d: 'Vymeň bronzových hráčov za strieborný balíček.', rep: true, squads: [{ n: 'Bronzová výmena', req: { n: 11, bronze: 11 } }], rew: { pack: 'u_silver' } },
  { id: 'up_silver', n: 'Strieborný upgrade', d: 'Vymeň strieborných hráčov za odmenu.', rep: true, squads: [{ n: 'Strieborná výmena', req: { n: 11, silver: 11 } }], rew: { pack: 'u_gold' } },
  { id: 'up_79', n: 'Balíček 3 zlatých 79+', d: 'Pošli tím s ratingom 77.', rep: true, squads: [{ n: 'Hodnotenie 77', req: { n: 11, tr: 77 } }], rew: { pack: 'u_3x79' } },
  { id: 'up_81', n: 'Výber 81+ (1 z 3)', d: 'Rating tímu 79 a aspoň 2 vzácni.', rep: true, squads: [{ n: 'Hodnotenie 79', req: { n: 11, tr: 79, rare: 2 } }], rew: { pack: 'u_pick81' } },
  { id: 'up_10x80', n: '10× 80+ upgrade', d: 'Rating tímu 81.', rep: true, squads: [{ n: 'Hodnotenie 81', req: { n: 11, tr: 81 } }], rew: { pack: 'u_10x80' } },
  { id: 'up_10x82', n: '10× 82+ upgrade', d: 'Rating tímu 83.', rep: true, squads: [{ n: 'Hodnotenie 83', req: { n: 11, tr: 83 } }], rew: { pack: 'u_10x82' } },
  { id: 'up_84', n: 'Výber 84+ (1 z 3)', d: 'Rating tímu 84 a 3 ligy.', rep: true, squads: [{ n: 'Hodnotenie 84', req: { n: 11, tr: 84, leagues: { min: 3 }, chem: 15 } }], rew: { pack: 'u_pick84' } },
  { id: 'up_86', n: '2× 86+ upgrade', d: 'Dva tímy – 85 a 86.', rep: true, squads: [{ n: 'Hodnotenie 85', req: { n: 11, tr: 85, chem: 16 } }, { n: 'Hodnotenie 86', req: { n: 11, tr: 86, chem: 18 } }], rew: { pack: 'u_2x86' } },
  { id: 'up_totw', n: 'Tím týždňa upgrade', d: 'Garantovaný hráč aktuálneho Tímu týždňa.', rep: true, squads: [{ n: 'Hodnotenie 83', req: { n: 11, tr: 83, rare: 3 } }], rew: { pack: 'u_totw' } },
  { id: 'up_icon', n: 'Základná Ikona (max. 90)', d: 'Výber 1 z 3 Ikon s ratingom max. 90.', rep: false, squads: [{ n: 'Hodnotenie 86', req: { n: 11, tr: 86 } }, { n: 'Hodnotenie 87', req: { n: 11, tr: 87 } }, { n: 'Ligy a národy', req: { n: 11, tr: 85, nations: { min: 5 }, leagues: { min: 4 }, chem: 20 } }], rew: { pack: 'u_icon90' } },
  { id: 'up_hero', n: 'Výber Hrdinu', d: 'Výber 1 z 2 Hrdinov.', rep: false, squads: [{ n: 'Hodnotenie 84', req: { n: 11, tr: 84 } }, { n: 'Hodnotenie 85', req: { n: 11, tr: 85, leagues: { min: 3 } } }], rew: { pack: 'u_hero' } }
];
C.SBC_HYBRID = [
  { id: 'hy_league', n: 'Ligová súhra', d: 'Aspoň 5 hráčov z jednej ligy a rating 75.', rep: true, squads: [{ n: 'Jedna liga', req: { n: 11, sameLeague: 5, tr: 75, chem: 18 } }], rew: { pack: 'u_pgold' } },
  { id: 'hy_nations', n: 'Svet futbalu', d: 'Aspoň 6 rôznych národností.', rep: true, squads: [{ n: 'Národy', req: { n: 11, nations: { min: 6 }, tr: 74 } }], rew: { pack: 'u_gold', coins: 1000 } },
  { id: 'hy_club', n: 'Klubová legenda', d: 'Aspoň 3 hráči z rovnakého klubu, rating 78.', rep: true, squads: [{ n: 'Jeden klub', req: { n: 11, sameClub: 3, tr: 78, chem: 15 } }], rew: { pack: 'u_rare' } },
  { id: 'hy_women', n: 'Ženská sila', d: 'Rating 80, aspoň 4 ligy.', rep: true, squads: [{ n: 'Mix', req: { n: 11, tr: 80, leagues: { min: 4 } } }], rew: { pack: 'u_rare', coins: 2000 } }
];
/* „Zjednodušené“ výzvy FC 27 – odošli ľubovoľné predmety do skóre */
C.SBC_SCORE = [
  { id: 'sc_bs', n: 'Bronzová a strieborná výmena', d: 'Odošli skóre 500 (bronz a striebro).', score: 500, tiers: ['bronze', 'silver'], rew: { pack: 'u_gold' } },
  { id: 'sc_gold', n: 'Zlatá výmena', d: 'Odošli skóre 1 250.', score: 1250, tiers: ['gold'], rew: { pack: 'u_pgold' } },
  { id: 'sc_big', n: 'Veľká výmena', d: 'Odošli skóre 4 000.', score: 4000, tiers: ['gold'], rew: { pack: 'u_10x82' } }
];
C.itemScore = function (card) {
  if (card.tier === 'bronze') return 8 + (card.rare ? 4 : 0);
  if (card.tier === 'silver') return 16 + (card.rare ? 6 : 0);
  return Math.round(40 + Math.max(0, card.r - 75) * 18 + (card.rare ? 10 : 0) + (card.ed !== 'base' ? 120 : 0));
};

/* ---------- ciele ---------- */
C.FOUNDATIONS = [
  { id: 'f_squad', n: 'Postav si tím', d: 'Otvor Tím a ulož zostavu.', ev: 'squad_save', t: 1, rew: { coins: 500, xp: 80 } },
  { id: 'f_match', n: 'Prvý zápas', d: 'Odohraj ľubovoľný zápas.', ev: 'match', t: 1, rew: { pack: 'u_gold', xp: 120 } },
  { id: 'f_pack', n: 'Otvor balíček', d: 'Otvor ľubovoľný balíček.', ev: 'pack_open', t: 1, rew: { coins: 750, xp: 60 } },
  { id: 'f_sbc', n: 'Prvá výzva', d: 'Dokonči ľubovoľnú výzvu (SBC).', ev: 'sbc_done', t: 1, rew: { pack: 'u_3x79', xp: 100 } },
  { id: 'f_buy', n: 'Nákup na trhu', d: 'Kúp hráča na prestupovom trhu.', ev: 'market_buy', t: 1, rew: { coins: 1000, xp: 80 } },
  { id: 'f_list', n: 'Predaj na trhu', d: 'Daj kartu na prestupový trh.', ev: 'market_list', t: 1, rew: { coins: 1000, xp: 80 } },
  { id: 'f_win3', n: 'Tri výhry', d: 'Vyhraj 3 zápasy.', ev: 'win', t: 3, rew: { pack: 'u_pgold', xp: 150 } },
  { id: 'f_rivals', n: 'Divízie', d: 'Odohraj zápas v Divíziách.', ev: 'rivals_match', t: 1, rew: { pack: 'u_rare', xp: 150 } },
  { id: 'f_draft', n: 'Draft', d: 'Odohraj Draft.', ev: 'draft_match', t: 1, rew: { coins: 3000, xp: 150 } },
  { id: 'f_rush', n: 'Rush', d: 'Odohraj zápas Rush.', ev: 'rush_match', t: 1, rew: { pack: 'u_pgold', xp: 150 } },
  { id: 'f_evo', n: 'Evolúcia', d: 'Spusti evolúciu.', ev: 'evo_start', t: 1, rew: { coins: 3000, xp: 150 } },
  { id: 'f_gal', n: 'Galéria', d: 'Ohodnoť sadu v Galérii.', ev: 'gallery_grade', t: 1, rew: { pack: 'u_10x80', xp: 200 } }
];
C.DAILY = [
  { id: 'd_login', n: 'Denné prihlásenie', d: 'Prihlás sa do hry.', ev: 'login', t: 1, rew: { coins: 500, xp: 30 } },
  { id: 'd_play', n: 'Odohraj 3 zápasy', d: 'Akýkoľvek režim.', ev: 'match', t: 3, rew: { coins: 1500, xp: 80 } },
  { id: 'd_win', n: 'Vyhraj 2 zápasy', d: 'Akýkoľvek režim.', ev: 'win', t: 2, rew: { pack: 'u_gold', xp: 80 } },
  { id: 'd_goals', n: 'Daj 6 gólov', d: 'V ľubovoľných zápasoch.', ev: 'goal', t: 6, rew: { coins: 1200, xp: 60 } },
  { id: 'd_sbc', n: 'Dokonči výzvu', d: 'Akúkoľvek SBC.', ev: 'sbc_done', t: 1, rew: { coins: 1000, xp: 50 } }
];
/* týždenné (24 h) ciele s podmienkami na ligu/národnosť – generujú sa podľa cyklu */
C.WEEKLY_TEMPLATES = [
  { n: 'Góly z {L}', d: 'Daj 5 gólov hráčmi z {L}.', ev: 'goal_league', t: 5, rew: { pack: 'u_rare', xp: 150 } },
  { n: 'Asistencie z {L}', d: 'Zaznamenaj 4 asistencie hráčmi z {L}.', ev: 'assist_league', t: 4, rew: { pack: 'u_pgold', xp: 120 } },
  { n: '{N} v akcii', d: 'Daj 3 góly hráčmi s národnosťou {N}.', ev: 'goal_nation', t: 3, rew: { pack: 'u_10x80', xp: 150 } },
  { n: 'Víťazná séria', d: 'Vyhraj 5 zápasov.', ev: 'win', t: 5, rew: { pack: 'u_jumbo', xp: 200 } },
  { n: 'Čisté konto', d: 'Udrž 3 čisté kontá.', ev: 'cleansheet', t: 3, rew: { pack: 'u_rare', xp: 150 } },
  { n: 'Divízie', d: 'Vyhraj 3 zápasy v Divíziách.', ev: 'rivals_win', t: 3, rew: { pack: 'u_10x82', xp: 200 } },
  { n: 'Squad Battles', d: 'Odohraj 4 zápasy Squad Battles.', ev: 'sb_match', t: 4, rew: { pack: 'u_pgold', coins: 2000, xp: 150 } }
];
C.WEEKLY_LEAGUES = ['Premier League', 'LALIGA EA SPORTS', 'Bundesliga', 'Serie A Enilive', "Ligue 1 McDonald's", 'Barclays WSL', 'Liga F Moeve', 'Eredivisie', 'Liga Portugal'];
C.WEEKLY_NATIONS = ['Brazil', 'France', 'England', 'Spain', 'Germany', 'Argentina', 'Portugal', 'Holland', 'Italy'];

/* ---------- evolúcie (s vetvením ako vo FC 27) ---------- */
/* req: maxR, maxFacet:[i,v], pos:[...], tier, notSpecial ; levels: [{task:{ev,t}, up:{r,f:[6],ps,pos}}], branch: index úrovne s výberom (A/B) */
C.EVOS = [
  { id: 'ev_speed', n: 'Rýchly krok', d: 'Pre krídelníkov a útočníkov do 82.', cost: { c: 0 }, req: { maxR: 82, pos: ['LW', 'RW', 'ST', 'LM', 'RM', 'CAM'], maxFacet: [0, 88] },
    levels: [{ task: { ev: 'played', t: 2 }, up: { r: 1, f: [3, 0, 0, 2, 0, 0] } }, { task: { ev: 'goal', t: 2 }, up: { r: 1, f: [2, 2, 0, 2, 0, 0] } },
      { choose: [{ n: 'Cesta A – Strelec', task: { ev: 'goal', t: 3 }, up: { r: 2, f: [0, 4, 0, 1, 0, 1], ps: ['Finesse Shot'] } }, { n: 'Cesta B – Tvorca', task: { ev: 'assist', t: 3 }, up: { r: 2, f: [1, 0, 4, 2, 0, 0], ps: ['Incisive Pass'] } }] }] },
  { id: 'ev_wall', n: 'Obranný múr', d: 'Pre obrancov do 80.', cost: { c: 2500 }, req: { maxR: 80, pos: ['CB', 'LB', 'RB', 'CDM'] },
    levels: [{ task: { ev: 'played', t: 2 }, up: { r: 1, f: [1, 0, 0, 0, 3, 2] } }, { task: { ev: 'cleansheet', t: 2 }, up: { r: 2, f: [2, 0, 1, 0, 3, 2] } },
      { choose: [{ n: 'Cesta A – Rozohrávač', task: { ev: 'win', t: 2 }, up: { r: 2, f: [0, 0, 5, 2, 1, 0], ps: ['Long Ball Pass'], pos: ['CDM'] } }, { n: 'Cesta B – Tvrďas', task: { ev: 'win', t: 2 }, up: { r: 2, f: [1, 0, 0, 0, 3, 4], ps: ['Bruiser'] } }] }] },
  { id: 'ev_engine', n: 'Motor zálohy', d: 'Pre stredných záložníkov do 83.', cost: { fp: 150, c: 15000 }, req: { maxR: 83, pos: ['CM', 'CDM', 'CAM'] },
    levels: [{ task: { ev: 'played', t: 3 }, up: { r: 1, f: [2, 1, 2, 2, 1, 1] } }, { task: { ev: 'assist', t: 2 }, up: { r: 1, f: [1, 1, 3, 2, 0, 1] } }, { task: { ev: 'win', t: 3 }, up: { r: 2, f: [2, 2, 2, 2, 2, 2], ps: ['Relentless'] } }] },
  { id: 'ev_young', n: 'Mladý talent', d: 'Pre hráčov do 23 rokov a ratingu 78.', cost: { c: 0 }, req: { maxR: 78, maxAge: 23 },
    levels: [{ task: { ev: 'played', t: 3 }, up: { r: 2, f: [2, 2, 2, 2, 2, 2] } }, { task: { ev: 'win', t: 3 }, up: { r: 2, f: [2, 2, 2, 2, 2, 2] } }, { task: { ev: 'played', t: 4 }, up: { r: 2, f: [2, 2, 2, 2, 2, 2] } }] },
  { id: 'ev_keeper', n: 'Brankárske rukavice', d: 'Pre brankárov do 82.', cost: { c: 5000 }, req: { maxR: 82, pos: ['GK'] },
    levels: [{ task: { ev: 'played', t: 2 }, up: { r: 1, f: [2, 2, 1, 2, 0, 2] } }, { task: { ev: 'cleansheet', t: 2 }, up: { r: 2, f: [2, 2, 1, 3, 1, 2], ps: ['Far Reach'] } }] },
  { id: 'ev_silver', n: 'Strieborná hviezda', d: 'Strieborný hráč sa zmení na zlatého.', cost: { c: 0 }, req: { maxR: 74, tier: 'silver' },
    levels: [{ task: { ev: 'played', t: 2 }, up: { r: 3, f: [3, 3, 3, 3, 3, 3] } }, { task: { ev: 'win', t: 2 }, up: { r: 4, f: [3, 3, 3, 3, 3, 3] } }] }
];

/* ---------- galéria ---------- */
C.GALLERY_SETS = [
  { id: 'g_pl', n: 'Premier League', f: { league: 'Premier League' } },
  { id: 'g_ll', n: 'LALIGA EA SPORTS', f: { league: 'LALIGA EA SPORTS' } },
  { id: 'g_bl', n: 'Bundesliga', f: { league: 'Bundesliga' } },
  { id: 'g_sa', n: 'Serie A Enilive', f: { league: 'Serie A Enilive' } },
  { id: 'g_l1', n: "Ligue 1 McDonald's", f: { league: "Ligue 1 McDonald's" } },
  { id: 'g_wsl', n: 'Barclays WSL', f: { league: 'Barclays WSL' } },
  { id: 'g_lf', n: 'Liga F Moeve', f: { league: 'Liga F Moeve' } },
  { id: 'g_mls', n: 'MLS', f: { league: 'MLS' } },
  { id: 'g_bronze', n: 'Bronzová zbierka', f: { tier: 'bronze' } },
  { id: 'g_silver', n: 'Strieborná zbierka', f: { tier: 'silver' } },
  { id: 'g_gold', n: 'Zlatá zbierka', f: { tier: 'gold' } },
  { id: 'g_special', n: 'Špeciálne edície', f: { special: true } },
  { id: 'g_icon', n: 'Ikony a Hrdinovia', f: { iconHero: true } },
  { id: 'g_bra', n: 'Brazília', f: { nation: 'Brazil' } },
  { id: 'g_fra', n: 'Francúzsko', f: { nation: 'France' } },
  { id: 'g_svk', n: 'Slovensko', f: { nation: 'Slovakia' } }
];
C.GALLERY_GRADES = [['S', 88, 120], ['A', 84, 70], ['B', 80, 40], ['C', 75, 20], ['D', 0, 8]];
C.GALLERY_STORE = [
  { id: 'gs_gold', n: 'Prémiový zlatý (neobch.)', cost: 30, rew: { pack: 'u_pgold' } },
  { id: 'gs_rare', n: 'Vzácni hráči (neobch.)', cost: 60, rew: { pack: 'u_rare' } },
  { id: 'gs_82', n: '10× 82+', cost: 120, rew: { pack: 'u_10x82' } },
  { id: 'gs_86', n: '2× 86+', cost: 250, rew: { pack: 'u_2x86' } },
  { id: 'gs_hall', n: 'Hráč Siene slávy FUT', cost: 400, rew: { hall: true } },
  { id: 'gs_icon', n: 'Výber Ikony max. 90', cost: 700, rew: { pack: 'u_icon90' } }
];
