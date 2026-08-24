#!/usr/bin/env bash
# EcoElement — install the nightly backup on the production host. Idempotent:
# re-running it refreshes the script/units and restarts the timer.
#
# The script needs its sibling files, so it cannot be piped through `bash -s`.
# Ship the repo's deploy/ tree next to the app first, then run it from there:
#
#   scp -i ~/.ssh/konda_deploy -r deploy root@<host>:/opt/eco/
#   ssh -i ~/.ssh/konda_deploy root@<host> 'bash /opt/eco/deploy/backup/install.sh'
#
# /opt/eco/deploy sits outside the publish output (/opt/eco/app), so a redeploy
# does not wipe it. Auto-detects the database and uploads directory under
# /opt/eco when the defaults do not match, and refuses to guess if ambiguous.
set -euo pipefail

[[ $EUID -eq 0 ]] || { echo "run as root" >&2; exit 1; }

ECO_ROOT="${ECO_ROOT:-/opt/eco}"
ECO_DB="${ECO_DB:-$ECO_ROOT/data/ecoelement.db}"
ECO_UPLOADS="${ECO_UPLOADS:-$ECO_ROOT/app/wwwroot/products}"
ECO_BACKUP_DIR="${ECO_BACKUP_DIR:-$ECO_ROOT/backups}"
ECO_BACKUP_KEEP_DAYS="${ECO_BACKUP_KEEP_DAYS:-30}"

log() { printf '[install] %s\n' "$*"; }

# Resolve the payload next to this file; ${BASH_SOURCE[0]:-.} keeps `set -u`
# quiet if someone still pipes the script, in which case the shipped tree is tried.
src_dir="${ECO_SRC_DIR:-$(cd "$(dirname "${BASH_SOURCE[0]:-.}")" && pwd)}"
[[ -f "$src_dir/eco-backup.sh" ]] || src_dir="$ECO_ROOT/deploy/backup"
[[ -f "$src_dir/eco-backup.sh" ]] || {
    echo "cannot find eco-backup.sh in $src_dir — copy the repo's deploy/ to the server first:" >&2
    echo "  scp -r deploy root@<host>:$ECO_ROOT/ && ssh root@<host> bash $ECO_ROOT/deploy/backup/install.sh" >&2
    exit 1
}

if [[ ! -f "$ECO_DB" ]]; then
    mapfile -t candidates < <(find "$ECO_ROOT" -maxdepth 3 -type f -name '*.db' -not -path "$ECO_BACKUP_DIR/*" 2>/dev/null)
    case "${#candidates[@]}" in
        1) ECO_DB="${candidates[0]}"; log "database detected at $ECO_DB" ;;
        0) echo "no SQLite database found under $ECO_ROOT — set ECO_DB=/path/to/ecoelement.db" >&2; exit 1 ;;
        *) printf '%s\n' "ambiguous: several .db files under $ECO_ROOT, set ECO_DB explicitly:" "${candidates[@]}" >&2; exit 1 ;;
    esac
fi

if [[ ! -d "$ECO_UPLOADS" ]]; then
    mapfile -t candidates < <(find "$ECO_ROOT" -maxdepth 4 -type d -path '*wwwroot/products' 2>/dev/null)
    if [[ "${#candidates[@]}" -eq 1 ]]; then
        ECO_UPLOADS="${candidates[0]}"; log "uploads detected at $ECO_UPLOADS"
    else
        log "WARNING: uploads dir not found ($ECO_UPLOADS) — only the database will be backed up until ECO_UPLOADS is set"
    fi
fi

if ! command -v sqlite3 >/dev/null 2>&1; then
    log "sqlite3 CLI missing — installing"
    apt-get update -qq </dev/null && apt-get install -y -qq sqlite3 >/dev/null </dev/null
fi

install -m 0755 "$src_dir/eco-backup.sh" /usr/local/bin/eco-backup
install -m 0755 "$src_dir/restore.sh"    /usr/local/bin/eco-restore
install -m 0644 "$src_dir/eco-backup.service" /etc/systemd/system/eco-backup.service
install -m 0644 "$src_dir/eco-backup.timer"   /etc/systemd/system/eco-backup.timer

cat > /etc/eco-backup.env <<ENV
ECO_DB=$ECO_DB
ECO_UPLOADS=$ECO_UPLOADS
ECO_BACKUP_DIR=$ECO_BACKUP_DIR
ECO_BACKUP_KEEP_DAYS=$ECO_BACKUP_KEEP_DAYS
ENV
chmod 0600 /etc/eco-backup.env

systemctl daemon-reload
systemctl enable --now eco-backup.timer

log "running the first backup now"
systemctl start eco-backup.service
journalctl -u eco-backup.service -n 12 --no-pager -o cat

echo
log "timer:"
systemctl list-timers eco-backup.timer --no-pager
echo
log "archives in $ECO_BACKUP_DIR:"
ls -la "$ECO_BACKUP_DIR"
