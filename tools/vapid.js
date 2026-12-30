// Genera las claves VAPID para los avisos al celular. Uso: node tools/vapid.js
// Muestra la clave pública (VAPID_PUBLICA) y la privada en formato JWK (VAPID_PRIVADA). La privada es secreta.
const { generateKeyPairSync } = require('crypto');
const { publicKey, privateKey } = generateKeyPairSync('ec', { namedCurve: 'prime256v1' });
const jwk = privateKey.export({ format: 'jwk' }), pub = publicKey.export({ format: 'jwk' });
const raw = Buffer.concat([Buffer.from([4]), Buffer.from(pub.x, 'base64url'), Buffer.from(pub.y, 'base64url')]).toString('base64url');
console.log(JSON.stringify({ VAPID_PUBLICA: raw, VAPID_PRIVADA: JSON.stringify({ kty: jwk.kty, crv: jwk.crv, x: jwk.x, y: jwk.y, d: jwk.d }) }));
