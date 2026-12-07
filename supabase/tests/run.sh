#!/usr/bin/env bash
# Teste la migration sur un PostgreSQL local jetable (ne pas lancer en root).
set -euo pipefail
DIR="$(cd "$(dirname "$0")" && pwd)"
BIN="${PGBIN:-/usr/lib/postgresql/16/bin}"
TMP="$(mktemp -d)"
trap '"$BIN/pg_ctl" -D "$TMP/data" stop -m immediate >/dev/null 2>&1 || true; rm -rf "$TMP"' EXIT
"$BIN/initdb" -D "$TMP/data" -U postgres -E UTF8 >/dev/null
"$BIN/pg_ctl" -D "$TMP/data" -o "-k $TMP -c listen_addresses=''" -l "$TMP/log" -w start >/dev/null
run() { psql -h "$TMP" -U postgres -d postgres -v ON_ERROR_STOP=1 -q -o /dev/null -f "$1"; }
run "$DIR/00_stub_supabase.sql"
run "$DIR/../migrations/0001_init.sql"
run "$DIR/01_security_test.sql"
echo "Tous les tests SQL sont passés."
