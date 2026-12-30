#!/usr/bin/env bash
# Estado de La Plantilla: solo números totales (nada de correos ni nombres: el registro de GitHub es público).
set -uo pipefail
export WRANGLER_SEND_METRICS=false
limpiar() { printf '%s' "$1" | tr -d ' \t\r\n"'"'" | sed 's/^Bearer//I'; }
T="$(limpiar "${CLOUDFLARE_API_TOKEN:-}")"; A="$(limpiar "${CLOUDFLARE_ACCOUNT_ID:-}")"
if [[ "$T" =~ ^[0-9a-fA-F]{32}$ ]] && ! [[ "$A" =~ ^[0-9a-fA-F]{32}$ ]]; then X="$A"; A="$T"; T="$X"; fi
export CLOUDFLARE_API_TOKEN="$T" CLOUDFLARE_ACCOUNT_ID="$A"
q() { npx wrangler d1 execute la-plantilla --remote --json --command "$1" 2>/dev/null | node -e "let s='';process.stdin.on('data',d=>s+=d).on('end',()=>{try{const r=JSON.parse(s)[0].results;console.log(JSON.stringify(r))}catch{console.log('(no se pudo leer)')}})"; }
AHORA=$(date +%s000); DIA=$((AHORA-86400000))
echo "== Base de datos =="
echo "Cuentas: $(q "SELECT COUNT(*) n, SUM(creado > $DIA) ultimas24h FROM usuarios")"
echo "Personajes por rol: $(q "SELECT rol, COUNT(*) n FROM roles GROUP BY rol")"
echo "Personajes por país: $(q "SELECT pais, COUNT(*) n FROM roles GROUP BY pais ORDER BY n DESC")"
echo "Chat: $(q "SELECT COUNT(*) n, SUM(ts > $DIA) ultimas24h FROM chat")"
echo "Avisos guardados: $(q "SELECT COUNT(*) n FROM avisos")"
echo "Celulares con avisos: $(q "SELECT COUNT(*) n FROM push")"
echo "Pagos: $(q "SELECT estado, tipo, COUNT(*) n, SUM(monto) total FROM pagos GROUP BY estado, tipo")"
echo "Sugerencias: $(q "SELECT COUNT(*) n FROM sugerencias")"
npx wrangler d1 info la-plantilla 2>/dev/null | grep -iE "size|read|writ|tables" || true
echo "== Uso del Worker y de las ligas (últimas 24 h) =="
DESDE=$(date -u -d '-24 hours' +%Y-%m-%dT%H:%M:%SZ); HASTA=$(date -u +%Y-%m-%dT%H:%M:%SZ)
Q='{"query":"query($a:String!,$d:Time!,$h:Time!){viewer{accounts(filter:{accountTag:$a}){w:workersInvocationsAdaptive(limit:20,filter:{datetime_geq:$d,datetime_leq:$h,scriptName:\"la-plantilla\"}){sum{requests subrequests errors} quantiles{cpuTimeP50 cpuTimeP99}} o:durableObjectsInvocationsAdaptiveGroups(limit:20,filter:{datetime_geq:$d,datetime_leq:$h}){sum{requests}} s:durableObjectsStorageGroups(limit:5,filter:{date_geq:\"'"$(date -u -d '-1 day' +%F)"'\"}){max{storedBytes}} p:durableObjectsPeriodicGroups(limit:20,filter:{datetime_geq:$d,datetime_leq:$h}){sum{activeTime cpuTime storageReadUnits storageWriteUnits}} d:d1AnalyticsAdaptiveGroups(limit:20,filter:{datetime_geq:$d,datetime_leq:$h}){sum{readQueries writeQueries rowsRead rowsWritten}}}}}","variables":{"a":"'"$A"'","d":"'"$DESDE"'","h":"'"$HASTA"'"}}'
curl -s https://api.cloudflare.com/client/v4/graphql -H "Authorization: Bearer $T" -H "Content-Type: application/json" -d "$Q" | node -e "let s='';process.stdin.on('data',d=>s+=d).on('end',()=>{try{const j=JSON.parse(s);if(j.errors&&j.errors.length)console.log('Cloudflare no dejó leer el uso:',j.errors.map(e=>e.message).join(' | '));const a=j.data&&j.data.viewer.accounts[0];if(a)for(const k of Object.keys(a))console.log(k,JSON.stringify(a[k]))}catch(e){console.log('respuesta rara',s.slice(0,300))}})"
