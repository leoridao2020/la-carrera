// Prueba de los DTs: compra de club, equipo, fichajes, oferta a una persona, economía y fin de temporada.
// Uso: node tools/prueba-dt.js
const M = require('../motor.js');
const L = M.crearLiga('prueba-dt', 'ar');
const ok = (r, q) => { if (r.err) throw new Error((q || '') + ' ' + r.err); return r };
for (let i = 0; i < 12; i++) { const pos = M.POS[i % 4]; ok(M.crearJugador(L, 'j' + i, { nombre: 'Jugador ' + i, pos })) }
ok(M.crearDT(L, 'dt1', { nombre: 'Profe Uno' }));
ok(M.crearDT(L, 'dt2', { nombre: 'Profe Dos' }));
const D = L.dts.dt1;
console.log('Primera:', M.accionDT(L, 'dt1', { t: 'comprarClub', cid: L.divs[0][0], pago: 'p0' }).err);
console.log('Segunda se puede:', !M.accionDT(L, 'dt2', { t: 'comprarClub', cid: L.divs[1][0], pago: 'seg' }).err, '(US$', M.PRECIO_USD[1] + ')');
console.log('sin pago:', M.accionDT(L, 'dt1', { t: 'comprarClub', cid: L.divs[3][0] }).err);
const club = L.clubs[ok(M.accionDT(L, 'dt1', { t: 'comprarClub', cid: L.divs[3][0], pago: 'pago-1' })) && D.club];
ok(M.accionDT(L, 'dt2', { t: 'comprarClub', cid: L.divs[3][1], pago: 'pago-2' })); // deja el de Segunda
console.log('pago repetido:', M.accionDT(L, 'dt1', { t: 'comprarClub', cid: L.divs[2][5], pago: 'pago-1' }).err);
console.log('compró', club.n, M.DIVS[club.dv], 'caja', club.caja, 'sueldos', M.planilla(L, club));
console.log('nombre real:', M.accionDT(L, 'dt1', { t: 'editar', n: 'Club Atlético Boca Juniors' }).err);
console.log('mala palabra:', M.accionDT(L, 'dt1', { t: 'editar', n: 'Los Pelotudos FC' }).err);
ok(M.accionDT(L, 'dt1', { t: 'editar', n: 'Los Pibes del Sur', sh: 'lps', c1: '#123456', c2: '#ffffff', cam: 1, esc: { f: 1, d: 2, s: 1 } }));
console.log('segundo cambio gratis:', M.accionDT(L, 'dt1', { t: 'editar', n: 'Otro Nombre FC' }).err, '· ahora:', club.n, club.sh);
console.log('segundo cambio pagando, con camiseta premium:', ok(M.accionDT(L, 'dt1', { t: 'editar', n: 'Otro Nombre FC', cam: 6, pago: 'edit-1' })).msg, club.n, M.CAMISETAS[club.cam]);
console.log('premium en la edición gratis del DT2:', M.accionDT(L, 'dt2', { t: 'editar', esc: { f: 4, d: 0, s: 0 } }).err);
// fichar un jugador libre / de la IA
const ia = L.pl.find(p => !p.h && p.c >= 0 && L.clubs[p.c].dv === 3 && !L.clubs[p.c].dt && p.pos === 'DEL' && p.ov >= 40 && p.ov <= 43);
console.log(ok(M.accionDT(L, 'dt1', { t: 'ficharIA', pid: ia.id })).msg, 'plantel', club.pl.length);
// oferta a una persona de otro club
const target = Object.values(L.hum).find(h => L.pl[h.pid].c !== club.id);
console.log(ok(M.accionDT(L, 'dt1', { t: 'ofertar', uid: target.uid, s: 1500, anios: 2 })).msg);
const of = target.ofertas.find(o => o.dt === 'dt1');
console.log(ok(M.accion(L, target.uid, { t: 'aceptar', id: of.id })).msg, '· contrato hasta temp', target.contrato.hasta);
// el DT 2 quiere llevárselo: cláusula
console.log('DT2 quiere llevárselo:', M.accionDT(L, 'dt2', { t: 'ofertar', uid: target.uid, s: 1600, anios: 1 }).err);
// alinear: 11 con un arquero, sin la persona → banco 3 fechas → libre
const sinPersona = club.pl.filter(i => !L.pl[i].h); ok(M.accionDT(L, 'dt1', { t: 'formacion', f: '4-3-3' }));
const de = (pos, n) => sinPersona.filter(i => L.pl[i].pos === pos).slice(0, n); const xi = [...de('ARQ', 1), ...de('DEF', 4), ...de('MED', 3), ...de('DEL', 3)];
console.log('11 que no respetan la formación:', M.accionDT(L, 'dt1', { t: 'alinear', xi: [...de('ARQ', 1), ...de('DEF', 5), ...de('MED', 3), ...de('DEL', 2)] }).err);
ok(M.accionDT(L, 'dt1', { t: 'alinear', xi, tac: 'ofe' }));
for (let f = 0; f < 4; f++) { Object.keys(L.hum).forEach(u => M.accion(L, u, { t: 'entrenar', atr: M.ATR[L.hum[u].pos][0][0] })); M.accionDT(L, 'dt1', { t: 'tactica', tac: 'ofe' }); M.jugarFechaCompleta(L) }
console.log('persona en el banco:', target.banco, 'libre', target.libre, '· caja', club.caja, club.fin);
console.log(ok(M.accion(L, target.uid, { t: 'irme' })).msg);
// sin entrenar no juega
const vago = Object.values(L.hum).find(h => !L.clubs[L.pl[h.pid].c].dt);
M.jugarFechaCompleta(L);
console.log('no entrenó hoy → en condiciones:', M.enCondiciones(L, vago), '· titular:', M.alineacion(L, L.pl[vago.pid].c).xi.includes(vago.pid));
// mercado acorde a la división
const altos = L.pl.filter(p => !p.h && p.c >= 0 && L.clubs[p.c].dv === 0)[0], libreAlto = L.pl.find(p => p.c === -1 && p.ov > M.nivelLibreMax(L, club));
console.log('comprar uno de Primera:', M.accionDT(L, 'dt1', { t: 'ficharIA', pid: altos.id }).err, '· libre de nivel', libreAlto && libreAlto.ov, ':', libreAlto && M.accionDT(L, 'dt1', { t: 'ficharIA', pid: libreAlto.id }).err);
// ayudante con invitación
const inv = ok(M.accionDT(L, 'dt1', { t: 'invitar' }));
console.log('sin invitación:', M.crearAyudante(L, 'ay0', { code: 'nada', nombre: 'Colado' }).err);
ok(M.crearAyudante(L, 'ay1', { code: inv.code, nombre: 'Ayudante Uno' }));
console.log('link usado otra vez:', M.crearAyudante(L, 'ay2', { code: inv.code, nombre: 'Otro' }).err);
console.log('ayudante cambia formación:', ok(M.accionDT(L, 'ay1', { t: 'formacion', f: '4-4-2' })).msg, '· quiere hacer una obra:', M.accionDT(L, 'ay1', { t: 'obra', k: 'cen' }).err);
// vender con 3 ofertas rápidas
const vend = club.pl.map(i => L.pl[i]).find(p => !p.h && p.pos === 'MED');
console.log(ok(M.accionDT(L, 'ay1', { t: 'ponerVenta', pid: vend.id })).msg, club.venta[vend.id].of.map(o => L.clubs[o.c].sh + ' ' + o.m + ' (' + M.DIVS[L.clubs[o.c].dv] + ')').join(', '));
const caja1 = club.caja; console.log(ok(M.accionDT(L, 'dt1', { t: 'aceptarVenta', pid: vend.id, i: 0 })).msg, '· caja', caja1, '→', club.caja);
// obra y temporada entera
console.log('obra centro de entrenamiento cuesta', M.precioObra(club, 'cen'), '· caja', club.caja); club.caja += 30000; ok(M.accionDT(L, 'dt1', { t: 'obra', k: 'cen' }));
const caja0 = club.caja;
for (let f = L.f; f < M.NFECHAS; f++) { M.accionDT(L, 'dt1', { t: 'tactica', tac: 'equ' }); M.jugarFechaCompleta(L) }
console.log('fin de temporada · caja', caja0, '→', club.caja, '· DT2 club', L.dts.dt2.club, '· div', M.DIVS[club.dv]);
console.log(D.hist.map(x => x.t).join(' | '));
const A = M.crearLiga('x', 'cl'), B = M.crearLiga('x', 'cl');
[A, B].forEach(X => { M.crearDT(X, 'd', { nombre: 'Dd' }); M.accionDT(X, 'd', { t: 'comprarClub', cid: X.divs[3][3], pago: 'x' }); for (let i = 0; i < 6; i++) M.jugarFechaCompleta(X) });
console.log('determinista', JSON.stringify(A) === JSON.stringify(B));
