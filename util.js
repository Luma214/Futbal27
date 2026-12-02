/* Football 27 – pomocné funkcie, vlajky, farby klubov */
'use strict';

const U = {};

/* ---------- náhoda a hashovanie ---------- */
U.hash = function (str) {
  let h = 2166136261 >>> 0;
  str = String(str);
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
};
U.rng = function (seed) {
  let a = (typeof seed === 'number' ? seed : U.hash(seed)) >>> 0;
  return function () {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};
U.rand = Math.random;
U.ri = (r, a, b) => a + Math.floor(r() * (b - a + 1));
U.pick = (r, arr) => arr[Math.floor(r() * arr.length)];
U.shuffle = function (r, arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
U.weighted = function (r, items, wfn) {
  let tot = 0;
  const ws = items.map(it => { const w = Math.max(0, wfn(it)); tot += w; return w; });
  if (tot <= 0) return items[Math.floor(r() * items.length)];
  let x = r() * tot;
  for (let i = 0; i < items.length; i++) { x -= ws[i]; if (x <= 0) return items[i]; }
  return items[items.length - 1];
};
U.clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/* ---------- formátovanie ---------- */
U.fmt = n => Math.round(n).toLocaleString('sk-SK').replace(/ /g, ' ');
U.fmtShort = function (n) {
  if (n >= 1e6) return (n / 1e6).toFixed(n >= 1e7 ? 0 : 1).replace('.', ',') + ' mil.';
  if (n >= 1e4) return Math.round(n / 1e3) + ' tis.';
  return U.fmt(n);
};
U.time = function (ms) {
  if (ms < 0) ms = 0;
  const s = Math.floor(ms / 1000), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), ss = s % 60;
  if (h > 0) return h + ' h ' + String(m).padStart(2, '0') + ' min';
  return m + ':' + String(ss).padStart(2, '0');
};
U.esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
U.norm = s => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

/* ---------- ceny – kroky ako na trhu ---------- */
U.roundPrice = function (p) {
  let step;
  if (p < 1000) step = 50; else if (p < 10000) step = 100; else if (p < 50000) step = 250; else if (p < 100000) step = 500; else step = 1000;
  return Math.max(150, Math.round(p / step) * step);
};
U.priceStep = function (p, dir) {
  let step;
  if (p < 1000) step = 50; else if (p < 10000) step = 100; else if (p < 50000) step = 250; else if (p < 100000) step = 500; else step = 1000;
  return Math.max(150, p + dir * step);
};

/* ---------- vlajky krajín (skutočné vlajky z flagcdn) ---------- */
U.NATION_ISO = {
  'Afghanistan': 'af', 'Albania': 'al', 'Algeria': 'dz', 'Andorra': 'ad', 'Angola': 'ao', 'Antigua and Barbuda': 'ag', 'Argentina': 'ar', 'Armenia': 'am', 'Australia': 'au', 'Austria': 'at', 'Azerbaijan': 'az', 'Bangladesh': 'bd', 'Barbados': 'bb', 'Belarus': 'by', 'Belgium': 'be', 'Benin': 'bj', 'Bermuda': 'bm', 'Bolivia': 'bo', 'Bosnia and Herzegovina': 'ba', 'Brazil': 'br', 'Bulgaria': 'bg', 'Burkina Faso': 'bf', 'Burundi': 'bi', 'Cameroon': 'cm', 'Canada': 'ca', 'Cape Verde Islands': 'cv', 'Central African Republic': 'cf', 'Chad': 'td', 'Chile': 'cl', 'China PR': 'cn', 'Chinese Taipei': 'tw', 'Colombia': 'co', 'Comoros': 'km', 'Congo': 'cg', 'Congo DR': 'cd', 'Costa Rica': 'cr', 'Croatia': 'hr', 'Cuba': 'cu', 'Curaçao': 'cw', 'Cyprus': 'cy', 'Czech Republic': 'cz', "Côte d'Ivoire": 'ci', 'Denmark': 'dk', 'Dominican Republic': 'do', 'Ecuador': 'ec', 'Egypt': 'eg', 'El Salvador': 'sv', 'England': 'gb-eng', 'Equatorial Guinea': 'gq', 'Eritrea': 'er', 'Estonia': 'ee', 'Faroe Islands': 'fo', 'Finland': 'fi', 'France': 'fr', 'Gabon': 'ga', 'Gambia': 'gm', 'Georgia': 'ge', 'Germany': 'de', 'Ghana': 'gh', 'Gibraltar': 'gi', 'Greece': 'gr', 'Grenada': 'gd', 'Guatemala': 'gt', 'Guinea': 'gn', 'Guinea-Bissau': 'gw', 'Guyana': 'gy', 'Haiti': 'ht', 'Holland': 'nl', 'Honduras': 'hn', 'Hong Kong': 'hk', 'Hungary': 'hu', 'Iceland': 'is', 'India': 'in', 'Indonesia': 'id', 'Iran': 'ir', 'Iraq': 'iq', 'Israel': 'il', 'Italy': 'it', 'Jamaica': 'jm', 'Japan': 'jp', 'Jordan': 'jo', 'Kazakhstan': 'kz', 'Kenya': 'ke', 'Korea DPR': 'kp', 'Korea Republic': 'kr', 'Kosovo': 'xk', 'Latvia': 'lv', 'Lebanon': 'lb', 'Liberia': 'lr', 'Libya': 'ly', 'Liechtenstein': 'li', 'Lithuania': 'lt', 'Luxembourg': 'lu', 'Madagascar': 'mg', 'Malawi': 'mw', 'Mali': 'ml', 'Malta': 'mt', 'Mauritania': 'mr', 'Mauritius': 'mu', 'Mexico': 'mx', 'Moldova': 'md', 'Montenegro': 'me', 'Montserrat': 'ms', 'Morocco': 'ma', 'Mozambique': 'mz', 'Namibia': 'na', 'New Caledonia': 'nc', 'New Zealand': 'nz', 'Niger': 'ne', 'Nigeria': 'ng', 'North Macedonia': 'mk', 'Northern Ireland': 'gb-nir', 'Norway': 'no', 'Oman': 'om', 'Pakistan': 'pk', 'Palestine': 'ps', 'Panama': 'pa', 'Paraguay': 'py', 'Peru': 'pe', 'Philippines': 'ph', 'Poland': 'pl', 'Portugal': 'pt', 'Puerto Rico': 'pr', 'Qatar': 'qa', 'Republic of Ireland': 'ie', 'Romania': 'ro', 'Russia': 'ru', 'Rwanda': 'rw', 'Saudi Arabia': 'sa', 'Scotland': 'gb-sct', 'Senegal': 'sn', 'Serbia': 'rs', 'Sierra Leone': 'sl', 'Slovakia': 'sk', 'Slovenia': 'si', 'Somalia': 'so', 'South Africa': 'za', 'Spain': 'es', 'Sri Lanka': 'lk', 'St. Kitts and Nevis': 'kn', 'St. Lucia': 'lc', 'Suriname': 'sr', 'Sweden': 'se', 'Switzerland': 'ch', 'Syria': 'sy', 'São Tomé e Príncipe': 'st', 'Tanzania': 'tz', 'Thailand': 'th', 'Togo': 'tg', 'Trinidad and Tobago': 'tt', 'Tunisia': 'tn', 'Turkey': 'tr', 'Uganda': 'ug', 'Ukraine': 'ua', 'United Arab Emirates': 'ae', 'United States': 'us', 'Uruguay': 'uy', 'Uzbekistan': 'uz', 'Vanuatu': 'vu', 'Venezuela': 've', 'Wales': 'gb-wls', 'Yemen': 'ye', 'Zambia': 'zm', 'Zimbabwe': 'zw'
};
U.NATION_SK = {
  'England': 'Anglicko', 'France': 'Francúzsko', 'Spain': 'Španielsko', 'Germany': 'Nemecko', 'Italy': 'Taliansko', 'Brazil': 'Brazília', 'Argentina': 'Argentína', 'Portugal': 'Portugalsko', 'Holland': 'Holandsko', 'Belgium': 'Belgicko', 'Croatia': 'Chorvátsko', 'Slovakia': 'Slovensko', 'Czech Republic': 'Česko', 'Poland': 'Poľsko', 'Hungary': 'Maďarsko', 'Austria': 'Rakúsko', 'Switzerland': 'Švajčiarsko', 'Denmark': 'Dánsko', 'Sweden': 'Švédsko', 'Norway': 'Nórsko', 'Finland': 'Fínsko', 'Scotland': 'Škótsko', 'Wales': 'Wales', 'Republic of Ireland': 'Írsko', 'Northern Ireland': 'Severné Írsko', 'United States': 'USA', 'Mexico': 'Mexiko', 'Canada': 'Kanada', 'Japan': 'Japonsko', 'Korea Republic': 'Kórea', 'Morocco': 'Maroko', 'Senegal': 'Senegal', 'Nigeria': 'Nigéria', 'Egypt': 'Egypt', "Côte d'Ivoire": 'Pobrežie Slonoviny', 'Ghana': 'Ghana', 'Cameroon': 'Kamerun', 'Algeria': 'Alžírsko', 'Uruguay': 'Uruguaj', 'Colombia': 'Kolumbia', 'Chile': 'Čile', 'Ecuador': 'Ekvádor', 'Turkey': 'Turecko', 'Greece': 'Grécko', 'Serbia': 'Srbsko', 'Ukraine': 'Ukrajina', 'Romania': 'Rumunsko', 'Australia': 'Austrália', 'Saudi Arabia': 'Saudská Arábia', 'Slovenia': 'Slovinsko', 'Russia': 'Rusko', 'Iceland': 'Island', 'Georgia': 'Gruzínsko', 'Paraguay': 'Paraguaj', 'Peru': 'Peru', 'Venezuela': 'Venezuela', 'China PR': 'Čína', 'Bosnia and Herzegovina': 'Bosna a Hercegovina', 'Albania': 'Albánsko', 'North Macedonia': 'Severné Macedónsko', 'Montenegro': 'Čierna Hora', 'Kosovo': 'Kosovo', 'Jamaica': 'Jamajka', 'Mali': 'Mali', 'Tunisia': 'Tunisko', 'Congo DR': 'DR Kongo', 'South Africa': 'JAR', 'New Zealand': 'Nový Zéland', 'Bulgaria': 'Bulharsko', 'Israel': 'Izrael', 'Cyprus': 'Cyprus', 'Estonia': 'Estónsko', 'Latvia': 'Lotyšsko', 'Lithuania': 'Litva', 'Belarus': 'Bielorusko', 'Iran': 'Irán', 'Iraq': 'Irak', 'Qatar': 'Katar', 'United Arab Emirates': 'SAE', 'Luxembourg': 'Luxembursko', 'Malta': 'Malta'
};
U.nationName = n => U.NATION_SK[n] || n;
U.flag = function (nation, cls) {
  const iso = U.NATION_ISO[nation];
  if (!iso) return '<span class="flag flag-txt ' + (cls || '') + '">' + U.esc(String(nation).slice(0, 3).toUpperCase()) + '</span>';
  return '<img class="flag ' + (cls || '') + '" loading="lazy" alt="' + U.esc(nation) + '" src="https://flagcdn.com/w80/' + iso + '.png" onerror="this.outerHTML=\'<span class=&quot;flag flag-txt&quot;>' + iso.slice(-3).toUpperCase() + '</span>\'">';
};

/* ---------- ligy – vlastné skratky (bez oficiálnych log) ---------- */
U.LEAGUE_ABBR = {
  'Premier League': 'PL', 'LALIGA EA SPORTS': 'LL', 'Bundesliga': 'BL', 'Serie A Enilive': 'SA', "Ligue 1 McDonald's": 'L1', 'Eredivisie': 'ERE', 'Liga Portugal': 'LP', 'MLS': 'MLS', 'ROSHN Saudi League': 'SPL', 'Trendyol Süper Lig': 'SL', 'EFL Championship': 'EFL', 'EFL League One': 'L1E', 'EFL League Two': 'L2E', 'LALIGA HYPERMOTION': 'LL2', 'Bundesliga 2': 'BL2', '3. Liga': '3L', 'Serie BKT': 'SB', 'Ligue 2 BKT': 'L2', '1A Pro League': 'JPL', 'Scottish Premiership': 'SPFL', 'Ö. Bundesliga': 'ÖBL', 'SUPERLIGA': 'DSL', 'Allsvenskan': 'ALL', 'Eliteserien': 'ELI', 'Ekstraklasa': 'EKS', 'Brack Super League': 'SSL', 'Hellas Liga': 'GR', 'Česká Liga': 'CZ', 'Ukrayina Liha': 'UPL', 'Liga Hrvatska': 'HNL', 'Liga Cyprus': 'CY', 'Magyar Liga': 'NB1', 'Liga Bulgaria': 'BG', 'Liga Azerbaijan': 'AZ', 'Finnliiga': 'FIN', 'Liga do Brasil': 'BRA', 'Liga Colombia': 'COL', 'LPF': 'LPF', 'Liga BBVA MX': 'MX', 'CONMEBOL Libertadores': 'LIB', 'CONMEBOL Sudamericana': 'SUD', 'K League 1': 'KL1', 'CSL': 'CSL', 'ISL': 'ISL', 'Isuzu UTE A League': 'AL', "SSE Airtricity Men's Premier Division": 'LOI', 'Metropolitan Division': 'MET', 'Thailand League': 'THA', 'United Emirates League': 'UAE',
  'Barclays WSL': 'WSL', 'Liga F Moeve': 'LF', 'GPFBL': 'FBL', 'Arkema PL': 'D1A', 'NWSL': 'NWSL', 'Calcio A Femminile': 'SAF', 'Nederland Vrouwen Liga': 'VL', 'Sverige Liga': 'DAM', 'Ceska Liga Žen': 'CZŽ', 'Liga Portugal Feminino': 'LPF♀', 'Schweizer Damen Liga': 'AWSL', 'Norge Kvinner Liga': 'TL', "Scottish Women's League": 'SWPL', 'Iceland League': 'ICE',
  'Ikony': 'ICON', 'Hrdinovia': 'HRD'
};
U.leagueAbbr = l => U.LEAGUE_ABBR[l] || String(l).replace(/[^A-Za-z0-9]/g, '').slice(0, 3).toUpperCase();
U.leagueBadge = function (league, cls) {
  const ab = U.leagueAbbr(league);
  const h = U.hash(league) % 360;
  return '<span class="lgb ' + (cls || '') + '" title="' + U.esc(league) + '" style="--lh:' + h + '">' + U.esc(ab) + '</span>';
};

/* ---------- kluby – jednotný štít vo farbách klubu ---------- */
U.CLUB_COLORS = {
  'Arsenal': ['#DB0007', '#FFFFFF'], 'Chelsea': ['#034694', '#FFFFFF'], 'Liverpool': ['#C8102E', '#F6EB61'], 'Manchester City': ['#6CABDD', '#1C2C5B'], 'Man Utd': ['#DA291C', '#000000'], 'Manchester Utd': ['#DA291C', '#000000'], 'Spurs': ['#FFFFFF', '#132257'], 'Newcastle Utd': ['#000000', '#FFFFFF'], 'Aston Villa': ['#670E36', '#95BFE5'], 'West Ham': ['#7A263A', '#1BB1E7'], 'Everton': ['#003399', '#FFFFFF'], 'Crystal Palace': ['#1B458F', '#C4122E'], 'Brighton': ['#0057B8', '#FFFFFF'], 'Brentford': ['#E30613', '#FFFFFF'], 'Fulham': ['#FFFFFF', '#000000'], "Nott'm Forest": ['#DD0000', '#FFFFFF'], 'Wolves': ['#FDB913', '#231F20'], 'AFC Bournemouth': ['#DA291C', '#000000'], 'Sunderland': ['#EB172B', '#FFFFFF'], 'Leeds United': ['#FFFFFF', '#1D428A'], 'Burnley': ['#6C1D45', '#99D6EA'], 'Ipswich': ['#0033A0', '#FFFFFF'], 'Leicester City': ['#003090', '#FDBE11'], 'Southampton': ['#D71920', '#FFFFFF'], 'Coventry City': ['#59CBE8', '#FFFFFF'], 'Hull City': ['#F5A12D', '#000000'], 'London City': ['#1D1D1B', '#E2C15A'],
  'Real Madrid': ['#FFFFFF', '#FEBE10'], 'FC Barcelona': ['#A50044', '#004D98'], 'Atlético de Madrid': ['#CB3524', '#272E61'], 'Athletic Club': ['#EE2523', '#FFFFFF'], 'Real Sociedad': ['#0067B1', '#FFFFFF'], 'Real Betis': ['#00954C', '#FFFFFF'], 'Villarreal CF': ['#FFE667', '#005187'], 'Sevilla FC': ['#FFFFFF', '#D4021D'], 'Valencia CF': ['#FFFFFF', '#EE3524'], 'Girona FC': ['#CD2534', '#FFFFFF'], 'Celta': ['#8AC3EE', '#FFFFFF'], 'CA Osasuna': ['#D91A21', '#0A346F'], 'Rayo Vallecano': ['#FFFFFF', '#E53027'], 'Getafe CF': ['#005999', '#FFFFFF'], 'RCD Espanyol': ['#007FC8', '#FFFFFF'], 'RCD Mallorca': ['#E20613', '#000000'], 'D. Alavés': ['#0761AF', '#FFFFFF'], 'Levante UD': ['#004E9E', '#B4053F'], 'RC Deportivo': ['#0067B1', '#FFFFFF'], 'Badalona Women': ['#C8102E', '#FFFFFF'], 'C. Adeje Tenerife': ['#0057A8', '#FFFFFF'],
  'FC Bayern München': ['#DC052D', '#FFFFFF'], 'Borussia Dortmund': ['#FDE100', '#000000'], 'Leverkusen': ['#E32221', '#000000'], 'RB Leipzig': ['#DD0741', '#FFFFFF'], 'VfB Stuttgart': ['#FFFFFF', '#E32219'], 'Frankfurt': ['#E1000F', '#000000'], 'VfL Wolfsburg': ['#65B32E', '#FFFFFF'], 'TSG Hoffenheim': ['#1961B5', '#FFFFFF'], 'SC Freiburg': ['#E2001A', '#000000'], "M'gladbach": ['#FFFFFF', '#00A650'], '1. FSV Mainz 05': ['#ED1C24', '#FFFFFF'], 'Union Berlin': ['#EB1923', '#FFFFFF'], 'SV Werder Bremen': ['#1D9053', '#FFFFFF'], '1. FC Köln': ['#ED1C24', '#FFFFFF'], 'FC Augsburg': ['#BA3733', '#46714D'], 'Hamburger SV': ['#0A3F86', '#FFFFFF'],
  'Lombardia FC': ['#0068A8', '#000000'], 'Milano FC': ['#FB090B', '#000000'], 'Juventus': ['#000000', '#FFFFFF'], 'SSC Napoli': ['#12A0D7', '#FFFFFF'], 'AS Roma': ['#8E1F2F', '#F0BC42'], 'Roma': ['#8E1F2F', '#F0BC42'], 'Latium': ['#87D8F7', '#FFFFFF'], 'Bergamo Calcio': ['#1E71B8', '#000000'], 'Fiorentina': ['#482E92', '#FFFFFF'], 'Bologna': ['#1A2F48', '#A21C26'], 'Como': ['#003DA5', '#FFFFFF'], 'Torino': ['#8A1E03', '#FFFFFF'], 'Genoa': ['#A41F35', '#002855'], 'Udinese': ['#000000', '#FFFFFF'], 'Sassuolo': ['#00A752', '#000000'], 'Venezia': ['#000000', '#F37021'],
  'Paris SG': ['#004170', '#DA291C'], 'OM': ['#2FAEE0', '#FFFFFF'], 'Marseille': ['#2FAEE0', '#FFFFFF'], 'OL': ['#FFFFFF', '#DA001A'], 'OL Lyonnes': ['#FFFFFF', '#DA001A'], 'AS Monaco': ['#E7172D', '#FFFFFF'], 'LOSC Lille': ['#E01E13', '#20325F'], 'RC Lens': ['#FFD700', '#E2001A'], 'Stade Rennais FC': ['#E13327', '#000000'], 'OGC Nice': ['#C8102E', '#000000'], 'Strasbourg': ['#009FE3', '#FFFFFF'], 'Stade Brestois 29': ['#E30613', '#FFFFFF'], 'Paris FC': ['#002B5C', '#9BC2E6'], 'FC Fleury 91': ['#0B2D6B', '#F4C430'],
  'FC Porto': ['#003893', '#FFFFFF'], 'SL Benfica': ['#E30613', '#FFFFFF'], 'Sporting CP': ['#008057', '#FFFFFF'], 'SC Braga': ['#E30613', '#FFFFFF'], 'PSV': ['#ED1C24', '#FFFFFF'], 'Ajax': ['#FFFFFF', '#D2122E'], 'Feyenoord': ['#E30613', '#FFFFFF'], 'Club Brugge': ['#0E6AB5', '#000000'], 'KRC Genk': ['#0050A0', '#FFFFFF'], 'R. Union St.-G.': ['#FFDD00', '#003DA5'], 'Celtic': ['#018749', '#FFFFFF'], 'Rangers': ['#1B458F', '#FFFFFF'], 'Galatasaray': ['#A90432', '#FDB912'], 'Fenerbahçe': ['#FFED00', '#163962'], 'Beşiktaş': ['#000000', '#FFFFFF'], 'Trabzonspor': ['#7B1E3C', '#5DB3E6'], 'Olympiacos FC': ['#E2001A', '#FFFFFF'], 'Panathinaikos': ['#007A3D', '#FFFFFF'], 'AEK Athens': ['#FFD700', '#000000'], 'PAOK FC': ['#000000', '#FFFFFF'], 'Slavia Praha': ['#E30613', '#FFFFFF'], 'Sparta Praha': ['#A71930', '#F4D23C'], 'BK Hcken': ['#FFDD00', '#000000'],
  'Al Hilal': ['#005DAA', '#FFFFFF'], 'Al Nassr': ['#FDE100', '#0F2E5C'], 'Al Ittihad': ['#FDE100', '#000000'], 'Al Ahli': ['#008D49', '#FFFFFF'], 'Al Qadsiah': ['#FDB813', '#E2001A'], 'Al Diriyah': ['#3B2A7A', '#FFFFFF'], 'Inter Miami CF': ['#F7B5CD', '#231F20'], 'LA Galaxy': ['#00245D', '#FFD200'], 'River Plate': ['#FFFFFF', '#E3001B'], 'Boca Juniors': ['#103F79', '#F3B229'], 'Estudiantes': ['#E30613', '#FFFFFF'], 'Club América': ['#FFE600', '#002E6D'], 'Toluca FC': ['#D2001F', '#FFFFFF'],
  'Gotham FC': ['#000000', '#A3D9F5'], 'KC Current': ['#CF3339', '#62CBC9'], 'Washington Spirit': ['#000000', '#C8102E'], 'Orlando Pride': ['#633492', '#FFFFFF'], 'San Diego Wave': ['#032E62', '#21C6D9'], 'Portland Thorns': ['#971D1F', '#000000'], 'Denver Summit FC': ['#1E3A5F', '#E8B03A'], 'Chicago Stars FC': ['#41B6E6', '#C8102E'], 'Houston Dash': ['#F36600', '#8ABBEA'], 'Angel City FC': ['#000000', '#F2A900'], 'Rac. Louisville': ['#C5B4E3', '#14002F'], 'Utah Royals FC': ['#FDB71A', '#002B5C'], 'Bay FC': ['#0A2240', '#F05A4F'], 'Seattle Reign': ['#1D1D1B', '#C8A75C'], 'NC Courage': ['#AB0033', '#00205B'], 'Boston Legacy FC': ['#0E2A47', '#4FB3BF'],
  'Ikony': ['#F3E3B5', '#7A5A12'], 'Hrdinovia': ['#2B1F5C', '#E7C35A']
};
U.clubColors = function (club) {
  if (U.CLUB_COLORS[club]) return U.CLUB_COLORS[club];
  const h = U.hash(club);
  const hue = h % 360, hue2 = (hue + 150 + (h >> 9) % 60) % 360;
  return ['hsl(' + hue + ',62%,42%)', (h >> 5) % 3 === 0 ? '#FFFFFF' : 'hsl(' + hue2 + ',55%,70%)'];
};
U.clubAbbr = function (club) {
  const fixed = { 'Man Utd': 'MUN', 'Manchester Utd': 'MUN', 'Manchester City': 'MCI', 'Real Madrid': 'RMA', 'FC Barcelona': 'BAR', 'Atlético de Madrid': 'ATM', 'FC Bayern München': 'FCB', 'Borussia Dortmund': 'BVB', 'Paris SG': 'PSG', 'Spurs': 'TOT', 'Newcastle Utd': 'NEW', 'Aston Villa': 'AVL', 'West Ham': 'WHU', "Nott'm Forest": 'NFO', 'Lombardia FC': 'LOM', 'Milano FC': 'MIL', 'SSC Napoli': 'NAP', 'AS Roma': 'ROM', 'Juventus': 'JUV', 'Leverkusen': 'B04', 'RB Leipzig': 'RBL', 'Liverpool': 'LIV', 'Arsenal': 'ARS', 'Chelsea': 'CHE', 'Ikony': '★', 'Hrdinovia': '♛', 'OL Lyonnes': 'OLL', 'OL': 'OL', 'OM': 'OM' };
  if (fixed[club]) return fixed[club];
  const words = String(club).replace(/[^\p{L}\p{N} ]/gu, ' ').split(/\s+/).filter(w => w && !/^(FC|CF|SC|AC|AS|CD|SL|RC|SV|VfB|VfL|TSG|FK|SK|AFC|CA|RCD|UD|SD|1|05|BK|KRC|R)$/.test(w));
  if (!words.length) return String(club).slice(0, 3).toUpperCase();
  if (words.length === 1) return words[0].slice(0, 3).toUpperCase();
  return words.slice(0, 3).map(w => w[0]).join('').toUpperCase();
};
U.clubBadge = function (club, cls) {
  const c = U.clubColors(club);
  return '<span class="crest ' + (cls || '') + '" title="' + U.esc(club) + '" style="--c1:' + c[0] + ';--c2:' + c[1] + '"><b>' + U.esc(U.clubAbbr(club)) + '</b></span>';
};

/* ---------- DOM ---------- */
U.$ = (s, el) => (el || document).querySelector(s);
U.$$ = (s, el) => Array.from((el || document).querySelectorAll(s));
U.h = function (html) { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
U.sleep = ms => new Promise(r => setTimeout(r, ms));
U.vibrate = function (ms) { try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) { /* nič */ } };
