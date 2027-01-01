// La Plantilla · motor del juego.
// Es determinista: con el mismo estado y las mismas acciones da siempre el mismo resultado.
// Funciona igual en el navegador (modo local) y en Node (el robot que juega la fecha online).
// Cada país es una "liga" independiente: un objeto L con sus clubes, jugadores y personas.
(function (root) {
'use strict';

// ===================== utilidades =====================
const hs = s => { let h = 1779033703 ^ s.length; for (let i = 0; i < s.length; i++) { h = Math.imul(h ^ s.charCodeAt(i), 3432918353); h = h << 13 | h >>> 19 } return h >>> 0 };
const rng = (...k) => { let a = hs(k.join('|')); return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 } };
const pick = (a, r) => a[Math.floor(r() * a.length)];
const shuf = (a, r) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1));[a[i], a[j]] = [a[j], a[i]] } return a };
const cl = (v, a, b) => Math.max(a, Math.min(b, v));
const pois = (l, r) => { const L = Math.exp(-l); let k = 0, p = 1; do { k++; p *= r() } while (p > L && k < 12); return k - 1 };
const r2 = v => Math.round(v * 100) / 100;
const wpick = (items, w, r) => { let s = 0; for (const x of w) s += x; let t = r() * s; for (let i = 0; i < items.length; i++) { t -= w[i]; if (t <= 0) return items[i] } return items[items.length - 1] };

// ===================== datos =====================
const DAY = 864e5;
const PAISES = [
  { id: 'ar', n: 'Argentina', f: '🇦🇷', lg: 'es', cf: 1 },
  { id: 'br', n: 'Brasil', f: '🇧🇷', lg: 'pt', cf: 1.03 },
  { id: 'mx', n: 'México', f: '🇲🇽', lg: 'es', cf: .98 },
  { id: 'co', n: 'Colombia', f: '🇨🇴', lg: 'es', cf: .96 },
  { id: 'uy', n: 'Uruguay', f: '🇺🇾', lg: 'es', cf: .96 },
  { id: 'cl', n: 'Chile', f: '🇨🇱', lg: 'es', cf: .95 },
  { id: 'py', n: 'Paraguay', f: '🇵🇾', lg: 'es', cf: .94 },
  { id: 'ec', n: 'Ecuador', f: '🇪🇨', lg: 'es', cf: .94 },
  { id: 'pe', n: 'Perú', f: '🇵🇪', lg: 'es', cf: .93 },
  { id: 'bo', n: 'Bolivia', f: '🇧🇴', lg: 'es', cf: .91 },
  { id: 've', n: 'Venezuela', f: '🇻🇪', lg: 'es', cf: .91 }];
const PX = {}; PAISES.forEach(p => PX[p.id] = p);
const DIVS = ['Primera', 'Segunda', 'Tercera', 'Cuarta'];
const DIV_INICIO = [2, 3]; // los jugadores nuevos entran en Tercera o Cuarta
const PRECIO_USD = [0, 20, 10, 10]; // comprar un club (plata real): Primera no se vende, Segunda US$ 20, Tercera y Cuarta US$ 10
const DIV_COMPRA = [1, 2, 3];
const NCLUB = 20, NFECHAS = (NCLUB - 1) * 2, MITAD = NCLUB - 1;
const SUBEN = 4;

// Nombres de clubes: todos inventados (lugares que no existen + palabras genéricas).
const PRE = {
  es: ['Atlético', 'Deportivo', 'Sportivo', 'Unión', 'Juventud', 'Defensores de', 'Club Social', 'Academia', 'Estrella de', 'Centro Juvenil', 'Sport Club', 'Atlético Club'],
  pt: ['Esporte Clube', 'Associação', 'União', 'Clube Atlético', 'Sport Clube', 'Estrela de', 'Juventude de', 'Atlético']
};
const SUF = { es: ['FC', 'Juniors', 'Unidos', 'Fútbol Club', 'Sport', 'City'], pt: ['FC', 'EC', 'Futebol Clube', 'Atlético', 'Unidos'] };
const LUG = {
  es: ['Los Aromos', 'Las Acacias', 'El Ceibal', 'Los Talas', 'Villa Serena', 'Puerto Ceibo', 'Las Calandrias', 'El Hornero', 'Loma Clara', 'Los Lapachos', 'Arroyo Manso', 'Paso del Molle',
    'Santa Brígida', 'San Telmar', 'Villa Algarrobo', 'Cañada Honda', 'Las Totoras', 'Bajo Cedral', 'Monte Aguará', 'Los Espinillos', 'Laguna Mansa', 'El Quebrachal', 'Altos del Sauce', 'Villa Jacarandá',
    'Barrio Benteveo', 'Puerto Zorzal', 'Las Tunas Viejas', 'Piedra Mora', 'El Retamal', 'San Ciriaco', 'Villa Tero', 'Los Ñires', 'Campo Arrayán', 'La Calera Vieja', 'Santa Ludovina', 'Paso Garza',
    'El Mirasol', 'Villa Cardón', 'Los Molinos Altos', 'Barrio Palmar', 'Ribera Clara', 'Cerro Colorín', 'La Hondonada', 'San Evaristo', 'Villa Ombú', 'Las Garzas', 'El Tambo Viejo', 'Isla Verdosa'],
  pt: ['Ipê Amarelo', 'Vila Serena', 'Morro do Sabiá', 'Lagoa Mansa', 'Serra Clara', 'Porto Jacarandá', 'Pedra Morena', 'Vila Bem-te-vi', 'Campo do Ingá', 'Ribeirão Manso', 'Alto do Cedro', 'Vila Araçá',
    'São Teobaldo', 'Santa Ludmila', 'Barra do Tucano', 'Vale do Juazeiro', 'Morro Verdejante', 'Vila Carnaúba', 'Porto Sereno', 'Lagoa do Socó', 'Serra do Gavião', 'Vila Pitanga', 'Recanto do Ipê', 'Vila Jatobá',
    'Bairro Sanhaço', 'Ponte do Mangue', 'Campo Aroeira', 'Vila Buriti', 'Alto Sabiá', 'São Gervásio', 'Vila Cambuí', 'Barra Mansa Velha', 'Morro do Tatu', 'Vila Paineira', 'Lagoa Cinzenta', 'Serra do Ouro Fino',
    'Vila Taquara', 'Porto das Garças', 'Vila Umbu', 'Vale das Palmas', 'Campo do Pequi', 'Vila Embaúba', 'Ribeira Funda', 'Santa Clotilde', 'Vila Angico', 'Morro Alegrete', 'Barra do Jacu', 'Vila Mangaba']
};
const NOM = {
  es: ['Juan', 'Martín', 'Matías', 'Lucas', 'Santiago', 'Diego', 'Nicolás', 'Facundo', 'Gonzalo', 'Sebastián', 'Andrés', 'Carlos', 'Luis', 'José', 'Miguel', 'Jorge', 'Pablo', 'Emiliano', 'Rodrigo', 'Franco', 'Brian', 'Kevin', 'Ángel', 'Cristian', 'Federico', 'Joaquín', 'Tomás', 'Agustín', 'Esteban', 'Fernando', 'Héctor', 'Óscar', 'Raúl', 'Iván', 'Bruno', 'Leandro', 'Maximiliano', 'Ezequiel', 'Wilmer', 'Jhon', 'Yeferson', 'Édison', 'Alexis', 'Marcelo', 'Darío', 'Gustavo', 'Ramiro', 'Thiago', 'Benjamín', 'Walter'],
  pt: ['João', 'Pedro', 'Lucas', 'Gabriel', 'Matheus', 'Rafael', 'Felipe', 'Bruno', 'Thiago', 'Gustavo', 'Rodrigo', 'Diego', 'Vinícius', 'Caio', 'André', 'Leandro', 'Marcelo', 'Fábio', 'Paulo', 'Ricardo', 'Eduardo', 'Renan', 'Wellington', 'Everton', 'Igor', 'Douglas', 'Danilo', 'Luan', 'Murilo', 'Henrique']
};
const APE = {
  es: ['González', 'Rodríguez', 'Gómez', 'Fernández', 'López', 'Díaz', 'Martínez', 'Pérez', 'García', 'Sánchez', 'Romero', 'Sosa', 'Torres', 'Álvarez', 'Ruiz', 'Ramírez', 'Flores', 'Benítez', 'Acosta', 'Medina', 'Herrera', 'Suárez', 'Aguirre', 'Giménez', 'Gutiérrez', 'Pereyra', 'Rojas', 'Molina', 'Castro', 'Ortiz', 'Silva', 'Núñez', 'Luna', 'Cabrera', 'Ríos', 'Morales', 'Vargas', 'Mendoza', 'Vega', 'Quintero', 'Cardona', 'Valencia', 'Mosquera', 'Paredes', 'Villalba', 'Cáceres', 'Duarte', 'Ojeda', 'Ibarra', 'Montenegro', 'Salazar', 'Arias', 'Chávez', 'Peralta', 'Correa', 'Ledesma', 'Ponce', 'Figueroa', 'Quispe', 'Mamani'],
  pt: ['Silva', 'Santos', 'Oliveira', 'Souza', 'Lima', 'Pereira', 'Costa', 'Ferreira', 'Almeida', 'Carvalho', 'Gomes', 'Ribeiro', 'Martins', 'Rocha', 'Barbosa', 'Araújo', 'Cardoso', 'Nascimento', 'Moreira', 'Teixeira', 'Correia', 'Mendes', 'Freitas', 'Batista', 'Pinto', 'Dias', 'Monteiro', 'Vieira', 'Campos', 'Xavier']
};
const COL = [['#d62828', '#ffffff'], ['#1d4ed8', '#ffffff'], ['#151515', '#ffffff'], ['#f4c430', '#1d4ed8'], ['#0f7a3d', '#ffffff'], ['#6b1d2f', '#87ceeb'], ['#ff7a1a', '#151515'], ['#1e3a8a', '#f4c430'], ['#ffffff', '#d62828'], ['#7c3aed', '#ffffff'], ['#0ea5e9', '#ffffff'], ['#d62828', '#151515'], ['#16a34a', '#f4c430'], ['#ffffff', '#151515'], ['#be123c', '#1e3a8a'], ['#ffffff', '#0ea5e9']];

// Posiciones, formación fija 4-3-3 y plantel de 18.
const POS = ['ARQ', 'DEF', 'MED', 'DEL'];
const POSN = { ARQ: 'Arquero', DEF: 'Defensor', MED: 'Mediocampista', DEL: 'Delantero' };
const FORM = { ARQ: 1, DEF: 4, MED: 3, DEL: 3 };
const FORMS = { '4-3-3': [4, 3, 3], '4-4-2': [4, 4, 2], '3-5-2': [3, 5, 2], '4-5-1': [4, 5, 1], '5-3-2': [5, 3, 2], '3-4-3': [3, 4, 3], '5-4-1': [5, 4, 1] };
const formDe = c => { const f = c.dt && FORMS[c.form]; return f ? { ARQ: 1, DEF: f[0], MED: f[1], DEL: f[2] } : FORM };
const PLANTEL = { ARQ: 2, DEF: 6, MED: 6, DEL: 4 };
const ATR = {
  ARQ: [['ref', 'Reflejos'], ['ubi', 'Ubicación'], ['ach', 'Achique'], ['pie', 'Juego con los pies'], ['fis', 'Físico']],
  DEF: [['mar', 'Marca'], ['qui', 'Quite'], ['cab', 'Cabezazo'], ['vel', 'Velocidad'], ['fis', 'Físico']],
  MED: [['pas', 'Pase'], ['vis', 'Visión'], ['tec', 'Técnica'], ['res', 'Resistencia'], ['qui', 'Quite']],
  DEL: [['tir', 'Tiro'], ['dfn', 'Definición'], ['vel', 'Velocidad'], ['tec', 'Técnica'], ['cab', 'Cabezazo']]
};
// Nivel medio de los jugadores de la IA por división, y sueldo base (por fecha) para un jugador de ese nivel.
const MEDIA = [70, 46, 46, 46]; // Segunda, Tercera y Cuarta tienen el mismo nivel; Primera es mucho más fuerte
const BASE = [15000, 2500, 1500, 1000];
const NIVEL_INICIAL = 45, PUNTOS_INICIO = 5;
// Número de camiseta al azar, sin repetir con las otras personas del club.
function ponerDorsal(L, h, c) {
  const usados = new Set(c.pl.map(i => L.pl[i]).filter(p => p.h && p.h !== h.uid).map(p => L.hum[p.h].dorsal));
  if (h.dorsal && !usados.has(h.dorsal)) return;
  const r = rng(L.seed, 'dorsal', h.uid, c.id), libres = []; for (let n = 1; n <= 99; n++) if (!usados.has(n)) libres.push(n);
  h.dorsal = pick(libres, r);
}

// Tienda. Todo se paga con plata del juego.
const TIENDA = [
  { id: 'b1', cat: 'bot', n: 'Botines buenos', p: 2500, bon: 1, e: '👟', d: '+1 de nivel en los partidos' },
  { id: 'b2', cat: 'bot', n: 'Botines profesionales', p: 20000, bon: 2, e: '👟', d: '+2 de nivel en los partidos' },
  { id: 'b3', cat: 'bot', n: 'Botines de elite', p: 100000, bon: 3, e: '👟', d: '+3 de nivel en los partidos' },
  { id: 'e1', cat: 'ent', n: 'Entrenador de barrio', p: 400, sub: 1, mul: 1.3, e: '🧢', d: 'Entrenás un 30% mejor' },
  { id: 'e2', cat: 'ent', n: 'Entrenador profesional', p: 3000, sub: 1, mul: 1.6, e: '📋', d: 'Entrenás un 60% mejor' },
  { id: 'e3', cat: 'ent', n: 'Entrenador de selección', p: 12000, sub: 1, mul: 2, e: '🏅', d: 'Entrenás el doble' },
  { id: 'n1', cat: 'nut', n: 'Nutricionista', p: 300, sub: 1, nv: 1, e: '🥗', d: 'Te cansás menos, recuperás más y te lesionás menos' },
  { id: 'n2', cat: 'nut', n: 'Equipo de nutrición', p: 2500, sub: 1, nv: 2, e: '🍎', d: 'Todavía menos cansancio y lesiones' },
  { id: 'r1', cat: 'rep', n: 'Representante', p: 800, sub: 1, e: '🤝', d: 'Te consigue más ofertas (también en las fechas 10 y 29) y sueldos un 15% más altos' },
  { id: 'c1', cat: 'cm', n: 'Community manager', p: 1000, sub: 1, fa: 40, e: '📲', d: 'Te maneja las redes: +40 seguidores por fecha' },
  { id: 'k1', cat: 'kin', n: 'Kinesiólogo', p: 2000, e: '🚑', d: 'Si estás lesionado, volvés para la próxima fecha' },
  { id: 'm1', cat: 'mas', n: 'Masajes', p: 500, e: '💆', d: '+25 de energía (una vez por día)' },
  { id: 'd1', cat: 'beb', n: 'Bebida isotónica', p: 200, e: '🧃', d: '+10 de energía (una vez por día)' },
  { id: 'd2', cat: 'vid', n: 'Video análisis', p: 600, e: '🎥', d: 'Hoy tu entrenamiento rinde un 25% más (compralo antes de entrenar)' },
  { id: 'd3', cat: 'fot', n: 'Sesión de fotos', p: 1500, fa: 100, e: '📸', d: '+100 seguidores (una vez por fecha)' },
  { id: 'o1', cat: 'don', n: 'Pelotas para tu barrio', p: 3000, pr: 2, fa: 100, e: '⚽', d: 'Donación al club donde empezaste' },
  { id: 'o2', cat: 'don', n: 'Camisetas para una escuelita', p: 15000, pr: 5, fa: 300, e: '👕', d: 'Para los chicos de una escuelita de fútbol' },
  { id: 'o3', cat: 'don', n: 'Comedor del barrio', p: 60000, pr: 12, fa: 800, e: '🍲', d: 'Ayudás a que coman todos los días' },
  { id: 'o4', cat: 'don', n: 'Cancha para el barrio', p: 250000, pr: 30, fa: 2000, e: '🏟️', d: 'Una cancha nueva con tu nombre' },
  { id: 'x1', cat: 'pre', n: 'Bicicleta', p: 1500, pr: 1, e: '🚲' },
  { id: 'x8', cat: 'pre', n: 'Celular nuevo', p: 2500, pr: 1, e: '📱' },
  { id: 'x2', cat: 'pre', n: 'Moto', p: 8000, pr: 3, e: '🛵' },
  { id: 'x9', cat: 'pre', n: 'Reloj de lujo', p: 15000, pr: 4, e: '⌚' },
  { id: 'x3', cat: 'pre', n: 'Auto usado', p: 40000, pr: 8, e: '🚗' },
  { id: 'x4', cat: 'pre', n: 'Departamento', p: 200000, pr: 20, e: '🏢' },
  { id: 'x5', cat: 'pre', n: 'Casa con pileta', p: 800000, pr: 50, e: '🏡' },
  { id: 'x6', cat: 'pre', n: 'Auto deportivo', p: 1500000, pr: 70, e: '🏎️' },
  { id: 'xa', cat: 'pre', n: 'Lancha', p: 2500000, pr: 90, e: '🛥️' },
  { id: 'x7', cat: 'pre', n: 'Mansión', p: 4000000, pr: 120, e: '🏰' },
  { id: 'xb', cat: 'pre', n: 'Avión privado', p: 8000000, pr: 200, e: '🛩️' },
  { id: 'xc', cat: 'pre', n: 'Isla privada', p: 20000000, pr: 400, e: '🏝️' }];
const TX = {}; TIENDA.forEach(t => TX[t.id] = t);
// Oferta del día: una cosa de la tienda sale 30% menos; cambia con cada fecha.
const OFERTA_OK = TIENDA.filter(t => !t.sub && t.cat !== 'kin' && t.p >= 1500 && t.p <= 4000000).map(t => t.id), OFERTA_DESC = .3;
const ofertaDia = L => OFERTA_OK[((L.total + 1) * 7 + (L.temp || 1) * 3) % OFERTA_OK.length];
const precioTienda = (L, it) => it.id === ofertaDia(L) ? Math.round(it.p * (1 - OFERTA_DESC)) : it.p;

// ===================== nombres y jugadores de la IA =====================
const pname = (r, lg) => pick(NOM[lg], r) + ' ' + pick(APE[lg], r);
function mkAI(L, r, cid, pos, media) {
  const ov = Math.round(cl(media + (r() + r() + r() - 1.5) * 6, 30, 92));
  const p = { id: L.pl.length, n: pname(r, PX[L.co].lg), pos, ov, c: cid, les: 0, g: 0, as: 0 };
  L.pl.push(p); if (cid >= 0) L.clubs[cid].pl.push(p.id); return p;
}
const mediaClub = (L, c) => MEDIA[c.dv] * PX[L.co].cf + c.q;

// ===================== crear una liga =====================
function crearLiga(seed, co) {
  const P = PX[co]; if (!P) throw new Error('país');
  const r = rng(seed, 'liga', co);
  const L = { v: 2, co, seed: String(seed), temp: 1, f: 0, total: 0, clubs: [], pl: [], divs: [], res: [], hum: {}, dts: {}, ult: null, news: [], camp: [] };
  const lugares = shuf(LUG[P.lg].slice(), r), used = new Set(), shorts = new Set();
  for (let i = 0; i < NCLUB * DIVS.length; i++) {
    const lug = lugares[i % lugares.length]; let n, t = 0;
    do { n = r() < .62 ? pick(PRE[P.lg], r) + ' ' + lug : lug + ' ' + pick(SUF[P.lg], r); t++ } while (used.has(n) && t < 40);
    if (used.has(n)) n = lug + ' ' + (i + 1); used.add(n);
    const base = lug.normalize('NFD').replace(/[^A-Za-z ]/g, '').split(' ').filter(w => w.length > 2);
    let sh = (base.length > 1 ? base[0][0] + base[1].slice(0, 2) : base[0].slice(0, 3)).toUpperCase(), k = 0;
    while (shorts.has(sh) && k < 20) { sh = (base.join('').slice(0, 2) + String.fromCharCode(65 + Math.floor(r() * 26))).toUpperCase(); k++ }
    shorts.add(sh);
    const dv = Math.floor(i / NCLUB), col = pick(COL, r);
    L.clubs.push({ id: i, n, sh, dv, c1: col[0], c2: col[1], q: Math.round((r() - .5) * 8), pl: [], dt: null, caja: CAJA_INI[dv], cam: 0, esc: { f: 0, d: 0, s: 0 } });
  }
  for (let d = 0; d < DIVS.length; d++) { L.divs.push(L.clubs.filter(c => c.dv === d).map(c => c.id)); L.res.push([]) }
  rivales(L); iniciarCopa(L);
  L.clubs.forEach(c => { const m = mediaClub(L, c); POS.forEach(pos => { for (let i = 0; i < PLANTEL[pos]; i++) mkAI(L, r, c.id, pos, m) }) });
  // Jugadores libres (sin club) de cada nivel, para que los DTs puedan fichar gratis.
  MEDIA.forEach(m => POS.forEach(pos => { for (let i = 0; i < 4; i++) mkAI(L, r, -1, pos, m * P.cf) }));
  return L;
}

// ===================== personas (jugadores reales) =====================
const proxima = L => L.total + 1; // número de la próxima fecha a jugarse
const activo = (L, h) => h.ult >= L.total; // entró al juego para la próxima fecha o para la anterior
const enCondiciones = (L, h) => (h.ue ?? -1) >= proxima(L); // entrenó hoy (para la fecha de esta noche)
const nivel = h => { const v = Object.values(h.atr); return v.reduce((a, b) => a + b, 0) / v.length };
const bonBot = h => h.it.bot ? TX[h.it.bot].bon : 0;
const nivelEf = (L, p) => { if (!p.h) return p.ov; const h = L.hum[p.h]; return nivel(h) + bonBot(h) - (h.en < 30 ? 3 : 0) };
const sync = (L, h) => { L.pl[h.pid].ov = Math.round(nivel(h) + bonBot(h)) };
// Especialidades: se desbloquean a nivel 55 (una) y 65 (la otra). Tipos: niv (+3 de nivel en los partidos), gol (más goles),
// asis (más asistencias), ene (se cansa la mitad y se lesiona menos).
const ESPEC = {
  ARQ: [['felino', 'Reflejos felinos', 'niv', '+3 de nivel en los partidos'], ['hierro', 'De hierro', 'ene', 'Te cansás la mitad y te lesionás menos']],
  DEF: [['muralla', 'Muralla', 'niv', '+3 de nivel en los partidos'], ['cabezazo', 'Cabezazo goleador', 'gol', 'Más chances de hacer goles']],
  MED: [['pasador', 'Pasador', 'asis', 'Más asistencias'], ['pulmon', 'Pulmón', 'ene', 'Te cansás la mitad y te lesionás menos']],
  DEL: [['definidor', 'Definidor', 'gol', 'Más chances de hacer goles'], ['asistidor', 'Asistidor', 'asis', 'Más asistencias']]
};
const ESP_NIVEL = [55, 65];
const espTipos = (L, p) => { if (!p.h) return []; const h = L.hum[p.h]; return (h.esp || []).map(id => (ESPEC[h.pos].find(x => x[0] === id) || [])[2]) };
const espLibres = h => ESP_NIVEL.filter(n => nivel(h) >= n).length - (h.esp || []).length;
// Objetivos de la temporada (los pone el club). Se escalan si la temporada ya empezó.
const OBJ_TXT = { pj: m => `Jugá ${m} partido${m > 1 ? 's' : ''}`, g: m => `Hacé ${m} gol${m > 1 ? 'es' : ''}`, as: m => `Dá ${m} asistencia${m > 1 ? 's' : ''}`, fig: m => `Sé la figura ${m} ${m > 1 ? 'veces' : 'vez'}` };
function objetivosNuevos(L, h) {
  const resto = NFECHAS - L.f; if (resto < 6) { h.obj = { temp: L.temp, lista: [] }; return }
  const k = resto / NFECHAS, esc = v => Math.max(1, Math.ceil(v * k));
  const extra = { DEL: ['g', 8], MED: ['as', 6], DEF: ['fig', 2], ARQ: ['fig', 2] }[h.pos];
  h.obj = { temp: L.temp, premio: Math.max(3000, h.sueldo * 8), lista: [{ t: 'pj', meta: esc(20), ok: 0 }, { t: extra[0], meta: esc(extra[1]), ok: 0 }] };
}
const RACHA = 7; // cada 7 días seguidos entrenando, un premio
const EQUIPO_MIN = 5, EQUIPO_BONUS = .1; // si entrenan 5 o más personas del club el mismo día, todos suman un 10% más
// Clásicos: cada club tiene un rival de toda la vida. Ganar el clásico paga premio doble.
function rivales(L) {
  if (L.clubs.every(c => c.riv != null)) return;
  // Se arman dentro de cada división, para que se enfrenten en la liga (después, con ascensos y descensos, pueden quedar separados).
  const r = rng(L.seed, 'riv', L.co);
  L.divs.forEach(div => { const ids = shuf(div.slice(), r); for (let i = 0; i + 1 < ids.length; i += 2) { L.clubs[ids[i]].riv = ids[i + 1]; L.clubs[ids[i + 1]].riv = ids[i] } });
}
const esClasico = (L, h, a) => L.clubs[h].riv === a;
const prestigio = h => (h.it.pre || []).reduce((s, id) => s + TX[id].pr, 0) + (h.tit || 0) * 15 + (h.premios || []).length * 10 + (h.clasicos || 0) * 2;
function salario(L, dv, nv) { return Math.max(100, Math.round(BASE[dv] * PX[L.co].cf * cl(1 + (nv - MEDIA[dv]) / 25, .6, 2.5) / 50) * 50) }
const ganancia = (h, a, L) => { const v = h.atr[a]; let g = 2.2 * ((99 - v) / 54) ** 2; const e = h.it.ent ? TX[h.it.ent].mul : 1; g *= e; if (L && h.vid === proxima(L)) g *= 1.25; if (h.en < 35) g *= .5;
  if (L) { const c = L.clubs[L.pl[h.pid].c]; if (c && c.dt && c.ob && c.ob.cen) g *= 1 + .1 * c.ob.cen } return r2(Math.min(g, 99 - v)) };
const gasto = h => h.it.nut === 'n2' ? 6 : h.it.nut === 'n1' ? 9 : 12;
const recupera = h => h.it.nut === 'n2' ? 45 : h.it.nut === 'n1' ? 40 : 30;
function noticia(L, txt, uid) { L.news.unshift({ n: L.total, t: txt, u: uid || null }); if (L.news.length > 80) L.news.length = 80 }

function humanosEn(L, cid, pos) { return L.clubs[cid].pl.filter(id => L.pl[id].h && (!pos || L.pl[id].pos === pos)).length }

// Las 3 ofertas con las que arranca un jugador nuevo: clubes de Tercera o Cuarta sin DT humano que tengan lugar en su puesto.
// La primera es del club que ya tiene más personas (así los planteles se llenan de gente); las otras dos, una de cada división si se puede.
function ofertasIniciales(L, uid, pos) {
  const r = rng(L.seed, 'alta', uid, pos), nv = NIVEL_INICIAL + PUNTOS_INICIO / 5;
  const cands = DIV_INICIO.flatMap(dd => L.divs[dd]).filter(cid => !L.clubs[cid].dt).map(cid => ({ cid, dv: L.clubs[cid].dv, hp: humanosEn(L, cid, pos), ht: humanosEn(L, cid), z: r() }));
  const libres = cands.filter(x => x.hp < FORM[pos]), lista = (libres.length >= 3 ? libres : cands).sort((a, b) => b.ht - a.ht || a.hp - b.hp || b.dv - a.dv || a.z - b.z);
  const elegidos = [lista[0]], resto = lista.slice(1).sort((a, b) => a.z - b.z);
  DIV_INICIO.forEach(dd => { const x = resto.find(y => y.dv === dd && !elegidos.includes(y)); if (x && elegidos.length < 3) elegidos.push(x) });
  resto.forEach(x => { if (elegidos.length < 3 && !elegidos.includes(x)) elegidos.push(x) });
  return elegidos.map(x => {
    const c = L.clubs[x.cid], tit = c.pl.map(i => L.pl[i]).filter(p => p.pos === pos).sort((a, b) => b.ov - a.ov).slice(0, FORM[pos]);
    const peor = tit.length ? Math.min(...tit.map(p => p.ov)) : 0;
    return { c: x.cid, s: Math.max(100, Math.round(salario(L, x.dv, nv) * (.9 + r() * .3) / 50) * 50), personas: x.ht, peor, chance: peor <= nv - 2 ? 'alta' : peor <= nv + 2 ? 'media' : 'baja' };
  });
}
function crearJugador(L, uid, d) {
  if (L.hum[uid]) return { err: 'Ya tenés un jugador.' };
  const nombre = String(d.nombre || '').trim().replace(/\s+/g, ' ').slice(0, 28);
  if (nombre.length < 3) return { err: 'Poné un nombre de al menos 3 letras.' };
  if (!POS.includes(d.pos)) return { err: 'Elegí una posición.' };
  // Todos los atributos arrancan en 45 y se reparten 5 puntos extra donde uno quiera.
  const atr = {}; ATR[d.pos].forEach(([k]) => atr[k] = NIVEL_INICIAL);
  let quedan = PUNTOS_INICIO; Object.keys(atr).forEach(k => { const n = cl(Math.floor(+((d.extra || {})[k]) || 0), 0, quedan); atr[k] += n; quedan -= n });
  const look = d.look || {}; const L5 = (v, n) => cl(Math.floor(+v || 0), 0, n - 1);
  const h = {
    uid, nombre, pos: d.pos, dorsal: 0, look: lookOk(look),
    atr, en: 100, plata: 1000, sueldo: 0, it: { pre: [] }, ult: proxima(L), ue: -1, contrato: { hasta: L.temp }, banco: 0, libre: 0, hoy: null, mas: 0, est: { pj: 0, g: 0, as: 0, cal: 0, fig: 0 }, hist: [], ofertas: [], tit: 0, alta: L.total, bot: !!d.bot
  };
  // El club: el que la persona eligió entre sus 3 ofertas iniciales (si no eligió, el primero).
  h.sueno = SUENOS[d.sueno] ? d.sueno : 'primera'; h.fama = 0; h.hitos = [];
  const ofs = ofertasIniciales(L, uid, d.pos), elegida = ofs.find(o => o.c === +d.club) || ofs[0];
  const cid = elegida.c, c = L.clubs[cid], dv = c.dv;
  const p = { id: L.pl.length, n: nombre, pos: d.pos, ov: NIVEL_INICIAL, c: cid, les: 0, g: 0, as: 0, h: uid };
  L.pl.push(p); h.pid = p.id; L.hum[uid] = h;
  // El jugador de la IA más flojo de esa posición deja el club (así el plantel sigue en 18).
  const ai = c.pl.map(i => L.pl[i]).filter(x => !x.h && x.pos === d.pos).sort((a, b) => a.ov - b.ov || a.id - b.id)[0];
  if (ai) { c.pl = c.pl.filter(i => i !== ai.id); ai.c = -1 }
  c.pl.push(p.id); sync(L, h); ponerDorsal(L, h, c);
  h.sueldo = elegida.s;
  objetivosNuevos(L, h);
  h.hist.push({ n: L.total, temp: L.temp, t: `Debutó en ${c.n} (${DIVS[dv]} División).` });
  noticia(L, `${nombre} (${POSN[d.pos].toLowerCase()}) firmó con ${c.n}.`, uid);
  return { ok: 1, club: cid };
}

// Acciones de una persona. Devuelven {ok, msg} o {err}. Las mismas acciones, en el mismo orden, dan el mismo resultado.
function accion(L, uid, a) {
  const h = L.hum[uid]; if (!h) return { err: 'No tenés jugador.' };
  const p = L.pl[h.pid], nx = proxima(L), t = a && a.t;
  const hecho = h.hoy && h.hoy.n === nx;
  if (t === 'sueno') { if (!SUENOS[a.s]) return { err: 'Elegí un sueño.' }; h.sueno = a.s; return { ok: 1, msg: `Tu sueño: ${SUENOS[a.s].n.toLowerCase()}. ¡A por él!` } }
  if (t === 'clave') return claveJugador(L, h, a.op);
  if (t === 'prensa') return prensaResponder(L, h, a.op);
  if (t === 'prode') return prodeGuardar(L, uid, L.clubs[p.c].dv, a.pr);
  if (t === 'negociar') return negociar(L, h, a);
  if (t === 'look') { h.look = lookOk(a.look); return { ok: 1, msg: 'Listo: cambiaste el look de tu jugador.' } }
  if (t === 'estilo') { if (!a.pago) return { err: 'Falta el pago.' }; return darEstilo(L, h, a.item) }
  if (t === 'festejo') { if (a.f && !(h.estilo || {})[a.f]) return { err: 'Ese festejo no lo tenés.' }; h.festejo = a.f || null; return { ok: 1, msg: a.f ? `Tu festejo: ${ESTILO[a.f].n.replace('Festejo: ', '')}.` : 'Sin festejo.' } }
  if (t === 'dueloRetar') return dueloRetar(L, h, a.uid, a.res);
  if (t === 'dueloResp') return dueloResponder(L, h, a.id, a.res);
  if (t === 'entrenar') {
    if (L.medio) return { err: 'Se está jugando la fecha: podés entrenar cuando termine el partido.' };
    if (hecho) return { err: 'Ya hiciste tu actividad de hoy. Mañana podés de nuevo.' };
    if (p.les > 0) return { err: 'Estás lesionado: hoy solo podés descansar o ir al kinesiólogo.' };
    if (h.atr[a.atr] == null) return { err: 'Ese atributo no es de tu posición.' };
    const mj = cl(Math.floor(+a.mj || 0), 0, 3), g = r2(ganancia(h, a.atr, L) * (1 + .05 * mj)); h.atr[a.atr] = r2(h.atr[a.atr] + g); // minijuego: +5% por acierto h.en = Math.max(0, h.en - gasto(h));
    h.racha = h.ue === nx - 1 ? (h.racha || 0) + 1 : 1; h.rachaMax = Math.max(h.rachaMax || 0, h.racha);
    let extra = '';
    if (h.racha % RACHA === 0) { const pr = Math.max(2000, h.sueldo * 5); h.plata += pr; extra = ` 🔥 ¡${h.racha} días seguidos entrenando! Premio: ${pr}.`; noticia(L, `🔥 Racha de ${h.racha} días entrenando: cobraste un premio de ${pr}.`, uid) }
    h.ult = nx; h.ue = nx; h.hoy = { n: nx, t: 'e', a: a.atr, g }; sync(L, h);
    const nom = ATR[h.pos].find(x => x[0] === a.atr)[1];
    return { ok: 1, msg: `Entrenaste ${nom.toLowerCase()}: +${g.toFixed(2).replace('.', ',')}${mj ? ` (${mj} de 3 en el minijuego)` : ''}.${extra}` };
  }
  if (t === 'descansar') {
    if (L.medio) return { err: 'Se está jugando la fecha: esperá a que termine el partido.' };
    if (hecho) return { err: 'Ya hiciste tu actividad de hoy. Mañana podés de nuevo.' };
    const antes = h.en; h.en = Math.min(100, h.en + recupera(h)); h.ult = nx; h.hoy = { n: nx, t: 'd', g: h.en - antes };
    return { ok: 1, msg: `Descansaste: +${h.en - antes} de energía.` };
  }
  if (t === 'comprar') {
    const it = TX[a.id]; if (!it) return { err: 'Eso no existe.' }; const pr = precioTienda(L, it);
    if (h.plata < pr) return { err: 'No te alcanza la plata.' };
    if (it.cat === 'bot') { if (h.it.bot && TX[h.it.bot].bon >= it.bon) return { err: 'Ya tenés botines iguales o mejores.' }; h.it.bot = it.id; sync(L, h) }
    else if (it.sub) { if (h.it[it.cat] === it.id) return { err: 'Ya lo tenés contratado.' }; h.it[it.cat] = it.id; h.plata -= it.p; return { ok: 1, msg: `Contrataste: ${it.n}. Se cobra ${it.p} por fecha (ya pagaste la primera).` } }
    else if (it.cat === 'kin') { if (p.les <= 0) return { err: 'No estás lesionado.' }; p.les = Math.min(p.les, 1) }
    else if (it.cat === 'mas') { if (h.mas === nx) return { err: 'Ya te hiciste masajes hoy.' }; if (h.en >= 100) return { err: 'Tenés la energía al máximo.' }; h.mas = nx; h.en = Math.min(100, h.en + 25) }
    else if (it.cat === 'pre') { if (h.it.pre.includes(it.id)) return { err: 'Ya lo tenés.' }; h.it.pre.push(it.id); if (it.pr >= 20) noticia(L, `${h.nombre} se compró: ${it.n} ${it.e}`, uid) }
    else if (it.cat === 'don') { if (h.it.pre.includes(it.id)) return { err: 'Ya lo donaste.' }; h.it.pre.push(it.id); h.fama = (h.fama || 0) + it.fa; noticia(L, `❤️ ${h.nombre} donó: ${it.n.toLowerCase()} ${it.e}`, uid) }
    else if (it.cat === 'beb') { if (h.beb === nx) return { err: 'Ya tomaste una hoy.' }; if (h.en >= 100) return { err: 'Tenés la energía al máximo.' }; h.beb = nx; h.en = Math.min(100, h.en + 10) }
    else if (it.cat === 'vid') { if (h.hoy && h.hoy.n === nx) return { err: 'Hoy ya entrenaste: compralo mañana antes de entrenar.' }; if (h.vid === nx) return { err: 'Ya lo tenés para hoy.' }; h.vid = nx }
    else if (it.cat === 'fot') { const k = L.total; if (h.fot === k) return { err: 'Ya hiciste una sesión de fotos en esta fecha.' }; h.fot = k; h.fama = (h.fama || 0) + it.fa }
    h.plata -= pr; return { ok: 1, msg: `Compraste: ${it.n}${pr < it.p ? ' (con descuento)' : ''}.` };
  }
  if (t === 'especialidad') {
    const e = ESPEC[h.pos].find(x => x[0] === a.id); if (!e) return { err: 'Esa especialidad no es de tu posición.' };
    h.esp = h.esp || []; if (h.esp.includes(e[0])) return { err: 'Ya la tenés.' };
    if (espLibres(h) <= 0) return { err: `Se desbloquean a nivel ${ESP_NIVEL.join(' y ')}.` };
    h.esp.push(e[0]); h.hist.push({ n: L.total, temp: L.temp, t: `Aprendió una especialidad: ${e[1]}.` }); noticia(L, `${h.nombre} ahora es ${e[1].toLowerCase()}.`, uid);
    return { ok: 1, msg: `¡Nueva especialidad: ${e[1]}! ${e[3]}.` };
  }
  if (t === 'cancelar') { const cat = a.cat; if (!['ent', 'nut', 'rep', 'cm'].includes(cat) || !h.it[cat]) return { err: 'No tenés eso contratado.' }; const n = TX[h.it[cat]].n; delete h.it[cat]; return { ok: 1, msg: `Cancelaste: ${n}.` } }
  if (t === 'aceptar' || t === 'rechazar') {
    const o = h.ofertas.find(x => x.id === a.id); if (!o) return { err: 'Esa oferta ya no está.' };
    if (t === 'rechazar') { h.ofertas = h.ofertas.filter(x => x !== o); return { ok: 1, msg: 'Rechazaste la oferta.' } }
    if (o.co && o.co !== L.co) return { err: 'Esa oferta es de otro país.', externo: 1 };
    return transferir(L, h, o);
  }
  if (t === 'irme') {
    if (!h.libre) return { err: `Solo te podés ir gratis si estuviste ${BANCO_MAX} fechas seguidas en el banco.` };
    const vieja = L.clubs[p.c], r = rng(L.seed, 'irme', uid, L.total);
    const cands = L.divs[vieja.dv].filter(id => id !== vieja.id && !L.clubs[id].dt).map(cid => ({ cid, hp: humanosEn(L, cid, p.pos), ht: humanosEn(L, cid), z: r() }));
    const lib = cands.filter(x => x.hp < FORM[p.pos]), lista = (lib.length ? lib : cands).sort((a, b) => b.ht - a.ht || a.hp - b.hp || a.z - b.z);
    if (!lista.length) return { err: 'No hay clubes con lugar.' };
    return transferir(L, h, { c: lista[0].cid, s: h.sueldo, hasta: nx, anios: 1, libre: 1 });
  }
  return { err: 'Acción desconocida.' };
}

function transferir(L, h, o) {
  const p = L.pl[h.pid], vieja = L.clubs[p.c], nueva = L.clubs[o.c];
  if (o.hasta < proxima(L)) return { err: 'La oferta se venció.' };
  if (nueva.id === vieja.id) return { err: 'Ya jugás ahí.' };
  const vigente = vieja.dt && contratoVigente(L, h) && !h.libre && !o.libre, cla = vigente ? clausula(h) : 0;
  if (o.dt) {
    if (!staff(nueva).includes(o.dt)) return { err: 'Ese club cambió de dueño: la oferta ya no vale.' };
    if (nueva.pl.length >= PL_MAX) return { err: 'Ese club ya no tiene lugar en el plantel.' };
    if (nueva.caja < cla) return { err: 'Ese club ya no tiene plata para pagar tu cláusula.' };
    nueva.caja -= cla;
  }
  if (cla) vieja.caja += cla; // si te lleva un club de la IA, la cláusula la pone la IA
  vieja.pl = vieja.pl.filter(i => i !== p.id); if (vieja.xi) vieja.xi = vieja.xi.filter(i => i !== p.id);
  let llega = null;
  if (!nueva.dt) { // el jugador de la IA más flojo de ese puesto deja el club nuevo
    const ai = nueva.pl.map(i => L.pl[i]).filter(x => !x.h && x.pos === p.pos).sort((a, b) => a.ov - b.ov || a.id - b.id)[0];
    if (ai) { nueva.pl = nueva.pl.filter(i => i !== ai.id); if (!vieja.dt) { ai.c = vieja.id; vieja.pl.push(ai.id); llega = ai } else ai.c = -1 }
  }
  if (!vieja.dt && !llega) reemplazoIA(L, vieja, p.pos);
  nueva.pl.push(p.id); p.c = nueva.id; ponerDorsal(L, h, nueva);
  h.sueldo = o.s; h.ofertas = []; h.contrato = { hasta: L.temp + (o.anios || 1) - 1 }; h.libre = 0; h.banco = 0;
  h.hist.push({ n: L.total, temp: L.temp, t: `Pasó de ${vieja.n} a ${nueva.n} (${DIVS[nueva.dv]})${o.libre ? ' con el pase libre' : ''}${cla ? `, con una cláusula de ${cla}` : ''}.` });
  noticia(L, `Pase: ${h.nombre} deja ${vieja.n} y firma con ${nueva.n}.`, h.uid); h.enClub = null; if (nueva.dv < vieja.dv) hito(L, h, 'firma', `¡Firmaste con un club más grande!`, `${nueva.n} · ${DIVS[nueva.dv]}`, 1);
  if (o.dt) noticia(L, `${h.nombre} aceptó tu oferta y ya es jugador de ${nueva.n}.`, o.dt);
  if (vieja.dt) noticia(L, `${h.nombre} se fue de ${vieja.n} a ${nueva.n}${cla ? ` (la caja cobró la cláusula de ${cla})` : ''}.`, vieja.dt);
  return { ok: 1, msg: `¡Firmaste con ${nueva.n}! Nuevo sueldo: ${o.s} por fecha.` };
}

// ===================== DT (dueños de club) =====================
// El DT compra un club con su plata. La caja del club paga los sueldos y las obras; el DT cobra un sueldo de la caja.
const TACS = { def: 'Defensiva', equ: 'Equilibrada', ofe: 'Ofensiva' };
const TM = { def: [.85, .82], equ: [1, 1], ofe: [1.15, 1.12] }; // [mis goles, goles del rival]
const CAJA_INI = [800000, 120000, 60000, 40000]; // plata que trae la caja de un club cuando se compra
const SPONSOR = [240000, 25000, 20000, 20000], ENTRADA = [210000, 18000, 15000, 15000], PREMIO_V = [40000, 6000, 4000, 4000];
const PREMIO_PERSONA = [2000, 300, 200, 200]; // los sponsors pagan más por cada persona titular
const PREMIO_CAMP = [500000, 150000, 80000, 50000], PREMIO_ASC = [0, 500000, 50000, 30000]; // a la caja del club (ascenso: según la división de donde sube)
const PL_MIN = 14, PL_MAX = 25, ROJO_MAX = 5, BANCO_MAX = 3;
const OBRAS = {
  cen: { n: 'Centro de entrenamiento', d: '+10% de entrenamiento por nivel para tus jugadores', p: [50000, 250000, 1000000] },
  med: { n: 'Cuerpo médico', d: '−20% de lesiones por nivel', p: [40000, 200000, 800000] },
  est: { n: 'Estadio', d: '+25% de plata de entradas por nivel', p: [60000, 300000, 1200000] }
};
const FACT_OBRA = [4, 2, 1, .5]; // las obras cuestan más en las divisiones de arriba
const precioObra = (c, k) => Math.round(OBRAS[k].p[(c.ob && c.ob[k]) || 0] * FACT_OBRA[c.dv] / 1000) * 1000;
// Diseños: los primeros son comunes; desde el índice *_PREM en adelante son premium (vienen con la edición paga de US$ 5).
const CAMISETAS = ['Lisa', 'Rayas verticales', 'Banda diagonal', 'Mitad y mitad', 'Franja horizontal', 'Degradé', 'Cuadros', 'V cruzada', 'Bastones finos'];
const CAM_PREM = 5, FORMA_PREM = 3, SIM_PREM = 6, PRECIO_EDIT_USD = 5;
const ESC_FORMAS = ['Escudo', 'Círculo', 'Rombo', 'Hexágono', 'Antiguo'], ESC_DIS = ['Liso', 'Franja vertical', 'Banda', 'Mitad'], ESC_SIM = ['Ninguno', 'Estrella', 'Pelota', 'Sol', 'Rayo', 'Corona', 'Trofeo', 'Llama', 'Ancla', 'Castillo', 'Tres estrellas'];
// Nombres de clubes reales (y malas palabras) que no se pueden usar al renombrar un club.
const PROHIBIDOS = ['river', 'river plate', 'boca', 'boca juniors', 'racing', 'racing club', 'independiente', 'san lorenzo', 'huracan', 'velez', 'velez sarsfield', 'estudiantes', 'gimnasia', 'newells', 'newell s', 'rosario central', 'talleres', 'belgrano', 'lanus', 'banfield', 'colon', 'union santa fe', 'argentinos juniors', 'tigre', 'platense', 'godoy cruz',
  'penarol', 'nacional', 'defensor sporting', 'danubio', 'wanderers', 'colo colo', 'universidad de chile', 'u de chile', 'universidad catolica', 'cobreloa', 'olimpia', 'cerro porteno', 'libertad', 'guarani',
  'flamengo', 'fluminense', 'corinthians', 'palmeiras', 'santos', 'sao paulo', 'gremio', 'internacional', 'cruzeiro', 'vasco', 'vasco da gama', 'botafogo', 'atletico mineiro', 'bahia',
  'america', 'chivas', 'guadalajara', 'cruz azul', 'pumas', 'tigres', 'monterrey', 'rayados', 'toluca', 'pachuca', 'millonarios', 'atletico nacional', 'junior', 'deportivo cali', 'america de cali', 'independiente santa fe',
  'barcelona', 'emelec', 'liga de quito', 'ldu', 'alianza lima', 'alianza', 'sporting cristal', 'universitario', 'bolivar', 'the strongest', 'caracas', 'deportivo tachira',
  'real madrid', 'madrid', 'juventus', 'milan', 'inter', 'chelsea', 'arsenal', 'liverpool', 'manchester', 'bayern', 'psg', 'paris saint germain', 'ajax', 'benfica', 'porto',
];
// Malas palabras: se bloquean también con plurales o terminaciones (puto, putos, putazo…).
const MALAS = ['puto', 'puta', 'mierda', 'concha', 'pija', 'verga', 'culo', 'forro', 'pelotudo', 'boludo', 'carajo', 'chupala', 'nazi', 'hitler', 'cagon', 'maricon', 'trolo', 'pendejo', 'chinga', 'cabron', 'joder', 'caralho', 'porra', 'buceta', 'merda', 'viado'];
const norm = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
function nombreValido(L, n, cid) {
  n = String(n || '').trim().replace(/\s+/g, ' ');
  if (n.length < 4 || n.length > 30) return 'El nombre tiene que tener entre 4 y 30 letras.';
  if (!/^[\p{L}0-9 .'-]+$/u.test(n)) return 'Usá solo letras, números y espacios.';
  const x = ' ' + norm(n) + ' ';
  if (PROHIBIDOS.some(w => x.includes(' ' + w + ' ')) || x.trim().split(' ').some(w => MALAS.some(m => w.startsWith(m)))) return 'Ese nombre se parece a un club real o no está permitido. Probá con otro inventado.';
  if (L.clubs.some(c => c.id !== cid && norm(c.n) === norm(n))) return 'Ya hay un club con ese nombre.';
  return null;
}
const salAI = (L, ov) => Math.max(100, Math.round(600 * PX[L.co].cf * Math.exp((ov - 41) / 9.5) / 50) * 50);
const valorJug = (L, ov) => salAI(L, ov) * 25;
const sueldoDe = (L, p) => p.h ? L.hum[p.h].sueldo : salAI(L, p.ov);
const planilla = (L, c) => c.pl.reduce((s, i) => s + sueldoDe(L, L.pl[i]), 0);
const mercadoAbierto = L => L.f < 6 || (L.f >= MITAD && L.f < MITAD + 6);
const staff = c => c.dt ? [c.dt].concat(c.ay || []) : []; // el DT dueño y sus ayudantes de campo
const dtActivo = (L, c) => staff(c).some(u => L.dts[u] && L.dts[u].ult >= L.total - 6);
const MAX_AY = 2; // ayudantes de campo por club
const nivelLibreMax = (L, c) => Math.round(MEDIA[c.dv] * PX[L.co].cf + 8); // un libre de más nivel espera ofertas de una división más alta
const clausula = h => h.sueldo * 40;
const contratoVigente = (L, h) => !!(h.contrato && h.contrato.hasta >= L.temp);
function reemplazoIA(L, c, pos) { mkAI(L, rng(L.seed, 'rep', L.total, c.id, L.pl.length), c.id, pos, mediaClub(L, c)) }
function soltarClub(L, D, c, txt) {
  (c.ay || []).forEach(u => { const A = L.dts[u]; if (A) { A.club = null; A.hist.push({ n: L.total, temp: L.temp, t: `Dejó de ser ayudante de ${c.n} (el DT dejó el club).` }); noticia(L, `${c.n} cambió de dueño: dejaste de ser ayudante de campo.`, u) } });
  c.dt = null; c.ay = []; c.inv = null; c.xi = null; c.venta = null; D.club = null; D.hist.push({ n: L.total, temp: L.temp, t: txt }); noticia(L, `${D.nombre}: ${txt}`, D.uid);
}

// Pago manual de una edición (PayPal o transferencia): el club queda con una edición paga para usar cuando quiera.
function darEdicion(L, uid) {
  const D = L.dts && L.dts[uid]; if (!D || D.rol === 'ay' || D.club == null) return { err: 'Esa persona no tiene club en este país.' };
  const c = L.clubs[D.club]; c.edPago = (c.edPago || 0) + 1; noticia(L, `✅ Se acreditó tu pago: tenés una edición del club (con diseños premium) para usar cuando quieras.`, uid);
  return { ok: 1, msg: `Listo: ${D.nombre} tiene una edición paga para ${c.n}.` };
}
// El creador del juego le saca el club a un DT (por ejemplo, si se devolvió el pago). Solo si sigue siendo dueño de ese club.
function quitarClub(L, uid, cid, motivo) {
  const D = L.dts && L.dts[uid]; if (!D || D.rol === 'ay') return { err: 'Esa persona no es DT en este país.' };
  if (D.club !== cid) return { err: 'Esa persona ya no es dueña de ese club.' };
  const c = L.clubs[cid], n = c.n; soltarClub(L, D, c, `Perdió ${n}: ${motivo || 'se devolvió el pago'}.`);
  return { ok: 1, msg: `Listo: ${D.nombre} ya no es dueño de ${n}. El club vuelve a la IA.` };
}
function crearDT(L, uid, d) {
  L.dts = L.dts || {};
  if (L.dts[uid]) return { err: 'Ya sos DT en este país.' };
  const nombre = String(d.nombre || '').trim().replace(/\s+/g, ' ').slice(0, 28);
  if (nombre.length < 3) return { err: 'Poné un nombre de al menos 3 letras.' };
  const look = d.look || {}; const L5 = (v, n) => cl(Math.floor(+v || 0), 0, n - 1);
  L.dts[uid] = { uid, nombre, look: lookOk(look), rol: 'dt', club: null, pagos: [], hist: [], tit: 0, ult: proxima(L), alta: L.total, bot: !!d.bot };
  L.dts[uid].hist.push({ n: L.total, temp: L.temp, t: 'Empezó su carrera de DT.' });
  return { ok: 1 };
}

// Ayudante de campo: solo se entra con la invitación (link) que genera el DT dueño.
function crearAyudante(L, uid, d) {
  L.dts = L.dts || {};
  if (L.dts[uid]) return { err: 'Ya tenés un DT o un ayudante en este país.' };
  const code = String(d.code || ''), c = L.clubs.find(x => x.dt && x.inv && x.inv.code === code);
  if (!c || c.inv.hasta < L.total) return { err: 'Esa invitación no existe o ya venció. Pedile al DT un link nuevo.' };
  if ((c.ay || []).length >= MAX_AY) return { err: `Ese club ya tiene ${MAX_AY} ayudantes.` };
  if (L.hum[uid] && L.pl[L.hum[uid].pid].c === c.id) return { err: 'No podés ser ayudante del club donde jugás.' };
  const nombre = String(d.nombre || '').trim().replace(/\s+/g, ' ').slice(0, 28);
  if (nombre.length < 3) return { err: 'Poné un nombre de al menos 3 letras.' };
  const look = d.look || {}; const L5 = (v, n) => cl(Math.floor(+v || 0), 0, n - 1);
  L.dts[uid] = { uid, nombre, look: lookOk(look), rol: 'ay', club: c.id, pagos: [], hist: [], tit: 0, ult: proxima(L), alta: L.total };
  c.ay = (c.ay || []).concat(uid); c.inv = null; // cada link sirve para una sola persona
  L.dts[uid].hist.push({ n: L.total, temp: L.temp, t: `Empezó como ayudante de campo de ${c.n}.` });
  noticia(L, `${nombre} aceptó tu invitación y es ayudante de campo de ${c.n}.`, c.dt);
  return { ok: 1, club: c.id };
}

function accionDT(L, uid, a) {
  const D = L.dts && L.dts[uid]; if (!D) return { err: 'No sos DT.' };
  const t = a && a.t, c = D.club != null ? L.clubs[D.club] : null, nx = proxima(L);
  D.ult = nx;
  if (t === 'ping') return { ok: 1 }; // solo marca que el DT entró
  const ay = D.rol === 'ay', soloDueno = { comprarClub: 1, dejarClub: 1, editar: 1, obra: 1, invitar: 1, quitarAyudante: 1 };
  if (ay && soloDueno[t]) return { err: 'Eso lo puede hacer solo el DT dueño del club.' };
  if (ay && t === 'dejarCargo') { if (!c) return { err: 'No tenés club.' }; c.ay = (c.ay || []).filter(u => u !== uid); D.club = null; D.hist.push({ n: L.total, temp: L.temp, t: `Dejó de ser ayudante de ${c.n}.` }); noticia(L, `${D.nombre} dejó de ser ayudante de campo de ${c.n}.`, c.dt); return { ok: 1, msg: `Dejaste de ser ayudante de ${c.n}.` } }
  if (ay && !c) return { err: 'No sos ayudante de ningún club. Pedile a un DT que te invite.' };
  if (t === 'comprarClub') {
    // El pago (US$ 10) lo confirma el servidor de pagos; acá llega el número de pago ya verificado.
    const nc = L.clubs[a.cid]; if (!nc) return { err: 'Ese club no existe.' };
    if (!a.pago) return { err: 'Falta el pago del club.' };
    if (D.pagos.includes(a.pago)) return { err: 'Ese pago ya se usó.' };
    if (!DIV_COMPRA.includes(nc.dv)) return { err: 'Los clubes de Primera no se venden: a Primera se llega ascendiendo.' };
    if (nc.dt) return { err: 'Ese club ya tiene dueño.' };
    if (c) soltarClub(L, D, c, `Dejó ${c.n}.`);
    D.pagos.push(String(a.pago));
    nc.dt = uid; nc.caja = CAJA_INI[nc.dv]; nc.xi = null; nc.tac = 'equ'; nc.rojo = 0; nc.ob = { cen: 0, med: 0, est: 0 }; nc.edLibre = 1; // una edición gratis al comprarlo
    D.club = nc.id; D.hist.push({ n: L.total, temp: L.temp, t: `Compró ${nc.n} (${DIVS[nc.dv]}, US$ ${PRECIO_USD[nc.dv]}).` });
    noticia(L, `${D.nombre} compró ${nc.n} y es el nuevo DT.`, uid); hitoDT(L, D, 'compra', `¡Compraste ${nc.n}!`, `${DIVS[nc.dv]} · empieza tu camino como DT`);
    return { ok: 1, msg: `¡Compraste ${nc.n}! Ahora podés cambiarle el nombre, el escudo y la camiseta.` };
  }
  if (!c) return { err: 'Primero tenés que comprar un club.' };
  if (t === 'dejarClub') { const n = c.n; soltarClub(L, D, c, `Dejó ${n}.`); return { ok: 1, msg: `Dejaste ${n}. El club vuelve a la IA.` } }
  if (t === 'invitar') {
    if ((c.ay || []).length >= MAX_AY) return { err: `Ya tenés ${MAX_AY} ayudantes.` };
    const code = 'a' + Math.floor(rng(L.seed, 'inv', c.id, L.total, uid, (c.ay || []).length, a.n || 0)() * 36 ** 6).toString(36).padStart(6, '0');
    c.inv = { code, hasta: L.total + 7 };
    return { ok: 1, msg: 'Listo: mandale el link a quien quieras como ayudante. Sirve para una sola persona y vence en 7 días.', code };
  }
  if (t === 'quitarAyudante') { if (!(c.ay || []).includes(a.uid)) return { err: 'Esa persona no es tu ayudante.' }; c.ay = c.ay.filter(u => u !== a.uid); const A = L.dts[a.uid]; if (A) { A.club = null; A.hist.push({ n: L.total, temp: L.temp, t: `Dejó de ser ayudante de ${c.n}.` }); noticia(L, `El DT de ${c.n} te sacó del cuerpo técnico.`, a.uid) } return { ok: 1, msg: 'Sacaste al ayudante.' } }
  if (t === 'entretiempo') {
    if (!L.medio) return { err: 'Ahora no hay ningún partido en el entretiempo.' };
    const m = L.ult.partidos.find(x => x.h === c.id || x.a === c.id); if (!m) return { err: 'Tu equipo no juega en esta fecha.' };
    const s = m.h === c.id ? 0 : 1, cur = m.xi[s], lesion = new Set(m.les.map(x => x[0])), f = FORMS[a.f] ? a.f : (c.form || '4-3-3'), F = FORMS[f];
    const xi = [...new Set((a.xi || []).map(Number))].filter(i => c.pl.includes(i));
    const exp = (m.exp && m.exp[s]) || {}, cuantos = 11 - Object.keys(exp).length;
    const malo = xi.find(i => { const p = L.pl[i]; return p.les > 0 || p.sus > 0 || lesion.has(i) || exp[i] != null || (p.h && !enCondiciones(L, L.hum[p.h]) && !cur.includes(i)) });
    if (malo != null) return { err: `${L.pl[malo].n} no puede entrar (${exp[malo] != null ? 'lo expulsaron' : 'lesionado o no entrenó hoy'}).` };
    if (xi.length !== cuantos) return { err: `Elegí ${cuantos} jugadores para el segundo tiempo${cuantos < 11 ? ' (tenés uno menos por la roja)' : ''}.` };
    const T = { ARQ: 1, DEF: F[0], MED: F[1], DEL: F[2] }, pref = limpiarPref(xi, a.ps), ps = asignar(L, xi, T, pref), fuera = xi.filter(i => ps[i] !== L.pl[i].pos).length;
    const cambios = xi.filter(i => !cur.includes(i)).length;
    if (cambios > 5) return { err: 'Podés hacer hasta 5 cambios.' };
    c.ht = { n: L.ult.n, xi, f, ps: pref, tac: TACS[a.tac] ? a.tac : c.tac, charla: CHARLAS[a.charla] ? a.charla : null };
    return { ok: 1, msg: (cambios ? `Listo: ${cambios} cambio${cambios > 1 ? 's' : ''} y formación ${f} para el segundo tiempo.` : `Listo: formación ${f} para el segundo tiempo.`) + (fuera ? ` Ojo: ${fuera} fuera de su puesto (juega${fuera > 1 ? 'n' : ''} con ${FUERA} menos).` : '') };
  }
  if (t === 'capitan') { const p = L.pl[+a.pid]; if (!p || p.c !== c.id) return { err: 'Ese jugador no es de tu club.' }; c.cap = p.id; if (p.h) { const hh = L.hum[p.h]; hh.capi = (hh.capi || 0) + 1; hito(L, hh, 'capitan', '¡Sos el capitán del equipo!', `${c.n} · tu DT te dio la cinta`); noticia(L, `©️ ¡Tu DT te nombró capitán de ${c.n}!`, p.h) } return { ok: 1, msg: `©️ ${p.n} es el nuevo capitán.` } }
  if (t === 'prode') return prodeGuardar(L, uid, c.dv, a.pr);
  if (t === 'desafiar') return desafiar(L, uid, c, a.cid);
  if (t === 'desafioResp') return responderDesafio(L, uid, c, a.id, !!a.ok);
  if (t === 'torneo') return torneoAnotar(L, uid, c);
  if (t === 'formacion') { if (!FORMS[a.f]) return { err: 'Esa formación no existe.' }; c.form = a.f; c.xps = null; return { ok: 1, msg: `Formación ${a.f}. Elegí los titulares (o dejá que el juego los arme).` } }
  if (t === 'alinear') {
    const xi = [...new Set((a.xi || []).map(Number))].filter(i => c.pl.includes(i)), T = formDe(c);
    if (xi.length !== 11) return { err: 'Elegí 11 titulares.' };
    const pref = limpiarPref(xi, a.ps), ps = asignar(L, xi, T, pref), fuera = xi.filter(i => ps[i] !== L.pl[i].pos).length;
    c.xi = xi; c.xps = pref; if (TACS[a.tac]) c.tac = a.tac; return { ok: 1, msg: 'Guardaste el equipo.' + (fuera ? ` Ojo: ${fuera} fuera de su puesto (juega${fuera > 1 ? 'n' : ''} con ${FUERA} menos).` : '') };
  }
  if (t === 'tactica') { if (!TACS[a.tac]) return { err: 'Táctica desconocida.' }; c.tac = a.tac; return { ok: 1, msg: `Táctica: ${TACS[a.tac].toLowerCase()}.` } }
  if (t === 'auto') { c.xi = null; c.xps = null; return { ok: 1, msg: 'Ahora el equipo se arma automático: los mejores de cada puesto que entrenaron, con tu formación.' } }
  if (t === 'obra') {
    const O = OBRAS[a.k]; if (!O) return { err: 'Esa obra no existe.' }; const lv = c.ob[a.k] || 0;
    if (lv >= 3) return { err: 'Ya está al máximo.' }; const p = precioObra(c, a.k);
    if (c.caja < p) return { err: 'No hay plata suficiente en la caja del club.' };
    c.caja -= p; c.ob[a.k] = lv + 1; noticia(L, `${c.n} mejoró su ${O.n.toLowerCase()} (nivel ${lv + 1}).`);
    return { ok: 1, msg: `${O.n}: ahora es nivel ${lv + 1}.` };
  }
  if (t === 'ficharIA') {
    if (!mercadoAbierto(L)) return { err: 'El mercado de pases está cerrado.' };
    const p = L.pl[a.pid]; if (!p || p.h || p.c === c.id || p.c < -1) return { err: 'Ese jugador no está disponible.' };
    if (p.c >= 0 && L.clubs[p.c].dt) return { err: 'Ese jugador es de un club con DT: no se puede comprar.' };
    if (p.c >= 0 && L.clubs[p.c].dv < c.dv) return { err: 'Ese jugador es de una división más alta: no quiere bajar.' };
    if (p.c < 0 && p.ov > nivelLibreMax(L, c)) return { err: 'Ese jugador libre es de un nivel más alto: espera ofertas de una división más alta.' };
    if (c.pl.length >= PL_MAX) return { err: `El plantel ya tiene ${PL_MAX} jugadores.` };
    const precio = p.c >= 0 ? valorJug(L, p.ov) : 0; if (c.caja < precio) return { err: 'No hay plata suficiente en la caja del club.' };
    if (p.c >= 0) { const o = L.clubs[p.c]; o.pl = o.pl.filter(i => i !== p.id); reemplazoIA(L, o, p.pos) }
    c.caja -= precio; p.c = c.id; c.pl.push(p.id);
    noticia(L, `${c.n} ${precio ? 'compró' : 'fichó'} a ${p.n}.`);
    return { ok: 1, msg: precio ? `Compraste a ${p.n} por ${precio}.` : `Fichaste gratis a ${p.n}.` };
  }
  if (t === 'ponerVenta') {
    if (!mercadoAbierto(L)) return { err: 'El mercado de pases está cerrado.' };
    const p = L.pl[a.pid]; if (!p || p.h || p.c !== c.id) return { err: 'Ese jugador no es tuyo.' };
    if (c.pl.length <= PL_MIN) return { err: `El plantel no puede tener menos de ${PL_MIN} jugadores.` };
    const r = rng(L.seed, 'venta', L.total, p.id, c.id), cands = shuf(L.divs[c.dv].filter(id => id !== c.id && !L.clubs[id].dt), r).slice(0, 3);
    if (!cands.length) return { err: 'No hay clubes de la IA en tu división para comprarlo.' };
    const v = valorJug(L, p.ov);
    c.venta = c.venta || {}; c.venta[p.id] = { hasta: L.total + 3, of: cands.map(id => ({ c: id, m: Math.round(v * (.55 + .45 * r()) / 500) * 500 })).sort((x, y) => y.m - x.m) };
    return { ok: 1, msg: `${p.n} está en venta: llegaron ${cands.length} ofertas de clubes de ${DIVS[c.dv]}.` };
  }
  if (t === 'quitarVenta') { if (c.venta) delete c.venta[a.pid]; return { ok: 1, msg: 'Lo sacaste de la venta.' } }
  if (t === 'aceptarVenta') {
    if (!mercadoAbierto(L)) return { err: 'El mercado de pases está cerrado.' };
    const v = c.venta && c.venta[a.pid], o = v && v.of[a.i], p = L.pl[a.pid];
    if (!o || v.hasta < L.total || !p || p.c !== c.id) return { err: 'Esa oferta ya no está.' };
    if (c.pl.length <= PL_MIN) return { err: `El plantel no puede tener menos de ${PL_MIN} jugadores.` };
    const oc = L.clubs[o.c]; if (oc.dt) return { err: 'Ese club ya tiene DT: la oferta ya no vale.' };
    c.pl = c.pl.filter(i => i !== p.id); if (c.xi) c.xi = c.xi.filter(i => i !== p.id); delete c.venta[p.id];
    const sale = oc.pl.map(i => L.pl[i]).filter(x => !x.h && x.pos === p.pos).sort((x, y) => x.ov - y.ov || x.id - y.id)[0];
    if (sale) { oc.pl = oc.pl.filter(i => i !== sale.id); sale.c = -1 } // el club comprador libera a su peor jugador de ese puesto
    oc.pl.push(p.id); p.c = oc.id; c.caja += o.m;
    noticia(L, `${c.n} vendió a ${p.n} a ${oc.n}.`);
    return { ok: 1, msg: `Vendiste a ${p.n} a ${oc.n} por ${o.m}.` };
  }
  if (t === 'ofertar') {
    if (!mercadoAbierto(L)) return { err: 'El mercado de pases está cerrado.' };
    const h = L.hum[a.uid]; if (!h) return { err: 'Esa persona no existe.' };
    if (h.uid === uid) return { err: 'No te podés fichar a vos mismo.' };
    const p = L.pl[h.pid]; if (p.c === c.id) return { err: 'Ya juega en tu club.' };
    const s = Math.round(+a.s || 0), an = cl(Math.floor(+a.anios || 1), 1, 3);
    if (s < 100) return { err: 'El sueldo tiene que ser de al menos 100 por fecha.' };
    if (c.pl.length >= PL_MAX) return { err: `El plantel ya tiene ${PL_MAX} jugadores.` };
    const vieja = L.clubs[p.c], cla = vieja.dt && contratoVigente(L, h) && !h.libre ? clausula(h) : 0;
    if (c.caja < cla) return { err: `Para llevártelo hay que pagar la cláusula de ${cla} y en la caja hay ${c.caja}.` };
    h.ofertas = h.ofertas.filter(o => o.c !== c.id);
    h.ofertas.push({ id: `dt-${uid}-${L.total}-${s}`, c: c.id, s, anios: an, dt: uid, cla, hasta: L.total + 3 });
    noticia(L, `${c.n} te hizo una oferta: ${s} por fecha por ${an} temporada${an > 1 ? 's' : ''}.`, h.uid);
    return { ok: 1, msg: `Le mandaste la oferta a ${h.nombre}. Tiene 3 días para contestar.` };
  }
  if (t === 'editar') {
    // Al comprar el club hay una edición gratis (con los diseños comunes). Después, cada edición cuesta US$ 5 e incluye los premium.
    const nn = a.n != null ? String(a.n).trim().replace(/\s+/g, ' ') : c.n;
    if (nn !== c.n) { const e = nombreValido(L, nn, c.id); if (e) return { err: e } }
    let sh = c.sh; if (a.sh != null) { sh = norm(a.sh).replace(/ /g, '').toUpperCase().slice(0, 3); if (sh.length < 2) return { err: 'La sigla tiene que tener 2 o 3 letras.' }; if (L.clubs.some(x => x.id !== c.id && x.sh === sh)) return { err: 'Esa sigla ya la usa otro club.' } }
    const col = v => /^#[0-9a-f]{6}$/i.test(String(v)) ? String(v).toLowerCase() : null;
    const cam = a.cam != null ? cl(Math.floor(+a.cam || 0), 0, CAMISETAS.length - 1) : (c.cam || 0);
    const esc = a.esc ? { f: cl(Math.floor(+a.esc.f || 0), 0, ESC_FORMAS.length - 1), d: cl(Math.floor(+a.esc.d || 0), 0, ESC_DIS.length - 1), s: cl(Math.floor(+a.esc.s || 0), 0, ESC_SIM.length - 1) } : (c.esc || { f: 0, d: 0, s: 0 });
    const premium = cam >= CAM_PREM || esc.f >= FORMA_PREM || esc.s >= SIM_PREM;
    let credito = 0;
    if (a.pago) { if (D.pagos.includes(String(a.pago))) return { err: 'Ese pago ya se usó.' } }
    else if (c.edPago > 0 && (premium || !c.edLibre)) credito = 1; // edición pagada a mano (PayPal o transferencia): primero se usa la gratis
    else if (!c.edLibre) return { err: `Ya usaste la edición gratis. Cada cambio nuevo cuesta US$ ${PRECIO_EDIT_USD} (y trae los escudos y camisetas premium).` };
    else if (premium) return { err: `Los escudos y camisetas premium vienen con la edición de US$ ${PRECIO_EDIT_USD}.` };
    if (nn !== c.n) { noticia(L, `${c.n} ahora se llama ${nn}.`); c.n = nn }
    c.sh = sh; c.c1 = col(a.c1) || c.c1; c.c2 = col(a.c2) || c.c2; c.cam = cam; c.esc = esc;
    if (a.pago) D.pagos.push(String(a.pago)); else if (credito) c.edPago--; else c.edLibre = 0;
    return { ok: 1, msg: a.pago || credito ? 'Guardaste los cambios del club (edición paga).' : 'Guardaste los cambios del club. La próxima edición cuesta US$ ' + PRECIO_EDIT_USD + '.' };
  }
  return { err: 'Acción desconocida.' };
}

// Economía de los clubes con DT, después de cada fecha.
function economia(L, partidos, n) {
  const res = {}; partidos.forEach(m => { res[m.h] = [m.gh, m.ga, 1, m.xi[0], m.clasico]; res[m.a] = [m.ga, m.gh, 0, m.xi[1], m.clasico] });
  L.clubs.forEach(c => {
    if (!c.dt) return; const D = L.dts[c.dt], cf = PX[L.co].cf, r0 = res[c.id] || [0, 0, 0, []];
    const base = HINCHAS[c.dv]; if (!c.hinchas) c.hinchas = base; const antesH = c.hinchas;
    if (res[c.id]) { const gano = r0[0] > r0[1], emp = r0[0] === r0[1]; c.hinchas = Math.round(cl(c.hinchas * (gano ? (r0[4] ? 1.1 : 1.04) : emp ? 1.005 : .98), base * .4, base * 4)); c.hDelta = c.hinchas - antesH;
      if (gano) { D.vic = (D.vic || 0) + 1; if (D.vic === 1) hitoDT(L, D, 'v1', '¡Tu primera victoria como DT!', `${c.n} ${r0[0]}-${r0[1]}`); if (r0[4]) hitoDT(L, D, 'clasico', '¡Ganaste el clásico!', `${c.n} ${r0[0]}-${r0[1]} · +${c.hDelta} hinchas`) } }
    const ing = { sponsor: Math.round(SPONSOR[c.dv] * cf), entradas: r0[2] ? Math.round(ENTRADA[c.dv] * cf * (1 + .25 * (c.ob.est || 0)) * (.6 + .4 * Math.min(2, c.hinchas / base))) : 0, premios: r0[0] > r0[1] ? PREMIO_V[c.dv] * (r0[4] ? 2 : 1) : 0 };
    const pers = r0[3].filter(i => L.pl[i].h).length; ing.personas = pers * PREMIO_PERSONA[c.dv];
    const gas = { sueldos: planilla(L, c) };
    c.caja += ing.sponsor + ing.entradas + ing.premios + ing.personas - gas.sueldos;
    c.fin = { n, ing, gas, pers };
    c.rojo = c.caja < 0 ? (c.rojo || 0) + 1 : 0;
    if (c.rojo === 2) noticia(L, `⚠️ La caja de ${c.n} está en rojo. Si sigue así ${ROJO_MAX} fechas seguidas, perdés el club.`, c.dt);
    if (c.rojo >= ROJO_MAX) soltarClub(L, D, c, `Perdió ${c.n} por deudas.`);
  });
}

// ===================== equipo titular =====================
// Juegan los que entrenaron ese día. Una persona que no entrenó solo juega si en su puesto no queda nadie más (entra la mejor).
// Fuera de su puesto: un jugador que ocupa un lugar que no es el suyo juega con 5 puntos menos.
const FUERA = 5;
const nivelEn = (L, p, pos) => nivelEf(L, p) - (pos && pos !== p.pos ? FUERA : 0);
// Reparte a los 11 en los lugares de la formación (T): primero cada uno en su puesto (los mejores primero);
// los que sobran ocupan los lugares que quedan, lo más cerca posible de su puesto (un defensor en el medio antes que adelante).
// pref: lugares que eligió el cuerpo técnico a mano (se respetan si hay lugar en esa línea).
function asignar(L, xi, T, pref) {
  const ps = {}, libres = { ...T }, resto = [];
  if (pref) xi.forEach(i => { const q = pref[i]; if (POS.includes(q) && libres[q] > 0) { ps[i] = q; libres[q]-- } });
  const orden = xi.filter(i => !ps[i]).sort((a, b) => nivelEf(L, L.pl[b]) - nivelEf(L, L.pl[a]) || a - b);
  orden.forEach(i => { const p = L.pl[i]; if (libres[p.pos] > 0) { ps[i] = p.pos; libres[p.pos]-- } else resto.push(i) });
  resto.forEach(i => { const k = POS.indexOf(L.pl[i].pos), pos = POS.filter(q => libres[q] > 0).sort((a, b) => (a === 'ARQ') - (b === 'ARQ') || Math.abs(POS.indexOf(a) - k) - Math.abs(POS.indexOf(b) - k))[0] || L.pl[i].pos; ps[i] = pos; if (libres[pos] > 0) libres[pos]-- });
  return ps;
}
const limpiarPref = (xi, ps) => { const o = {}; if (ps && typeof ps === 'object') xi.forEach(i => { if (POS.includes(ps[i])) o[i] = ps[i] }); return o };
const formaDeXi = (L, ps) => { const T = { ARQ: 0, DEF: 0, MED: 0, DEL: 0 }; Object.values(ps).forEach(q => T[q]++); return T };
// La IA pone a los mejores de cada puesto (4-3-3); si el club tiene DT humano, decide él (puede poner a alguien fuera de su puesto).
function alineacion(L, cid) {
  const c = L.clubs[cid], usados = new Set(), xi = [];
  const sanos = c.pl.map(i => L.pl[i]).filter(p => !(p.les > 0) && !(p.sus > 0)); // lesionados y suspendidos (roja) no juegan
  const entreno = p => !p.h || enCondiciones(L, L.hum[p.h]);
  const ok = sanos.filter(entreno), reserva = sanos.filter(p => !entreno(p));
  const orden = (a, b) => nivelEf(L, b) - nivelEf(L, a) || a.id - b.id;
  const tomar = p => { xi.push(p.id); usados.add(p.id) };
  const libre = (lista, f) => lista.filter(p => !usados.has(p.id) && (!f || f(p))).sort(orden)[0];
  const cuenta = pos => xi.filter(i => L.pl[i].pos === pos).length;
  const dtElige = !!(c.dt && c.xi && dtActivo(L, c));
  const T = formDe(c); // 4-3-3, o la formación que eligió el DT
  if (dtElige) { // el DT eligió: se respeta a los que entrenaron (aunque estén fuera de su puesto); si falta alguien, se completa
    c.xi.map(i => L.pl[i]).filter(p => p && p.c === c.id).forEach(p => { if (ok.includes(p) && !usados.has(p.id) && xi.length < 11) tomar(p) });
  } else POS.forEach(pos => ok.filter(p => p.pos === pos).sort(orden).slice(0, T[pos]).forEach(tomar));
  const falta = pos => T[pos] - Object.values(asignar(L, xi, T)).filter(q => q === pos).length;
  POS.forEach(pos => { while (xi.length < 11 && falta(pos) > 0) { const p = libre(ok, x => x.pos === pos) || libre(reserva, x => x.pos === pos); if (!p) break; tomar(p) } });
  while (xi.length < 11) { const p = libre(ok, x => x.pos !== 'ARQ') || libre(reserva, x => x.pos !== 'ARQ') || libre(ok) || libre(reserva); if (!p) break; tomar(p) }
  const banco = ok.concat(reserva).filter(p => !usados.has(p.id)).sort(orden).map(p => p.id);
  return { xi, ps: asignar(L, xi, T, dtElige ? c.xps : null), banco, les: c.pl.filter(i => L.pl[i].les > 0), sin: reserva.map(p => p.id), dt: dtElige ? 1 : 0 };
}
function lineas(L, xi, ps) {
  const m = { ARQ: [], DEF: [], MED: [], DEL: [] }; xi.forEach(i => { const p = L.pl[i], pos = (ps && ps[i]) || p.pos; m[pos].push(nivelEn(L, p, pos) + (pos === p.pos && espTipos(L, p).includes('niv') ? 3 : 0)) });
  const av = a => a.length ? a.reduce((s, x) => s + x, 0) / a.length : 30;
  return { arq: av(m.ARQ), def: av(m.DEF), med: av(m.MED), del: av(m.DEL), n: { DEF: m.DEF.length, MED: m.MED.length, DEL: m.DEL.length } };
}

// ===================== partido =====================
const PESO_GOL = { ARQ: .02, DEF: .8, MED: 2.4, DEL: 5 }, PESO_AS = { ARQ: .1, DEF: 1, MED: 4, DEL: 2.5 };
// El partido se juega en dos tiempos. Entre uno y otro, el cuerpo técnico puede cambiar formación y jugadores.
function iniciar(L, h, a) {
  const A = [alineacion(L, h), alineacion(L, a)];
  return { h, a, g: [0, 0], ev: [], ps: [A[0].ps, A[1].ps], xi: [A[0].xi.slice(), A[1].xi.slice()], tit: [A[0].xi.slice(), A[1].xi.slice()], jug: [A[0].xi.slice(), A[1].xi.slice()], st: { g: {}, as: {}, ata: {}, rem: {} }, les: [], cam: [0, 0] };
}
function mitad(L, m, half, r) {
  if (!m.ps) m.ps = m.xi.map(xi => { const o = {}; xi.forEach(i => o[i] = L.pl[i].pos); return o });
  const R = m.xi.map((xi, s) => lineas(L, xi, m.ps[s])), c0 = (half - 1) * 45 + 1, min = () => c0 + Math.floor(r() * 45);
  // Más delanteros: más ataque; más defensores: más defensa (comparado con el 4-3-3).
  const capi = s => { const cc = L.clubs[s ? m.a : m.h]; return cc.cap != null && m.xi[s].includes(cc.cap) ? .6 : 0 }; // con el capitán en la cancha se juega un poquito mejor
  const att = s => .55 * R[s].del + .45 * R[s].med + (R[s].n.DEL - 3) * 1.2 + (R[s].n.MED - 3) * .5 + capi(s), dfn = s => .5 * R[s].def + .25 * R[s].arq + .25 * R[s].med + (R[s].n.DEF - 4) * 1.2 + (R[s].n.MED - 3) * .5 + capi(s);
  const lam = [cl(1.22 * Math.exp((att(0) - dfn(1)) / 13) * 1.1, .15, 4.5), cl(1.22 * Math.exp((att(1) - dfn(0)) / 13) * .92, .15, 4.5)];
  const tc = [L.clubs[m.h].dt ? TM[L.clubs[m.h].tac || 'equ'] : TM.equ, L.clubs[m.a].dt ? TM[L.clubs[m.a].tac || 'equ'] : TM.equ];
  lam[0] = cl(lam[0] * tc[0][0] * tc[1][1], .15, 4.5) / 2; lam[1] = cl(lam[1] * tc[1][0] * tc[0][1], .15, 4.5) / 2;
  if (half === 2 && m.charla) [0, 1].forEach(s => { const ch = m.charla[s]; if (ch === 'calma') { lam[s] *= .95; lam[1 - s] *= .88 } else if (ch === 'fuego') { lam[s] *= 1.12; lam[1 - s] *= 1.05 } else if (ch === 'exigir') { if (r() < .5) lam[s] *= 1.22; else lam[s] *= .9 } });
  const pos = i => (m.ps[0][i] || m.ps[1][i] || L.pl[i].pos);
  const peso = (xi, W) => xi.map(i => { const p = L.pl[i], et = espTipos(L, p); return W[pos(i)] * (Math.max(1, nivelEn(L, p, pos(i))) / 60) ** 2 * (W === PESO_GOL && et.includes('gol') ? 1.5 : 1) * (W === PESO_AS && et.includes('asis') ? 1.6 : 1) });
  if (!m.exp) m.exp = [{}, {}]; if (!m.ama) m.ama = [{}, {}];
  const enCancha = (s, mm) => m.xi[s].filter(i => !(m.exp[s][i] != null && m.exp[s][i] < mm));
  const arq = (s, mm) => { const c = enCancha(s, mm); return c.find(i => pos(i) === 'ARQ') ?? c[0] ?? m.xi[s][0] }, st = m.st;
  // Tarjetas primero (por minuto): la segunda amarilla es roja y el expulsado no juega más (su equipo queda con uno menos).
  for (let s = 0; s < 2; s++) {
    const mins = [...Array(pois(.85, r))].map(() => min()); if (r() < .012) mins.push(-min());
    mins.sort((a, b) => Math.abs(a) - Math.abs(b)).forEach(x => { const mm = Math.abs(x), c = enCancha(s, mm); if (!c.length) return; let i = pick(c, r);
      if (x > 0 && m.ama[s][i] && r() < .85) { const sin = c.filter(j => !m.ama[s][j]); if (sin.length) i = pick(sin, r) } // la segunda amarilla al mismo jugador es poco común
      if (x < 0 || m.ama[s][i]) { m.ev.push([mm, 'roja', s, i, x < 0 ? 1 : 0]); m.exp[s][i] = mm } else { m.ama[s][i] = mm; m.ev.push([mm, 'ama', s, i]) } });
  }
  for (let s = 0; s < 2; s++) {
    const xi = m.xi[s], g = Math.min(5, pois(lam[s], r));
    for (let k = 0; k < g; k++) {
      const mm = min(), en = enCancha(s, mm), sc = wpick(en, peso(en, PESO_GOL), r); let as = null;
      if (r() < .7) { const o = en.filter(i => i !== sc); as = wpick(o, peso(o, PESO_AS), r) }
      m.ev.push([mm, 'gol', s, sc, as]); m.g[s]++; st.g[sc] = (st.g[sc] || 0) + 1; if (as != null) st.as[as] = (st.as[as] || 0) + 1;
    }
    const miss = pois((lam[s] * 2 * 2.2 + 1.5) / 2, r);
    for (let k = 0; k < miss; k++) {
      const mm = min(), en = enCancha(s, mm), sh = wpick(en, peso(en, PESO_GOL), r), x = r(); st.rem[sh] = (st.rem[sh] || 0) + 1;
      if (x < .45) { const ar = arq(1 - s, mm); m.ev.push([mm, 'ata', s, sh, ar]); st.ata[ar] = (st.ata[ar] || 0) + 1 }
      else m.ev.push([mm, x < .55 ? 'pal' : 'afu', s, sh]);
    }
    // Lesiones (más probables si una persona juega sin energía; el nutricionista y el cuerpo médico las bajan).
    for (const i of xi) {
      const p = L.pl[i], cc = L.clubs[s ? m.a : m.h]; let pr = .006; if (cc.dt && cc.ob && cc.ob.med) pr *= 1 - .2 * cc.ob.med;
      if (p.h) { const hh = L.hum[p.h]; if (hh.en < 30) pr += .03; if (espTipos(L, p).includes('ene')) pr *= .5; if (hh.it.nut) pr *= hh.it.nut === 'n2' ? .4 : .6 }
      if (r() < pr && !m.les.some(x => x[0] === i)) { const mm = c0 + 5 + Math.floor(r() * 38); if (m.exp[s][i] != null && m.exp[s][i] < mm) continue; m.ev.push([mm, 'les', s, i]); m.les.push([i, 2 + Math.floor(r() * 3)]) }
    }
  }
  m.ev.sort((x, y) => x[0] - y[0] || (x[1] === 'gol' ? -1 : 1));
  m.xi = m.xi.map((xi, s) => xi.filter(i => m.exp[s][i] == null)); // los expulsados ya no están en la cancha
}
// Cambios del entretiempo: los que pidió el cuerpo técnico (hasta 5) y, si no, se reemplaza a los lesionados.
function cambiosET(L, m) {
  for (let s = 0; s < 2; s++) {
    const c = L.clubs[s ? m.a : m.h], cur = m.xi[s], lesion = new Set(m.les.map(x => x[0]));
    const exp = (m.exp && m.exp[s]) || {}, max = 11 - Object.keys(exp).length; // con una roja se juega con uno menos
    const puede = p => p && p.c === c.id && !(p.les > 0) && !(p.sus > 0) && !lesion.has(p.id) && exp[p.id] == null && (!p.h || enCondiciones(L, L.hum[p.h]) || cur.includes(p.id));
    let xi = cur.filter(i => !lesion.has(i));
    if (c.dt && c.ht && c.ht.n === L.ult.n) { xi = c.ht.xi.filter(i => puede(L.pl[i])); if (TACS[c.ht.tac]) c.tac = c.ht.tac }
    const ht = c.dt && c.ht && c.ht.n === L.ult.n && FORMS[c.ht.f], T = ht ? { ARQ: 1, DEF: ht[0], MED: ht[1], DEL: ht[2] } : formaDeXi(L, m.ps[s] || {});
    if (!POS.some(q => T[q])) Object.assign(T, FORM);
    const usados = new Set(xi), orden = (a, b) => nivelEf(L, b) - nivelEf(L, a) || a.id - b.id;
    const libre = f => c.pl.map(i => L.pl[i]).filter(p => !usados.has(p.id) && puede(p) && f(p)).sort(orden)[0];
    const falta = pos => T[pos] - Object.values(asignar(L, xi, T)).filter(q => q === pos).length;
    xi = xi.slice(0, max);
    POS.forEach(pos => { while (xi.length < max && falta(pos) > 0) { const p = libre(x => x.pos === pos) || libre(x => x.pos !== 'ARQ'); if (!p) break; xi.push(p.id); usados.add(p.id) } });
    while (xi.length < max) { const p = libre(() => true); if (!p) break; xi.push(p.id); usados.add(p.id) }
    const entran = xi.filter(i => !cur.includes(i)), salen = cur.filter(i => !xi.includes(i));
    entran.forEach((i, k) => m.ev.push([46, 'cam', s, i, salen[k] ?? null]));
    m.cam[s] = entran.length; m.xi[s] = xi; m.ps[s] = asignar(L, xi, T, ht ? c.ht.ps : m.ps[s]); xi.forEach(i => { if (!m.jug[s].includes(i)) m.jug[s].push(i) });
    if (!m.charla) m.charla = [null, null]; if (c.dt && c.ht && c.ht.n === L.ult.n && c.ht.charla) m.charla[s] = c.ht.charla;
    c.ht = null;
  }
}
function calificar(L, m, r) {
  const rat = {}; let fig = null, st = m.st, g = m.g;
  for (let s = 0; s < 2; s++) {
    const res = Math.sign(g[s] - g[1 - s]), avg = m.tit[s].reduce((t, i) => t + nivelEf(L, L.pl[i]), 0) / m.tit[s].length;
    for (const i of m.jug[s]) {
      const p = L.pl[i]; let v = 6 + res * .35 + (st.g[i] || 0) * 1.1 + (st.as[i] || 0) * .6 + (nivelEf(L, p) - avg) / 18 + (r() - .5) * 1.1;
      if (p.pos === 'ARQ') v += (st.ata[i] || 0) * .3 - Math.max(0, g[1 - s] - 1) * .4;
      if (p.pos === 'DEF') v -= Math.max(0, g[1 - s] - 1) * .25;
      if ((st.rem[i] || 0) > 2 && !st.g[i]) v -= .3;
      if (m.exp && m.exp[s][i] != null) v -= 1.5; else if (m.ama && m.ama[s][i]) v -= .2;
      rat[i] = Math.round(cl(v, 3, 10) * 10) / 10;
      if (fig == null || rat[i] > rat[fig]) fig = i;
    }
  }
  m.rat = rat; m.fig = fig; m.gh = g[0]; m.ga = g[1];
}
// Para pruebas y para ponerse al día: un partido entero sin cambios del entretiempo.
function simular(L, h, a, r) { const m = iniciar(L, h, a); mitad(L, m, 1, r); cambiosET(L, m); mitad(L, m, 2, r); calificar(L, m, r); return m }

// Premio por invitar amigos (plata del juego): al jugador en su bolsillo, al DT en la caja del club.
const PREMIO_INVITAR = { jug: 5000, dt: 20000 };
function premioInvitar(L, uid, rol, txt) {
  if (rol === 'jug') { const h = L.hum[uid]; if (!h) return { err: 'No tiene jugador acá.' }; h.plata += PREMIO_INVITAR.jug; noticia(L, `🤝 ${txt} Premio: ${PREMIO_INVITAR.jug}.`, uid); return { ok: 1 } }
  const D = L.dts && L.dts[uid], c = D && D.club != null && L.clubs[D.club]; if (!c) return { err: 'No tiene club acá.' };
  c.caja += PREMIO_INVITAR.dt; noticia(L, `🤝 ${txt} Premio para la caja: ${PREMIO_INVITAR.dt}.`, uid); return { ok: 1 };
}
// ¿Ya cuenta la invitación? El jugador, cuando jugó 3 partidos; el DT, cuando tiene club.
function invitadoListo(L, uid, rol) { if (rol === 'jug') { const h = L.hum[uid]; return !!(h && (h.est.pj || 0) >= 3) } const D = L.dts && L.dts[uid]; return !!(D && D.club != null) }
// Ranking de personas de este país (el servidor junta todos los países para el de Latinoamérica).
function rankingLiga(L) {
  const pos = {}; L.divs.forEach((ids, d) => tabla(L, d).forEach((x, i) => pos[x.id] = { i: i + 1, pts: x.pts }));
  const jug = Object.values(L.hum).filter(h => !h.bot).map(h => { const p = L.pl[h.pid], c = L.clubs[p.c]; return { mar: h.estilo && h.estilo.marco ? 1 : 0, n: h.nombre, co: L.co, c: c.n, dv: c.dv, pos: h.pos, niv: Math.round(nivel(h) * 10) / 10, g: h.est.g || 0, as: h.est.as || 0, fig: h.est.fig || 0, pj: h.est.pj || 0 } });
  const dt = Object.values(L.dts || {}).filter(D => D.rol !== 'ay' && D.club != null && !D.bot).map(D => { const c = L.clubs[D.club]; return { n: D.nombre, co: L.co, c: c.n, dv: c.dv, pos: pos[c.id].i, pts: pos[c.id].pts } });
  return { co: L.co, jug, dt };
}
// Avisos en vivo: cuándo "pasa" cada gol en la transmisión (el partido se calcula al empezar y se muestra minuto a minuto).
// Al jugador le llegan sus goles; al cuerpo técnico, los goles de su club; y a todos, el resultado final.
function avisosEnVivo(L, half) {
  const u = L.ult; if (!u || !u.partidos) return [];
  const out = [], vel = u.vel, cuando = min => min <= 45 ? u.t + (min - 1) * vel : u.t2 + (min - 46) * vel;
  u.partidos.forEach(m => {
    const lados = [m.h, m.a], gente = sd => { const c = L.clubs[lados[sd]]; return (m.xi[sd] || []).map(i => L.pl[i]).filter(p => p && p.h).map(p => ({ uid: p.h, pid: p.id, jug: 1 })).concat(c.dt ? staff(c).map(uid => ({ uid })) : []) };
    const g = [0, 0];
    m.ev.filter(e => e[1] === 'gol').sort((a, b) => a[0] - b[0]).forEach(e => {
      const sd = e[2]; g[sd]++; if ((half === 1) !== (e[0] <= 45)) return;
      const c = L.clubs[lados[sd]], r = L.clubs[lados[1 - sd]], q = L.pl[e[3]], gf = g[sd], gc = g[1 - sd], at = cuando(e[0]);
      gente(sd).forEach(x => { if (x.jug && x.pid !== e[3]) return; out.push({ at, uid: x.uid, txt: x.jug ? `⚽ ¡Gol tuyo! ${c.sh} ${gf}-${gc} ${r.sh} al ${e[0]}'` : `⚽ ¡Gol de ${q.n}! ${c.n} ${gf}-${gc} ${r.n} al ${e[0]}'` }) });
    });
    if (half === 2) [0, 1].forEach(sd => {
      const c = L.clubs[lados[sd]], r = L.clubs[lados[1 - sd]], gf = sd ? m.ga : m.gh, gc = sd ? m.gh : m.ga;
      gente(sd).forEach(x => out.push({ at: u.t2 + 48 * vel, uid: x.uid, txt: `🏁 Final: ${c.n} ${gf}-${gc} ${r.n}. ${gf > gc ? '¡Ganaron!' : gf === gc ? 'Empataron.' : 'Perdieron.'}${x.jug && m.rat && m.rat[x.pid] != null ? ` Tu calificación: ${String(m.rat[x.pid]).replace('.', ',')}.` : ''}` }));
    });
  });
  return out;
}
// ===================== Vida de futbolista: eventos, misiones, prode, prensa, diario, medallas y premios =====================
// Fecha de gala: las fechas 10, 20 y 30 de cada temporada, premios y seguidores al doble.
const evento = k => k && k % 10 === 0 && k < NFECHAS ? { k: 'gala', n: 'Fecha de gala', x: 2 } : null;
// Misiones del día (3): siempre entrenar, y dos más que cambian cada fecha.
const MISIONES = { ent: ['Entrenar', 300], jugar: ['Jugar el partido', 300], gol: ['Hacer un gol', 600], asis: ['Dar una asistencia', 500], ganar: ['Ganar el partido', 400], cal7: ['Calificación de 7 o más', 500], fig: ['Ser la figura', 800], clave: ['Que te salga bien el momento clave', 500] };
const MIS_DEF = { ARQ: ['jugar', 'ganar', 'cal7', 'clave'], DEF: ['jugar', 'ganar', 'cal7', 'clave', 'asis'], MED: ['jugar', 'gol', 'asis', 'ganar', 'cal7', 'fig', 'clave'], DEL: ['gol', 'asis', 'ganar', 'cal7', 'fig', 'clave'] };
function misionesDe(L, h, k) { const r = rng(L.seed, 'mis', L.temp, k, h.uid), pool = MIS_DEF[h.pos].slice(), out = ['ent']; while (out.length < 3 && pool.length) out.push(pool.splice(Math.floor(r() * pool.length), 1)[0]); return out }
function evaluarMisiones(L, h, k, j) {
  const p = L.pl[h.pid], n = L.ult.n, m = j && j[0], s = j && j[1], gf = j ? (s ? m.ga : m.gh) : 0, gc = j ? (s ? m.gh : m.ga) : 0;
  const c = m && (m.clave || []).find(x => x.pid === p.id), mult = [3, 2, 1.3, 1][L.clubs[p.c].dv];
  const ok = { ent: !!(h.hoy && h.hoy.n === n && h.hoy.t === 'e'), jugar: !!j, gol: !!j && (m.st.g[p.id] || 0) > 0, asis: !!j && (m.st.as[p.id] || 0) > 0, ganar: !!j && gf > gc, cal7: !!j && (m.rat[p.id] || 0) >= 7, fig: !!j && m.fig === p.id, clave: !!(c && c.res && c.res.ok && !c.res.auto) };
  const lista = misionesDe(L, h, k).map(t => ({ t, ok: ok[t] ? 1 : 0, p: Math.round(MISIONES[t][1] * mult / 50) * 50 })), pago = lista.filter(x => x.ok).reduce((a, x) => a + x.p, 0);
  h.mis = { k, temp: L.temp, lista }; if (pago) { h.plata += pago; if (h.ultimo) { h.ultimo.premio += pago; h.ultimo.det.push(`misiones ${pago}`) } }
}
// Prode: antes de las 22 h cada persona pronostica los partidos de su división (L = local, E = empate, V = visitante).
const PRODE_PREMIO = 300;
function prodeGuardar(L, uid, d, pr) {
  if (L.medio) return { err: 'La fecha ya empezó: el prode se juega antes de las 22 h.' };
  const k = L.f + 1, n = partidosDe(L, d, k).length, limpio = {}; Object.entries(pr || {}).forEach(([i, v]) => { if (+i >= 0 && +i < n && ['L', 'E', 'V'].includes(v)) limpio[+i] = v });
  if (!Object.keys(limpio).length) return { err: 'Elegí al menos un resultado.' };
  if (!L.prode || L.prode.k !== k) L.prode = { k, por: {} }; L.prode.por[uid] = { d, pr: limpio };
  return { ok: 1, msg: `Prode guardado: ${Object.keys(limpio).length} de ${n} partidos.` };
}
function prodeCerrar(L, k, partidos) {
  if (!L.prode || L.prode.k !== k) { L.prode = null; return }
  L.prodeTab = L.prodeTab && L.prodeTab.temp === L.temp ? L.prodeTab : { temp: L.temp, por: {} };
  Object.entries(L.prode.por).forEach(([uid, e]) => {
    const res = partidosDe(L, e.d, k).map(([hh, aa]) => { const m = partidos.find(x => x.h === hh && x.a === aa); return m ? (m.gh > m.ga ? 'L' : m.gh < m.ga ? 'V' : 'E') : null });
    const tot = Object.keys(e.pr).length, ac = Object.entries(e.pr).filter(([i, v]) => res[i] === v).length, pago = ac * PRODE_PREMIO;
    const h = L.hum[uid], D = L.dts && L.dts[uid], nom = h ? h.nombre : D ? D.nombre : '?';
    if (h) h.plata += pago; else if (D && D.club != null) L.clubs[D.club].caja += pago;
    const t = L.prodeTab.por[uid] || { n: nom, pts: 0, f: 0 }; t.n = nom; t.pts += ac; t.f++; L.prodeTab.por[uid] = t;
    (h || D || {}).prodeUlt = { k, ac, tot, pago };
    noticia(L, `🔮 Prode de la fecha ${k}: acertaste ${ac} de ${tot}${pago ? ` y cobraste ${pago}` : ''}.`, uid);
  });
  L.prode = null;
}
// Prensa: después de un partido importante te hacen una pregunta. Lo que contestás sale en el diario.
const PRENSA_OP = { hum: { n: '🙏 Humilde', f: 50 }, con: { n: '😎 Confiado', f: 100 }, pic: { n: '🔥 Picante', f: 200 } };
const FRASES = {
  bien: { hum: ['Lo importante es el equipo, yo solo aporté mi granito.', 'Hay que seguir trabajando, esto recién empieza.', 'Se lo dedico a mi familia y a los compañeros.'], con: ['Este equipo da para pelear arriba.', 'Sabía que me iba a llegar el momento.', 'Vamos por todo, esto no para acá.'], pic: ['Que sigan hablando: nosotros respondemos en la cancha.', 'Al rival le quedó grande el partido.', 'Algunos se van a tener que comer sus palabras.'] },
  mal: { hum: ['Hay que levantar la cabeza y trabajar.', 'Fue un mal día, pido disculpas a la gente.', 'Nos toca aprender de esto.'], con: ['Fue un accidente: la próxima lo damos vuelta.', 'Este grupo tiene carácter, vamos a volver.', 'Un mal partido no nos define.'], pic: ['Con este arbitraje era imposible.', 'La cancha estaba para cualquier cosa.', 'Ellos no jugaron a nada, tuvieron suerte.'] }
};
function prensaPreguntar(L, h, k, j) {
  const p = L.pl[h.pid], [m, s] = j, gf = s ? m.ga : m.gh, gc = s ? m.gh : m.ga, g = m.st.g[p.id] || 0, riv = L.clubs[s ? m.h : m.a], cla = esClasico(L, m.h, m.a);
  let q = null, tono = 'bien';
  if (cla && gf > gc) q = `Le ganaron el clásico a ${riv.n}. ¿Qué sentiste?`;
  else if (cla && gf < gc) { q = `Perdieron el clásico con ${riv.n}. ¿Qué le decís a la gente?`; tono = 'mal' }
  else if (g >= 2) q = `Metiste ${g} goles contra ${riv.n}. ¿Cómo lo viviste?`;
  else if (m.fig === p.id) q = `Fuiste la figura contra ${riv.n}. ¿Cómo te sentiste?`;
  else if (gc - gf >= 3) { q = `Perdieron ${gf}-${gc} con ${riv.n}. ¿Qué pasó?`; tono = 'mal' }
  else if (h.est.pj === 1) q = '¿Qué se siente debutar como profesional?';
  else if (g === 1 && gf > gc) q = `Tu gol le dio la victoria al equipo. ¿Cómo lo viviste?`;
  h.prensa = q ? { k, q, tono, riv: riv.n } : null;
}
function prensaResponder(L, h, op) {
  const P = h.prensa; if (!P || P.k !== L.f || L.medio) return { err: 'Ahora no te espera la prensa.' };
  if (!PRENSA_OP[op]) return { err: 'Elegí una respuesta.' };
  const lista = FRASES[P.tono][op], frase = lista[Math.floor(rng(L.seed, 'prensa', h.uid, L.total)() * lista.length)], c = L.clubs[L.pl[h.pid].c];
  h.fama = (h.fama || 0) + Math.round(PRENSA_OP[op].f * FAMA_DIV[c.dv]); if (op === 'pic') h.picante = 1;
  diario(L, 'frase', `"${frase.toUpperCase()}"`, `${h.nombre} (${c.n}), después del partido contra ${P.riv}.`);
  h.prensa = null; return { ok: 1, msg: `Tu respuesta salió en el diario: "${frase}"` };
}
function diario(L, tipo, t, sub) { L.diario = (L.diario || []).concat([{ k: L.medio ? L.f + 1 : L.f, temp: L.temp, tipo, t, sub }]).slice(-80) }
// Titulares automáticos de la fecha: batacazos, goleadas, hat-tricks y clásicos.
function titulares(L, k, partidos) {
  L.divs.forEach((ids, d) => {
    const pos = {}; tabla(L, d).forEach((x, i) => pos[x.id] = i + 1);
    partidos.filter(m => m.d === d).forEach(m => {
      const gan = m.gh > m.ga ? m.h : m.ga > m.gh ? m.a : null, per = gan === m.h ? m.a : m.h, dif = Math.abs(m.gh - m.ga), H = L.clubs[m.h], A = L.clubs[m.a];
      if (esClasico(L, m.h, m.a)) diario(L, 'titular', `🔥 CLÁSICO: ${H.sh} ${m.gh}-${m.ga} ${A.sh}`, `${H.n} y ${A.n} en ${DIVS[d]}.`);
      else if (gan != null && pos[gan] >= 15 && pos[per] <= 4) diario(L, 'titular', `¡BATACAZO EN ${DIVS[d].toUpperCase()}!`, `${L.clubs[gan].n} (${pos[gan]}º) le ganó ${Math.max(m.gh, m.ga)}-${Math.min(m.gh, m.ga)} a ${L.clubs[per].n} (${pos[per]}º).`);
      else if (dif >= 4) diario(L, 'titular', `¡GOLEADA DE ${L.clubs[gan].n.toUpperCase()}!`, `${H.n} ${m.gh}-${m.ga} ${A.n} en ${DIVS[d]}.`);
      Object.entries(m.st.g).forEach(([i, g]) => { if (g >= 3) { const p = L.pl[i]; diario(L, 'titular', `${apellidoM(p.n).toUpperCase()}, IMPARABLE`, `${g} goles para ${L.clubs[p.c].n}${p.h ? ' 👤' : ''}.`) } });
    });
  });
}
const apellidoM = n => String(n).trim().split(' ').slice(-1)[0];
// Negociar una oferta de la IA: pedir más sueldo o más temporadas. Si pedís de más, pueden retirarla.
function negociar(L, h, a) {
  const o = h.ofertas.find(x => x.id === a.id); if (!o) return { err: 'Esa oferta ya no está.' }; if (o.dt) return { err: 'Con un DT se negocia por el chat: la oferta la arma él.' };
  if (o.neg) return { err: 'Ya negociaste esta oferta.' }; if (!['s', 'a'].includes(a.pide)) return { err: 'Elegí qué pedir.' };
  o.neg = 1; const pr = cl(.35 + Math.min(.35, (h.fama || 0) / 60000) + (h.it.rep ? .1 : 0), .3, .8), club = o.co ? o.n : L.clubs[o.c].n;
  if (rng(L.seed, 'neg', h.uid, o.id, a.pide)() < pr) { if (a.pide === 's') o.s = Math.round(o.s * 1.2 / 50) * 50; else o.anios = Math.min(3, (o.anios || 1) + 1); return { ok: 1, msg: `✅ ${club} aceptó: ${a.pide === 's' ? `ahora te ofrece ${o.s} por fecha` : `ahora el contrato es por ${o.anios} temporadas`}.` } }
  h.ofertas = h.ofertas.filter(x => x !== o); return { ok: 1, msg: `❌ ${club} no aceptó y retiró la oferta.` };
}
// Premios de Latinoamérica (los arma el servidor con todos los países, o el modo local): Jugador del Año y Botín de Oro.
function temporadaHumanos(L) {
  return Object.values(L.hum).filter(h => !h.bot).map(h => { const p = L.pl[h.pid], c = L.clubs[p.c]; return { uid: h.uid, n: h.nombre, co: L.co, c: c.n, dv: c.dv, pos: h.pos, g: p.g || 0, as: p.as || 0, pj: p.pj || 0, prom: p.pj ? Math.round(p.cal / p.pj * 100) / 100 : 0, fama: h.fama || 0 } });
}
function latamCalc(lista) {
  const ok = x => x.pj >= 15, cand = lista.filter(ok).length ? lista.filter(ok) : lista.filter(x => x.pj >= 5);
  const botin = cand.slice().sort((a, b) => b.g - a.g || a.dv - b.dv || b.prom - a.prom)[0];
  const jug = cand.slice().sort((a, b) => (b.prom + (3 - b.dv) * .6 + b.g * .03) - (a.prom + (3 - a.dv) * .6 + a.g * .03))[0];
  return { botin: botin && botin.g ? botin : null, jugador: jug || null };
}
function premioLatam(L, uid, tipo, temp) {
  const h = L.hum[uid]; if (!h) return { err: 'No está acá.' }; const t = tipo === 'botin' ? 'Botín de Oro de Latinoamérica' : 'Jugador del Año de Latinoamérica';
  (h.premios = h.premios || []).push({ temp, d: -1, t }); h.hist.push({ n: L.total, temp, t: `🏆 ${t} (temporada ${temp}).` }); h.plata += 20000; h.fama = (h.fama || 0) + 5000;
  hito(L, h, 'latam', `¡${t}!`, `Temporada ${temp}`); noticia(L, `🏆 ¡Sos el ${t} de la temporada ${temp}! Premio: 20000 y 5000 seguidores.`, uid); return { ok: 1 };
}
// DT: hitos del club y momentos a pantalla completa.
function hitoDT(L, D, k, t, sub) { D.hitos = (D.hitos || []).concat([{ id: `${k}-${L.temp}-${L.total}-${(D.hitos || []).length}`, k, n: L.medio ? L.total + 1 : L.total, temp: L.temp, t, sub: sub || '' }]).slice(-80) }
const HINCHAS = [30000, 8000, 4000, 2500], CHARLAS = { calma: { n: '😌 Tranquilos, es un partido largo', d: 'más orden atrás' }, fuego: { n: '🔥 ¡Salgan a comérselos!', d: 'más ataque' }, exigir: { n: '😤 Así no, ¡a dejar todo!', d: 'todo o nada' } };
// ===================== Contra amigos, historia de la temporada y estilo =====================
// Un partido suelto entre dos clubes (desafíos y torneo relámpago): no toca la tabla ni los jugadores. Si empatan, penales.
function partidoSuelto(L, h, a, r) {
  const m = iniciar(L, h, a); mitad(L, m, 1, r); mitad(L, m, 2, r); calificar(L, m, r);
  let pen = null; if (m.g[0] === m.g[1]) { const x = [0, 0]; for (let i = 0; i < 5; i++) { if (r() < .75) x[0]++; if (r() < .75) x[1]++ } while (x[0] === x[1]) { if (r() < .75) x[0]++; if (r() < .75) x[1]++ } pen = x }
  const w = m.g[0] > m.g[1] || (pen && pen[0] > pen[1]) ? h : a;
  return { h, a, gh: m.g[0], ga: m.g[1], pen, w, ev: m.ev.filter(e => ['gol', 'ata', 'pal', 'afu', 'ama', 'roja'].includes(e[1])), rat: m.rat, fig: m.fig, jug: m.jug };
}
// Desafío entre DTs del mismo país: se juega en el momento en que el otro acepta.
function desafiar(L, uid, c, cid) {
  const o = L.clubs[+cid]; if (!o || !o.dt || o.id === c.id) return { err: 'Elegí el club de otra persona con DT.' };
  L.desafios = L.desafios || []; if (L.desafios.some(d => d.estado === 'pend' && ((d.a === c.id && d.b === o.id) || (d.a === o.id && d.b === c.id)))) return { err: 'Ya hay un desafío pendiente entre los dos.' };
  if (L.desafios.filter(d => d.a === c.id && d.n === L.total).length >= 3) return { err: 'Hoy ya mandaste 3 desafíos.' };
  const id = `d${L.temp}-${L.total}-${c.id}-${o.id}`; L.desafios.push({ id, a: c.id, b: o.id, de: uid, para: o.dt, estado: 'pend', n: L.total }); L.desafios = L.desafios.slice(-30);
  noticia(L, `⚔️ ${L.dts[uid].nombre} (${c.n}) te desafió a un amistoso. Entrá a Mi club para aceptar.`, o.dt); return { ok: 1, msg: `Desafío enviado a ${o.n}. Se juega cuando acepte.` };
}
function responderDesafio(L, uid, c, id, ok) {
  const d = (L.desafios || []).find(x => x.id === id); if (!d || d.estado !== 'pend') return { err: 'Ese desafío ya no está.' }; if (d.b !== c.id) return { err: 'Ese desafío no es para tu club.' };
  if (!ok) { d.estado = 'no'; noticia(L, `⚔️ ${L.clubs[d.b].n} no aceptó tu desafío.`, d.de); return { ok: 1, msg: 'Rechazaste el desafío.' } }
  const res = partidoSuelto(L, d.a, d.b, rng(L.seed, 'desafio', d.id)); d.estado = 'jugado'; d.res = res;
  const W = L.clubs[res.w], P = L.clubs[res.w === d.a ? d.b : d.a]; W.hinchas = (W.hinchas || HINCHAS[W.dv]) + 500;
  const txt = `${L.clubs[d.a].sh} ${res.gh}-${res.ga} ${L.clubs[d.b].sh}${res.pen ? ` (penales ${res.pen[0]}-${res.pen[1]})` : ''}`;
  if (W.dt) { const D = L.dts[W.dt]; D.duelos = (D.duelos || 0) + 1; hitoDT(L, D, 'duelo', `¡Ganaste el desafío contra ${P.n}!`, `${txt} · +500 hinchas`) }
  [L.clubs[d.a].dt, L.clubs[d.b].dt].forEach(u => u && noticia(L, `⚔️ Desafío: ${txt}. Ganó ${W.n}.`, u)); return { ok: 1, msg: `Desafío jugado: ${txt}. ¡Ganó ${W.n}!` };
}
// Duelo de penales entre jugadores: cada uno patea 5 con el minijuego; gana el que hace más.
function dueloRetar(L, h, para, res) {
  const o = L.hum[para]; if (!o || o.uid === h.uid || o.bot) return { err: 'Elegí a otro jugador.' };
  const r5 = (res || []).slice(0, 5).map(x => x ? 1 : 0); if (r5.length !== 5) return { err: 'Pateá los 5 penales.' };
  L.duelos = L.duelos || []; if (L.duelos.filter(d => d.de === h.uid && d.n === L.total).length >= 3) return { err: 'Hoy ya mandaste 3 duelos.' };
  const id = `p${L.temp}-${L.total}-${h.pid}-${o.pid}`; if (L.duelos.some(d => d.id === id)) return { err: 'Ya le mandaste un duelo hoy.' };
  L.duelos.push({ id, de: h.uid, para, rA: r5, rB: null, estado: 'pend', n: L.total }); L.duelos = L.duelos.slice(-40);
  noticia(L, `🥅 ${h.nombre} te desafió a un duelo de penales: hizo ${r5.reduce((a, b) => a + b, 0)} de 5. ¡Pateá vos!`, para); return { ok: 1, msg: `Duelo enviado: hiciste ${r5.reduce((a, b) => a + b, 0)} de 5.` };
}
function dueloResponder(L, h, id, res) {
  const d = (L.duelos || []).find(x => x.id === id); if (!d || d.estado !== 'pend' || d.para !== h.uid) return { err: 'Ese duelo ya no está.' };
  const r5 = (res || []).slice(0, 5).map(x => x ? 1 : 0); if (r5.length !== 5) return { err: 'Pateá los 5 penales.' };
  d.rB = r5; d.estado = 'jugado'; const a = d.rA.reduce((x, y) => x + y, 0), b = r5.reduce((x, y) => x + y, 0), A = L.hum[d.de];
  d.w = a > b ? d.de : b > a ? h.uid : null; const W = d.w && L.hum[d.w];
  if (W) { W.fama = (W.fama || 0) + 300; W.duelos = (W.duelos || 0) + 1 }
  const txt = `${A ? A.nombre : '?'} ${a} - ${b} ${h.nombre}`; [d.de, h.uid].forEach(u => noticia(L, `🥅 Duelo de penales: ${txt}. ${W ? `¡Ganó ${W.nombre}! (+300 seguidores)` : 'Empate.'}`, u));
  return { ok: 1, msg: `Duelo: ${txt}. ${W ? (W === h ? '¡Ganaste!' : 'Perdiste.') : 'Empate.'}` };
}
// Torneo relámpago de fin de semana: los DTs se anotan en la semana; el sábado a las 22 h se juegan cuartos y semis, y el domingo la final.
const diaART = t => new Date(t - 3 * 36e5).getUTCDay(), PREMIO_TORNEO = [200000, 50000, 40000, 30000];
function torneoAnotar(L, uid, c) {
  if (!L.torneo || L.torneo.estado !== 'ins') L.torneo = { id: `t${L.temp}-${L.total}`, estado: 'ins', ins: [] };
  if (L.torneo.ins.includes(c.id)) return { err: 'Tu club ya está anotado.' }; if (L.torneo.ins.length >= 8) return { err: 'El torneo ya tiene 8 clubes.' };
  L.torneo.ins.push(c.id); return { ok: 1, msg: `¡${c.n} anotado en el torneo relámpago! (${L.torneo.ins.length} de 8)` };
}
function torneoJugar(L, t) {
  const T = L.torneo; if (!T || !t) return; const dia = diaART(t);
  if (T.estado === 'ins' && dia === 6) {
    if (T.ins.length < 4) { T.ins.forEach(cid => { const c = L.clubs[cid]; if (c.dt) noticia(L, `🏆 El torneo relámpago no se jugó: faltaron clubes (hay ${T.ins.length}, se necesitan 4). Queda anotado para el sábado que viene.`, c.dt) }); return }
    const r = rng(L.seed, 'torneo', T.id), ins = T.ins.map(c => [c, r()]).sort((x, y) => x[1] - y[1]).map(x => x[0]); // con menos de 8, los primeros pasan sin jugar
    const ronda = pares => pares.map(([x, y], i) => x == null ? { a: y, b: null, w: y } : y == null ? { a: x, b: null, w: x } : { ...partidoSuelto(L, x, y, rng(L.seed, 'torneo', T.id, T.rondas ? T.rondas.length : 0, i)), a: x, b: y });
    const cuartos = ronda([0, 1, 2, 3].map(i => [ins[i], ins[i + 4] ?? null])).map(p => { delete p.ev; delete p.rat; delete p.jug; return p });
    const semis = ronda([[cuartos[0].w, cuartos[1].w], [cuartos[2].w, cuartos[3].w]]).map(p => { delete p.ev; delete p.rat; delete p.jug; return p });
    T.rondas = [cuartos, semis]; T.estado = 'final';
    T.ins.forEach(cid => { const c = L.clubs[cid]; if (c.dt) noticia(L, `🏆 Torneo relámpago: ${semis.some(p => p.w === cid) ? `¡${c.n} está en la final del domingo!` : `${c.n} quedó afuera.`}`, c.dt) });
  } else if (T.estado === 'final' && dia === 0) {
    const [x, y] = T.rondas[1].map(p => p.w), fin = partidoSuelto(L, x, y, rng(L.seed, 'torneo', T.id, 'final')); delete fin.rat; delete fin.jug;
    T.rondas.push([{ ...fin, a: x, b: y }]); T.estado = 'fin'; T.camp = fin.w; const C = L.clubs[fin.w];
    C.hinchas = (C.hinchas || HINCHAS[C.dv]) + 1500; if (C.dt) { const D = L.dts[C.dt]; C.caja += PREMIO_TORNEO[C.dv]; D.torneos = (D.torneos || 0) + 1; hitoDT(L, D, 'torneo', '¡Campeón del torneo relámpago!', `${C.n} · +1500 hinchas y ${PREMIO_TORNEO[C.dv]} para la caja`) }
    diario(L, 'titular', `🏆 ${C.n.toUpperCase()}, CAMPEÓN DEL TORNEO RELÁMPAGO`, `Le ganó la final ${Math.max(fin.gh, fin.ga)}-${Math.min(fin.gh, fin.ga)}${fin.pen ? ' (por penales)' : ''}.`);
    L.torneoHist = (L.torneoHist || []).concat([{ id: T.id, camp: fin.w, n: L.total }]).slice(-20); L.torneoUlt = T; L.torneo = { id: `t${L.temp}-${L.total + 1}`, estado: 'ins', ins: [] };
  }
}
// Rumores de pases: tres fechas antes de las ofertas, la radio cuenta qué club más grande te sigue.
function rumores(L, k) {
  if (k !== MITAD - 3 && k !== NFECHAS - 3) return;
  Object.values(L.hum).forEach(h => {
    if (h.ult < L.total - 2 || h.bot) return; const p = L.pl[h.pid], mio = L.clubs[p.c], nv = nivelEf(L, p), r = rng(L.seed, 'rumor', L.temp, k, h.uid);
    const pos = {}; L.divs.forEach((ids, d) => tabla(L, d).forEach((x, i) => pos[x.id] = i));
    const cand = L.clubs.filter(c => !c.dt && c.id !== mio.id && (c.dv === mio.dv - 1 || (c.dv === mio.dv && pos[c.id] < pos[mio.id]))).filter(c => { const xi = alineacion(L, c.id).xi.map(i => L.pl[i]).filter(x => x.pos === p.pos && !x.h).sort((a, b) => a.ov - b.ov)[0]; return xi && xi.ov <= nv - 1 });
    if (!cand.length) return; const c = pick(cand, r); h.rumor = { c: c.id, k, temp: L.temp };
    noticia(L, `👀 Rumor: según la radio, ${c.n} (${DIVS[c.dv]}) te está siguiendo. Si seguís así, en la próxima ventana de ofertas te puede llamar.`, h.uid);
  });
}
// Jugador de la fecha del país: la persona con mejor calificación.
function jugadorDeLaFecha(L, k, partidos) {
  let best = null; partidos.forEach(m => m.jug.forEach((xi, s) => xi.forEach(i => { const p = L.pl[i]; if (!p.h) return; const r0 = m.rat[i] || 0, g = m.st.g[i] || 0; if (!best || r0 > best.r || (r0 === best.r && g > best.g)) best = { i, r: r0, g, as: m.st.as[i] || 0 } })));
  if (!best || best.r < 7) { L.jdf = null; return }
  const p = L.pl[best.i], h = L.hum[p.h], c = L.clubs[p.c]; L.jdf = { k, temp: L.temp, uid: h.uid, pid: p.id, n: h.nombre, c: c.n, cid: c.id, dv: c.dv, g: best.g, as: best.as, r: best.r };
  h.jdf = (h.jdf || 0) + 1; h.fama = (h.fama || 0) + Math.round(300 * FAMA_DIV[c.dv]); hito(L, h, 'jdf', '¡Jugador de la fecha!', `${c.n} · calificación ${String(best.r).replace('.', ',')}`);
}
// Tienda de estilo (solo para lucirse: no dan ventaja). Se pagan como los clubes.
const ESTILO = {
  b_oro: { n: 'Botines dorados', e: '👟', usd: 2, ars: 3000, d: 'Se ven en tu jugador y en tu perfil' },
  fes_avion: { n: 'Festejo: el avioncito', e: '✈️', usd: 2, ars: 3000, d: 'Sale en el partido cuando hacés un gol', fes: 1 },
  fes_baile: { n: 'Festejo: el bailecito', e: '🕺', usd: 2, ars: 3000, d: 'Sale en el partido cuando hacés un gol', fes: 1 },
  fes_cora: { n: 'Festejo: corazón a la hinchada', e: '🫶', usd: 2, ars: 3000, d: 'Sale en el partido cuando hacés un gol', fes: 1 },
  marco: { n: 'Marco de campeón', e: '🖼️', usd: 3, ars: 4500, d: 'Borde dorado en tu perfil y en el ranking' },
  ndor: { n: 'Nombre dorado en la Tribuna', e: '✨', usd: 2, ars: 3000, d: 'Tu nombre brilla en el chat' },
  pack: { n: 'Pack completo', e: '🎁', usd: 6, ars: 9000, d: 'Todo lo de arriba' }
};
function darEstilo(L, h, item) {
  if (!ESTILO[item]) return { err: 'Ese artículo no existe.' }; h.estilo = h.estilo || {};
  const items = item === 'pack' ? Object.keys(ESTILO).filter(k => k !== 'pack') : [item]; items.forEach(k => h.estilo[k] = 1);
  if (!h.festejo) h.festejo = items.find(k => ESTILO[k].fes) || null; return { ok: 1, msg: `¡Listo! Ya tenés: ${ESTILO[item].n}.` };
}
const L5 = (v, n) => cl(Math.floor(+v || 0), 0, n - 1), lookOk = (look = {}) => ({ piel: L5(look.piel, 5), pelo: L5(look.pelo, 10), cpelo: L5(look.cpelo, 6), barba: L5(look.barba, 5), acc: L5(look.acc, 4) });
// ===================== Momento clave =====================
// En el primer tiempo, a cada persona que juega le toca (casi siempre) una jugada para decidir ella: atacando (MED y DEL)
// o defendiendo (DEF y ARQ). Se decide mientras se ve el partido; si no decide, elige la máquina antes del segundo tiempo.
const CLAVE_OP = {
  ata: { ang: { n: '🎯 Al ángulo', d: 'difícil · golazo', p: .30, k: 1.6 }, cru: { n: '↘️ Cruzado, abajo', d: 'más seguro', p: .42, k: 1 }, pas: { n: '🤝 Pasarla', d: 'asistencia', p: .38, k: .6 } },
  arq: { izq: { n: '⬅️ Tirarme a la izquierda', d: 'adivinar', p: .5, k: 1.3 }, der: { n: '➡️ Tirarme a la derecha', d: 'adivinar', p: .5, k: 1.3 }, esp: { n: '🧍 Esperar parado', d: 'seguro', p: .45, k: 1 } },
  def: { bar: { n: '🦵 Barrerlo', d: 'arriesgado', p: .6, k: 1.3 }, ant: { n: '⚡ Anticipar', d: 'rápido', p: .5, k: 1.2 }, aco: { n: '🛡️ Acompañarlo', d: 'seguro', p: .55, k: .8 } }
};
const CLAVE_TXT = { ata: '¡Te la filtraron y quedaste mano a mano con el arquero!', arq: '¡Se escapó el delantero rival y queda solo frente a vos!', def: '¡El 9 rival te encara en el área!' };
const claveTipo = p => p.pos === 'ARQ' ? 'arq' : p.pos === 'DEF' ? 'def' : 'ata';
function prepararClaves(L, m, r) {
  m.clave = []; const usados = new Set();
  for (let s = 0; s < 2; s++) m.xi[s].forEach(i => { const p = L.pl[i]; if (!p.h || r() > .85) return;
    let mm = 8 + Math.floor(r() * 33); while (usados.has(mm)) mm++; usados.add(mm);
    if (m.exp && m.exp[s][i] != null && m.exp[s][i] <= mm) return; m.clave.push({ pid: i, s, min: mm, tipo: claveTipo(p), res: null }) });
}
function resolverClave(L, m, c, op, r) {
  const O = CLAVE_OP[c.tipo], auto = !O[op]; if (auto) op = c.tipo === 'ata' ? 'cru' : c.tipo === 'arq' ? 'esp' : 'aco';
  const o = O[op], p = L.pl[c.pid], s = c.s, riv = m.xi[1 - s].map(i => L.pl[i]), prom = riv.length ? riv.reduce((a, x) => a + nivelEf(L, x), 0) / riv.length : 50;
  const dif = (nivelEf(L, p) - prom) / 100, ok = r() < cl(o.p + dif * o.k, .12, .85), st = m.st;
  const mejor = (lista, pos) => lista.filter(x => pos.includes(x.pos)).sort((a, b) => nivelEf(L, b) - nivelEf(L, a))[0] || lista[0];
  const gol = (lado, sc, as) => { m.ev.push([c.min, 'gol', lado, sc, as]); m.g[lado]++; st.g[sc] = (st.g[sc] || 0) + 1; if (as != null) st.as[as] = (st.as[as] || 0) + 1 };
  let txt;
  if (c.tipo === 'ata') {
    const comp = m.xi[s].filter(i => i !== c.pid).map(i => L.pl[i]), arq = (riv.find(x => x.pos === 'ARQ') || riv[0] || {}).id;
    if (op === 'pas') { const q = mejor(comp, ['DEL', 'MED']); if (ok && q) { gol(s, q.id, p.id); txt = `la pasó y ${q.n} la empujó: ¡GOL!` } else { m.ev.push([c.min, 'afu', s, q ? q.id : p.id]); txt = 'la pasó pero se perdió la jugada' } }
    else if (ok) { gol(s, p.id, null); txt = op === 'ang' ? 'la clavó en el ángulo: ¡GOLAZO!' : 'definió cruzado: ¡GOL!' }
    else if (op === 'ang' && r() < .5) { m.ev.push([c.min, r() < .4 ? 'pal' : 'afu', s, p.id]); txt = 'le pegó al ángulo… ¡no entró!' }
    else { m.ev.push([c.min, 'ata', s, p.id, arq]); if (arq != null) st.ata[arq] = (st.ata[arq] || 0) + 1; txt = 'se lo atajó el arquero' }
  } else {
    const rival = mejor(riv, ['DEL', 'MED']);
    if (ok) { if (c.tipo === 'arq') { m.ev.push([c.min, 'ata', 1 - s, rival ? rival.id : p.id, p.id]); st.ata[p.id] = (st.ata[p.id] || 0) + 1; txt = '¡LA ATAJÓ! Salvó a su equipo' } else { m.ev.push([c.min, 'qui', s, p.id, rival ? rival.id : null]); txt = '¡cruce salvador! Le sacó la pelota' } }
    else if (c.tipo === 'def' && op === 'bar' && r() < .5) { const am = m.ama && m.ama[s]; if (am && am[p.id]) { m.ev.push([c.min, 'roja', s, p.id, 0]); m.exp[s][p.id] = c.min; m.xi[s] = m.xi[s].filter(i => i !== p.id); txt = 'llegó tarde: ¡segunda amarilla y roja!' } else { if (am) am[p.id] = c.min; m.ev.push([c.min, 'ama', s, p.id]); txt = 'llegó tarde: amarilla, pero no pasó nada' } }
    else if (rival) { gol(1 - s, rival.id, null); txt = c.tipo === 'arq' ? 'no llegó: gol del rival' : 'lo pasó y fue gol del rival' }
    else txt = 'la jugada se perdió';
  }
  c.res = { op, ok: ok ? 1 : 0, auto: auto ? 1 : 0, txt };
  m.ev.push([c.min, 'clv', s, p.id, ok ? 1 : 0, op]);
  m.ev.sort((x, y) => x[0] - y[0] || (x[1] === 'clv' ? -1 : y[1] === 'clv' ? 1 : x[1] === 'gol' ? -1 : 1));
  return c.res;
}
// La persona decide su momento clave (se puede mientras se juega el primer tiempo).
function claveJugador(L, h, op) {
  if (!L.medio || !L.ult) return { err: 'No hay ningún partido en juego.' };
  const m = L.ult.partidos.find(x => (x.clave || []).some(c => c.pid === h.pid)); const c = m && m.clave.find(x => x.pid === h.pid);
  if (!c) return { err: 'Hoy no tuviste momento clave.' }; if (c.res) return { err: 'Esa jugada ya se decidió.' };
  if (!CLAVE_OP[c.tipo][op]) return { err: 'Elegí una opción.' };
  const r = resolverClave(L, m, c, op, rng(L.seed, 'clv', L.temp, L.ult.k, m.d, m.i, h.uid, op)); return { ok: 1, msg: `Momento clave: ${r.txt}` };
}
// ===================== Camino a la cima: sueño, fama, sponsors e hitos =====================
const SUENOS = { primera: { n: 'Jugar en Primera', e: '🏟️' }, selec: { n: 'Ir a la Selección', e: '🌎' }, botin: { n: 'Ser el goleador de la temporada', e: '👟' }, idolo: { n: 'Ser ídolo de mi club', e: '🏆' } };
const FAMA_NIV = [[0, 'Promesa'], [1500, 'Conocido en el barrio'], [6000, 'Figura del ascenso'], [20000, 'Figura nacional'], [60000, 'Estrella'], [150000, 'Leyenda']];
const famaNivel = f => { let i = 0; FAMA_NIV.forEach(([m], k) => { if ((f || 0) >= m) i = k }); return i };
// Sponsors personales (inventados): se activan solos con la fama y pagan por fecha (plata del juego). Algunos, solo si jugaste.
const SPONSORS = [
  { id: 's1', n: 'Pibe Veloz Botines', lg: 'PV', col: '#ffd23f', min: 1500, p: 300 },
  { id: 's2', n: 'Agua Zonda', lg: 'AZ', col: '#6cb8ff', min: 4000, p: 500, jugar: 1 },
  { id: 's3', n: 'Potrero Ropa Deportiva', lg: 'PR', col: '#6fdc95', min: 12000, p: 1200 },
  { id: 's4', n: 'Bebida Arrebato', lg: 'BA', col: '#ff6b5e', min: 30000, p: 3000, jugar: 1 },
  { id: 's5', n: 'Celulares Cóndor', lg: 'CC', col: '#c9a0ff', min: 80000, p: 8000 }
];
const FAMA_DIV = [4, 2, 1.3, 1], IDOLO_PJ = 80;
// Los momentos que se festejan a pantalla completa (los demás van solo a "Mi historia").
const MOMENTOS = ['jdf', 'latam', 'capitan', 'botin', 'debut', 'gol1', 'hat', 'goles', 'primera', 'asc', 'camp', 'selec', 'exterior', 'firma', 'idolo', 'sueno', 'fama'];
const UNICOS = ['debut', 'gol1', 'primera', 'idolo'];
function hito(L, h, k, t, sub, oculto) {
  h.hitos = h.hitos || []; if (UNICOS.includes(k) && h.hitos.some(x => x.k === k)) return;
  const n = L.medio ? L.total + 1 : L.total; // durante el cierre de la fecha todavía no se sumó
  h.hitos.push({ id: `${k}-${L.temp}-${n}-${h.hitos.length}`, k, n, temp: L.temp, t, sub: sub || '', o: oculto ? 1 : 0 });
  if (h.hitos.length > 120) h.hitos = h.hitos.slice(-120);
  // ¿Se cumplió el sueño?
  const sue = { primera: 'primera', selec: 'selec', botin: 'botin', idolo: 'idolo' }[h.sueno];
  if (sue === k) { const S0 = SUENOS[h.sueno]; h.suenos = (h.suenos || []).concat(h.sueno); h.sueno = null; h.hitos.push({ id: `sueno-${L.temp}-${L.total}-${h.hitos.length}`, k: 'sueno', n: L.total, temp: L.temp, t: `¡Cumpliste tu sueño: ${S0.n.toLowerCase()}!`, sub: 'Elegí tu próximo sueño en Mi jugador.' }); noticia(L, `🌟 ¡Cumpliste tu sueño: ${S0.n.toLowerCase()}! Elegí el próximo.`, h.uid) }
}
// Después de cada fecha: fama, sponsors e hitos de la persona (j = [partido, lado] si jugó).
function carrera(L, h, j, ev) {
  const p = L.pl[h.pid], c = L.clubs[p.c], antes = h.fama || 0; let f = 0;
  if (j) {
    const [m, s] = j, gf = s ? m.ga : m.gh, gc = s ? m.gh : m.ga, g = m.st.g[p.id] || 0, as = m.st.as[p.id] || 0, rival = L.clubs[s ? m.h : m.a];
    f = (20 + g * 100 + as * 50 + (m.fig === p.id ? 200 : 0) + (gf > gc ? 30 : 0) + (gf > gc && esClasico(L, m.h, m.a) ? 120 : 0)) * (ev ? ev.x : 1);
    if (h.picante) { if (gf < gc) { f -= 300; noticia(L, '🔥 Perdieron y la hinchada rival te recordó tus declaraciones picantes.', h.uid) } h.picante = 0 }
    if (p.pos === 'ARQ' && gc === 0 && m.tit[s].includes(p.id)) h.vallas = (h.vallas || 0) + 1;
    if (m.tit[s].includes(p.id)) h.titu = (h.titu || 0) + 1;
    if (h.est.pj === 1) hito(L, h, 'debut', `Debut profesional en ${DIVS[c.dv]}`, `${c.n} vs ${rival.n}`);
    if (g && h.est.g === g) hito(L, h, 'gol1', '¡Tu primer gol!', `${c.n} ${gf}-${gc} ${rival.n}`);
    if (g >= 3) hito(L, h, 'hat', `¡Hat-trick! ${g} goles en un partido`, `${c.n} ${gf}-${gc} ${rival.n}`);
    [50, 100, 200, 300].forEach(x => { if (h.est.g >= x && h.est.g - g < x) hito(L, h, 'goles', `Gol número ${x}`, `${c.n} vs ${rival.n}`) });
    if (c.dv === 0) hito(L, h, 'primera', '¡Tu primer partido en Primera!', `${c.n} vs ${rival.n}`);
    if (!h.enClub || h.enClub.c !== c.id) h.enClub = { c: c.id, pj: 0 }; h.enClub.pj++;
    if (h.enClub.pj === IDOLO_PJ) hito(L, h, 'idolo', `Ídolo de ${c.n}`, `${IDOLO_PJ} partidos con la camiseta`);
  } else f = -Math.round(antes * .01);
  h.fama = Math.max(0, antes + Math.round(f * FAMA_DIV[c.dv]));
  const na = famaNivel(antes), nn = famaNivel(h.fama); if (nn > na) hito(L, h, 'fama', `Ahora sos: ${FAMA_NIV[nn][1]}`, `${h.fama.toLocaleString('es-AR')} seguidores`);
  // Sponsors: pagan por fecha y se avisa cuando se suma uno nuevo.
  let pago = 0; SPONSORS.forEach(sp => { if (h.fama < sp.min) return; if (antes < sp.min) noticia(L, `🤝 Nuevo sponsor: ${sp.n} te paga ${sp.p} por fecha${sp.jugar ? ' (cuando jugás)' : ''}.`, h.uid); if (!sp.jugar || j) pago += sp.p });
  if (pago) { h.plata += pago; if (h.ultimo) { h.ultimo.premio += pago; h.ultimo.det.push(`sponsors ${pago}`) } }
}
// Amistoso de práctica: un partido entero contra un club de la misma división, sin tocar la liga (no cuenta para nada).
// Las personas del club juegan siempre (aunque no hayan entrenado), así ven cómo es un partido.
function amistoso(L, cid, n) {
  const c = L.clubs[cid], r = rng(L.seed, 'amistoso', cid, n), a = pick(L.divs[c.dv].filter(id => id !== cid), r), m = iniciar(L, cid, a);
  c.pl.map(i => L.pl[i]).filter(p => p.h && !(p.les > 0) && !m.xi[0].includes(p.id)).forEach(p => {
    const q = m.xi[0].filter(i => !L.pl[i].h && L.pl[i].pos === p.pos).sort((x, y) => L.pl[x].ov - L.pl[y].ov)[0]; if (q == null) return;
    ['xi', 'tit', 'jug'].forEach(k => { const j = m[k][0].indexOf(q); if (j >= 0) m[k][0][j] = p.id }); m.ps[0][p.id] = m.ps[0][q] || p.pos; delete m.ps[0][q];
  });
  mitad(L, m, 1, r); prepararClaves(L, m, r); m.clave = m.clave.filter(c => c.s === 0); mitad(L, m, 2, r); calificar(L, m, r); return m;
}
// Calendario todos contra todos (ida y vuelta).
function fixture(n) {
  const R = [], t = [...Array(n).keys()];
  for (let k = 0; k < n - 1; k++) { const m = []; for (let i = 0; i < n / 2; i++) { const a = t[i], b = t[n - 1 - i]; m.push((k + i) % 2 ? [b, a] : [a, b]) } R.push(m); t.splice(1, 0, t.pop()) }
  return R.concat(R.map(m => m.map(([a, b]) => [b, a])));
}
const FX = fixture(NCLUB);
function partidosDe(L, d, k) { const ids = L.divs[d]; return (FX[k - 1] || []).map(([a, b]) => [ids[a], ids[b]]) }

function tabla(L, d, sin) {
  const T = {}; L.divs[d].forEach(id => T[id] = { id, pj: 0, g: 0, e: 0, p: 0, gf: 0, gc: 0, pts: 0 });
  for (const [k, h, a, gh, ga] of L.res[d]) {
    if (sin && k === sin) continue; const H = T[h], A = T[a]; if (!H || !A) continue;
    H.pj++; A.pj++; H.gf += gh; H.gc += ga; A.gf += ga; A.gc += gh;
    if (gh > ga) { H.g++; A.p++; H.pts += 3 } else if (gh < ga) { A.g++; H.p++; A.pts += 3 } else { H.e++; A.e++; H.pts++; A.pts++ }
  }
  return Object.values(T).sort((x, y) => y.pts - x.pts || (y.gf - y.gc) - (x.gf - x.gc) || y.gf - x.gf || x.id - y.id);
}

// ===================== jugar una fecha =====================
// Primer tiempo. t: hora de inicio (ms); vel: milisegundos por minuto de juego; t2: hora del segundo tiempo.
// Entre t y t2 está el entretiempo: el cuerpo técnico puede mandar cambios (acción 'entretiempo').
function jugarFecha(L, t, vel, t2) {
  if (L.medio) segundoTiempo(L);
  rivales(L); if (!L.copa) iniciarCopa(L);
  const k = L.f + 1, n = proxima(L);
  L.pl.forEach(p => { if (p.les > 0) p.les--; if (p.sus > 0) p.sus-- });
  const partidos = [];
  for (let d = 0; d < DIVS.length; d++) partidosDe(L, d, k).forEach(([h, a], i) => {
    const m = iniciar(L, h, a); m.d = d; m.i = i; mitad(L, m, 1, rng(L.seed, 'm', L.temp, k, d, i, 1)); prepararClaves(L, m, rng(L.seed, 'clave', L.temp, k, d, i)); partidos.push(m);
  });
  torneoJugar(L, t);
  L.medio = 1;
  L.ult = { n, temp: L.temp, k, t: t || 0, vel: vel || 6000, t2: t2 || (t || 0) + 10 * 60000, ht: 1, partidos };
  return L.ult;
}
// Segundo tiempo y cierre de la fecha: tabla, sueldos, premios, lesiones, economía de los clubes.
function segundoTiempo(L) {
  if (!L.medio) return null;
  const u = L.ult, k = u.k, n = u.n, partidos = u.partidos;
  // Momentos clave que nadie decidió: decide la máquina (antes del segundo tiempo).
  partidos.forEach(m => (m.clave || []).forEach((c, j) => { if (!c.res) resolverClave(L, m, c, 'auto', rng(L.seed, 'clv', L.temp, k, m.d, m.i, j)) }));
  partidos.forEach(m => { cambiosET(L, m); const r = rng(L.seed, 'm', L.temp, k, m.d, m.i, 2); mitad(L, m, 2, r); calificar(L, m, r) });
  partidos.forEach(m => {
    L.res[m.d].push([k, m.h, m.a, m.gh, m.ga]);
    m.ev.forEach(e => { if (e[1] === 'gol') { L.pl[e[3]].g++; if (e[4] != null) L.pl[e[4]].as++ } });
    m.les.forEach(([i, f]) => L.pl[i].les = f);
    m.ev.forEach(e => { if (e[1] === 'roja') { const p = L.pl[e[3]]; p.sus = 2; if (p.h) noticia(L, `🟥 Te expulsaron en la fecha ${k}: te perdés la próxima fecha.`, p.h) } }); // se descuenta al empezar la fecha que viene
  });
  // Partidos y calificaciones de todos (para el equipo ideal y los premios de la temporada).
  partidos.forEach(m => m.jug.forEach(xi => xi.forEach(i => { const p = L.pl[i]; p.pj = (p.pj || 0) + 1; p.cal = r2((p.cal || 0) + (m.rat[i] || 6)) })));
  // Equipo ideal de la fecha en cada división: los mejores calificados de cada puesto (4-3-3).
  const idealFecha = L.divs.map((_, d) => { const cand = []; partidos.filter(m => m.d === d).forEach(m => m.jug.forEach(xi => xi.forEach(i => cand.push({ i, v: m.rat[i] || 0 })))); return armarIdeal(L, cand) });
  // Entrenamiento en equipo: si entrenaron 5 o más personas del club, cada una suma un 10% más de lo que entrenó.
  const porClub = {}; Object.values(L.hum).forEach(h => { if (h.hoy && h.hoy.n === n && h.hoy.t === 'e') (porClub[L.pl[h.pid].c] = porClub[L.pl[h.pid].c] || []).push(h) });
  Object.values(porClub).forEach(hs => { if (hs.length < EQUIPO_MIN) return; hs.forEach(h => { const b = r2(h.hoy.g * EQUIPO_BONUS); h.atr[h.hoy.a] = r2(Math.min(99, h.atr[h.hoy.a] + b)); sync(L, h); noticia(L, `💪 Entrenamiento en equipo: hoy entrenaron ${hs.length} personas de tu club y sumaste +${String(b).replace('.', ',')} extra.`, h.uid) }) });
  // Personas: partido, sueldo, premios, gastos y energía.
  const jugados = {}; partidos.forEach(m => m.jug.forEach((xi, s) => xi.forEach(i => jugados[i] = [m, s])));
  Object.values(L.hum).forEach(h => {
    const p = L.pl[h.pid], j = jugados[p.id]; let premio = 0; const det = [];
    if (j) {
      const [m, s] = j, gf = s ? m.ga : m.gh, gc = s ? m.gh : m.ga, g = m.st.g[p.id] || 0, as = m.st.as[p.id] || 0;
      h.est.pj++; h.est.g += g; h.est.as += as; h.est.cal += m.rat[p.id];
      if (g) { premio += g * Math.round(h.sueldo * .2); det.push(`${g} gol${g > 1 ? 'es' : ''}`) }
      if (as) { premio += as * Math.round(h.sueldo * .1); det.push(`${as} asistencia${as > 1 ? 's' : ''}`) }
      const cla = esClasico(L, m.h, m.a);
      if (gf > gc) { premio += Math.round(h.sueldo * .25 * (cla ? 2 : 1)); det.push(cla ? '¡clásico ganado!' : 'victoria'); if (cla) h.clasicos = (h.clasicos || 0) + 1 }
      if (m.fig === p.id) { premio += Math.round(h.sueldo * .3); h.est.fig++; det.push('figura') }
      h.en = Math.max(0, h.en - Math.round((h.it.nut === 'n2' ? 4 : h.it.nut === 'n1' ? 6 : 8) * (espTipos(L, p).includes('ene') ? .5 : 1)));
      // Jugar también enseña un poquito.
      Object.keys(h.atr).forEach(a => { h.atr[a] = r2(Math.min(99, h.atr[a] + .06 * ((99 - h.atr[a]) / 54))) });
    }
    h.plata += h.sueldo + premio;
    let gastos = 0;
    ['ent', 'nut', 'rep', 'cm'].forEach(cat => { const id = h.it[cat]; if (!id) return; const it = TX[id]; if (h.plata >= it.p) { h.plata -= it.p; gastos += it.p; if (it.fa) h.fama = (h.fama || 0) + it.fa } else { delete h.it[cat]; noticia(L, `No te alcanzó la plata y se canceló: ${it.n}.`, h.uid) } });
    h.en = Math.min(100, h.en + 15);
    h.ultimo = { n, jugo: !!j, premio, det, gastos, sueldo: h.sueldo, les: p.les > 0 };
    const ev = evento(k); if (ev && premio) { h.plata += premio * (ev.x - 1); h.ultimo.premio += premio * (ev.x - 1); h.ultimo.det.push('¡fecha de gala!') }
    carrera(L, h, j, ev); evaluarMisiones(L, h, k, j); if (j) prensaPreguntar(L, h, k, j); else h.prensa = null;
    // Malas rachas: tres fechas sin jugar (sano y entrenado) y el representante busca clubes donde ser titular.
    if (!j && !(p.les > 0) && enCondiciones(L, h)) h.sinJugar = (h.sinJugar || 0) + 1; else h.sinJugar = 0;
    if (h.sinJugar === 3) { noticia(L, `🤵 ${h.it.rep ? 'Tu representante' : 'Un representante'}: "Hace 3 fechas que no jugás. Te busqué clubes donde serías titular."`, h.uid); ofertas(L, 'banco', x => x === h) }
    // Novedad con cómo jugó (o por qué no jugó).
    const mm = j ? j[0] : partidos.find(x => x.h === p.c || x.a === p.c);
    if (mm) {
      const s = j ? j[1] : (mm.h === p.c ? 0 : 1), gf = s ? mm.ga : mm.gh, gc = s ? mm.gh : mm.ga, rival = L.clubs[s ? mm.h : mm.a];
      let como;
      if (j) {
        const t = mm.tit[s].includes(p.id), f = mm.xi[s].includes(p.id), g = mm.st.g[p.id] || 0, as = mm.st.as[p.id] || 0, q = mm.ps && mm.ps[s] && mm.ps[s][p.id];
        como = (t && f ? 'Jugaste los 90 minutos' : t ? 'Jugaste el primer tiempo' : 'Entraste en el segundo tiempo') + (q && q !== p.pos ? ` (fuera de tu puesto, de ${POSN[q].toLowerCase()})` : '') + ` · calificación ${String(mm.rat[p.id]).replace('.', ',')}` + (g ? ` · ${g} gol${g > 1 ? 'es' : ''}` : '') + (as ? ` · ${as} asistencia${as > 1 ? 's' : ''}` : '') + (mm.fig === p.id ? ' · ⭐ figura' : '');
      } else como = p.les > 0 && !mm.les.some(x => x[0] === p.id) ? 'No jugaste: estabas lesionado' : !enCondiciones(L, h) ? 'No jugaste: ese día no entrenaste' : 'Fuiste suplente y no entraste';
      noticia(L, `${esClasico(L, mm.h, mm.a) ? '🔥 CLÁSICO · ' : ''}Fecha ${k}: ${gf > gc ? 'ganaron' : gf < gc ? 'perdieron' : 'empataron'} ${gf} a ${gc} contra ${rival.n}. ${como}.`, h.uid);
    }
    if (j && j[0].les.some(([i]) => i === p.id)) noticia(L, `Te lesionaste: te perdés ${p.les - 1} fecha${p.les - 1 > 1 ? 's' : ''}. El kinesiólogo te puede recuperar antes.`, h.uid);
    h.ofertas = h.ofertas.filter(o => o.hasta >= n + 1);
    // Objetivos de la temporada.
    if (h.obj && h.obj.temp === L.temp) h.obj.lista.forEach(o => { if (!o.ok && (h.est[o.t] || 0) >= o.meta) { o.ok = 1; h.plata += h.obj.premio; noticia(L, `🎯 Cumpliste el objetivo "${OBJ_TXT[o.t](o.meta)}": cobraste ${h.obj.premio}.`, h.uid) } });
    // Protección: si un DT deja en el banco a una persona que entrenó varias fechas seguidas, se puede ir gratis.
    const club = L.clubs[p.c];
    if (club.dt && enCondiciones(L, h) && !j && !(p.les > 0)) h.banco = (h.banco || 0) + 1; else h.banco = 0;
    if (h.banco >= BANCO_MAX && !h.libre) { h.libre = 1; noticia(L, `Estuviste ${BANCO_MAX} fechas seguidas en el banco: si querés, te podés ir gratis a otro club.`, h.uid) }
    sync(L, h);
  });
  economia(L, partidos.map(m => ({ h: m.h, a: m.a, gh: m.gh, ga: m.ga, xi: m.tit, clasico: esClasico(L, m.h, m.a) })), n);
  L.ult = { n, temp: L.temp, k, t: u.t, vel: u.vel, t2: u.t2, partidos: partidos.map(m => ({ d: m.d, h: m.h, a: m.a, cla: esClasico(L, m.h, m.a) ? 1 : 0, gh: m.gh, ga: m.ga, ev: m.ev, xi: m.jug, tit: m.tit, en: m.xi, ps: m.ps, rat: m.rat, fig: m.fig })), ideal: idealFecha };
  L.medio = 0; L.f = k; L.total = n;
  prodeCerrar(L, k, partidos); titulares(L, k, partidos); jugadorDeLaFecha(L, k, partidos); rumores(L, k);
  if (k === MITAD) ofertas(L, 'mitad');
  if (k === 10 || k === 29) ofertas(L, 'rep', h => h.it.rep);
  if (k === NFECHAS) finTemporada(L);
  return L.ult;
}
const jugarFechaCompleta = (L, t, vel, t2) => { jugarFecha(L, t, vel, t2); return segundoTiempo(L) };

// ===================== ofertas de otros clubes =====================
// Ofertas para las personas que juegan: de clubes de la IA donde serías titular (tu nivel supera al peor
// titular de tu puesto). Hay de todo: un club más grande, uno parecido, uno más chico (para jugar seguro)
// y, si hay, uno de otro país (L._ext: resumen de los otros países, lo pone el servidor o el modo local).
const OFERTAS_K = [10, MITAD, 29, NFECHAS];
function ofertas(L, cuando, filtro) {
  const pos = {}; L.divs.forEach((ids, d) => tabla(L, d).forEach((x, i) => pos[x.id] = i));
  Object.values(L.hum).forEach(h => {
    if (h.ult < L.total - 2) return; // solo para los que están jugando
    if (filtro && !filtro(h)) return;
    const rep = !!h.it.rep, cupo = rep ? 4 : 3; // con representante: una oferta más y sueldos un 15% más altos
    const p = L.pl[h.pid], mio = L.clubs[p.c], nv = nivelEf(L, p), r = rng(L.seed, 'of', L.temp, L.total, h.uid);
    const tipo = (dv, ps) => dv < mio.dv || (dv === mio.dv && ps < pos[mio.id]) ? 'arriba' : dv > mio.dv || ps > pos[mio.id] + 5 ? 'abajo' : 'igual';
    const locales = L.clubs.filter(c => !c.dt && c.id !== mio.id && Math.abs(c.dv - mio.dv) <= 1).map(c => {
      const xi = alineacion(L, c.id).xi.map(i => L.pl[i]).filter(x => x.pos === p.pos && !x.h);
      const peor = xi.sort((a, b) => a.ov - b.ov)[0]; if (!peor || peor.ov > nv - 1.5) return null;
      const t = tipo(c.dv, pos[c.id]);
      return { c: c.id, dv: c.dv, t, sc: (t === 'abajo' ? -c.dv * 100 - pos[c.id] : -c.dv * 100 + (NCLUB - pos[c.id])) + humanosEn(L, c.id) * 60 + r() };
    }).filter(Boolean).sort((a, b) => b.sc - a.sc);
    const ext = (L._ext || []).filter(S => S && S.co !== L.co).flatMap(S => S.clubs.filter(k => !k.dt && Math.abs(k.dv - mio.dv) <= 1 && k.peor[p.pos] != null && k.peor[p.pos] <= nv - 1.5)
      .map(k => ({ co: S.co, c: k.id, n: k.n, sh: k.sh, dv: k.dv, t: k.dv < mio.dv ? 'arriba' : k.dv > mio.dv ? 'abajo' : 'igual', sc: -k.dv * 100 + (NCLUB - k.pos) + r() * 40 }))).sort((a, b) => b.sc - a.sc);
    const elegidos = [], usar = x => { if (x && elegidos.length < cupo && !elegidos.includes(x)) elegidos.push(x) };
    usar(locales.find(x => x.t === 'arriba')); usar(ext[0]); usar(locales.find(x => x.t === 'abajo')); usar(locales.find(x => x.t === 'igual'));
    locales.forEach(usar);
    h.ofertas = h.ofertas.filter(o => o.dt).concat(elegidos.map((x, i) => {
      const o = { id: `${L.temp}-${L.total}-${i}`, c: x.c, t: x.t, s: Math.max(h.sueldo, Math.round(salario(L, x.dv, nv) * (1 + r() * .2) * (rep ? 1.15 : 1) / 50) * 50), hasta: L.total + 3 };
      if (x.co) Object.assign(o, { co: x.co, n: x.n, sh: x.sh, dv: x.dv });
      return o;
    }));
    const n = h.ofertas.length, afuera = elegidos.some(x => x.co);
    if (n) noticia(L, `${cuando === 'rep' ? 'Tu representante te consiguió ofertas. ' : ''}Tenés ${n} oferta${n > 1 ? 's' : ''} de otros clubes${afuera ? ' (¡una del exterior!)' : ''}. Tenés 3 días para decidir.`, h.uid);
  });
}
// Resumen de este país para las ofertas del exterior: de cada club, la división, el puesto en la tabla y el peor titular de cada puesto.
function resumenMercado(L) {
  const pos = {}; L.divs.forEach((ids, d) => tabla(L, d).forEach((x, i) => pos[x.id] = i));
  return { co: L.co, total: L.total, clubs: L.clubs.map(c => {
    const xi = alineacion(L, c.id).xi.map(i => L.pl[i]).filter(x => !x.h), peor = {};
    POS.forEach(q => { const v = xi.filter(x => x.pos === q).map(x => x.ov); if (v.length) peor[q] = Math.round(Math.min(...v) * 10) / 10 });
    return { id: c.id, n: c.n, sh: c.sh, dv: c.dv, dt: c.dt ? 1 : 0, pos: pos[c.id], peor };
  }) };
}
// Pase al exterior, en dos pasos (cada país es una liga aparte): salirPais en el país de origen y llegarPais en el de destino.
function salirPais(L, uid, oid) {
  const h = L.hum[uid]; if (!h) return { err: 'No tenés jugador en este país.' };
  if (L.medio) return { err: 'Esperá a que termine el partido para firmar.' };
  const o = h.ofertas.find(x => x.id === oid && x.co); if (!o) return { err: 'Esa oferta ya no está.' };
  if (o.hasta < proxima(L)) return { err: 'La oferta se venció.' };
  const p = L.pl[h.pid], vieja = L.clubs[p.c], cla = vieja.dt && contratoVigente(L, h) && !h.libre ? clausula(h) : 0;
  if (cla) vieja.caja += cla; // la cláusula la paga el club de afuera
  vieja.pl = vieja.pl.filter(i => i !== p.id); if (vieja.xi) vieja.xi = vieja.xi.filter(i => i !== p.id);
  if (!vieja.dt) reemplazoIA(L, vieja, p.pos);
  p.c = -2; p.h = null; delete L.hum[uid]; // se fue del país: ya no juega acá
  noticia(L, `Pase al exterior: ${h.nombre} deja ${vieja.n} y se va a ${o.n} (${PX[o.co].f} ${PX[o.co].n}).`);
  if (vieja.dt) noticia(L, `${h.nombre} se fue al exterior${cla ? ` (la caja cobró la cláusula de ${cla})` : ''}.`, vieja.dt);
  return { ok: 1, pack: { h, ov: p.ov, les: p.les || 0, de: vieja.n, dco: L.co, vc: vieja.id, cla }, o };
}
function puedeLlegar(L, uid, o) {
  const c = L.clubs[o.c]; if (!c) return { err: 'Ese club no existe.' };
  if (L.hum[uid]) return { err: 'Ya tenés un jugador en ese país.' };
  if (c.dt) return { err: `${c.n} ahora tiene DT: la oferta ya no vale.` };
  if (L.medio) return { err: 'Esperá a que termine el partido para firmar.' };
  return { ok: 1 };
}
function llegarPais(L, pack, o, vuelve) {
  const h = pack.h, c = L.clubs[o.c];
  if (!vuelve) { const v = puedeLlegar(L, h.uid, o); if (v.err) return v }
  const p = { id: L.pl.length, n: h.nombre, pos: h.pos, ov: pack.ov, c: c.id, les: pack.les, g: 0, as: 0, h: h.uid };
  L.pl.push(p); h.pid = p.id;
  if (!c.dt) { const ai = c.pl.map(i => L.pl[i]).filter(x => !x.h && x.pos === p.pos).sort((a, b) => a.ov - b.ov || a.id - b.id)[0]; if (ai) { c.pl = c.pl.filter(i => i !== ai.id); ai.c = -1 } }
  c.pl.push(p.id); L.hum[h.uid] = h; ponerDorsal(L, h, c);
  if (vuelve) return { ok: 1 };
  h.sueldo = o.s; h.ofertas = []; h.contrato = { hasta: L.temp }; h.libre = 0; h.banco = 0;
  h.hist.push({ n: L.total, temp: L.temp, t: `Pase al exterior: de ${pack.de} (${PX[pack.dco].n}) a ${c.n} (${PX[L.co].n}, ${DIVS[c.dv]})${pack.cla ? `, con una cláusula de ${pack.cla}` : ''}.` });
  noticia(L, `Llega del exterior: ${h.nombre} firma con ${c.n}.`, h.uid); h.enClub = null; hito(L, h, 'exterior', `¡Te vas al exterior!`, `${c.n} · ${PX[L.co].f} ${PX[L.co].n} · ${DIVS[c.dv]}`, 1);
  return { ok: 1, msg: `¡Firmaste con ${c.n} (${PX[L.co].f} ${PX[L.co].n})! Nuevo sueldo: ${o.s} por fecha.` };
}

// ===================== Copa nacional =====================
// Los 80 clubes del país, por eliminación directa. Se juega a las 19:00 de Argentina (3 horas antes de la liga),
// en los días de las fechas de COPA_FECHAS. Ronda 1: los 32 de abajo juegan entre ellos; después 64, 32, 16, 8, semis y final.
const COPA_FECHAS = [3, 8, 13, 18, 23, 28, 33], COPA_ANTES = 3 * 36e5;
const COPA_RONDAS = ['Primera ronda', '32avos de final', '16avos de final', 'Octavos de final', 'Cuartos de final', 'Semifinal', 'Final'];
const COPA_PREMIO = [5000, 8000, 12000, 20000, 35000, 60000, 100000], COPA_CAMPEON = 300000;
function iniciarCopa(L) {
  const orden = L.divs.flatMap(ids => tabla(L, L.divs.indexOf(ids)).map(x => x.id)); // Primera arriba, Cuarta abajo
  L.copa = { temp: L.temp, ronda: 0, vivos: orden.slice(0, orden.length - 32), espera: orden.slice(-32), hist: [], ult: null, camp: null };
}
// ¿Toca jugar una ronda de copa antes de la próxima fecha de liga?
const copaToca = L => !!(L.copa && L.copa.ronda < COPA_FECHAS.length && !L.copa.camp && COPA_FECHAS[L.copa.ronda] === L.f + 1 && !L.medio);
// Los cruces de la próxima ronda. Primera ronda: los 32 de abajo entre sí; después, los que siguen vivos (el mejor contra el peor).
function copaPares(L) {
  const C = L.copa; if (!C || C.camp || C.ronda >= COPA_FECHAS.length) return [];
  const jugando = C.ronda === 0 ? C.espera : C.vivos, pares = [];
  for (let i = 0; i < jugando.length / 2; i++) pares.push([jugando[i], jugando[jugando.length - 1 - i]]);
  return pares;
}
function jugarCopa(L, t, vel) {
  if (!copaToca(L)) return null;
  const C = L.copa, r = C.ronda, n = proxima(L), pares = copaPares(L);
  L.pl.forEach(p => { if (p.les > 0 && p.copaLes !== n) { p.les--; p.copaLes = n } }); // una lesión cuenta una vez por día
  const partidos = pares.map(([h, a], i) => {
    const rr = rng(L.seed, 'copa', L.temp, r, i), m = simular(L, h, a, rr);
    let pen = null; if (m.gh === m.ga) pen = rr() < .5 + (lineas(L, m.tit[0]).med - lineas(L, m.tit[1]).med) / 60 ? h : a;
    m.les.forEach(([j, f]) => L.pl[j].les = Math.max(L.pl[j].les || 0, f - 1));
    m.ev.forEach(e => { if (e[1] === 'gol') { const p = L.pl[e[3]]; p.gc = (p.gc || 0) + 1 } });
    return { h, a, gh: m.gh, ga: m.ga, pen, ev: m.ev, xi: m.jug, tit: m.tit, en: m.xi, ps: m.ps, rat: m.rat, fig: m.fig, st: m.st };
  });
  const gan = x => x.gh > x.ga ? x.h : x.ga > x.gh ? x.a : x.pen;
  const ganadores = partidos.map(gan);
  C.vivos = r === 0 ? C.vivos.concat(ganadores) : ganadores; C.espera = [];
  C.hist.push({ r, n, res: partidos.map(x => [x.h, x.a, x.gh, x.ga, x.pen]) });
  C.ult = { r, n, temp: L.temp, t: t || 0, vel: vel || 6000, partidos: partidos.map(x => ({ h: x.h, a: x.a, gh: x.gh, ga: x.ga, pen: x.pen, ev: x.ev, xi: x.xi, tit: x.tit, en: x.en, ps: x.ps, rat: x.rat, fig: x.fig })) };
  C.ronda = r + 1;
  // Premios para los clubes con DT que pasan de ronda, y novedades para las personas.
  partidos.forEach(x => {
    const g = gan(x), pierde = g === x.h ? x.a : x.h;
    if (L.clubs[g].dt) L.clubs[g].caja += COPA_PREMIO[r];
    [x.h, x.a].forEach(cid => { const sale = cid === pierde, riv = L.clubs[cid === x.h ? x.a : x.h];
      const txt = `🏆 Copa (${COPA_RONDAS[r]}): ${L.clubs[x.h].sh} ${x.gh}-${x.ga} ${L.clubs[x.a].sh}${x.pen != null ? ` (penales para ${L.clubs[x.pen].sh})` : ''}. ${sale ? `Quedaron eliminados contra ${riv.n}.` : r === COPA_RONDAS.length - 1 ? '¡SON CAMPEONES DE LA COPA!' : `¡Pasan a ${COPA_RONDAS[r + 1].toLowerCase()}!`}`;
      L.clubs[cid].pl.forEach(i => { const p = L.pl[i]; if (p.h) noticia(L, txt, p.h) }); if (L.clubs[cid].dt) staff(L.clubs[cid]).forEach(u => noticia(L, txt, u)) });
    // Las personas que jugaron: un poco de cansancio y premio si ganaron.
    x.xi.forEach((xi, s) => xi.forEach(i => { const p = L.pl[i]; if (!p.h) return; const h = L.hum[p.h]; h.en = Math.max(0, h.en - 6); if ((s ? x.a : x.h) === g) h.plata += Math.round(h.sueldo * .5); sync(L, h) }));
  });
  if (C.vivos.length === 1) {
    const c = L.clubs[C.vivos[0]]; C.camp = c.id; noticia(L, `🏆 ${c.n} es el campeón de la Copa (temporada ${L.temp}).`);
    if (c.dt) { c.caja += COPA_CAMPEON; staff(c).forEach(u => { const D = L.dts[u]; if (D) { D.tit++; D.hist.push({ n: L.total, temp: L.temp, t: `🏆 Campeón de la Copa con ${c.n}.` }) } }) }
    c.pl.forEach(i => { const p = L.pl[i]; if (p.h) { const h = L.hum[p.h]; h.tit++; h.hist.push({ n: L.total, temp: L.temp, t: `🏆 Campeón de la Copa con ${c.n}.` }) } });
  }
  return C.ult;
}

// ===================== equipo ideal y premios =====================
// cand: [{ i: id del jugador, v: valor }] → los mejores de cada puesto en 4-3-3.
function armarIdeal(L, cand) {
  const out = [], usados = new Set();
  POS.forEach(pos => cand.filter(x => L.pl[x.i].pos === pos && !usados.has(x.i)).sort((a, b) => b.v - a.v || a.i - b.i).slice(0, FORM[pos]).forEach(x => { out.push({ i: x.i, v: x.v }); usados.add(x.i) }));
  return out;
}
// Equipo ideal de la temporada (hasta ahora) de una división: los mejores promedios de calificación, con un mínimo de partidos.
function idealTemporada(L, d) {
  const min = Math.max(1, Math.floor(L.f / 3)), ids = new Set(L.divs[d]);
  return armarIdeal(L, L.pl.filter(p => ids.has(p.c) && (p.pj || 0) >= min).map(p => ({ i: p.id, v: r2(p.cal / p.pj) })));
}
function premiosTemporada(L) {
  const out = [];
  L.divs.forEach((ids, d) => {
    const set = new Set(ids), jug = L.pl.filter(p => set.has(p.c));
    const gol = jug.filter(p => p.g > 0).sort((a, b) => b.g - a.g || (b.cal || 0) - (a.cal || 0) || a.id - b.id)[0];
    const min = Math.max(5, Math.floor(NFECHAS / 3)), mej = jug.filter(p => (p.pj || 0) >= min).sort((a, b) => b.cal / b.pj - a.cal / a.pj || a.id - b.id)[0];
    const ideal = idealTemporada(L, d);
    out.push({ d, gol: gol ? { i: gol.id, g: gol.g } : null, mejor: mej ? { i: mej.id, v: r2(mej.cal / mej.pj) } : null, ideal });
    const dar = (p, txt) => { if (!p || !p.h) return; const h = L.hum[p.h]; (h.premios = h.premios || []).push({ temp: L.temp, d, t: txt }); h.hist.push({ n: L.total, temp: L.temp, t: `🏅 ${txt} de ${DIVS[d]}.` }); noticia(L, `🏅 ¡Ganaste un premio de la temporada: ${txt} de ${DIVS[d]}!`, h.uid) };
    if (gol) { dar(gol, `Goleador (${gol.g} goles)`); if (gol.h) hito(L, L.hum[gol.h], 'botin', `¡Goleador de ${DIVS[d]}!`, `${gol.g} goles · temporada ${L.temp}`, 1); noticia(L, `🏅 Goleador de ${DIVS[d]}: ${gol.n} (${L.clubs[gol.c].n}) con ${gol.g} goles.`) }
    if (mej) { dar(mej, 'Mejor jugador'); noticia(L, `🏅 Mejor jugador de ${DIVS[d]}: ${mej.n} (${L.clubs[mej.c].n}).`) }
    ideal.forEach(x => dar(L.pl[x.i], 'Equipo ideal'));
  });
  L.premios = (L.premios || []).concat([{ temp: L.temp, div: out }]).slice(-5);
}

// ===================== Copa de Selecciones =====================
// Al terminar cada temporada: la selección de cada país son las mejores personas de cada puesto (y se completa con los mejores de la IA de Segunda,
// así un país con buenas personas es más fuerte que uno sin personas).
// Juegan las 8 mejores selecciones por eliminación directa. Necesita todas las ligas (la juega el robot, o el modo local).
function seleccion(L) {
  const T = FORM, xi = [];
  POS.forEach(pos => {
    const hs = Object.values(L.hum).map(h => L.pl[h.pid]).filter(p => p.pos === pos).sort((a, b) => nivelEf(L, b) - nivelEf(L, a) || a.id - b.id).slice(0, T[pos]);
    const ia = L.pl.filter(p => !p.h && p.pos === pos && p.c >= 0 && L.clubs[p.c].dv === 1).sort((a, b) => b.ov - a.ov || a.id - b.id);
    xi.push(...hs.map(p => p.id), ...ia.slice(0, T[pos] - hs.length).map(p => p.id));
  });
  return { xi, nivel: r2(xi.reduce((s, i) => s + nivelEf(L, L.pl[i]), 0) / xi.length) };
}
// Online cada país vive aparte: se calcula con un resumen de cada selección (co, xi, nivel) y después se aplica en cada liga.
function copaSeleccionesCalc(eqs, seed, temp) {
  const r = rng(seed, 'copa', temp), orden = eqs.slice().sort((a, b) => b.nivel - a.nivel || (a.co < b.co ? -1 : 1));
  let ronda = orden.slice(0, 8), log = [], fase = ['Cuartos de final', 'Semifinal', 'Final'], f = 0;
  ronda = [ronda[0], ronda[7], ronda[3], ronda[4], ronda[1], ronda[6], ronda[2], ronda[5]].filter(Boolean);
  while (ronda.length > 1) {
    const sig = [];
    for (let i = 0; i < ronda.length; i += 2) {
      const A = ronda[i], B = ronda[i + 1]; if (!B) { sig.push(A); continue }
      const ga = Math.min(6, pois(1.25 * Math.exp((A.nivel - B.nivel) / 10), r)), gb = Math.min(6, pois(1.25 * Math.exp((B.nivel - A.nivel) / 10), r));
      const gana = ga > gb ? A : gb > ga ? B : (r() < .5 + (A.nivel - B.nivel) / 40 ? A : B);
      log.push({ fase: fase[f] || 'Ronda', a: A.co, b: B.co, ga, gb, pen: ga === gb ? gana.co : null }); sig.push(gana);
    }
    ronda = sig; f++;
  }
  return { temp, campeon: ronda[0].co, log, clasif: orden.slice(0, 8).map(x => x.co) };
}
function aplicarCopaSel(L, res, xi, nivel) {
  const temp = res.temp, clasif = res.clasif.includes(L.co), camp = res.campeon === L.co;
  L.selec = { temp, xi, nivel, clasif, log: res.log, campeon: res.campeon };
  noticia(L, `🌎 Copa de Selecciones (temporada ${temp}): campeón ${PX[res.campeon].n}.${clasif ? '' : ` ${PX[L.co].n} no clasificó.`}`);
  xi.forEach(i => { const p = L.pl[i]; if (!p.h) return; const h = L.hum[p.h]; h.convoc = (h.convoc || 0) + 1;
    h.hist.push({ n: L.total, temp, t: `🌎 Convocado a la selección de ${PX[L.co].n}.` }); hito(L, h, 'selec', `¡Convocado a la Selección de ${PX[L.co].n}!`, `Copa de Selecciones · temporada ${temp}`, 1); noticia(L, `🌎 ¡Te convocaron a la selección de ${PX[L.co].n} para la Copa de Selecciones!`, h.uid);
    if (camp) { h.tit++; h.hist.push({ n: L.total, temp, t: `🏆 Campeón de la Copa de Selecciones con ${PX[L.co].n}.` }) } });
}
function copaSelecciones(ligas, temp) {
  const eqs = ligas.map(L => ({ co: L.co, ...seleccion(L) })), res = copaSeleccionesCalc(eqs, ligas[0].seed, temp);
  ligas.forEach(L => { const e = eqs.find(x => x.co === L.co); aplicarCopaSel(L, res, e.xi, e.nivel) });
  return res;
}

// ===================== fin de temporada =====================
function finTemporada(L) {
  premiosTemporada(L); L.tempHum = { temp: L.temp, lista: temporadaHumanos(L) };
  const T = L.divs.map((_, d) => tabla(L, d)), r = rng(L.seed, 'fin', L.temp);
  const camp = T.map(t => t[0].id); L.camp.push({ temp: L.temp, c: camp });
  camp.forEach((id, d) => { const cc = L.clubs[id]; if (cc.dt) { const D = L.dts[cc.dt]; cc.caja += PREMIO_CAMP[d]; D.tit++; hitoDT(L, D, 'camp', `¡Campeón de ${DIVS[d]}!`, `${cc.n} · temporada ${L.temp}`); D.hist.push({ n: L.total, temp: L.temp, t: `🏆 Campeón de ${DIVS[d]} con ${cc.n} (premio de ${PREMIO_CAMP[d]} para la caja).` }) } });
  camp.forEach((id, d) => { noticia(L, `🏆 ${L.clubs[id].n} salió campeón de ${DIVS[d]} (temporada ${L.temp}).`); L.clubs[id].pl.forEach(i => { const p = L.pl[i]; if (p.h) { const h = L.hum[p.h]; h.tit++; h.hist.push({ n: L.total, temp: L.temp, t: `🏆 Campeón de ${DIVS[d]} con ${L.clubs[id].n}.` }) } }) });
  Object.values(L.hum).forEach(h => { const c = L.clubs[L.pl[h.pid].c], t = T[c.dv], i = t.findIndex(x => x.id === c.id); if (i === 0) hito(L, h, 'camp', `¡Campeón de ${DIVS[c.dv]}!`, `${c.n} · temporada ${L.temp}`, 1); if (c.dv > 0 && i < SUBEN) hito(L, h, 'asc', `¡Ascenso a ${DIVS[c.dv - 1]}!`, `${c.n} · temporada ${L.temp}`, 1) });
  const nuevos = L.divs.map(ids => ids.slice());
  for (let d = 0; d < DIVS.length - 1; d++) {
    const bajan = T[d].slice(-SUBEN).map(x => x.id), suben = T[d + 1].slice(0, SUBEN).map(x => x.id);
    nuevos[d] = nuevos[d].filter(id => !bajan.includes(id)).concat(suben);
    nuevos[d + 1] = nuevos[d + 1].filter(id => !suben.includes(id)).concat(bajan);
    suben.forEach(id => { const cc = L.clubs[id]; if (cc.dt) { const D = L.dts[cc.dt]; cc.caja += PREMIO_ASC[d + 1]; hitoDT(L, D, 'asc', `¡Ascenso a ${DIVS[d]}!`, `${cc.n} · temporada ${L.temp}`); D.hist.push({ n: L.total, temp: L.temp, t: `Ascendió a ${DIVS[d]} con ${cc.n} (premio de ${PREMIO_ASC[d + 1]} para la caja).` }) } });
    suben.forEach(id => { L.clubs[id].dv = d; mov(id, `ascendió a ${DIVS[d]}`, +3) });
    bajan.forEach(id => { L.clubs[id].dv = d + 1; mov(id, `descendió a ${DIVS[d + 1]}`, -3) });
  }
  function mov(id, txt, dif) {
    const c = L.clubs[id]; noticia(L, `${c.n} ${txt}.`);
    c.pl.forEach(i => { const p = L.pl[i]; if (p.h) L.hum[p.h].hist.push({ n: L.total, temp: L.temp, t: `${c.n} ${txt}.` }); else p.ov = cl(p.ov + dif, 30, 92) });
  }
  // Los jugadores de la IA cambian un poco de nivel (no envejecen).
  L.clubs.forEach(c => { const m = mediaClub(L, c); c.pl.forEach(i => { const p = L.pl[i]; if (!p.h) p.ov = Math.round(cl(p.ov + (r() - .5) * 4 + (m - p.ov) * .1, 30, 92)) }) });
  Object.values(L.hum).forEach(h => {
    const e = h.est; if (e.pj) h.hist.push({ n: L.total, temp: L.temp, t: `Temporada ${L.temp}: ${e.pj} partidos, ${e.g} goles, ${e.as} asistencias, promedio ${(e.cal / e.pj).toFixed(1).replace('.', ',')}.` });
    h.est = { pj: 0, g: 0, as: 0, cal: 0, fig: 0 };
  });
  L.divs = nuevos.map(ids => shuf(ids, r)); L.res = L.divs.map(() => []);
  L.pl.forEach(p => { p.g = 0; p.as = 0; p.pj = 0; p.cal = 0; p.gc = 0 });
  L.temp++; L.f = 0; iniciarCopa(L);
  Object.values(L.hum).forEach(h => objetivosNuevos(L, h));
  ofertas(L, 'fin');
}

// ===================== calendario real =====================
// Las fechas se juegan a las 22:00 de Argentina (01:00 UTC).
const HORA_UTC = 1;
const proximaHora = ms => Math.ceil((ms - HORA_UTC * 36e5) / DAY) * DAY + HORA_UTC * 36e5; // próxima vez que son las 22:00 en Argentina
// Cuántas fechas deberían estar jugadas a esa hora.
const debidas = (inicio, ms) => ms < inicio ? 0 : Math.floor((ms - inicio) / DAY) + 1;

// Chat: tapa las malas palabras con asteriscos y avisa si el mensaje trae un link (no se permiten).
function censurar(txt) {
  return String(txt || '').split(/(\s+)/).map(w => { const n = norm(w).replace(/ /g, ''); return n && MALAS.some(m => n.startsWith(m)) ? '*'.repeat(Math.min(w.length, 6)) : w }).join('');
}
const tieneLink = txt => /(https?:\/\/|www\.|\b[a-z0-9-]+\.(com|net|ar|org|io|gg|xyz|me|ly|link|app|site|online|br|mx|co|cl|uy)\b)/i.test(String(txt || ''));

const API = {
  ESTILO, diaART, PREMIO_TORNEO, partidoSuelto, darEstilo, lookOk,
  evento, MISIONES, misionesDe, PRODE_PREMIO, PRENSA_OP, latamCalc, premioLatam, temporadaHumanos, HINCHAS, CHARLAS,
  SUENOS, FAMA_NIV, famaNivel, SPONSORS, MOMENTOS, CLAVE_OP, CLAVE_TXT, resolverClave, calificar,
  PREMIO_INVITAR, premioInvitar, invitadoListo, rankingLiga, avisosEnVivo, amistoso, darEdicion, quitarClub, censurar, tieneLink, OFERTAS_K, resumenMercado, salirPais, puedeLlegar, llegarPais,
  VERSION: 2, PUNTOS_INICIO, NIVEL_INICIAL, DAY, PAISES, PX, DIVS, NCLUB, NFECHAS, MITAD, SUBEN, POS, POSN, FORM, ATR, TIENDA, TX, ofertaDia, precioTienda, OFERTA_DESC, MEDIA,
  rng, enCondiciones, crearLiga, crearJugador, ofertasIniciales, accion, esClasico, rivales, COPA_FECHAS, COPA_ANTES, COPA_RONDAS, copaToca, copaPares, jugarCopa, iniciarCopa, ESPEC, ESP_NIVEL, espLibres, OBJ_TXT, RACHA, EQUIPO_MIN, idealTemporada, copaSelecciones, copaSeleccionesCalc, aplicarCopaSel, seleccion, alineacion, simular, jugarFecha, segundoTiempo, jugarFechaCompleta, tabla, partidosDe, nivel, nivelEf, ganancia, gasto, recupera,
  activo, proxima, prestigio, salario, humanosEn, proximaHora, debidas,
  TACS, OBRAS, CAMISETAS, ESC_FORMAS, ESC_DIS, ESC_SIM, CAM_PREM, FORMA_PREM, SIM_PREM, PRECIO_EDIT_USD, PL_MIN, PL_MAX, BANCO_MAX, ROJO_MAX, DIV_INICIO, DIV_COMPRA, PRECIO_USD, CAJA_INI, PREMIO_PERSONA,
  FORMS, MAX_AY, FUERA, asignar, nivelEn, formDe, staff, nivelLibreMax, crearAyudante, crearDT, accionDT, precioObra, valorJug, salAI, planilla, mercadoAbierto, clausula, contratoVigente, nombreValido, dtActivo
};
if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.Motor = API;
})(typeof globalThis !== 'undefined' ? globalThis : this);
