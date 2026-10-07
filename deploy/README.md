# deploy/ — operations for the production host

Production host: `129.101.113.21`, Ubuntu 26.04. App `/opt/eco/app` (a
`dotnet publish` output — it does **not** contain this folder), database
`/opt/eco/data/ecoelement.db`, service `eco-api.service` (Kestrel on
`127.0.0.1:5050`), nginx in front. Scripts accept `ECO_*` overrides if the
layout differs.

Public URL: `https://eco-element10.ru`; nginx terminates HTTPS and forwards
requests to the loopback listener. The service environment sets
`ConnectionStrings__Default` to the database above; this overrides the
connection string or fallback in `appsettings.json`.

See [PAYMENTS.md](PAYMENTS.md) for YooKassa receipt settings, guest order
access, retry handling and the September 2026 release checklist.

## Step 0 — ship this folder to the server

The scripts need their sibling files, so they are copied next to the app —
outside the publish dir, so a redeploy does not wipe them. Once, and again
after any change under `deploy/`:

```bash
scp -r deploy "${ECO_HOST:?Set ECO_HOST to SSH user@host}:/opt/eco/"
```

## backup/ — nightly SQLite + uploads backup

| File | Runs on | Purpose |
|---|---|---|
| `eco-backup.sh` | server | Consistent snapshot via SQLite online-backup API + `integrity_check`, gzip, `wwwroot/products` tarball, 30-day rotation, `latest-*` symlinks |
| `eco-backup.service` / `.timer` | server | systemd oneshot at 03:30 daily (`Persistent=true`) |
| `install.sh` | server | Installs the three above as `eco-backup`, auto-detects paths, runs the first backup immediately |
| `restore.sh` | server | `eco-restore <archive.db.gz> [--uploads <archive.tar.gz>]` — verifies both archives, stops API, keeps a gzip safety copy in the backup dir, swaps, starts, polls `/health`; restarts the API if any step fails |
| `pull.sh` | workstation | Copies the latest archives to `$HOME/eco-backups/<date>/` (or `LOCAL_ROOT`) and verifies them — the off-site copy |

Install once (after step 0):

```bash
ssh "${ECO_HOST:?Set ECO_HOST to SSH user@host}" 'sudo bash /opt/eco/deploy/backup/install.sh'
```

Then weekly (or before any risky change): `ECO_HOST=backup@your-server bash deploy/backup/pull.sh`.
Use an account allowed to read the backup archives. SSH uses its normal agent/config;
set `ECO_SSH_KEY` to an explicit private-key path if needed, and `LOCAL_ROOT` to
change the local backup directory. Keep private keys outside the repository.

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
alone. After a server migration, verify the public DNS records and remove
obsolete virtual hosts. Keep the application listener on loopback.

## CI (`.github/workflows/deploy.yml`)

Runs on pushes to `main` or manual dispatch. GitHub builds and tests the
backend, builds the SPA, and uploads `api.tgz` / `wwwroot.tgz` to
`/opt/eco/incoming`. Deployments are queued to avoid overlapping swaps.

Set repository variables `DEPLOY_HOST` and `DEPLOY_USER`, and the secret
`SSH_PRIVATE_KEY`, for the intended server. The deploy job is skipped unless
both variables are set, so a fresh repository does not deploy automatically.
Only one repository should deploy to a given server: queues do not coordinate
deployments across repositories. See [rollback instructions](../ops/ROLLBACK.md).

For this production installation, `DEPLOY_HOST` must be `129.101.113.21`.
Use the provisioned deployment account for `DEPLOY_USER`; root access used
for initial server setup does not define the CI account. Disable deployment
from the previous repository before enabling it in the customer's repository.

The server creates a database backup, prepares `/opt/eco/app.new`, preserves
production `appsettings.json` and existing `wwwroot` content, overlays the
new frontend, and swaps `app` / `app.prev` while restarting `eco-api`.
The workflow replaces `wwwroot/assets` wholesale. A failed service or
`/health` check triggers rollback to `app.prev`.

## CDEK shipments

The checkout supports warehouse-to-door (mode 3), warehouse-to-pickup-point
(mode 4), and warehouse-to-postamat (mode 7). The server verifies the tariff,
destination and current price before saving an order. Delivery is prepaid
with the goods on the website; the CDEK request collects nothing from the
recipient. Each order uses one 1000 g, 10 × 10 × 10 cm parcel, regardless of
item count (the merchant's temporary rule).

The origin is **MSK600**, Moscow, Fortunatovskaya 33/44 (city code 44).
`Cdek:Sender` in `src/EcoElement.Api/appsettings.Example.json` contains the
confirmed company details. The example contains no API credentials.

Automatic registration is off unless `Cdek:ShipmentEnabled=true` is set in
the production configuration. Before enabling, verify `Cdek:ClientId`,
`Cdek:ClientSecret`, `Cdek:ShipmentPoint`, `Cdek:OriginCityCode` and
`Cdek:Sender` in `/opt/eco/app/appsettings.json`, then restart `eco-api`.
Deployment preserves that file, so changing the example does not configure
production. Setting the flag to false and restarting pauses the worker;
it does not cancel shipments already registered in CDEK.

The worker polls every 30 seconds and submits only orders with a saved CDEK
delivery selection and a confirmed successful payment. Existing orders
without `OrderDeliveries` records are not backfilled or sent. New eligible
orders paid while the worker is disabled will be processed when enabled.

The request is saved before submission. After a timeout or restart, the
worker searches by UUID or store number `eco-<orderId>` instead of submitting
again. A CDEK 202 response means acceptance for processing; registration
is confirmed separately. After 12 unsuccessful checks, the order needs
manual review in the CDEK account. Do not blindly submit it again.

The customer account and admin orders show the recipient, delivery mode,
address, registration status and tracking number. Diagnostic messages are
visible to admins only. Cancelling an order on the website does not cancel
the CDEK shipment; staff must cancel it separately in CDEK when needed.

Release verification covered mocked submission/reconciliation, SQLite
bootstrap on an existing database, payment receipt totals and checkout
state. Production API authentication, the origin point and tariff quotes
were checked without creating a shipment. Confirm the first genuine paid
order in the admin panel and CDEK account after activation.

## Runtime updates and verification

Restart `eco-api` after updating the system .NET runtime. A running process
can still reference runtime files that the package upgrade removed: the
10.0.11 → 10.0.12 update left `/health` healthy while `/api/auth/me` failed
to load `Microsoft.Extensions.Identity.Core`. Restarting the service loaded
the installed runtime and restored profile requests.

After a runtime update or deployment, check `/health`, sign in, reload the
page, and confirm `/api/auth/me` and the admin dashboard succeed. A healthy
database check alone does not verify authentication or lazy-loaded runtime
assemblies.

## Imported doctor videos

The seven original MP4 files are stored in `/opt/eco/media/doctors`, outside
`app`, `wwwroot`, and the release archives. `Media__Path=/opt/eco/media` in
`eco-api.service.d/media.conf` makes the API serve this directory at `/media`.
The SPA uses `/media/doctors/<filename>.mp4`; playback no longer depends on
the source website. Static-file middleware supports byte ranges for seeking.

Keep `/opt/eco/media` when deploying or rolling back. Neither the regular
release swap nor the frontend build should copy these large files.
`doctors/manifest.json` records original URLs, byte sizes and SHA256 hashes.
The local `.media/doctors` directory is gitignored and may contain partial
downloads; it is not a complete verified backup. These binaries must not be
added to Git or `client/public`.
The nightly database/products backup does not include these immutable videos.
When copying them to another server, copy the complete media directory and
check its files against the manifest before switching the site.

For local playback, start the API with the absolute path to the local copy:

```powershell
$mediaPath = Join-Path (Get-Location) '.media'
dotnet run --project src/EcoElement.Api -- "--Media:Path=$mediaPath"
```

Vite proxies `/media` to the API, just like `/api`. In a co-hosted build the
API serves both the SPA and these media URLs directly.

## Reviews and doctor materials (2026-09-12)

- `/reviews`: seven product groups from the original site, with photo reviews
  first inside each group. Product pages use the same approved reviews; both
  sorbent volumes share reviews. The legacy R-Gel group remains available even
  though R-Gel is absent from the current catalog.
- Admin → **Отзывы** → **Продукты** assigns one or several groups to a review.
  New visitor reviews stay unpublished until approved.
- Admin → **Для врачей** → **Видео** → **Редактировать** changes video titles
  and publication status. Titles were checked against opening video slides.
- Admin → **Для врачей** → **Исследования** / **Патенты** adds materials and
  uploads PDF/PPT/PPTX files (20 MiB maximum). Upload the file, then save the
  material. Documents are in `/opt/eco/media/research`; their database records
  are ordinary doctor-category blog articles.
- Eight studies and two patents were copied from the old site. Migration
  manifests are embedded resources. Import markers preserve later admin edits,
  removals and unpublishing across restarts.
- `download-doctor-documents.py <manifest.json> <target-directory>` downloads
  and validates the PDFs and writes a SHA256 manifest. The original document
  manifest is `src/EcoElement.Infrastructure/Persistence/Data/imported-doctor-materials.json`.
- Nightly backups now include `research-*.tar.gz` and `latest-research.tar.gz`.
  Restore documents separately to the media root, preserving the current copy
  before replacement. Immutable video originals remain outside this rotation.
- nginx permits 21 MiB requests to accommodate the 20 MiB file plus multipart
  framing. `Proxy__Enabled=true` uses nginx's client address for API limits;
  forwarded headers are trusted only from the default loopback proxy list.
  Static files and video ranges do not consume API quotas or API timeouts.
