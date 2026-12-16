#!/usr/bin/env bash
# Crée un cluster PostgreSQL jetable, applique les migrations et exécute les tests RLS.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
TMP="${TMPDIR:-/tmp}/mbm-pg-$$"
BIN="$(ls -d /usr/lib/postgresql/*/bin | sort -V | tail -1)"
mkdir -p "$TMP"; chown postgres "$TMP" 2>/dev/null || true
as_pg() { if [ "$(id -u)" = 0 ]; then su postgres -s /bin/bash -c "$*"; else bash -c "$*"; fi; }
as_pg "$BIN/initdb -D $TMP/data -U postgres -A trust >/dev/null"
as_pg "$BIN/pg_ctl -D $TMP/data -o '-p 54329 -k $TMP' -l $TMP/log start >/dev/null"
trap 'as_pg "$BIN/pg_ctl -D $TMP/data stop -m fast >/dev/null"; rm -rf "$TMP"' EXIT
PSQL="psql -h $TMP -p 54329 -U postgres -v ON_ERROR_STOP=1 -q"
$PSQL -c "create database mbm" >/dev/null
$PSQL -d mbm -f "$ROOT/supabase/tests/supabase_stub.sql"
for f in "$ROOT"/supabase/migrations/*.sql; do echo "→ $(basename "$f")"; $PSQL -d mbm -f "$f"; done
echo "→ tests RLS"
$PSQL -d mbm -o /dev/null -f "$ROOT/supabase/tests/rls_tests.sql" 2>&1 | sed "s/^psql:[^ ]* NOTICE:  //"
