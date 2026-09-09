#!/usr/bin/env bash
# EcoElement — restore the database (and optionally uploads) from a backup archive.
#
#   eco-restore /opt/eco/backups/ecoelement-20260824-033000.db.gz
#   eco-restore /opt/eco/backups/latest-db.db.gz --uploads /opt/eco/backups/latest-products.tar.gz
#
# Verifies both archives first, stops the API, keeps a gzip safety copy of the
# current database in the backup dir (so `eco-restore` can roll it back), swaps
# the file in, drops stale -wal/-shm sidecars, restores ownership and starts the
# API again. If anything fails after the stop, the API is started regardless.
set -euo pipefail

[[ $EUID -eq 0 ]] || { echo "run as root" >&2; exit 1; }
[[ -f /etc/eco-backup.env ]] && source /etc/eco-backup.env

ECO_DB="${ECO_DB:-/opt/eco/data/ecoelement.db}"
ECO_UPLOADS="${ECO_UPLOADS:-/opt/eco/app/wwwroot/products}"
ECO_BACKUP_DIR="${ECO_BACKUP_DIR:-/opt/eco/backups}"
ECO_SERVICE="${ECO_SERVICE:-eco-api}"
ECO_HEALTH_URL="${ECO_HEALTH_URL:-http://127.0.0.1:5050/health}"

usage() { echo "usage: eco-restore <ecoelement-*.db.gz> [--uploads <products-*.tar.gz>]" >&2; exit 2; }

archive="${1:-}"; [[ -n "$archive" ]] || usage
shift
uploads_archive=""
while [[ $# -gt 0 ]]; do
    case "$1" in
        --uploads) uploads_archive="${2:-}"; [[ -n "$uploads_archive" ]] || usage; shift 2 ;;
        *) usage ;;
    esac
done

log() { printf '[eco-restore] %s\n' "$*"; }
die() { log "ERROR: $*" >&2; exit 1; }

[[ -r "$archive" ]] || die "archive not readable: $archive"
[[ -z "$uploads_archive" || -r "$uploads_archive" ]] || die "uploads archive not readable: $uploads_archive"
command -v sqlite3 >/dev/null 2>&1 || die "sqlite3 is required (apt-get install sqlite3)"

work="$(mktemp -d)"
stopped=0
# One handler: always drop the temp dir, and never leave the site down because a
# step after `systemctl stop` failed (corrupt tarball, full disk, ...).
cleanup() {
    local rc=$?
    rm -rf "$work"
    if [[ $rc -ne 0 && $stopped -eq 1 ]]; then
        log "restore failed (exit $rc) — starting $ECO_SERVICE again"
        systemctl start "$ECO_SERVICE" || log "WARNING: $ECO_SERVICE is still stopped, start it by hand"
    fi
}
trap cleanup EXIT

# ── verify everything before touching the live system ──
gunzip -c "$archive" > "$work/restore.db"
check="$(sqlite3 "$work/restore.db" 'PRAGMA integrity_check;')"
[[ "$check" == "ok" ]] || die "archive failed integrity_check: $check"
log "archive verified: $(sqlite3 "$work/restore.db" 'SELECT COUNT(*) FROM BlogArticles;') articles, $(sqlite3 "$work/restore.db" 'SELECT COUNT(*) FROM Orders;') orders"

if [[ -n "$uploads_archive" ]]; then
    tar -tzf "$uploads_archive" >/dev/null || die "uploads archive is corrupt or truncated: $uploads_archive"
fi

# Preserve whoever owns the live database so the service keeps write access.
owner="$(stat -c '%U:%G' "$ECO_DB" 2>/dev/null || echo root:root)"

log "stopping $ECO_SERVICE"
systemctl stop "$ECO_SERVICE"
stopped=1

# ── safety copy of the current state ──
if [[ -f "$ECO_DB" ]]; then
    mkdir -p "$ECO_BACKUP_DIR"
    safety="$ECO_BACKUP_DIR/ecoelement-$(date +%Y%m%d-%H%M%S)-pre-restore.db.gz"
    # Backup API, not cp: after an unclean stop (OOM/SIGKILL) the last committed
    # pages live only in -wal, which is deleted below. Raw copy + sidecar only if
    # the live file is too damaged for the API to open.
    if sqlite3 "$ECO_DB" ".backup '$work/pre-restore.db'" 2>/dev/null; then
        gzip -9 -c "$work/pre-restore.db" > "$safety"
        log "current database kept at $safety — roll back with: eco-restore $safety"
    else
        safety="$ECO_DB.pre-restore-$(date +%Y%m%d-%H%M%S)"
        cp -a "$ECO_DB" "$safety"
        if [[ -f "$ECO_DB-wal" ]]; then cp -a "$ECO_DB-wal" "$safety-wal"; fi
        log "backup API could not open the live file; raw copy kept at $safety (+ -wal if present)"
    fi
fi

# ── swap ──
install -m 0640 -o "${owner%%:*}" -g "${owner##*:}" "$work/restore.db" "$ECO_DB"
rm -f "$ECO_DB-wal" "$ECO_DB-shm"
log "database restored to $ECO_DB"

if [[ -n "$uploads_archive" ]]; then
    parent="$(dirname "$ECO_UPLOADS")"
    mkdir -p "$parent"
    tar -xzf "$uploads_archive" -C "$parent"
    chown -R "$owner" "$ECO_UPLOADS"
    log "uploads restored to $ECO_UPLOADS"
fi

# ── start + health (Kestrel listens only after DbSeeder finishes — poll, not sleep) ──
log "starting $ECO_SERVICE"
systemctl start "$ECO_SERVICE"
code=000
for _ in $(seq 30); do
    systemctl is-active --quiet "$ECO_SERVICE" || die "$ECO_SERVICE did not come up — see: journalctl -u $ECO_SERVICE -n 50"
    code="$(curl -s -o /dev/null -w '%{http_code}' --max-time 5 "$ECO_HEALTH_URL" || echo 000)"
    [[ "$code" == "200" ]] && break
    sleep 1
done
[[ "$code" == "200" ]] || die "$ECO_HEALTH_URL answered $code after 30s — see: journalctl -u $ECO_SERVICE -n 50"
log "service active, $ECO_HEALTH_URL -> 200"
