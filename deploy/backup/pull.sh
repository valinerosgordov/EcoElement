#!/usr/bin/env bash
# EcoElement — pull the latest server backup to this machine (off-site copy).
# Run from Git Bash on the operator's workstation:
#
#   bash deploy/backup/pull.sh                # -> C:/tmp/eco-backups/<date>/
#   ECO_HOST=root@1.2.3.4 bash deploy/backup/pull.sh
#
# The server keeps 30 days locally; this keeps a copy that survives the server.
set -euo pipefail

ECO_HOST="${ECO_HOST:-root@109.68.213.159}"
ECO_SSH_KEY="${ECO_SSH_KEY:-$HOME/.ssh/konda_deploy}"
ECO_BACKUP_DIR="${ECO_BACKUP_DIR:-/opt/eco/backups}"
LOCAL_ROOT="${LOCAL_ROOT:-/c/tmp/eco-backups}"

dest="$LOCAL_ROOT/$(date +%Y%m%d)"
mkdir -p "$dest"

ssh_opts=(-i "$ECO_SSH_KEY" -o BatchMode=yes -o ConnectTimeout=15)

# Resolve the symlinks server-side so the local copy carries the real dated names.
# readlink -e prints nothing when the target is missing (-f would still print the
# joined path and exit 0); the remote `|| true` keeps "file missing" distinct from
# an ssh failure, which still aborts under set -e with ssh's own message.
latest_db="$(ssh "${ssh_opts[@]}" "$ECO_HOST" "readlink -e $ECO_BACKUP_DIR/latest-db.db.gz || true")"
latest_up="$(ssh "${ssh_opts[@]}" "$ECO_HOST" "readlink -e $ECO_BACKUP_DIR/latest-products.tar.gz || true")"

[[ -n "$latest_db" ]] || { echo "no database backup on the server yet — run install.sh there first" >&2; exit 1; }

scp -q "${ssh_opts[@]}" "$ECO_HOST:$latest_db" "$dest/"
if [[ -n "$latest_up" ]]; then
    scp -q "${ssh_opts[@]}" "$ECO_HOST:$latest_up" "$dest/"
else
    echo "no uploads archive on the server (uploads dir not backed up yet) — database only" >&2
fi

echo "pulled into $dest:"
ls -la "$dest"

# Sanity: the archive must be a valid SQLite file, not an HTML error page or a stub.
if command -v python3 >/dev/null 2>&1 || command -v python >/dev/null 2>&1; then
    py="$(command -v python3 || command -v python)"
    "$py" - "$dest/$(basename "$latest_db")" <<'PYEOF'
import gzip, sqlite3, sys, tempfile, os
from contextlib import closing
path = sys.argv[1]
with gzip.open(path, "rb") as f, tempfile.NamedTemporaryFile(delete=False, suffix=".db") as tmp:
    tmp.write(f.read())
try:
    # closing(): `with connect()` only commits, it does not close — and Windows
    # refuses to unlink a file another handle still holds open.
    with closing(sqlite3.connect(tmp.name)) as db:
        ok = db.execute("PRAGMA integrity_check;").fetchone()[0]
        arts = db.execute("SELECT COUNT(*) FROM BlogArticles").fetchone()[0]
        orders = db.execute("SELECT COUNT(*) FROM Orders").fetchone()[0]
    print(f"integrity: {ok}; articles: {arts}; orders: {orders}")
    sys.exit(0 if ok == "ok" else 1)
finally:
    os.unlink(tmp.name)
PYEOF
fi
