#!/usr/bin/env bash
# EcoElement — consistent backup of the production SQLite database and the
# product photos the admin uploads through the site.
#
# The database is copied through SQLite's online-backup API (not `cp`), so the
# snapshot is transactionally consistent even while the API is writing and the
# WAL is active. Each snapshot is integrity-checked before it is kept.
#
# Paths come from /etc/eco-backup.env (written by install.sh) or the environment;
# the defaults match the shared host layout (/opt/eco).
set -euo pipefail

ECO_DB="${ECO_DB:-/opt/eco/data/ecoelement.db}"
ECO_UPLOADS="${ECO_UPLOADS:-/opt/eco/app/wwwroot/products}"
ECO_RESEARCH="${ECO_RESEARCH:-/opt/eco/media/research}"
ECO_BACKUP_DIR="${ECO_BACKUP_DIR:-/opt/eco/backups}"
ECO_BACKUP_KEEP_DAYS="${ECO_BACKUP_KEEP_DAYS:-30}"

log() { printf '[eco-backup] %s\n' "$*"; }
die() { log "ERROR: $*" >&2; exit 1; }

[[ -r "$ECO_DB" ]] || die "database not readable: $ECO_DB"

stamp="$(date +%Y%m%d-%H%M%S)"
work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT

mkdir -p "$ECO_BACKUP_DIR"
chmod 700 "$ECO_BACKUP_DIR"

snapshot="$work/ecoelement.db"

# Prefer the sqlite3 CLI; fall back to python's sqlite3 module (same backup API)
# so a host without the CLI still gets a consistent copy rather than none.
if command -v sqlite3 >/dev/null 2>&1; then
    sqlite3 "$ECO_DB" ".backup '$snapshot'"
    check="$(sqlite3 "$snapshot" 'PRAGMA integrity_check;')"
elif command -v python3 >/dev/null 2>&1; then
    check="$(python3 - "$ECO_DB" "$snapshot" <<'PYEOF'
import sqlite3, sys
from contextlib import closing
src, dst = sys.argv[1], sys.argv[2]
# Plain connect (not mode=ro): a WAL database needs the -shm sidecar, which a
# read-only handle may be unable to create. The backup API only reads anyway.
with closing(sqlite3.connect(src)) as source, closing(sqlite3.connect(dst)) as target:
    source.backup(target)
with closing(sqlite3.connect(dst)) as target:
    print(target.execute("PRAGMA integrity_check;").fetchone()[0])
PYEOF
)"
else
    die "neither sqlite3 nor python3 is available — install sqlite3"
fi

[[ "$check" == "ok" ]] || die "integrity_check failed on the snapshot: $check"

db_out="$ECO_BACKUP_DIR/ecoelement-$stamp.db.gz"
gzip -9 -c "$snapshot" > "$db_out"
ln -sfn "$(basename "$db_out")" "$ECO_BACKUP_DIR/latest-db.db.gz"
log "database  -> $db_out ($(du -h "$db_out" | cut -f1))"

if [[ -d "$ECO_UPLOADS" ]]; then
    up_out="$ECO_BACKUP_DIR/products-$stamp.tar.gz"
    tar -czf "$up_out" -C "$(dirname "$ECO_UPLOADS")" "$(basename "$ECO_UPLOADS")"
    ln -sfn "$(basename "$up_out")" "$ECO_BACKUP_DIR/latest-products.tar.gz"
    log "uploads   -> $up_out ($(du -h "$up_out" | cut -f1))"
else
    log "uploads   -> skipped, directory missing: $ECO_UPLOADS"
fi

if [[ -d "$ECO_RESEARCH" ]]; then
    docs_out="$ECO_BACKUP_DIR/research-$stamp.tar.gz"
    tar -czf "$docs_out" -C "$(dirname "$ECO_RESEARCH")" "$(basename "$ECO_RESEARCH")"
    ln -sfn "$(basename "$docs_out")" "$ECO_BACKUP_DIR/latest-research.tar.gz"
    log "research  -> $docs_out"
fi

# Rotate: drop dated archives older than N days; the latest-* symlinks always survive.
while IFS= read -r old; do
    rm -f -- "$old"
    log "rotated: $old"
done < <(find "$ECO_BACKUP_DIR" -maxdepth 1 -type f \
            \( -name 'ecoelement-*.db.gz' -o -name 'products-*.tar.gz' -o -name 'research-*.tar.gz' \) \
            -mtime +"$ECO_BACKUP_KEEP_DAYS")

log "done — $(find "$ECO_BACKUP_DIR" -maxdepth 1 -type f -name '*.gz' | wc -l) archives kept in $ECO_BACKUP_DIR"
