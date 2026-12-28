// La Carrera · motor del juego.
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
const DIVS = ['Primera', 'Segunda', 'Tercera'];
const NCLUB = 20, NFECHAS = (NCLUB - 1) * 2, MITAD = NCLUB - 1;
const SUBEN = 2;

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
const PLANTEL = { ARQ: 2, DEF: 6, MED: 6, DEL: 4 };
const ATR = {
  ARQ: [['ref', 'Reflejos'], ['ubi', 'Ubicación'], ['ach', 'Achique'], ['pie', 'Juego con los pies'], ['fis', 'Físico']],
  DEF: [['mar', 'Marca'], ['qui', 'Quite'], ['cab', 'Cabezazo'], ['vel', 'Velocidad'], ['fis', 'Físico']],
  MED: [['pas', 'Pase'], ['vis', 'Visión'], ['tec', 'Técnica'], ['res', 'Resistencia'], ['qui', 'Quite']],
  DEL: [['tir', 'Tiro'], ['dfn', 'Definición'], ['vel', 'Velocidad'], ['tec', 'Técnica'], ['cab', 'Cabezazo']]
};
// Nivel medio de los jugadores de la IA por división, y sueldo base (por fecha) para un jugador de ese nivel.
const MEDIA = [70, 58, 46];
const BASE = [15000, 4000, 1000];
const NIVEL_INICIAL = 45;

// Tienda. Todo se paga con plata del juego.
const TIENDA = [
  { id: 'b1', cat: 'bot', n: 'Botines buenos', p: 2500, bon: 1, d: '+1 de nivel en los partidos' },
  { id: 'b2', cat: 'bot', n: 'Botines profesionales', p: 20000, bon: 2, d: '+2 de nivel en los partidos' },
  { id: 'b3', cat: 'bot', n: 'Botines de elite', p: 100000, bon: 3, d: '+3 de nivel en los partidos' },
  { id: 'e1', cat: 'ent', n: 'Entrenador de barrio', p: 400, sub: 1, mul: 1.3, d: 'Entrenás un 30% mejor' },
  { id: 'e2', cat: 'ent', n: 'Entrenador profesional', p: 3000, sub: 1, mul: 1.6, d: 'Entrenás un 60% mejor' },
  { id: 'e3', cat: 'ent', n: 'Entrenador de selección', p: 12000, sub: 1, mul: 2, d: 'Entrenás el doble' },
  { id: 'n1', cat: 'nut', n: 'Nutricionista', p: 300, sub: 1, nv: 1, d: 'Te cansás menos, recuperás más y te lesionás menos' },
  { id: 'n2', cat: 'nut', n: 'Equipo de nutrición', p: 2500, sub: 1, nv: 2, d: 'Todavía menos cansancio y lesiones' },
  { id: 'k1', cat: 'kin', n: 'Kinesiólogo', p: 2000, d: 'Si estás lesionado, volvés para la próxima fecha' },
  { id: 'm1', cat: 'mas', n: 'Masajes', p: 500, d: '+25 de energía (una vez por día)' },
  { id: 'x1', cat: 'pre', n: 'Bicicleta', p: 1500, pr: 1, e: '🚲' },
  { id: 'x2', cat: 'pre', n: 'Moto', p: 8000, pr: 3, e: '🛵' },
  { id: 'x3', cat: 'pre', n: 'Auto usado', p: 40000, pr: 8, e: '🚗' },
  { id: 'x4', cat: 'pre', n: 'Departamento', p: 200000, pr: 20, e: '🏢' },
  { id: 'x5', cat: 'pre', n: 'Casa con pileta', p: 800000, pr: 50, e: '🏡' },
  { id: 'x6', cat: 'pre', n: 'Auto deportivo', p: 1500000, pr: 70, e: '🏎️' },
  { id: 'x7', cat: 'pre', n: 'Mansión', p: 4000000, pr: 120, e: '🏰' }];
const TX = {}; TIENDA.forEach(t => TX[t.id] = t);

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
  const L = { v: 1, co, seed: String(seed), temp: 1, f: 0, total: 0, clubs: [], pl: [], divs: [], res: [], hum: {}, ult: null, news: [], camp: [] };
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
    L.clubs.push({ id: i, n, sh, dv, c1: col[0], c2: col[1], q: Math.round((r() - .5) * 8), pl: [] });
  }
  for (let d = 0; d < DIVS.length; d++) { L.divs.push(L.clubs.filter(c => c.dv === d).map(c => c.id)); L.res.push([]) }
  L.clubs.forEach(c => { const m = mediaClub(L, c); POS.forEach(pos => { for (let i = 0; i < PLANTEL[pos]; i++) mkAI(L, r, c.id, pos, m) }) });
  return L;
}

// ===================== personas (jugadores reales) =====================
const proxima = L => L.total + 1; // número de la próxima fecha a jugarse
const activo = (L, h) => h.ult >= L.total; // hizo algo para la próxima fecha o para la anterior
const nivel = h => { const v = Object.values(h.atr); return v.reduce((a, b) => a + b, 0) / v.length };
const bonBot = h => h.it.bot ? TX[h.it.bot].bon : 0;
const nivelEf = (L, p) => { if (!p.h) return p.ov; const h = L.hum[p.h]; return nivel(h) + bonBot(h) - (h.en < 30 ? 3 : 0) };
const sync = (L, h) => { L.pl[h.pid].ov = Math.round(nivel(h) + bonBot(h)) };
const prestigio = h => (h.it.pre || []).reduce((s, id) => s + TX[id].pr, 0) + (h.tit || 0) * 15;
function salario(L, dv, nv) { return Math.max(100, Math.round(BASE[dv] * PX[L.co].cf * cl(1 + (nv - MEDIA[dv]) / 25, .6, 2.5) / 50) * 50) }
const ganancia = (h, a) => { const v = h.atr[a]; let g = 2.2 * ((99 - v) / 54) ** 2; const e = h.it.ent ? TX[h.it.ent].mul : 1; g *= e; if (h.en < 35) g *= .5; return r2(Math.min(g, 99 - v)) };
const gasto = h => h.it.nut === 'n2' ? 9 : h.it.nut === 'n1' ? 12 : 18;
const recupera = h => h.it.nut === 'n2' ? 45 : h.it.nut === 'n1' ? 40 : 30;
function noticia(L, txt, uid) { L.news.unshift({ n: L.total, t: txt, u: uid || null }); if (L.news.length > 80) L.news.length = 80 }

function humanosEn(L, cid, pos) { return L.clubs[cid].pl.filter(id => L.pl[id].h && (!pos || L.pl[id].pos === pos)).length }

function crearJugador(L, uid, d) {
  if (L.hum[uid]) return { err: 'Ya tenés un jugador.' };
  const nombre = String(d.nombre || '').trim().replace(/\s+/g, ' ').slice(0, 28);
  if (nombre.length < 3) return { err: 'Poné un nombre de al menos 3 letras.' };
  if (!POS.includes(d.pos)) return { err: 'Elegí una posición.' };
  const atr = {}; ATR[d.pos].forEach(([k]) => atr[k] = NIVEL_INICIAL);
  const fuerte = atr[d.fuerte] != null ? d.fuerte : ATR[d.pos][0][0];
  // Punto fuerte: +6 en ese atributo y -1,5 en los otros cuatro (el nivel sigue en 45).
  Object.keys(atr).forEach(k => atr[k] = k === fuerte ? NIVEL_INICIAL + 6 : NIVEL_INICIAL - 1.5);
  const look = d.look || {}; const L5 = (v, n) => cl(Math.floor(+v || 0), 0, n - 1);
  const h = {
    uid, nombre, pos: d.pos, dorsal: cl(Math.floor(+d.dorsal || 10), 1, 99), look: { piel: L5(look.piel, 5), pelo: L5(look.pelo, 6), cpelo: L5(look.cpelo, 6), barba: L5(look.barba, 3) },
    atr, en: 100, plata: 1000, sueldo: 0, it: { pre: [] }, ult: proxima(L), hoy: null, mas: 0, est: { pj: 0, g: 0, as: 0, cal: 0, fig: 0 }, hist: [], ofertas: [], tit: 0, alta: L.total, bot: !!d.bot
  };
  // El juego elige el club: de la última división, el que ya tenga más personas y todavía tenga lugar de titular en esa posición.
  const dv = DIVS.length - 1, r = rng(L.seed, 'alta', uid);
  const cands = L.divs[dv].map(cid => ({ cid, hp: humanosEn(L, cid, d.pos), ht: humanosEn(L, cid), z: r() }));
  const libres = cands.filter(x => x.hp < FORM[d.pos]);
  const lista = (libres.length ? libres : cands).sort((a, b) => b.ht - a.ht || a.hp - b.hp || a.z - b.z);
  const cid = lista[0].cid, c = L.clubs[cid];
  const p = { id: L.pl.length, n: nombre, pos: d.pos, ov: NIVEL_INICIAL, c: cid, les: 0, g: 0, as: 0, h: uid };
  L.pl.push(p); h.pid = p.id; L.hum[uid] = h;
  // El jugador de la IA más flojo de esa posición deja el club (así el plantel sigue en 18).
  const ai = c.pl.map(i => L.pl[i]).filter(x => !x.h && x.pos === d.pos).sort((a, b) => a.ov - b.ov || a.id - b.id)[0];
  if (ai) { c.pl = c.pl.filter(i => i !== ai.id); ai.c = -1 }
  c.pl.push(p.id); sync(L, h);
  h.sueldo = salario(L, dv, nivel(h));
  h.hist.push({ n: L.total, temp: L.temp, t: `Debutó en ${c.n} (${DIVS[dv]} División).` });
  noticia(L, `${nombre} (${POSN[d.pos].toLowerCase()}) firmó con ${c.n}.`, uid);
  return { ok: 1, club: cid };
}

// Acciones de una persona. Devuelven {ok, msg} o {err}. Las mismas acciones, en el mismo orden, dan el mismo resultado.
function accion(L, uid, a) {
  const h = L.hum[uid]; if (!h) return { err: 'No tenés jugador.' };
  const p = L.pl[h.pid], nx = proxima(L), t = a && a.t;
  const hecho = h.hoy && h.hoy.n === nx;
  if (t === 'entrenar') {
    if (hecho) return { err: 'Ya hiciste tu actividad de hoy. Mañana podés de nuevo.' };
    if (p.les > 0) return { err: 'Estás lesionado: hoy solo podés descansar o ir al kinesiólogo.' };
    if (h.atr[a.atr] == null) return { err: 'Ese atributo no es de tu posición.' };
    const g = ganancia(h, a.atr); h.atr[a.atr] = r2(h.atr[a.atr] + g); h.en = Math.max(0, h.en - gasto(h));
    h.ult = nx; h.hoy = { n: nx, t: 'e', a: a.atr, g }; sync(L, h);
    const nom = ATR[h.pos].find(x => x[0] === a.atr)[1];
    return { ok: 1, msg: `Entrenaste ${nom.toLowerCase()}: +${g.toFixed(2).replace('.', ',')}.` };
  }
  if (t === 'descansar') {
    if (hecho) return { err: 'Ya hiciste tu actividad de hoy. Mañana podés de nuevo.' };
    const antes = h.en; h.en = Math.min(100, h.en + recupera(h)); h.ult = nx; h.hoy = { n: nx, t: 'd', g: h.en - antes };
    return { ok: 1, msg: `Descansaste: +${h.en - antes} de energía.` };
  }
  if (t === 'comprar') {
    const it = TX[a.id]; if (!it) return { err: 'Eso no existe.' };
    if (h.plata < it.p) return { err: 'No te alcanza la plata.' };
    if (it.cat === 'bot') { if (h.it.bot && TX[h.it.bot].bon >= it.bon) return { err: 'Ya tenés botines iguales o mejores.' }; h.it.bot = it.id; sync(L, h) }
    else if (it.sub) { if (h.it[it.cat] === it.id) return { err: 'Ya lo tenés contratado.' }; h.it[it.cat] = it.id; h.plata -= it.p; return { ok: 1, msg: `Contrataste: ${it.n}. Se cobra ${it.p} por fecha (ya pagaste la primera).` } }
    else if (it.cat === 'kin') { if (p.les <= 0) return { err: 'No estás lesionado.' }; p.les = Math.min(p.les, 1) }
    else if (it.cat === 'mas') { if (h.mas === nx) return { err: 'Ya te hiciste masajes hoy.' }; if (h.en >= 100) return { err: 'Tenés la energía al máximo.' }; h.mas = nx; h.en = Math.min(100, h.en + 25) }
    else if (it.cat === 'pre') { if (h.it.pre.includes(it.id)) return { err: 'Ya lo tenés.' }; h.it.pre.push(it.id); if (it.pr >= 20) noticia(L, `${h.nombre} se compró: ${it.n} ${it.e}`, uid) }
    h.plata -= it.p; return { ok: 1, msg: `Compraste: ${it.n}.` };
  }
  if (t === 'cancelar') { const cat = a.cat; if (!['ent', 'nut'].includes(cat) || !h.it[cat]) return { err: 'No tenés eso contratado.' }; const n = TX[h.it[cat]].n; delete h.it[cat]; return { ok: 1, msg: `Cancelaste: ${n}.` } }
  if (t === 'aceptar' || t === 'rechazar') {
    const o = h.ofertas.find(x => x.id === a.id); if (!o) return { err: 'Esa oferta ya no está.' };
    if (t === 'rechazar') { h.ofertas = h.ofertas.filter(x => x !== o); return { ok: 1, msg: 'Rechazaste la oferta.' } }
    return transferir(L, h, o);
  }
  return { err: 'Acción desconocida.' };
}

function transferir(L, h, o) {
  const p = L.pl[h.pid], vieja = L.clubs[p.c], nueva = L.clubs[o.c];
  if (o.hasta < proxima(L)) return { err: 'La oferta se venció.' };
  const ai = nueva.pl.map(i => L.pl[i]).filter(x => !x.h && x.pos === p.pos).sort((a, b) => a.ov - b.ov || a.id - b.id)[0];
  // Cambio: el jugador de la IA más flojo del club nuevo pasa a ocupar el lugar que deja la persona.
  vieja.pl = vieja.pl.filter(i => i !== p.id);
  if (ai) { nueva.pl = nueva.pl.filter(i => i !== ai.id); ai.c = vieja.id; vieja.pl.push(ai.id) }
  nueva.pl.push(p.id); p.c = nueva.id;
  h.sueldo = o.s; h.ofertas = [];
  h.hist.push({ n: L.total, temp: L.temp, t: `Pasó de ${vieja.n} a ${nueva.n} (${DIVS[nueva.dv]}).` });
  noticia(L, `Pase: ${h.nombre} deja ${vieja.n} y firma con ${nueva.n}.`, h.uid);
  return { ok: 1, msg: `¡Firmaste con ${nueva.n}! Nuevo sueldo: ${o.s} por fecha.` };
}

// ===================== equipo titular =====================
// Por posición: primero las personas activas, después el resto por nivel. 4-3-3 fijo.
function alineacion(L, cid) {
  const c = L.clubs[cid], usados = new Set(), xi = [];
  const ok = c.pl.map(i => L.pl[i]).filter(p => !(p.les > 0));
  const orden = (a, b) => ((b.h && activo(L, L.hum[b.h])) ? 1 : 0) - ((a.h && activo(L, L.hum[a.h])) ? 1 : 0) || nivelEf(L, b) - nivelEf(L, a) || a.id - b.id;
  POS.forEach(pos => { ok.filter(p => p.pos === pos).sort(orden).slice(0, FORM[pos]).forEach(p => { xi.push(p.id); usados.add(p.id) }) });
  // Si faltan por lesiones, se completa con lo que haya.
  POS.forEach(pos => { let n = xi.filter(i => L.pl[i].pos === pos).length; while (n < FORM[pos]) { const x = ok.filter(p => !usados.has(p.id)).sort((a, b) => nivelEf(L, b) - nivelEf(L, a) || a.id - b.id)[0]; if (!x) break; xi.push(x.id); usados.add(x.id); n++ } });
  const banco = ok.filter(p => !usados.has(p.id)).sort((a, b) => nivelEf(L, b) - nivelEf(L, a) || a.id - b.id).map(p => p.id);
  return { xi, banco, les: c.pl.filter(i => L.pl[i].les > 0) };
}
function lineas(L, xi) {
  const m = { ARQ: [], DEF: [], MED: [], DEL: [] }; xi.forEach(i => { const p = L.pl[i]; m[p.pos].push(nivelEf(L, p)) });
  const av = a => a.length ? a.reduce((s, x) => s + x, 0) / a.length : 30;
  return { arq: av(m.ARQ), def: av(m.DEF), med: av(m.MED), del: av(m.DEL) };
}

// ===================== partido =====================
const PESO_GOL = { ARQ: .02, DEF: .8, MED: 2.4, DEL: 5 }, PESO_AS = { ARQ: .1, DEF: 1, MED: 4, DEL: 2.5 };
function simular(L, h, a, r) {
  const A = [alineacion(L, h), alineacion(L, a)], R = A.map(x => lineas(L, x.xi));
  const att = s => .55 * R[s].del + .45 * R[s].med, dfn = s => .5 * R[s].def + .25 * R[s].arq + .25 * R[s].med;
  const lam = [cl(1.22 * Math.exp((att(0) - dfn(1)) / 13) * 1.1, .15, 4.5), cl(1.22 * Math.exp((att(1) - dfn(0)) / 13) * .92, .15, 4.5)];
  const g = [Math.min(9, pois(lam[0], r)), Math.min(9, pois(lam[1], r))], ev = [];
  const peso = (xi, W) => xi.map(i => { const p = L.pl[i]; return W[p.pos] * (nivelEf(L, p) / 60) ** 2 });
  const arq = s => A[s].xi.find(i => L.pl[i].pos === 'ARQ') ?? A[s].xi[0];
  const st = { g: {}, as: {}, ata: {}, rem: {} };
  for (let s = 0; s < 2; s++) {
    const xi = A[s].xi;
    for (let k = 0; k < g[s]; k++) {
      const sc = wpick(xi, peso(xi, PESO_GOL), r); let as = null;
      if (r() < .7) { const o = xi.filter(i => i !== sc); as = wpick(o, peso(o, PESO_AS), r) }
      ev.push([1 + Math.floor(r() * 90), 'gol', s, sc, as]); st.g[sc] = (st.g[sc] || 0) + 1; if (as != null) st.as[as] = (st.as[as] || 0) + 1;
    }
    const miss = pois(lam[s] * 2.2 + 1.5, r);
    for (let k = 0; k < miss; k++) {
      const sh = wpick(xi, peso(xi, PESO_GOL), r), x = r(); st.rem[sh] = (st.rem[sh] || 0) + 1;
      if (x < .45) { const ar = arq(1 - s); ev.push([1 + Math.floor(r() * 90), 'ata', s, sh, ar]); st.ata[ar] = (st.ata[ar] || 0) + 1 }
      else ev.push([1 + Math.floor(r() * 90), x < .55 ? 'pal' : 'afu', s, sh]);
    }
    const am = pois(1.7, r); for (let k = 0; k < am; k++) ev.push([1 + Math.floor(r() * 90), 'ama', s, pick(xi, r)]);
  }
  // Lesiones (más probables si una persona juega sin energía; el nutricionista las baja).
  const les = [];
  for (let s = 0; s < 2; s++) for (const i of A[s].xi) {
    const p = L.pl[i]; let pr = .012;
    if (p.h) { const hh = L.hum[p.h]; if (hh.en < 30) pr += .06; if (hh.it.nut) pr *= hh.it.nut === 'n2' ? .4 : .6 }
    if (r() < pr) { const m = 10 + Math.floor(r() * 80); ev.push([m, 'les', s, i]); les.push([i, 2 + Math.floor(r() * 3)]) }
  }
  ev.sort((x, y) => x[0] - y[0] || (x[1] === 'gol' ? -1 : 1));
  // Calificaciones de 1 a 10.
  const rat = {}; let fig = null;
  for (let s = 0; s < 2; s++) {
    const res = Math.sign(g[s] - g[1 - s]), avg = A[s].xi.reduce((t, i) => t + nivelEf(L, L.pl[i]), 0) / A[s].xi.length;
    for (const i of A[s].xi) {
      const p = L.pl[i]; let v = 6 + res * .35 + (st.g[i] || 0) * 1.1 + (st.as[i] || 0) * .6 + (nivelEf(L, p) - avg) / 18 + (r() - .5) * 1.1;
      if (p.pos === 'ARQ') v += (st.ata[i] || 0) * .3 - Math.max(0, g[1 - s] - 1) * .4;
      if (p.pos === 'DEF') v -= Math.max(0, g[1 - s] - 1) * .25;
      if ((st.rem[i] || 0) > 2 && !st.g[i]) v -= .3;
      rat[i] = Math.round(cl(v, 3, 10) * 10) / 10;
      if (fig == null || rat[i] > rat[fig]) fig = i;
    }
  }
  return { h, a, gh: g[0], ga: g[1], ev, xi: [A[0].xi, A[1].xi], rat, fig, les, st };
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
// t: hora de inicio (ms) que se guarda para el partido en vivo; vel: milisegundos por minuto de juego.
function jugarFecha(L, t, vel) {
  const k = L.f + 1, n = proxima(L), r = rng(L.seed, 'f', L.temp, k);
  L.pl.forEach(p => { if (p.les > 0) p.les-- });
  const partidos = [];
  for (let d = 0; d < DIVS.length; d++) partidosDe(L, d, k).forEach(([h, a], i) => {
    const m = simular(L, h, a, rng(L.seed, 'm', L.temp, k, d, i)); m.d = d; partidos.push(m);
    L.res[d].push([k, h, a, m.gh, m.ga]);
    m.ev.forEach(e => { if (e[1] === 'gol') { L.pl[e[3]].g++; if (e[4] != null) L.pl[e[4]].as++ } });
    m.les.forEach(([i, f]) => L.pl[i].les = f);
  });
  // Personas: partido, sueldo, premios, gastos y energía.
  const jugados = {}; partidos.forEach(m => m.xi.forEach((xi, s) => xi.forEach(i => jugados[i] = [m, s])));
  Object.values(L.hum).forEach(h => {
    const p = L.pl[h.pid], j = jugados[p.id]; let premio = 0; const det = [];
    if (j) {
      const [m, s] = j, gf = s ? m.ga : m.gh, gc = s ? m.gh : m.ga, g = m.st.g[p.id] || 0, as = m.st.as[p.id] || 0;
      h.est.pj++; h.est.g += g; h.est.as += as; h.est.cal += m.rat[p.id];
      if (g) { premio += g * Math.round(h.sueldo * .2); det.push(`${g} gol${g > 1 ? 'es' : ''}`) }
      if (as) { premio += as * Math.round(h.sueldo * .1); det.push(`${as} asistencia${as > 1 ? 's' : ''}`) }
      if (gf > gc) { premio += Math.round(h.sueldo * .25); det.push('victoria') }
      if (m.fig === p.id) { premio += Math.round(h.sueldo * .3); h.est.fig++; det.push('figura') }
      h.en = Math.max(0, h.en - (h.it.nut === 'n2' ? 6 : h.it.nut === 'n1' ? 8 : 12));
      // Jugar también enseña un poquito.
      Object.keys(h.atr).forEach(a => { h.atr[a] = r2(Math.min(99, h.atr[a] + .06 * ((99 - h.atr[a]) / 54))) });
    }
    h.plata += h.sueldo + premio;
    let gastos = 0;
    ['ent', 'nut'].forEach(cat => { const id = h.it[cat]; if (!id) return; const it = TX[id]; if (h.plata >= it.p) { h.plata -= it.p; gastos += it.p } else { delete h.it[cat]; noticia(L, `No te alcanzó la plata y se canceló: ${it.n}.`, h.uid) } });
    h.en = Math.min(100, h.en + 8);
    h.ultimo = { n, jugo: !!j, premio, det, gastos, sueldo: h.sueldo, les: p.les > 0 };
    if (j && j[0].les.some(([i]) => i === p.id)) noticia(L, `Te lesionaste: te perdés ${p.les - 1} fecha${p.les - 1 > 1 ? 's' : ''}. El kinesiólogo te puede recuperar antes.`, h.uid);
    h.ofertas = h.ofertas.filter(o => o.hasta >= n + 1);
    sync(L, h);
  });
  L.ult = { n, temp: L.temp, k, t: t || 0, vel: vel || 6000, partidos: partidos.map(m => ({ d: m.d, h: m.h, a: m.a, gh: m.gh, ga: m.ga, ev: m.ev, xi: m.xi, rat: m.rat, fig: m.fig })) };
  L.f = k; L.total = n;
  if (k === MITAD) ofertas(L, 'mitad');
  if (k === NFECHAS) finTemporada(L);
  return L.ult;
}

// ===================== ofertas de otros clubes =====================
function ofertas(L, cuando) {
  Object.values(L.hum).forEach(h => {
    if (h.ult < L.total - 2) return; // solo para los que están jugando
    const p = L.pl[h.pid], mio = L.clubs[p.c], nv = nivelEf(L, p), r = rng(L.seed, 'of', L.temp, L.total, h.uid);
    const pos = {}; L.divs.forEach((ids, d) => tabla(L, d).forEach((x, i) => pos[x.id] = i));
    const c = L.clubs.filter(c => c.id !== mio.id && (c.dv === mio.dv - 1 || c.dv === mio.dv)).map(c => {
      const xi = alineacion(L, c.id).xi.map(i => L.pl[i]).filter(x => x.pos === p.pos && !x.h);
      const peor = xi.sort((a, b) => a.ov - b.ov)[0]; if (!peor || peor.ov > nv - 1.5) return null;
      if (c.dv === mio.dv && pos[c.id] >= pos[mio.id]) return null;
      return { c, sc: (c.dv < mio.dv ? 1000 : 0) + humanosEn(L, c.id) * 60 + (NCLUB - pos[c.id]) + r() };
    }).filter(Boolean).sort((a, b) => b.sc - a.sc).slice(0, 3);
    h.ofertas = c.map(({ c }, i) => ({ id: `${L.temp}-${L.total}-${i}`, c: c.id, s: Math.max(h.sueldo, Math.round(salario(L, c.dv, nv) * (1 + r() * .2) / 50) * 50), hasta: L.total + 3 }));
    if (h.ofertas.length) noticia(L, `Tenés ${h.ofertas.length} oferta${h.ofertas.length > 1 ? 's' : ''} de otros clubes. Tenés 3 días para decidir.`, h.uid);
  });
}

// ===================== fin de temporada =====================
function finTemporada(L) {
  const T = L.divs.map((_, d) => tabla(L, d)), r = rng(L.seed, 'fin', L.temp);
  const camp = T.map(t => t[0].id); L.camp.push({ temp: L.temp, c: camp });
  camp.forEach((id, d) => { noticia(L, `🏆 ${L.clubs[id].n} salió campeón de ${DIVS[d]} (temporada ${L.temp}).`); L.clubs[id].pl.forEach(i => { const p = L.pl[i]; if (p.h) { const h = L.hum[p.h]; h.tit++; h.hist.push({ n: L.total, temp: L.temp, t: `🏆 Campeón de ${DIVS[d]} con ${L.clubs[id].n}.` }) } }) });
  const nuevos = L.divs.map(ids => ids.slice());
  for (let d = 0; d < DIVS.length - 1; d++) {
    const bajan = T[d].slice(-SUBEN).map(x => x.id), suben = T[d + 1].slice(0, SUBEN).map(x => x.id);
    nuevos[d] = nuevos[d].filter(id => !bajan.includes(id)).concat(suben);
    nuevos[d + 1] = nuevos[d + 1].filter(id => !suben.includes(id)).concat(bajan);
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
  L.pl.forEach(p => { p.g = 0; p.as = 0 });
  L.temp++; L.f = 0;
  ofertas(L, 'fin');
}

// ===================== calendario real =====================
// Primera fecha a las 21:00 de Argentina (00:00 UTC). Devuelve cuántas fechas deberían estar jugadas a esa hora.
const proxima21 = ms => Math.ceil(ms / DAY) * DAY;
const debidas = (inicio, ms) => ms < inicio ? 0 : Math.floor((ms - inicio) / DAY) + 1;

const API = {
  VERSION: 1, DAY, PAISES, PX, DIVS, NCLUB, NFECHAS, MITAD, SUBEN, POS, POSN, FORM, ATR, TIENDA, TX, MEDIA,
  rng, crearLiga, crearJugador, accion, alineacion, simular, jugarFecha, tabla, partidosDe, nivel, nivelEf, ganancia, gasto, recupera,
  activo, proxima, prestigio, salario, humanosEn, proxima21, debidas
};
if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.Motor = API;
})(typeof globalThis !== 'undefined' ? globalThis : this);
