# deploy/ — operations for the production host

Server layout (shared host, `109.68.213.159`): app `/opt/eco/app` (a
`dotnet publish` output — it does **not** contain this folder), database
`/opt/eco/data/ecoelement.db`, service `eco-api.service` (Kestrel on
`127.0.0.1:5050`), nginx in front. Scripts accept `ECO_*` overrides if the
layout differs.

## Step 0 — ship this folder to the server

The scripts need their sibling files, so they are copied next to the app —
outside the publish dir, so a redeploy does not wipe them. Once, and again
after any change under `deploy/`:

```bash
scp -i ~/.ssh/konda_deploy -r deploy root@109.68.213.159:/opt/eco/
```

## backup/ — nightly SQLite + uploads backup

| File | Runs on | Purpose |
|---|---|---|
| `eco-backup.sh` | server | Consistent snapshot via SQLite online-backup API + `integrity_check`, gzip, `wwwroot/products` tarball, 30-day rotation, `latest-*` symlinks |
| `eco-backup.service` / `.timer` | server | systemd oneshot at 03:30 daily (`Persistent=true`) |
| `install.sh` | server | Installs the three above as `eco-backup`, auto-detects paths, runs the first backup immediately |
| `restore.sh` | server | `eco-restore <archive.db.gz> [--uploads <archive.tar.gz>]` — verifies both archives, stops API, keeps a gzip safety copy in the backup dir, swaps, starts, polls `/health`; restarts the API if any step fails |
| `pull.sh` | workstation | Copies the latest archives to `C:\tmp\eco-backups\<date>\` and verifies them — the off-site copy |

Install once (after step 0):

```bash
ssh -i ~/.ssh/konda_deploy root@109.68.213.159 'bash /opt/eco/deploy/backup/install.sh'
```

Then weekly (or before any risky change): `bash deploy/backup/pull.sh`.

Restore, e.g. after a bad edit in the admin panel:

```bash
ssh root@host 'ls -la /opt/eco/backups'                # pick the archive
ssh root@host 'eco-restore /opt/eco/backups/ecoelement-YYYYMMDD-HHMMSS.db.gz'
```

Every restore leaves `ecoelement-<stamp>-pre-restore.db.gz` in the same
directory — feed it to `eco-restore` to undo the restore itself.

## nginx/ — domain + HTTPS

Prerequisite: the client owns a domain and the A records for **both** `@`
and `www` point at the server (certbot orders one certificate for both).
Then, on the server (after step 0):

```bash
bash /opt/eco/deploy/nginx/enable-https.sh <domain> <letsencrypt-email>
```

The script renders `ecoelement.conf.template`, obtains a Let's Encrypt
certificate (certbot adds TLS, the 80→443 redirect and HSTS), refuses to
continue if another enabled vhost proxies to Kestrel without setting
`X-Forwarded-For` (the API trusts proxy headers once `Proxy:Enabled` is on),
sets `Proxy:Enabled=true` and adds `https://<domain>` to
`Cors:AllowedOrigins` in the server's `appsettings.json`, restarts the API
and polls `/health` over https. Re-runs leave the certbot-managed site file
alone. The old `http://<ip>:8080` site keeps working until removed by hand —
remove it once the client has switched, so there is one entry point.

## CI (`.github/workflows/deploy.yml`)

Still describes the **previous** host (`/opt/EcoElement`, `ecoelement.service`,
default host `72.56.250.141`) and triggers only on `main`, which is 90 commits
behind `fix/audit-p0-p1`. Production is deployed by hand from a workstation
build until the workflow is rewritten for the `/opt/eco` layout.
