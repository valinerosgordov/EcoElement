#!/usr/bin/env bash
# EcoElement — pull the latest server backup to this machine (off-site copy).
# Run from Git Bash on the operator's workstation:
#
#   ECO_HOST=backup@your-server bash deploy/backup/pull.sh
#   ECO_HOST=backup@your-server ECO_SSH_KEY=/path/to/key LOCAL_ROOT=/path/to/backups bash deploy/backup/pull.sh
#
# The server keeps 30 days locally; this keeps a copy that survives the server.
set -euo pipefail

: "${ECO_HOST:?Set ECO_HOST to the SSH user@host of the backup server}"
ECO_SSH_KEY="${ECO_SSH_KEY:-}"
ECO_BACKUP_DIR="${ECO_BACKUP_DIR:-/opt/eco/backups}"
LOCAL_ROOT="${LOCAL_ROOT:-$HOME/eco-backups}"

dest="$LOCAL_ROOT/$(date +%Y%m%d)"
mkdir -p "$dest"

ssh_opts=(-o BatchMode=yes -o ConnectTimeout=15)
[[ -z "$ECO_SSH_KEY" ]] || ssh_opts+=(-i "$ECO_SSH_KEY")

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
