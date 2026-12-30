// Prueba de las ofertas nuevas (más grande, parecido, más chico y del exterior) y del pase a otro país.
// Uso: node tools/prueba-exterior.js
const M = require('../motor.js');
const ar = M.crearLiga('ext', 'ar'), br = M.crearLiga('ext', 'br'), mx = M.crearLiga('ext', 'mx');
for (const u of ['a', 'b', 'c']) M.crearJugador(ar, u, { nombre: 'Persona ' + u.toUpperCase(), pos: 'MED', extra: { pas: 5 } });
const h = ar.hum.a; Object.keys(h.atr).forEach(k => h.atr[k] = 70); M.accion(ar, 'a', { t: 'comprar', id: 'r1' });
let vio = 0;
for (let f = 0; f < M.MITAD; f++) {
  ['a', 'b', 'c'].forEach(u => M.accion(ar, u, { t: 'entrenar', atr: 'pas' }));
  ar._ext = [M.resumenMercado(br), M.resumenMercado(mx)];
  [ar, br, mx].forEach(X => M.jugarFechaCompleta(X)); delete ar._ext;
  if (M.OFERTAS_K.includes(ar.f) && ar.hum.a.ofertas.length && !vio) { vio = 1; console.log('fecha', ar.f, 'ofertas de a (nivel alto, con representante):'); ar.hum.a.ofertas.forEach(o => console.log('  ', o.t, o.co ? `🌎 ${o.n} (${o.co}, ${M.DIVS[o.dv]})` : `${ar.clubs[o.c].n} (${M.DIVS[ar.clubs[o.c].dv]})`, 'sueldo', o.s)) }
}
const oe = ar.hum.a.ofertas.find(o => o.co), tipos = new Set(ar.hum.a.ofertas.map(o => o.t));
console.log('tipos de oferta:', [...tipos].join(', '), '· hay del exterior:', !!oe);
console.log('aceptar la del exterior con la acción común:', M.accion(ar, 'a', { t: 'aceptar', id: oe.id }).err);
const dest = { br, mx }[oe.co], antesN = dest.pl.length;
console.log('puede llegar:', JSON.stringify(M.puedeLlegar(dest, 'a', oe)));
const s = M.salirPais(ar, 'a', oe.id); console.log('salir:', !!s.ok, '· sigue en ar:', !!ar.hum.a, '· goleadores sin fantasmas:', ar.pl.filter(p => p.c === -2).length === 1);
const r = M.llegarPais(dest, s.pack, s.o); console.log('llegar:', r.msg, '· club:', dest.clubs[dest.pl[dest.hum.a.pid].c].n, '· plantel', dest.clubs[oe.c].pl.length);
console.log('no se puede fichar al que se fue:', M.accionDT ? 'ok' : '', '· noticias:', ar.news.slice(-1)[0].t);
// Después del pase sigue jugando normal en el país nuevo.
M.accion(dest, 'a', { t: 'entrenar', atr: 'pas' }); M.jugarFechaCompleta(dest); console.log('jugó en', dest.co, 'fecha', dest.f, '· partidos', dest.hum.a.est.pj);
// Jugador flojo: sin el representante también le llegan ofertas, incluida una más chica para ser titular.
const b = ar.hum.b; console.log('ofertas de b (nivel inicial):', b.ofertas.map(o => o.t + (o.co ? ' 🌎' : '')).join(', ') || 'ninguna');
const A = M.crearLiga('x', 'cl'), B = M.crearLiga('x', 'cl'); [A, B].forEach(X => { M.crearJugador(X, 'u', { nombre: 'Zz', pos: 'DEL' }); for (let i = 0; i < 20; i++) { M.accion(X, 'u', { t: 'entrenar', atr: 'def' }); X._ext = [M.resumenMercado(br)]; M.jugarFechaCompleta(X); delete X._ext } });
console.log('determinista', JSON.stringify(A) === JSON.stringify(B));
