#!/usr/bin/env bash
WORK="${E2E_DIR:-/var/tmp/mbm-e2e}"
BIN="$(ls -d /usr/lib/postgresql/*/bin 2>/dev/null | sort -V | tail -1)"
for p in gateway pgrst; do [ -f "$WORK/$p.pid" ] && kill "$(cat "$WORK/$p.pid")" 2>/dev/null; done
if [ "$(id -u)" = 0 ]; then su postgres -s /bin/bash -c "$BIN/pg_ctl -D $WORK/data stop -m fast" >/dev/null 2>&1; else "$BIN/pg_ctl" -D "$WORK/data" stop -m fast >/dev/null 2>&1; fi
echo "Pile de test arrêtée."
