#!/usr/bin/env bash
# -----------------------------------------------------------------------------
# Runs the database security tests against a throwaway local Postgres.
#
#   bash supabase/tests/run-rls-tests.sh
#
# What it does:
#   1. creates a brand-new Postgres cluster in a temp folder (initdb), starts it
#      on a free local port (default 54329, only listening on a unix socket and
#      127.0.0.1)
#   2. creates a fresh database, applies supabase-stubs.sql (a tiny fake of
#      Supabase's auth/storage schemas and roles), then the real migration
#   3. runs rls.test.sql (seeds users/products/images, tests as anon,
#      as a logged-in non-admin and as an admin) and prints a PASS/FAIL table
#   4. stops the cluster and deletes the temp folder
#
# Needs Postgres 15+ server binaries (initdb, pg_ctl) and psql. Nothing touches
# your real Supabase project.
#
# Options (environment variables):
#   PG_BIN        folder with initdb/pg_ctl (auto-detected)
#   PGTEST_PORT   port to use (default 54329)
#   PGTEST_DIR    where to put the cluster (default: a new mktemp folder;
#                 deleted afterwards unless PGTEST_KEEP=1)
#   PGTEST_USER   OS user to run Postgres as when this script runs as root
#                 (Postgres refuses to run as root; default "pgtest", created
#                 if missing)
# -----------------------------------------------------------------------------
set -euo pipefail

HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT="$(cd "$HERE/../.." && pwd)"
STUBS="$HERE/supabase-stubs.sql"
TESTS="$HERE/rls.test.sql"
MIGRATIONS_DIR="$ROOT/supabase/migrations"

PORT="${PGTEST_PORT:-54329}"
DB="rls_test"

# --- find Postgres binaries ---------------------------------------------------
if [[ -z "${PG_BIN:-}" ]]; then
  if command -v pg_config >/dev/null 2>&1 && [[ -x "$(pg_config --bindir)/initdb" ]]; then
    PG_BIN="$(pg_config --bindir)"
  elif command -v initdb >/dev/null 2>&1; then
    PG_BIN="$(dirname "$(command -v initdb)")"
  else
    PG_BIN="$(ls -d /usr/lib/postgresql/*/bin 2>/dev/null | sort -V | tail -n1 || true)"
    [[ -z "$PG_BIN" ]] && PG_BIN="$(ls -d /opt/homebrew/opt/postgresql@*/bin /usr/local/opt/postgresql@*/bin 2>/dev/null | sort -V | tail -n1 || true)"
  fi
fi
if [[ -z "${PG_BIN:-}" || ! -x "$PG_BIN/initdb" || ! -x "$PG_BIN/pg_ctl" ]]; then
  echo "Could not find Postgres server binaries (initdb, pg_ctl). Set PG_BIN=/path/to/postgres/bin" >&2
  exit 2
fi
PSQL="$(command -v psql || echo "$PG_BIN/psql")"

# --- run as a non-root user if needed -----------------------------------------
RUN_AS=()
if [[ "$(id -u)" == "0" ]]; then
  PGTEST_USER="${PGTEST_USER:-pgtest}"
  if ! id "$PGTEST_USER" >/dev/null 2>&1; then
    useradd -m "$PGTEST_USER"
  fi
  if command -v runuser >/dev/null 2>&1; then
    RUN_AS=(runuser -u "$PGTEST_USER" --)
  else
    RUN_AS=(sudo -u "$PGTEST_USER")
  fi
fi

# --- cluster folder -----------------------------------------------------------
if [[ -n "${PGTEST_DIR:-}" ]]; then
  WORK="$PGTEST_DIR"
  rm -rf "$WORK/data" "$WORK/sock"
  mkdir -p "$WORK"
else
  WORK="$(mktemp -d "${TMPDIR:-/tmp}/rls-test.XXXXXX")"
fi
DATA="$WORK/data"
SOCK="$WORK/sock"
mkdir -p "$SOCK"
if [[ ${#RUN_AS[@]} -gt 0 ]]; then
  chown -R "$PGTEST_USER" "$WORK"
  if ! "${RUN_AS[@]}" test -w "$WORK"; then
    # A parent folder is private to root, so the Postgres user cannot reach it.
    echo "Note: $PGTEST_USER cannot reach $WORK; using a temp folder instead."
    [[ -z "${PGTEST_DIR:-}" ]] && rm -rf "$WORK"
    unset PGTEST_DIR
    WORK="$(mktemp -d /tmp/rls-test.XXXXXX)"
    DATA="$WORK/data"; SOCK="$WORK/sock"; mkdir -p "$SOCK"
    chown -R "$PGTEST_USER" "$WORK"
  fi
fi

cleanup() {
  local code=$?
  if [[ -f "$DATA/postmaster.pid" ]]; then
    "${RUN_AS[@]}" "$PG_BIN/pg_ctl" -D "$DATA" -m fast -w stop >/dev/null 2>&1 || true
    echo "Postgres test cluster stopped."
  fi
  if [[ "${PGTEST_KEEP:-0}" != "1" ]]; then
    rm -rf "$DATA" "$SOCK" "$WORK/postgres.log"
    [[ -z "${PGTEST_DIR:-}" ]] && rm -rf "$WORK"
  fi
  exit $code
}
trap cleanup EXIT INT TERM

echo "Postgres binaries: $PG_BIN ($("$PG_BIN/postgres" --version))"
echo "Cluster folder:    $WORK (port $PORT)"

"${RUN_AS[@]}" "$PG_BIN/initdb" -D "$DATA" -U postgres -A trust --no-sync -E UTF8 --locale=C >/dev/null
"${RUN_AS[@]}" "$PG_BIN/pg_ctl" -D "$DATA" -l "$WORK/postgres.log" -w \
  -o "-p $PORT -k $SOCK -c listen_addresses='' -c fsync=off" start >/dev/null

export PGHOST="$SOCK" PGPORT="$PORT" PGUSER="postgres" PGOPTIONS="-c client_min_messages=warning"
run_psql() { "$PSQL" -X -v ON_ERROR_STOP=1 -q "$@"; }

run_psql -d postgres -c "create database $DB"

echo "Applying Supabase stubs..."
run_psql -d "$DB" -f "$STUBS"

shopt -s nullglob
migrations=("$MIGRATIONS_DIR"/*.sql)
if [[ ${#migrations[@]} -eq 0 ]]; then
  echo "No migrations found in $MIGRATIONS_DIR" >&2
  exit 2
fi
for m in "${migrations[@]}"; do
  echo "Applying migration $(basename "$m")..."
  run_psql -d "$DB" -f "$m"
  # Applying twice proves the migration is safe to re-run.
  echo "Re-applying migration $(basename "$m") (idempotency check)..."
  run_psql -d "$DB" -f "$m"
done

echo "Running RLS tests..."
set +e
run_psql -d "$DB" -f "$TESTS"
status=$?
set -e

if [[ $status -eq 0 ]]; then
  echo
  echo "RESULT: all database security tests passed."
else
  echo
  echo "RESULT: some database security tests FAILED (see table above)." >&2
fi
exit $status
