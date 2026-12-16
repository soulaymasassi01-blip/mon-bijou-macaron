#!/usr/bin/env bash
# Démarre une pile de TEST locale : PostgreSQL (migrations appliquées) + PostgREST
# + passerelle simulant Supabase Auth/Storage. Écrit .env.e2e pour `next build`.
# Prérequis : PostgreSQL 14+ (initdb, pg_ctl, psql), binaire `postgrest` dans le PATH ou POSTGREST_BIN.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
WORK="${E2E_DIR:-/var/tmp/mbm-e2e}"
BIN="$(ls -d /usr/lib/postgresql/*/bin 2>/dev/null | sort -V | tail -1)"
PGRST_BIN="${POSTGREST_BIN:-postgrest}"
rm -rf "$WORK"; mkdir -p "$WORK/storage"; chmod 777 "$WORK"
as_pg() { if [ "$(id -u)" = 0 ]; then su postgres -s /bin/bash -c "$*"; else bash -c "$*"; fi; }
as_pg "$BIN/initdb -D $WORK/data -U postgres -A trust >/dev/null"
as_pg "$BIN/pg_ctl -D $WORK/data -o '-p 54329 -k $WORK' -l $WORK/pg.log start >/dev/null"
PSQL="psql -h $WORK -p 54329 -U postgres -v ON_ERROR_STOP=1 -q"
$PSQL -c "create database mbm" >/dev/null
$PSQL -d mbm -f "$ROOT/supabase/tests/supabase_stub.sql"
for f in "$ROOT"/supabase/migrations/*.sql; do $PSQL -d mbm -f "$f" >/dev/null; done
$PSQL -d mbm -c "create role authenticator login noinherit; grant anon, authenticated, service_role to authenticator;
  grant usage on schema public to service_role; grant all on all tables in schema public to service_role;
  grant all on all sequences in schema public to service_role; grant execute on all functions in schema public to service_role;"

SECRET="$(openssl rand -hex 32)"
cat > "$WORK/pgrst.conf" <<CONF
db-uri = "postgres://authenticator@/mbm?host=$WORK&port=54329"
db-schemas = "public"
db-anon-role = "anon"
jwt-secret = "$SECRET"
server-port = 54322
server-host = "127.0.0.1"
CONF
"$PGRST_BIN" "$WORK/pgrst.conf" > "$WORK/pgrst.log" 2>&1 &
echo $! > "$WORK/pgrst.pid"

jwt() { node -e "
const c=require('crypto');const b=o=>Buffer.from(JSON.stringify(o)).toString('base64url');
const h=b({alg:'HS256',typ:'JWT'}),p=b({role:process.argv[1],iss:'test',iat:0,exp:4102444800});
console.log(h+'.'+p+'.'+c.createHmac('sha256',process.argv[2]).update(h+'.'+p).digest('base64url'))" "$1" "$SECRET"; }
ANON="$(jwt anon)"; SERVICE="$(jwt service_role)"

JWT_SECRET="$SECRET" STORAGE_DIR="$WORK/storage" \
PSQL_ARGS="[\"-h\",\"$WORK\",\"-p\",\"54329\",\"-U\",\"postgres\",\"-d\",\"mbm\"]" \
  node "$ROOT/tests/e2e/mock-gateway.mjs" > "$WORK/gateway.log" 2>&1 &
echo $! > "$WORK/gateway.pid"

cat > "$ROOT/.env.e2e" <<ENV
NEXT_PUBLIC_SITE_URL=http://localhost:3100
NEXT_PUBLIC_SUPABASE_URL=http://localhost:54321
NEXT_PUBLIC_SUPABASE_ANON_KEY=$ANON
SUPABASE_SERVICE_ROLE_KEY=$SERVICE
IP_HASH_SALT=e2e-salt
ENV
sleep 2
curl -sf "http://localhost:54321/rest/v1/site_settings?select=key" -H "apikey: $ANON" -H "Authorization: Bearer $ANON" >/dev/null && echo "Pile de test prête (Supabase simulé sur :54321)."
echo "Arrêt : tests/e2e/stop-stack.sh"
