// Prueba del motor: crea una liga, mete jugadores de prueba y juega dos temporadas.
// Uso: node tools/prueba.js
const M = require('../motor.js');
const L = M.crearLiga('prueba', 'ar');
const uids = [];
for (let i = 0; i < 30; i++) { const pos = M.POS[i % 4]; const r = M.crearJugador(L, 'u' + i, { nombre: 'Persona ' + i, pos, fuerte: M.ATR[pos][1][0] }); if (r.err) throw r.err; uids.push('u' + i) }
const t0 = Date.now();
for (let f = 0; f < M.NFECHAS * 2; f++) {
  uids.forEach((u, i) => {
    const h = L.hum[u]; if (i % 5 === 4 && f % 3) return; // algunos faltan
    if (h.en < 10) M.accion(L, u, { t: 'descansar' }); else M.accion(L, u, { t: 'entrenar', atr: M.ATR[h.pos][f % 5][0] });
    if (h.plata > 3000 && !h.it.ent) M.accion(L, u, { t: 'comprar', id: 'e1' });
    if (h.plata > 6000 && !h.it.bot) M.accion(L, u, { t: 'comprar', id: 'b1' });
    if (h.ofertas.length) M.accion(L, u, { t: 'aceptar', id: h.ofertas[0].id });
  });
  M.jugarFechaCompleta(L, 0, 6000);
}
console.log('ms', Date.now() - t0, 'temporada', L.temp, 'tamaño foto KB', Math.round(JSON.stringify(L).length / 1024));
const goles = L.res.flat().length; console.log('partidos en curso', goles);
['u0', 'u1', 'u2', 'u3', 'u4'].forEach(u => { const h = L.hum[u], p = L.pl[h.pid]; console.log(u, h.pos, 'nivel', M.nivel(h).toFixed(1), 'plata', h.plata, 'sueldo', h.sueldo, 'club', L.clubs[p.c].n, M.DIVS[L.clubs[p.c].dv], 'en', h.en); console.log('   ', h.hist.map(x => x.t).join(' | ')) });
// promedio de goles por partido
let g = 0, n = 0; L.ult.partidos.forEach(m => { g += m.gh + m.ga; n++ }); console.log('goles/partido última fecha', (g / n).toFixed(2));
// ¿las personas que entrenaron jugaron la última fecha?
const jugaron = new Set(L.ult.partidos.flatMap(m => m.xi.flat()));
let tit = 0, tot = 0; Object.values(L.hum).forEach(h => { if (h.ue !== L.total) return; tot++; if (jugaron.has(h.pid)) tit++ }); console.log('personas que entrenaron y jugaron la última fecha', tit, '/', tot);
console.log('tabla Tercera', M.tabla(L, 2).slice(0, 3).map(x => L.clubs[x.id].n + ' ' + x.pts));
// determinismo
const A = M.crearLiga('x', 'br'), B = M.crearLiga('x', 'br'); for (let i = 0; i < 5; i++) { M.jugarFechaCompleta(A); M.jugarFechaCompleta(B) } console.log('determinista', JSON.stringify(A) === JSON.stringify(B));
console.log(L.clubs.slice(0, 8).map(c => c.n + ' [' + c.sh + ']').join(', '));
