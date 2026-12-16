#!/usr/bin/env bash
# Pile locale fraîche + build + serveur + scénario Playwright. Usage : POSTGREST_BIN=… tests/e2e/run-all.sh
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"; cd "$ROOT"
WORK="${E2E_DIR:-/var/tmp/mbm-e2e}"
stop_next() { if [ -f "$WORK/next.pid" ]; then pkill -P "$(cat "$WORK/next.pid")" 2>/dev/null || true; kill "$(cat "$WORK/next.pid")" 2>/dev/null || true; fi; }
stop_next
./tests/e2e/stop-stack.sh >/dev/null 2>&1 || true
./tests/e2e/start-stack.sh
set -a; . ./.env.e2e; set +a
rm -rf .next/cache/fetch-cache  # aucune donnée en cache issue d'une pile précédente
npx next build >"$WORK/build.log" 2>&1 || { tail -40 "$WORK/build.log"; exit 1; }
node node_modules/next/dist/bin/next start -p 3100 >"$WORK/next.log" 2>&1 &
echo $! > "$WORK/next.pid"
sleep 4
status=0
NODE_PATH="$(npm root -g)" node tests/e2e/run.mjs || status=$?
stop_next
./tests/e2e/stop-stack.sh
exit $status
