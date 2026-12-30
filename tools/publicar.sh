#!/usr/bin/env bash
# Publica La Plantilla en Cloudflare: crea la base D1 si no existe, aplica sus cambios, sube el Worker
# y crea los secretos que falten (clave de sesiones y claves de los avisos). Lo corre el robot de GitHub.
set -euo pipefail
if [ -z "${CLOUDFLARE_API_TOKEN:-}" ] || [ -z "${CLOUDFLARE_ACCOUNT_ID:-}" ]; then echo "Faltan los secretos de Cloudflare: no se publica (todo lo demás está bien)."; exit 0; fi
export WRANGLER_SEND_METRICS=false
# Limpia espacios, saltos de línea, comillas y un "Bearer " que se haya colado al pegar.
limpiar() { printf '%s' "$1" | tr -d ' \t\r\n"'"'" | sed 's/^Bearer//I'; }
export CLOUDFLARE_API_TOKEN="$(limpiar "$CLOUDFLARE_API_TOKEN")"
export CLOUDFLARE_ACCOUNT_ID="$(limpiar "$CLOUDFLARE_ACCOUNT_ID")"
# Si se cargaron al revés (el ID en el lugar del token), los da vuelta.
if [[ "$CLOUDFLARE_API_TOKEN" =~ ^[0-9a-fA-F]{32}$ ]] && ! [[ "$CLOUDFLARE_ACCOUNT_ID" =~ ^[0-9a-fA-F]{32}$ ]]; then
  echo "Los secretos estaban al revés: los acomodo."; T="$CLOUDFLARE_ACCOUNT_ID"; export CLOUDFLARE_ACCOUNT_ID="$CLOUDFLARE_API_TOKEN"; export CLOUDFLARE_API_TOKEN="$T"
fi
echo "Token: ${#CLOUDFLARE_API_TOKEN} caracteres. Account ID: ${#CLOUDFLARE_ACCOUNT_ID} caracteres (tiene que tener 32)."
if ! [[ "$CLOUDFLARE_ACCOUNT_ID" =~ ^[0-9a-fA-F]{32}$ ]]; then echo "El Account ID no tiene el formato correcto (32 letras y números del 0-9 y a-f)."; fi
if ! [[ "$CLOUDFLARE_API_TOKEN" =~ ^[A-Za-z0-9_-]+$ ]]; then echo "El token tiene caracteres raros: puede que se haya pegado otra cosa."; fi
W="npx wrangler"
node tools/armar.js
$W whoami || true
idBase() { { $W d1 list --json 2>/tmp/d1err || { echo "Cloudflare respondió:" >&2; cat /tmp/d1err >&2; echo "[]"; }; } | node -e "let s='';process.stdin.on('data',d=>s+=d).on('end',()=>{try{const l=JSON.parse(s);const d=l.find(x=>x.name==='la-plantilla');console.log(d?d.uuid:'')}catch{console.log('')}})"; }
ID=$(idBase)
if [ -z "$ID" ]; then echo "Creando la base de datos…"; $W d1 create la-plantilla; ID=$(idBase); fi
[ -n "$ID" ] || { echo "No se pudo obtener la base de datos."; exit 1; }
sed -i "s/ID_DE_LA_BASE/$ID/" wrangler.toml
$W d1 migrations apply la-plantilla --remote
VARS=()
if [ -n "${MP_ACCESS_TOKEN:-}" ]; then
  MP_ACCESS_TOKEN="$(limpiar "$MP_ACCESS_TOKEN")"
  echo "Token de Mercado Pago: ${#MP_ACCESS_TOKEN} caracteres, empieza con ${MP_ACCESS_TOKEN:0:8}"
  C=$(curl -s -o /dev/null -w "%{http_code}" -H "Authorization: Bearer $MP_ACCESS_TOKEN" https://api.mercadopago.com/users/me || echo 0)
  if [ "$C" = "200" ]; then echo "Mercado Pago aceptó el token: se cobra de verdad."
  else echo "Mercado Pago NO aceptó el token (respuesta $C): sigue en modo prueba."; MP_ACCESS_TOKEN=""; fi
fi
if [ -n "${MP_ACCESS_TOKEN:-}" ]; then VARS+=(--var BETA:0); fi
[ -n "${PRECIO_CLUB:-}" ] && VARS+=(--var "PRECIO_CLUB:$PRECIO_CLUB")
[ -n "${PRECIO_CLUB_SEGUNDA:-}" ] && VARS+=(--var "PRECIO_CLUB_SEGUNDA:$PRECIO_CLUB_SEGUNDA")
[ -n "${PRECIO_EDICION:-}" ] && VARS+=(--var "PRECIO_EDICION:$PRECIO_EDICION")
$W deploy "${VARS[@]}"
LISTA=$($W secret list 2>/dev/null || echo "")
tiene() { echo "$LISTA" | grep -q "\"$1\""; }
if ! tiene SECRETO; then openssl rand -hex 32 | tr -d '\n' | $W secret put SECRETO; fi
if ! tiene VAPID_PRIVADA || ! tiene VAPID_PUBLICA; then
  V=$(node tools/vapid.js)
  echo "$V" | node -e "let s='';process.stdin.on('data',d=>s+=d).on('end',()=>process.stdout.write(JSON.parse(s).VAPID_PRIVADA))" | $W secret put VAPID_PRIVADA
  echo "$V" | node -e "let s='';process.stdin.on('data',d=>s+=d).on('end',()=>process.stdout.write(JSON.parse(s).VAPID_PUBLICA))" | $W secret put VAPID_PUBLICA
fi
if [ -n "${MP_ACCESS_TOKEN:-}" ]; then printf '%s' "$MP_ACCESS_TOKEN" | $W secret put MP_TOKEN; fi
if [ -n "${ADMIN_EMAIL:-}" ]; then printf '%s' "$(limpiar "$ADMIN_EMAIL")" | $W secret put ADMIN_EMAIL; fi
echo "¡Listo! La Plantilla está publicada."
