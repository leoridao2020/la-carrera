// Prueba de las cosas del jugador: racha, entrenamiento en equipo, especialidades, objetivos, representante,
// equipo ideal, premios de la temporada y Copa de Selecciones. Uso: node tools/prueba-jugador.js
const M = require('../motor.js');
const ligas = M.PAISES.slice(0, 4).map(p => M.crearLiga('pj', p.id)), L = ligas[0];
for (let i = 0; i < 8; i++) M.crearJugador(L, 'u' + i, { nombre: 'Persona ' + i, pos: M.POS[i % 4], extra: { [M.ATR[M.POS[i % 4]][0][0]]: 5 } });
const h = L.hum.u0; console.log('objetivos:', h.obj.lista.map(o => M.OBJ_TXT[o.t](o.meta)).join(' · '), '· premio', h.obj.premio);
M.accion(L, 'u0', { t: 'comprar', id: 'r1' });
for (let f = 0; f < M.NFECHAS; f++) {
  Object.keys(L.hum).forEach(u => { const x = L.hum[u]; const r = M.accion(L, u, { t: 'entrenar', atr: M.ATR[x.pos][f % 5][0] }); if (u === 'u0' && r.msg && r.msg.includes('🔥')) console.log('fecha', f + 1, r.msg); if (M.espLibres(x) > 0) M.accion(L, u, { t: 'especialidad', id: M.ESPEC[x.pos][x.esp && x.esp.length ? 1 : 0][0] }) });
  ligas.forEach(X => M.jugarFechaCompleta(X));
  if (f === 4) console.log('ideal de la fecha 5 en Cuarta:', L.ult.ideal[3].map(x => L.pl[x.i].pos + ' ' + x.v).join(', '));
}
console.log('noticias de u0 (algunas):'); L.news.filter(x => x.u === 'u0' && /💪|🎯|🔥|representante|🏅/.test(x.t)).slice(0, 6).forEach(x => console.log('  ', x.t));
console.log('especialidades:', Object.values(L.hum).map(x => (x.esp || []).join('+') || '-').join(' '), '· nivel u0', M.nivel(h).toFixed(1));
console.log('premios temporada 1, Cuarta:', JSON.stringify(L.premios[0].div[3].gol), JSON.stringify(L.premios[0].div[3].mejor), 'ideal', L.premios[0].div[3].ideal.length);
console.log('premios de personas:', Object.values(L.hum).flatMap(x => (x.premios || []).map(p => x.nombre + ': ' + p.t)).slice(0, 5));
console.log('objetivos nuevos temp 2:', h.obj.temp, h.obj.lista.length);
const c = M.copaSelecciones(ligas, 1); console.log('copa:', c.log.map(x => `${x.fase} ${x.a} ${x.ga}-${x.gb} ${x.b}`).join(' | '), '· campeón', c.campeon);
console.log('convocados de', L.co, ':', L.selec.xi.filter(i => L.pl[i].h).length, 'personas');
const A = M.crearLiga('x', 'cl'), B = M.crearLiga('x', 'cl'); [A, B].forEach(X => { M.crearJugador(X, 'u', { nombre: 'Zz', pos: 'DEL' }); for (let i = 0; i < 6; i++) { M.accion(X, 'u', { t: 'entrenar', atr: 'tir' }); M.jugarFechaCompleta(X) } });
console.log('determinista', JSON.stringify(A) === JSON.stringify(B));
