// La Tribuna: chat global de todo el juego. Vive en un solo "cuarto" (Durable Object), en memoria,
// sin tocar la base de datos D1. Guarda los últimos mensajes, los reportes y los bloqueos.
import { DurableObject } from 'cloudflare:workers';

const MAX = 120, OCULTAR = 3, ESPERA = 4000;

export class Tribuna extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.listo = ctx.blockConcurrencyWhile(async () => {
      this.msgs = (await ctx.storage.get('msgs')) || []; this.ban = new Set((await ctx.storage.get('ban')) || []);
      this.id = (await ctx.storage.get('id')) || 0; this.ult = new Map();
    });
  }
  visibles() { return this.msgs.filter(m => !m.oculto).slice(-80).map(({ rep, oculto, ...m }) => m) }
  async lista() { await this.listo; return { msgs: this.visibles() } }
  async guardar() { await this.ctx.storage.put({ msgs: this.msgs, ban: [...this.ban], id: this.id }) }
  async mandar({ uid, n, pais, rol, dor, txt }) {
    await this.listo;
    if (this.ban.has(uid)) return { err: 'No podés escribir en la Tribuna.' };
    const t = this.ult.get(uid) || 0; if (Date.now() - t < ESPERA) return { err: 'Más despacio 🙂' };
    this.ult.set(uid, Date.now()); if (this.ult.size > 5000) this.ult.clear();
    this.msgs.push({ id: ++this.id, uid, n, pais, rol, dor: dor ? 1 : 0, txt, ts: Date.now(), rep: [] }); this.msgs = this.msgs.slice(-MAX);
    await this.guardar(); return { ok: 1 };
  }
  async reportar({ uid, id }) {
    await this.listo; const m = this.msgs.find(x => x.id === id); if (!m) return { ok: 1 };
    if (m.uid === uid) return { err: 'No podés reportar tu propio mensaje.' };
    if (!m.rep.includes(uid)) m.rep.push(uid); if (m.rep.length >= OCULTAR) m.oculto = 1;
    await this.guardar(); return { ok: 1, msg: m.oculto ? 'Mensaje ocultado. ¡Gracias!' : 'Gracias, lo vamos a revisar.' };
  }
  async borrar({ id, banear }) {
    await this.listo; const m = this.msgs.find(x => x.id === id); if (!m) return { ok: 1 };
    if (banear) { this.ban.add(m.uid); this.msgs.forEach(x => { if (x.uid === m.uid) x.oculto = 1 }) } else m.oculto = 1;
    await this.guardar(); return { ok: 1 };
  }
}
