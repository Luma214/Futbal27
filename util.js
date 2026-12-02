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
U.fmtHdr = n => { n = Math.round(n); if (n >= 1e6) return (Math.floor(n / 1e5) / 10).toLocaleString('sk-SK') + ' M'; if (n >= 1e5) return Math.floor(n / 1e3) + ' k'; return U.fmt(n); };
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

/* ---------- vlastné ikony (SVG, jednotný štýl) ---------- */
U.ICONS = {
  home: '<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  play: '<path d="M8 5l12 7-12 7z"/>',
  squad: '<path d="M8 3L3 6l2 4 3-1v12h8V9l3 1 2-4-5-3a4 4 0 0 1-8 0z"/>',
  transfers: '<path d="M4 8h15l-4-4M20 16H5l4 4"/>',
  store: '<path d="M3 4h2l2.5 11h11L21 7H6.2"/><circle cx="9" cy="19.5" r="1.5"/><circle cx="17" cy="19.5" r="1.5"/>',
  club: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.2"/>',
  puzzle: '<path d="M10 4a2 2 0 1 1 4 0v2h4v4h-2a2 2 0 1 0 0 4h2v4h-4v-2a2 2 0 1 0-4 0v2H6v-4h2a2 2 0 1 0 0-4H6V6h4z"/>',
  star: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>',
  evo: '<path d="M12 21V8M6 13l6-6 6 6M6 7l6-5 6 5"/>',
  list: '<path d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01"/>',
  gallery: '<rect x="3" y="3" width="7.5" height="9" rx="1.2"/><rect x="13.5" y="3" width="7.5" height="9" rx="1.2"/><rect x="3" y="15" width="18" height="6" rx="1.2"/>',
  stats: '<path d="M5 20V11M11 20V5M17 20v-6M3 20h18"/>',
  gear: '<circle cx="12" cy="12" r="3.2"/><path d="M12 2.5v3M12 18.5v3M4.6 4.6l2.1 2.1M17.3 17.3l2.1 2.1M2.5 12h3M18.5 12h3M4.6 19.4l2.1-2.1M17.3 6.7l2.1-2.1"/>',
  box: '<path d="M3 7.5L12 3l9 4.5v9L12 21l-9-4.5z"/><path d="M3 7.5l9 4.5 9-4.5M12 12v9"/>',
  flask: '<path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 1.8 3h10.4A2 2 0 0 0 19 18l-5-9V3M7.5 15h9"/>',
  pack: '<rect x="6" y="2.5" width="12" height="19" rx="2"/><path d="M6 9l12 4M9.5 5.5h5"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7.5a4 4 0 0 1 8 0V11"/>',
  swords: '<path d="M14.5 17.5L3 6V3h3l11.5 11.5M13 19l6-6M16 16l4 4M19 21l2-2M9.5 17.5L21 6V3h-3L6.5 14.5M11 19l-6-6M8 16l-4 4M5 21l-2-2"/>',
  trophy: '<path d="M8 4h8v6a4 4 0 0 1-8 0zM8 6H4.5a3 3 0 0 0 3.5 4M16 6h3.5a3 3 0 0 1-3.5 4M12 14v3M8 21h8M9 17h6v4H9z"/>',
  crown: '<path d="M3 18h18M4 15.5L3 6.5l5 4 4-6 4 6 5-4-1 9z"/>',
  cards: '<rect x="3" y="6.5" width="11" height="14.5" rx="1.6"/><path d="M8 3.5h9.5A1.5 1.5 0 0 1 19 5v13.5"/>',
  bolt: '<path d="M13.5 2L4.5 14h7l-1 8 9-12h-7z"/>',
  users: '<circle cx="9" cy="8" r="3.2"/><circle cx="17" cy="9" r="2.6"/><path d="M3 20c0-3.6 2.8-6 6-6s6 2.4 6 6M15.2 14.4c3.1 0 5.8 2 5.8 5.6"/>',
  inbox: '<path d="M3 13h5l2 3h4l2-3h5"/><path d="M5.5 4h13L21 13v7H3v-7z"/>',
  ball: '<circle cx="12" cy="12" r="9"/><path d="M12 7.5l4 2.8-1.5 4.7h-5L8 10.3zM12 3v4.5M16 10.3l4.5-1.3M14.5 15l2.8 3.8M9.5 15l-2.8 3.8M8 10.3L3.5 9"/>',
  gift: '<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M5 12v9h14v-9M12 8v13M12 8C10 4 6.5 4 6.5 6.5S12 8 12 8zm0 0c2-4 5.5-4 5.5-1.5S12 8 12 8z"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  back: '<path d="M15 5l-7 7 7 7"/>',
  chev: '<path d="M9 5l7 7-7 7"/>',
  save: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M8.5 12l2.5 2.5 4.5-4.5"/>',
  miss: '<path d="M7 17L17 7M9 7h8v8"/>',
  card: '<rect x="7" y="3" width="10" height="18" rx="1.6" fill="currentColor"/>',
  flag: '<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>',
  recycle: '<path d="M7 9l3-5 3 5M10 4v0M17 14l-3 5h6l-3-5zM4 15l3 5H3z"/><path d="M13 5.5l4 6.5M8 19.5h6M6 13.5L9.5 8"/>',
  swap: '<path d="M7 4v16M3 8l4-4 4 4M17 20V4M13 16l4 4 4-4"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  shirt: '<path d="M8 3L3 6l2 4 3-1v12h8V9l3 1 2-4-5-3a4 4 0 0 1-8 0z"/>',
  stopwatch: '<circle cx="12" cy="13.5" r="7.5"/><path d="M12 13.5V9.5M10 2.5h4M12 2.5V6"/>'
};
U.ico = function (name, cls) {
  return '<svg class="ico ' + (cls || '') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (U.ICONS[name] || '') + '</svg>';
};
