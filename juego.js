// La Plantilla · pantallas del juego (online y modo local).
// El motor (motor.js) hace todas las cuentas; acá solo se muestran las cosas y se mandan las acciones.
(function () {
'use strict';
const M = window.Motor;
const KEY = 'lacarrera_local_v2';
const DAY = M.DAY;
const VEL = 6000, VEL_RAPIDA = 400; // milisegundos por minuto de juego (normal: 9 minutos el partido; prueba: 36 segundos)
const S = { view: null, ligaCo: null, ligaDv: null, toast: null, merc: 'per', mpos: '', xiSel: null, clubDv: 3, crear: null };
let G = null;

// ===================== utilidades =====================
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fm = v => (v < 0 ? '−' : '') + '$ ' + Math.abs(Math.round(v)).toLocaleString('es-AR');
const dec = (v, d = 1) => Number(v).toFixed(d).replace('.', ',');
const $ = s => document.querySelector(s);
const plural = (n, a, b) => `${n} ${n === 1 ? a : b}`;
function toast(t, err) { S.toast = { t, err, until: Date.now() + 4200 }; drawToast() }
function drawToast() { let el = $('#toast'); if (!S.toast || Date.now() > S.toast.until) { if (el) el.remove(); return } if (!el) { el = document.createElement('div'); el.id = 'toast'; el.setAttribute('role', 'status'); document.body.appendChild(el) } el.className = 'toast' + (S.toast.err ? ' err' : ''); el.textContent = S.toast.t }
// ===================== guía de bienvenida =====================
const GUIAS = {
  jug: [['⚽', 'Bienvenido a La Plantilla', 'Sos un jugador de fútbol. Tu meta: ganarte el puesto, subir de división y llegar a Primera.'],
    ['🏋️', 'Entrená todos los días', 'Cada día elegís qué entrenar. Si ese día no entrenás, esa noche no jugás. Si entrenás 7 días seguidos, cobrás un premio.'],
    ['🕙', 'Partido a las 22 h', 'Todos los días hay fecha a las 22:00 (hora de Argentina) y la mirás en vivo. Algunos días también hay copa, a las 19:00.'],
    ['💰', 'Sueldo, tienda y ofertas', 'Cobrás en cada fecha. En la tienda comprás botines, entrenador o representante. Si rendís, te llegan ofertas de clubes mejores.']],
  dt: [['📋', 'Bienvenido, DT', 'Manejás un club: el equipo, la plata y los fichajes. La meta: llegar a Primera.'],
    ['🎨', 'Tu club', 'En "Mi club" ves la caja, hacés obras y le cambiás nombre, escudo y camiseta. Podés invitar ayudantes con un link.'],
    ['🧩', 'Armá el equipo', 'En "Equipo" elegís formación y titulares: tocá dos jugadores para cambiarlos. Si alguien juega fuera de su puesto, rinde 5 puntos menos.'],
    ['🔁', 'Entretiempo y mercado', 'En el entretiempo tenés 5 minutos para hacer hasta 5 cambios. En el mercado fichás personas y jugadores de la IA, y vendés.']]
};
GUIAS.ay = GUIAS.dt;
const guiaVista = r => { try { return localStorage.getItem('lp_guia_' + r) === '1' } catch { return true } };
function drawGuia() {
  let el = $('#guia'); if (!S.guia) { if (el) el.remove(); return }
  const g = GUIAS[S.guia.r], k = S.guia.k, [ico, tit, txt] = g[k];
  if (!el) { el = document.createElement('div'); el.id = 'guia'; document.body.appendChild(el) }
  el.innerHTML = `<div class="guia-in" role="dialog" aria-modal="true"><div class="ico">${ico}</div><h2 style="margin:10px 0 8px">${tit}</h2><p>${txt}</p>
   <div class="puntos">${g.map((_, i) => `<i class="${i === k ? 'on' : ''}"></i>`).join('')}</div>
   <div class="row" style="justify-content:space-between"><button data-guia="saltar">Saltar</button><button class="pri" data-guia="sig">${k < g.length - 1 ? 'Siguiente' : '¡A jugar!'}</button></div></div>`;
}
function abrirGuia(r) { S.guia = { r, k: 0 }; drawGuia() }
function cerrarGuia() { try { localStorage.setItem('lp_guia_' + S.guia.r, '1') } catch { } S.guia = null; drawGuia() }
// ===================== instalar en el celular =====================
addEventListener('beforeinstallprompt', e => { e.preventDefault(); S.instalar = e; if (S.view === 'ajustes') render() });
addEventListener('appinstalled', () => { S.instalar = null; toast('¡Listo! La Plantilla quedó instalada en tu celular.') });
const instalada = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const esIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent);
function cardInstalar() {
  return `<div class="card"><h3>📲 Instalar en el celular</h3>${instalada() ? '<p class="okc">Ya la tenés instalada. ¡Bien!</p>'
    : S.instalar ? '<p class="mut">Queda como una app más, con su ícono, y se abre sin el navegador.</p><button class="pri" data-act="instalar">Instalar La Plantilla</button>'
      : esIOS() ? '<p class="mut">En iPhone: abrila en <b>Safari</b>, tocá el botón <b>Compartir</b> (el cuadrado con la flecha) y elegí <b>"Agregar a inicio"</b>.</p>'
        : '<p class="mut">En Android: abrila en <b>Chrome</b>, tocá los tres puntos (⋮) y elegí <b>"Instalar aplicación"</b> o <b>"Agregar a la pantalla principal"</b>.</p>'}</div>`;
}
function preguntar(txt, si) { S.modal = { txt, si }; drawModal() }
function drawModal() {
  let el = $('#modal'); if (!S.modal) { if (el) el.remove(); return }
  if (!el) { el = document.createElement('div'); el.id = 'modal'; document.body.appendChild(el) }
  el.innerHTML = `<div class="modal-in" role="dialog" aria-modal="true"><p>${esc(S.modal.txt).replace(/\n/g, '<br>')}</p><div class="row"><button class="pri" data-modal="si">Sí</button><button data-modal="no">Cancelar</button></div></div>`;
  el.querySelector('[data-modal="si"]').focus();
}
const dur = ms => { if (ms <= 0) return 'ahora'; const s = Math.floor(ms / 1000), h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60; return h ? `${h} h ${String(m).padStart(2, '0')} min` : `${m}:${String(x).padStart(2, '0')}` };
// La plata del motor viene en números sueltos dentro de los mensajes: se les da formato.
const conPesos = t => String(t).replace(/(\d{3,})/g, m => fm(+m));

// ===================== partida local =====================
// ===================== modo online (servidor en Cloudflare) =====================
// Si la página la sirve el servidor del juego, se juega online: cuenta con correo y clave, y un mundo compartido.
// Si no hay servidor (por ejemplo, abriendo el archivo o en una vista previa), se juega en modo local.
let NET = null; // { uid, email, roles, inicio, beta, prueba, etag: { co: etag } }
const ONLINE = () => !!(G && G.online);
async function api(p, body, metodo) {
  const r = await fetch(p, { method: metodo || (body ? 'POST' : 'GET'), credentials: 'same-origin', headers: body ? { 'Content-Type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined });
  let j = {}; try { j = await r.json() } catch { } if (!r.ok && !j.err) j.err = 'No se pudo conectar con el servidor.'; j._st = r.status; return j;
}
async function bajarLiga(co, forzar) {
  const h = !forzar && NET.etag[co] && G.ligas[co] ? { 'If-None-Match': NET.etag[co] } : {};
  const r = await fetch('/api/liga/' + co, { credentials: 'same-origin', headers: h }); if (r.status === 304) return false;
  if (!r.ok) return false; G.ligas[co] = await r.json(); NET.etag[co] = r.headers.get('ETag'); return true;
}
const paisesMios = () => [...new Set(['jug', 'dt', 'ay'].filter(k => G[k]).map(k => G[k].pais))];
async function entrarOnline() {
  const yo = await api('/api/yo'); if (yo.err) { NET = { login: true, etag: {} }; G = { v: 2, online: 1, ligas: {}, inicio: 0, adel: 0 }; render(); return }
  NET = { uid: yo.uid, email: yo.email, admin: !!yo.admin, precios: yo.precios || {}, roles: yo.roles, inicio: yo.inicio, beta: yo.beta, prueba: yo.prueba, etag: {} };
  G = { v: 2, online: 1, seed: '', inicio: yo.inicio, adel: 0, rol: (G && G.rol) || null, ligas: {} };
  ['jug', 'dt', 'ay'].forEach(k => { if (yo.roles[k]) G[k] = { uid: yo.uid, pais: yo.roles[k] } });
  try { const r = localStorage.getItem('lp_rol'); if (r && G[r]) G.rol = r } catch { }
  await Promise.all(paisesMios().map(co => bajarLiga(co, true)));
  render(); revisarPagoVuelta();
}
// Cada tanto se pide si cambió algo en las ligas (el servidor contesta "sin cambios" casi siempre).
async function sincronizar() {
  if (!ONLINE() || !NET || NET.login) return;
  const cambios = await Promise.all(paisesMios().concat(S.ligaCo && G.ligas[S.ligaCo] ? [S.ligaCo] : []).map(co => bajarLiga(co).catch(() => false)));
  if (cambios.some(Boolean)) { const escribiendo = S.arrastra || S.modal || (document.activeElement && /INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)); if (!escribiendo) render(); else S.pendRender = 1 }
}
// La acción se aplica al toque en el celular (el resultado es el mismo que en el servidor) y se manda al servidor.
function enviarOnline(rol, a) {
  const pais = G[rol].pais;
  api('/api/accion', { rol, a }).then(r => { if (r.err) { toast(conPesos(r.err), 1); bajarLiga(pais, true).then(() => render()) } else bajarLiga(pais).then(c => { if (c) render() }) });
}
async function revisarPagoVuelta() {
  const m = location.hash.match(/^#pago-([a-z0-9]+)$/); if (!m) return; try { history.replaceState(null, '', location.pathname) } catch { }
  toast('Revisando tu pago…');
  for (let i = 0; i < 20; i++) { const r = await api('/api/pago?id=' + m[1]); if (r.estado && r.estado !== 'pendiente') { toast(r.estado === 'entregado' ? '✅ ¡Pago aprobado! Ya es tuyo.' : '⚠️ No se pudo entregar la compra. Si pagaste, te devolvemos la plata.', r.estado !== 'entregado'); await Promise.all(paisesMios().map(co => bajarLiga(co, true))); render(); return } await new Promise(z => setTimeout(z, 3000)) }
  toast('El pago todavía no se acreditó. Cuando Mercado Pago lo apruebe, te llega solo.');
}
async function pagarOnline(tipo, a, txtPrueba) {
  const rol = tipo === 'estilo' ? 'jug' : G.rol === 'ay' ? 'ay' : 'dt';
  const r = await api('/api/pago', { rol, tipo, a }); if (r.err) return toast(conPesos(r.err), 1);
  if (r.link) { location.href = r.link; return }
  toast(r.ok ? txtPrueba : 'No se pudo entregar.', !r.ok); await bajarLiga(G[rol].pais, true); S.edit = null; S.xiSel = null; render();
}
function vistaLogin() {
  const reg = S.registro;
  return `<div class="wrap" style="padding-block:28px 40px;max-width:520px"><h1>La <span class="acc">Plantilla</span></h1>
   <p class="mut">Fútbol latinoamericano: sé jugador o DT. Partidos en vivo todos los días a las 22 h.</p>
   <form class="card grid" style="gap:12px;margin-top:16px" id="flogin">
    <h2>${reg ? 'Crear cuenta' : 'Entrar'}</h2>
    <label>Correo<input id="lmail" type="email" autocomplete="email" required></label>
    <label>Clave<input id="lclave" type="password" autocomplete="${reg ? 'new-password' : 'current-password'}" minlength="6" required></label>
    ${reg ? '<label>Repetí la clave<input id="lclave2" type="password" autocomplete="new-password" minlength="6" required></label>' : ''}
    <button class="pri" type="submit">${reg ? 'Crear mi cuenta' : 'Entrar'}</button>
    <button type="button" data-act="cambiarLogin">${reg ? 'Ya tengo cuenta: entrar' : 'No tengo cuenta: crear una'}</button>
   </form><p class="mut" style="font-size:14px;margin-top:10px">Tu clave se guarda cifrada. Usá una que no uses en otros lados.</p></div>`;
}
document.addEventListener('submit', async ev => {
  if (ev.target.id !== 'flogin') return; ev.preventDefault();
  const email = $('#lmail').value.trim(), clave = $('#lclave').value;
  if (S.registro && clave !== $('#lclave2').value) return toast('Las claves no coinciden.', 1);
  let ref = null; try { ref = localStorage.getItem('lp_ref') } catch { }
  const r = await api(S.registro ? '/api/registro' : '/api/entrar', { email, clave, ref }); if (r.err) return toast(r.err, 1);
  if (S.registro) try { localStorage.removeItem('lp_ref') } catch { }
  toast(S.registro ? '¡Cuenta creada!' : '¡Hola de nuevo!'); await entrarOnline();
});
// Avisos al celular.
async function activarAvisos() {
  try {
    if (!('serviceWorker' in navigator) || !('PushManager' in window)) return toast(esIOS() ? 'En iPhone, primero instalá la app (Compartir → Agregar a inicio) y abrila desde el ícono.' : 'Este navegador no permite avisos.', 1);
    const per = await Notification.requestPermission(); if (per !== 'granted') return toast('No diste permiso para los avisos.', 1);
    const { clave } = await api('/api/push/clave'); if (!clave) return toast('Los avisos todavía no están activados en el servidor.', 1);
    const reg = await navigator.serviceWorker.ready, raw = Uint8Array.from(atob(clave.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
    const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: raw });
    const r = await api('/api/push', sub.toJSON()); if (r.err) return toast(r.err, 1); S.avisosOk = 1; toast('¡Listo! Te vamos a avisar de lo importante.'); render();
  } catch (e) { toast('No se pudieron activar los avisos.', 1) }
}
function cardAvisos() {
  if (!ONLINE()) return '';
  const ok = S.avisosOk || (typeof Notification !== 'undefined' && Notification.permission === 'granted');
  return `<div class="card"><h3>🔔 Avisos</h3><p class="mut">Te avisamos al celular tus goles y el resultado del partido en vivo, si no entrenaste (a las 20 h), si te llega una oferta, cuando arranca tu partido (para los cambios del entretiempo) y otras cosas importantes.</p>${ok ? '<p class="okc">Los avisos están activados en este celular.</p><button class="sm" data-act="avisos">Volver a activarlos</button>' : '<button class="pri" data-act="avisos">Activar avisos</button>'}</div>`;
}
// Chat del vestuario.
async function traerChat() {
  if (!ONLINE() || S.view !== 'vest') return; const rol = rol0();
  const r = await api(`/api/chat?rol=${rol}&desde=${S.chat && S.chat.rol === rol ? S.chat.ult : 0}`); if (r.err) { S.chatErr = r.err; return render() }
  if (!S.chat || S.chat.rol !== rol || S.chat.sala !== r.sala) S.chat = { rol, sala: r.sala, msgs: [], ult: 0 };
  if (r.msgs.length) { S.chat.msgs = S.chat.msgs.concat(r.msgs).slice(-150); S.chat.ult = r.msgs[r.msgs.length - 1].id; const ab = document.activeElement && document.activeElement.id === 'chtxt'; render(); if (ab) { const i = $('#chtxt'); if (i) i.focus() } const box = $('#chbox'); if (box) box.scrollTop = box.scrollHeight }
}
const rol0 = () => rol();
function vistaChat(Lg) {
  if (!ONLINE()) return '<div class="card"><h3>💬 Vestuario</h3><p class="mut">El chat del vestuario funciona cuando el juego está online: ahí hablás con las personas de tu club y con el cuerpo técnico.</p></div>';
  const ch = S.chat && S.chat.rol === rol() ? S.chat : { msgs: [] };
  const c = rol() === 'jug' ? Lg.clubs[Lg.pl[yo().pid].c] : miClubDT();
  if (!c) return '<div class="card"><p class="mut">Cuando tengas club, acá vas a poder hablar con tu vestuario.</p></div>';
  return `<div class="card"><h3>💬 Vestuario de ${esc(c.n)}</h3><p class="mut" style="font-size:14px">Lo ven las personas del plantel, el DT y sus ayudantes. Buena onda, siempre.</p>
   <div id="chbox" class="chat">${ch.msgs.map(m => `<div class="msg ${m.uid === NET.uid ? 'mio' : ''}"><b>${esc(m.nombre)}</b><span>${esc(m.txt)}</span><small>${new Date(m.ts).toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' })}</small></div>`).join('') || '<p class="mut">Todavía no hay mensajes. ¡Arrancá vos!</p>'}</div>
   <form id="fchat" class="row" style="margin-top:10px;flex-wrap:nowrap"><input id="chtxt" maxlength="300" placeholder="Escribí un mensaje…" autocomplete="off" style="flex:1"><button class="pri" type="submit">Mandar</button></form>${S.chatErr ? `<p class="badc">${esc(S.chatErr)}</p>` : ''}</div>`;
}
// Tribuna: chat global. Se lee de la caché de Cloudflare (la base de datos ni se entera) y solo con la pestaña abierta.
const mutes = () => { try { return JSON.parse(localStorage.getItem('lp_mute') || '[]') } catch { return [] } };
async function traerTribuna() {
  if (!ONLINE() || S.view !== 'tribuna') return;
  let r; try { r = await (await fetch('/api/tribuna', { credentials: 'same-origin' })).json() } catch { return }
  if (!r || !r.msgs) return; const ult = r.msgs.length ? r.msgs[r.msgs.length - 1].id : 0;
  if (S.trib && S.trib.ult === ult && S.trib.n === r.msgs.length) return;
  const box0 = $('#trbox'), abajo = !box0 || box0.scrollHeight - box0.scrollTop - box0.clientHeight < 60;
  S.trib = { msgs: r.msgs, ult, n: r.msgs.length }; const ab = document.activeElement && document.activeElement.id === 'trtxt', val = ab ? $('#trtxt').value : null;
  render(); if (ab) { const i = $('#trtxt'); if (i) { i.value = val; i.focus() } } const box = $('#trbox'); if (box && abajo) box.scrollTop = box.scrollHeight;
}
function vistaTribuna() {
  if (!ONLINE()) return '<div class="card"><h3>🌎 Tribuna</h3><p class="mut">La Tribuna es el chat de todo el juego: funciona cuando el juego está online.</p></div>';
  if (!S.trib) { setTimeout(traerTribuna, 0); }
  const mu = mutes(), ms = ((S.trib && S.trib.msgs) || []).filter(m => !mu.includes(m.uid)), hora = ts => new Date(ts).toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' });
  return `<div class="card"><h3>🌎 Tribuna</h3><p class="mut" style="font-size:14px">El chat de todo el juego: jugadores y DTs de todos los países. Sin insultos ni links. Si alguien se zarpa, tocá 🚩 para reportarlo o 🔇 para dejar de verlo.</p>
   <div id="trbox" class="chat">${ms.map(m => `<div class="msg ${m.uid === NET.uid ? 'mio' : ''}"><b${m.dor ? ' style="color:#ffd23f;text-shadow:0 0 6px rgba(255,210,63,.6)"' : ''}>${M.PX[m.pais] ? M.PX[m.pais].f + ' ' : ''}${esc(m.n)}${m.dor ? ' ✨' : ''}</b><span>${esc(m.txt)}</span><small>${hora(m.ts)}${m.uid !== NET.uid ? ` · <button type="button" class="lnk" data-act="trRep" data-id="${m.id}" title="Reportar">🚩</button> <button type="button" class="lnk" data-act="trMute" data-uid="${esc(m.uid)}" title="Dejar de ver">🔇</button>` : ''}${NET.admin ? ` · <button type="button" class="lnk" data-act="trBorrar" data-id="${m.id}">🗑️</button> <button type="button" class="lnk" data-act="trBan" data-id="${m.id}">⛔</button>` : ''}</small></div>`).join('') || `<p class="mut">${S.trib ? 'Todavía no hay mensajes. ¡Arrancá vos!' : 'Cargando…'}</p>`}</div>
   ${tieneRol() ? `<form id="ftrib" class="row" style="margin-top:10px;flex-wrap:nowrap"><input id="trtxt" maxlength="200" placeholder="Escribí en la Tribuna…" autocomplete="off" style="flex:1"><button class="pri" type="submit">Mandar</button></form>` : ''}
   ${mu.length ? `<p class="mut" style="font-size:13px;margin-top:8px">Silenciaste a ${mu.length} ${mu.length === 1 ? 'persona' : 'personas'}. <button type="button" class="lnk" data-act="trUnmute">Volver a ver a todos</button></p>` : ''}</div>`;
}
document.addEventListener('submit', async ev => {
  if (ev.target.id !== 'ftrib') return; ev.preventDefault(); const i = $('#trtxt'), txt = i.value.trim(); if (!txt) return;
  const rl = rol(), r = await api('/api/tribuna/mandar', { rol: rl, pais: G[rl].pais, txt }); if (r.err) return toast(r.err, 1);
  i.value = ''; S.trib = S.trib ? { ...S.trib, ult: -1 } : null; setTimeout(traerTribuna, 300);
});
document.addEventListener('submit', async ev => {
  if (ev.target.id !== 'fchat') return; ev.preventDefault(); const i = $('#chtxt'), txt = i.value.trim(); if (!txt) return;
  i.value = ''; const r = await api('/api/chat', { rol: rol(), txt }); if (r.err) toast(r.err, 1); traerChat();
});

// Pase al exterior: el jugador se muda a la liga de otro país.
async function paseExterior(id) {
  const h = yo(), o = h && h.ofertas.find(x => x.id === id); if (!o) return;
  const de = G.jug.pais;
  if (ONLINE()) { const r = await api('/api/pase', { id }); if (r.err) return toast(r.err, 1); G.jug.pais = r.pais; NET.roles.jug = r.pais; await Promise.all([bajarLiga(r.pais, true), bajarLiga(de, true)]); S.view = 'inicio'; toast(r.msg); render(); return }
  if ((G.dt && G.dt.pais === o.co) || (G.ay && G.ay.pais === o.co)) return toast(`No podés ir a jugar a ${M.PX[o.co].n}: ahí sos DT o ayudante.`, 1);
  const A = LJ(), B = G.ligas[o.co], v = M.puedeLlegar(B, h.uid, o); if (v.err) return toast(v.err, 1);
  const sa = M.salirPais(A, h.uid, id); if (sa.err) return toast(sa.err, 1);
  const r = M.llegarPais(B, sa.pack, sa.o); G.jug.pais = o.co; guardar(); S.view = 'inicio'; toast(r.msg); render();
}

function guardar() { if (G && G.online) return; try { localStorage.setItem(KEY, JSON.stringify(G)) } catch (e) { toast('No se pudo guardar la partida en este navegador.', 1) } }
function cargar() { try { const x = JSON.parse(localStorage.getItem(KEY) || 'null'); if (x && x.v === 2 && x.ligas) return x } catch { } return null }
function nuevoMundo() {
  const seed = 'local-' + Date.now().toString(36);
  const ligas = {}; M.PAISES.forEach(p => ligas[p.id] = M.crearLiga(seed, p.id));
  return { v: 2, seed, inicio: M.proximaHora(Date.now()), adel: 0, jug: null, dt: null, rol: 'jug', ligas };
}
// Roles: jugador (jug), DT dueño (dt) y ayudante de campo (ay, solo con invitación).
const ROLES = [['jug', '⚽ Jugador'], ['dt', '📋 DT'], ['ay', '🧢 Ayudante']];
const rol = () => G[G.rol] ? G.rol : ROLES.map(r => r[0]).find(k => G[k]);
const st = () => rol() === 'ay' ? G.ay : G.dt; // el rol de cuerpo técnico que se está usando
const tieneRol = () => G && (G.jug || G.dt || G.ay);
const L = () => G.ligas[(rol() === 'jug' ? G.jug : st()).pais];
const LJ = () => G.jug && G.ligas[G.jug.pais], LD = () => st() && G.ligas[st().pais];
const yo = () => G.jug ? LJ().hum[G.jug.uid] : null;
const dt = () => st() ? LD().dts[st().uid] : null;
const esDueno = () => { const D = dt(); return D && D.rol !== 'ay' };
const miClubDT = () => { const D = dt(); return D && D.club != null ? LD().clubs[D.club] : null };
const horaFecha = n => G.inicio + (n - 1 - G.adel) * DAY; // a qué hora se juega la fecha número n
function botsJuegan(Lg) { // jugadores de prueba: simulan personas que entran todos los días
  Object.values(Lg.hum).forEach(h => {
    if (!h.bot) return; const r = M.rng(Lg.seed, 'bot', h.uid, Lg.total), p = Lg.pl[h.pid];
    if (r() < .08) return; // a veces faltan
    if (h.en < 10 || p.les) M.accion(Lg, h.uid, { t: 'descansar' });
    else M.accion(Lg, h.uid, { t: 'entrenar', atr: M.ATR[h.pos][Math.floor(r() * 5)][0] });
    if (!h.it.ent && h.plata > 3000) M.accion(Lg, h.uid, { t: 'comprar', id: 'e1' });
    if (!h.it.bot && h.plata > 6000) M.accion(Lg, h.uid, { t: 'comprar', id: 'b1' });
    const o = h.ofertas.slice().sort((a, b) => b.s - a.s)[0];
    if (o && o.s >= h.sueldo * 1.1 && r() < .7) M.accion(Lg, h.uid, { t: 'aceptar', id: o.id });
    if (h.libre && r() < .5) M.accion(Lg, h.uid, { t: 'irme' });
  });
}
// El segundo tiempo arranca 10 minutos después del primero: 4 min y medio de juego + 5 min y medio de entretiempo.
// En el modo prueba el primer tiempo dura 18 segundos y el entretiempo también 5 minutos (hay un botón para arrancar antes).
const HT_MS = 10 * 60000, HT_RAPIDO = 45 * VEL_RAPIDA + 5 * 60000;
function jugarUna(t, vel, t2) { Object.values(G.ligas).forEach(Lg => { botsJuegan(Lg); M.jugarFecha(Lg, t, vel, t2) }) }
const cerrarTiempos = () => {
  const ligas = Object.values(G.ligas), ext = ligas.some(Lg => Lg.medio && M.OFERTAS_K.includes(Lg.ult.k) && Object.keys(Lg.hum).length) ? ligas.map(M.resumenMercado) : null;
  ligas.forEach(Lg => { if (ext) Lg._ext = ext; M.segundoTiempo(Lg); delete Lg._ext });
  const A = ligas[0]; if (A.f === 0 && A.temp > 1 && (G.copa || 0) < A.temp - 1) { M.copaSelecciones(ligas, A.temp - 1); G.copa = A.temp - 1; premiosLatamLocal(ligas, A.temp - 1) }
};
const algunaLiga = () => Object.values(G.ligas)[0];
// Copa nacional: se juega a las 19:00 (3 horas antes de la liga) en los días de las fechas de copa.
const copaHora = () => horaFecha(algunaLiga().total + 1) - M.COPA_ANTES;
function jugarCopas(t, vel) { Object.values(G.ligas).forEach(Lg => { if (!M.copaToca(Lg)) return; botsJuegan(Lg); M.jugarCopa(Lg, t, vel) }) }
function ponerAlDia() {
  if (!G || G.online) return 0; const now = Date.now(), A = algunaLiga(); let n = 0;
  if (A.medio && now >= (A.ult.t2 || 0)) { cerrarTiempos(); n++ }
  if (!A.medio && M.copaToca(A) && now >= copaHora()) { jugarCopas(copaHora(), VEL); n++ }
  const deb = M.debidas(G.inicio, now) + G.adel;
  while (A.total + (A.medio ? 1 : 0) < deb && n < 800) {
    if (A.medio) cerrarTiempos();
    if (M.copaToca(A)) jugarCopas(copaHora(), VEL);
    const t = horaFecha(A.total + 1); jugarUna(t, VEL, t + HT_MS);
    if (now >= t + HT_MS) cerrarTiempos(); n++;
  }
  if (n) guardar(); return n;
}
// En qué momento del partido estamos: primer tiempo, entretiempo (et) o segundo tiempo.
function fase(Lg) {
  const u = Lg && Lg.ult; if (!u || !u.t) return null; const now = Date.now(), m1 = Math.floor((now - u.t) / u.vel);
  if (m1 < 0) return null; if (m1 < 45) return { min: m1 + 1, et: 0 };
  const t2 = u.t2 || u.t + HT_MS; if (now < t2) return { min: 45, et: 1, falta: t2 - now };
  const m2 = 46 + Math.floor((now - t2) / u.vel); return m2 <= 93 ? { min: Math.min(90, m2), et: 0 } : null;
}
function enVivo(Lg) { const f = fase(Lg); return f ? f.min : null }
// La copa no tiene entretiempo con cambios: 90 minutos seguidos.
function faseCopa(Lg) { const u = Lg && Lg.copa && Lg.copa.ult; if (!u || !u.t) return null; const m = Math.floor((Date.now() - u.t) / u.vel); return m >= 0 && m <= 92 ? Math.min(90, m + 1) : null }
const vivoTxt = Lg => { const f = fase(Lg), c = faseCopa(Lg); return f ? (f.et ? 'ENTRETIEMPO' : `EN VIVO · ${f.min}'`) : c ? `COPA · ${c}'` : '' };

// ===================== dibujos: avatar, escudo y camiseta =====================
const PIEL = ['#f3d6bd', '#e2b48c', '#c68a5c', '#9a6440', '#6b4428'];
const CPELO = ['#1b1b1b', '#4a2c17', '#8a5a2b', '#d9b25f', '#b23a1c', '#9e9e9e'];
const PELOS = ['Corto', 'Rapado', 'Rulos', 'Largo', 'Pelado', 'Cresta', 'Al costado', 'Rodete', 'Trenzas', 'Mohicano'];
const BARBAS = ['Sin barba', 'Barba', 'Bigote', 'Candado', 'Barba larga'];
let uidSvg = 0;
function dibujoCamiseta(cam, c1, c2, clip) { // relleno con el diseño, recortado con la forma que se pase
  const id = 'cs' + (++uidSvg);
  const dis = [
    '', `<g fill="${c2}">${[22, 38, 54, 70].map(x => `<rect x="${x}" y="0" width="8" height="100"/>`).join('')}</g>`,
    `<path d="M0 30L30 0L52 0L0 52Z" fill="${c2}" transform="translate(30 30)"/>`,
    `<rect x="50" y="0" width="50" height="100" fill="${c2}"/>`, `<rect x="0" y="80" width="100" height="10" fill="${c2}"/>`,
    `<defs><linearGradient id="g${id}" x1="0" y1="0" x2="0" y2="1"><stop offset=".15" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient></defs><rect width="100" height="100" fill="url(#g${id})"/>`,
    `<g fill="${c2}">${[...Array(100)].map((_, k) => { const x = k % 10, y = Math.floor(k / 10); return (x + y) % 2 ? `<rect x="${x * 10}" y="${y * 10}" width="10" height="10"/>` : '' }).join('')}</g>`,
    `<path d="M14 0L50 44L86 0L98 0L50 58L2 0Z" fill="${c2}"/>`,
    `<g fill="${c2}">${[...Array(13)].map((_, k) => `<rect x="${k * 8 + 2}" y="0" width="3" height="100"/>`).join('')}</g>`][cam || 0] || '';
  return `<defs><clipPath id="${id}">${clip}</clipPath></defs><g clip-path="url(#${id})"><rect width="100" height="100" fill="${c1}"/>${dis}</g>`;
}
function avatar(look, c1, c2, dorsal, sz = 96, cam = 0, traje) {
  const sk = PIEL[look.piel] || PIEL[0], hc = CPELO[look.cpelo] || CPELO[0];
  const hair = [
    `<path d="M31 38C30 20 42 14 50 14C60 14 71 20 69 38C66 28 58 24 50 24C42 24 34 28 31 38Z" fill="${hc}"/>`,
    `<path d="M32 36C32 22 42 18 50 18C59 18 68 22 68 36C64 28 57 26 50 26C43 26 36 28 32 36Z" fill="${hc}" opacity=".55"/>`,
    `<g fill="${hc}">${[[34, 28], [41, 20], [50, 17], [59, 20], [66, 28], [38, 23], [62, 23], [46, 19], [54, 19]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="7"/>`).join('')}</g>`,
    `<path d="M30 52C26 30 36 14 50 14C64 14 74 30 70 52L66 52C67 36 60 25 50 25C40 25 33 36 34 52Z" fill="${hc}"/>`,
    '', `<path d="M45 12C47 8 53 8 55 12L56 30L44 30Z" fill="${hc}"/>`,
    `<path d="M31 38C29 22 38 14 52 14C62 14 71 22 69 36C62 26 50 22 38 26C35 28 33 32 31 38Z" fill="${hc}"/>`,
    `<g fill="${hc}"><path d="M32 36C32 22 42 18 50 18C59 18 68 22 68 36C64 28 57 26 50 26C43 26 36 28 32 36Z"/><circle cx="50" cy="12" r="7"/></g>`,
    `<g fill="${hc}"><path d="M32 36C32 22 42 18 50 18C59 18 68 22 68 36C64 28 57 26 50 26C43 26 36 28 32 36Z"/>${[36, 43, 50, 57, 64].map(x => `<rect x="${x - 1.5}" y="18" width="3" height="14" rx="1.5"/>`).join('')}</g>`,
    `<path d="M44 8C47 4 53 4 56 8L57 32L43 32Z" fill="${hc}"/>`][look.pelo] || '';
  const beard = ['', `<path d="M33 44C34 58 42 62 50 62C58 62 66 58 67 44C64 52 58 55 50 55C42 55 36 52 33 44Z" fill="${hc}" opacity=".9"/>`,
    `<path d="M43 48Q50 45 57 48L56 50Q50 48 44 50Z" fill="${hc}"/>`,
    `<path d="M43 48Q50 45 57 48L56 50Q50 48 44 50Z M45 54Q50 62 55 54L55 58Q50 64 45 58Z" fill="${hc}"/>`,
    `<path d="M32 42C33 64 42 70 50 70C58 70 67 64 68 42C64 54 58 57 50 57C42 57 36 54 32 42Z" fill="${hc}"/>`][look.barba] || '';
  const acc = ['', '<rect x="31" y="26" width="38" height="5" rx="2" fill="#f4f2e8"/>', '<circle cx="68" cy="47" r="2.2" fill="#ffd23f"/>', '<path d="M45 62L48 66L51 62L54 66" stroke="#1b2a4a" stroke-width="1.6" fill="none"/>'][look.acc || 0] || '';
  const torso = '<path d="M12 100C12 78 30 69 50 69C70 69 88 78 88 100Z"/>';
  const ropa = traje ? `<path d="M12 100C12 78 30 69 50 69C70 69 88 78 88 100Z" fill="#20262e"/><path d="M42 70L50 92L58 70Z" fill="#f4f2e8"/><path d="M48 74L50 90L52 74Z" fill="${c1}"/>`
    : `${dibujoCamiseta(cam, c1, c2, torso)}<path d="M40 70L50 80L60 70" fill="none" stroke="${c2}" stroke-width="3"/><text x="50" y="96" text-anchor="middle" font-family="Barlow Condensed,sans-serif" font-weight="700" font-size="15" fill="${c2}" stroke="${c1}" stroke-width=".6">${+dorsal || ''}</text>`;
  return `<svg width="${sz}" height="${sz}" viewBox="0 0 100 100" role="img" aria-label="Avatar" style="flex:none;background:#0a2219;border-radius:50%">${ropa}
  <rect x="44" y="55" width="12" height="16" rx="4" fill="${sk}"/><circle cx="32" cy="42" r="4" fill="${sk}"/><circle cx="68" cy="42" r="4" fill="${sk}"/>
  <ellipse cx="50" cy="40" rx="18" ry="21" fill="${sk}"/>${hair}
  <circle cx="43" cy="40" r="2.2" fill="#1a1a1a"/><circle cx="57" cy="40" r="2.2" fill="#1a1a1a"/>
  <path d="M40 35L46 34M54 34L60 35" stroke="${hc}" stroke-width="1.6" stroke-linecap="round"/>${beard}${acc}
  <path d="M45 51Q50 54 55 51" stroke="#5a2a1a" stroke-width="1.6" fill="none" stroke-linecap="round"/></svg>`;
}
const FORMAS = ['<path d="M50 4L92 16C92 58 76 82 50 96C24 82 8 58 8 16Z"/>', '<circle cx="50" cy="50" r="45"/>', '<path d="M50 3L97 50L50 97L3 50Z"/>',
  '<path d="M50 4L90 27L90 73L50 96L10 73L10 27Z"/>', '<path d="M8 8L29 15L50 5L71 15L92 8L90 50C86 76 70 88 50 96C30 88 14 76 10 50Z"/>'];
const estrella = (cx, cy, r) => 'M' + [...Array(10)].map((_, k) => { const a = -Math.PI / 2 + k * Math.PI / 5, rr = k % 2 ? r * .45 : r; return `${(cx + Math.cos(a) * rr).toFixed(1)} ${(cy + Math.sin(a) * rr).toFixed(1)}` }).join('L') + 'Z';
const SIMBOLOS = ['', '<path d="M50 30L55.9 42.1L69 43.8L59.5 53L61.8 66L50 59.8L38.2 66L40.5 53L31 43.8L44.1 42.1Z"/>', '<circle cx="50" cy="50" r="15" fill="#fff" stroke="#111" stroke-width="2"/><path d="M50 41L57 46L54.5 54L45.5 54L43 46Z" fill="#111"/>',
  '<circle cx="50" cy="50" r="9"/><g stroke-width="4" stroke-linecap="round">' + [0, 45, 90, 135, 180, 225, 270, 315].map(a => { const r = a * Math.PI / 180; return `<line x1="${50 + Math.cos(r) * 13}" y1="${50 + Math.sin(r) * 13}" x2="${50 + Math.cos(r) * 20}" y2="${50 + Math.sin(r) * 20}"/>` }).join('') + '</g>',
  '<path d="M54 28L38 54L49 54L45 72L62 44L51 44Z"/>', '<path d="M32 62L30 38L41 48L50 34L59 48L70 38L68 62Z"/>',
  '<path d="M37 30H63V38C63 48 58 54 53 56V63H60V69H40V63H47V56C42 54 37 48 37 38ZM29 32H37V41C32 41 29 37 29 32ZM63 32H71C71 37 68 41 63 41Z"/>',
  '<path d="M50 26C59 37 66 44 64 56C62 66 56 72 50 72C42 72 36 66 36 58C36 50 42 46 44 38C46 44 48 46 50 47C53 40 51 33 50 26Z"/>',
  '<path d="M47 26H53V32H59V37H53V64C58 63 62 60 64 55L60 54L68 46L70 58L67 56C64 65 58 70 50 70C42 70 36 65 33 56L30 58L32 46L40 54L36 55C38 60 42 63 47 64V37H41V32H47Z"/>',
  '<path d="M31 70V38H38V44H44V38H50V44H56V38H62V44H69V38V70H57V60C57 55 43 55 43 60V70Z"/>',
  `<path d="${estrella(33, 55, 9)}${estrella(50, 42, 11)}${estrella(67, 55, 9)}"/>`];
function escudo(c, sz = 18) {
  const e = c.esc || { f: 0, d: 0, s: 0 }, forma = FORMAS[e.f] || FORMAS[0], id = 'es' + (++uidSvg);
  const dis = ['', `<rect x="38" y="0" width="24" height="100" fill="${c.c2}"/>`, `<path d="M0 20L20 0L100 80L80 100Z" fill="${c.c2}"/>`, `<rect x="50" y="0" width="50" height="100" fill="${c.c2}"/>`][e.d] || '';
  const fondoSim = e.d ? '#111' : c.c2, sim = SIMBOLOS[e.s];
  const centro = sim ? `<g fill="${fondoSim}" stroke="${fondoSim}">${sim}</g>`
    : `<text x="50" y="${e.f === 0 ? 58 : 60}" text-anchor="middle" font-family="Barlow Condensed,sans-serif" font-weight="700" font-size="${(c.sh || '').length > 2 ? 26 : 32}" fill="${e.d ? '#fff' : c.c2}" stroke="${e.d ? '#111' : 'none'}" stroke-width="1.5" paint-order="stroke">${esc(c.sh)}</text>`;
  return `<svg width="${sz}" height="${sz}" viewBox="0 0 100 100" aria-hidden="true" style="flex:none;vertical-align:middle"><defs><clipPath id="${id}">${forma}</clipPath></defs><g clip-path="url(#${id})"><rect width="100" height="100" fill="${c.c1}"/>${dis}</g>${centro}${forma.replace('/>', ` fill="none" stroke="${c.c2}" stroke-width="5"/>`)}</svg>`;
}
function camisetaGrande(c, sz = 120) {
  const forma = '<path d="M30 8L42 4Q50 12 58 4L70 8L94 24L84 42L74 36L74 96L26 96L26 36L16 42L6 24Z"/>';
  return `<svg width="${sz}" height="${sz}" viewBox="0 0 100 100" aria-label="Camiseta">${dibujoCamiseta(c.cam, c.c1, c.c2, forma)}${forma.replace('/>', ` fill="none" stroke="rgba(0,0,0,.35)" stroke-width="1.5"/>`)}<text x="50" y="66" text-anchor="middle" font-family="Barlow Condensed,sans-serif" font-weight="700" font-size="26" fill="${c.c2}" stroke="${c.c1}" stroke-width="1" paint-order="stroke">10</text></svg>`;
}
const clubTxt = (Lg, id) => { const c = Lg.clubs[id]; return `<span class="cl">${escudo(c)} ${esc(c.n)}</span>` };

// ===================== textos del partido =====================
function evTxt(Lg, e, m) {
  const [, t, s, a, b] = e, P = i => i == null ? '' : esc(Lg.pl[i].n) + (Lg.pl[i].h ? ' 👤' : ''), club = esc(Lg.clubs[s ? m.a : m.h].sh);
  if (t === 'gol') return `⚽ ¡Gol de <b>${P(a)}</b> (${club})!${b != null ? ` <span class="mut">Asistencia de ${P(b)}.</span>` : ''}`;
  if (t === 'ata') return `🧤 Remate de ${P(a)} (${club}), atajó ${P(b)}.`;
  if (t === 'pal') return `🥅 ¡${P(a)} (${club}) la tiró al palo!`;
  if (t === 'afu') return `↗️ ${P(a)} (${club}) remató afuera.`;
  if (t === 'ama') return `🟨 Amarilla para ${P(a)} (${club}).`;
  if (t === 'roja') return `🟥 ¡Roja${b ? ' directa' : ' (doble amarilla)'} para ${P(a)} (${club})! Se va expulsado.`;
  if (t === 'les') return `🚑 ${P(a)} (${club}) se lesionó.`;
  if (t === 'clv') return `⚡ <b>Momento clave de ${P(a)}</b> (${club}): ${(M.CLAVE_OP.ata[e[5]] || M.CLAVE_OP.arq[e[5]] || M.CLAVE_OP.def[e[5]] || { n: '' }).n.replace(/^\S+\s/, '').toLowerCase()} · ${b ? '¡salió bien!' : 'no salió'}`;
  if (t === 'qui') return `🛡️ ¡Cruce salvador de ${P(a)} (${club})!`;
  if (t === 'cam') return `🔁 Cambio en ${club}: entra ${P(a)}${b != null ? `, sale ${P(b)}` : ''}.`;
  return '';
}
const golesHasta = (m, min) => { const g = [0, 0]; m.ev.forEach(e => { if (e[1] === 'gol' && e[0] <= min) g[e[2]]++ }); return g };

// ===================== marco de la página =====================
const TABS = {
  jug: [['inicio', 'Mi jugador'], ['vivo', 'Partido'], ['club', 'Mi club'], ['vest', '💬'], ['tribuna', '🌎 Tribuna'], ['liga', 'Liga'], ['tienda', 'Tienda'], ['carrera', 'Carrera'], ['ajustes', '⚙️']],
  ay: [['dtclub', 'Mi club'], ['equipo', 'Equipo'], ['mercado', 'Mercado'], ['vivo', 'Partido'], ['vest', '💬'], ['tribuna', '🌎 Tribuna'], ['liga', 'Liga'], ['dtcarrera', 'Carrera'], ['ajustes', '⚙️']],
  dt: [['dtclub', 'Mi club'], ['equipo', 'Equipo'], ['mercado', 'Mercado'], ['vivo', 'Partido'], ['vest', '💬'], ['tribuna', '🌎 Tribuna'], ['liga', 'Liga'], ['dtcarrera', 'Carrera'], ['ajustes', '⚙️']]
};
function render() {
  if (S.perfil) { document.getElementById('app').innerHTML = vistaPerfilPag(); return }
  setTimeout(revisarMomento, 0);
  const app = $('#app');
  if (ONLINE() && NET && NET.login) { app.innerHTML = vistaLogin(); drawToast(); return }
  if (ONLINE() && paisesMios().some(co => !G.ligas[co])) { app.innerHTML = '<div class="wrap" style="padding-block:40px"><h1>La Plantilla</h1><p class="mut">Cargando…</p></div>'; return }
  if (!tieneRol() || S.crear) { app.innerHTML = vistaCrear(); drawToast(); return }
  ponerAlDia();
  const r = rol(), Lg = L(), live = enVivo(Lg) || faseCopa(Lg), tabs = TABS[r];
  if (S.view !== 'amistoso' && !tabs.some(t => t[0] === S.view)) S.view = tabs[0][0];
  const V = { inicio: vistaInicio, vivo: vistaVivo, club: vistaClub, liga: vistaLiga, tienda: vistaTienda, carrera: vistaCarrera, vest: vistaChat, tribuna: vistaTribuna, amistoso: vistaAmistoso, ajustes: vistaAjustes, dtclub: vistaDTClub, equipo: vistaEquipo, mercado: vistaMercado, dtcarrera: vistaDTCarrera }[S.view];
  const cDT = r !== 'jug' ? miClubDT() : null, plata = r !== 'jug' ? (cDT ? cDT.caja : null) : yo().plata, h = yo();
  if (!S.guia && !guiaVista(r)) setTimeout(() => { if (!S.guia && !guiaVista(rol())) abrirGuia(rol()) }, 300);
  app.innerHTML = `<header class="top"><div class="wrap in"><span class="logo">La <b>Plantilla</b></span>${ONLINE() ? '' : '<span class="chip a">Modo local</span>'}
    ${live ? `<span class="live">${vivoTxt(Lg)}</span>` : `<span class="mut" style="font-size:14px">Próxima fecha en <b data-cd>${dur(horaFecha(Lg.total + 1) - Date.now())}</b></span>`}
    <span style="margin-left:auto" class="row">${ROLES.filter(x => G[x[0]]).length > 1 ? `<span class="opts">${ROLES.filter(x => G[x[0]]).map(([k, n]) => `<button class="sm ${r === k ? 'sel' : ''}" data-rol="${k}">${n}</button>`).join('')}</span>` : ''}<span class="chip">${plata == null ? 'Sin club' : (r !== 'jug' ? 'Caja ' : '') + fm(plata)}</span></span></div></header>
    <nav class="tabs" aria-label="Secciones"><div class="wrap in">${tabs.map(([k, n]) => `<button class="${S.view === k ? 'on' : ''}" data-go="${k}">${k === 'vivo' && live ? 'En vivo' : n}${k === 'inicio' && h && h.ofertas.length ? ' <span class="badge">' + h.ofertas.length + '</span>' : ''}</button>`).join('')}</div></nav>
    <main class="wrap">${S.view === 'inicio' || S.view === 'dtclub' ? extrasInicio(Lg) : ''}${V(Lg)}${S.view === 'inicio' || S.view === 'dtclub' ? cardAmistosoAbajo(Lg) : ''}</main>`;
  drawToast();
}

// ===================== crear jugador o DT =====================
function buscarInvitacion(code) { if (!G) return null; for (const Lg of Object.values(G.ligas || {})) { const c = Lg.clubs.find(x => x.dt && x.inv && x.inv.code === code && x.inv.hasta >= Lg.total); if (c) return { Lg, c } } return null }
function nuevoCrear(papel) {
  const otro = papel === 'dt' ? G && G.jug : G && G.dt, pais = M.PAISES.find(p => !otro || p.id !== otro.pais).id;
  return { papel, pos: 'DEL', sueno: 'primera', look: { piel: 1, pelo: 0, cpelo: 0, barba: 0 }, extra: {}, pais, nombre: '', uid: (papel === 'dt' ? 'dt-' : papel === 'ay' ? 'ay-' : 'yo-') + Date.now().toString(36) };
}
function vistaCrear() {
  if (!S.crear) S.crear = nuevoCrear(null);
  const c = S.crear, otro = c.papel === 'dt' ? G && G.jug : G && G.dt;
  const volver = tieneRol() ? '<button data-act="cancelarCrear">Volver</button>' : '';
  if (c.papel === 'ay') {
    const inv = buscarInvitacion(c.code), D = inv && inv.Lg.dts[inv.c.dt];
    const no = !inv ? 'Esa invitación no existe o ya venció. Pedile al DT un link nuevo. (En el modo de prueba, el link solo funciona en el mismo navegador donde se creó.)'
      : G.ay ? 'Ya sos ayudante de campo de otro club. En el modo de prueba se puede tener un solo ayudante.'
        : G.jug && G.jug.pais === inv.Lg.co ? `Sos jugador en ${M.PX[inv.Lg.co].n}: no podés ser ayudante en el mismo país.` : '';
    if (no) return `<div class="wrap" style="padding-block:24px 40px"><h1>Invitación de ayudante</h1><p class="badc" style="max-width:640px">${no}</p><div class="row">${volver || '<button data-act="cambiarPapel">Ir al inicio</button>'}</div></div>`;
    c.pais = inv.Lg.co;
    return `<div class="wrap" style="padding-block:24px 40px"><h1>Te invitaron a ser <span class="acc">ayudante de campo</span></h1>
    <div class="card row" style="margin-top:14px">${escudo(inv.c, 56)}<div><h2>${esc(inv.c.n)}</h2><span class="mut">${M.PX[inv.Lg.co].f} ${M.PX[inv.Lg.co].n} · ${M.DIVS[inv.c.dv]} División · DT: ${esc(D.nombre)}</span></div></div>
    <p class="mut" style="max-width:660px;margin-top:12px">Como ayudante vas a poder elegir la formación, los titulares y la táctica, y manejar el mercado de pases. Comprar o dejar el club, cambiarle el nombre y hacer obras es solo del DT.</p>
    <div class="grid g2" style="margin-top:12px;align-items:start"><div class="card grid" style="gap:14px"><label>Tu nombre<input id="cnom" maxlength="28" placeholder="Por ejemplo: Profe Gómez" value="${esc(c.nombre || '')}"></label></div>
    <div class="card grid" style="gap:14px"><div class="row" style="justify-content:center">${avatar(c.look, inv.c.c1, inv.c.c2, 0, 120, 0, true)}</div>
     <div><div class="lab">Piel</div><div class="opts">${PIEL.map((col, i) => `<button class="sw ${c.look.piel === i ? 'sel' : ''}" style="background:${col}" data-look="piel" data-v="${i}" aria-label="Tono de piel ${i + 1}"></button>`).join('')}</div></div>
     <div><div class="lab">Pelo</div><div class="opts">${PELOS.map((n, i) => `<button class="${c.look.pelo === i ? 'sel' : ''}" data-look="pelo" data-v="${i}">${n}</button>`).join('')}</div></div></div></div>
    <div class="row" style="margin-top:16px"><button class="pri" data-act="crear">Aceptar la invitación</button>${volver}</div></div>`;
  }
  if (!c.papel) return `<div class="wrap" style="padding-block:24px 40px"><h1>La <span class="acc">Plantilla</span></h1>
    <p class="mut" style="max-width:660px">Un mundo de fútbol latinoamericano con una fecha por día a las 22:00 de Argentina. ¿Cómo querés jugar?</p>
    <div class="grid g2" style="margin-top:12px">
     <button class="card pick" data-papel="jug"><span style="font-size:40px">⚽</span><h2>Ser jugador</h2><span class="mut">Entrás gratis en un club de Tercera o Cuarta. Entrenás todos los días para jugar, cobrás tu sueldo y vas subiendo con ofertas de clubes mejores.</span></button>
     <button class="card pick" data-papel="dt"><span style="font-size:40px">📋</span><h2>Ser DT</h2><span class="mut">Comprás un club de Segunda (US$ ${M.PRECIO_USD[1]}), Tercera o Cuarta (US$ ${M.PRECIO_USD[3]}). Elegís el equipo, fichás jugadores, manejás la caja y le ponés nombre, escudo y camiseta. La meta: llegar a Primera.</span></button>
    </div>${volver ? `<div class="row" style="margin-top:14px">${volver}</div>` : ''}</div>`;
  const P = M.ATR[c.pos]; c.extra = c.extra || {}; Object.keys(c.extra).forEach(k => { if (!P.find(x => x[0] === k)) delete c.extra[k] });
  const usados = Object.values(c.extra).reduce((a, b) => a + b, 0), quedan = M.PUNTOS_INICIO - usados;
  const opt = (k, arr, cur, lab) => `<div><div class="lab">${lab}</div><div class="opts">${arr.map((n, i) => `<button class="${cur === i ? 'sel' : ''}" data-look="${k}" data-v="${i}">${n}</button>`).join('')}</div></div>`;
  const esJug = c.papel === 'jug';
  if (esJug && c.paso === 'ofertas') {
    const Lg = G.ligas[c.pais], ofs = M.ofertasIniciales(Lg, c.uid, c.pos), CH = { alta: ['y', 'Alta'], media: ['a', 'Media'], baja: ['n', 'Baja'] };
    return `<div class="wrap" style="padding-block:24px 40px"><h1>📩 Te llegaron <span class="acc">3 ofertas</span></h1>
    <p class="mut" style="max-width:660px">${esc(c.nombre)}, ${M.POSN[c.pos].toLowerCase()} de ${M.PX[c.pais].f} ${M.PX[c.pais].n}. Elegí con qué club querés empezar tu carrera. Fijate el sueldo, cuántas personas hay en el plantel y qué chances tenés de ser titular.</p>
    <div class="grid g3" style="margin-top:16px">${ofs.map(o => { const cl = Lg.clubs[o.c], ch = CH[o.chance]; return `<div class="card grid" style="gap:10px;align-content:start">
      <div class="row">${escudo(cl, 52)}<div><h3 style="margin:0">${esc(cl.n)}</h3><span class="mut">${M.DIVS[cl.dv]} División</span></div></div>
      <div class="big acc">${fm(o.s)}<span class="mut" style="font-size:16px;font-family:Barlow"> por fecha</span></div>
      <div>👤 ${o.personas ? plural(o.personas, 'persona', 'personas') + ' en el plantel' : 'Todavía no hay personas: serías el primero'}</div>
      <div>Chances de ser titular: <span class="chip ${ch[0]}">${ch[1]}</span><br><span class="mut" style="font-size:14px">El titular más flojo de tu puesto tiene nivel ${o.peor}.</span></div>
      <button class="pri" data-act="firmar" data-cid="${o.c}">Firmar con ${esc(cl.n)}</button></div>` }).join('')}</div>
    <div class="row" style="margin-top:16px"><button data-act="volverCrear">Volver y cambiar algo</button></div></div>`;
  }
  return `<div class="wrap" style="padding-block:24px 40px"><h1>${esJug ? 'Creá tu jugador' : 'Creá tu DT'}</h1>
  <p class="mut" style="max-width:660px">${esJug ? 'Empezás gratis en la <b>Tercera o Cuarta División</b> de tu país con nivel 45. Hay una fecha todos los días: para jugar tenés que entrenar ese mismo día, y si hay jugadores mejores en tu puesto, juegan ellos. Segunda, Tercera y Cuarta tienen el mismo nivel; para llegar a Primera hay que ser muy bueno.' : `Vas a comprar un club de <b>Segunda</b> (US$ ${M.PRECIO_USD[1]}) o de <b>Tercera o Cuarta</b> (US$ ${M.PRECIO_USD[3]}). Los de Primera no se venden: la meta es llegar ascendiendo.`}
   ${otro ? `<br>Como ya sos ${c.papel === 'dt' ? 'jugador' : 'DT'} en ${M.PX[otro.pais].n}, tenés que elegir otro país (así nadie se ficha a sí mismo).` : ''}</p>
  <div class="grid g2" style="margin-top:12px">
   <div class="card grid" style="gap:14px">
    <label>Nombre<input id="cnom" maxlength="28" placeholder="${esJug ? 'Por ejemplo: Tomás Benítez' : 'Por ejemplo: Profe Ramírez'}" value="${esc(c.nombre || '')}"></label>
    <label>País (${esJug ? 'jugás' : 'dirigís'} en la liga de ese país)<select id="cpais">${M.PAISES.filter(p => !otro || p.id !== otro.pais).map(p => `<option value="${p.id}" ${c.pais === p.id ? 'selected' : ''}>${p.f} ${p.n}</option>`).join('')}</select></label>
    ${esJug ? `<div><div class="lab">🌟 Tu sueño</div><div class="opts">${Object.entries(M.SUENOS).map(([k, x]) => `<button class="${c.sueno === k ? 'sel' : ''}" data-csue="${k}">${x.e} ${x.n}</button>`).join('')}</div></div>` : ''}
    ${esJug ? `<div><div class="lab">Posición</div><div class="opts">${M.POS.map(p => `<button class="${c.pos === p ? 'sel' : ''}" data-cpos="${p}">${M.POSN[p]}</button>`).join('')}</div></div>
    <div><div class="lab">Repartí ${M.PUNTOS_INICIO} puntos entre tus atributos · <b class="${quedan ? 'acc' : 'okc'}">te ${quedan === 1 ? 'queda' : 'quedan'} ${quedan}</b></div>
     <div class="grid" style="gap:6px">${P.map(([k, n]) => { const v = c.extra[k] || 0; return `<div class="row" style="justify-content:space-between;gap:8px"><span>${n}</span><span class="row" style="gap:6px"><button class="sm" data-pto="${k}" data-d="-1" ${v ? '' : 'disabled'} aria-label="Sacar un punto a ${n}">−</button><b style="min-width:52px;text-align:center">${M.NIVEL_INICIAL + v}</b><button class="sm" data-pto="${k}" data-d="1" ${quedan ? '' : 'disabled'} aria-label="Sumar un punto a ${n}">+</button></span></div>` }).join('')}</div></div>
    <p class="mut" style="margin:0;font-size:14px">El número de camiseta te lo da el club, al azar.</p>` : ''}
   </div>
   <div class="card grid" style="gap:14px">
    <div class="row" style="justify-content:center">${avatar(c.look, '#ffd23f', '#0b2a1f', 0, 150, 0, !esJug)}</div>
    <div><div class="lab">Piel</div><div class="opts">${PIEL.map((col, i) => `<button class="sw ${c.look.piel === i ? 'sel' : ''}" style="background:${col}" data-look="piel" data-v="${i}" aria-label="Tono de piel ${i + 1}"></button>`).join('')}</div></div>
    ${opt('pelo', PELOS, c.look.pelo, 'Pelo')}
    <div><div class="lab">Color de pelo</div><div class="opts">${CPELO.map((col, i) => `<button class="sw ${c.look.cpelo === i ? 'sel' : ''}" style="background:${col}" data-look="cpelo" data-v="${i}" aria-label="Color de pelo ${i + 1}"></button>`).join('')}</div></div>
    ${opt('barba', BARBAS, c.look.barba, 'Cara')}
   </div>
  </div>
  <div class="row" style="margin-top:16px"><button class="pri" data-act="${esJug ? 'verOfertas' : 'crear'}">${esJug ? 'Ver mis ofertas' : 'Crear mi DT'}</button><button data-act="cambiarPapel">Elegir otro rol</button>${volver}</div>
  <p class="mut" style="margin-top:12px;font-size:14px">${ONLINE() ? 'Todo se guarda en tu cuenta: entrás desde cualquier celular o compu.' : 'Modo local: todo se guarda en este navegador. Nadie más lo ve.'}</p></div>`;
}

// ===================== jugador =====================
function estadoTitular(Lg, h) {
  const p = Lg.pl[h.pid], c = Lg.clubs[p.c], hoy = h.hoy && h.hoy.n === M.proxima(Lg);
  if (p.les > 0) return '<span class="chip n">Lesionado</span>';
  const tit = M.alineacion(Lg, c.id).xi.includes(p.id);
  if (!M.enCondiciones(Lg, h)) return `${tit ? '<span class="chip a">Jugás de suplente de emergencia</span>' : '<span class="chip n">Hoy no jugás</span>'} <span class="mut" style="font-size:14px">Para jugar tenés que entrenar el mismo día${tit ? ': igual vas a jugar porque no hay otro disponible en tu puesto' : ''}. ${hoy ? 'Hoy descansaste.' : '¡Entrená antes de las 22:00!'}</span>`;
  const quien = c.dt ? `Lo decide el DT${M.dtActivo(Lg, c) ? '' : ' (el cuerpo técnico no está entrando: el equipo se arma automático)'}.` : 'Lo decide la IA: juegan los mejores de cada puesto que entrenaron hoy.';
  return `${tit ? '<span class="chip y">Vas de titular</span>' : '<span class="chip n">Vas al banco</span>'} <span class="mut" style="font-size:14px">${quien}${!tit && !c.dt ? ' Entrená para superar al titular de tu puesto o esperá ofertas.' : ''}</span>`;
}
// ---- Amistoso de práctica: se juega solo en este celular (no usa el servidor ni cuenta para la tabla) ----
const AM_MIN = 650; // milisegundos por minuto de partido: unos 60 segundos en total
function clubPropio(Lg) { if (rol() === 'jug') { const h = yo(); return h ? Lg.pl[h.pid].c : null } const c = miClubDT(); return c ? c.id : null }
// Tarjetas que se pliegan: se recuerda cuáles abrió cada uno.
const PL = new Set((() => { try { return JSON.parse(localStorage.getItem('lp_pl') || '[]') } catch { return [] } })());
function pleg(key, html, res) {
  const m = html && html.match(/^\s*<div class="card\s*"([^>]*)>\s*(<h3[^>]*>[\s\S]*?<\/h3>)([\s\S]*)<\/div>\s*$/); if (!m) return html || '';
  return `<details class="card pl" data-pl="${key}"${m[1]}${PL.has(key) ? ' open' : ''}><summary>${m[2]}${res ? `<span class="plr">${res}</span>` : ''}</summary>${m[3]}</details>`;
}
document.addEventListener('toggle', e => { const d = e.target; if (!d || !d.dataset || !d.dataset.pl) return; d.open ? PL.add(d.dataset.pl) : PL.delete(d.dataset.pl); try { localStorage.setItem('lp_pl', JSON.stringify([...PL])) } catch { } }, true);
// Lista larga: muestra las primeras y el resto en "Ver más".
const verMas = (items, n, txt = 'Ver más') => items.length <= n ? items.join('') : items.slice(0, n).join('') + `<details class="mas"><summary>${txt} (${items.length - n})</summary>${items.slice(n).join('')}</details>`;
function cardAmistoso(Lg) {
  const cid = clubPropio(Lg); if (cid == null) return '';
  return `<div class="card"><h3>⚽ Amistoso de práctica</h3><p class="mut">Jugá ya un partido contra un club de tu división para ver cómo es. No cuenta para la tabla ni para tu nivel: el de verdad es todos los días a las 22 h.</p><button class="pri" data-act="amistoso">Jugar un amistoso</button></div>`;
}
function vistaAmistoso(Lg) {
  const A = S.amis; if (!A) return cardAmistoso(Lg);
  const m = A.m, el = (A.pausa || Date.now()) - A.t0, min = Math.min(90, Math.floor(el / AM_MIN) - (el > 45 * AM_MIN ? 3 : 0)), fin = el > 96 * AM_MIN, et = !fin && min >= 45 && el < 48 * AM_MIN;
  const ch = Lg.clubs[m.h], ca = Lg.clubs[m.a], n = i => esc(apellido(Lg.pl[i].n)) + (Lg.pl[i].h ? ' 👤' : '');
  const ev = m.ev.filter(e => e[1] !== 'les' && e[0] <= (fin ? 99 : min)), g = [0, 1].map(s => ev.filter(e => e[1] === 'gol' && e[2] === s).length);
  const txt = e => ({ gol: () => `⚽ <b>¡Gol de ${n(e[3])}!</b>${e[4] != null ? ` <span class="mut">(asistencia de ${n(e[4])})</span>` : ''}`, ata: () => `🧤 ${n(e[4])} le ataja a ${n(e[3])}`, pal: () => `💥 ¡Palo! Remate de ${n(e[3])}`, afu: () => `↗️ Afuera, ${n(e[3])}`, clv: () => `⚡ <b>Momento clave de ${n(e[3])}</b>: ${e[4] ? '¡salió bien!' : 'no salió'}`, qui: () => `🛡️ ¡Cruce salvador de ${n(e[3])}!`, ama: () => `🟨 Amarilla para ${n(e[3])}`, roja: () => `🟥 <b>¡Roja${e[4] ? ' directa' : ' (doble amarilla)'} para ${n(e[3])}!</b> Se va expulsado.` }[e[1]] || (() => ''))();
  const h = rol() === 'jug' ? yo() : null, mia = h && m.rat[h.pid];
  return `<div class="card"><h3>${A.titulo || '⚽ Amistoso de práctica'}</h3>
   <div class="row" style="justify-content:center;gap:14px;font-size:22px;margin:8px 0">${escudo(ch, 34)} <b>${esc(ch.sh)}</b> <b style="font-size:34px">${g[0]} - ${g[1]}</b> <b>${esc(ca.sh)}</b> ${escudo(ca, 34)}</div>
   <p class="mut" style="text-align:center">${fin ? 'Final del partido' : et ? 'Entretiempo' : `Minuto ${Math.max(1, min)}'`} · ${esc(ch.n)} vs ${esc(ca.n)}</p>
   ${!fin ? canchaVivo(Lg, m, Math.max(1, min), mm => A.t0 + (mm + (mm > 45 ? 3 : 0)) * AM_MIN) : ''}
   ${A.pausa ? claveAmistoso(Lg, A) : ''}
   <div class="chat" style="max-height:40vh">${ev.slice().reverse().map(e => `<div class="msg" style="max-width:100%"><small>${e[0]}' · ${esc((e[2] ? ca : ch).sh)}</small><span>${txt(e)}</span></div>`).join('') || '<p class="mut">Arrancó el partido…</p>'}</div>
   ${fin ? `<p style="margin-top:12px">⭐ Figura: <b>${esc(Lg.pl[m.fig].n)}</b> (${String(m.rat[m.fig]).replace('.', ',')})${mia ? ` · Tu calificación: <b>${String(mia).replace('.', ',')}</b>` : ''}</p>
    ${A.titulo ? '' : `<p class="okc">Esta noche a las 22 h se juega en serio. ${rol() === 'jug' ? 'Para jugar, acordate de <b>entrenar hoy</b>.' : 'Armá tu formación en <b>Equipo</b> y, en el entretiempo, tenés 5 minutos para hacer cambios.'}</p>
`}<div class="row">${A.titulo ? '' : '<button class="pri" data-act="amistoso">Jugar otro</button>'}<button data-act="amisFin">Volver</button></div>` : `<div class="row" style="margin-top:10px"><button data-act="amisFin">Salir del amistoso</button></div>`}</div>${fin ? resumenPartido(Lg, m, 1) : ''}`;
}
// ---- Resumen del partido terminado: estadísticas de los dos equipos y cómo jugó cada uno ----
function datosPartido(Lg, m, amis) {
  const jug = m.jug || m.xi, ev = m.ev.filter(e => e[1] !== 'cam' && !(amis && e[1] === 'les')), /* en el amistoso no hay lesiones de verdad */ cnt = (t, s, k = 3) => ev.filter(e => e[1] === t && e[2] === s).length;
  const est = [0, 1].map(s => ({ goles: cnt('gol', s), remates: ['gol', 'ata', 'pal', 'afu'].reduce((a, t) => a + cnt(t, s), 0), arco: cnt('gol', s) + cnt('ata', s), palos: cnt('pal', s), atajadas: cnt('ata', 1 - s), ama: cnt('ama', s), roja: cnt('roja', s), les: cnt('les', s),
    prom: (() => { const v = jug[s].map(i => m.rat && m.rat[i]).filter(x => x != null); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null })() }));
  const jugs = [0, 1].map(s => jug[s].map(i => { const p = Lg.pl[i], de = t => ev.filter(e => e[1] === t && e[2] === s && e[3] === i).length;
    return { i, n: p.n, pos: p.pos, h: !!p.h, r: m.rat ? m.rat[i] : null, g: de('gol'), as: ev.filter(e => e[1] === 'gol' && e[2] === s && e[4] === i).length, ama: de('ama'), roja: de('roja'), les: de('les'), fig: m.fig === i } }).sort((a, b) => M.POS.indexOf(a.pos) - M.POS.indexOf(b.pos)));
  return { est, jugs };
}
const notaCol = r => r == null ? 'var(--mut)' : r >= 7.5 ? '#6fdc95' : r >= 6.5 ? '#ffd23f' : r >= 5.5 ? '#f4a261' : '#ff6b5e';
const iconos = x => `${x.fig ? '⭐' : ''}${'⚽'.repeat(x.g)}${'🅰️'.repeat(x.as)}${x.roja ? '🟥' : x.ama ? '🟨' : ''}${x.les ? '🚑' : ''}`;
const nota = r => r == null ? '–' : String(r).replace('.', ',');
const FILAS_EST = [['Goles', 'goles'], ['Remates', 'remates'], ['Al arco', 'arco'], ['Atajadas', 'atajadas'], ['Palos', 'palos'], ['Amarillas', 'ama'], ['Rojas', 'roja'], ['Promedio de calificación', 'prom']];
function resumenPartido(Lg, m, amis) {
  const D = datosPartido(Lg, m, amis), c = [Lg.clubs[m.h], Lg.clubs[m.a]];
  const val = (k, s) => k === 'prom' ? (D.est[s].prom == null ? '–' : nota(Math.round(D.est[s].prom * 10) / 10)) : D.est[s][k];
  // Estilo transmisión: barras que comparan a los dos equipos y los dos planteles en columnas, con la nota en color.
  const barra = (n, k) => { const a = +String(val(k, 0)).replace(',', '.') || 0, b = +String(val(k, 1)).replace(',', '.') || 0, t = a + b || 1;
    return `<div style="margin:8px 0"><div class="row" style="justify-content:space-between;font-size:14px"><b>${val(k, 0)}</b><span class="mut">${n}</span><b>${val(k, 1)}</b></div><div style="display:flex;height:8px;border-radius:4px;overflow:hidden;background:#0a2219"><i style="width:${a / t * 100}%;background:${c[0].c1}"></i><i style="flex:1"></i><i style="width:${b / t * 100}%;background:${c[1].c1}"></i></div></div>` };
  const col = s => `<div><div class="row" style="gap:6px;margin-bottom:6px">${escudo(c[s], 22)}<b>${esc(c[s].sh)}</b></div>${D.jugs[s].map(x => `<div class="row" style="justify-content:space-between;gap:4px;padding:5px 0;border-bottom:1px solid var(--ln);flex-wrap:nowrap"><span style="font-size:14px;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(apellido(x.n))}${x.h ? '👤' : ''} ${iconos(x)}</span><b style="flex:none;background:${notaCol(x.r)};color:#0b2a1f;border-radius:6px;padding:1px 6px;font-size:13px">${nota(x.r)}</b></div>`).join('')}</div>`;
  return `<div class="card" style="margin-top:12px"><h3>📊 Estadísticas del partido</h3>${FILAS_EST.map(([n, k]) => barra(n, k)).join('')}</div>
   <div class="card" style="margin-top:12px"><h3>👥 Cómo jugaron</h3><div style="display:grid;grid-template-columns:1fr 1fr;gap:12px">${col(0)}${col(1)}</div>
   <p class="mut" style="font-size:12px;margin-top:8px">⭐ figura · ⚽ gol · 🅰️ asistencia · 🟨 amarilla · 🟥 roja${amis ? '' : ' · 🚑 lesión'}</p></div>`;
}
setInterval(() => { const A = S.amis; if (S.view !== 'amistoso' || !A || document.hidden || A.pausa) return; const c = (A.m.clave || []).find(x => !x.res); if (c && Date.now() - A.t0 >= (c.min + .5) * AM_MIN) { A.pausa = Date.now(); render(); return } if (Date.now() - A.t0 < 98 * AM_MIN) render() }, AM_MIN / 2);

// Arriba de Inicio / Mi club: la imagen para compartir y, para quien recién arranca, el amistoso. Abajo: el amistoso para el resto.
const nuevo = Lg => rol() === 'jug' ? (yo() && !yo().est.pj) : !(Lg.ult && Lg.ult.partidos && Lg.ult.partidos.some(m => { const c = miClubDT(); return c && (m.h === c.id || m.a === c.id) }));
// Invitar amigos: link con tu código; cuando el amigo juega 3 partidos (o compra su club), premio para los dos.
const linkInvitar = () => `${location.origin}/#invita-${NET.uid}`;
function cardInvitar() {
  if (!ONLINE()) return '';
  return `<div class="card"><h3>🤝 Invitá a tus amigos</h3><p class="mut">Mandales tu link. Cuando tu amigo juegue 3 partidos (o compre su club), <b>los dos ganan un premio</b>: $ ${M.PREMIO_INVITAR.jug.toLocaleString('es-AR')} al jugador o $ ${M.PREMIO_INVITAR.dt.toLocaleString('es-AR')} para la caja del club. Y si entran a tu mismo club, entrenan juntos.</p>
   <p style="word-break:break-all;font-size:14px"><b>${esc(linkInvitar())}</b></p><div class="row"><button class="pri" data-act="invitar">Compartir link</button><button data-act="copiarInvitar">Copiar</button></div></div>`;
}
// Cartel para activar los avisos (una vez; si dice "Ahora no", no vuelve a aparecer en este celular).
function cardActivarAvisos() {
  if (!ONLINE() || S.avisosOk || typeof Notification === 'undefined' || Notification.permission !== 'default') { if (!(esIOS() && !instalada() && ONLINE())) return '' }
  try { if (localStorage.getItem('lp_av_no')) return '' } catch { }
  const ios = esIOS() && !instalada();
  return `<div class="card" style="border-color:var(--acc)"><h3>🔔 Activá los avisos</h3><p class="mut">Te avisamos al celular cuando hacés un gol, el resultado de tu partido, si te llega una oferta y si te olvidaste de entrenar.</p>
   ${ios ? '<p>En iPhone, primero instalá el juego: tocá <b>Compartir</b> (el cuadrado con la flecha) → <b>Agregar a inicio</b>, abrilo desde el ícono y volvé acá.</p>' : ''}
   <div class="row">${ios ? '' : '<button class="pri" data-act="avisos">Activar avisos</button>'}<button data-act="avisosNo">Ahora no</button></div></div>`;
}
function extrasInicio(Lg) {
  if (!tieneRol()) return ''; const jug = rol() === 'jug', a = cardCompartir(Lg), b = nuevo(Lg) ? cardAmistoso(Lg) : '', c = cardActivarAvisos();
  const d = jug ? cardPrensa(Lg) + cardJdf(Lg) + cardRumor(Lg) : cardJdf(Lg) + cardCaminoClub(Lg) + cardHinchada() + a, todo = bannerGala(Lg) + c + d + b;
  return todo ? `<div class="grid g2" style="margin-bottom:16px">${todo}</div>` : '';
}
function cardAmistosoAbajo(Lg) {
  if (!tieneRol()) return ''; const jug = rol() === 'jug', a = nuevo(Lg) ? '' : cardAmistoso(Lg), b = cardInvitar();
  const pr = (dv, uid) => pleg('prode', cardProde(Lg, dv, uid), prodeRes(Lg, uid)), c = jug ? pleg('mis', cardMisiones(Lg), 'Tres tareas para cobrar un extra') + pr(Lg.clubs[Lg.pl[yo().pid].c].dv, yo().uid) + cardPuesto(Lg) + ((Lg.duelos || []).some(d => d.estado === 'pend' && d.para === yo().uid) ? cardDuelos(Lg) : pleg('duelo', cardDuelos(Lg), 'Retá a otra persona a penales')) : miClubDT() ? cardTorneo(Lg) + ((Lg.desafios || []).some(d => d.estado === 'pend' && d.b === miClubDT().id) ? cardDesafios(Lg) : pleg('desaf', cardDesafios(Lg), 'Retá a otro DT a un amistoso')) + pr(miClubDT().dv, st().uid) + pleg('capi', cardCapitan(Lg), 'Elegí quién lleva la cinta') : '';
  const todo = c + pleg('amis', a, 'Un partido de prueba, ya mismo') + pleg('inv', b, 'Ganá plata del juego por cada amigo'); return todo ? `<div class="mas3">${todo}</div>` : '';
}
// ---- Imagen para compartir en historias (Instagram, WhatsApp) ----
function partidoMio(Lg) {
  const u = Lg.ult; if (!u || Lg.medio || enVivo(Lg) || !u.partidos) return null; const cid = clubPropio(Lg); if (cid == null) return null;
  const m = u.partidos.find(x => x.h === cid || x.a === cid); if (!m) return null; const h = rol() === 'jug' ? yo() : null;
  if (h && !m.xi[m.h === cid ? 0 : 1].includes(h.pid)) return null; return { m, cid, h };
}
function cardCompartir(Lg) {
  const P = partidoMio(Lg); if (!P) return '';
  const { m, h } = P, dv = Lg.clubs[P.cid].dv, fig = h && m.fig === h.pid, ideal = h && Lg.ult.ideal && (Lg.ult.ideal[dv] || []).some(x => x.i === h.pid);
  return `<div class="card" ${fig || ideal ? 'style="border-color:var(--acc)"' : ''}><h3>📸 ${fig ? '¡Fuiste la figura!' : ideal ? '¡Estás en el equipo ideal!' : 'Compartí tu partido'}</h3><p class="mut">Una imagen de la fecha ${Lg.ult.k} lista para subir a tus historias o mandar por WhatsApp.</p><button class="pri" data-act="compartir">Crear imagen</button></div>`;
}
async function crearImagen(Lg) {
  const P = partidoMio(Lg); if (!P) return toast('Todavía no hay un partido tuyo para compartir.', 1);
  const { m, cid, h } = P, c = Lg.clubs[cid], s = m.h === cid ? 0 : 1, riv = Lg.clubs[s ? m.h : m.a], gf = s ? m.ga : m.gh, gc = s ? m.gh : m.ga, dv = c.dv;
  const W = 1080, H = 1920, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const x = cv.getContext('2d');
  const gr = x.createRadialGradient(W / 2, 700, 100, W / 2, 900, 1200); gr.addColorStop(0, '#1a5a42'); gr.addColorStop(1, '#05150f'); x.fillStyle = gr; x.fillRect(0, 0, W, H);
  const img = await new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(escudo(c, 420).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ')) });
  const T = (t, y, sz, col, w = 700, f = 'Barlow Condensed') => { x.font = `${w} ${sz}px "${f}", sans-serif`; x.fillStyle = col; x.textAlign = 'center'; x.fillText(t, W / 2, y) };
  T('LA PLANTILLA', 150, 64, '#ffd23f', 700);
  if (img) x.drawImage(img, W / 2 - 210, 230, 420, 420);
  const fig = h && m.fig === h.pid, ideal = h && Lg.ult.ideal && (Lg.ult.ideal[dv] || []).some(y => y.i === h.pid);
  if (fig || ideal) { x.fillStyle = '#ffd23f'; if (x.roundRect) { x.beginPath(); x.roundRect(W / 2 - 330, 700, 660, 96, 48); x.fill() } else x.fillRect(W / 2 - 330, 700, 660, 96); T(fig ? '⭐ FIGURA DE LA FECHA' : '⭐ EQUIPO IDEAL', 768, 56, '#0b2a1f', 700) }
  T(h ? h.nombre : c.n, 900, h ? 104 : 92, '#f4f2e8', 700);
  T(h ? `${c.n} · ${M.DIVS[dv]}` : `${M.DIVS[dv]} · ${M.PX[Lg.co].n}`, 975, 44, '#a8c3b5', 500, 'Barlow');
  T(`${c.sh}  ${gf} - ${gc}  ${riv.sh}`, 1140, 120, '#f4f2e8', 700);
  T(`Fecha ${Lg.ult.k} · ${gf > gc ? 'Ganamos' : gf === gc ? 'Empatamos' : 'Perdimos'}${m.cla ? ' el clásico 🔥' : ''}`, 1215, 46, '#a8c3b5', 500, 'Barlow');
  if (h) { const gl = m.ev.filter(e => e[1] === 'gol' && e[3] === h.pid).length, as = m.ev.filter(e => e[1] === 'gol' && e[4] === h.pid).length, r = m.rat[h.pid];
    T([r != null ? `Calificación ${String(r).replace('.', ',')}` : '', gl ? `${gl} gol${gl > 1 ? 'es' : ''}` : '', as ? `${as} asistencia${as > 1 ? 's' : ''}` : ''].filter(Boolean).join(' · '), 1330, 56, '#ffd23f', 600, 'Barlow') }
  T('¿Jugador o DT?', 1640, 64, '#f4f2e8', 700); T('Jugá gratis en laplantilla.net.ar', 1720, 52, '#a8c3b5', 600, 'Barlow');
  const blob = await new Promise(ok => cv.toBlob(ok, 'image/png')), file = new File([blob], 'la-plantilla.png', { type: 'image/png' });
  if (navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file], text: '¿Jugador o DT? Jugá gratis en laplantilla.net.ar' }); return } catch (e) { if (e && e.name === 'AbortError') return } }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'la-plantilla.png'; document.body.appendChild(a); a.click(); a.remove(); toast('Listo: se descargó la imagen para que la subas.');
}

// ===================== Camino a la cima (pantallas) =====================
const ESCALERA = [['Leyenda', '🏆'], ['Selección', '🌎'], ['Exterior', '✈️'], ['Primera', '⭐'], ['Segunda', '2️⃣'], ['Tercera', '3️⃣'], ['Cuarta', '4️⃣']];
const tieneHito = (h, k) => (h.hitos || []).some(x => x.k === k);
function cardCamino(Lg) {
  const h = yo(); if (!h) return ''; const p = Lg.pl[h.pid], c = Lg.clubs[p.c], dv = c.dv, S0 = M.SUENOS[h.sueno];
  const estado = nombre => {
    const d = M.DIVS.indexOf(nombre);
    if (d >= 0) return d === dv ? 'yo' : d > dv ? 'ok' : 'no';
    if (nombre === 'Exterior') return tieneHito(h, 'exterior') ? 'ok' : 'no';
    if (nombre === 'Selección') return tieneHito(h, 'selec') || h.convoc ? 'ok' : 'no';
    return tieneHito(h, 'idolo') || (h.fama || 0) >= 150000 ? 'ok' : 'no';
  };
  const sub = (nombre, e) => e === 'yo' ? `estás acá · ${h.est.pj} PJ · ${h.est.g} goles` : e === 'ok' ? 'logrado' : nombre === 'Leyenda' ? 'ídolo de tu club' : nombre === 'Selección' ? 'estar entre los mejores del país' : nombre === 'Exterior' ? 'firmar con un club de afuera' : '';
  // Qué falta para el próximo escalón.
  let prox = '';
  if (dv > 0) {
    const arriba = Lg.divs[dv - 1].flatMap(id => M.alineacion(Lg, id).xi.map(i => Lg.pl[i]).filter(x => x.pos === p.pos && !x.h)), ref = arriba.length ? arriba.reduce((a, x) => a + x.ov, 0) / arriba.length : 60, nv = M.nivel(h);
    const pos = M.tabla(Lg, dv).findIndex(x => x.id === c.id) + 1;
    prox = `<p style="margin:8px 0 4px">Para llegar a <b class="acc">${M.DIVS[dv - 1]}</b>: que tu club ascienda (va ${pos}º, suben ${M.SUBEN}) o una oferta de un club de ${M.DIVS[dv - 1]}.</p><div class="bar"><i style="width:${Math.min(100, nv / ref * 100)}%"></i></div><p class="mut" style="font-size:13px">Tu nivel: ${dec(nv)} · el titular promedio de ${M.DIVS[dv - 1]} en tu puesto: ${dec(ref)}</p>`;
  } else prox = `<p style="margin:12px 0 0">Ya estás en <b class="acc">Primera</b> 🎉. Lo que sigue: que te convoquen a la <b>Selección</b> (los mejores del país en cada puesto), una oferta del <b>exterior</b> y ser <b>ídolo</b> de tu club (${h.enClub ? h.enClub.pj : 0} de ${80} partidos).</p>`;
  const sueno = S0 ? `<p style="margin:0 0 8px">🌟 Tu sueño: <b class="acc">${S0.e} ${S0.n}</b> <button class="lnk" data-act="cambiarSueno">cambiar</button></p>`
    : '';
  const elegir = !S0 || S.elegirSueno ? `<p style="margin:0 0 6px">${S0 ? 'Elegí otro sueño:' : (h.suenos || []).length ? '🌟 ¡Cumpliste tu sueño! Elegí el próximo:' : '🌟 ¿Cuál es tu sueño?'}</p><div class="opts" style="margin-bottom:10px">${Object.entries(M.SUENOS).map(([k, x]) => `<button class="sm ${h.sueno === k ? 'sel' : ''}" data-sue="${k}">${x.e} ${x.n}</button>`).join('')}</div>` : '';
  return `<div class="card"><h3>🪜 Tu camino a la cima</h3>${sueno}${elegir}
   <div class="esc">${ESCALERA.slice().reverse().map(([n, e]) => { const st = estado(n); return `<div class="${st}" title="${esc(sub(n, st))}"><span>${st === 'ok' ? '✅' : e}</span>${n}</div>` }).join('')}</div>
   <p class="mut" style="font-size:13px;margin:4px 0 0">➡️ Estás en <b class="acc">${M.DIVS[dv]}</b> · ${h.est.pj} PJ · ${h.est.g} goles</p>${prox}</div>`;
}
function cardFama(Lg) {
  const h = yo(); if (!h) return ''; const f = h.fama || 0, i = M.famaNivel(f), sig = M.FAMA_NIV[i + 1];
  const rank = Object.values(Lg.hum).filter(x => !x.bot).sort((a, b) => (b.fama || 0) - (a.fama || 0)).findIndex(x => x.uid === h.uid) + 1;
  return `<div class="card"><h3>📱 Tu fama</h3><div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;text-align:center">
    <div style="background:#0a2219;border-radius:12px;padding:10px 4px"><b style="display:block;font-size:22px;color:var(--acc)">${f.toLocaleString('es-AR')}</b>seguidores</div>
    <div style="background:#0a2219;border-radius:12px;padding:10px 4px"><b style="display:block;font-size:17px;color:var(--acc)">${M.FAMA_NIV[i][1]}</b>nivel</div>
    <div style="background:#0a2219;border-radius:12px;padding:10px 4px"><b style="display:block;font-size:22px;color:var(--acc)">#${rank}</b>del país</div></div>
   ${sig ? `<p style="margin:12px 0 4px">Próximo nivel: <b class="acc">${sig[1]}</b> (${sig[0].toLocaleString('es-AR')})</p><div class="bar"><i style="width:${Math.min(100, (f - M.FAMA_NIV[i][0]) / (sig[0] - M.FAMA_NIV[i][0]) * 100)}%"></i></div>` : ''}
   <p class="mut" style="font-size:13px">Sumás jugando, con goles, asistencias, siendo figura y ganando clásicos (en Primera vale 4 veces más). Si no jugás, bajás un poco.</p>
   <details class="mas" style="margin-top:8px"><summary>🤝 Tus sponsors</summary>${M.SPONSORS.map(sp => { const ok = f >= sp.min; return `<div class="row" style="flex-wrap:nowrap;gap:10px;padding:8px 0;border-bottom:1px solid var(--ln)"><span style="width:40px;height:40px;border-radius:10px;display:grid;place-items:center;font-weight:700;background:${ok ? sp.col : '#1a1a1a'};color:${ok ? '#0b2a1f' : '#fff'};flex:none">${ok ? sp.lg : '🔒'}</span><div style="min-width:0"><b>${esc(sp.n)}</b><br><span class="mut" style="font-size:13px">${ok ? `$ ${sp.p.toLocaleString('es-AR')} por fecha${sp.jugar ? ' · cuando jugás' : ''}` : `Se desbloquea con ${sp.min.toLocaleString('es-AR')} seguidores`}</span></div>${ok ? '<span class="chip y" style="margin-left:auto">Activo</span>' : ''}</div>` }).join('')}</details>
   ${h.est.fig >= 3 && i >= 1 ? `<p style="margin-top:12px">🎶 <i>"¡Olé, olé, olé, ${esc(h.nombre.split(' ')[0])}, ${esc(h.nombre.split(' ')[0])}!"</i> <span class="mut">canta tu hinchada.</span></p>` : ''}</div>`;
}
const ICON_HITO = { debut: '👟', gol1: '🎉', hat: '🎩', goles: '⚽', primera: '⭐', asc: '⬆️', camp: '🏆', selec: '🌎', exterior: '✈️', firma: '✍️', idolo: '🏟️', sueno: '🌟', fama: '📱', botin: '👟' };
function cardHistoria(Lg) {
  const h = yo(); if (!h) return '';
  const items = (h.hitos || []).filter(x => !x.o).map(x => ({ n: x.n, temp: x.temp, t: `${ICON_HITO[x.k] || '•'} ${x.t}`, sub: x.sub })).concat((h.hist || []).map(x => ({ n: x.n, temp: x.temp, t: x.t, sub: '' }))).sort((a, b) => b.n - a.n).slice(0, 30);
  return `<div class="card"><h3>📖 Mi historia</h3><p class="mut">${esc(h.nombre)} · ${M.POSN[h.pos]} · ${M.PX[Lg.co].f}</p>
   ${items.length ? `<div style="position:relative;margin-left:8px;padding-left:20px;border-left:3px solid #1f5a44">${items.map(x => `<div style="position:relative;margin:0 0 14px"><span style="position:absolute;left:-29px;top:4px;width:12px;height:12px;border-radius:50%;background:var(--acc);border:3px solid #0b2a1f"></span><b>${esc(x.t)}</b><br><span class="mut" style="font-size:13px">Temporada ${x.temp}${x.n ? ' · fecha ' + x.n : ''}${x.sub ? ' · ' + esc(x.sub) : ''}</span></div>`).join('')}</div>` : '<p class="mut">Tu historia empieza con tu debut. ¡A entrenar!</p>'}
   <p class="mut" style="margin-top:6px">${h.est.pj} PJ · ${h.est.g} goles · ${h.est.as} asistencias · ${h.est.fig} figuras</p></div>`;
}
// ---- Momento clave en el partido de la liga ----
const CLAVE_VENT = 4; // minutos de partido para decidir (unos 24 segundos)
function cardClave(Lg, m, live) {
  if (rol() !== 'jug') return ''; const h = yo(); if (!h) return ''; const c = (m.clave || []).find(x => x.pid === h.pid); if (!c) return '';
  if (c.res) return (live && live < c.min) ? '' : `<div class="card" style="margin-bottom:12px;border-color:${c.res.ok ? '#6fdc95' : 'var(--ln)'}"><b>⚡ Tu momento clave (${c.min}')</b>: ${esc(c.res.txt)}${c.res.auto ? ' <span class="mut">(decidió la máquina)</span>' : ''}</div>`;
  if (!Lg.medio || !live || live < c.min) return '';
  const u = Lg.ult, fin = u.t + (c.min - 1 + CLAVE_VENT) * u.vel, seg = Math.max(0, Math.ceil((fin - Date.now()) / 1000));
  if (!seg) return `<div class="card" style="margin-bottom:12px"><b>⚡ Momento clave</b>: se te pasó el tiempo, decide la máquina en el entretiempo.</div>`;
  return claveCaja(c, `Te quedan ${seg} segundos para decidir`, Math.min(100, seg / (CLAVE_VENT * u.vel / 1000) * 100));
}
function claveCaja(c, pie, pct) {
  return `<div class="card" style="margin-bottom:12px;border:2px solid var(--acc);background:#10261c"><div style="font-size:14px;color:var(--acc);letter-spacing:2px">⚡ MOMENTO CLAVE · ${c.min}'</div><h3 style="margin:6px 0">${M.CLAVE_TXT[c.tipo]}</h3>
   <div style="height:8px;border-radius:4px;background:#0a2219;overflow:hidden;margin:8px 0"><i style="display:block;height:100%;width:${pct}%;background:linear-gradient(90deg,#ff6b5e,#ffd23f)"></i></div><p class="mut" style="margin:0 0 10px;font-size:14px">${pie}</p>
   <div style="display:grid;gap:8px">${Object.entries(M.CLAVE_OP[c.tipo]).map(([k, o], j) => `<button class="${j ? '' : 'pri'}" style="text-align:left;font-size:16px;padding:12px" data-clave="${k}">${o.n} <span style="float:right;opacity:.75">${o.d}</span></button>`).join('')}</div>
   <p class="mut" style="font-size:13px;margin-top:8px">Sale mejor cuanto más alto sea tu nivel comparado con el rival.</p></div>`;
}
function claveAmistoso(Lg, A) { const c = (A.m.clave || []).find(x => !x.res); return c ? claveCaja(c, 'El partido está en pausa: elegí qué hacés.', 100) : '' }
function elegirClave(op) {
  const A = S.amis;
  if (S.view === 'amistoso' && A && A.pausa) { const Lg = rol() === 'jug' ? LJ() : LD(), c = A.m.clave.find(x => !x.res); if (!c) return; const r = M.rng('amis', A.t0, op), res = M.resolverClave(Lg, A.m, c, op, r); M.calificar(Lg, A.m, r); A.t0 += Date.now() - A.pausa; A.pausa = null; toast(`⚡ ${res.txt}`, !res.ok); render(); return }
  hacer({ t: 'clave', op });
}
// ---- Momentos a pantalla completa (debut, primer gol, ascenso, Selección…) ----
function revisarMomento() {
  if (!G || !tieneRol() || S.momento || document.getElementById('momento')) return; const jug = rol() === 'jug', Lg = jug ? LJ() : LD(); if (!Lg || enVivo(Lg) || Lg.medio) return;
  const h = jug ? yo() : Lg.dts[st().uid], cc = jug ? (h && Lg.clubs[Lg.pl[h.pid].c]) : miClubDT(); if (!h || !cc) return; const LISTA = jug ? M.MOMENTOS : MOMENTOS_DT;
  let vistos = []; try { vistos = JSON.parse(localStorage.getItem('lp_mom') || '[]') } catch { }
  const x = (h.hitos || []).filter(y => LISTA.includes(y.k) && !vistos.includes(y.id) && y.n >= Lg.total - 3).slice(-1)[0]; if (!x) return;
  S.momento = x; const c = cc, el = document.createElement('div'); el.id = 'momento';
  el.style.cssText = 'position:fixed;inset:0;z-index:60;background:radial-gradient(circle at 50% 35%,#1f6b4d,#05150f 70%);display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:24px;overflow:hidden';
  const conf = [...Array(40)].map((_, i) => `<i style="position:absolute;left:${(i * 37) % 100}%;top:-20px;width:10px;height:16px;border-radius:2px;background:${['#ffd23f', '#6fdc95', '#6cb8ff', '#ff6b5e', '#fff'][i % 5]};animation:caer ${2.5 + (i % 7) * .4}s linear ${(i % 9) * .25}s infinite"></i>`).join('');
  el.innerHTML = `<style>@keyframes caer{to{transform:translateY(110vh) rotate(540deg)}}</style>${conf}<div style="position:relative;max-width:460px"><div class="mut" style="letter-spacing:3px;font-size:14px">TEMPORADA ${x.temp} · FECHA ${x.n}</div>
   <div style="font-family:'Barlow Condensed';font-weight:700;font-size:48px;line-height:1.05;color:#ffd23f;margin:14px 0">${esc(x.t).toUpperCase()}</div><div style="margin:8px 0">${escudo(c, 110)}</div>
   <div style="font-family:'Barlow Condensed';font-size:36px;font-weight:700">${esc(h.nombre)}</div><div class="mut" style="font-size:17px">${esc(x.sub || c.n)}</div>
   <div class="row" style="justify-content:center;margin-top:20px"><button class="pri" data-act="momCompartir">📸 Compartir en historias</button><button data-act="momCerrar">Seguir</button></div></div>`;
  document.body.appendChild(el);
}
function cerrarMomento() { const x = S.momento; if (x) { let v = []; try { v = JSON.parse(localStorage.getItem('lp_mom') || '[]') } catch { } v.push(x.id); try { localStorage.setItem('lp_mom', JSON.stringify(v.slice(-200))) } catch { } } S.momento = null; const el = document.getElementById('momento'); if (el) el.remove(); setTimeout(revisarMomento, 400) }
async function imagenMomento() {
  const jug = rol() === 'jug', Lg = jug ? LJ() : LD(), x = S.momento, h = jug ? yo() : Lg.dts[st().uid]; if (!x || !h) return; const c = jug ? Lg.clubs[Lg.pl[h.pid].c] : miClubDT();
  const W = 1080, H = 1920, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d');
  const gr = g.createRadialGradient(W / 2, 700, 100, W / 2, 900, 1200); gr.addColorStop(0, '#1f6b4d'); gr.addColorStop(1, '#05150f'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  ['#ffd23f', '#6fdc95', '#6cb8ff', '#ff6b5e', '#fff'].forEach((col, k) => { g.fillStyle = col; for (let i = 0; i < 14; i++) { g.save(); g.translate((i * 197 + k * 61) % W, (i * 131 + k * 97) % 700); g.rotate(i + k); g.fillRect(-8, -12, 16, 24); g.restore() } });
  const img = await new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(escudo(c, 420).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ')) });
  const T = (t, y, sz, col, w = 700, f = 'Barlow Condensed') => { g.font = `${w} ${sz}px "${f}", sans-serif`; g.fillStyle = col; g.textAlign = 'center'; g.fillText(t, W / 2, y) };
  T('LA PLANTILLA', 150, 60, '#ffd23f'); T(`TEMPORADA ${x.temp} · FECHA ${x.n}`, 260, 40, '#a8c3b5', 500, 'Barlow');
  const pal = x.t.toUpperCase().split(' '), lineas = []; let l = ''; pal.forEach(w => { if ((l + ' ' + w).trim().length > 16) { lineas.push(l.trim()); l = w } else l += ' ' + w }); lineas.push(l.trim());
  lineas.forEach((t, i) => T(t, 400 + i * 110, 110, '#ffd23f'));
  const y0 = 400 + lineas.length * 110; if (img) g.drawImage(img, W / 2 - 200, y0, 400, 400);
  T(h.nombre, y0 + 520, 96, '#f4f2e8'); T(x.sub || c.n, y0 + 590, 44, '#a8c3b5', 500, 'Barlow');
  T('¿Jugador o DT?', 1700, 60, '#f4f2e8'); T('Jugá gratis en laplantilla.net.ar', 1775, 50, '#a8c3b5', 600, 'Barlow');
  const blob = await new Promise(ok => cv.toBlob(ok, 'image/png')), file = new File([blob], 'la-plantilla.png', { type: 'image/png' });
  if (navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file], text: '¿Jugador o DT? Jugá gratis en laplantilla.net.ar' }); return } catch (e) { if (e && e.name === 'AbortError') return } }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'la-plantilla.png'; document.body.appendChild(a); a.click(); a.remove(); toast('Listo: se descargó la imagen.');
}

// ===================== Vida de futbolista (pantallas) =====================
function bannerGala(Lg) { const ev = M.evento(Lg.f + 1); return ev && !Lg.medio ? `<div class="card" style="border-color:var(--acc);background:#2a2a10;grid-column:1/-1"><b>🎉 FECHA DE GALA</b> · en la fecha ${Lg.f + 1} los premios y los seguidores valen el doble.</div>` : '' }
// Prensa
function cardPrensa(Lg) {
  const h = yo(); if (!h || !h.prensa || h.prensa.k !== Lg.f || Lg.medio || enVivo(Lg)) return '';
  return `<div class="card" style="border-color:var(--acc)"><h3>🎙️ Te espera la prensa</h3><p style="font-size:17px"><b>"${esc(h.prensa.q)}"</b></p>
   <div style="display:grid;gap:8px;grid-template-columns:repeat(auto-fit,minmax(220px,1fr))">${Object.entries(M.PRENSA_OP).map(([k, o]) => `<button class="sm" data-act="prensa" data-op="${k}" style="text-align:left">${o.n} <span class="mut" style="float:right">+${o.f} seguidores</span></button>`).join('')}</div>
   <p class="mut" style="font-size:13px;margin-top:8px">Tu respuesta sale en el diario de la liga. Lo picante suma más, pero si perdés el próximo partido te lo recuerdan.</p></div>`;
}
// Diario de la liga
function cardDiario(Lg) {
  const d = (Lg.diario || []).filter(x => x.temp === Lg.temp).slice(-14).reverse(); if (!d.length) return '';
  const k = d[0].k;
  return `<div class="card" style="margin-top:12px"><h3>📰 Diario de la liga · Fecha ${k}</h3>${verMas(d.map(x => `<div style="border-left:4px solid var(--acc);padding:5px 10px;margin:6px 0;background:#0a2219;border-radius:0 10px 10px 0"><div style="font-family:'Barlow Condensed';font-weight:700;font-size:18px">${esc(x.t)}</div><span class="mut" style="font-size:14px">${esc(x.sub)}${x.k !== k ? ` · fecha ${x.k}` : ''}</span></div>`), 3, 'Más titulares')}</div>`;
}
// Misiones del día
function cardMisiones(Lg) {
  const h = yo(); if (!h) return ''; const k = Lg.f + 1, nx = M.proxima(Lg), entreno = h.hoy && h.hoy.n === nx && h.hoy.t === 'e', mult = [3, 2, 1.3, 1][Lg.clubs[Lg.pl[h.pid].c].dv];
  const ult = h.mis && h.mis.temp === Lg.temp && h.mis.k === Lg.f ? h.mis : null;
  return `<div class="card"><h3>✅ Misiones de la fecha ${k}</h3>${M.misionesDe(Lg, h, k).map(t => { const ok = t === 'ent' && entreno; return `<div class="row" style="flex-wrap:nowrap;gap:10px;padding:8px 0;border-bottom:1px solid var(--ln)"><span>${ok ? '✅' : '⬜'}</span><span>${M.MISIONES[t][0]}</span><span class="mut" style="margin-left:auto">$ ${(Math.round(M.MISIONES[t][1] * mult / 50) * 50).toLocaleString('es-AR')}</span></div>` }).join('')}
   <p class="mut" style="font-size:13px;margin-top:6px">Se cobran después del partido.${ult ? ` Fecha ${ult.k}: cumpliste ${ult.lista.filter(x => x.ok).length} de 3.` : ''}</p></div>`;
}
// Prode
function prodeRes(Lg, uid) { const k = Lg.f + 1, ok = Lg.prode && Lg.prode.k === k && Lg.prode.por[uid]; return Lg.medio ? 'Cerrado: se está jugando la fecha' : ok ? '✅ Ya lo guardaste · gratis' : '⚠️ Todavía no lo llenaste · gratis, $ ' + M.PRODE_PREMIO + ' por acierto' }
function cardProde(Lg, dv, uid) {
  const k = Lg.f + 1, pts = M.partidosDe(Lg, dv, k); if (!pts.length) return '';
  const guardado = Lg.prode && Lg.prode.k === k && Lg.prode.por[uid] ? Lg.prode.por[uid].pr : {}; if (!S.prode || S.prode.k !== k) S.prode = { k, pr: { ...guardado } };
  const yoQ = (rol() === 'jug' ? yo() : Lg.dts[uid]) || {}, ult = yoQ.prodeUlt, tab = Lg.prodeTab && Lg.prodeTab.temp === Lg.temp ? Object.entries(Lg.prodeTab.por).sort((a, b) => b[1].pts - a[1].pts) : [], mio = tab.findIndex(([u]) => u === uid);
  return `<div class="card"><h3>🔮 Prode de la fecha ${k}</h3>${Lg.medio ? '<p class="mut">La fecha ya empezó: el prode cerró.</p>' : `<p class="mut">Es gratis: no se apuesta nada. Pronosticá tu división antes de las 22 h y ganás $ ${M.PRODE_PREMIO} de plata del juego por cada acierto.</p>`}
   <table>${pts.map(([a, b], i) => `<tr><td style="font-size:14px">${esc(Lg.clubs[a].sh)}</td><td><div class="row" style="gap:4px;flex-wrap:nowrap">${['L', 'E', 'V'].map(v => `<button class="sm ${S.prode.pr[i] === v ? 'sel' : ''}" style="min-width:34px;padding:4px" data-prode="${i}" data-v="${v}" ${Lg.medio ? 'disabled' : ''}>${v}</button>`).join('')}</div></td><td style="font-size:14px">${esc(Lg.clubs[b].sh)}</td></tr>`).join('')}</table>
   ${Lg.medio ? '' : `<button class="pri" data-act="prodeGuardar" style="margin-top:8px">Guardar prode</button> <span class="mut" style="font-size:13px">L = gana el local · E = empate · V = gana el visitante</span>`}
   ${ult ? `<p style="margin:10px 0 0">Fecha ${ult.k}: <b class="acc">${ult.ac} de ${ult.tot}</b> aciertos${ult.pago ? ` · cobraste $ ${ult.pago.toLocaleString('es-AR')}` : ''}${mio >= 0 ? ` · vas ${mio + 1}º en el prode de la liga` : ''}</p>` : ''}
   ${tab.length ? `<p class="mut" style="font-size:13px;margin-top:6px">Ranking del prode: ${tab.slice(0, 5).map(([, x], i) => `${i + 1}. ${esc(x.n)} (${x.pts})`).join(' · ')}</p>` : ''}</div>`;
}
// Pelea por el puesto y capitán
function cardPuesto(Lg) {
  const h = yo(); if (!h) return ''; const p = Lg.pl[h.pid], c = Lg.clubs[p.c];
  const otros = c.pl.map(i => Lg.pl[i]).filter(x => x.h && x.id !== p.id && x.pos === p.pos).map(x => Lg.hum[x.h]).filter(Boolean);
  const cap = c.cap === p.id ? `<div class="row" style="gap:10px;margin-bottom:${otros.length ? 12 : 0}px"><span style="font-size:30px">©️</span><div><b>¡Sos el capitán del equipo!</b><br><span class="mut" style="font-size:14px">El equipo juega un poquito mejor con vos en la cancha.</span></div></div>` : '';
  if (!otros.length && !cap) return '';
  const prom = x => x.est.pj ? dec(x.est.cal / x.est.pj) : '–', col = (a, b) => a > b ? ' class="acc"' : '';
  const o = otros[0], filas = o ? [['Nivel', M.nivel(h), M.nivel(o), dec], ['Promedio', h.est.pj ? h.est.cal / h.est.pj : 0, o.est.pj ? o.est.cal / o.est.pj : 0, v => v ? dec(v) : '–'], ['Goles', h.est.g, o.est.g, v => v], ['Titular', h.titu || 0, o.titu || 0, v => `${v} fechas`]] : [];
  return `<div class="card">${cap}${o ? `<h3>⚔️ La pelea por el puesto</h3><p class="mut">Te disputás el puesto de ${M.POSN[p.pos].toLowerCase()} con ${otros.length > 1 ? `${otros.length} personas del club (la primera):` : 'otra persona del club:'}</p>
   <table><tr><th></th><th class="n">Vos</th><th class="n">${esc(o.nombre)} 👤</th></tr>${filas.map(([n, a, b, f]) => `<tr><td>${n}</td><td class="n"><b${col(a, b)}>${f(a)}</b></td><td class="n"><b${col(b, a)}>${f(b)}</b></td></tr>`).join('')}</table>` : ''}</div>`;
}
// Medallas
const MEDALLAS = [
  ['👟', 'Debut', h => tieneHito(h, 'debut') || h.est.pj > 0], ['🎉', 'Primer gol', h => h.est.g > 0], ['🎩', 'Hat-trick', h => tieneHito(h, 'hat')], ['🔥', 'Clásico ganado', h => (h.clasicos || 0) > 0],
  ['⬆️', 'Ascenso', h => tieneHito(h, 'asc')], ['⭐', '10 figuras', h => h.est.fig >= 10], ['🏋️', '30 días entrenando', h => (h.rachaMax || 0) >= 30], ['⚽', '50 goles', h => h.est.g >= 50],
  ['🏆', 'Campeón', h => tieneHito(h, 'camp') || (h.tit || 0) > 0], ['🌎', 'Selección', h => tieneHito(h, 'selec') || (h.convoc || 0) > 0], ['✈️', 'Exterior', h => tieneHito(h, 'exterior')], ['💯', '100 partidos', h => h.est.pj >= 100],
  ['🧤', '5 vallas invictas', h => (h.vallas || 0) >= 5], ['©️', 'Capitán', h => (h.capi || 0) > 0], ['🏟️', 'Ídolo', h => tieneHito(h, 'idolo')], ['🥇', 'Premio de Latinoamérica', h => tieneHito(h, 'latam')]
];
function cardMedallas() {
  const h = yo(); if (!h) return ''; const ok = MEDALLAS.filter(m => m[2](h)).length;
  return `<div class="card"><h3>🎖️ Tus medallas <span class="mut" style="font-size:15px">${ok} de ${MEDALLAS.length}</span></h3><div style="display:grid;grid-template-columns:repeat(4,1fr);gap:6px;text-align:center">${MEDALLAS.map(([e, n, f]) => `<div style="background:#0a2219;border-radius:10px;padding:5px 2px;font-size:11px;line-height:1.2;${f(h) ? '' : 'opacity:.35;filter:grayscale(1)'}"><span style="font-size:20px;display:block">${e}</span>${n}</div>`).join('')}</div></div>`;
}
// Salón de la Fama (en la pestaña Liga, junto al ranking)
async function traerSalon() { if (ONLINE()) { try { S.salon = await (await fetch('/api/salon')).json() } catch { S.salon = [] } } else S.salon = G.salon || []; render() }
function cardSalon() {
  if (!S.verSalon) return ''; const L0 = S.salon; if (!L0) { traerSalon(); return '<div class="card" style="margin-top:16px"><p class="mut">Cargando el Salón de la Fama…</p></div>' }
  const ult = L0.length ? Math.max(...L0.map(x => x.temp)) : 0, premios = L0.filter(x => x.temp === ult && x.t !== 'Leyenda');
  return `<div class="card" style="margin-top:16px"><h3>🏛️ Salón de la Fama</h3>${premios.length ? `<p class="acc" style="margin:0 0 6px"><b>Premios de Latinoamérica · temporada ${ult}</b></p>${premios.map(x => `<div class="row" style="gap:10px;padding:6px 0"><span style="font-size:26px">${x.t === 'Botín de Oro' ? '👟' : '🥇'}</span><div><b>${esc(x.t)}</b><br>${M.PX[x.co] ? M.PX[x.co].f : ''} ${esc(x.n)} · ${esc(x.c)} · ${esc(x.det)}</div></div>`).join('')}` : ''}
   ${L0.length ? `<table style="margin-top:8px">${L0.slice().reverse().map(x => `<tr><td>${M.PX[x.co] ? M.PX[x.co].f : ''}</td><td><b>${esc(x.n)}</b><br><span class="mut" style="font-size:13px">${esc(x.t)} · temporada ${x.temp} · ${esc(x.c)}</span></td></tr>`).join('')}</table>` : '<p class="mut">Todavía está vacío: al terminar la primera temporada se eligen el Jugador del Año y el Botín de Oro de toda Latinoamérica.</p>'}</div>`;
}
function premiosLatamLocal(ligas, temp) {
  const lista = ligas.flatMap(L => L.tempHum && L.tempHum.temp === temp ? L.tempHum.lista : []), res = M.latamCalc(lista); G.salon = G.salon || [];
  [['jugador', res.jugador, 'Jugador del Año', x => `promedio ${x.prom}`], ['botin', res.botin, 'Botín de Oro', x => `${x.g} goles`]].forEach(([tipo, x, t, det]) => { if (!x) return; const L = G.ligas[x.co]; if (L) M.premioLatam(L, x.uid, tipo, temp); G.salon.push({ temp, t, n: x.n, co: x.co, c: x.c, det: det(x) }) });
}
// ---- DT: camino del club, hinchada ----
function cardCaminoClub(Lg) {
  const c = miClubDT(); if (!c) return ''; const D = Lg.dts[st().uid] || {}, hs = D.hitos || [], campP = hs.some(x => x.k === 'camp' && /Primera/.test(x.t));
  const pos = M.tabla(Lg, c.dv).findIndex(x => x.id === c.id) + 1;
  const pasos = [['🏆', 'Campeón de Primera', campP ? 'ok' : 'no', campP ? 'logrado' : 'la meta'], ...['Primera', 'Segunda', 'Tercera', 'Cuarta'].map((n, d) => [['⭐', '2️⃣', '3️⃣', '4️⃣'][d], n, d === c.dv ? 'yo' : d > c.dv ? 'ok' : 'no', d === c.dv ? `vas ${pos}º${d > 0 ? ` · suben ${M.SUBEN}` : ''}` : d > c.dv ? 'superado' : ''])];
  return `<div class="card"><h3>🪜 Camino del club</h3><div class="esc" style="grid-template-columns:repeat(5,1fr)">${pasos.slice().reverse().map(([e, n, st0, sub]) => `<div class="${st0}"><span>${st0 === 'ok' ? '✅' : e}</span>${n.replace('Campeón de Primera', 'Campeón')}</div>`).join('')}</div>${(pasos.find(x => x[2] === 'yo') || [])[3] ? `<p class="mut" style="font-size:13px;margin:6px 0 0">➡️ ${M.DIVS[c.dv]}: ${pasos.find(x => x[2] === 'yo')[3]}</p>` : ''}</div>`;
}
function cardHinchada() {
  const c = miClubDT(); if (!c) return ''; const base = M.HINCHAS[c.dv], h = c.hinchas || base, pct = Math.round(Math.min(100, h / (base * 2) * 100));
  return `<div class="card"><h3>📣 Tu hinchada</h3><div class="row" style="justify-content:space-between"><b style="font-size:26px;color:var(--acc)">${h.toLocaleString('es-AR')}</b><span class="mut">hinchas${c.hDelta ? ` · ${c.hDelta > 0 ? '+' : ''}${c.hDelta.toLocaleString('es-AR')} la última fecha` : ''}</span></div><div class="bar"><i style="width:${pct}%"></i></div><p class="mut" style="font-size:13px">Crece si ganás (y mucho más con un clásico) y baja si perdés. Más hinchas, más plata de entradas.</p></div>`;
}
function cardCapitan(Lg) {
  const c = miClubDT(); if (!c || rol() !== 'dt') return ''; const cap = c.cap != null ? Lg.pl[c.cap] : null;
  return `<div class="card"><h3>©️ Capitán</h3><p class="mut">Con el capitán en la cancha el equipo juega un poquito mejor. Si es una persona, le llega el festejo.</p><div class="row"><select id="capsel">${c.pl.map(i => Lg.pl[i]).sort((a, b) => (b.h ? 1 : 0) - (a.h ? 1 : 0) || b.ov - a.ov).map(p => `<option value="${p.id}" ${cap && cap.id === p.id ? 'selected' : ''}>${esc(p.n)}${p.h ? ' 👤' : ''} · ${p.pos}</option>`).join('')}</select><button class="pri" data-act="capitan">${cap ? 'Cambiar capitán' : 'Nombrar capitán'}</button></div>${cap ? `<p style="margin-top:8px">Capitán actual: <b>${esc(cap.n)}</b>${cap.h ? ' 👤' : ''}</p>` : ''}</div>`;
}
// ---- Minijuego de entrenamiento ----
function abrirMini(atr, duelo) { const h = yo(); S.mini = { atr, duelo, max: duelo ? 5 : 3, tipo: duelo ? 'pen' : h.pos === 'ARQ' ? 'arq' : h.pos === 'DEF' ? 'def' : 'pen', tiro: 0, ok: 0, msg: '', t0: Date.now() }; drawMini() }
function drawMini() {
  let el = document.getElementById('mini'); const M0 = S.mini; if (!M0) { if (el) el.remove(); return }
  if (!el) { el = document.createElement('div'); el.id = 'mini'; el.style.cssText = 'position:fixed;inset:0;z-index:55;background:rgba(3,12,9,.92);display:flex;align-items:center;justify-content:center;padding:16px'; document.body.appendChild(el) }
  const fin = M0.tiro >= M0.max, marca = [...Array(M0.max).keys()].map(i => i < M0.tiro ? (M0.res[i] ? '✅' : '❌') : '⚪').join(' ');
  const tit = { pen: '🎯 Tiros desde el punto penal', arq: '🧤 Atajar penales', def: '🛡️ Cruces al delantero' }[M0.tipo], ayuda = { pen: 'Tocá adónde patear. El arquero se tira a un lado.', arq: 'Tocá para dónde te tirás. El rival patea a un lado.', def: 'Tocá "¡Cruzar!" justo cuando el delantero pasa por la zona verde.' }[M0.tipo];
  let juego = '';
  if (!fin && M0.tipo === 'def') juego = `<div style="position:relative;height:60px;border-radius:12px;background:#0a2219;overflow:hidden;margin:14px 0"><i style="position:absolute;left:40%;width:20%;top:0;bottom:0;background:rgba(111,220,149,.35)"></i><span id="minimk" style="position:absolute;top:10px;font-size:34px;left:0">🏃</span></div><button class="pri" data-mini="x" style="width:100%;font-size:20px;padding:14px">¡Cruzar!</button>`;
  else if (!fin) { const z = M0.tipo === 'arq' ? [['⬅️', 0], ['⬆️', 1], ['➡️', 2]] : [['↖️', 0], ['⬆️', 1], ['↗️', 2], ['↙️', 0], ['⬇️', 1], ['↘️', 2]];
    juego = `<div style="border:6px solid #f4f2e8;border-bottom:0;border-radius:6px 6px 0 0;background:repeating-linear-gradient(90deg,#0f3326 0 18px,#123a2c 18px 36px);display:grid;grid-template-columns:repeat(3,1fr);gap:6px;padding:8px;margin-top:12px">${z.map(([e, col], i) => `<button data-mini="${col}" data-fila="${i < 3 ? 0 : 1}" style="height:64px;font-size:24px;background:rgba(255,255,255,.06);border:2px dashed rgba(255,255,255,.35)">${e}</button>`).join('')}</div><div style="height:46px;background:linear-gradient(#1c6b3e,#145a32);border-radius:0 0 12px 12px;display:grid;place-items:center;font-size:26px">${M0.tipo === 'arq' ? '⚽' : '🧤'}</div>` }
  el.innerHTML = `<div class="card" style="max-width:420px;width:100%"><h3>${tit}</h3><p class="mut">${ayuda} ${M0.duelo ? 'Duelo de penales: gana el que hace más goles.' : 'Cada acierto suma un 5% más al entrenamiento de hoy.'}</p>
   <div class="row" style="justify-content:space-between"><b>${fin ? 'Terminaste' : `Intento ${M0.tiro + 1} de ${M0.max}`}</b><span style="font-size:20px">${marca}</span></div>${juego}
   ${M0.msg ? `<p style="text-align:center;margin:10px 0 0"><b class="${M0.ultimoOk ? 'okc' : 'badc'}">${esc(M0.msg)}</b></p>` : ''}
   <div class="row" style="justify-content:center;margin-top:12px">${fin ? `<button class="pri" data-mini="fin">${M0.duelo ? `Enviar mi resultado (${M0.ok} de ${M0.max})` : `Terminar: +${M0.ok * 5}% al entrenamiento`}</button>` : M0.duelo ? '' : '<button class="sm" data-mini="rapido">Entrenar rápido (sin minijuego)</button>'}<button class="sm no" data-mini="cerrar">Cancelar</button></div></div>`;
  if (!fin && M0.tipo === 'def') { M0.t0 = Date.now(); const mover = () => { const mk = document.getElementById('minimk'); if (!mk || !S.mini || S.mini.tiro >= S.mini.max) return; mk.style.left = (posDef() * 88) + '%'; requestAnimationFrame(mover) }; requestAnimationFrame(mover) }
}
const posDef = () => { const t = (Date.now() - S.mini.t0) / (1100 - S.mini.tiro * 180); return 1 - Math.abs((t % 2) - 1) };
function jugarMini(v, b) {
  const M0 = S.mini; if (!M0) return;
  if (v === 'cerrar') { S.mini = null; drawMini(); return }
  if (v === 'rapido') { S.mini = null; drawMini(); hacer({ t: 'entrenar', atr: M0.atr }); return }
  if (v === 'fin') { S.mini = null; drawMini(); if (M0.duelo) hacer(M0.duelo.id ? { t: 'dueloResp', id: M0.duelo.id, res: M0.res } : { t: 'dueloRetar', uid: M0.duelo.para, res: M0.res }); else hacer({ t: 'entrenar', atr: M0.atr, mj: M0.ok }); return }
  if (M0.tiro >= M0.max) return; let ok, msg; const lado = ['a la izquierda', 'al medio', 'a la derecha'];
  if (M0.tipo === 'def') { const x = posDef(); ok = x >= .4 && x <= .6; msg = ok ? '¡Cruce perfecto! Le sacaste la pelota' : x < .4 ? 'Llegaste tarde: se te fue' : 'Te anticipaste de más: te gambeteó' }
  else { const r = Math.floor(Math.random() * 3), col = +v;
    if (M0.tipo === 'arq') { ok = r === col; msg = ok ? `¡La atajaste! Pateó ${lado[r]}` : `Gol: pateó ${lado[r]} y vos te tiraste ${lado[col]}` }
    else { const arriba = !!(b && b.dataset.fila === '0'), afuera = arriba && col !== 1 && Math.random() < .15;
      ok = !afuera && (r !== col || (arriba && Math.random() < .3)); msg = afuera ? '¡Uh, se fue por arriba del travesaño!' : ok ? (r === col ? '¡GOL! Se tiró bien, pero la clavaste arriba' : `¡GOL! El arquero se tiró ${lado[r]}`) : `Atajó: se tiró ${lado[r]}` } }
  M0.res = (M0.res || []).concat(ok ? 1 : 0); M0.ok += ok ? 1 : 0; M0.tiro++; M0.msg = msg; M0.ultimoOk = ok; drawMini();
}
// ---- Momentos del DT a pantalla completa ----
const MOMENTOS_DT = ['compra', 'v1', 'clasico', 'asc', 'camp'];

// ===================== Partido animado, contra amigos, historia y estilo (pantallas) =====================
// ---- Cancha animada con relato ----
// Si los colores de los dos equipos se parecen, el visitante usa su segundo color.
function colAway(a, b) {
  const p = s => /^#[0-9a-f]{6}$/i.test(s || '') ? [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16)) : [128, 128, 128];
  const d = (x, y) => { const A = p(x), B = p(y); return Math.abs(A[0] - B[0]) + Math.abs(A[1] - B[1]) + Math.abs(A[2] - B[2]) };
  return d(a.c1, b.c1) < 110 ? b.c2 : b.c1;
}
// Colores que se vean sobre el fondo oscuro: si la camiseta es muy oscura, se usa el otro color.
function coloresVivo(ch, ca) {
  const p = s => /^#[0-9a-f]{6}$/i.test(s || '') ? [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16)) : [128, 128, 128], L = s => { const x = p(s); return .299 * x[0] + .587 * x[1] + .114 * x[2] };
  const v = (a, b) => L(a) >= 60 ? a : L(b) >= 60 ? b : '#cfd8d3', h = v(ch.c1, ch.c2), a0 = colAway(ch, ca), a = v(a0, a0 === ca.c1 ? ca.c2 : ca.c1);
  return [h, a === h ? (h === ca.c2 ? ca.c1 : ca.c2) : a];
}
// Marcador tipo transmisión: escudos, resultado, minuto, goleadores y línea de tiempo con los goles.
function marcadorVivo(Lg, m, min, est, sub, info, pid, pie) {
  const ch = Lg.clubs[m.h], ca = Lg.clubs[m.a], [cH, cA] = coloresVivo(ch, ca), g = golesHasta(m, min), hasta = est === 'fin' ? 999 : min;
  const goles = s => { const by = new Map(); m.ev.filter(e => e[1] === 'gol' && e[2] === s && e[0] <= hasta).forEach(e => by.set(e[3], (by.get(e[3]) || []).concat(e[0])));
    return [...by].map(([i, ms]) => `<div${i === pid ? ' class="acc"' : ''}>⚽ ${apellido(Lg.pl[i].n)} ${ms.map(x => x + "'").join(', ')}</div>`).join('') + m.ev.filter(e => e[1] === 'roja' && e[2] === s && e[0] <= hasta).map(e => `<div>🟥 ${apellido(Lg.pl[e[3]].n)} ${e[0]}'</div>`).join('') };
  const marcas = m.ev.filter(e => (e[1] === 'gol' || e[1] === 'roja') && e[0] <= hasta).map(e => `<i class="mk" style="left:${Math.min(100, e[0] / 90 * 100)}%;background:${e[2] ? cA : cH}" title="${e[0]}'">${e[1] === 'gol' ? '⚽' : '🟥'}</i>`).join('');
  const pill = est === 'et' ? '<span class="mv-min et">ENTRETIEMPO</span>' : est === 'fin' ? '<span class="mv-min fin">FINAL</span>' : `<span class="mv-min"><i></i>EN VIVO · ${min}'</span>`;
  const lado = (c, s) => `<div class="mv-eq">${escudo(c, 50)}<b>${esc(c.n)}</b><small>${info(s)}</small></div>`, gl0 = goles(0), gl1 = goles(1);
  return `<div class="card mv" style="--h:${cH};--a:${cA}"><div class="mv-sub">${sub}</div>
   <div class="mv-row">${lado(ch, 0)}<div class="mv-sc"><div class="mv-g">${g[0]}<span>-</span>${g[1]}</div>${pill}</div>${lado(ca, 1)}</div>
   ${gl0 || gl1 ? `<div class="mv-gl"><div>${gl0}</div><div style="text-align:right">${gl1}</div></div>` : ''}
   <div class="mv-tl"><div class="mv-tlb"><i style="width:${est === 'fin' ? 100 : Math.min(100, min / 90 * 100)}%"></i></div><span class="mv-ht"></span>${marcas}</div>
   <div class="mv-tlx"><span>0'</span><span>45'</span><span>90'</span></div>${pie || ''}</div>`;
}
// Minuto a minuto: cada jugada con el color de su equipo; el más nuevo arriba.
function eventosVivo(Lg, m, min, pid) {
  const ch = Lg.clubs[m.h], [cH, cA] = coloresVivo(ch, Lg.clubs[m.a]), evs = m.ev.filter(e => e[0] <= min).slice().reverse(); let paso = false;
  const filas = evs.map(e => { let d = ''; if (!paso && min > 45 && e[0] <= 45) { paso = true; d = '<div class="ev-div">Entretiempo</div>' }
    return d + `<div class="ev2 ${e[3] === pid || e[4] === pid ? 'yo' : ''} ${e[1] === 'gol' ? 'gol' : ''}" style="--c:${e[2] ? cA : cH}"><span class="m">${e[0]}'</span><span>${evTxt(Lg, e, m)}</span></div>` });
  return `<div class="card"><h3>📋 Minuto a minuto</h3>${evs.length ? verMas(filas, 8, 'Ver todas las jugadas') : '<p class="mut">Recién arranca…</p>'}${min > 45 && !paso ? '<div class="ev-div">Entretiempo</div>' : ''}<div class="ev-div">Arrancó el partido</div></div>`;
}
// Los otros partidos: una fila por partido; si hubo gol hace poco, el resultado titila.
function otrosVivo(Lg, lista, min, titulo, live, pen) {
  return `<div class="card"><h3>${titulo}</h3>${lista.map(x => { const gg = golesHasta(x, min), ult = x.ev.filter(e => e[1] === 'gol' && e[0] <= min).pop(), nuevo = live && ult && min - ult[0] <= 3;
    return `<div class="ot${nuevo ? ' nuevo' : ''}"><span class="ot-n">${esc(Lg.clubs[x.h].n)}</span>${escudo(Lg.clubs[x.h], 18)}<b class="ot-s">${nuevo ? '⚽ ' : ''}${gg[0]} - ${gg[1]}${pen && x.pen != null ? ' (p)' : ''}</b>${escudo(Lg.clubs[x.a], 18)}<span class="ot-n">${esc(Lg.clubs[x.a].n)}</span></div>` }).join('')}
   ${live ? '<p class="mut" style="font-size:12.5px;margin:8px 0 0">Se actualizan solos · el resultado titila cuando hay gol</p>' : ''}</div>`;
}

const hashN = (...a) => { let h = 2166136261; a.join('|').split('').forEach(ch => { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619) }); return (h >>> 0) / 4294967296 };
const RELATO = {
  gol: ['¡GOOOOOL! ¡{n} la manda a guardar!', '¡QUÉ GOLAZO de {n}! ¡Imposible para el arquero!', '¡Adentro! {n} no perdona', '¡Gol, gol, gol! ¡{n} la clavó!'],
  ata: ['¡Tapadón de {a}! Le sacó el gol a {n}', '¡Qué manos de {a}! {n} ya lo gritaba', '{n} le pegó fuerte… ¡y {a} la sacó!'],
  pal: ['¡Uhhh! ¡{n} la estrelló en el palo!', '¡La madera salvó al arquero! Remate de {n}'],
  afu: ['{n} le pegó y se fue cerca del palo', '¡La tiró a la tribuna {n}!', '{n} probó de lejos: desviado'],
  ama: ['Amarilla para {n}: se la ganó', 'El árbitro saca la amarilla: {n}'],
  roja: ['¡Roja para {n}! Se va a las duchas', '¡Expulsado {n}! Su equipo se queda con uno menos'],
  qui: ['¡Cruce salvador de {n}! Le sacó la pelota en el área'],
  nada: ['Se juega en la mitad de la cancha…', 'Los dos equipos se estudian', 'Toque, toque… buscan el hueco', 'Pelota dividida en el medio']
};
function canchaVivo(Lg, m, min, t0, pid) {
  const evs = m.ev.filter(e => e[0] <= min && ['gol', 'ata', 'pal', 'afu', 'ama', 'roja', 'qui'].includes(e[1])), rec = evs.filter(x => min - x[0] <= 2), e = [...rec].reverse().find(x => x[1] === 'gol') || [...rec].reverse().find(x => x[1] === 'roja') || evs[evs.length - 1], cerca = e && min - e[0] <= 2;
  const nom = i => i == null ? '' : esc(apellido(Lg.pl[i].n)), ch = [Lg.clubs[m.h], Lg.clubs[m.a]], col = [ch[0].c1, colAway(ch[0], ch[1])];
  const borde = s => col[s] === ch[s].c1 ? ch[s].c2 : ch[s].c1, k = Math.floor(min / 2);
  const rojos = new Set(m.ev.filter(x => x[1] === 'roja' && x[0] <= min).map(x => x[3]));
  // Los 22 en la cancha, en su línea; se van moviendo un poco cada dos minutos y empujan cuando atacan.
  const LX = { ARQ: 20, DEF: 80, MED: 142, DEL: 198 };
  const equipo = s => { const lista = ((min <= 45 ? (m.tit || m.xi) : (m.en || m.xi))[s] || []).filter(i => !rojos.has(i)), ps = (m.ps && m.ps[s]) || {}, lin = {};
    lista.forEach(i => { const q = ps[i] || Lg.pl[i].pos; (lin[q] = lin[q] || []).push(i) });
    const emp = cerca ? (e[2] === s ? 26 : -8) : (hashN(m.h, k) < .5 === !s ? 12 : -4);
    return Object.entries(lin).map(([q, ids]) => ids.map((i, j) => {
      const x0 = (LX[q] || 140) + (q === 'ARQ' ? 0 : emp + (hashN(i, k) - .5) * 18), y = 14 + (j + 1) * 212 / (ids.length + 1) + (hashN(k, i) - .5) * 14, x = s ? 380 - x0 : x0, yo = i === pid;
      return `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)})"><circle class="bob" r="${yo ? 8 : 6.5}" fill="${col[s]}" stroke="${yo ? '#fff' : borde(s)}" stroke-width="${yo ? 3 : 1.6}" style="animation-delay:-${(hashN(i) * 2.6).toFixed(2)}s"/>${yo ? `<rect x="-24" y="-24" width="48" height="13" rx="4" fill="#05150f" opacity=".85"/><text y="-14" text-anchor="middle" font-size="9.5" font-weight="700" fill="#ffd23f">${nom(i)}</text>` : ''}</g>`;
    }).join('')).join('');
  };
  let relato, pelota = '', extra = '';
  if (cerca) {
    const s = e[2], X = x => s ? 380 - x : x, hs = hashN(m.h, m.a, e[0], e[1], e[3]), y0 = 60 + hs * 120;
    const fin = { gol: [371, 108 + hs * 24], ata: [356, 112 + hs * 14], pal: [369, hs < .5 ? 101 : 139], afu: [384, hs < .5 ? 84 : 156], qui: [300, y0], ama: [230, y0], roja: [230, y0] }[e[1]];
    const ini = [['ama', 'roja', 'qui'].includes(e[1]) ? 200 : 240 + hs * 40, y0], el = Math.max(0, (Date.now() - t0(e[0])) / 1000);
    pelota = `<style>@keyframes b${e[0]}${e[1]}{from{transform:translate(${X(ini[0])}px,${ini[1]}px)}to{transform:translate(${X(fin[0])}px,${fin[1]}px)}}</style><path d="M${X(ini[0])} ${ini[1]} Q${X((ini[0] + fin[0]) / 2)} ${Math.min(ini[1], fin[1]) - 30} ${X(fin[0])} ${fin[1]}" stroke="#ffd23f" stroke-width="2.5" fill="none" stroke-dasharray="6 5" opacity=".9"/>
     <g style="animation:b${e[0]}${e[1]} 1.3s ease-out ${-el}s forwards"><circle r="5.5" fill="#fff" stroke="#111" stroke-width="1.5"/></g>`;
    if (e[1] === 'gol') extra = `<rect width="380" height="240" fill="${col[s]}" opacity=".18" class="flash"/><text x="190" y="136" text-anchor="middle" class="golazo">¡GOOOL!</text>`;
    const f = RELATO[e[1]]; relato = f[Math.floor(hs * f.length)].replace('{n}', nom(e[3])).replace('{a}', nom(e[4]));
    if (e[1] === 'gol') { const p = Lg.pl[e[3]], H = p.h && Lg.hum[p.h]; if (H && H.festejo && M.ESTILO[H.festejo]) relato += ` ${M.ESTILO[H.festejo].e} ¡Festeja con ${M.ESTILO[H.festejo].n.replace('Festejo: ', '')}!` }
  } else { const ph = hashN(m.h, k); relato = RELATO.nada[Math.floor(ph * RELATO.nada.length)]; pelota = `<g transform="translate(${(120 + ph * 140).toFixed(1)} ${(70 + hashN(m.a, k) * 100).toFixed(1)})"><circle r="5.5" fill="#fff" stroke="#111" stroke-width="1.5"/></g>` }
  const rayas = [...Array(10)].map((_, i) => `<rect x="${i * 38}" width="19" height="240" fill="#1f7343"/>`).join(''), gol = cerca && e[1] === 'gol';
  const arco = x => `<rect x="${x}" y="100" width="6" height="40" fill="rgba(255,255,255,.25)" stroke="#fff" stroke-width="1.5"/>`;
  return `<div class="card" style="padding:10px"><svg viewBox="0 0 380 240" width="100%" style="border-radius:10px;display:block"><rect width="380" height="240" fill="#1c6b3e"/>${rayas}
   <g fill="none" stroke="rgba(255,255,255,.75)" stroke-width="1.6"><rect x="8" y="8" width="364" height="224"/><line x1="190" y1="8" x2="190" y2="232"/><circle cx="190" cy="120" r="30"/><rect x="8" y="62" width="50" height="116"/><rect x="8" y="94" width="18" height="52"/><rect x="322" y="62" width="50" height="116"/><rect x="354" y="94" width="18" height="52"/><path d="M58 102 A22 22 0 0 1 58 138M322 102 A22 22 0 0 0 322 138"/></g>
   <circle cx="190" cy="120" r="2.5" fill="#fff"/>${arco(2)}${arco(372)}${equipo(0)}${equipo(1)}${pelota}${extra}</svg>
   <div class="rel${gol ? ' gol' : ''}"><span class="rel-m">${cerca ? e[0] : min}'</span><span>🎙️ "${relato}"</span></div></div>`;
}
function statsVivo(Lg, m, min) {
  const ev = m.ev.filter(e => e[0] <= min), cnt = (ts, s) => ev.filter(e => ts.includes(e[1]) && e[2] === s).length, ch = Lg.clubs[m.h], ca = Lg.clubs[m.a], cols = coloresVivo(ch, ca);
  const fila = (n, ts) => { const a = cnt(ts, 0), b = cnt(ts, 1), t = a + b; return `<div class="st"><div class="row" style="justify-content:space-between;font-size:14px"><b>${a}</b><span class="mut">${n}</span><b>${b}</b></div><div class="st-b"><i style="width:${t ? a / t * 100 : 0}%;background:${cols[0]}"></i><i style="width:${t ? b / t * 100 : 0}%;background:${cols[1]}"></i></div></div>` };
  return `<div class="card"><h3>📊 Estadísticas</h3><div class="row" style="justify-content:space-between;font-size:13px;margin-bottom:2px"><span class="cl">${escudo(ch, 18)} <b>${esc(ch.sh)}</b></span><span class="cl"><b>${esc(ca.sh)}</b> ${escudo(ca, 18)}</span></div>${fila('Remates', ['gol', 'ata', 'pal', 'afu'])}${fila('Al arco', ['gol', 'ata'])}${fila('Palos', ['pal'])}${fila('Amarillas', ['ama'])}${fila('Rojas', ['roja'])}</div>`;
}
function vibrarGoles(Lg, m, min) { // el celular vibra con los goles de tu jugador o de tu club
  const h = rol() === 'jug' ? yo() : null, cid = h ? Lg.pl[h.pid].c : (miClubDT() || {}).id, s = m.h === cid ? 0 : m.a === cid ? 1 : -1; if (s < 0) return;
  const g = m.ev.filter(e => e[1] === 'gol' && e[0] <= min && e[2] === s && (!h || e[3] === h.pid || true)).length, clave = `${Lg.ult.n}-${m.h}`;
  if (S.vib && S.vib.k === clave && g > S.vib.g && navigator.vibrate) navigator.vibrate([200, 80, 200]); S.vib = { k: clave, g };
}
// ---- Rumor y jugador de la fecha ----
function cardRumor(Lg) { const h = yo(); if (!h || !h.rumor || h.rumor.temp !== Lg.temp || Lg.f - h.rumor.k > 4) return ''; const c = Lg.clubs[h.rumor.c]; return `<div class="card" style="border-color:var(--acc)"><h3>👀 Rumores de pases</h3><p style="margin:0">"Según la radio, <b>${esc(c.n)}</b> (${M.DIVS[c.dv]}) mandó a alguien a verte en los últimos partidos."</p><p class="mut" style="font-size:13px">Si seguís así, en la próxima ventana te puede llegar la oferta.</p></div>` }
function cardJdf(Lg) {
  const j = Lg.jdf; if (!j || j.k !== Lg.f || j.temp !== Lg.temp || Lg.medio || enVivo(Lg)) return ''; const c = Lg.clubs[j.cid], p = Lg.pl[j.pid], H = Lg.hum[j.uid];
  return `<div class="card" style="background:radial-gradient(circle at 50% 0,#1f6b4d,#10261c)"><div style="font-size:13px;letter-spacing:3px;color:var(--acc)">⭐ JUGADOR DE LA FECHA ${j.k} · ${M.PX[Lg.co].n.toUpperCase()}</div>
   <div class="row" style="gap:14px;margin-top:8px;flex-wrap:nowrap">${H ? avatar(H.look, c.c1, c.c2, H.dorsal, 64, c.cam) : escudo(c, 60)}<div><div style="font-family:'Barlow Condensed';font-size:28px;font-weight:700">${esc(j.n)}</div><span class="mut">${esc(c.n)} · ${M.DIVS[j.dv]} · calificación ${String(j.r).replace('.', ',')}${j.g ? ` · ${j.g} gol${j.g > 1 ? 'es' : ''}` : ''}</span><br><button class="lnk" data-act="verPerfil" data-pid="${j.pid}">Ver su perfil</button></div></div></div>`;
}
// ---- Perfil público (link para compartir) ----
const linkPerfil = (co, pid) => `${location.origin}/#perfil-${co}-${pid}`;
function vistaPerfilPag() {
  const P = S.perfil, Lg = P.Lg; if (!Lg) return '<div class="wrap" style="padding-block:40px"><p class="mut">Cargando el perfil…</p></div>';
  const p = Lg.pl[P.pid], h = p && p.h && Lg.hum[p.h]; if (!h) return `<div class="wrap" style="padding-block:40px"><h1>La <span class="acc">Plantilla</span></h1><p>Ese perfil ya no existe.</p><button class="pri" data-act="cerrarPerfil">Ir al juego</button></div>`;
  const c = Lg.clubs[p.c], marco = h.estilo && h.estilo.marco, med = MEDALLAS.filter(m => m[2](h));
  const hist = (h.hitos || []).filter(x => !x.o).map(x => ({ n: x.n, temp: x.temp, t: `${ICON_HITO[x.k] || '•'} ${x.t}` })).concat((h.hist || []).map(x => ({ n: x.n, temp: x.temp, t: x.t }))).sort((a, b) => b.n - a.n).slice(0, 12);
  return `<div class="wrap" style="padding-block:20px 40px;max-width:560px"><h1 style="margin-bottom:12px">La <span class="acc">Plantilla</span></h1>
   <div class="card" style="${marco ? 'border:3px solid #ffd23f;box-shadow:0 0 18px rgba(255,210,63,.35)' : ''}"><div class="row" style="gap:14px;flex-wrap:nowrap">${avatar(h.look, c.c1, c.c2, h.dorsal, 90, c.cam)}<div><div style="font-family:'Barlow Condensed';font-size:32px;font-weight:700">${esc(h.nombre)}${marco ? ' 🏅' : ''}</div><span class="mut">${M.POSN[h.pos]} · ${esc(c.n)} · ${M.DIVS[c.dv]} · ${M.PX[Lg.co].f}</span></div></div>
    <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:6px;text-align:center;margin:14px 0">${[[h.est.g, 'goles'], [h.est.pj, 'partidos'], [med.length, 'medallas'], [(h.fama || 0).toLocaleString('es-AR'), 'seguidores']].map(([v, n]) => `<div><b style="font-size:20px;color:var(--acc)">${v}</b><br><span class="mut" style="font-size:12px">${n}</span></div>`).join('')}</div>
    <p style="font-size:24px;margin:0">${med.map(m => m[0]).join(' ')}</p></div>
   ${hist.length ? `<div class="card" style="margin-top:12px"><h3>📖 Su historia</h3>${hist.map(x => `<p style="margin:6px 0"><b>${esc(x.t)}</b> <span class="mut" style="font-size:13px">· temporada ${x.temp}</span></p>`).join('')}</div>` : ''}
   <div class="card" style="margin-top:12px;text-align:center"><p style="margin:0 0 8px"><b>¿Jugador o DT?</b> Armá tu carrera en La Plantilla: partidos en vivo todos los días.</p><button class="pri" data-act="cerrarPerfil">${tieneRol() ? 'Volver al juego' : 'Jugar gratis'}</button></div></div>`;
}
async function abrirPerfil(co, pid) { S.perfil = { co, pid, Lg: G && G.ligas && G.ligas[co] }; render(); if (!S.perfil.Lg && location.protocol !== 'file:') { try { S.perfil.Lg = await (await fetch('/api/liga/' + co)).json() } catch { } render() } }
// ---- Desafíos entre DTs y torneo relámpago ----
function cardDesafios(Lg) {
  const c = miClubDT(); if (!c) return ''; const ds = (Lg.desafios || []).filter(d => d.a === c.id || d.b === c.id).slice(-6).reverse(), rivales = Lg.clubs.filter(x => x.dt && x.id !== c.id), sh = id => esc(Lg.clubs[id].sh);
  const fila = d => { const r = d.res; if (d.estado === 'pend' && d.b === c.id) return `<div style="padding:8px 0;border-bottom:1px solid var(--ln)"><b>⚔️ ${esc(Lg.clubs[d.a].n)} te desafió</b><div class="row" style="margin-top:6px"><button class="pri sm" data-act="desafioSi" data-id="${d.id}">Aceptar y jugar</button><button class="sm" data-act="desafioNo" data-id="${d.id}">Ahora no</button></div></div>`;
    if (d.estado === 'pend') return `<p class="mut" style="margin:6px 0">⏳ Esperando que ${esc(Lg.clubs[d.b].n)} acepte.</p>`; if (d.estado === 'no') return `<p class="mut" style="margin:6px 0">${esc(Lg.clubs[d.b].n)} no aceptó.</p>`;
    return `<div class="row" style="justify-content:space-between;padding:6px 0;border-bottom:1px solid var(--ln)"><span>${sh(d.a)} <b>${r.gh} - ${r.ga}</b> ${sh(d.b)}${r.pen ? ` <span class="mut">(pen. ${r.pen[0]}-${r.pen[1]})</span>` : ''} ${r.w === c.id ? '✅' : '❌'}</span><button class="sm" data-act="verDesafio" data-id="${d.id}">Ver</button></div>` };
  return `<div class="card"><h3>⚔️ Desafíos</h3><p class="mut">Retá al club de otro DT de ${M.PX[Lg.co].n} a un amistoso: se juega apenas acepta. El que gana se lleva 500 hinchas.</p>
   ${rivales.length ? `<div class="row" style="flex-wrap:nowrap"><select id="desel" style="flex:1">${rivales.map(x => `<option value="${x.id}">${esc(x.n)} (${M.DIVS[x.dv]}) · ${esc(Lg.dts[x.dt] ? Lg.dts[x.dt].nombre : '')}</option>`).join('')}</select><button class="pri" data-act="desafiar">Desafiar</button></div>` : '<p class="mut">Todavía no hay otros clubes con DT en este país. ¡Invitá a tus amigos!</p>'}${ds.map(fila).join('')}</div>`;
}
function cardTorneo(Lg) {
  const c = miClubDT(); if (!c) return ''; const T = Lg.torneo || { estado: 'ins', ins: [] }, U = Lg.torneoUlt, sh = id => id == null ? '—' : esc(Lg.clubs[id].sh), anot = T.ins.includes(c.id);
  const cuadro = X => X && X.rondas ? `<div style="display:grid;grid-template-columns:repeat(${X.rondas.length},1fr);gap:6px;font-size:13px;margin-top:8px">${X.rondas.map((r, i) => `<div style="display:grid;gap:6px;align-content:center">${r.map(p => `<div style="background:#0a2219;border-radius:8px;padding:6px;${p.w === c.id ? 'border:1px solid #6fdc95' : ''}">${p.b == null ? `${sh(p.a)} pasa` : `${sh(p.a)} ${p.gh}-${p.ga} ${sh(p.b)}${p.pen ? '*' : ''}`}</div>`).join('')}<span class="mut" style="text-align:center;font-size:11px">${['Cuartos', 'Semis', 'Final'][i]}</span></div>`).join('')}</div>` : '';
  return `<div class="card"><h3>🏆 Torneo relámpago</h3><p class="mut">Hasta 8 clubes con DT del país. El sábado a las 22 h se juegan cuartos y semis, y el domingo la final. Premio: ${M.PREMIO_TORNEO[c.dv].toLocaleString('es-AR')} para la caja y 1.500 hinchas.</p>
   ${T.estado === 'ins' ? `<p>Anotados: <b>${T.ins.length} de 8</b> ${T.ins.map(sh).join(' · ')}</p>${anot ? '<p class="okc">✅ Tu club está anotado.</p>' : '<button class="pri" data-act="torneo">Anotar mi club</button>'}<p class="mut" style="font-size:13px">Se necesitan al menos 4 clubes.</p>` : `<p><b>¡Se está jugando!</b> La final es el domingo a las 22 h.</p>${cuadro(T)}`}
   ${U ? `<p style="margin:10px 0 0">Último campeón: <b class="acc">${esc(Lg.clubs[U.camp].n)}</b></p>${cuadro(U)}` : ''}</div>`;
}
// ---- Duelo de penales entre jugadores ----
function cardDuelos(Lg) {
  const h = yo(); if (!h) return ''; const ds = (Lg.duelos || []).filter(d => d.de === h.uid || d.para === h.uid).slice(-6).reverse(), rivales = Object.values(Lg.hum).filter(x => x.uid !== h.uid && !x.bot), nom = u => esc((Lg.hum[u] || {}).nombre || '?'), sum = a => a ? a.reduce((x, y) => x + y, 0) : 0, ic = a => a ? a.map(x => x ? '✅' : '❌').join('') : '';
  return `<div class="card"><h3>🥅 Duelo de penales</h3><p class="mut">5 penales cada uno con el minijuego. El que gana suma 300 seguidores. No se apuesta nada.</p>
   ${rivales.length ? `<div class="row" style="flex-wrap:nowrap"><select id="dusel" style="flex:1">${rivales.map(x => `<option value="${x.uid}">${esc(x.nombre)} · ${esc(Lg.clubs[Lg.pl[x.pid].c].sh)}</option>`).join('')}</select><button class="pri" data-act="dueloRetar">Desafiar</button></div>` : '<p class="mut">Todavía no hay otros jugadores en este país. ¡Invitá a tus amigos!</p>'}
   ${ds.map(d => d.estado === 'pend' && d.para === h.uid ? `<div style="padding:8px 0;border-bottom:1px solid var(--ln)"><b>${nom(d.de)} te desafió</b> · hizo ${sum(d.rA)} de 5<div class="row" style="margin-top:6px"><button class="pri sm" data-act="dueloResp" data-id="${d.id}">¡Patear mis 5!</button></div></div>`
    : d.estado === 'pend' ? `<p class="mut" style="margin:6px 0">⏳ ${nom(d.para)} todavía no pateó (vos hiciste ${sum(d.rA)}).</p>` : `<div style="padding:6px 0;border-bottom:1px solid var(--ln)"><div class="row" style="justify-content:space-between"><span>${nom(d.de)} <b>${sum(d.rA)} - ${sum(d.rB)}</b> ${nom(d.para)}</span><span>${d.w === h.uid ? '✅ Ganaste' : d.w ? '❌' : '🤝 Empate'}</span></div><span style="font-size:14px">${ic(d.rA)} · ${ic(d.rB)}</span></div>`).join('')}</div>`;
}
// ---- Tienda de estilo, festejo y look ----
function cardEstilo(Lg) {
  const h = yo(); if (!h) return ''; const E = h.estilo || {}, fes = Object.keys(M.ESTILO).filter(k => M.ESTILO[k].fes && E[k]);
  return `<div class="card" style="grid-column:1/-1"><h3>👕 Tienda de estilo</h3><p class="mut">Solo para lucirte: no te hacen jugar mejor. ${ONLINE() && !NET.beta ? 'Se paga con Mercado Pago (o a mano, abajo).' : ONLINE() ? 'Durante la prueba del juego no se cobra.' : 'En el modo local el pago es de mentira.'}</p>
   ${Object.entries(M.ESTILO).map(([k, x]) => `<div class="it"><div class="row" style="gap:10px;flex-wrap:nowrap"><span style="width:44px;height:44px;border-radius:12px;display:grid;place-items:center;font-size:22px;background:#0a2219;flex:none">${x.e}</span><div><b>${esc(x.n)}</b><br><span class="mut" style="font-size:13px">${esc(x.d)}</span></div></div><div>${E[k] || (k === 'pack' && Object.keys(M.ESTILO).every(j => j === 'pack' || E[j])) ? '<span class="chip y">Lo tenés</span>' : `<button class="pri sm" data-act="comprarEstilo" data-item="${k}">US$ ${x.usd}</button>`}</div></div>`).join('')}
   ${fes.length ? `<p style="margin:10px 0 4px"><b>Tu festejo de gol:</b></p><div class="opts">${fes.map(k => `<button class="sm ${h.festejo === k ? 'sel' : ''}" data-act="festejo" data-f="${k}">${M.ESTILO[k].e} ${esc(M.ESTILO[k].n.replace('Festejo: ', ''))}</button>`).join('')}</div>` : ''}
   ${ONLINE() && !NET.beta ? cardPagoManual(Lg, 'estilo', 'Pack completo', 0, M.ESTILO.pack.ars, M.ESTILO.pack.usd) : ''}</div>`;
}
const ACCS = ['Nada', 'Vincha', 'Aro', 'Tatuaje en el cuello'];
function cardLook(Lg) {
  const h = yo(); if (!h) return ''; if (!S.look || S.look.uid !== h.uid) S.look = { uid: h.uid, ...h.look }; const L0 = S.look, c = Lg.clubs[Lg.pl[h.pid].c];
  const opt = (k, lista, n) => `<div><div class="lab">${n}</div><div class="opts">${lista.map((x, i) => `<button class="sm ${(L0[k] || 0) === i ? 'sel' : ''}" data-lk="${k}" data-v="${i}">${x}</button>`).join('')}</div></div>`;
  return `<div class="card"><h3>🧑🏽 Tu jugador</h3><div class="row" style="justify-content:center">${avatar(L0, c.c1, c.c2, h.dorsal, 120, c.cam)}</div>${h.estilo && h.estilo.b_oro ? '<p class="acc" style="text-align:center;margin:4px 0">👟✨ Botines dorados</p>' : ''}
   <div class="grid" style="gap:10px;margin-top:8px">${opt('pelo', PELOS, 'Peinado')}${opt('barba', BARBAS, 'Cara')}${opt('acc', ACCS, 'Detalle')}</div>
   <button class="pri" data-act="guardarLook" style="margin-top:10px">Guardar look</button></div>`;
}

function vistaInicio(Lg) {
  const h = yo(), p = Lg.pl[h.pid], c = Lg.clubs[p.c], nx = M.proxima(Lg), hoy = h.hoy && h.hoy.n === nx;
  const k = Lg.f + 1, prox = M.partidosDe(Lg, c.dv, k).find(([a, b]) => a === c.id || b === c.id);
  const atrs = M.ATR[h.pos].map(([k2, n]) => `<div class="atr"><span>${n}</span><div class="bar"><i style="width:${h.atr[k2]}%"></i></div><span class="v">${dec(h.atr[k2])}</span></div>`).join('');
  const ent = h.it.ent ? M.TX[h.it.ent] : null;
  const accion = Lg.medio ? `<p class="acc">⚽ Se está jugando la fecha. Cuando termine el partido vas a poder entrenar para la próxima.</p><button class="sm" data-go="vivo">Ver el partido</button>` : p.les > 0 ? `<p class="badc">🚑 Estás lesionado: te perdés ${plural(p.les, 'fecha', 'fechas')}. Hoy solo podés descansar.</p><div class="row"><button class="pri" data-act="descansar" ${hoy ? 'disabled' : ''}>Descansar (+${M.recupera(h)} energía)</button><button data-act="comprar" data-id="k1">Kinesiólogo (${fm(2000)})</button></div>`
    : hoy ? `<p class="okc">✅ ${h.hoy.t === 'e' ? `Hoy entrenaste ${esc(M.ATR[h.pos].find(x => x[0] === h.hoy.a)[1].toLowerCase())}: +${dec(h.hoy.g, 2)}.` : `Hoy descansaste: +${h.hoy.g} de energía.`} Mañana podés de nuevo.</p>`
      : `<p class="mut" style="font-size:14px">Elegí qué entrenar hoy. <b>Si no entrenás, esta noche no jugás</b> (salvo que no haya otro en tu puesto). Gasta ${M.gasto(h)} de energía${ent ? ` · tenés ${esc(ent.n.toLowerCase())}` : ''}${c.dt && c.ob && c.ob.cen ? ` · tu club tiene centro de entrenamiento nivel ${c.ob.cen}` : ''}.</p>
      <div class="train">${M.ATR[h.pos].map(([k2, n]) => `<button data-act="entrenar" data-atr="${k2}">${n}<small>+${dec(M.ganancia(h, k2, Lg), 2)}</small></button>`).join('')}
      <button data-act="descansar">Descansar<small>+${M.recupera(h)} de energía · hoy no jugás</small></button></div>
      ${h.en < 35 ? '<p class="badc" style="margin-top:8px">Estás muy cansado: entrenar rinde la mitad. Podés descansar, pero esta noche no jugarías. Los masajes y el nutricionista ayudan.</p>' : ''}`;
  const ofs = h.ofertas.length ? `<div class="card" style="border-color:var(--acc)"><h3>📩 Ofertas de otros clubes</h3>${h.ofertas.map(o => { const oc = o.co ? null : Lg.clubs[o.c], D = o.dt && Lg.dts[o.dt], tt = { arriba: '⬆️ Club más grande', igual: '↔️ De tu nivel', abajo: '⬇️ Más chico: titular seguro' }[o.t]; return `<div class="it"><div>${tt ? `<span class="chip" style="font-size:12px">${tt}</span> ` : ''}${o.co ? `<span class="chip y" style="font-size:12px">🌎 Del exterior</span><br><b>${M.PX[o.co].f} ${esc(o.n)}</b> <span class="mut">· ${M.PX[o.co].n} · ${M.DIVS[o.dv]} · club de la IA · te mudás de país</span>` : `${clubTxt(Lg, o.c)} <span class="mut">· ${M.DIVS[oc.dv]} · ${D ? `DT: ${esc(D.nombre)}` : 'club de la IA'} · ${plural(M.humanosEn(Lg, o.c), 'persona', 'personas')} en el plantel</span>`}<br>Sueldo: <b>${fm(o.s)}</b> por fecha${o.anios ? ` · contrato por ${plural(o.anios, 'temporada', 'temporadas')}` : ''} <span class="mut">(hoy cobrás ${fm(h.sueldo)}) · vence en la fecha ${o.hasta}${o.cla ? ` · paga tu cláusula de ${fm(o.cla)}` : ''}</span></div><div class="row"><button class="pri sm" data-act="aceptar" data-id="${o.id}">Aceptar</button>${!o.dt && !o.neg ? `<button class="sm" data-act="negociar" data-id="${o.id}" data-pide="s">💰 +20% sueldo</button><button class="sm" data-act="negociar" data-id="${o.id}" data-pide="a">📅 Más años</button>` : ''}<button class="sm no" data-act="rechazar" data-id="${o.id}">Rechazar</button></div></div>` }).join('')}</div>` : '';
  const u = h.ultimo, ult = Lg.ult && Lg.ult.partidos.find(m => m.xi[0].includes(p.id) || m.xi[1].includes(p.id) || m.h === c.id || m.a === c.id);
  const mis = Lg.news.filter(x => x.u === h.uid).slice(0, 6), live = enVivo(Lg);
  const libre = h.libre ? `<div class="card" style="border-color:var(--ok)"><h3>🔓 Podés irte gratis</h3><p class="mut">Estuviste ${M.BANCO_MAX} fechas seguidas en el banco aunque entrenaste. Si querés, te vas a otro club de tu división sin pagar la cláusula.</p><button class="pri" data-act="irme">Irme a otro club</button></div>` : '';
  return `<div class="mas3">
  <div class="card"><div class="me-hero">${avatar(h.look, c.c1, c.c2, h.dorsal, 84, c.cam)}<div style="flex:1"><h2>${esc(h.nombre)}</h2>
   <div class="mut">${M.POSN[h.pos]} · ${clubTxt(Lg, c.id)} · ${M.DIVS[c.dv]} División</div>
   <div class="row" style="margin-top:6px"><span class="big">${dec(M.nivel(h))}</span><span class="mut">nivel${M.TX[h.it.bot] ? ` <span class="acc">+${M.TX[h.it.bot].bon} botines</span>` : ''}</span></div></div></div>
   <div style="margin-top:8px">${atrs}</div>
   <div class="atr"><span>Energía</span><div class="bar e ${h.en < 35 ? 'lo' : ''}"><i style="width:${h.en}%"></i></div><span class="v">${h.en}</span></div>
   <div class="row mut" style="margin-top:8px;font-size:14px"><span>Sueldo: <b class="acc">${fm(h.sueldo)}</b> por fecha</span><span>· Plata: <b>${fm(h.plata)}</b></span>${c.dt ? `<span>· Contrato hasta la temporada ${h.contrato ? h.contrato.hasta : Lg.temp} · cláusula ${fm(M.clausula(h))}</span>` : ''}</div></div>
   <div class="card"><h3>Hoy</h3>${accion}${extrasHoy(Lg, h)}</div>
   <div class="card"><h3>Próximo partido</h3>${prox ? `<p>${clubTxt(Lg, prox[0])} <span class="mut">vs</span> ${clubTxt(Lg, prox[1])}</p>
    ${M.esClasico(Lg, prox[0], prox[1]) ? '<p class="acc"><b>🔥 ¡Es el clásico!</b> Si ganan, premio doble.</p>' : ''}
    <p class="mut">Fecha ${k} de ${M.NFECHAS} · a las 22:00 (Argentina) · faltan <b data-cd>${dur(horaFecha(nx) - Date.now())}</b></p>
    ${(() => { const par = M.copaToca(Lg) && M.copaPares(Lg).find(x => x.includes(c.id)); return par ? `<p>🏆 <b>Copa hoy a las 19:00</b> (${M.COPA_RONDAS[Lg.copa.ronda]}): ${clubTxt(Lg, par[0])} <span class="mut">vs</span> ${clubTxt(Lg, par[1])}</p>` : '' })()}<p>${estadoTitular(Lg, h)}</p>` : '<p class="mut">Se está armando la nueva temporada.</p>'}</div>
  ${ofs}${libre}${cardCamino(Lg)}${cardCompartir(Lg)}
  ${M.espLibres(h) > 0 ? cardEspecialidades(h) : pleg('esp', cardEspecialidades(h), 'Se desbloquean subiendo de nivel')}${pleg('obj', cardObjetivos(Lg, h), objRes(Lg, h))}
   <div class="card"><h3>Última fecha</h3>${u && ult ? `<p>${clubTxt(Lg, ult.h)} <b>${live ? '–' : ult.gh} - ${live ? '–' : ult.ga}</b> ${clubTxt(Lg, ult.a)}</p>
    ${live ? '<p><button class="pri" data-go="vivo">Ver en vivo</button></p>' : `<p class="mut">${u.jugo ? `Jugaste: calificación <b class="acc">${dec(ult.rat[p.id] || 0)}</b>${ult.fig === p.id ? ' · ⭐ figura' : ''}` : 'No jugaste.'}</p>
    <p class="mut">Cobraste ${fm(u.sueldo)}${u.premio ? ` + ${fm(u.premio)} de premios (${u.det.join(', ')})` : ''}${u.gastos ? ` · pagaste ${fm(u.gastos)} de gastos` : ''}.</p><button class="sm" data-go="vivo">Ver el partido</button>`}` : '<p class="mut">Todavía no jugaste ningún partido.</p>'}</div>
   <div class="card"><h3>Novedades</h3>${mis.length ? `<ul class="news">${verMas(mis.map(x => `<li>${esc(conPesos(x.t))}${/^(Fecha \d+:|🏆 Copa|🔥 CLÁSICO)/u.test(x.t) ? '' : ` <span class="mut">(fecha ${x.n})</span>`}</li>`), 3)}</ul>` : '<p class="mut">Nada por ahora.</p>'}</div>
  </div>`;
}

function extrasHoy(Lg, h) {
  const c = Lg.clubs[Lg.pl[h.pid].c], nx = M.proxima(Lg), r = h.ue >= nx - 1 ? (h.racha || 0) : 0;
  const pers = c.pl.map(i => Lg.pl[i]).filter(p => p.h), hoy = pers.filter(p => { const x = Lg.hum[p.h]; return x.hoy && x.hoy.n === nx && x.hoy.t === 'e' }).length;
  return `<div class="grid" style="gap:6px;margin-top:12px">
   <div>🔥 Racha: <b>${plural(r, 'día seguido', 'días seguidos')}</b> entrenando <span class="mut">· cada ${M.RACHA} días, un premio${r ? ` (te ${M.RACHA - r % M.RACHA === 1 ? 'falta 1' : `faltan ${M.RACHA - r % M.RACHA}`})` : ''}</span></div>
   ${pers.length > 1 ? `<div>💪 Hoy entrenaron <b>${hoy} de ${pers.length}</b> personas de tu club <span class="mut">· si entrenan ${M.EQUIPO_MIN} o más, todos suman un 10% extra${hoy >= M.EQUIPO_MIN ? ' <b class="okc">¡hoy sí!</b>' : ''}</span></div>` : ''}</div>`;
}
function cardEspecialidades(h) {
  const lib = M.espLibres(h), tiene = h.esp || [], todas = M.ESPEC[h.pos], prox = M.ESP_NIVEL.find(n => M.nivel(h) < n);
  return `<div class="card ${lib > 0 ? '' : ''}" style="${lib > 0 ? 'border-color:var(--acc)' : ''}"><h3>⭐ Especialidades</h3>
   ${todas.map(([id, n, , d]) => `<div class="it"><div><b>${n}</b><br><span class="mut" style="font-size:15px">${d}</span></div><div>${tiene.includes(id) ? '<span class="chip y">La tenés</span>' : lib > 0 ? `<button class="sm pri" data-act="especialidad" data-id="${id}">Elegir</button>` : '<span class="mut">🔒</span>'}</div></div>`).join('')}
   <p class="mut" style="font-size:14px;margin-top:8px">${lib > 0 ? '¡Desbloqueaste una especialidad! Elegí una.' : prox ? `Se desbloquean a nivel ${M.ESP_NIVEL.join(' y ')}. Te falta llegar a ${prox}.` : 'Ya tenés las dos.'}</p></div>`;
}
function objRes(Lg, h) { const o = h.obj; return o && o.temp === Lg.temp && o.lista.length ? `${o.lista.filter(x => x.ok).length} de ${o.lista.length} cumplidos · ${fm(o.premio)} cada uno` : 'Empiezan la próxima temporada' }
function cardObjetivos(Lg, h) {
  const o = h.obj; if (!o || o.temp !== Lg.temp || !o.lista.length) return `<div class="card"><h3>🎯 Objetivos de la temporada</h3><p class="mut">El club te va a poner objetivos al empezar la próxima temporada.</p></div>`;
  return `<div class="card"><h3>🎯 Objetivos de la temporada</h3><p class="mut" style="font-size:15px">Te los puso el club. Por cada uno que cumplas cobrás <b class="acc">${fm(o.premio)}</b>.</p>
   ${o.lista.map(x => { const v = Math.min(x.meta, h.est[x.t] || 0); return `<div style="margin:8px 0"><div class="row" style="justify-content:space-between"><span>${x.ok ? '✅' : '⬜'} ${M.OBJ_TXT[x.t](x.meta)}</span><span class="mut">${v} de ${x.meta}</span></div><div class="bar e"><i style="width:${v / x.meta * 100}%"></i></div></div>` }).join('')}</div>`;
}
function vistaVivo(Lg) {
  const cu = Lg.copa && Lg.copa.ult, enCopa = cu && (S.vivoCopa ?? (faseCopa(Lg) && !enVivo(Lg)));
  const tog = cu ? `<div class="opts" style="margin-bottom:12px">${[[0, '⚽ Liga'], [1, '🏆 Copa']].map(([k, n]) => `<button class="sm ${!!enCopa === !!k ? 'sel' : ''}" data-vcopa="${k}">${n}${k && faseCopa(Lg) ? ' · en vivo' : !k && enVivo(Lg) ? ' · en vivo' : ''}</button>`).join('')}</div>` : '';
  if (enCopa) return tog + vistaCopaVivo(Lg);
  return tog + vistaVivoLiga(Lg);
}
function vistaCopaVivo(Lg) {
  const u = Lg.copa.ult, min = faseCopa(Lg) || 999, h = rol() === 'jug' ? yo() : null, pid = h ? h.pid : -1, cid = h ? Lg.pl[pid].c : (miClubDT() ? miClubDT().id : -1);
  const m = u.partidos.find(x => x.h === cid || x.a === cid) || u.partidos[0], g = golesHasta(m, min), evs = m.ev.filter(e => e[0] <= min).slice().reverse(), fin = min > 90;
  const otros = u.partidos.filter(x => x !== m);
  const live = !fin, t0 = mm => u.t + (mm - 1) * u.vel, D = i => M.DIVS[Lg.clubs[i ? m.a : m.h].dv];
  const pie = fin && m.pen != null ? `<p class="mv-pie acc">Empate: ganó ${esc(Lg.clubs[m.pen].n)} por penales.</p>` : '';
  return `<div class="vg"><div class="grid">${marcadorVivo(Lg, m, min, fin ? 'fin' : 'vivo', `🏆 Copa · ${M.COPA_RONDAS[u.r]} · temporada ${u.temp}`, D, pid, pie)}
   ${live ? canchaVivo(Lg, m, min, t0, pid) : ''}${live ? statsVivo(Lg, m, min) : ''}</div>
   <div class="grid">${eventosVivo(Lg, m, min, pid)}${otrosVivo(Lg, otros, min, 'Los otros partidos de la ronda', live, fin)}</div></div>
  ${equiposPartido(Lg, m, pid, null)}`;
}
function vistaVivoLiga(Lg) {
  const u = Lg.ult; if (!u) return `<div class="card"><h3>Partido</h3><p class="mut">Todavía no se jugó ninguna fecha. La próxima es a las 22:00 (Argentina).${ONLINE() ? ' Acordate de entrenar antes para poder jugar.' : ' Si querés probar ya, andá a ⚙️ y tocá “Jugar la próxima fecha ahora”.'}</p></div>`;
  const live = enVivo(Lg), min = live || 999, h = rol() === 'jug' ? yo() : null, pid = h ? h.pid : -1;
  const cid = h ? Lg.pl[pid].c : (miClubDT() ? miClubDT().id : -1);
  const m = u.partidos.find(x => x.xi[0].includes(pid) || x.xi[1].includes(pid)) || u.partidos.find(x => x.h === cid || x.a === cid) || u.partidos.find(x => x.d === 0);
  const g = golesHasta(m, min), evs = m.ev.filter(e => e[0] <= min).slice().reverse();
  const otros = u.partidos.filter(x => x.d === m.d && x !== m);
  const yoJ = m.xi[0].includes(pid) || m.xi[1].includes(pid);
  const pers = s => (m.tit || m.xi)[s].filter(i => Lg.pl[i].h).length, F = fase(Lg);
  const miS = Lg.medio && rol() !== 'jug' && miClubDT() ? (m.h === cid ? 0 : m.a === cid ? 1 : -1) : -1;
  // ¿Hay un club tuyo (como DT o ayudante) jugando esta fecha? Si estás mirando como jugador, te ofrecemos pasar.
  const otroRol = rol() === 'jug' ? ['dt', 'ay'].find(k => { const g = G[k]; if (!g) return false; const Lx = G.ligas[g.pais], D = Lx.dts[g.uid], c = D && D.club != null ? Lx.clubs[D.club] : null; return c && Lx.medio && Lx.ult.partidos.some(x => x.h === c.id || x.a === c.id) }) : null;
  const aviso = otroRol ? `<div class="card" style="margin-bottom:16px;border-color:var(--acc)"><p style="margin:0 0 8px">🔁 Estás mirando como jugador. Para hacer los cambios del entretiempo pasá a tu rol de ${otroRol === 'dt' ? 'DT' : 'ayudante'}.</p><button class="pri" data-rol="${otroRol}" data-go="vivo">Pasar a ${otroRol === 'dt' ? 'DT' : 'ayudante'} y hacer cambios</button></div>`
    : rol() !== 'jug' && miClubDT() && !Lg.medio && F && !F.et && (m.h === cid || m.a === cid) ? '<p class="mut" style="margin:0 0 12px">🔁 Los cambios se hacen en el entretiempo. Ahora se está jugando el segundo tiempo.</p>' : '';
  const est = !live ? 'fin' : F && F.et ? 'et' : 'vivo', t0 = mm => mm <= 45 ? u.t + (mm - 1) * u.vel : (u.t2 || u.t) + (mm - 46) * u.vel;
  const sub = `${M.esClasico(Lg, m.h, m.a) ? '<b class="acc">🔥 CLÁSICO</b> · ' : ''}Fecha ${u.k} · ${M.DIVS[m.d]} División · temporada ${u.temp}`;
  const pie = [!live && yoJ ? `<p class="mv-pie">Tu calificación: <b class="acc">${dec(m.rat[pid])}</b>${m.fig === pid ? ' · ⭐ ¡Fuiste la figura!' : ` · Figura: ${esc(Lg.pl[m.fig].n)}`}</p>` : '',
    h && !yoJ ? '<p class="mv-pie mut">No jugaste este partido.</p>' : '', !live && !h ? `<p class="mv-pie mut">Figura: ${esc(Lg.pl[m.fig].n)} (${dec(m.rat[m.fig])})</p>` : '',
    F && F.et ? `<p class="mv-pie acc"><b>Entretiempo.</b> El segundo tiempo arranca en ${dur(F.falta)}.</p>` : ''].join('');
  if (live) vibrarGoles(Lg, m, live);
  return `${miS === 0 || miS === 1 ? panelET(Lg, m, miS, F) : aviso}${cardClave(Lg, m, live)}<div class="vg"><div class="grid">
   ${marcadorVivo(Lg, m, min, est, sub, s => `👤 ${pers(s)} de 11`, pid, pie)}
   ${live ? canchaVivo(Lg, m, live, t0, pid) : ''}${live ? statsVivo(Lg, m, live) : ''}</div>
   <div class="grid">${eventosVivo(Lg, m, min, pid)}${otrosVivo(Lg, otros, min, 'Los otros partidos', live)}</div></div>
  ${!live && !Lg.medio && m.rat ? resumenPartido(Lg, m) : ''}
  ${equiposPartido(Lg, m, pid, F)}`;
}
// Los dos equipos del partido: quiénes están en la cancha (con su puesto) y quiénes en el banco.
function equiposPartido(Lg, m, pid, F) {
  const lado = s => {
    const c = Lg.clubs[s ? m.a : m.h], en = (m.en || m.xi)[s], ps = (m.ps && m.ps[s]) || {}, jugaron = new Set(m.xi[s].concat(m.tit ? m.tit[s] : []));
    const salieron = m.xi[s].filter(i => !en.includes(i)), banco = c.pl.filter(i => !jugaron.has(i) && !en.includes(i)).map(i => Lg.pl[i]).sort((a, b) => M.POS.indexOf(a.pos) - M.POS.indexOf(b.pos) || b.ov - a.ov);
    const no = p => p.les > 0 ? ' · 🚑' : (p.h && !M.enCondiciones(Lg, Lg.hum[p.h]) && !m.en) ? ' · no entrenó' : '';
    return `<div class="card"><h3 class="cl">${escudo(c, 26)} ${esc(c.n)}</h3>${cancha(Lg, en, pid, ps)}
     ${salieron.length ? `<p class="mut" style="font-size:14px;margin:8px 0 0">Salieron: ${salieron.map(i => esc(Lg.pl[i].n)).join(', ')}</p>` : ''}
     <div class="lab" style="margin-top:10px">Suplentes</div><div class="banco">${banco.map(p => `<div class="pc ${p.h ? 'h' : ''} ${p.id === pid ? 'yo' : ''}"><b>${apellido(p.n)}${p.h ? ' 👤' : ''}</b>${p.pos} · ${p.ov}${no(p)}</div>`).join('') || '<span class="mut">Sin suplentes.</span>'}</div></div>`;
  };
  return `<details class="pl eqp" data-pl="eqp"${PL.has('eqp') ? ' open' : ''}><summary><h3>👕 ${F && !F.et && F.min <= 45 || (F && F.et) ? 'Cómo salieron a la cancha' : 'Los equipos'}</h3><span class="plr">Titulares y suplentes de los dos equipos</span></summary><div class="grid g2">${lado(0)}${lado(1)}</div></details>`;
}
// ===================== cancha para mover jugadores =====================
// Tocá un jugador y después otro (o un lugar vacío, o el banco) para cambiarlos; en la compu también se pueden arrastrar.
// Un jugador en un puesto que no es el suyo se ve en rojo y juega con 5 puntos menos.
const apellido = n => esc(n.split(' ').slice(-1)[0]);
function chipJug(Lg, i, yoPid, q, extra) {
  const p = Lg.pl[i], pos = q || p.pos, fuera = pos !== p.pos;
  return `<div class="pc ${p.h ? 'h' : ''} ${i === yoPid ? 'yo' : ''} ${fuera ? 'fuera' : ''} ${extra || ''}"${extra && extra.includes('mov') ? ` draggable="true" data-dg="${i}" role="button" tabindex="0"` : ''}><b>${apellido(p.n)}${p.h ? ' 👤' : ''}</b>${fuera ? `${p.pos} de ${pos} · ${p.ov - M.FUERA}` : `${p.pos} · ${p.ov}`}</div>`;
}
function cancha(Lg, xi, yoPid, ps) {
  const lin = pos => xi.filter(i => ((ps && ps[i]) || Lg.pl[i].pos) === pos);
  return `<div class="pitch">${['DEL', 'MED', 'DEF', 'ARQ'].map(pos => `<div class="ln">${lin(pos).map(i => chipJug(Lg, i, yoPid, ps && ps[i])).join('') || '<span class="mut">—</span>'}</div>`).join('')}</div>`;
}
// st: { xi, ps } (lo que se está armando), T: lugares por línea, banco: ids que pueden entrar, no(p): por qué no puede entrar (o '').
function editorCancha(Lg, ctx, st, T, banco, no) {
  const pick = S.pick && S.pick.ctx === ctx ? S.pick.id : null, c = x => x === pick ? 'mov pick' : 'mov';
  const lineas = ['DEL', 'MED', 'DEF', 'ARQ'].map(q => { const ids = st.xi.filter(i => st.ps[i] === q), vac = Math.max(0, T[q] - ids.length);
    return `<div class="ln">${ids.map(i => chipJug(Lg, i, -1, q, c(i))).join('')}${`<div class="pc vacio" data-slot="${q}" role="button" tabindex="0">+ ${q}</div>`.repeat(vac)}</div>` }).join('');
  const bn = banco.filter(i => !st.xi.includes(i)).map(i => { const p = Lg.pl[i], r = no(p); return r ? `<div class="pc no" title="${esc(r)}"><b>${apellido(p.n)}${p.h ? ' 👤' : ''}</b>${p.pos} · ${esc(r)}</div>` : chipJug(Lg, i, -1, null, c(i)) }).join('');
  const fuera = st.xi.filter(i => st.ps[i] !== Lg.pl[i].pos).length;
  return `<div data-ctx="${ctx}"><div class="pitch">${lineas}</div>
   ${pick != null && st.xi.includes(pick) ? `<div class="row" style="margin-top:8px"><span class="mut">Elegiste a <b>${apellido(Lg.pl[pick].n)}</b>: tocá a otro para cambiarlos o</span><button class="sm" data-alb="1">Mandarlo al banco</button></div>` : ''}
   <div class="lab" style="margin-top:10px">Suplentes</div><div class="banco" data-banco="1">${bn || '<span class="mut">No hay suplentes.</span>'}</div>
   <p class="mut" style="font-size:14px;margin-top:8px">Tocá un jugador y después otro para cambiarlos (o arrastralos). Tocá un lugar vacío para mandarlo ahí.${fuera ? ` <b class="badc">${fuera} fuera de su puesto: juega${fuera > 1 ? 'n' : ''} con ${M.FUERA} puntos menos.</b>` : ''}</p></div>`;
}
// Mueve un jugador: a = id que se mueve; b = { id } | { slot } | { banco }.
function mover(ctx, a, b) {
  const E = ctxEditor(ctx); if (!E) return; const { st, T, no } = E, en = i => st.xi.includes(i), Lg = LD();
  if (b.id != null) {
    const t = b.id; if (t === a) return;
    if (en(a) && en(t)) { const q = st.ps[a]; st.ps[a] = st.ps[t]; st.ps[t] = q }
    else if (!en(a) && en(t)) { const r = no(Lg.pl[a]); if (r) return toast(r, 1); st.xi = st.xi.map(i => i === t ? a : i); st.ps[a] = st.ps[t]; delete st.ps[t] }
    else if (en(a) && !en(t)) { const r = no(Lg.pl[t]); if (r) return toast(r, 1); st.xi = st.xi.map(i => i === a ? t : i); st.ps[t] = st.ps[a]; delete st.ps[a] }
  } else if (b.slot) { if (en(a)) st.ps[a] = b.slot; else if (st.xi.length < 11) { const r = no(Lg.pl[a]); if (r) return toast(r, 1); st.xi.push(a); st.ps[a] = b.slot } }
  else if (b.banco && en(a)) { st.xi = st.xi.filter(i => i !== a); delete st.ps[a] }
  st.ps = M.asignar(Lg, st.xi, T, st.ps);
}
// Qué se está armando en cada pantalla: el equipo del próximo partido (xi) o los cambios del entretiempo (ht).
function ctxEditor(ctx) {
  const Lg = LD(), c = miClubDT(); if (!c) return null;
  if (ctx === 'xi') { if (!S.xiSel) return null; const st = { get xi() { return S.xiSel }, set xi(v) { S.xiSel = v }, get ps() { return S.xiPs }, set ps(v) { S.xiPs = v } };
    return { st, T: M.formDe(c), no: p => p.les > 0 ? 'lesionado' : (p.h && !M.enCondiciones(Lg, Lg.hum[p.h])) ? 'hoy no entrenó' : '' } }
  const m = Lg.ult && Lg.ult.partidos.find(x => x.h === c.id || x.a === c.id); if (!m || !S.ht) return null;
  const s = m.h === c.id ? 0 : 1, cur = m.xi[s], lesion = new Set(m.les.map(x => x[0])), F = M.FORMS[S.ht.f];
  return { st: S.ht, T: { ARQ: 1, DEF: F[0], MED: F[1], DEL: F[2] }, no: p => p.les > 0 || lesion.has(p.id) ? 'lesionado' : (p.h && !M.enCondiciones(Lg, Lg.hum[p.h]) && !cur.includes(p.id)) ? 'hoy no entrenó' : '' };
}
// Cambios del entretiempo: formación y hasta 5 cambios, que entran en el segundo tiempo. Nadie sale solo: los cambios los hace el cuerpo técnico.
function panelET(Lg, m, s, F) {
  if (F && !F.et && !S.htAbierto) return `<div class="card row" style="margin-bottom:16px;border-color:var(--acc);justify-content:space-between"><span>🔁 En el entretiempo vas a poder cambiar la formación y hacer hasta 5 cambios.</span><button class="sm pri" data-act="abrirET">Preparar cambios ahora</button></div>`;
  const c = miClubDT(), cur = m.xi[s], ya = c.ht && c.ht.n === Lg.ult.n, ps0 = (m.ps && m.ps[s]) || {};
  const T0 = { DEF: 0, MED: 0, DEL: 0 }; cur.forEach(i => { const q = ps0[i] || Lg.pl[i].pos; if (q !== 'ARQ') T0[q]++ }); const f0 = `${T0.DEF}-${T0.MED}-${T0.DEL}`;
  if (!S.ht || S.ht.n !== Lg.ult.n || S.ht.c !== c.id) S.ht = { n: Lg.ult.n, c: c.id, xi: (ya ? c.ht.xi : cur).slice(), ps: { ...(ya ? (c.ht.ps || {}) : ps0) }, f: ya ? c.ht.f : (M.FORMS[f0] ? f0 : (c.form || '4-3-3')) };
  const H = S.ht, E = ctxEditor('ht'); H.ps = M.asignar(Lg, H.xi, E.T, H.ps);
  const nExp = Object.keys(((m.exp || [])[s]) || {}).length, cambios = H.xi.filter(i => !cur.includes(i)).length, bien = H.xi.length === 11 - nExp && cambios <= 5, lesion = m.les.filter(x => cur.includes(x[0]));
  return `<div class="card" style="margin-bottom:16px;border-color:var(--acc)"><h3>🔁 Cambios para el segundo tiempo</h3>
   <p class="mut">${F && F.et ? `Es el entretiempo: tenés ${dur(F.falta)} para mandarlos.` : 'Los podés mandar hasta que arranque el segundo tiempo.'} Podés cambiar la formación y hacer hasta 5 cambios. ${ya ? '<b class="okc">Ya mandaste cambios (los podés corregir).</b>' : 'Si no mandás nada, siguen los mismos once.'}</p>
   ${lesion.length ? `<p class="badc">🚑 Se lesionó ${lesion.map(x => esc(Lg.pl[x[0]].n)).join(' y ')}: si no lo cambiás, el juego lo reemplaza por el mejor suplente de su puesto.</p>` : ''}
   <div class="opts" style="margin:8px 0">${Object.keys(M.FORMS).map(f => `<button class="sm ${H.f === f ? 'sel' : ''}" data-htf="${f}">${f}</button>`).join('')}</div>
   <p><b class="${bien ? 'okc' : 'acc'}">${H.xi.length} de 11</b> <span class="mut">· <span class="${cambios <= 5 ? '' : 'badc'}">${cambios} de 5 cambios</span></span></p>
   ${editorCancha(Lg, 'ht', H, E.T, c.pl.slice().sort((a, b) => Lg.pl[b].ov - Lg.pl[a].ov), E.no)}
   <div style="margin-top:12px"><b>🗣️ Charla del entretiempo</b><div style="display:grid;gap:6px;margin-top:6px">${Object.entries(M.CHARLAS).map(([k, o]) => `<button class="sm ${H.charla === k ? 'sel' : ''}" style="text-align:left" data-act="charla" data-ch="${k}">${o.n} <span class="mut" style="float:right">${o.d}</span></button>`).join('')}</div></div>
   <div class="row" style="margin-top:8px"><button class="pri" data-act="mandarET" ${bien ? '' : 'disabled'}>Mandar cambios</button>${F && F.et && !ONLINE() ? '<button data-act="segundoYa">Empezar el segundo tiempo ya (modo prueba)</button>' : ''}</div></div>`;
}
function estadoJug(Lg, x, al) {
  if (x.les > 0) return '<span class="chip n">🚑 Lesionado</span>';
  if (x.h && !M.enCondiciones(Lg, Lg.hum[x.h])) return '<span class="chip n">Hoy no entrenó</span>';
  return al.xi.includes(x.id) ? '<span class="chip y">Titular</span>' : '<span class="mut">Banco</span>';
}
function vistaClub(Lg) {
  const h = yo(), p = Lg.pl[h.pid], c = Lg.clubs[p.c], al = M.alineacion(Lg, c.id);
  const pers = al.xi.filter(i => Lg.pl[i].h).length, D = c.dt && Lg.dts[c.dt];
  const tb = M.tabla(Lg, c.dv, enVivo(Lg) ? Lg.ult.k : 0), pos = tb.findIndex(x => x.id === c.id) + 1;
  return `<div class="card" style="margin-bottom:16px"><div class="row">${escudo(c, 56)}<div><h2>${esc(c.n)}</h2><div class="mut">${M.DIVS[c.dv]} División · ${pos}.º en la tabla · ${D ? `DT: <b>${esc(D.nombre)}</b> 👤` : 'Sin DT: lo maneja la IA'}</div></div></div>
   <p style="margin-top:12px"><b class="acc">${pers} de 11</b> titulares son personas. <span class="mut">Para jugar hay que entrenar ese día. ${D ? 'El DT elige quién juega.' : 'La IA pone a los mejores de cada puesto que entrenaron.'}</span></p></div>
  <div class="grid g2"><div class="card"><h3>Equipo titular</h3>${cancha(Lg, al.xi, h.pid, al.ps)}
   <p class="mut" style="font-size:14px;margin-top:10px">En amarillo y con 👤: personas. Con borde blanco: vos.</p></div>
  <div class="card"><h3>Plantel</h3><div class="scroll"><table><tr><th>Jugador</th><th>Puesto</th><th class="n">Nivel</th><th class="n">Goles</th><th></th></tr>
   ${c.pl.map(i => Lg.pl[i]).sort((a, b) => M.POS.indexOf(a.pos) - M.POS.indexOf(b.pos) || b.ov - a.ov).map(x => `<tr class="${x.id === h.pid ? 'me' : ''}"><td>${esc(x.n)}${x.h ? ' 👤' : ''}</td><td>${x.pos}</td><td class="n">${x.ov}</td><td class="n">${x.g}</td><td>${estadoJug(Lg, x, al)}</td></tr>`).join('')}</table></div></div></div>`;
}

function vistaCopa(Lg, miC) {
  const C = Lg.copa; if (!C) return '<div class="card"><p class="mut">La copa arranca con la temporada.</p></div>';
  const vivo = C.camp == null && (C.vivos.includes(miC) || C.espera.includes(miC)), pares = M.copaToca(Lg) || C.ronda < M.COPA_FECHAS.length ? M.copaPares(Lg) : [];
  const par = pares.find(x => x.includes(miC)), prox = C.camp == null && C.ronda < M.COPA_FECHAS.length ? M.COPA_FECHAS[C.ronda] : null;
  return `<div class="card" style="margin-bottom:16px"><h3>🏆 Copa ${M.PX[Lg.co].n} · temporada ${C.temp}</h3>
   <p class="mut">Los 80 clubes del país por eliminación directa (si empatan, penales). Se juega a las <b>19:00</b>, en los días de las fechas ${M.COPA_FECHAS.join(', ')}. Los clubes con DT cobran un premio por cada ronda que pasan.</p>
   ${C.camp != null ? `<p class="big acc">🏆 ${esc(Lg.clubs[C.camp].n)}</p><p class="mut">Campeón de la copa.</p>` : `<p>${prox ? `Próxima ronda: <b>${M.COPA_RONDAS[C.ronda]}</b>, el día de la fecha ${prox} a las 19:00. ` : ''}Quedan ${C.vivos.length + C.espera.length} clubes.</p>`}
   ${miC >= 0 ? `<p>${vivo ? `<span class="chip y">Tu club sigue en carrera</span>${par ? ` · próximo rival: ${clubTxt(Lg, par[0] === miC ? par[1] : par[0])}` : ''}` : C.camp === miC ? '<span class="chip y">¡Tu club es el campeón!</span>' : '<span class="chip n">Tu club quedó eliminado</span>'}</p>` : ''}</div>
  ${C.hist.slice().reverse().map((h, k) => `<div class="card" style="margin-bottom:12px"><h3>${M.COPA_RONDAS[h.r]} <span class="mut" style="font-size:15px">· fecha ${h.n}</span></h3><div class="scroll"><table>${h.res.filter(x => k === 0 || x[0] === miC || x[1] === miC).map(([a, b, ga, gb, pen]) => `<tr class="${a === miC || b === miC ? 'me' : ''}"><td class="w">${clubTxt(Lg, a)} <span class="mut">${M.DIVS[Lg.clubs[a].dv].slice(0, 3)}</span></td><td class="n"><b>${ga} - ${gb}</b>${pen != null ? ` <span class="mut">(pen. ${esc(Lg.clubs[pen].sh)})</span>` : ''}</td><td class="w">${clubTxt(Lg, b)} <span class="mut">${M.DIVS[Lg.clubs[b].dv].slice(0, 3)}</span></td></tr>`).join('') || '<tr><td class="mut">Tu club no jugó esta ronda.</td></tr>'}</table></div></div>`).join('')}`;
}
function vistaLiga(Lg0) {
  const miPais = (rol() === 'jug' ? G.jug : st()).pais, co = S.ligaCo || miPais, Lg = G.ligas[co];
  if (!Lg) { if (ONLINE()) bajarLiga(co, true).then(() => render()); return '<p class="mut">Cargando la liga…</p>' }
  const miC = rol() === 'jug' ? Lg0.pl[yo().pid].c : (miClubDT() ? miClubDT().id : -1);
  const dv = S.ligaDv ?? (co === miPais && miC >= 0 ? Lg0.clubs[miC].dv : 0);
  const live = enVivo(Lg), tb = M.tabla(Lg, dv, live ? Lg.ult.k : 0);
  const ult = Lg.ult && !live ? Lg.ult.partidos.filter(m => m.d === dv) : [];
  const prox = M.partidosDe(Lg, dv, Lg.f + 1), mio = Lg === Lg0;
  const ids = new Set(Lg.divs[dv]); const gol = Lg.pl.filter(p => ids.has(p.c) && p.g > 0).sort((a, b) => b.g - a.g || a.id - b.id).slice(0, 10);
  const modo = S.ligaModo || 'liga', cab = `<div class="row" style="margin-bottom:14px"><select id="lpais" aria-label="País">${M.PAISES.map(p => `<option value="${p.id}" ${co === p.id ? 'selected' : ''}>${p.f} ${p.n}</option>`).join('')}</select>
   <div class="opts">${[['liga', '⚽ Liga'], ['copa', '🏆 Copa']].map(([k, n]) => `<button class="${modo === k ? 'sel' : ''}" data-lmodo="${k}">${n}</button>`).join('')}</div>
   ${modo === 'liga' ? `<div class="opts">${M.DIVS.map((n, i) => `<button class="${dv === i ? 'sel' : ''}" data-dv="${i}">${n}</button>`).join('')}</div>` : ''}</div>`;
  if (modo === 'copa') return cab + vistaCopa(Lg, mio ? miC : -1);
  return `${cab}
  <div class="grid g2"><div class="card"><h3>${M.DIVS[dv]} División · Temporada ${Lg.temp}</h3><div class="scroll"><table class="tl">
   <tr><th>#</th><th>Club</th><th class="n">PJ</th><th class="n">G</th><th class="n">E</th><th class="n">P</th><th class="n">DG</th><th class="n">Pts</th></tr>
   ${tb.map((x, i) => `<tr class="${x.id === miC && mio ? 'me' : ''} ${i < M.SUBEN && dv > 0 ? 'zp' : ''} ${i >= M.NCLUB - M.SUBEN && dv < M.DIVS.length - 1 ? 'zr' : ''}"><td>${i + 1}</td><td>${clubTxt(Lg, x.id)}${Lg.clubs[x.id].dt ? ' <span class="mut" style="font-size:13px">📋</span>' : ''}${M.humanosEn(Lg, x.id) ? ` <span class="mut" style="font-size:13px">👤${M.humanosEn(Lg, x.id)}</span>` : ''}</td><td class="n">${x.pj}</td><td class="n">${x.g}</td><td class="n">${x.e}</td><td class="n">${x.p}</td><td class="n">${x.gf - x.gc}</td><td class="n"><b>${x.pts}</b></td></tr>`).join('')}
   </table></div><p class="mut" style="font-size:14px;margin-top:8px">${dv > 0 ? `Verde: suben ${M.SUBEN}. ` : ''}${dv < M.DIVS.length - 1 ? `Rojo: bajan ${M.SUBEN}. ` : ''}📋 = tiene DT · 👤 = personas en el plantel.</p></div>
  <div class="grid" style="align-content:start">
   ${ult.length ? `<div class="card"><h3>Resultados · fecha ${Lg.ult.k}</h3><table class="res">${ult.map(m => `<tr><td class="w">${clubTxt(Lg, m.h)}</td><td class="n"><b>${m.gh} - ${m.ga}</b></td><td class="w">${clubTxt(Lg, m.a)}</td></tr>`).join('')}</table></div>` : ''}
   ${prox.length ? `<div class="card"><h3>Próxima fecha (${Lg.f + 1} de ${M.NFECHAS})</h3><table class="res">${prox.map(([a, b]) => `<tr><td class="w">${clubTxt(Lg, a)}</td><td class="mut">${M.esClasico(Lg, a, b) ? '🔥' : 'vs'}</td><td class="w">${clubTxt(Lg, b)}</td></tr>`).join('')}</table>${prox.some(([a, b]) => M.esClasico(Lg, a, b)) ? '<p class="mut" style="font-size:14px;margin-top:6px">🔥 = clásico (premio doble para el que gana).</p>' : ''}</div>` : ''}
   ${cardIdeal(Lg, dv)}
   <div class="card"><h3>Goleadores</h3>${gol.length ? `<table>${gol.map(p => `<tr><td>${esc(p.n)}${p.h ? ' 👤' : ''}</td><td class="mut">${esc(Lg.clubs[p.c].sh)}</td><td class="n"><b>${p.g}</b></td></tr>`).join('')}</table>` : '<p class="mut">Todavía no hay goles.</p>'}</div>
  </div></div>${cardDiario(Lg)}${cardRanking(Lg)}${cardSalon()}`;
}

// Ranking de personas: de tu país o de toda Latinoamérica (online se pide al servidor, que lo arma cada 10 minutos).
async function traerRanking() {
  if (ONLINE()) { try { S.rank = await (await fetch('/api/ranking')).json() } catch { return toast('No se pudo cargar el ranking.', 1) } }
  else { const t = Object.values(G.ligas).map(M.rankingLiga); S.rank = { jug: t.flatMap(x => x.jug), dt: t.flatMap(x => x.dt) } }
  render();
}
function cardRanking(Lg) {
  const R = S.rank, amb = S.rkA || 'pais', cat = S.rkC || 'niv';
  const head = `<div class="opts" style="margin:6px 0">${[['pais', `${M.PX[Lg.co].f} ${M.PX[Lg.co].n}`], ['lat', '🌎 Latinoamérica']].map(([k, n]) => `<button class="sm ${amb === k ? 'sel' : ''}" data-rka="${k}">${n}</button>`).join('')}</div>
   <div class="opts" style="margin:6px 0">${[['niv', 'Nivel'], ['g', 'Goles'], ['fig', 'Figuras'], ['dt', 'DTs']].map(([k, n]) => `<button class="sm ${cat === k ? 'sel' : ''}" data-rkc="${k}">${n}</button>`).join('')}</div>`;
  if (!R) return `<div class="card" style="margin-top:16px"><h3>🏆 Ranking de personas</h3><p class="mut">Los mejores jugadores y DTs de verdad (no la máquina), de tu país y de toda Latinoamérica.</p><div class="row"><button class="pri" data-act="verRanking">Ver ranking</button><button data-act="verSalon">🏛️ Salón de la Fama</button></div></div>`;
  const yoN = rol() === 'jug' ? (yo() || {}).nombre : (Lg.dts[(st() || {}).uid] || {}).nombre;
  const fl = x => amb === 'lat' || x.co === Lg.co, flag = x => amb === 'lat' ? M.PX[x.co].f + ' ' : '';
  let filas;
  if (cat === 'dt') filas = R.dt.filter(fl).sort((a, b) => a.dv - b.dv || a.pos - b.pos || b.pts - a.pts).slice(0, 25).map((x, i) => `<tr class="${x.n === yoN ? 'me' : ''}"><td>${i + 1}</td><td>${flag(x)}<b>${esc(x.n)}</b><br><span class="mut" style="font-size:13px">${esc(x.c)} · ${M.DIVS[x.dv]}</span></td><td class="n">${x.pos}º<br><span class="mut" style="font-size:13px">${x.pts} pts</span></td></tr>`);
  else filas = R.jug.filter(fl).filter(x => cat === 'niv' || x[cat] > 0).sort((a, b) => b[cat] - a[cat] || b.niv - a.niv).slice(0, 25).map((x, i) => `<tr class="${x.n === yoN ? 'me' : ''}"><td>${i + 1}</td><td>${flag(x)}<b${x.mar ? ' style="color:#ffd23f"' : ''}>${esc(x.n)}${x.mar ? ' 🏅' : ''}</b> <span class="mut">${M.POSN ? esc(M.POSN[x.pos] || x.pos) : x.pos}</span><br><span class="mut" style="font-size:13px">${esc(x.c)} · ${M.DIVS[x.dv]}</span></td><td class="n"><b>${cat === 'niv' ? dec(x.niv) : x[cat]}</b><br><span class="mut" style="font-size:13px">${x.pj} PJ</span></td></tr>`);
  return `<div class="card" style="margin-top:16px"><h3>🏆 Ranking de personas</h3>${head}${filas.length ? `<div class="scroll"><table>${filas.join('')}</table></div>` : '<p class="mut">Todavía no hay nadie en este ranking.</p>'}<p class="mut" style="font-size:13px;margin-top:6px">Solo personas, no la máquina. ${ONLINE() ? 'Se actualiza cada 10 minutos.' : ''} <button class="lnk" data-act="verRanking">Actualizar</button></p><button class="sm" data-act="verSalon">🏛️ ${S.verSalon ? 'Ocultar' : 'Ver'} el Salón de la Fama</button></div>`;
}
function cardIdeal(Lg, dv) {
  const modo = S.ideal || 'fecha', live = enVivo(Lg);
  const lista = modo === 'fecha' ? (Lg.ult && !Lg.medio && !live && Lg.ult.ideal ? Lg.ult.ideal[dv] : null) : M.idealTemporada(Lg, dv);
  const ult = (Lg.premios || []).slice(-1)[0], pr = ult && ult.div[dv];
  const chip = x => { const p = Lg.pl[x.i], c = p.c >= 0 ? Lg.clubs[p.c] : null; return `<div class="pc ${p.h ? 'h' : ''}"><b>${apellido(p.n)}${p.h ? ' 👤' : ''}</b>${c ? esc(c.sh) : ''} · ${String(x.v).replace('.', ',')}</div>` };
  const lin = pos => (lista || []).filter(x => Lg.pl[x.i].pos === pos);
  return `<div class="card"><h3>⭐ Equipo ideal</h3><div class="opts" style="margin-bottom:10px">${[['fecha', Lg.ult ? `De la fecha ${Lg.ult.k}` : 'De la fecha'], ['temp', 'De la temporada']].map(([k, n]) => `<button class="sm ${modo === k ? 'sel' : ''}" data-ideal="${k}">${n}</button>`).join('')}</div>
   ${lista && lista.length ? `<div class="pitch">${['DEL', 'MED', 'DEF', 'ARQ'].map(pos => `<div class="ln">${lin(pos).map(chip).join('')}</div>`).join('')}</div><p class="mut" style="font-size:14px;margin-top:8px">${modo === 'fecha' ? 'Los mejores calificados de la última fecha.' : 'Los mejores promedios de la temporada (con un mínimo de partidos).'}</p>` : `<p class="mut">${modo === 'fecha' ? (live || Lg.medio ? 'Se arma cuando termina la fecha.' : 'Todavía no se jugó ninguna fecha.') : 'Todavía no hay suficientes partidos.'}</p>`}
   ${pr ? `<p style="margin-top:10px">🏅 <b>Temporada ${ult.temp}:</b> ${pr.gol ? `goleador ${esc(Lg.pl[pr.gol.i].n)} (${pr.gol.g})` : ''}${pr.mejor ? ` · mejor jugador ${esc(Lg.pl[pr.mejor.i].n)} (${String(pr.mejor.v).replace('.', ',')})` : ''}</p>` : ''}</div>`;
}
const TGRUPOS = [['rend', '⚽ Rendimiento', ['bot', 'ent', 'nut', 'rep'], 'Te hacen mejor jugador. Lo contratado se paga por fecha, del sueldo, y se cancela cuando quieras.'],
  ['dia', '⚡ Del día', ['beb', 'mas', 'vid', 'kin'], 'Para usar hoy: energía, entrenar mejor o curarte.'],
  ['fama', '📱 Fama', ['fot', 'cm'], 'Más seguidores: con más seguidores llegan los sponsors, que te pagan por fecha.'],
  ['sol', '❤️ Solidario', ['don'], 'Donaciones para tu barrio: suman prestigio y seguidores, y salen en las novedades de la liga.'],
  ['pre', '✨ Lujos', ['pre'], 'No te hacen mejor jugador, pero se ven en tu perfil y en el ranking.']];
function vistaTienda(Lg) {
  const h = yo(), p = Lg.pl[h.pid], nx = M.proxima(Lg), modo = S.tmodo || 'juego', g = S.tcat || (innerWidth < 700 ? 'rend' : 'todo'), of = M.TX[M.ofertaDia(Lg)];
  const est = it => {
    if (it.cat === 'bot') return h.it.bot === it.id ? '<span class="chip y">Los tenés</span>' : (h.it.bot && M.TX[h.it.bot].bon >= it.bon) ? '<span class="chip">Tenés mejores</span>' : null;
    if (it.sub) return h.it[it.cat] === it.id ? `<span class="chip y">Contratado</span><button class="sm no" data-act="cancelar" data-cat="${it.cat}">Cancelar</button>` : null;
    if (it.cat === 'pre') return h.it.pre.includes(it.id) ? '<span class="chip y">Lo tenés</span>' : null;
    if (it.cat === 'don') return h.it.pre.includes(it.id) ? '<span class="chip y">❤️ Donado</span>' : null;
    if (it.cat === 'kin' && !(p.les > 0)) return '<span class="chip">Solo si estás lesionado</span>';
    if (it.cat === 'mas' && h.mas === nx) return '<span class="chip">Ya hoy</span>';
    if (it.cat === 'beb' && h.beb === nx) return '<span class="chip">Ya hoy</span>';
    if (it.cat === 'vid') return h.vid === nx ? '<span class="chip y">Listo para hoy</span>' : h.hoy && h.hoy.n === nx ? '<span class="chip">Mañana</span>' : null;
    if (it.cat === 'fot' && h.fot === Lg.total) return '<span class="chip">Ya en esta fecha</span>';
    return null;
  };
  const tile = it => { const e = est(it), pr = M.precioTienda(Lg, it), ok = /chip y/.test(e || '');
    return `<div class="tt${ok ? ' ok' : ''}${pr < it.p ? ' of' : ''}"><div class="te">${it.e || '🛍️'}</div><b>${esc(it.n)}</b><small>${it.d ? esc(it.d) : ''}${it.pr ? `${it.d ? ' · ' : ''}+${it.pr} de prestigio` : ''}</small>
     <div class="tp">${pr < it.p ? `<s>${fm(it.p)}</s> ` : ''}<b>${fm(pr)}</b>${it.sub ? ' <span>por fecha</span>' : ''}</div>
     <div class="tb">${e || `<button class="sm ${h.plata >= pr ? 'pri' : ''}" data-act="comprar" data-id="${it.id}" ${h.plata < pr ? 'disabled' : ''}>${it.sub ? 'Contratar' : it.cat === 'don' ? 'Donar' : 'Comprar'}</button>`}</div></div>` };
  const col = M.TIENDA.filter(it => it.cat === 'pre' || it.cat === 'don'), tengo = col.filter(it => h.it.pre.includes(it.id));
  const tabs = `<div class="opts" style="margin-bottom:12px"><button class="${modo === 'juego' ? 'sel' : ''}" data-tmodo="juego">🪙 Con plata del juego</button><button class="${modo === 'estilo' ? 'sel' : ''}" data-tmodo="estilo">⭐ Estilo</button></div>`;
  if (modo === 'estilo') return tabs + `<div class="grid g2">${cardEstilo(Lg)}</div>`;
  const grupos = TGRUPOS.filter(x => g === 'todo' || x[0] === g);
  return tabs + `<div class="card" style="margin-bottom:12px"><div class="row" style="justify-content:space-between;align-items:flex-end"><div><div class="mut" style="font-size:13px">Tu plata del juego</div><div class="big acc">${fm(h.plata)}</div></div><div class="mut" style="font-size:13px;text-align:right">Cobrás ${fm(h.sueldo)} por fecha<br>más premios por jugar bien</div></div>
   ${of ? `<div class="ofd"><span style="font-size:26px">${of.e}</span><div><b>🔥 Oferta de la fecha: ${esc(of.n)}</b><br><span class="mut" style="font-size:13px">${Math.round(M.OFERTA_DESC * 100)}% menos: ${fm(M.precioTienda(Lg, of))} en vez de ${fm(of.p)} · cambia con cada fecha</span></div></div>` : ''}
   <div style="margin-top:10px"><div class="mut" style="font-size:13px;margin-bottom:4px">Tu colección · ${tengo.length} de ${col.length}</div><div class="colec">${col.map(it => `<span title="${esc(it.n)}" class="${h.it.pre.includes(it.id) ? '' : 'no'}">${it.e}</span>`).join('')}</div></div></div>
   <div class="opts" style="margin-bottom:12px">${[['todo', 'Todo'], ...TGRUPOS.map(x => [x[0], x[1]])].map(([k, n]) => `<button class="sm ${g === k ? 'sel' : ''}" data-tcat="${k}">${n}</button>`).join('')}</div>
   ${grupos.map(([k, n, cats, d]) => `<div class="card" style="margin-bottom:12px"><h3>${n}</h3><p class="mut" style="font-size:13.5px">${d}</p><div class="tgrid">${M.TIENDA.filter(it => cats.includes(it.cat)).map(tile).join('')}</div></div>`).join('')}
   <p class="mut" style="font-size:13px">Todo lo de esta parte se paga con plata del juego, nunca con plata real.</p>`;
}

function cardSeleccion(Lg, h) {
  const S0 = M.seleccion(Lg), yo = S0.xi.includes(h.pid), u = Lg.selec;
  const nom = co => `${M.PX[co].f} ${M.PX[co].n}`;
  return `<div class="card" style="margin-top:16px"><h3>🌎 Selección de ${nom(Lg.co)}</h3>
   <p class="mut">Al terminar cada temporada se juega la <b>Copa de Selecciones</b> entre los países. Van las mejores personas de cada puesto (y se completa con los mejores de la IA de Segunda: cuantas más personas buenas tenga el país, más fuerte es la selección). ${h.convoc ? `Te convocaron ${plural(h.convoc, 'vez', 'veces')}.` : ''}</p>
   <p>${yo ? '<span class="chip y">Si fuera hoy, estarías convocado</span>' : '<span class="chip">Si fuera hoy, no estarías convocado</span>'} <span class="mut">· nivel de la selección: ${dec(S0.nivel)}</span></p>
   ${cancha(Lg, S0.xi, h.pid)}
   ${u ? `<h3 style="margin-top:12px">Copa de Selecciones · temporada ${u.temp}</h3><p>🏆 Campeón: <b>${nom(u.campeon)}</b>${u.clasif ? '' : ` · ${M.PX[Lg.co].n} no clasificó`}</p><table>${u.log.map(x => `<tr><td class="mut">${x.fase}</td><td>${nom(x.a)}</td><td class="n"><b>${x.ga} - ${x.gb}</b>${x.pen ? ' <span class="mut">(pen.)</span>' : ''}</td><td>${nom(x.b)}</td></tr>`).join('')}</table>` : ''}</div>`;
}
function vistaCarrera(Lg) {
  const cima = `<div class="flat">${cardFama(Lg)}${cardHistoria(Lg)}${cardMedallas()}${pleg('look', cardLook(Lg), 'Cambiá el peinado, la barba y los detalles')}<div class="card"><h3>🔗 Tu perfil</h3><p class="mut">Un link con tu jugador, tus números, tus medallas y tu historia, para mandar por WhatsApp.</p><div class="row"><button class="pri" data-act="compartirPerfil">Compartir mi perfil</button><button data-act="verPerfil" data-pid="${yo() ? yo().pid : ''}">Verlo</button></div></div></div>`;
  const h = yo(), e = h.est, pr = M.prestigio(h);
  const gente = Object.values(Lg.hum).map(x => ({ x, nv: M.nivel(x), pr: M.prestigio(x) })).sort((a, b) => b.nv - a.nv).slice(0, 20);
  return `<div class="mas3">` + cima + `<div class="flat"><div class="card"><h3>Esta temporada</h3>
   <div class="mini3"><div><b>${e.pj}</b><span>partidos</span></div><div><b>${e.g}</b><span>goles</span></div><div><b>${e.as}</b><span>asistencias</span></div><div><b>${e.pj ? dec(e.cal / e.pj) : '–'}</b><span>promedio</span></div><div><b>${e.fig}</b><span>veces figura</span></div><div><b>${h.tit}</b><span>títulos</span></div></div></div>
  <div class="card"><h3>Prestigio: <span class="acc">${pr}</span></h3><p style="font-size:30px;margin:0">${h.it.pre.map(id => M.TX[id].e).join(' ') || '<span class="mut" style="font-size:16px">Todavía no te compraste nada. Mirá la tienda.</span>'}</p>
   <p class="mut" style="font-size:15px;margin-top:8px">Cada título suma 15 de prestigio y cada premio, 10.</p>
   ${(h.premios || []).length ? `<h3 style="margin-top:12px">🏅 Premios</h3><ul class="news">${h.premios.slice().reverse().map(x => `<li>${esc(x.t)} de ${M.DIVS[x.d]} <span class="mut">(temp. ${x.temp})</span></li>`).join('')}</ul>` : ''}</div></div>
  ${cardSeleccion(Lg, h)}
  <div class="flat">${pleg('hist', `<div class="card"><h3>📜 Tu historia completa</h3><ul class="news">${h.hist.slice().reverse().map(x => `<li>${esc(conPesos(x.t))} <span class="mut">(temp. ${x.temp})</span></li>`).join('')}</ul></div>`, 'Todo lo que te pasó, temporada por temporada')}
  <div class="card"><h3>Personas en ${M.PX[Lg.co].f} ${M.PX[Lg.co].n}</h3><div class="scroll"><table><tr><th>Jugador</th><th>Club</th><th class="n">Nivel</th><th class="n">Prestigio</th></tr>
   ${gente.map(({ x, nv, pr }) => `<tr class="${x.uid === h.uid ? 'me' : ''}"><td>${esc(x.nombre)}${x.bot ? ' <span class="mut">(prueba)</span>' : ''}</td><td>${esc(Lg.clubs[Lg.pl[x.pid].c].sh)}</td><td class="n">${dec(nv)}</td><td class="n">${pr}</td></tr>`).join('')}</table></div></div></div></div>`;
}

// ===================== DT =====================
// Pago a mano (para quien no tiene Mercado Pago): transferencia o PayPal, y el comprobante por correo.
const CORREO_PAGOS = 'republicanaranjaok@gmail.com';
function cardPagoManual(Lg, tipo, club, dv, pesosX, usdX) {
  if (!ONLINE() || NET.beta) return '';
  const P = NET.precios || {}, pesos = pesosX || (tipo === 'edicion' ? P.edicion : dv === 1 ? P.segunda : P.club), usd = usdX || (tipo === 'edicion' ? M.PRECIO_EDIT_USD : M.PRECIO_USD[dv]);
  return `<details class="card" style="margin-top:12px"><summary style="cursor:pointer"><b>¿No tenés Mercado Pago? Pagá por transferencia o PayPal</b></summary>
   <ol style="padding-left:20px;margin:10px 0">
    <li>Pagá de una de estas formas:<ul><li><b>Transferencia (Argentina):</b> ${pesos ? fm(pesos).replace('$ ', '') + ' pesos' : 'el precio en pesos'} al alias <b>LacomisionLR.PREX</b></li><li><b>PayPal (cualquier país):</b> US$ ${usd} a <b>leonardoacosta222</b></li></ul></li>
    <li>Mandá el comprobante a <b>${CORREO_PAGOS}</b> con estos datos:<ul><li>Número de operación (lo ves en el comprobante)</li><li>${tipo === 'estilo' ? 'Artículo' : 'Club'}: ${club ? '<b>' + esc(club) + '</b>' : '(nombre del club que querés)'}</li><li>País: <b>${M.PX[Lg.co].n}</b></li><li>${tipo === 'estilo' ? 'Jugador' : 'DT'}: <b>${esc(((tipo === 'estilo' ? Lg.hum : Lg.dts)[NET.uid] || {}).nombre || '(tu nombre en el juego)')}</b></li><li>${tipo === 'estilo' ? 'Tienda de estilo (o el artículo que quieras)' : tipo === 'edicion' ? 'Edición del club' : 'Compra del club'}</li><li>Tu código: <b>${esc(NET.uid)}</b> <button type="button" class="sm" data-act="copiarCodigo">Copiar</button></li></ul></li>
   </ol>
   <p class="mut" style="font-size:14px">Se acredita a mano, en cuanto se revise el comprobante (puede tardar unas horas).</p>
   <p style="font-size:14px;margin-top:8px"><b>¿Pagaste y no te llegó?</b> <span class="mut">Por Mercado Pago se acredita solo en unos minutos: no vuelvas a pagar. Si pasó más de una hora, escribí a ${CORREO_PAGOS} con los mismos datos de arriba.</span></p></details>`;
}
function vistaComprar(Lg, D, actual) {
  const dv = M.DIV_COMPRA.includes(S.clubDv) ? S.clubDv : M.DIV_COMPRA[M.DIV_COMPRA.length - 1], precio = M.PRECIO_USD[dv];
  const lista = Lg.clubs.filter(c => c.dv === dv && !c.dt).map(c => ({ c, avg: c.pl.reduce((s, i) => s + Lg.pl[i].ov, 0) / c.pl.length })).sort((a, b) => b.avg - a.avg);
  return `<div class="card"><h3>${actual ? 'Cambiar de club' : 'Comprá tu club'}</h3>
   <p class="mut">Los clubes se pagan con plata real, una sola vez: <b class="acc">Segunda US$ ${M.PRECIO_USD[1]}</b> · <b class="acc">Tercera y Cuarta US$ ${M.PRECIO_USD[3]}</b>. Los de Primera no se venden: la meta es llegar ascendiendo (y si tu club llega, lo seguís manejando). Si un club de Primera baja a Segunda, ya se puede comprar. Este club viene con ${fm(M.CAJA_INI[dv])} en la caja.${actual ? ` <b>Si comprás otro, dejás ${esc(actual.n)}</b> y vuelve a la IA.` : ''}</p>
   <p class="chip a" style="margin:4px 0 10px">${!ONLINE() ? 'Modo local: el pago es de mentira. Online se va a pagar con Mercado Pago.' : NET.beta ? 'Durante la prueba del juego no se cobra nada.' : 'Se paga con Mercado Pago, en pesos.'}</p>
   <div class="opts" style="margin:10px 0">${M.DIV_COMPRA.map(i => `<button class="${dv === i ? 'sel' : ''}" data-cdv="${i}">${M.DIVS[i]} · US$ ${M.PRECIO_USD[i]}</button>`).join('')}</div>
   <div class="scroll"><table><tr><th>Club</th><th class="n">Nivel medio</th><th class="n">Sueldos por fecha</th><th class="n">Personas</th><th></th></tr>
   ${lista.map(({ c, avg }) => `<tr><td>${clubTxt(Lg, c.id)}</td><td class="n">${dec(avg)}</td><td class="n">${fm(M.planilla(Lg, c))}</td><td class="n">${M.humanosEn(Lg, c.id)}</td><td><button class="sm pri" data-act="comprarClub" data-cid="${c.id}">Comprar · US$ ${precio}</button></td></tr>`).join('') || '<tr><td class="mut">No hay clubes sin dueño en esta división.</td></tr>'}</table></div></div>${cardPagoManual(Lg, 'club', null, dv)}`;
}
function vistaAyudantes(Lg, c) {
  const ays = (c.ay || []).map(u => Lg.dts[u]).filter(Boolean), link = c.inv && c.inv.hasta >= Lg.total ? location.href.split('#')[0] + '#ayudante-' + Lg.co + '-' + c.inv.code : null;
  return `<div class="card" style="margin-top:16px"><h3>🧢 Ayudantes de campo</h3><p class="mut">Pueden elegir la formación, los titulares y la táctica, y manejar el mercado. Solo se entra con tu invitación (un link para cada persona). Máximo ${M.MAX_AY}.</p>
   ${ays.map(A => `<div class="it"><div>${avatar(A.look, c.c1, c.c2, 0, 36, 0, true)} <b>${esc(A.nombre)}</b> <span class="mut">${A.ult >= Lg.total ? '· entró hoy' : ''}</span></div><button class="sm no" data-act="quitarAyudante" data-uid="${esc(A.uid)}">Sacar</button></div>`).join('') || '<p class="mut">Todavía no tenés ayudantes.</p>'}
   ${link ? `<div class="row" style="margin-top:10px"><input id="invlink" readonly value="${esc(link)}" style="flex:1;min-width:220px" aria-label="Link de invitación"><button class="sm pri" data-act="copiarLink">Copiar</button></div><p class="mut" style="font-size:14px;margin-top:6px">Mandáselo por WhatsApp a quien quieras. Sirve para una sola persona y vence en 7 días. En el modo de prueba solo funciona en este mismo navegador.</p>`
      : ays.length < M.MAX_AY ? '<button data-act="invitar" style="margin-top:10px">Invitar a un ayudante (crear link)</button>' : ''}</div>`;
}
function vistaDTClub(Lg) {
  const D = dt(), c = miClubDT();
  if (D.rol === 'ay' && !c) return `<div class="card"><div class="me-hero">${avatar(D.look, '#ffd23f', '#0b2a1f', 0, 90, 0, true)}<div><h2>${esc(D.nombre)}</h2><span class="mut">Ayudante de campo sin club. Para volver a un cuerpo técnico, pedile a un DT que te mande un link de invitación.</span></div></div></div>`;
  if (D.rol === 'ay') {
    const due = Lg.dts[c.dt], f = c.fin;
    return `<div class="card" style="margin-bottom:12px"><div class="row">${escudo(c, 56)}<div><h2>${esc(c.n)}</h2><div class="mut">${M.DIVS[c.dv]} División · DT: ${esc(due.nombre)} · Sos ayudante de campo</div></div></div>
     <p class="mut" style="margin-top:10px">Podés elegir la formación, los titulares y la táctica (en “Equipo”) y manejar el mercado de pases. Comprar o dejar el club, cambiarle el nombre y hacer obras lo hace el DT.</p></div>
    <div class="grid g2"><div class="card"><h3>💰 Caja del club</h3><div class="big ${c.caja < 0 ? 'badc' : ''}">${fm(c.caja)}</div><p class="mut" style="margin-top:8px">Sueldos del plantel: ${fm(M.planilla(Lg, c))} por fecha.${f ? ` Última fecha: el club ${f.ing.sponsor + f.ing.entradas + f.ing.premios + (f.ing.personas || 0) - f.gas.sueldos >= 0 ? 'ganó' : 'perdió'} ${fm(Math.abs(f.ing.sponsor + f.ing.entradas + f.ing.premios + (f.ing.personas || 0) - f.gas.sueldos))}.` : ''}</p></div>
    <div class="card"><h3>🏗️ Obras</h3>${Object.entries(M.OBRAS).map(([k, O]) => `<p>${O.n}: <b>nivel ${c.ob[k] || 0}/3</b></p>`).join('')}</div></div>
    <div class="card" style="margin-top:16px"><h3>Dejar el cargo</h3><button class="no" data-act="dejarCargo">Dejar de ser ayudante de ${esc(c.n)}</button></div>`;
  }
  if (!c) return `<div class="card" style="margin-bottom:16px"><div class="me-hero">${avatar(D.look, '#ffd23f', '#0b2a1f', 0, 90, 0, true)}<div><h2>${esc(D.nombre)}</h2><span class="mut">DT sin club · ${M.PX[Lg.co].f} ${M.PX[Lg.co].n}</span></div></div></div>${vistaComprar(Lg, D, null)}`;
  const f = c.fin, ing = f ? f.ing.sponsor + f.ing.entradas + f.ing.premios + (f.ing.personas || 0) : 0, gas = f ? f.gas.sueldos : 0;
  const tb = M.tabla(Lg, c.dv, enVivo(Lg) ? Lg.ult.k : 0), pos = tb.findIndex(x => x.id === c.id) + 1, al = M.alineacion(Lg, c.id);
  const e = c.esc || { f: 0, d: 0, s: 0 }, ed = S.edit || (S.edit = { n: c.n, sh: c.sh, c1: c.c1, c2: c.c2, cam: c.cam || 0, esc: { ...e } });
  const prev = { ...c, n: ed.n, sh: ed.sh, c1: ed.c1, c2: ed.c2, cam: ed.cam, esc: ed.esc };
  const prem = { cam: M.CAM_PREM, f: M.FORMA_PREM, s: M.SIM_PREM, d: 99 }, premSel = ed.cam >= M.CAM_PREM || ed.esc.f >= M.FORMA_PREM || ed.esc.s >= M.SIM_PREM, gratis = (c.edLibre && !premSel) || c.edPago > 0;
  const btns = (k, arr, cur) => `<div class="opts">${arr.map((n, i) => `<button class="sm ${cur === i ? 'sel' : ''}" data-ed="${k}" data-v="${i}">${n}${i >= prem[k] ? ' ⭐' : ''}</button>`).join('')}</div>`;
  const edit = `<details class="card pl" data-pl="edit" style="margin:12px 0"${PL.has('edit') || c.edLibre ? ' open' : ''}><summary><h3>🎨 Nombre, escudo y camiseta</h3><span class="plr">Cambiale el nombre, los colores y el escudo a tu club</span></summary>
   <div class="grid g2"><div class="grid" style="gap:12px">
    <p class="${c.edLibre ? 'okc' : 'mut'}" style="margin:0">${c.edLibre ? `Tenés <b>1 edición gratis</b> (la de la compra). Después, cada cambio cuesta US$ ${M.PRECIO_EDIT_USD} e incluye los diseños premium ⭐.` : `Ya usaste la edición gratis. Cada cambio cuesta <b>US$ ${M.PRECIO_EDIT_USD}</b> e incluye los diseños premium ⭐.`}</p>
    <label>Nombre del club <span class="mut">(nada de nombres de clubes reales)</span><input id="edn" maxlength="30" value="${esc(ed.n)}"></label>
    <label>Sigla (2 o 3 letras)<input id="edsh" maxlength="3" value="${esc(ed.sh)}" style="max-width:110px;text-transform:uppercase"></label>
    <div class="row"><label>Color 1<input id="edc1" type="color" value="${esc(ed.c1)}" style="width:80px;padding:4px"></label><label>Color 2<input id="edc2" type="color" value="${esc(ed.c2)}" style="width:80px;padding:4px"></label></div>
    <div><div class="lab">Camiseta</div>${btns('cam', M.CAMISETAS, ed.cam)}</div>
    <div><div class="lab">Forma del escudo</div>${btns('f', M.ESC_FORMAS, ed.esc.f)}</div>
    <div><div class="lab">Diseño del escudo</div>${btns('d', M.ESC_DIS, ed.esc.d)}</div>
    <div><div class="lab">Símbolo (si no elegís, va la sigla)</div>${btns('s', M.ESC_SIM, ed.esc.s)}</div>
    <div class="row"><button class="pri" data-act="${gratis ? 'guardarClub' : 'guardarClubPago'}">${c.edLibre && !premSel ? 'Guardar (gratis)' : c.edPago > 0 ? 'Guardar (edición ya pagada)' : gratis ? 'Guardar (gratis)' : `Guardar · US$ ${M.PRECIO_EDIT_USD}`}</button><button data-act="descartarClub">Descartar</button></div>
    ${!gratis ? cardPagoManual(Lg, 'edicion', c.n, c.dv) : ''}
    ${c.edLibre && premSel ? `<p class="mut" style="font-size:14px;margin:0">Elegiste un diseño premium ⭐: va con la edición de US$ ${M.PRECIO_EDIT_USD}. Si querés usar la edición gratis, elegí diseños sin estrella.</p>` : ''}
   </div><div class="row" style="justify-content:center;align-content:center;gap:24px">${escudo(prev, 130)}${camisetaGrande(prev, 150)}<div style="width:100%;text-align:center"><b style="font-size:20px">${esc(ed.n)}</b></div></div></div></details>`;
  return `<div class="card" style="margin-bottom:12px"><div class="row">${escudo(c, 56)}<div><h2>${esc(c.n)}</h2><div class="mut">${M.DIVS[c.dv]} División · ${pos}.º en la tabla · DT: ${esc(D.nombre)} · ${plural(al.xi.filter(i => Lg.pl[i].h).length, 'persona titular', 'personas titulares')}</div></div></div></div>
  ${c.edLibre ? edit : ''}<div class="mas3"><div class="flat">
   <div class="card"><h3>💰 Caja del club</h3><div class="big ${c.caja < 0 ? 'badc' : ''}">${fm(c.caja)}</div>
    ${f ? `<p class="mut" style="margin-top:8px;font-size:15px">Última fecha: entraron ${fm(ing)} (sponsor ${fm(f.ing.sponsor)}${f.ing.entradas ? `, entradas ${fm(f.ing.entradas)}` : ''}${f.ing.premios ? `, premio ${fm(f.ing.premios)}` : ''}${f.ing.personas ? `, extra por personas titulares ${fm(f.ing.personas)}` : ''}) y salieron ${fm(gas)} en sueldos.</p>` : '<p class="mut" style="margin-top:8px">Todavía no se jugó ninguna fecha con vos.</p>'}
    <p class="mut" style="font-size:15px">Sueldos del plantel: ${fm(M.planilla(Lg, c))} por fecha.</p>
    ${c.caja < 0 ? `<p class="badc">⚠️ Caja en rojo ${plural(c.rojo || 0, 'fecha', 'fechas')} seguidas. A las ${M.ROJO_MAX} perdés el club.</p>` : ''}</div>
   <details class="card pl" data-pl="plata"${PL.has('plata') ? ' open' : ''}><summary><h3>📋 Cómo entra plata</h3><span class="plr">Sponsor, entradas, premios · ${plural(D.tit, 'título', 'títulos')} como DT</span></summary><p class="mut" style="font-size:15px">Todas las fechas: sponsor. De local: entradas (más con estadio grande). Si ganás: premio. Por cada persona titular, los sponsors ponen ${fm(M.PREMIO_PERSONA[c.dv])} extra. Si salís campeón o ascendés, la caja recibe un premio grande.</p>
    <p class="mut" style="font-size:15px">${plural(D.tit, 'título', 'títulos')} como DT.</p></details>
   <div class="card"><h3>🏗️ Obras</h3>${Object.entries(M.OBRAS).map(([k, O]) => { const lv = c.ob[k] || 0; return `<div class="it"><div><b>${O.n}</b> <span class="chip">nivel ${lv}/3</span><br><span class="mut" style="font-size:14px">${O.d}</span></div><div>${lv >= 3 ? '<span class="chip y">Máximo</span>' : `<button class="sm ${c.caja >= M.precioObra(c, k) ? 'pri' : ''}" data-act="obra" data-k="${k}" ${c.caja < M.precioObra(c, k) ? 'disabled' : ''}>${fm(M.precioObra(c, k))}</button>`}</div></div>` }).join('')}</div>
  </div>
  <div class="flat">${pleg('ay', vistaAyudantes(Lg, c).replace(' style="margin-top:16px"', ''), 'Sumá hasta ' + M.MAX_AY + ' personas para manejar el club con vos')}
  ${pleg('cambiar', vistaComprar(Lg, D, c), 'Comprar otro club (el actual vuelve a la IA)')}
  ${pleg('dejar', `<div class="card"><h3>🚪 Dejar el club</h3><p class="mut">Si lo dejás, el club vuelve a la IA y no se devuelve lo que pagaste.</p><button class="no" data-act="dejarClub">Dejar ${esc(c.n)}</button></div>`, 'Si lo dejás, vuelve a la IA')}</div></div>${c.edLibre ? '' : edit}`;
}
function vistaEquipo(Lg) {
  const c = miClubDT(); if (!c) return '<div class="card"><p class="mut">Primero tiene que haber un club en “Mi club”.</p></div>';
  const al = M.alineacion(Lg, c.id), T = M.formDe(c), form = c.form || '4-3-3';
  if (!S.xiSel || S.xiClub !== c.id) { S.xiSel = (c.xi ? c.xi.filter(i => c.pl.includes(i)) : al.xi).slice(); S.xiPs = { ...(c.xi ? (c.xps || {}) : al.ps) }; S.xiClub = c.id }
  S.xiPs = M.asignar(Lg, S.xiSel, T, S.xiPs);
  const sel = new Set(S.xiSel), E = ctxEditor('xi'), bien = S.xiSel.length === 11;
  const fila = x => { const no = E.no(x), q = S.xiPs[x.id]; return `<tr class="${sel.has(x.id) ? 'me' : ''}"><td><label class="ck"><input type="checkbox" data-sel="${x.id}" ${sel.has(x.id) ? 'checked' : ''}> ${esc(x.n)}${x.h ? ' 👤' : ''}</label></td><td>${x.pos}</td><td class="n">${x.ov}</td><td class="n">${fm(x.h ? Lg.hum[x.h].sueldo : M.salAI(Lg, x.ov))}</td><td>${no ? `<span class="chip n">${no === 'lesionado' ? '🚑 Lesionado' : 'Hoy no entrenó'}</span>` : sel.has(x.id) && q !== x.pos ? `<span class="chip n">Juega de ${q} (−${M.FUERA})</span>` : sel.has(x.id) ? '<span class="chip y">Titular</span>' : ''}</td></tr>` };
  return `<div class="grid g2"><div class="card"><h3>Formación</h3><div class="opts">${Object.keys(M.FORMS).map(f => `<button class="${form === f ? 'sel' : ''}" data-act="formacion" data-f="${f}">${f}</button>`).join('')}</div>
   <p class="mut" style="font-size:14px;margin-top:8px">Más delanteros: más goles a favor. Más defensores: menos goles en contra.</p>
   <h3 style="margin-top:14px">Tu equipo <span class="mut" style="font-size:15px">${S.xiSel.length} de 11</span></h3>
   ${editorCancha(Lg, 'xi', E.st, T, c.pl.slice().sort((a, b) => Lg.pl[b].ov - Lg.pl[a].ov), () => '')}
   <div class="row" style="margin-top:8px"><button class="pri" data-act="alinear" ${bien ? '' : 'disabled'}>Guardar equipo</button><button data-act="autoXI">Automático</button></div>
   <p class="mut" style="font-size:14px;margin-top:10px">${c.xi ? 'Equipo elegido por el cuerpo técnico.' : `Automático: los mejores de cada puesto que entrenaron, con la formación ${form}.`} Los lesionados y las personas que hoy no entrenaron no juegan (si no queda nadie más, entra el mejor disponible).</p>
   <h3 style="margin-top:14px">Táctica</h3><div class="opts">${Object.entries(M.TACS).map(([k, n]) => `<button class="${(c.tac || 'equ') === k ? 'sel' : ''}" data-act="tactica" data-tac="${k}">${n}</button>`).join('')}</div>
   <p class="mut" style="font-size:14px;margin-top:8px">Ofensiva: hacés más goles pero te hacen más. Defensiva: al revés.</p></div>
  <div class="card"><h3>Plantel</h3>
   <div class="scroll"><table><tr><th>Jugador</th><th>Puesto</th><th class="n">Nivel</th><th class="n">Sueldo</th><th></th></tr>
   ${c.pl.map(i => Lg.pl[i]).sort((a, b) => M.POS.indexOf(a.pos) - M.POS.indexOf(b.pos) || b.ov - a.ov).map(fila).join('')}</table></div>
   <p class="mut" style="font-size:14px;margin-top:8px">Ojo: si dejás en el banco a una persona que entrena, ${M.BANCO_MAX} fechas seguidas, se puede ir gratis.</p></div></div>`;
}
function vistaMercado(Lg) {
  const c = miClubDT(); if (!c) return '<div class="card"><p class="mut">Primero comprá un club en “Mi club”.</p></div>';
  const abierto = M.mercadoAbierto(Lg), t = S.merc;
  const prox = Lg.f < 6 ? null : Lg.f < M.MITAD ? M.MITAD + 1 : 1;
  const tabs = [['per', '👤 Personas'], ['ia', 'Jugadores de la IA'], ['lib', 'Libres'], ['mio', 'Vender']];
  const pos = `<div class="opts" style="margin:8px 0">${[['', 'Todos'], ...M.POS.map(p => [p, M.POSN[p]])].map(([k, n]) => `<button class="sm ${S.mpos === k ? 'sel' : ''}" data-mpos="${k}">${n}</button>`).join('')}</div>`;
  const fpos = p => !S.mpos || p.pos === S.mpos;
  let cuerpo = '';
  if (t === 'per') {
    const gente = Object.values(Lg.hum).filter(h => Lg.pl[h.pid].c !== c.id && fpos(Lg.pl[h.pid])).sort((a, b) => M.nivel(b) - M.nivel(a));
    cuerpo = `<p class="mut">Les mandás una oferta y ellos deciden. Si juegan en un club con DT y tienen contrato, tenés que pagar la cláusula (40 sueldos). De un club de la IA se vienen gratis.</p>${pos}
    ${gente.length ? `<div class="scroll"><table><tr><th>Persona</th><th>Puesto</th><th class="n">Nivel</th><th>Club</th><th class="n">Sueldo hoy</th><th class="n">Cláusula</th><th>Tu oferta</th></tr>
    ${gente.map(h => { const p = Lg.pl[h.pid], oc = Lg.clubs[p.c], cla = oc.dt && M.contratoVigente(Lg, h) && !h.libre ? M.clausula(h) : 0, ya = h.ofertas.find(o => o.c === c.id); return `<tr><td>${esc(h.nombre)}${h.bot ? ' <span class="mut">(prueba)</span>' : ''}${M.enCondiciones(Lg, h) ? '' : ' <span class="mut">· hoy no entrenó</span>'}</td><td>${p.pos}</td><td class="n">${dec(M.nivel(h))}</td><td>${clubTxt(Lg, oc.id)} <span class="mut">${M.DIVS[oc.dv]}</span></td><td class="n">${fm(h.sueldo)}</td><td class="n">${cla ? fm(cla) : '—'}</td>
      <td><span class="row" style="gap:6px;flex-wrap:nowrap"><input type="number" min="100" step="50" value="${ya ? ya.s : Math.round(h.sueldo * 1.2 / 50) * 50}" data-of-s="${h.uid}" style="width:100px" aria-label="Sueldo por fecha"><select data-of-a="${h.uid}" aria-label="Temporadas">${[1, 2, 3].map(n => `<option value="${n}">${n} temp.</option>`).join('')}</select><button class="sm pri" data-act="ofertar" data-uid="${h.uid}" ${abierto ? '' : 'disabled'}>${ya ? 'Mejorar' : 'Ofertar'}</button></span>${ya ? '<span class="mut" style="font-size:13px">Ya le ofertaste</span>' : ''}</td></tr>` }).join('')}</table></div>` : '<p class="mut">No hay personas en otros clubes de este país. En ⚙️ podés sumar jugadores de prueba.</p>'}`;
  } else if (t === 'ia' || t === 'lib') {
    const lib = t === 'lib';
    const tope = M.nivelLibreMax(Lg, c), lista = Lg.pl.filter(p => !p.h && fpos(p) && (lib ? p.c === -1 && p.ov <= tope : p.c >= 0 && !Lg.clubs[p.c].dt && Lg.clubs[p.c].dv >= c.dv)).sort((a, b) => b.ov - a.ov || a.id - b.id).slice(0, 40);
    cuerpo = `<p class="mut">${lib ? `Jugadores sin club de tu nivel (hasta ${tope}): se vienen gratis, solo cobran su sueldo.` : `Jugadores de clubes de la IA de ${M.DIVS[c.dv]}${c.dv < M.DIVS.length - 1 ? ' y de las divisiones de abajo' : ''}. El club de la IA trae un reemplazo.`} El sueldo sale de la caja todas las fechas.</p>${pos}
    <div class="scroll"><table><tr><th>Jugador</th><th>Puesto</th><th class="n">Nivel</th>${lib ? '' : '<th>Club</th>'}<th class="n">Sueldo</th><th class="n">Precio</th><th></th></tr>
    ${lista.map(p => { const pr = lib ? 0 : M.valorJug(Lg, p.ov), ok = abierto && c.caja >= pr && c.pl.length < M.PL_MAX; return `<tr><td>${esc(p.n)}</td><td>${p.pos}</td><td class="n">${p.ov}</td>${lib ? '' : `<td class="mut">${esc(Lg.clubs[p.c].sh)} · ${M.DIVS[Lg.clubs[p.c].dv]}</td>`}<td class="n">${fm(M.salAI(Lg, p.ov))}</td><td class="n">${pr ? fm(pr) : 'Gratis'}</td><td><button class="sm ${ok ? 'pri' : ''}" data-act="ficharIA" data-pid="${p.id}" ${ok ? '' : 'disabled'}>Fichar</button></td></tr>` }).join('') || '<tr><td class="mut">No hay jugadores.</td></tr>'}</table></div>`;
  } else {
    const mios = c.pl.map(i => Lg.pl[i]).filter(p => !p.h).sort((a, b) => M.POS.indexOf(a.pos) - M.POS.indexOf(b.pos) || b.ov - a.ov);
    const venta = id => c.venta && c.venta[id] && c.venta[id].hasta >= Lg.total ? c.venta[id] : null;
    cuerpo = `<p class="mut">Poné un jugador de la IA en venta y al toque te llegan 3 ofertas de clubes de la IA de ${M.DIVS[c.dv]}. Elegí la que más te convenga (valen por 3 fechas). El plantel no puede quedar con menos de ${M.PL_MIN}. Las personas no se venden: se van solas si aceptan otra oferta.</p>
    <div class="scroll"><table><tr><th>Jugador</th><th>Puesto</th><th class="n">Nivel</th><th class="n">Sueldo</th><th>Venta</th></tr>
    ${mios.map(p => { const v = venta(p.id); return `<tr><td>${esc(p.n)}</td><td>${p.pos}</td><td class="n">${p.ov}</td><td class="n">${fm(M.salAI(Lg, p.ov))}</td><td class="w">${v ? `<div class="grid" style="gap:6px">${v.of.map((o, i) => `<span class="row" style="gap:8px">${clubTxt(Lg, o.c)} <b>${fm(o.m)}</b> <button class="sm pri" data-act="aceptarVenta" data-pid="${p.id}" data-i="${i}" ${abierto ? '' : 'disabled'}>Aceptar</button></span>`).join('')}<button class="sm" data-act="quitarVenta" data-pid="${p.id}">Sacar de la venta</button></div>` : `<button class="sm" data-act="ponerVenta" data-pid="${p.id}" ${abierto && c.pl.length > M.PL_MIN ? '' : 'disabled'}>Poner en venta</button>`}</td></tr>` }).join('')}</table></div>`;
  }
  return `<div class="card" style="margin-bottom:16px"><div class="row" style="justify-content:space-between"><div><h3 style="margin:0">Mercado de pases</h3><span class="mut">Caja: <b class="acc">${fm(c.caja)}</b> · Plantel: ${c.pl.length} de ${M.PL_MAX}</span></div>
   ${abierto ? '<span class="chip y">Abierto</span>' : `<span class="chip n">Cerrado · abre en la fecha ${prox}</span>`}</div>
   <p class="mut" style="margin:8px 0 0;font-size:14px">El mercado abre en las primeras 6 fechas de cada temporada y en las 6 fechas que siguen a la mitad (de la ${M.MITAD + 1} a la ${M.MITAD + 6}).</p></div>
  <div class="opts" style="margin-bottom:12px">${tabs.map(([k, n]) => `<button class="${t === k ? 'sel' : ''}" data-merc="${k}">${n}</button>`).join('')}</div>
  <div class="card">${cuerpo}</div>`;
}
function vistaDTCarrera(Lg) {
  const D = dt(), c = miClubDT();
  const dts = Object.values(Lg.dts).map(x => ({ x, c: x.club != null ? Lg.clubs[x.club] : null })).sort((a, b) => b.x.tit - a.x.tit || (a.c ? a.c.dv : 9) - (b.c ? b.c.dv : 9));
  return `<div class="grid g2"><div class="card"><div class="me-hero">${avatar(D.look, c ? c.c1 : '#ffd23f', c ? c.c2 : '#0b2a1f', 0, 90, 0, true)}<div><h2>${esc(D.nombre)}</h2><span class="mut">${c ? `DT de ${esc(c.n)}` : 'DT sin club'} · ${plural(D.tit, 'título', 'títulos')}</span></div></div>
   <h3 style="margin-top:14px">Tu historia</h3><ul class="news">${D.hist.slice().reverse().map(x => `<li>${esc(conPesos(x.t))} <span class="mut">(temp. ${x.temp})</span></li>`).join('')}</ul></div>
  <div class="card"><h3>DTs de ${M.PX[Lg.co].f} ${M.PX[Lg.co].n}</h3><div class="scroll"><table><tr><th>DT</th><th>Club</th><th class="n">Títulos</th></tr>
   ${dts.map(({ x, c }) => `<tr class="${x.uid === D.uid ? 'me' : ''}"><td>${esc(x.nombre)}</td><td>${c ? clubTxt(Lg, c.id) + ` <span class="mut">${M.DIVS[c.dv]}</span>` : '<span class="mut">Sin club</span>'}</td><td class="n">${x.tit}</td></tr>`).join('')}</table></div>
   <h3 style="margin-top:14px">Novedades</h3><ul class="news">${Lg.news.filter(x => x.u === D.uid).slice(0, 8).map(x => `<li>${esc(conPesos(x.t))}${/^(Fecha \d+:|🏆 Copa|🔥 CLÁSICO)/u.test(x.t) ? '' : ` <span class="mut">(fecha ${x.n})</span>`}</li>`).join('') || '<li class="mut">Nada por ahora.</li>'}</ul></div></div>`;
}

// Caja de sugerencias: cualquiera con cuenta escribe; solo el creador del juego (ADMIN_EMAIL en el servidor) las lee.
function cardSugerencias() {
  const fecha = ts => new Date(ts).toLocaleString('es-AR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
  return `<div class="grid g2" style="margin-top:16px" id="sugerencias"><div class="card"><h3>💡 Sugerencias</h3>
   <p class="mut">¿Se te ocurre algo para mejorar el juego o encontraste un problema? Contalo acá: lo lee solamente el creador del juego.</p>
   <textarea id="sgtxt" maxlength="1500" rows="4" placeholder="Escribí tu idea…" style="width:100%;margin:8px 0">${esc(S.sgtxt || '')}</textarea>
   <button class="pri" data-act="sugerir">Enviar sugerencia</button></div>
   ${NET.admin ? `<div class="card"><h3>📬 Sugerencias recibidas</h3><p class="mut">Esto lo ves solo vos.</p>
    ${S.sug ? (S.sug.length ? `<div class="row" style="margin:8px 0"><button data-act="copiarSug">Copiar todas</button><button data-act="verSug">Actualizar</button></div>
     ${S.sug.map(x => `<div class="it"><div><span class="mut" style="font-size:13px">${fecha(x.ts)} · ${esc(x.quien)}${x.email ? ' · ' + esc(x.email) : ''}</span><br>${esc(x.txt)}</div><div><button class="sm no" data-act="borrarSug" data-id="${x.id}">Borrar</button></div></div>`).join('')}`
      : '<p class="mut">Todavía no llegó ninguna.</p><button data-act="verSug">Actualizar</button>') : '<button class="pri" data-act="verSug">Ver sugerencias</button>'}</div>` : ''}${NET.admin ? cardPagos() : ''}</div>`;
}
// Pagos con Mercado Pago (solo el creador): ver qué se entregó y sacarle el club a alguien si se devolvió el pago.
function cardPagos() {
  const fecha = ts => new Date(ts).toLocaleString('es-AR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
  const EST = { entregado: '✅ Entregado', devuelto: '↩️ Devuelto', fallido: '⚠️ No se entregó', pendiente: '⏳ Sin pagar todavía' };
  const q = (S.pagQ || '').trim().toLowerCase(), lista = (S.pagos || []).filter(x => !q || [x.id, x.mp, x.email, x.club, x.dt].some(v => String(v || '').toLowerCase().includes(q)));
  return `<div class="card"><h3>💳 Pagos</h3><p class="mut">Esto lo ves solo vos. Buscá por la "Referencia adicional" o el número de operación de Mercado Pago.</p>
   <details style="margin:8px 0"><summary style="cursor:pointer"><b>✍️ Acreditar un pago manual (transferencia o PayPal)</b></summary>
    <div class="grid" style="gap:8px;margin-top:8px"><input id="mcod" placeholder="Código de la cuenta (lo manda en el correo)"><select id="mtipo"><option value="club">Compra del club</option><option value="edicion">Edición del club</option><option value="estilo">Tienda de estilo (jugador)</option></select><select id="mitem">${Object.entries(M.ESTILO).map(([k, x]) => `<option value="${k}" ${k === 'pack' ? 'selected' : ''}>${x.e} ${x.n} (solo para estilo)</option>`).join('')}</select><input id="mclub" placeholder="Nombre del club (solo para compra)"><input id="mnota" placeholder="Número de operación (para acordarte)"><button class="pri" data-act="manual">Acreditar</button></div></details>
   ${S.pagos ? `<div class="row" style="margin:8px 0;flex-wrap:nowrap"><input id="pagq" placeholder="Referencia, operación, correo o club" value="${esc(S.pagQ || '')}" style="flex:1"><button data-act="verPagos">Actualizar</button></div>
    ${lista.map(x => `<div class="it"><div><span class="mut" style="font-size:13px">${fecha(x.ts)} · ref. ${esc(x.id)}${x.mp ? ' · op. ' + esc(x.mp) : ''}</span><br><b>${x.tipo === 'club' ? 'Club ' + esc(x.club || '?') : x.tipo === 'estilo' ? 'Tienda de estilo' : 'Edición del club ' + esc(x.club || '')}</b> · ${fm(x.monto)} · ${EST[x.estado] || esc(x.estado)}<br><span class="mut" style="font-size:13px">${x.dt ? 'DT ' + esc(x.dt) + ' · ' : ''}${esc(x.email || '')}${x.pais ? ' · ' + M.PX[x.pais].f : ''}${x.tipo === 'club' ? (x.dueno ? ' · <b>sigue siendo dueño</b>' : ' · ya no es dueño') : ''}</span></div><div>${x.tipo === 'club' && x.dueno ? `<button class="sm no" data-act="quitarClub" data-id="${esc(x.id)}">Quitar club</button>` : ''}</div></div>`).join('') || '<p class="mut">No hay pagos con esa búsqueda.</p>'}`
    : '<button class="pri" data-act="verPagos">Ver pagos</button>'}</div>`;
}
addEventListener('input', e => { if (e.target && e.target.id === 'pagq') { S.pagQ = e.target.value; const pos = e.target.selectionStart; render(); const i = document.getElementById('pagq'); if (i) { i.focus(); i.setSelectionRange(pos, pos) } } });
addEventListener('input', e => { if (e.target && e.target.id === 'sgtxt') S.sgtxt = e.target.value });
addEventListener('hashchange', () => { if (location.hash === '#sugerencias' && ONLINE() && NET && !NET.login) { S.view = 'ajustes'; render(); setTimeout(() => { const el = document.getElementById('sugerencias'); if (el) el.scrollIntoView({ behavior: 'smooth' }) }, 50) } });

function vistaAjustes(Lg) {
  const bots = Object.values(Lg.hum).filter(x => x.bot).length;
  if (ONLINE()) return `<div class="grid g2" style="margin-bottom:16px">${cardInstalar()}${cardAvisos()}</div><div class="grid g2"><div class="card"><h3>Tu cuenta</h3><p class="mut">${esc(NET.email)}<br>Tu código: <b>${esc(NET.uid)}</b> <button type="button" class="sm" data-act="copiarCodigo">Copiar</button></p>${!G.dt ? '<p class="mut">También podés ser DT (en otro país).</p><button data-act="sumarPapel" data-papel="dt">Crear también un DT</button>' : ''}${!G.jug ? '<p class="mut">También podés ser jugador (en otro país).</p><button data-act="sumarPapel" data-papel="jug">Crear también un jugador</button>' : ''}<div class="row" style="margin-top:12px"><button data-act="verGuia">Ver la guía otra vez</button><button class="no" data-act="salir">Salir de la cuenta</button></div></div>${NET.prueba ? '<div class="card"><h3>Modo prueba del servidor</h3><p class="mut">Adelanta el reloj de tus países un día.</p><button data-act="adelantarOnline">Adelantar un día</button></div>' : ''}</div>` + cardSugerencias();
  return `<div class="grid g2" style="margin-bottom:16px">${cardInstalar()}</div><div class="grid g2"><div class="card"><h3>Modo prueba</h3>
   <p class="mut">En el juego de verdad hay una fecha por día a las 22:00 (Argentina). Para probar, podés adelantar fechas. En la fecha adelantada cada tiempo dura 18 segundos y el entretiempo 5 minutos (para hacer cambios con calma; si terminás antes, hay un botón para arrancar el segundo tiempo). Si no hiciste tu actividad del día, tu jugador entrena solo lo que tiene más bajo.</p>
   <div class="row"><button class="pri" data-act="adelantar" data-n="1">Jugar la próxima fecha ahora</button><button data-act="adelantar" data-n="5">Jugar 5 fechas</button><button data-act="adelantar" data-n="19">Jugar media temporada</button></div>
   <p class="mut" style="margin-top:14px">Jugadores de prueba: simulan otras personas que entran y entrenan casi todos los días (van al club que más personas tiene). En ${M.PX[Lg.co].n} hay ${bots}.</p>
   <div class="row"><button data-act="bots">Agregar 5 jugadores de prueba en ${M.PX[Lg.co].n}</button></div></div>
  <div class="card"><h3>Tu partida</h3>
   ${!G.dt ? '<p class="mut">También podés ser DT (en otro país).</p><button data-act="sumarPapel" data-papel="dt">Crear también un DT</button>' : ''}
   ${!G.jug ? '<p class="mut">También podés ser jugador (en otro país).</p><button data-act="sumarPapel" data-papel="jug">Crear también un jugador</button>' : ''}
   <div class="row" style="margin-top:14px"><button data-act="verGuia">Ver la guía otra vez</button></div>
   <p class="mut" style="margin-top:14px">Ayudante de campo: solo se entra con el link que crea un DT (en “Mi club”). Para probarlo acá, creá el link como DT y abrilo en este mismo navegador.</p>
   <p class="mut" style="margin-top:14px">Modo local: todo se guarda solamente en este navegador. Cuando el juego esté online, cada uno va a jugar desde su celular en el mismo mundo.</p>
   <button class="no" data-act="borrar">Borrar todo y empezar de nuevo</button></div></div>`;
}

// ===================== acciones =====================
function hacer(a) { const r = M.accion(LJ(), G.jug.uid, a); if (r.err) toast(conPesos(r.err), 1); else { toast(conPesos(r.msg)); guardar(); if (ONLINE()) enviarOnline('jug', a) } render() }
function hacerDT(a) { const r = M.accionDT(LD(), st().uid, a); if (r.err) toast(conPesos(r.err), 1); else { toast(conPesos(r.msg)); guardar(); if (ONLINE()) enviarOnline(G.rol === 'ay' ? 'ay' : 'dt', a) } render(); return r }
function autoActividad() { // en las fechas adelantadas, tu jugador hace su actividad solo si no la hiciste, y tu DT "entra"
  if (G.jug) {
    const Lg = LJ(), h = yo(), p = Lg.pl[h.pid];
    if (!(h.hoy && h.hoy.n === M.proxima(Lg))) {
      if (p.les > 0) M.accion(Lg, G.jug.uid, { t: 'descansar' });
      else M.accion(Lg, G.jug.uid, { t: 'entrenar', atr: Object.keys(h.atr).sort((a, b) => h.atr[a] - h.atr[b])[0] });
    }
  }
  ['dt', 'ay'].forEach(k => { if (G[k]) M.accionDT(G.ligas[G[k].pais], G[k].uid, { t: 'ping' }) });
}
function adelantar(n) {
  if (algunaLiga().medio) cerrarTiempos();
  for (let i = 0; i < n; i++) {
    autoActividad(); G.adel++; const now = Date.now(), copa = M.copaToca(algunaLiga());
    if (i === n - 1) { // la última se ve en vivo; si ese día hay copa, primero la copa (36 segundos) y después la liga
      if (copa) jugarCopas(now, VEL_RAPIDA);
      const t = now + (copa ? 92 * VEL_RAPIDA : 0); jugarUna(t, VEL_RAPIDA, t + HT_RAPIDO);
    } else { if (copa) jugarCopas(now - DAY - M.COPA_ANTES, VEL); jugarUna(now - DAY, VEL, now - DAY + HT_MS); cerrarTiempos() }
  }
  guardar(); S.view = 'vivo'; S.xiSel = null; toast(n === 1 ? '¡Arrancó la fecha!' : `Se jugaron ${n} fechas. Mirá la última en vivo.`); render();
}
function leerCrear() { const n = $('#cnom'), p = $('#cpais'), d = $('#cdor'); if (n) S.crear.nombre = n.value; if (p) S.crear.pais = p.value; if (d) S.crear.dorsal = Math.max(1, Math.min(99, +d.value || 1)) }
async function crearOnline(c) {
  const datos = c.papel === 'jug' ? { nombre: c.nombre, pos: c.pos, extra: c.extra, look: c.look, club: c.club, sueno: c.sueno } : c.papel === 'ay' ? { code: c.code, nombre: c.nombre, look: c.look } : { nombre: c.nombre, look: c.look };
  const r = await api('/api/crear', { papel: c.papel, pais: c.pais, datos }); if (r.err) return toast(r.err, 1);
  NET.roles[c.papel] = c.pais; G[c.papel] = { uid: NET.uid, pais: c.pais }; G.rol = c.papel; await bajarLiga(c.pais, true);
  S.view = c.papel === 'jug' ? 'inicio' : 'dtclub'; S.crear = null; if (c.papel === 'ay') try { history.replaceState(null, '', location.pathname) } catch { }
  toast(c.papel === 'jug' ? '¡Firmaste! Acordate de entrenar todos los días.' : c.papel === 'ay' ? '¡Listo! Ya sos ayudante de campo.' : '¡Listo! Ahora elegí qué club comprar.'); render();
}
function crear() {
  leerCrear(); const c = S.crear;
  if (ONLINE()) return crearOnline(c);
  if (!G) G = nuevoMundo();
  const otro = c.papel === 'dt' ? G.jug : c.papel === 'jug' ? G.dt : null; if (otro && otro.pais === c.pais) { toast('Tenés que elegir otro país.', 1); return }
  const uid = c.uid || (({ dt: 'dt-', ay: 'ay-' }[c.papel] || 'yo-') + Date.now().toString(36)), Lg = G.ligas[c.pais];
  if (c.papel === 'jug') {
    const r = M.crearJugador(Lg, uid, { nombre: c.nombre, pos: c.pos, extra: c.extra, look: c.look, club: c.club, sueno: c.sueno });
    if (r.err) { toast(r.err, 1); return }
    G.jug = { uid, pais: c.pais }; G.rol = 'jug'; S.view = 'inicio'; toast(`¡Firmaste con ${Lg.clubs[r.club].n}! Tu primera fecha es a las 22:00. Acordate de entrenar todos los días.`);
  } else if (c.papel === 'ay') {
    const r = M.crearAyudante(Lg, uid, { code: c.code, nombre: c.nombre, look: c.look });
    if (r.err) { toast(r.err, 1); return }
    G.ay = { uid, pais: c.pais }; G.rol = 'ay'; S.view = 'dtclub'; try { history.replaceState(null, '', location.pathname + location.search) } catch { } toast(`¡Listo! Sos ayudante de campo de ${Lg.clubs[r.club].n}.`);
  } else {
    const r = M.crearDT(Lg, uid, { nombre: c.nombre, look: c.look });
    if (r.err) { toast(r.err, 1); return }
    G.dt = { uid, pais: c.pais }; G.rol = 'dt'; S.view = 'dtclub'; S.clubDv = 3; toast('¡Listo! Ahora elegí qué club comprar.');
  }
  S.crear = null; guardar(); render();
}
function leerEdit() { const e = S.edit; if (!e) return; const n = $('#edn'), sh = $('#edsh'), c1 = $('#edc1'), c2 = $('#edc2'); if (n) e.n = n.value; if (sh) e.sh = sh.value.toUpperCase(); if (c1) e.c1 = c1.value; if (c2) e.c2 = c2.value }
function pick4(r, evitar) { const p = ['DEF', 'DEF', 'MED', 'MED', 'DEL', 'ARQ', 'DEL', 'DEF'].filter(x => x !== evitar); return p[Math.floor(r() * p.length)] }

function tocarCancha(ev) {
  const box = ev.target.closest('[data-ctx]'); if (!box) return false; const ctx = box.dataset.ctx;
  const ch = ev.target.closest('[data-dg]'), slot = ev.target.closest('[data-slot]'), banco = ev.target.closest('[data-banco]');
  const P = S.pick && S.pick.ctx === ctx ? S.pick.id : null;
  if (ev.target.closest('[data-alb]') && P != null) { S.pick = null; mover(ctx, P, { banco: 1 }); render(); return true }
  if (ch) { const id = +ch.dataset.dg; if (P == null) S.pick = { ctx, id }; else { S.pick = null; if (P !== id) mover(ctx, P, { id }) } render(); return true }
  if (slot && P != null) { S.pick = null; mover(ctx, P, { slot: slot.dataset.slot }); render(); return true }
  if (banco && P != null) { S.pick = null; mover(ctx, P, { banco: 1 }); render(); return true }
  return false;
}
document.addEventListener('dragstart', ev => { const ch = ev.target.closest && ev.target.closest('[data-dg]'); if (!ch) return; S.arrastra = { ctx: ch.closest('[data-ctx]').dataset.ctx, id: +ch.dataset.dg }; try { ev.dataTransfer.setData('text/plain', ch.dataset.dg); ev.dataTransfer.effectAllowed = 'move' } catch { } });
document.addEventListener('dragend', () => { S.arrastra = null });
document.addEventListener('dragover', ev => { if (S.arrastra && ev.target.closest && ev.target.closest('[data-dg],[data-slot],[data-banco]')) ev.preventDefault() });
document.addEventListener('drop', ev => {
  const A = S.arrastra; S.arrastra = null; if (!A) return; ev.preventDefault();
  const ch = ev.target.closest('[data-dg]'), slot = ev.target.closest('[data-slot]'), banco = ev.target.closest('[data-banco]');
  if (ch) mover(A.ctx, A.id, { id: +ch.dataset.dg }); else if (slot) mover(A.ctx, A.id, { slot: slot.dataset.slot }); else if (banco) mover(A.ctx, A.id, { banco: 1 });
  S.pick = null; render();
});
document.addEventListener('click', ev => {
  if (tocarCancha(ev)) return;
  const gb = ev.target.closest('[data-guia]');
  if (gb) { if (gb.dataset.guia === 'saltar' || S.guia.k >= GUIAS[S.guia.r].length - 1) cerrarGuia(); else { S.guia.k++; drawGuia() } return }
  const m = ev.target.closest('[data-modal]');
  if (m) { const f = S.modal && S.modal.si; S.modal = null; drawModal(); if (m.dataset.modal === 'si' && f) f(); return }
  const b = ev.target.closest('button'); if (!b) return;
  if (b.dataset.rka) { S.rkA = b.dataset.rka; render(); return }
  if (b.dataset.rkc) { S.rkC = b.dataset.rkc; render(); return }
  if (b.dataset.rol) { G.rol = b.dataset.rol; try { localStorage.setItem('lp_rol', G.rol) } catch { } S.view = b.dataset.go || null; S.ligaCo = null; S.ligaDv = null; guardar(); render(); return }
  if (b.dataset.go) { S.view = b.dataset.go; S.ligaCo = null; S.ligaDv = null; S.xiSel = null; S.edit = null; render(); window.scrollTo(0, 0); return }
  if (b.dataset.papel && !b.dataset.act) { S.crear = nuevoCrear(b.dataset.papel); render(); return }
  if (b.dataset.cpos) { leerCrear(); S.crear.pos = b.dataset.cpos; render(); return }
  if (b.dataset.mini) { jugarMini(b.dataset.mini, b); return }
  if (b.dataset.prode) { S.prode.pr[b.dataset.prode] = b.dataset.v; render(); return }
  if (b.dataset.lk) { S.look[b.dataset.lk] = +b.dataset.v; render(); return }
  if (b.dataset.csue) { leerCrear(); S.crear.sueno = b.dataset.csue; render(); return }
  if (b.dataset.sue) { S.elegirSueno = false; hacer({ t: 'sueno', s: b.dataset.sue }); return }
  if (b.dataset.clave) { elegirClave(b.dataset.clave); return }
  if (b.dataset.pto) { leerCrear(); const k = b.dataset.pto, e = S.crear.extra, tot = Object.values(e).reduce((x, y) => x + y, 0), d = +b.dataset.d; if (d > 0 && tot >= M.PUNTOS_INICIO) return; e[k] = Math.max(0, (e[k] || 0) + d); render(); return }
  if (b.dataset.look) { leerCrear(); S.crear.look[b.dataset.look] = +b.dataset.v; render(); return }
  if (b.dataset.dv) { S.ligaDv = +b.dataset.dv; render(); return }
  if (b.dataset.cdv) { leerEdit(); S.clubDv = +b.dataset.cdv; render(); return }
  if (b.dataset.merc) { S.merc = b.dataset.merc; render(); return }
  if (b.dataset.ideal) { S.ideal = b.dataset.ideal; render(); return }
  if (b.dataset.tmodo) { S.tmodo = b.dataset.tmodo; render(); return }
  if (b.dataset.tcat) { S.tcat = b.dataset.tcat; render(); return }
  if (b.dataset.vcopa != null) { S.vivoCopa = !!+b.dataset.vcopa; render(); return }
  if (b.dataset.lmodo) { S.ligaModo = b.dataset.lmodo; render(); return }
  if (b.dataset.htf) { S.ht.f = b.dataset.htf; render(); return }
  if (b.dataset.mpos != null && !b.dataset.act) { S.mpos = b.dataset.mpos; render(); return }
  if (b.dataset.ed) { leerEdit(); const k = b.dataset.ed, v = +b.dataset.v; if (k === 'cam') S.edit.cam = v; else S.edit.esc[k] = v; render(); return }
  const a = b.dataset.act; if (!a) return;
  if (a === 'crear') return crear();
  if (a === 'cambiarLogin') { S.registro = !S.registro; render(); return }
  if (a === 'trRep') { preguntar('¿Reportar este mensaje? Si lo reportan varias personas, se oculta.', () => api('/api/tribuna/reportar', { id: +b.dataset.id }).then(r => { toast(r.err || r.msg, !!r.err); S.trib = null; traerTribuna() })); return }
  if (a === 'trMute') { const m = mutes(); m.push(b.dataset.uid); try { localStorage.setItem('lp_mute', JSON.stringify([...new Set(m)])) } catch { } toast('Listo: ya no vas a ver sus mensajes.'); render(); return }
  if (a === 'trUnmute') { try { localStorage.removeItem('lp_mute') } catch { } render(); return }
  if (a === 'trBorrar' || a === 'trBan') { preguntar(a === 'trBan' ? '¿Bloquear a esta persona? Se borran todos sus mensajes y no puede volver a escribir en la Tribuna.' : '¿Borrar este mensaje?', () => api('/api/tribuna/borrar', { id: +b.dataset.id, banear: a === 'trBan' }).then(r => { if (r.err) toast(r.err, 1); S.trib = null; traerTribuna(); setTimeout(() => { S.trib = null; traerTribuna() }, 3500) })); return }
  if (a === 'verPagos') { api('/api/admin/pagos').then(r => { if (r.err) toast(r.err, 1); else S.pagos = r.lista; render() }); return }
  if (a === 'quitarClub') { const x = (S.pagos || []).find(y => y.id === b.dataset.id); preguntar(`¿Sacarle el club ${x ? x.club : ''} a ${x && x.dt ? x.dt : 'esta persona'}? El club vuelve a la IA. Hacelo si devolviste el pago o si no lo pagó.`, () => api('/api/admin/quitarClub', { id: b.dataset.id }).then(r => { toast(r.err || r.msg, !!r.err); api('/api/admin/pagos').then(r2 => { if (!r2.err) S.pagos = r2.lista; render() }) })); return }
  if (a === 'copiarCodigo') { (navigator.clipboard ? navigator.clipboard.writeText(NET.uid) : Promise.reject()).then(() => toast('Código copiado.'), () => toast('Tu código: ' + NET.uid)); return }
  if (a === 'manual') { const v = id => (document.getElementById(id) || {}).value || ''; const q = { codigo: v('mcod').trim(), tipo: v('mtipo'), club: v('mclub').trim(), nota: v('mnota').trim(), item: v('mitem') }; if (!q.codigo) return toast('Poné el código de la cuenta.', 1); if (q.tipo === 'club' && !q.club) return toast('Poné el nombre del club.', 1);
    preguntar(`¿Acreditar ${q.tipo === 'club' ? 'el club ' + q.club : 'una edición del club'} a la cuenta ${q.codigo}? Hacelo solo si ya revisaste el comprobante.`, () => api('/api/admin/manual', q).then(r => { toast(r.err || r.msg, !!r.err); if (r.ok) api('/api/admin/pagos').then(r2 => { if (!r2.err) S.pagos = r2.lista; render() }) })); return }
  if (a === 'amistoso') { const Lg = rol() === 'jug' ? LJ() : LD(), cid = Lg && clubPropio(Lg); if (cid == null) return toast('Primero necesitás un club.', 1); const mA = M.amistoso(Lg, cid, Date.now()), yoP = rol() === 'jug' && yo() ? yo().pid : -1; mA.clave = (mA.clave || []).filter(c => c.pid === yoP); S.amis = { m: mA, t0: Date.now() }; S.view = 'amistoso'; render(); scrollTo(0, 0); return }
  if (a === 'amisFin') { S.amis = null; S.view = rol() === 'jug' ? 'inicio' : 'dtclub'; render(); return }
  if (a === 'compartir') { crearImagen(rol() === 'jug' ? LJ() : LD()); return }
  if (a === 'avisosNo') { try { localStorage.setItem('lp_av_no', '1') } catch { } render(); return }
  if (a === 'verRanking') { traerRanking(); return }
  if (a === 'invitar') { const t = `¿Jugador o DT? ⚽ Sumate a La Plantilla, el juego de fútbol con partidos en vivo todos los días. Entrá con mi link y los dos ganamos un premio:`; if (navigator.share) { navigator.share({ text: t, url: linkInvitar() }).catch(() => { }) } else { (navigator.clipboard ? navigator.clipboard.writeText(t + ' ' + linkInvitar()) : Promise.reject()).then(() => toast('Copiado: pegalo en WhatsApp.'), () => toast(linkInvitar())) } return }
  if (a === 'copiarInvitar') { (navigator.clipboard ? navigator.clipboard.writeText(linkInvitar()) : Promise.reject()).then(() => toast('Link copiado.'), () => toast(linkInvitar())); return }
  if (a === 'prensa') return hacer({ t: 'prensa', op: b.dataset.op });
  if (a === 'guardarLook') { const { uid: _u, ...look } = S.look; return hacer({ t: 'look', look }) }
  if (a === 'festejo') return hacer({ t: 'festejo', f: b.dataset.f });
  if (a === 'comprarEstilo') { const it = b.dataset.item, x = M.ESTILO[it]; if (ONLINE()) { preguntar(NET.beta ? `${x.n}: durante la prueba del juego no se cobra.` : `${x.n} por US$ ${x.usd}.\n\nTe llevamos a Mercado Pago para pagar.`, () => pagarOnline('estilo', { item: it }, `¡Listo! Ya tenés: ${x.n}.`)); return } preguntar(`Pago de prueba: ${x.n} por US$ ${x.usd}.\n\nEn el modo local no se cobra nada.`, () => hacer({ t: 'estilo', item: it, pago: 'prueba-' + Date.now().toString(36) })); return }
  if (a === 'verPerfil') { const Lg = rol() === 'jug' ? LJ() : LD(); abrirPerfil(Lg.co, +b.dataset.pid); return }
  if (a === 'cerrarPerfil') { S.perfil = null; try { history.replaceState(null, '', location.pathname) } catch { } render(); return }
  if (a === 'compartirPerfil') { const Lg = LJ(), u = linkPerfil(Lg.co, yo().pid), t = `Mirá mi carrera en La Plantilla ⚽`; if (navigator.share) navigator.share({ text: t, url: u }).catch(() => { }); else (navigator.clipboard ? navigator.clipboard.writeText(u) : Promise.reject()).then(() => toast('Link copiado.'), () => toast(u)); return }
  if (a === 'desafiar') return hacerDT({ t: 'desafiar', cid: +($('#desel') || {}).value });
  if (a === 'desafioSi' || a === 'desafioNo') return hacerDT({ t: 'desafioResp', id: b.dataset.id, ok: a === 'desafioSi' });
  if (a === 'verDesafio') { const Lg = LD(), d = (Lg.desafios || []).find(x => x.id === b.dataset.id); if (!d || !d.res) return; const r = d.res; S.amis = { m: { ...r, g: [r.gh, r.ga], clave: [] }, t0: Date.now(), titulo: '⚔️ Desafío' }; S.view = 'amistoso'; render(); scrollTo(0, 0); return }
  if (a === 'torneo') return hacerDT({ t: 'torneo' });
  if (a === 'dueloRetar') { const u = ($('#dusel') || {}).value; if (!u) return; abrirMini(null, { para: u }); return }
  if (a === 'dueloResp') { abrirMini(null, { id: b.dataset.id }); return }
  if (a === 'negociar') return hacer({ t: 'negociar', id: b.dataset.id, pide: b.dataset.pide });
  if (a === 'prodeGuardar') { const q = { t: 'prode', pr: S.prode.pr }; return rol() === 'jug' ? hacer(q) : hacerDT(q) }
  if (a === 'capitan') return hacerDT({ t: 'capitan', pid: +($('#capsel') || {}).value });
  if (a === 'verSalon') { S.verSalon = !S.verSalon; S.salon = null; render(); return }
  if (a === 'cambiarSueno') { S.elegirSueno = !S.elegirSueno; render(); return }
  if (a === 'momCerrar') { cerrarMomento(); return }
  if (a === 'momCompartir') { imagenMomento(); return }
  if (a === 'sugerir') { const t = (S.sgtxt || '').trim(); if (t.length < 3) return toast('Escribí tu sugerencia.', 1); b.disabled = true; api('/api/sugerencia', { txt: t }).then(r => { if (r.err) toast(r.err, 1); else { S.sgtxt = ''; toast(r.msg); if (S.sug) S.sug = null } render() }); return }
  if (a === 'verSug') { api('/api/sugerencias').then(r => { if (r.err) toast(r.err, 1); else S.sug = r.lista; render() }); return }
  if (a === 'borrarSug') { preguntar('¿Borrar esta sugerencia?', () => api('/api/sugerencias/borrar', { id: +b.dataset.id }).then(() => { S.sug = (S.sug || []).filter(x => x.id !== +b.dataset.id); render() })); return }
  if (a === 'copiarSug') { const t = (S.sug || []).map(x => `- ${x.txt.replace(/\s+/g, ' ')} (${x.quien})`).join('\n'); (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => toast('Copiadas. Pegáselas a Claude.'), () => toast('No se pudo copiar: seleccioná el texto a mano.', 1)); return }
  if (a === 'salir') { preguntar('¿Salir de tu cuenta en este celular?', async () => { await api('/api/salir', {}); NET = { login: true, etag: {} }; G = { v: 2, online: 1, ligas: {}, inicio: 0, adel: 0 }; S.view = null; render() }); return }
  if (a === 'avisos') return activarAvisos();
  if (a === 'adelantarOnline') { Promise.all(paisesMios().map(co => api('/api/prueba/adelantar', { co, ms: M.DAY }))).then(() => sincronizar()); toast('Adelantando…'); return }
  if (a === 'verGuia') return abrirGuia(rol());
  if (a === 'instalar') { const e = S.instalar; if (e) { e.prompt(); e.userChoice.finally(() => { S.instalar = null; render() }) } return }
  if (a === 'verOfertas') {
    leerCrear(); const c = S.crear;
    if (String(c.nombre || '').trim().length < 3) return toast('Poné un nombre de al menos 3 letras.', 1);
    const otro = G && G.dt; if (otro && otro.pais === c.pais) return toast('Tenés que elegir otro país.', 1);
    const tot = Object.values(c.extra || {}).reduce((x, y) => x + y, 0);
    const seguir = async () => { if (ONLINE()) { c.uid = NET.uid; if (!G.ligas[c.pais]) { toast('Cargando…'); await bajarLiga(c.pais, true) } } else if (!G) G = nuevoMundo(); c.paso = 'ofertas'; render(); window.scrollTo(0, 0) };
    if (tot < M.PUNTOS_INICIO) return preguntar(`Todavía te ${M.PUNTOS_INICIO - tot === 1 ? 'queda 1 punto' : `quedan ${M.PUNTOS_INICIO - tot} puntos`} para repartir. ¿Seguís igual?`, seguir);
    return seguir();
  }
  if (a === 'volverCrear') { S.crear.paso = null; render(); return }
  if (a === 'firmar') { S.crear.club = +b.dataset.cid; return crear() }
  if (a === 'cambiarPapel') { S.crear = nuevoCrear(null); render(); return }
  if (a === 'cancelarCrear') { S.crear = null; render(); return }
  if (a === 'sumarPapel') { S.crear = nuevoCrear(b.dataset.papel); render(); return }
  if (a === 'entrenar') { abrirMini(b.dataset.atr); return }
  if (a === 'especialidad') return hacer({ t: 'especialidad', id: b.dataset.id });
  if (a === 'descansar') return hacer({ t: 'descansar' });
  if (a === 'comprar') return hacer({ t: 'comprar', id: b.dataset.id });
  if (a === 'cancelar') return hacer({ t: 'cancelar', cat: b.dataset.cat });
  if (a === 'aceptar') { const id = b.dataset.id, o = yo().ofertas.find(x => x.id === id); if (o && o.co) { preguntar(`¿Te vas a jugar a ${M.PX[o.co].f} ${M.PX[o.co].n}? Dejás tu club y tu liga, y seguís tu carrera en ${o.n}.`, () => paseExterior(id)); return } preguntar('¿Seguro que querés aceptar esta oferta? Te vas de tu club.', () => hacer({ t: 'aceptar', id })); return }
  if (a === 'rechazar') return hacer({ t: 'rechazar', id: b.dataset.id });
  if (a === 'irme') { preguntar('¿Te vas gratis a otro club de tu división?', () => hacer({ t: 'irme' })); return }
  if (a === 'comprarClub' && ONLINE()) { const c = LD().clubs[+b.dataset.cid], act = miClubDT(); preguntar(NET.beta ? `Comprar ${c.n}.${act ? ` Vas a dejar ${act.n}.` : ''}\n\nDurante la prueba del juego no se cobra nada.` : `Comprar ${c.n} por US$ ${M.PRECIO_USD[c.dv]}.${act ? ` Vas a dejar ${act.n}.` : ''}\n\nTe llevamos a Mercado Pago para pagar.`, () => pagarOnline('club', { cid: c.id }, `¡Compraste ${c.n}!`)); return }
  if (a === 'comprarClub') { const c = LD().clubs[+b.dataset.cid], act = miClubDT(); preguntar(`Pago de prueba: comprar ${c.n} por US$ ${M.PRECIO_USD[c.dv]}.${act ? ` Vas a dejar ${act.n}.` : ''}\n\nEn el modo local no se cobra nada. Online, acá se abre Mercado Pago.`, () => { S.edit = null; S.xiSel = null; hacerDT({ t: 'comprarClub', cid: c.id, pago: 'prueba-' + Date.now().toString(36) }) }); return }
  if (a === 'dejarClub') { preguntar('¿Seguro que querés dejar tu club? No se devuelve lo que pagaste.', () => { S.edit = null; hacerDT({ t: 'dejarClub' }) }); return }
  if (a === 'obra') return hacerDT({ t: 'obra', k: b.dataset.k });
  if (a === 'guardarClub' || a === 'guardarClubPago') {
    leerEdit(); const e = S.edit, c = miClubDT(); const q = { sh: e.sh, c1: e.c1, c2: e.c2, cam: e.cam, esc: e.esc }; if (e.n !== c.n) q.n = e.n;
    const ir = () => { const r = hacerDT({ t: 'editar', ...q }); if (r.ok) { S.edit = null; render() } };
    if (a === 'guardarClub') return ir();
    if (ONLINE()) return preguntar(NET.beta ? 'Editar el club (con diseños premium).\n\nDurante la prueba del juego no se cobra nada.' : `Editar el club por US$ ${M.PRECIO_EDIT_USD} (incluye los diseños premium).\n\nTe llevamos a Mercado Pago para pagar.`, () => pagarOnline('edicion', q, 'Guardaste los cambios del club.'));
    preguntar(`Pago de prueba: editar el club por US$ ${M.PRECIO_EDIT_USD} (incluye los diseños premium).\n\nEn el modo local no se cobra nada. Online, acá se abre Mercado Pago.`, () => { q.pago = 'edit-' + Date.now().toString(36); ir() }); return;
  }
  if (a === 'descartarClub') { S.edit = null; render(); return }
  if (a === 'tactica') return hacerDT({ t: 'tactica', tac: b.dataset.tac });
  if (a === 'alinear') return hacerDT({ t: 'alinear', xi: S.xiSel, ps: S.xiPs, tac: miClubDT().tac });
  if (a === 'autoXI') { S.xiSel = null; return hacerDT({ t: 'auto' }) }
  if (a === 'ofertar') { const u = b.dataset.uid, s = +document.querySelector(`[data-of-s="${u}"]`).value, an = +document.querySelector(`[data-of-a="${u}"]`).value; return hacerDT({ t: 'ofertar', uid: u, s, anios: an }) }
  if (a === 'ficharIA') return hacerDT({ t: 'ficharIA', pid: +b.dataset.pid });
  if (a === 'ponerVenta') return hacerDT({ t: 'ponerVenta', pid: +b.dataset.pid });
  if (a === 'quitarVenta') return hacerDT({ t: 'quitarVenta', pid: +b.dataset.pid });
  if (a === 'aceptarVenta') { const pid = +b.dataset.pid, i = +b.dataset.i; preguntar('¿Vender a este jugador con esta oferta?', () => hacerDT({ t: 'aceptarVenta', pid, i })); return }
  if (a === 'formacion') { S.xiSel = null; return hacerDT({ t: 'formacion', f: b.dataset.f }) }
  if (a === 'mandarET') return hacerDT({ t: 'entretiempo', xi: S.ht.xi, f: S.ht.f, ps: S.ht.ps, charla: S.ht.charla });
  if (a === 'charla') { if (S.ht) S.ht.charla = b.dataset.ch; render(); return }
  if (a === 'abrirET') { S.htAbierto = 1; render(); return }
  if (a === 'segundoYa') { if (ONLINE()) return; const now = Date.now(); Object.values(G.ligas).forEach(Lg => { if (Lg.medio) Lg.ult.t2 = now }); ponerAlDia(); guardar(); render(); return }
  if (a === 'invitar') return hacerDT({ t: 'invitar' });
  if (a === 'copiarLink') { const el = $('#invlink'); try { navigator.clipboard.writeText(el.value).then(() => toast('Link copiado.'), () => { el.select(); toast('Seleccioná el link y copialo.') }) } catch { el.select(); toast('Seleccioná el link y copialo.') } return }
  if (a === 'quitarAyudante') { const u = b.dataset.uid; preguntar('¿Sacar a este ayudante del cuerpo técnico?', () => hacerDT({ t: 'quitarAyudante', uid: u })); return }
  if (a === 'dejarCargo') { preguntar('¿Dejar de ser ayudante de este club?', () => hacerDT({ t: 'dejarCargo' })); return }
  if (a === 'adelantar') { if (ONLINE()) return; return adelantar(+b.dataset.n) }
  if (a === 'bots') {
    const Lg = L(), n0 = Object.keys(Lg.hum).length, mi = rol() === 'jug' ? Lg.pl[yo().pid].pos : null, r = M.rng(G.seed, 'bots', Lg.co, n0);
    for (let i = 0; i < 5; i++) {
      const pos = pick4(r, mi), nom = ['Juan', 'Mati', 'Nico', 'Facu', 'Santi', 'Lucho', 'Tomi', 'Fede', 'Agus', 'Rodri', 'Pato', 'Gonza'][Math.floor(r() * 12)] + ' ' + ['Arce', 'Bustos', 'Ferraro', 'Lemos', 'Quiroga', 'Sena', 'Toledo', 'Varela', 'Zárate', 'Godoy', 'Insúa', 'Rivas'][Math.floor(r() * 12)];
      M.crearJugador(Lg, 'prueba-' + Lg.co + '-' + (n0 + i), { nombre: nom, pos, extra: { [M.ATR[pos][Math.floor(r() * 5)][0]]: 3, [M.ATR[pos][Math.floor(r() * 5)][0]]: 2 }, bot: true, look: { piel: Math.floor(r() * 5), pelo: Math.floor(r() * 6), cpelo: Math.floor(r() * 6), barba: Math.floor(r() * 3) }, dorsal: 2 + Math.floor(r() * 30) });
    }
    guardar(); toast('Se sumaron 5 jugadores de prueba.'); render(); return;
  }
  if (a === 'borrar') { preguntar('¿Borrar todo (jugador, DT y el mundo de prueba)? No se puede deshacer.', () => { try { localStorage.removeItem(KEY) } catch { } G = null; S.crear = null; S.view = null; render() }); return }
});
document.addEventListener('change', ev => {
  const t = ev.target;
  if (t.id === 'lpais') { S.ligaCo = t.value; S.ligaDv = 0; render() }
  if (t.id === 'cpais') S.crear.pais = t.value;
  if (t.dataset.sel) { const id = +t.dataset.sel; if (t.checked) { if (!S.xiSel.includes(id)) S.xiSel.push(id) } else { S.xiSel = S.xiSel.filter(i => i !== id); delete S.xiPs[id] } render() }
  if (t.id === 'edc1' || t.id === 'edc2') { leerEdit(); render() }
});
document.addEventListener('input', ev => { const t = ev.target; if (t.id === 'cnom') S.crear.nombre = t.value; if (t.id === 'edn' || t.id === 'edsh') leerEdit() });

// ===================== reloj =====================
let tSync = 0;
// Para gastar lo mínimo: cada 60 s sin partido, cada 15 s con partido en vivo o a punto de empezar, y nada con la app cerrada.
setInterval(() => {
  if (!ONLINE() || document.hidden) return;
  const Lg = tieneRol() && paisesMios().length && G.ligas[paisesMios()[0]], cerca = Lg && Math.abs(horaFecha(Lg.total + 1) - Date.now()) < 5 * 60000;
  const vivo = Lg && (enVivo(Lg) || faseCopa(Lg) || Lg.medio || cerca);
  if (Date.now() - tSync > (vivo ? 15000 : 60000)) { tSync = Date.now(); sincronizar() }
  if (S.view === 'vest' && Date.now() - (S.tChat || 0) > 6000) { S.tChat = Date.now(); traerChat() }
  if (S.view === 'tribuna' && Date.now() - (S.tTrib || 0) > 5000) { S.tTrib = Date.now(); traerTribuna() }
}, 3000);
document.addEventListener('visibilitychange', () => { if (!document.hidden && ONLINE()) { tSync = Date.now(); sincronizar() } });
setInterval(() => {
  if (!tieneRol() || S.crear || (ONLINE() && paisesMios().some(co => !G.ligas[co]))) return;
  if (S.pendRender && !(document.activeElement && /INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName))) { S.pendRender = 0; render() }
  const n = ponerAlDia(); if (n) { S.xiSel = null; render(); return }
  const Lg = L(), live = enVivo(Lg), escribiendo = S.arrastra || (document.activeElement && /INPUT|SELECT/.test(document.activeElement.tagName));
  if (!escribiendo && S.view === 'vivo' && (live || S.wasLive)) render();
  else if (!escribiendo && !!live !== !!S.wasLive) render();
  else document.querySelectorAll('[data-cd]').forEach(el => el.textContent = dur(horaFecha(Lg.total + 1) - Date.now()));
  S.wasLive = !!live; drawToast();
}, 1000);

document.addEventListener('keydown', ev => { if (ev.key === 'Escape' && S.modal) { S.modal = null; drawModal() } });
G = cargar();
// Links de invitación de ayudante: #ayudante-<país>-<código>.
async function leerInvitacion() { const m = location.hash.match(/^#ayudante-(?:([a-z]{2})-)?([a-z0-9]+)$/); if (!m) return; S.crear = nuevoCrear('ay'); S.crear.code = m[2]; S.crear.invPais = m[1]; if (ONLINE() && m[1] && !G.ligas[m[1]]) await bajarLiga(m[1], true); render() }
addEventListener('hashchange', leerInvitacion);
addEventListener('hashchange', () => { const mp = location.hash.match(/^#perfil-([a-z]{2})-(\d+)$/); if (mp) abrirPerfil(mp[1], +mp[2]) });
// Invitación de un amigo: laplantilla.net.ar/#invita-<código>. Se guarda para cuando se cree la cuenta.
(() => { const m = location.hash.match(/^#invita-(u[a-z0-9]{6,20})$/); if (!m) return; try { localStorage.setItem('lp_ref', m[1]) } catch { } S.registro = true; history.replaceState(null, '', location.pathname) })();
try { if (localStorage.getItem('lacarrera_local_v1') && !G) { localStorage.removeItem('lacarrera_local_v1'); S.aviso = 1 } } catch { }
(async () => {
  // En la página publicada el juego es siempre online: si el servidor no contesta, se reintenta (nunca pasa a modo local).
  const publicado = /(^|\.)laplantilla\.net\.ar$|\.workers\.dev$/.test(location.hostname);
  const hora = async () => { try { const r = await fetch('/api/hora', { credentials: 'same-origin', cache: 'no-store' }); if (r.ok) return await r.json() } catch { } return null };
  let srv = null; if (location.protocol !== 'file:') for (let i = 0; i < (publicado ? 3 : 1) && !(srv && srv.inicio); i++) { if (i) await new Promise(r => setTimeout(r, 1500)); srv = await hora() }
  if (publicado && !(srv && srv.inicio)) { document.getElementById('app').innerHTML = '<div class="wrap" style="padding-block:40px"><h1>La Plantilla</h1><p>No pudimos conectarnos con el servidor. Revisá tu internet y probá de nuevo.</p><button class="pri" onclick="location.reload()">Reintentar</button></div>'; return }
  if (srv && srv.inicio) { await entrarOnline(); await leerInvitacion() }
  else { await leerInvitacion(); render(); if (S.aviso) toast('Hubo cambios grandes en el juego: la partida de prueba anterior se borró.') }
  const mp = location.hash.match(/^#perfil-([a-z]{2})-(\d+)$/); if (mp) abrirPerfil(mp[1], +mp[2]);
  window.__lc = 1;
})();
})();
