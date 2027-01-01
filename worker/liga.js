// Un "cuarto" (Durable Object) por país: guarda la liga, aplica al instante lo que hace cada persona
// y juega solo la copa (19:00), la liga (22:00) y el segundo tiempo (10 minutos después).
import { DurableObject } from 'cloudflare:workers';
import M from '../motor.js';
import { avisar } from './push.js';

const VEL = 6000, HT_MS = 10 * 60000;
// Novedades que merecen un aviso al celular.
const IMPORTANTE = /desafi|Duelo|torneo relámpago|Rumor|oferta|convoc|lesion|premio|CAMPEONES|campeón|Cumpliste|Racha|perdés el club|en rojo|cambió de dueño|aceptó tu oferta|ayudante|ir gratis/i;

export class Liga extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.sql.exec('CREATE TABLE IF NOT EXISTS kv (k TEXT PRIMARY KEY, v TEXT NOT NULL)');
    this.L = null; this.v = 0; this.inicio = 0;
  }
  cargar(co, inicio, seed) {
    if (this.L) return;
    const fila = this.sql.exec("SELECT v FROM kv WHERE k = 'liga'").toArray()[0], meta = this.sql.exec("SELECT v FROM kv WHERE k = 'meta'").toArray()[0];
    if (fila) { this.L = JSON.parse(fila.v); const m = JSON.parse(meta.v); this.v = m.v; this.inicio = m.inicio }
    else { this.L = M.crearLiga(seed, co); this.v = 1; this.inicio = inicio; this.avq = []; this.guardar() }
    const cola = this.sql.exec("SELECT v FROM kv WHERE k = 'avq'").toArray()[0]; this.avq = cola ? JSON.parse(cola.v) : [];
  }
  guardar() {
    this.v++;
    this.sql.exec("INSERT OR REPLACE INTO kv (k, v) VALUES ('liga', ?)", JSON.stringify(this.L));
    this.sql.exec("INSERT OR REPLACE INTO kv (k, v) VALUES ('meta', ?)", JSON.stringify({ v: this.v, inicio: this.inicio }));
  }
  hora(n) { return this.inicio + (n - 1) * M.DAY }
  // Cola de avisos en vivo: se agrupan de a 20 segundos para despertar menos veces; los viejos (más de 3 minutos) no se mandan.
  encolar(lista, now) {
    const nuevos = lista.filter(a => a.at > now - 180000).map(a => ({ ...a, at: Math.ceil(a.at / 20000) * 20000 })); if (!nuevos.length) return;
    this.avq = (this.avq || []).concat(nuevos).sort((a, b) => a.at - b.at); this.guardarCola();
  }
  guardarCola() { this.sql.exec("INSERT OR REPLACE INTO kv (k, v) VALUES ('avq', ?)", JSON.stringify(this.avq || [])) }
  // Juega lo que corresponda según la hora y deja programada la próxima alarma. Junta los avisos nuevos.
  async alDia() {
    if (this.enCurso) return false; this.enCurso = true; // nunca dos veces a la vez (los otros países pueden preguntar mientras tanto)
    try { return await this.alDia0() } finally { this.enCurso = false }
  }
  async alDia0() {
    const L = this.L, now = Date.now(), antes = new Set(L.news), avisos = [];
    let cambio = false;
    for (let i = 0; i < 500; i++) {
      const t = this.hora(L.total + 1);
      if (L.medio) { if (now >= L.ult.t2) { if (M.OFERTAS_K.includes(L.ult.k) && Object.keys(L.hum).length) L._ext = await this.extranjeros(); M.segundoTiempo(L); delete L._ext; this.encolar(M.avisosEnVivo(L, 2), now); cambio = true; continue } break }
      if (M.copaToca(L) && now >= t - M.COPA_ANTES) { M.jugarCopa(L, t - M.COPA_ANTES, VEL); cambio = true; continue }
      if (now >= t) {
        M.jugarFecha(L, t, VEL, t + HT_MS); cambio = true;
        this.encolar(M.avisosEnVivo(L, 1), now);
        // Aviso al cuerpo técnico de los clubes que juegan: en el entretiempo hay 5 minutos para cambios.
        if (now - t < 5 * 60000) L.ult.partidos.forEach(m => [m.h, m.a].forEach(cid => { const c = L.clubs[cid]; if (c.dt) M.staff(c).forEach(u => avisos.push({ uid: u, txt: `⚽ Arrancó el partido de ${c.n}. En el entretiempo tenés 5 minutos para hacer cambios.`, url: '/' })) }));
        continue;
      }
      break;
    }
    if (cambio) this.guardar();
    // Avisos en vivo que ya "pasaron" en la transmisión (goles y resultado final).
    const cola = this.avq || [], ya = cola.filter(a => a.at <= now + 5000); if (ya.length) { ya.forEach(a => avisos.push({ uid: a.uid, txt: a.txt, url: '/' })); this.avq = cola.filter(a => a.at > now + 5000); this.guardarCola() }
    L.news.forEach(x => { if (!antes.has(x) && x.u && IMPORTANTE.test(x.t) && Date.now() - this.hora(x.n) < 2 * M.DAY) avisos.push({ uid: x.u, txt: x.t, url: '/' }) });
    const t = this.hora(L.total + 1), prox0 = L.medio ? L.ult.t2 : M.copaToca(L) ? t - M.COPA_ANTES : t, prox = this.avq && this.avq.length ? Math.min(prox0, this.avq[0].at) : prox0;
    const al = Math.max(prox, now + 1000); if (al !== this.alarma) { this.alarma = al; await this.ctx.storage.setAlarm(al) } // se guarda solo si cambió
    if (avisos.length) this.ctx.waitUntil(avisar(this.env, avisos));
    return cambio;
  }
  async alarm() { this.alarma = 0; if (!this.L) { const m = this.sql.exec("SELECT v FROM kv WHERE k = 'meta'").toArray()[0]; if (!m) return; this.cargar() } await this.alDia() }
  async preparar(o) { this.cargar(o.co, o.inicio, o.seed); await this.alDia() }

  // ---- lo que pide el servidor ----
  async foto(o) { await this.preparar(o); return { v: this.v, j: JSON.stringify(this.L) } }
  async version(o) { await this.preparar(o); return this.v }
  async crear(o) {
    await this.preparar(o); const L = this.L, antes = new Set(L.news);
    const r = o.papel === 'jug' ? M.crearJugador(L, o.uid, o.datos) : o.papel === 'dt' ? M.crearDT(L, o.uid, o.datos) : M.crearAyudante(L, o.uid, o.datos);
    if (r.ok) { this.guardar(); this.avisosNuevos(antes) }
    return { ...r, v: this.v };
  }
  async accion(o) {
    await this.preparar(o); const L = this.L, antes = new Set(L.news);
    const r = o.rol === 'jug' ? M.accion(L, o.uid, o.a) : M.accionDT(L, o.uid, o.a);
    if (r.ok) { this.guardar(); this.avisosNuevos(antes) }
    return { ...r, v: this.v };
  }
  avisosNuevos(antes) { const av = this.L.news.filter(x => !antes.has(x) && x.u && IMPORTANTE.test(x.t)).map(x => ({ uid: x.u, txt: x.t, url: '/' })); if (av.length) this.ctx.waitUntil(avisar(this.env, av)) }
  // Sala de chat del club de esta persona (como jugador, DT o ayudante) y su nombre.
  async sala(o) {
    await this.preparar(o); const L = this.L;
    if (o.rol === 'jug') { const h = L.hum[o.uid]; if (!h) return null; return { sala: `${L.co}:${L.pl[h.pid].c}`, nombre: h.nombre, club: L.pl[h.pid].c } }
    const D = L.dts[o.uid]; if (!D || D.club == null) return null; return { sala: `${L.co}:${D.club}`, nombre: D.nombre + (D.rol === 'ay' ? ' (ayudante)' : ' (DT)'), club: D.club };
  }
  // Para el aviso de las 20:00: quiénes juegan en este país y todavía no entrenaron hoy.
  async sinEntrenar(o) { await this.preparar(o); const L = this.L, nx = M.proxima(L); return Object.values(L.hum).filter(h => h.ult >= L.total - 3 && !(h.hoy && h.hoy.n === nx)).map(h => h.uid) }
  // Copa de Selecciones (la coordina el servidor con todos los países).
  async seleccionInfo(o) { await this.preparar(o); const L = this.L, s = M.seleccion(L); return { co: L.co, temp: L.temp, f: L.f, medio: !!L.medio, xi: s.xi, nivel: s.nivel, hecha: L.selec ? L.selec.temp : 0 } }
  async aplicarSeleccion(o) { await this.preparar(o); const antes = new Set(this.L.news); M.aplicarCopaSel(this.L, o.res, o.xi, o.nivel); this.guardar(); this.avisosNuevos(antes); return true }
  async darEdicion(o) { await this.preparar(o); const antes = new Set(this.L.news), r = M.darEdicion(this.L, o.uid); if (r.ok) { this.guardar(); this.avisosNuevos(antes) } return r }
  async invitadoListo(o) { await this.preparar(o); return M.invitadoListo(this.L, o.uid, o.rol) }
  async premioInvitar(o) { await this.preparar(o); const antes = new Set(this.L.news), r = M.premioInvitar(this.L, o.uid, o.rol, o.txt); if (r.ok) { this.guardar(); this.avisosNuevos(antes) } return r }
  async temporadaInfo(o) { await this.preparar(o); const L = this.L; return { co: L.co, temp: L.tempHum ? L.tempHum.temp : 0, lista: L.tempHum ? L.tempHum.lista : [], leyendas: Object.values(L.hum).filter(h => (h.fama || 0) >= 150000).map(h => ({ n: h.nombre, co: L.co, c: L.clubs[L.pl[h.pid].c].n })) } }
  async premioLatam(o) { await this.preparar(o); const antes = new Set(this.L.news), r = M.premioLatam(this.L, o.uid, o.tipo, o.temp); if (r.ok) { this.guardar(); this.avisosNuevos(antes) } return r }
  async ranking(o) { await this.preparar(o); return M.rankingLiga(this.L) }
  // El creador del juego le saca el club a un DT (pago devuelto).
  async quitarClub(o) { await this.preparar(o); const antes = new Set(this.L.news), r = M.quitarClub(this.L, o.uid, o.cid, o.motivo); if (r.ok) { this.guardar(); this.avisosNuevos(antes) } return r }
  // Ofertas del exterior: resumen de este país y de los demás (se pide solo en las fechas con ofertas).
  async resumen(o) { await this.preparar(o); return M.resumenMercado(this.L) }
  async extranjeros() {
    const L = this.L; if (this.ext && this.ext.t === L.total) return this.ext.d;
    const otros = M.PAISES.map(p => p.id).filter(co => co !== L.co);
    const d = (await Promise.all(otros.map(co => this.env.LIGA.get(this.env.LIGA.idFromName(co)).resumen({ co, inicio: this.inicio, seed: L.seed }).catch(() => null)))).filter(Boolean);
    this.ext = { t: L.total, d }; return d;
  }
  // Pase al exterior: el servidor primero pregunta al país de destino, después saca al jugador de acá y lo hace llegar allá.
  async puedeLlegar(o) { await this.preparar(o); return M.puedeLlegar(this.L, o.uid, o.of) }
  async salir(o) { await this.preparar(o); const antes = new Set(this.L.news), r = M.salirPais(this.L, o.uid, o.id); if (r.ok) { this.guardar(); this.avisosNuevos(antes) } return r }
  async llegar(o) { await this.preparar(o); const antes = new Set(this.L.news), r = M.llegarPais(this.L, o.pack, o.of, o.vuelve); if (r.ok) { this.guardar(); this.avisosNuevos(antes) } return r }
  // Para probar: adelantar el reloj de este país (solo si el servidor está en modo prueba).
  async adelantar(o) { await this.preparar(o); this.inicio -= o.ms; this.guardar(); await this.alDia(); return this.v }
}
