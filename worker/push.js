// Avisos al celular (Web Push). Se manda un "toque" sin contenido; el celular pregunta qué aviso es (/api/avisos/ultimo).
// Así no hace falta cifrar el mensaje: solo firmar con las claves VAPID del juego.
import { b64u } from './auth.js';
const enc = new TextEncoder();
async function vapidJWT(env, aud) {
  const h = b64u(JSON.stringify({ typ: 'JWT', alg: 'ES256' })), p = b64u(JSON.stringify({ aud, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: env.VAPID_CONTACTO || 'mailto:avisos@laplantilla.app' }));
  const key = await crypto.subtle.importKey('jwk', JSON.parse(env.VAPID_PRIVADA), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, enc.encode(h + '.' + p));
  return `${h}.${p}.${b64u(sig)}`;
}
async function tocar(env, endpoint) {
  const jwt = await vapidJWT(env, new URL(endpoint).origin);
  return fetch(endpoint, { method: 'POST', headers: { TTL: '86400', Urgency: 'normal', Authorization: `vapid t=${jwt}, k=${env.VAPID_PUBLICA}` } });
}
// lista: [{ uid, txt, url }]
export async function avisar(env, lista) {
  if (!lista.length || !env.DB) return;
  const ts = Date.now();
  await env.DB.batch(lista.map(a => env.DB.prepare('INSERT INTO avisos (uid, txt, url, ts) VALUES (?, ?, ?, ?)').bind(a.uid, a.txt.slice(0, 240), a.url || '/', ts)));
  if (!env.VAPID_PRIVADA || !env.VAPID_PUBLICA) return;
  const uids = [...new Set(lista.map(a => a.uid))], subs = [];
  for (let i = 0; i < uids.length; i += 50) { const q = uids.slice(i, i + 50); const r = await env.DB.prepare(`SELECT endpoint FROM push WHERE uid IN (${q.map(() => '?').join(',')})`).bind(...q).all(); subs.push(...r.results) }
  await Promise.all(subs.map(async s => { try { const r = await tocar(env, s.endpoint); if (r.status === 404 || r.status === 410) await env.DB.prepare('DELETE FROM push WHERE endpoint = ?').bind(s.endpoint).run() } catch { } }));
}
