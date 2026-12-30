// Cuentas con correo y clave: la clave se guarda "hasheada" (PBKDF2) y la sesión va en una cookie firmada.
const enc = new TextEncoder();
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
export const b64u = b => btoa(String.fromCharCode(...new Uint8Array(typeof b === 'string' ? enc.encode(b) : b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
export async function hashClave(clave, salHex) {
  const sal = salHex ? Uint8Array.from(salHex.match(/../g).map(h => parseInt(h, 16))) : crypto.getRandomValues(new Uint8Array(16));
  const k = await crypto.subtle.importKey('raw', enc.encode(clave), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: sal, iterations: 100000 }, k, 256);
  return { hash: hex(bits), sal: hex(sal) };
}
async function firma(secreto, txt) { const k = await crypto.subtle.importKey('raw', enc.encode(secreto), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']); return b64u(await crypto.subtle.sign('HMAC', k, enc.encode(txt))) }
export async function crearToken(env, uid) { const exp = Date.now() + 365 * 864e5, base = `${uid}.${exp}`; return `${base}.${await firma(env.SECRETO, base)}` }
export async function leerToken(env, req) {
  const c = req.headers.get('Cookie') || '', m = c.match(/(?:^|;\s*)lp=([^;]+)/); if (!m) return null;
  const [uid, exp, sig] = decodeURIComponent(m[1]).split('.'); if (!uid || !sig || +exp < Date.now()) return null;
  return (await firma(env.SECRETO, `${uid}.${exp}`)) === sig ? uid : null;
}
export const cookie = (token, req) => `lp=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${token ? 31536000 : 0}${new URL(req.url).protocol === 'https:' ? '; Secure' : ''}`;
export const nuevoUid = () => 'u' + hex(crypto.getRandomValues(new Uint8Array(6)));
