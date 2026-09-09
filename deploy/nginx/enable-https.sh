#!/usr/bin/env bash
# EcoElement — put the site on a domain with HTTPS. Run on the server as root
# AFTER the A records for BOTH <domain> and www.<domain> point at this host
# (certbot orders one certificate for both names and validates over :80).
#
#   scp -i ~/.ssh/konda_deploy -r deploy root@<host>:/opt/eco/      # once, from the workstation
#   bash /opt/eco/deploy/nginx/enable-https.sh <domain> <letsencrypt-email>
#
# What it does, in order:
#   1. renders ecoelement.conf.template into sites-available and enables it
#      (a file certbot has already edited is left untouched, so re-runs keep TLS)
#   2. opens 80/443 in ufw if ufw is active
#   3. obtains a Let's Encrypt certificate; certbot adds TLS, the 80->443 redirect and HSTS
#   4. refuses to trust proxy headers while another vhost forwards to Kestrel without
#      setting X-Forwarded-For (that would let clients spoof their IP for rate limits)
#   5. switches the API config: Proxy:Enabled=true, adds https://DOMAIN to Cors:AllowedOrigins
#   6. restarts eco-api and polls the site over https until it answers
# Re-runnable: every step is idempotent.
set -euo pipefail

[[ $EUID -eq 0 ]] || { echo "run as root" >&2; exit 1; }

domain="${1:-}"; email="${2:-}"
[[ -n "$domain" && -n "$email" ]] || { echo "usage: enable-https.sh <domain> <letsencrypt-email>" >&2; exit 2; }
domain="${domain#www.}"   # accept "www.x.ru" without producing www.www.x.ru
[[ "$domain" =~ ^[a-z0-9.-]+\.[a-z]{2,}$ ]] || { echo "domain looks wrong: $domain (use punycode for IDN)" >&2; exit 2; }

ECO_ROOT="${ECO_ROOT:-/opt/eco}"
ECO_APP="${ECO_APP:-$ECO_ROOT/app}"
ECO_SERVICE="${ECO_SERVICE:-eco-api}"
APPSETTINGS="${APPSETTINGS:-$ECO_APP/appsettings.json}"
template="${ECO_NGINX_TEMPLATE:-$(cd "$(dirname "${BASH_SOURCE[0]:-.}")" && pwd)/ecoelement.conf.template}"
[[ -f "$template" ]] || template="$ECO_ROOT/deploy/nginx/ecoelement.conf.template"
site="/etc/nginx/sites-available/ecoelement-$domain"

log() { printf '[https] %s\n' "$*"; }
die() { log "ERROR: $*" >&2; exit 1; }

[[ -f "$template" ]] || die "template not found: $template — scp -r deploy root@<host>:$ECO_ROOT/ first"
[[ -f "$APPSETTINGS" ]] || die "appsettings not found: $APPSETTINGS (set APPSETTINGS=...)"
command -v nginx >/dev/null 2>&1 || die "nginx is not installed"
command -v python3 >/dev/null 2>&1 || die "python3 is required to edit appsettings.json"

# 0. DNS sanity — certbot orders BOTH names; an NXDOMAIN on either fails the whole order.
host_ip="$(curl -s --max-time 10 https://api.ipify.org || curl -s --max-time 10 https://ifconfig.me || true)"
for name in "$domain" "www.$domain"; do
    dns_ip="$(getent ahostsv4 "$name" | awk 'NR==1{print $1}' || true)"
    [[ -n "$dns_ip" ]] || die "$name does not resolve — add an A (or CNAME) record for it; certbot needs both $domain and www.$domain"
    if [[ -n "$host_ip" && "$host_ip" != "$dns_ip" ]]; then
        die "$name resolves to $dns_ip but this host is $host_ip — fix the A record first"
    fi
done

# 1. nginx site — never clobber a file certbot has already edited (443 block, cert paths, redirect)
if [[ -f "$site" ]] && grep -q 'managed by Certbot' "$site"; then
    log "nginx site already TLS-enabled by certbot, leaving it untouched: $site"
else
    sed "s/__DOMAIN__/$domain/g" "$template" > "$site"
fi
ln -sfn "$site" "/etc/nginx/sites-enabled/ecoelement-$domain"
nginx -t
systemctl reload nginx
log "nginx site enabled: $site"

# 2. firewall
if command -v ufw >/dev/null 2>&1 && ufw status | grep -q '^Status: active'; then
    ufw allow 80/tcp >/dev/null
    ufw allow 443/tcp >/dev/null
    log "ufw: 80/443 open"
fi

# 3. certificate (certbot rewrites the site file: listen 443 ssl + redirect + HSTS)
if ! command -v certbot >/dev/null 2>&1; then
    log "installing certbot"
    apt-get update -qq </dev/null && apt-get install -y -qq certbot python3-certbot-nginx >/dev/null </dev/null
fi
certbot --nginx --non-interactive --agree-tos --redirect --hsts \
    -m "$email" -d "$domain" -d "www.$domain"
nginx -t && systemctl reload nginx
log "certificate issued; auto-renewal via certbot.timer: $(systemctl is-enabled certbot.timer 2>/dev/null || echo 'not found — check certbot renew')"

# 4. Proxy:Enabled makes the API trust X-Forwarded-* from anything reaching
#    127.0.0.1:5050. Every other vhost that proxies to Kestrel must therefore
#    overwrite X-Forwarded-For, or clients on it could pick their own rate-limit
#    partition and forge IPs in logs.
for other in /etc/nginx/sites-enabled/*; do
    [[ -e "$other" ]] || continue
    [[ "$(readlink -f "$other")" == "$(readlink -f "$site")" ]] && continue
    grep -qE 'proxy_pass\s+http://(127\.0\.0\.1|localhost|eco_api)(:5050)?[/;]' "$other" || continue
    grep -qE 'proxy_set_header\s+X-Forwarded-For\s+\$(proxy_add_x_forwarded_for|remote_addr)' "$other" \
        || die "$other proxies to the API but does not set X-Forwarded-For — add 'proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;' and 'proxy_set_header X-Forwarded-Proto \$scheme;' to it (or remove the site), then re-run"
done

# 5. API config: trust the proxy, allow the new origin. JSON edited in place,
#    keys that are not touched stay as they are (secrets included).
python3 - "$APPSETTINGS" "$domain" <<'PYEOF'
import json, sys
path, domain = sys.argv[1], sys.argv[2]
with open(path, encoding="utf-8-sig") as f:
    cfg = json.load(f)
cfg.setdefault("Proxy", {})["Enabled"] = True
origins = cfg.setdefault("Cors", {}).setdefault("AllowedOrigins", [])
for origin in (f"https://{domain}", f"https://www.{domain}"):
    if origin not in origins:
        origins.append(origin)
with open(path, "w", encoding="utf-8") as f:
    json.dump(cfg, f, ensure_ascii=False, indent=2)
    f.write("\n")
print(f"[https] appsettings: Proxy.Enabled=true, Cors.AllowedOrigins={origins}")
PYEOF

# 6. restart + smoke — Kestrel listens only after DbSeeder finishes: poll, not sleep
systemctl restart "$ECO_SERVICE"
code=000
for _ in $(seq 30); do
    systemctl is-active --quiet "$ECO_SERVICE" || die "$ECO_SERVICE failed to start — journalctl -u $ECO_SERVICE -n 50"
    code="$(curl -s -o /dev/null -w '%{http_code}' --max-time 5 "https://$domain/health" || echo 000)"
    [[ "$code" == "200" ]] && break
    sleep 1
done
[[ "$code" == "200" ]] || die "https://$domain/health answered $code after 30s — journalctl -u $ECO_SERVICE -n 50"
log "OK — https://$domain is live (TLS + redirect + HSTS)"
log "next: point CI (DEPLOY_HOST) at this host, and tell the client the old http://<ip>:8080 link is replaced"
