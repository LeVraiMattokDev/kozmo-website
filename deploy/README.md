# VPS hosting

The production site is https://kozmo.ch on VPS1. https://www.kozmo.ch serves the same site.

The host Nginx serves the static export on `172.17.0.1:8082` using [nginx.conf](nginx.conf). Nginx Proxy Manager forwards the two domains to that address. It owns the Let's Encrypt certificate and its renewal; HTTP redirects to HTTPS. Cloudflare proxies the public DNS records.

## Files on the server

- `/srv/sites/kozmo/releases/`: one directory per static export.
- `/srv/sites/kozmo/current`: symlink to the active release.
- `/etc/nginx/sites-available/kozmo.conf`: static server configuration.
- `/etc/nginx/sites-enabled/kozmo.conf`: enabled configuration symlink.

Only the contents of `out/` are deployed. Source code, dependencies, and Git metadata stay outside the web root.

## Update

Run `npm ci`, `npm run check`, and `npm run build` in this repository. Transfer `out/` into a new release directory, then atomically replace `current` with a symlink to that directory. Leave earlier releases in place until the new version has been checked.

Check the homepage, `/docs/`, `/download/`, a redirect such as `/demo/`, JS/CSS assets, HTTP redirection, and an unknown URL. HTML uses `Cache-Control: no-cache`; hashed Next.js assets are cached for one year.

For rollback, point `current` at the previous release. An Nginx reload is needed only when changing its configuration; run `nginx -t` first. VPS configuration changes should preserve the other Nginx Proxy Manager hosts.

## Kozmo Cloud on the same origin

The account pages call `/api/` on kozmo.ch. [nginx.conf](nginx.conf) proxies it to the Cloud service on `127.0.0.1:8000` and gives the account pages a strict Content-Security-Policy, `X-Frame-Options: DENY` and `Referrer-Policy: no-referrer`. Before enabling it:

- Run the service from the application repository as described in its `cloud/README.md`: `python3 -m cloud --db /var/lib/kozmo/cloud.db serve --origin https://kozmo.ch --port 8000 --trust-proxy`, as a dedicated user, with the database outside the web root.
- The service accepts only the host and origin `https://kozmo.ch`. Redirect `www.kozmo.ch` to `https://kozmo.ch` in Nginx Proxy Manager, or sign-in from the www host fails.
- Make sure Nginx Proxy Manager and Cloudflare pass the `Host`, `Origin`, `Cookie` and `Set-Cookie` headers unchanged and do not cache `/api/`.
- `--trust-proxy` makes the service rate-limit by `X-Real-IP`. Behind Nginx Proxy Manager and Cloudflare, `$remote_addr` is the proxy, so every visitor would share one limit. Enable the real IP module for the proxy network and Cloudflare's ranges (`set_real_ip_from`, `real_ip_header CF-Connecting-IP` or `X-Forwarded-For`, `real_ip_recursive on`) so `$remote_addr` is the visitor.
- For password reset emails, set `KOZMO_SMTP_HOST` and `KOZMO_SMTP_FROM` (and the optional settings in `cloud/README.md`). Links point to `https://kozmo.ch/reset-password#token=…`.
- Paid models also need `OPENROUTER_API_KEY` and `KOZMO_CHAT_FINGERPRINT_KEY`; models, rates and promo codes are set in the operator console at `/admin/`.

The console under `/admin/` gets the same headers as the account pages plus `Cache-Control: no-store` and `X-Robots-Tag: noindex`, so a browser never keeps a copy of a console page.

## Operator accounts

The console works only for accounts with the `admin` role, and only from a browser session. To make one:

1. Register the account on https://kozmo.ch/register/ and copy its account ID from the export in **Settings** (`profile.id`).
2. On the server, as the service user, run `python3 -m cloud --db /var/lib/kozmo/cloud.db grant-admin --account-id <account ID> <email>`. The ID and email must match one active account. The grant is recorded in the access log with no actor.
3. Sign in again; the header shows **Admin**.

Further administrators can be promoted from **Users** in the console. The service always keeps at least one active administrator.

Check after a deploy: `/api/me` answers `401` with JSON, `/login/` and `/native/authorize/` carry the Content-Security-Policy header, and a desktop app can sign in with **Sign in with browser**.
