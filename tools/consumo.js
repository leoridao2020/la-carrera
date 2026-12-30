// Simulación del consumo en Cloudflare (pedidos al Worker, al Durable Object y filas de D1) según cuánta gente juegue.
// Uso: node tools/consumo.js
// Compara el diseño "ingenuo" (cada celular pregunta seguido y cada pregunta llega a la liga) con el diseño final
// (caché de 30 s en el borde de Cloudflare, consultas más espaciadas, nada cuando la app está cerrada).
//
// Lo incluido en el plan pago de Workers (US$ 5 por mes), según la página de precios de Cloudflare:
const INCL = { worker: 10e6, doReq: 1e6, d1Lee: 25e9, d1Esc: 50e6, doEsc: 50e6 };
const EXTRA = { worker: .30 / 1e6, doReq: .15 / 1e6, d1Esc: 1 / 1e6, doEsc: 1 / 1e6 };

// Cómo juega una persona promedio en un día (supuestos conservadores, se pueden cambiar):
const P = {
  sesiones: 4,            // veces que abre la app por día
  minSesion: 5,           // minutos que la tiene abierta cada vez (fuera del partido)
  acciones: 6,            // entrenar, comprar, alinear, ofertar…
  verPartido: .6,         // probabilidad de mirar el partido de las 22 h (15 minutos)
  chat: .3,               // probabilidad de abrir el chat del vestuario (2 veces, 3 minutos cada vez)
  mensajes: 3,            // mensajes que manda los días que usa el chat
};
const PAISES_ACTIVOS = 4, ZONAS = 3; // países con gente y "zonas" de Cloudflare desde donde se conectan (cada una tiene su caché)

function dia(usuarios, d) {
  const minIdle = P.sesiones * P.minSesion, minVivo = 15 * P.verPartido, minChat = P.chat * 2 * 3;
  const polls = usuarios * (minIdle * 60 / d.pollIdle + minVivo * 60 / d.pollVivo) * 1; // consultas de la liga
  const chatPolls = usuarios * minChat * 60 / d.pollChat;
  const acciones = usuarios * P.acciones, msgs = usuarios * P.chat * P.mensajes, entradas = usuarios * P.sesiones;
  const worker = polls + chatPolls + acciones + msgs + entradas * 2; // + /api/yo y /api/hora al abrir
  // A la liga (Durable Object) llegan: las consultas que no salen de la caché, las acciones y (en el diseño ingenuo) el chat.
  const ligaPolls = d.cache ? Math.min(polls, PAISES_ACTIVOS * ZONAS * 86400 / d.cache) : polls;
  const doReq = ligaPolls + acciones + (d.chatPorLiga ? chatPolls + msgs : 0) + PAISES_ACTIVOS * 6 + entradas * 0.2;
  const doEsc = acciones * 2 * (d.alarmaCadaVez ? 2 : 1) + (d.alarmaCadaVez ? ligaPolls : 0) + PAISES_ACTIVOS * 10;
  const d1Lee = (acciones + msgs + chatPolls) * 3 + chatPolls * 20 + entradas * 3;
  const d1Esc = msgs + usuarios * 0.5 + usuarios * 0.3; // mensajes, avisos y registros nuevos
  return { worker, doReq, d1Lee, d1Esc, doEsc };
}
const ING = { pollIdle: 15, pollVivo: 5, pollChat: 4, cache: 0, chatPorLiga: true, alarmaCadaVez: true };
const FIN = { pollIdle: 60, pollVivo: 15, pollChat: 6, cache: 30, chatPorLiga: false, alarmaCadaVez: false };
const fmt = n => n >= 1e6 ? (n / 1e6).toFixed(1).replace('.', ',') + ' M' : n >= 1e3 ? Math.round(n / 1e3) + ' mil' : String(Math.round(n));
function mes(usuarios, d) {
  const x = dia(usuarios, d), m = {}; Object.keys(x).forEach(k => m[k] = x[k] * 30);
  const costo = 5 + Math.max(0, m.worker - INCL.worker) * EXTRA.worker + Math.max(0, m.doReq - INCL.doReq) * EXTRA.doReq + Math.max(0, m.d1Esc - INCL.d1Esc) * EXTRA.d1Esc + Math.max(0, m.doEsc - INCL.doEsc) * EXTRA.doEsc;
  return { m, costo };
}
console.log('Personas activas por día → pedidos al Worker / a la liga (Durable Object) por mes, y costo estimado (US$/mes)\n');
for (const u of [100, 500, 2000, 10000]) {
  const a = mes(u, ING), b = mes(u, FIN);
  console.log(`${String(u).padStart(6)} personas │ ingenuo: Worker ${fmt(a.m.worker).padStart(8)} · liga ${fmt(a.m.doReq).padStart(8)} · US$ ${a.costo.toFixed(2).padStart(6)} │ final: Worker ${fmt(b.m.worker).padStart(8)} · liga ${fmt(b.m.doReq).padStart(8)} · D1 lecturas ${fmt(b.m.d1Lee).padStart(7)} · US$ ${b.costo.toFixed(2).padStart(6)}`);
}
console.log(`\nIncluido en el plan de US$ 5: Worker ${fmt(INCL.worker)}, liga ${fmt(INCL.doReq)} pedidos, D1 ${fmt(INCL.d1Lee)} lecturas y ${fmt(INCL.d1Esc)} escrituras por mes.`);
