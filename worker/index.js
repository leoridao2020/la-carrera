// La Plantilla · servidor (Cloudflare Worker). Sirve la página (carpeta publico/) y la API del juego en /api/.
import M from '../motor.js';
import { hashClave, crearToken, leerToken, cookie, nuevoUid } from './auth.js';
import { avisar } from './push.js';
export { Liga } from './liga.js';
export { Tribuna } from './tribuna.js';

const J = (o, st = 200, h = {}) => new Response(JSON.stringify(o), { status: st, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...h } });
const err = (m, st = 400) => J({ err: m }, st);
// Dueño del juego: el correo va como secreto ADMIN_EMAIL (nunca en el código). Puede ser más de uno, separados por coma.
const esAdmin = (env, email) => !!email && String(env.ADMIN_EMAIL || '').toLowerCase().split(',').map(x => x.trim()).filter(Boolean).includes(String(email).toLowerCase());
const PAISES = new Set(M.PAISES.map(p => p.id));
const ROLES = ['jug', 'dt', 'ay'];

// Configuración general (fecha de arranque del mundo y semilla), guardada en D1 la primera vez.
let CFG = null;
async function config(env) {
  if (CFG) return CFG;
  const leer = async () => Object.fromEntries((await env.DB.prepare('SELECT k, v FROM config').all()).results.map(r => [r.k, r.v]));
  let c = await leer();
  if (!c.inicio || !c.seed) {
    const inicio = env.INICIO ? Date.parse(env.INICIO) : M.proximaHora(Date.now());
    await env.DB.batch([env.DB.prepare("INSERT OR IGNORE INTO config (k, v) VALUES ('inicio', ?)").bind(String(inicio)), env.DB.prepare("INSERT OR IGNORE INTO config (k, v) VALUES ('seed', ?)").bind(env.SEED || 'lp-' + Date.now().toString(36))]);
    c = await leer();
  }
  return (CFG = { inicio: +c.inicio, seed: c.seed, copaSel: +(c.copaSel || 0) });
}
const liga = (env, co) => env.LIGA.get(env.LIGA.idFromName(co));
const tribuna = env => env.TRIBUNA.get(env.TRIBUNA.idFromName('global'));
// La Tribuna se lee desde la caché de Cloudflare: todos los que la miran comparten la misma respuesta por unos segundos.
const CLAVE_TRIB = 'https://cache.la-plantilla/tribuna', TTL_TRIB = 3;
async function base(env, co) { const c = await config(env); return { co, inicio: c.inicio, seed: c.seed } }
async function roles(env, uid) { const r = await env.DB.prepare('SELECT rol, pais FROM roles WHERE uid = ?').bind(uid).all(); return Object.fromEntries(r.results.map(x => [x.rol, x.pais])) }
// Caché de 30 segundos de cada liga en el borde de Cloudflare: casi todas las consultas se contestan sin despertar a la liga.
const TTL = 30, MEMO = new Map();
const claveCache = co => new Request('https://cache.la-plantilla.internal/liga/' + co);
async function ligaJSON(env, ctx, co, fresco) {
  const c = caches.default, r = fresco ? null : await c.match(claveCache(co));
  if (r) return { etag: r.headers.get('ETag'), res: r };
  const f = await liga(env, co).foto(await base(env, co)), etag = `"${co}-${f.v}"`;
  const res = new Response(f.j, { headers: { 'Content-Type': 'application/json; charset=utf-8', ETag: etag, 'Cache-Control': `public, max-age=${TTL}` } });
  ctx.waitUntil(c.put(claveCache(co), res.clone())); return { etag, res };
}
const olvidarLiga = (ctx, co) => ctx.waitUntil(caches.default.delete(claveCache(co)));
// La liga ya leída, para no volver a leerla en cada mensaje del chat.
async function ligaObj(env, ctx, co, fresco) { const { etag, res } = await ligaJSON(env, ctx, co, fresco), m = MEMO.get(co); if (m && m.etag === etag) return m.L; const L = await res.json(); MEMO.set(co, { etag, L }); return L }
function salaDe(L, uid, rol) {
  if (rol === 'jug') { const h = L.hum[uid]; return h ? { sala: `${L.co}:${L.pl[h.pid].c}`, nombre: h.nombre } : null }
  const D = L.dts && L.dts[uid]; return D && D.club != null ? { sala: `${L.co}:${D.club}`, nombre: D.nombre + (D.rol === 'ay' ? ' (ayudante)' : ' (DT)') } : null;
}
const leerJSON = async req => { try { return await req.json() } catch { return {} } };

// ---------- pagos con Mercado Pago (como en La Comisión, adaptado) ----------
// Precios en la moneda de Mercado Pago (ARS por defecto). Se cambian con variables del Worker.
const precio = (env, tipo, dv) => tipo === 'edicion' ? +(env.PRECIO_EDICION || 7500) : dv === 1 ? +(env.PRECIO_CLUB_SEGUNDA || 30000) : +(env.PRECIO_CLUB || 15000);
async function mp(env, path, opt = {}) {
  const r = await fetch('https://api.mercadopago.com' + path, { ...opt, headers: { Authorization: 'Bearer ' + env.MP_TOKEN, 'Content-Type': 'application/json', ...(opt.headers || {}) } });
  const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error('Mercado Pago ' + r.status + ': ' + JSON.stringify(j).slice(0, 200)); return j;
}
// Entrega lo comprado: aplica la acción en la liga con el número de pago. Si no se puede (por ejemplo, el club ya tiene dueño), devuelve la plata.
async function entregar(env, pago, mpId) {
  if (pago.estado !== 'pendiente') return pago.estado;
  const rs = await roles(env, pago.uid), pais = rs[pago.rol]; const datos = JSON.parse(pago.datos);
  const r = pais ? await liga(env, pais).accion({ ...(await base(env, pais)), uid: pago.uid, rol: pago.rol, a: { ...datos, pago: pago.id } }) : { err: 'Ya no tenés ese rol.' };
  let estado = r.ok ? 'entregado' : 'fallido';
  if (!r.ok && mpId && env.MP_TOKEN) { try { await mp(env, `/v1/payments/${mpId}/refunds`, { method: 'POST', body: '{}', headers: { 'X-Idempotency-Key': 'dev-' + pago.id } }); estado = 'devuelto' } catch { } }
  await env.DB.prepare('UPDATE pagos SET estado = ?, mp_id = ?, actualizado = ? WHERE id = ?').bind(estado, mpId || null, Date.now(), pago.id).run();
  await avisar(env, [{ uid: pago.uid, txt: r.ok ? `✅ Pago aprobado: ${r.msg}` : `⚠️ No se pudo entregar tu compra (${r.err}).${estado === 'devuelto' ? ' Te devolvimos la plata.' : ' Escribinos para devolverte la plata.'}` }]);
  return estado;
}
async function revisarPago(env, mpId, ctx) {
  const p = await mp(env, '/v1/payments/' + mpId);
  const pago = await env.DB.prepare('SELECT * FROM pagos WHERE id = ?').bind(String(p.external_reference)).first(); if (!pago) return null;
  if (p.status === 'approved') return entregar(env, pago, String(p.id));
  // Si el pago se devolvió o se canceló en Mercado Pago (también un contracargo), el club deja de ser suyo.
  if (['refunded', 'charged_back', 'cancelled'].includes(p.status) && pago.estado === 'entregado') return quitarPorPago(env, pago, 'se devolvió el pago', ctx);
  return null;
}
async function quitarPorPago(env, pago, motivo, ctx) {
  let r = { ok: 1, msg: 'Era una edición del club: no hay club para sacar.' };
  if (pago.tipo === 'club') {
    const rs = await roles(env, pago.uid), pais = rs[pago.rol], datos = JSON.parse(pago.datos);
    r = pais ? await liga(env, pais).quitarClub({ ...(await base(env, pais)), uid: pago.uid, cid: datos.cid, motivo }) : { err: 'Esa persona ya no es DT.' };
    if (r.ok) { if (ctx) olvidarLiga(ctx, pais); await avisar(env, [{ uid: pago.uid, txt: `⚠️ Tu pago del club se devolvió, así que el club volvió a la IA.` }]) }
  }
  await env.DB.prepare('UPDATE pagos SET estado = ?, actualizado = ? WHERE id = ?').bind('devuelto', Date.now(), pago.id).run();
  return r;
}

// Una vez por día: premio para quien invitó y para el invitado, cuando el invitado ya jugó 3 partidos (o, si es DT, tiene club).
// Máximo 10 invitaciones premiadas por persona.
async function pagarInvitaciones(env, ctx) {
  const filas = (await env.DB.prepare('SELECT u.uid, u.ref, i.email FROM usuarios u JOIN usuarios i ON i.uid = u.ref WHERE u.premiado = 0 AND u.ref IS NOT NULL LIMIT 300').all()).results;
  for (const f of filas) {
    const rs = await roles(env, f.uid), rol = rs.jug ? 'jug' : rs.dt ? 'dt' : null; if (!rol) continue;
    if (!(await liga(env, rs[rol]).invitadoListo({ ...(await base(env, rs[rol])), uid: f.uid, rol }))) continue;
    const ya = await env.DB.prepare('SELECT COUNT(*) n FROM usuarios WHERE ref = ? AND premiado = 1').bind(f.ref).first();
    await env.DB.prepare('UPDATE usuarios SET premiado = 1 WHERE uid = ?').bind(f.uid).run();
    await liga(env, rs[rol]).premioInvitar({ ...(await base(env, rs[rol])), uid: f.uid, rol, txt: 'Bienvenida: entraste con la invitación de un amigo.' }); if (ctx) olvidarLiga(ctx, rs[rol]);
    if (ya && ya.n >= 10) continue;
    const rr = await roles(env, f.ref), rr0 = rr.jug ? 'jug' : rr.dt ? 'dt' : null;
    if (rr0) { await liga(env, rr[rr0]).premioInvitar({ ...(await base(env, rr[rr0])), uid: f.ref, rol: rr0, txt: 'Un amigo que invitaste ya está jugando.' }); if (ctx) olvidarLiga(ctx, rr[rr0]) }
  }
}

// Premios de Latinoamérica de la temporada (Jugador del Año y Botín de Oro) y Salón de la Fama, guardados en config.
async function premiosLatam(env, temp) {
  const ya = await env.DB.prepare("SELECT v FROM config WHERE k = 'latam'").first(); if (ya && +ya.v >= temp) return;
  const infos = await Promise.all(M.PAISES.map(async p => { try { return await liga(env, p.id).temporadaInfo(await base(env, p.id)) } catch { return null } }));
  const lista = infos.filter(x => x && x.temp === temp).flatMap(x => x.lista), res = M.latamCalc(lista);
  for (const [tipo, x] of [['jugador', res.jugador], ['botin', res.botin]]) if (x) await liga(env, x.co).premioLatam({ ...(await base(env, x.co)), uid: x.uid, tipo, temp });
  const fila = await env.DB.prepare("SELECT v FROM config WHERE k = 'salon'").first(); let salon = []; try { salon = JSON.parse(fila ? fila.v : '[]') } catch { }
  if (res.jugador) salon.push({ temp, t: 'Jugador del Año', n: res.jugador.n, co: res.jugador.co, c: res.jugador.c, det: `promedio ${res.jugador.prom}` });
  if (res.botin) salon.push({ temp, t: 'Botín de Oro', n: res.botin.n, co: res.botin.co, c: res.botin.c, det: `${res.botin.g} goles` });
  infos.filter(Boolean).flatMap(x => x.leyendas).forEach(l => { if (!salon.some(y => y.t === 'Leyenda' && y.n === l.n && y.co === l.co)) salon.push({ temp, t: 'Leyenda', n: l.n, co: l.co, c: l.c, det: '150.000 seguidores' }) });
  await env.DB.batch([env.DB.prepare("INSERT OR REPLACE INTO config (k, v) VALUES ('latam', ?)").bind(String(temp)), env.DB.prepare("INSERT OR REPLACE INTO config (k, v) VALUES ('salon', ?)").bind(JSON.stringify(salon.slice(-200)))]);
}

export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url), p = url.pathname;
    if (!p.startsWith('/api/')) return env.ASSETS.fetch(req);
    try {
      const uid = await leerToken(env, req), met = req.method;
      // ---- cuentas ----
      if (p === '/api/registro' && met === 'POST') {
        const b = await leerJSON(req), email = String(b.email || '').trim().toLowerCase(), clave = String(b.clave || '');
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 120) return err('Poné un correo válido.');
        if (clave.length < 6 || clave.length > 100) return err('La clave tiene que tener al menos 6 letras o números.');
        if (await env.DB.prepare('SELECT 1 FROM usuarios WHERE email = ?').bind(email).first()) return err('Ese correo ya tiene una cuenta. Entrá con tu clave.');
        const u = nuevoUid(), h = await hashClave(clave);
        const ref = /^u[a-z0-9]{6,20}$/.test(String(b.ref || '')) && (await env.DB.prepare('SELECT 1 FROM usuarios WHERE uid = ?').bind(b.ref).first()) ? b.ref : null;
        await env.DB.prepare('INSERT INTO usuarios (uid, email, hash, sal, creado, ref) VALUES (?, ?, ?, ?, ?, ?)').bind(u, email, h.hash, h.sal, Date.now(), ref).run();
        return J({ ok: 1, uid: u }, 200, { 'Set-Cookie': cookie(await crearToken(env, u), req) });
      }
      if (p === '/api/entrar' && met === 'POST') {
        const b = await leerJSON(req), email = String(b.email || '').trim().toLowerCase();
        const fila = await env.DB.prepare('SELECT uid, hash, sal FROM usuarios WHERE email = ?').bind(email).first();
        if (!fila || (await hashClave(String(b.clave || ''), fila.sal)).hash !== fila.hash) return err('El correo o la clave no coinciden.', 401);
        return J({ ok: 1, uid: fila.uid }, 200, { 'Set-Cookie': cookie(await crearToken(env, fila.uid), req) });
      }
      if (p === '/api/salir' && met === 'POST') return J({ ok: 1 }, 200, { 'Set-Cookie': cookie('', req) });
      if (p === '/api/hora') { const c = await config(env); return J({ ahora: Date.now(), inicio: c.inicio, seed: c.seed, beta: env.BETA === '1' || !env.MP_TOKEN, prueba: env.PRUEBA === '1' }) }
      // ---- ligas (públicas: cualquiera puede mirar) ----
      const mL = p.match(/^\/api\/liga\/([a-z]{2})$/);
      if (mL && met === 'GET') {
        const co = mL[1]; if (!PAISES.has(co)) return err('País desconocido.', 404);
        const { etag, res } = await ligaJSON(env, ctx, co);
        if (req.headers.get('If-None-Match') === etag) return new Response(null, { status: 304, headers: { ETag: etag } });
        return new Response(res.body, { headers: { 'Content-Type': 'application/json; charset=utf-8', ETag: etag, 'Cache-Control': 'no-cache' } });
      }
      if (p === '/api/mp') { // aviso de Mercado Pago (webhook)
        if (!env.MP_TOKEN) return J({ ok: 1 });
        const b = met === 'POST' ? await leerJSON(req) : {}, id = (b.data && b.data.id) || url.searchParams.get('data.id') || url.searchParams.get('id');
        if (id && (b.type === 'payment' || url.searchParams.get('type') === 'payment' || url.searchParams.get('topic') === 'payment')) ctx.waitUntil(revisarPago(env, id, ctx).catch(() => null));
        return J({ ok: 1 });
      }
      if (p === '/api/tribuna' && met === 'GET') {
        const cache = caches.default, hit = await cache.match(CLAVE_TRIB); if (hit) return new Response(hit.body, hit);
        const res = new Response(JSON.stringify(await tribuna(env).lista()), { headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': `public, max-age=${TTL_TRIB}` } });
        ctx.waitUntil(cache.put(CLAVE_TRIB, res.clone())); return res;
      }
      if (p === '/api/salon' && met === 'GET') { // Salón de la Fama (público, desde la caché una hora)
        const cache = caches.default, clave = 'https://cache.la-plantilla/salon', hit = await cache.match(clave); if (hit) return new Response(hit.body, hit);
        const fila = await env.DB.prepare("SELECT v FROM config WHERE k = 'salon'").first(), res = new Response(fila ? fila.v : '[]', { headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'public, max-age=3600' } });
        ctx.waitUntil(cache.put(clave, res.clone())); return res;
      }
      // Ranking de personas de todos los países: se arma cada 10 minutos y se reparte desde la caché.
      if (p === '/api/ranking' && met === 'GET') {
        const cache = caches.default, clave = 'https://cache.la-plantilla/ranking', hit = await cache.match(clave); if (hit) return new Response(hit.body, hit);
        const todos = (await Promise.all(M.PAISES.map(async x => { try { return await liga(env, x.id).ranking(await base(env, x.id)) } catch { return null } }))).filter(Boolean);
        const res = new Response(JSON.stringify({ ts: Date.now(), jug: todos.flatMap(t => t.jug), dt: todos.flatMap(t => t.dt) }), { headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'public, max-age=600' } });
        ctx.waitUntil(cache.put(clave, res.clone())); return res;
      }
      if (!uid) return err('Tenés que entrar con tu cuenta.', 401);
      // ---- tu cuenta y tus roles ----
      if (p === '/api/yo') { const u = await env.DB.prepare('SELECT email FROM usuarios WHERE uid = ?').bind(uid).first(); if (!u) return err('Cuenta inexistente.', 401); const c = await config(env); return J({ uid, email: u.email, admin: esAdmin(env, u.email), precios: { club: precio(env, 'club', 3), segunda: precio(env, 'club', 1), edicion: precio(env, 'edicion') }, roles: await roles(env, uid), inicio: c.inicio, ahora: Date.now(), beta: env.BETA === '1' || !env.MP_TOKEN, prueba: env.PRUEBA === '1' }) }
      // ---- Tribuna (chat global): no usa la base D1, salvo para saber si sos el creador al moderar ----
      if (p.startsWith('/api/tribuna/') && met === 'POST') {
        const b = await leerJSON(req), olvidar = () => caches.default.delete(CLAVE_TRIB);
        if (p === '/api/tribuna/mandar') {
          const pais = String(b.pais || ''), rol = b.rol; if (!PAISES.has(pais) || !ROLES.includes(rol)) return err('Datos incompletos.');
          const quien = L => { if (rol === 'jug') { const h = L.hum[uid]; return h && h.nombre } const D = L.dts && L.dts[uid]; return D && D.nombre && (D.nombre + (D.rol === 'ay' ? ' (ayudante)' : ' (DT)')) };
          let Lq = await ligaObj(env, ctx, pais), n = quien(Lq); if (!n) { Lq = await ligaObj(env, ctx, pais, true); n = quien(Lq) }
          const dor = rol === 'jug' && Lq.hum[uid] && Lq.hum[uid].estilo && Lq.hum[uid].estilo.ndor ? 1 : 0; if (!n) return err('Creá tu personaje para escribir en la Tribuna.');
          const txt = String(b.txt || '').replace(/\s+/g, ' ').trim().slice(0, 200); if (!txt) return err('Escribí algo.');
          if (M.tieneLink(txt)) return err('En la Tribuna no se pueden mandar links.');
          const r = await tribuna(env).mandar({ uid, n, pais, rol, dor, txt: M.censurar(txt) }); if (r.ok) await olvidar(); return J(r);
        }
        if (p === '/api/tribuna/reportar') { const r = await tribuna(env).reportar({ uid, id: +b.id || 0 }); await olvidar(); return J(r) }
        if (p === '/api/tribuna/borrar') {
          const u = await env.DB.prepare('SELECT email FROM usuarios WHERE uid = ?').bind(uid).first();
          if (!u || !esAdmin(env, u.email)) return err('Solo el creador del juego puede borrar mensajes.', 403);
          const r = await tribuna(env).borrar({ id: +b.id || 0, banear: !!b.banear }); await olvidar(); return J(r);
        }
      }
      // ---- caja de sugerencias ----
      if (p === '/api/sugerencia' && met === 'POST') {
        const b = await leerJSON(req), txt = String(b.txt || '').trim().slice(0, 1500);
        if (txt.length < 3) return err('Escribí tu sugerencia.');
        const ult = await env.DB.prepare('SELECT ts FROM sugerencias WHERE uid = ? ORDER BY ts DESC LIMIT 1').bind(uid).first();
        if (ult && Date.now() - ult.ts < 30000) return err('Esperá un ratito antes de mandar otra.');
        const rs = await roles(env, uid), quien = Object.entries(rs).map(([r, co]) => `${{ jug: 'jugador', dt: 'DT', ay: 'ayudante' }[r]} en ${M.PX[co] ? M.PX[co].n : co}`).join(', ') || 'sin personaje';
        await env.DB.prepare('INSERT INTO sugerencias (uid, txt, quien, ts) VALUES (?, ?, ?, ?)').bind(uid, txt, quien, Date.now()).run();
        return J({ ok: 1, msg: '¡Gracias! Tu sugerencia le llegó al creador del juego.' });
      }
      // ---- pagos (solo el creador del juego) ----
      if (p.startsWith('/api/admin/')) {
        const u = await env.DB.prepare('SELECT email FROM usuarios WHERE uid = ?').bind(uid).first();
        if (!u || !esAdmin(env, u.email)) return err('Solo el creador del juego puede ver esto.', 403);
        if (p === '/api/admin/pagos' && met === 'GET') {
          const filas = (await env.DB.prepare("SELECT p.id, p.uid, p.rol, p.tipo, p.datos, p.monto, p.moneda, p.estado, p.mp_id, p.ts, u.email, r.pais FROM pagos p LEFT JOIN usuarios u ON u.uid = p.uid LEFT JOIN roles r ON r.uid = p.uid AND r.rol = p.rol WHERE p.estado != 'pendiente' OR p.ts > ? ORDER BY p.ts DESC LIMIT 100").bind(Date.now() - 2 * M.DAY).all()).results;
          const ligas = {}; for (const f of filas) if (f.pais && !ligas[f.pais]) ligas[f.pais] = await ligaObj(env, ctx, f.pais, true);
          return J({ ok: 1, lista: filas.map(f => { const d = JSON.parse(f.datos || '{}'), L = ligas[f.pais], c = L && d.cid != null ? L.clubs[d.cid] : null, D = L && L.dts[f.uid];
            return { id: f.id, mp: f.mp_id, tipo: f.tipo, estado: f.estado, monto: f.monto, moneda: f.moneda, ts: f.ts, email: f.email, pais: f.pais, club: c ? c.n : null, dt: D ? D.nombre : null, dueno: !!(c && D && D.club === c.id && f.rol === 'dt') } }) });
        }
        // Pago manual (PayPal o transferencia): el creador acredita la compra del club o una edición con el código de la cuenta.
        if (p === '/api/admin/manual' && met === 'POST') {
          const b = await leerJSON(req), quien = String(b.codigo || '').trim(), tipo = b.tipo === 'edicion' ? 'edicion' : b.tipo === 'estilo' ? 'estilo' : 'club', nota = String(b.nota || '').slice(0, 80);
          const rs = await roles(env, quien), pais = tipo === 'estilo' ? rs.jug : rs.dt; if (!pais) return err(tipo === 'estilo' ? 'Ese código no es de una cuenta con jugador.' : 'Ese código no es de una cuenta con DT.');
          const id = 'm' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), ins = (datos, monto, estado) => env.DB.prepare('INSERT INTO pagos (id, uid, rol, tipo, datos, monto, moneda, estado, mp_id, ts, actualizado) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)').bind(id, quien, tipo === 'estilo' ? 'jug' : 'dt', tipo, JSON.stringify(datos), monto, 'MANUAL', estado, 'manual: ' + nota, Date.now(), Date.now()).run();
          if (tipo === 'estilo') { const item = M.ESTILO[b.item] ? b.item : 'pack'; await ins({ t: 'estilo', item }, M.ESTILO[item].ars, 'pendiente'); const e = await entregar(env, await env.DB.prepare('SELECT * FROM pagos WHERE id = ?').bind(id).first(), null); olvidarLiga(ctx, pais); return e === 'entregado' ? J({ ok: 1, msg: `Listo: ${M.ESTILO[item].n} para esa cuenta.` }) : err('No se pudo entregar.') }
          if (tipo === 'edicion') { const r = await liga(env, pais).darEdicion({ ...(await base(env, pais)), uid: quien }); if (r.ok) { await ins({ t: 'credito' }, precio(env, 'edicion'), 'entregado'); olvidarLiga(ctx, pais) } return J(r) }
          const L = await ligaObj(env, ctx, pais, true), nm = x => String(x || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
          const c = L.clubs.find(x => nm(x.n) === nm(b.club)); if (!c) return err(`No encontré un club llamado "${b.club}" en ${M.PX[pais].n}.`);
          if (c.dt) return err(`${c.n} ya tiene DT: pedile que elija otro club.`); if (!M.DIV_COMPRA.includes(c.dv)) return err(`${c.n} es de Primera: no se vende.`);
          await ins({ t: 'comprarClub', cid: c.id }, precio(env, 'club', c.dv), 'pendiente');
          const e = await entregar(env, await env.DB.prepare('SELECT * FROM pagos WHERE id = ?').bind(id).first(), null); olvidarLiga(ctx, pais);
          return e === 'entregado' ? J({ ok: 1, msg: `Listo: ${c.n} (${M.PX[pais].n}) ya es de esa cuenta.` }) : err('No se pudo entregar el club (puede que esa cuenta ya tenga uno).');
        }
        if (p === '/api/admin/quitarClub' && met === 'POST') {
          const b = await leerJSON(req), pago = await env.DB.prepare('SELECT * FROM pagos WHERE id = ?').bind(String(b.id || '')).first();
          if (!pago) return err('No encontré ese pago.'); if (pago.tipo !== 'club') return err('Ese pago es de una edición, no de un club.');
          return J(await quitarPorPago(env, pago, 'se devolvió el pago', ctx));
        }
      }
      if (p.startsWith('/api/sugerencias')) {
        const u = await env.DB.prepare('SELECT email FROM usuarios WHERE uid = ?').bind(uid).first();
        if (!u || !esAdmin(env, u.email)) return err('Solo el creador del juego puede ver esto.', 403);
        if (p === '/api/sugerencias' && met === 'GET') return J({ ok: 1, lista: (await env.DB.prepare('SELECT s.id, s.txt, s.quien, s.ts, u.email FROM sugerencias s LEFT JOIN usuarios u ON u.uid = s.uid ORDER BY s.id DESC LIMIT 500').all()).results });
        if (p === '/api/sugerencias/borrar' && met === 'POST') { const b = await leerJSON(req); await env.DB.prepare('DELETE FROM sugerencias WHERE id = ?').bind(+b.id || 0).run(); return J({ ok: 1 }) }
      }
      if (p === '/api/crear' && met === 'POST') {
        const b = await leerJSON(req), papel = b.papel, pais = b.pais, rs = await roles(env, uid);
        if (!ROLES.includes(papel) || !PAISES.has(pais)) return err('Datos incompletos.');
        if (rs[papel]) return err('Ya tenés ese rol.');
        if ((papel === 'jug' && (rs.dt === pais || rs.ay === pais)) || (papel !== 'jug' && rs.jug === pais)) return err('Como jugador y como DT o ayudante tenés que estar en países distintos.');
        if (papel === 'ay' && rs.dt === pais) return err('Ya sos DT en ese país.');
        const r = await liga(env, pais).crear({ ...(await base(env, pais)), uid, papel, datos: b.datos || {} });
        if (r.ok) { await env.DB.prepare('INSERT INTO roles (uid, rol, pais, creado) VALUES (?, ?, ?, ?)').bind(uid, papel, pais, Date.now()).run(); olvidarLiga(ctx, pais) }
        return J(r);
      }
      // ---- pase al exterior (el jugador se muda de un país a otro) ----
      if (p === '/api/pase' && met === 'POST') {
        const b = await leerJSON(req), rs = await roles(env, uid), de = rs.jug; if (!de) return err('No tenés jugador.');
        const L = await ligaObj(env, ctx, de, true), h = L.hum[uid], of = h && h.ofertas.find(x => x.id === b.id);
        if (!of || !of.co || !PAISES.has(of.co)) return err('Esa oferta ya no está.');
        if (rs.dt === of.co || rs.ay === of.co) return err(`No podés ir a jugar a ${M.PX[of.co].n}: ahí sos DT o ayudante.`);
        const A = liga(env, de), B = liga(env, of.co), bA = await base(env, de), bB = await base(env, of.co);
        const v = await B.puedeLlegar({ ...bB, uid, of }); if (v.err) return J(v);
        const sa = await A.salir({ ...bA, uid, id: of.id }); if (sa.err) return J(sa);
        const ll = await B.llegar({ ...bB, pack: sa.pack, of: sa.o });
        if (ll.err) { await A.llegar({ ...bA, pack: sa.pack, of: { c: sa.pack.vc }, vuelve: 1 }); return J(ll) } // si algo falló, vuelve a su club
        await env.DB.prepare("UPDATE roles SET pais = ? WHERE uid = ? AND rol = 'jug'").bind(of.co, uid).run();
        olvidarLiga(ctx, de); olvidarLiga(ctx, of.co);
        return J({ ok: 1, msg: ll.msg, pais: of.co });
      }
      if (p === '/api/accion' && met === 'POST') {
        const b = await leerJSON(req), rs = await roles(env, uid), pais = rs[b.rol];
        if (!pais || !b.a || typeof b.a !== 'object') return err('No tenés ese rol.');
        if (b.a.pago) return err('Los pagos se hacen con el botón de pagar.');
        if (b.a.t === 'comprarClub') return err('Eso se paga: usá el botón de pagar.');
        const r = await liga(env, pais).accion({ ...(await base(env, pais)), uid, rol: b.rol, a: b.a }); if (r.ok) olvidarLiga(ctx, pais);
        return J(r);
      }
      // ---- pagos ----
      if (p === '/api/pago' && met === 'POST') {
        const b = await leerJSON(req), rs = await roles(env, uid), rol = b.rol, pais = rs[rol];
        const tipo = b.tipo === 'edicion' ? 'edicion' : b.tipo === 'estilo' ? 'estilo' : 'club', a = b.a || {};
        if (!pais || (rol === 'jug') !== (tipo === 'estilo')) return err(tipo === 'estilo' ? 'La tienda de estilo es para tu jugador.' : 'Solo los DT compran o editan clubes.');
        if (tipo === 'estilo' && !M.ESTILO[a.item]) return err('Ese artículo no existe.');
        const L = await ligaObj(env, ctx, pais, true);
        const datos = tipo === 'estilo' ? { t: 'estilo', item: a.item } : tipo === 'club' ? { t: 'comprarClub', cid: +a.cid } : { t: 'editar', n: a.n, sh: a.sh, c1: a.c1, c2: a.c2, cam: a.cam, esc: a.esc };
        if (tipo === 'club') { const c = L.clubs[datos.cid]; if (!c || c.dt || !M.DIV_COMPRA.includes(c.dv)) return err('Ese club no se puede comprar.') }
        const dv = tipo === 'club' ? L.clubs[datos.cid].dv : 0, monto = tipo === 'estilo' ? M.ESTILO[a.item].ars : precio(env, tipo, dv), moneda = env.MP_MONEDA || 'ARS', id = 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
        await env.DB.prepare('INSERT INTO pagos (id, uid, rol, tipo, datos, monto, moneda, estado, ts, actualizado) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)').bind(id, uid, rol, tipo, JSON.stringify(datos), monto, moneda, 'pendiente', Date.now(), Date.now()).run();
        // Modo prueba (sin Mercado Pago): se entrega al toque y no se cobra nada.
        if (env.BETA === '1' || !env.MP_TOKEN) { const pago = await env.DB.prepare('SELECT * FROM pagos WHERE id = ?').bind(id).first(); const e = await entregar(env, pago, null); olvidarLiga(ctx, pais); return J({ ok: e === 'entregado', prueba: 1, estado: e }) }
        const sitio = url.origin, titulo = tipo === 'estilo' ? `La Plantilla: ${M.ESTILO[a.item].n}` : tipo === 'club' ? `La Plantilla: club ${L.clubs[datos.cid].n}` : 'La Plantilla: edición del club (con diseños premium)';
        const pref = await mp(env, '/checkout/preferences', { method: 'POST', body: JSON.stringify({ items: [{ title: titulo, quantity: 1, unit_price: monto, currency_id: moneda }], external_reference: id, notification_url: `${sitio}/api/mp`, back_urls: { success: `${sitio}/#pago-${id}`, pending: `${sitio}/#pago-${id}`, failure: `${sitio}/#pago-${id}` }, auto_return: 'approved' }) });
        await env.DB.prepare('UPDATE pagos SET link = ? WHERE id = ?').bind(pref.init_point, id).run();
        return J({ ok: 1, link: pref.init_point, id });
      }
      if (p === '/api/pago' && met === 'GET') { const r = await env.DB.prepare('SELECT id, tipo, estado, monto, moneda FROM pagos WHERE id = ? AND uid = ?').bind(url.searchParams.get('id'), uid).first(); return r ? J(r) : err('No existe.', 404) }
      // ---- chat del vestuario ----
      if (p === '/api/chat') {
        const rol = url.searchParams.get('rol') || (await leerJSON(req.clone())).rol, rs = await roles(env, uid), pais = rs[rol];
        if (!pais) return err('No tenés ese rol.');
        const s = salaDe(await ligaObj(env, ctx, pais), uid, rol) || salaDe(await ligaObj(env, ctx, pais, true), uid, rol); if (!s) return err('No estás en ningún club.');
        if (met === 'GET') { const desde = +url.searchParams.get('desde') || 0; const r = await env.DB.prepare('SELECT id, uid, nombre, txt, ts FROM chat WHERE sala = ? AND id > ? ORDER BY id DESC LIMIT 60').bind(s.sala, desde).all(); return J({ sala: s.sala, msgs: r.results.reverse() }) }
        const b = await leerJSON(req), txt = String(b.txt || '').replace(/\s+/g, ' ').trim().slice(0, 300); if (!txt) return err('Escribí algo.');
        const ult = await env.DB.prepare('SELECT ts FROM chat WHERE uid = ? ORDER BY id DESC LIMIT 1').bind(uid).first(); if (ult && Date.now() - ult.ts < 1500) return err('Más despacio 🙂');
        await env.DB.prepare('INSERT INTO chat (sala, uid, nombre, txt, ts) VALUES (?, ?, ?, ?, ?)').bind(s.sala, uid, s.nombre, txt, Date.now()).run();
        return J({ ok: 1 });
      }
      // ---- avisos al celular ----
      if (p === '/api/push/clave') return J({ clave: env.VAPID_PUBLICA || null });
      if (p === '/api/push' && met === 'POST') { const b = await leerJSON(req); if (!b.endpoint || !/^https:\/\//.test(b.endpoint)) return err('Suscripción inválida.'); await env.DB.prepare('INSERT OR REPLACE INTO push (endpoint, uid, creado) VALUES (?, ?, ?)').bind(b.endpoint, uid, Date.now()).run(); return J({ ok: 1 }) }
      if (p === '/api/avisos/ultimo') { const a = await env.DB.prepare('SELECT id, txt, url FROM avisos WHERE uid = ? AND visto = 0 ORDER BY id LIMIT 1').bind(uid).first(); if (a) await env.DB.prepare('UPDATE avisos SET visto = 1 WHERE id = ?').bind(a.id).run(); return J(a || { txt: 'Hay novedades en La Plantilla.' }) }
      // ---- solo para probar (si el servidor está en modo prueba): adelantar el reloj de un país ----
      if (p === '/api/prueba/invitaciones' && met === 'POST' && env.PRUEBA === '1') { await pagarInvitaciones(env, ctx); return J({ ok: 1 }) }
      if (p === '/api/prueba/adelantar' && met === 'POST' && env.PRUEBA === '1') { const b = await leerJSON(req); const co = b.co; const v = await liga(env, co).adelantar({ ...(await base(env, co)), ms: +b.ms || M.DAY }); olvidarLiga(ctx, co); return J({ v }) }
      return err('No existe.', 404);
    } catch (e) { return err('Error del servidor: ' + (e && e.message || e), 500) }
  },
  // Aviso de Mercado Pago (webhook): cuando un pago queda aprobado, se entrega lo comprado.
  async scheduled(ev, env, ctx) {
    if (ev.cron === '0 23 * * *') { // 20:00 en Argentina: a quien todavía no entrenó
      const lista = []; for (const p of M.PAISES) { const u = await liga(env, p.id).sinEntrenar(await base(env, p.id)); u.forEach(x => lista.push({ uid: x, txt: '🏋️ ¡Hoy todavía no entrenaste! Si no entrenás, a las 22 h no jugás.' })) }
      await avisar(env, lista);
      return pagarInvitaciones(env, ctx);
    }
    // Copa de Selecciones: cuando todos los países terminaron la temporada.
    const c = await config(env), infos = await Promise.all(M.PAISES.map(async p => liga(env, p.id).seleccionInfo(await base(env, p.id))));
    const temp = Math.min(...infos.map(x => x.temp)) - 1;
    if (temp < 1 || temp <= c.copaSel || infos.some(x => x.hecha >= temp + 1)) return;
    const res = M.copaSeleccionesCalc(infos.map(x => ({ co: x.co, xi: x.xi, nivel: x.nivel })), c.seed, temp);
    await Promise.all(infos.map(async x => liga(env, x.co).aplicarSeleccion({ ...(await base(env, x.co)), res, xi: x.xi, nivel: x.nivel })));
    await env.DB.prepare("INSERT OR REPLACE INTO config (k, v) VALUES ('copaSel', ?)").bind(String(temp)).run(); CFG = null;
    await premiosLatam(env, temp);
  }
};
