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

Check the homepage, `/docs/`, `/download/`, a redirect such as `/demo/` or `/login/`, JS/CSS assets, HTTP redirection, and an unknown URL. HTML uses `Cache-Control: no-cache`; hashed Next.js assets are cached for one year.

For rollback, point `current` at the previous release. An Nginx reload is needed only when changing its configuration; run `nginx -t` first. VPS configuration changes should preserve the other Nginx Proxy Manager hosts.

## Retired pages

The site used to serve account pages, model prices, an avatar studio and an operator console, backed by an account service proxied under `/api/`. That service and those pages no longer exist. [nginx.conf](nginx.conf) sends each of their addresses, and the documentation pages of earlier versions, to the closest current page with a 301, and answers `/api/` with `410 Gone`. Nothing on the server needs to run besides Nginx; if the old service is still running on `127.0.0.1:8000`, stop it and remove its user and database.
