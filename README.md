# Kozmo website

Product website and documentation for Kozmo, a desktop GUI for coding agents. Built with Next.js and exported as static files.

## Development

Requires Node.js 26+ and npm.

```sh
npm ci
npm run dev
```

The site runs at http://127.0.0.1:3000.

```sh
npm run check
npm run format:check
npm run build
```

`npm run check` runs the type checker, ESLint and the tests in `tests/`. The tests check internal links, the sitemap, the screenshots, the copy, and the account client, validation and avatars. Serve the generated `out/` directory with a static web server. The export does not need a Node server in production.

## Account pages

The site also serves the browser pages of Kozmo Cloud, the optional account service of the desktop app: sign-in and registration, password reset (`/reset-password/`, which reads the token from the URL fragment), the account overview, wallet, sessions and settings under `/account/`, model prices (`/pricing/`), Komet Studio (`/komets/`) and the desktop sign-in approval page (`/native/authorize/`). They are static, client-rendered pages that call the Cloud API on the same origin under `/api/`. The API and its rules are documented in the application repository’s `cloud/API.md`.

- `lib/account/`: the API client, validation, error copy and the shared sign-in state. The session is an HttpOnly cookie that the pages never read; nothing secret is stored in the browser.
- `components/account/`: the page components and form parts.
- `packages/ui/src/KometAvatar.tsx`: the Komet avatar shared with the desktop app, as specified in the application repository’s `docs/komet-avatars.md`.

Account pages use `privatePageMetadata` (no indexing, no referrer) and stay out of `public/sitemap.xml`; the tests check both. Without the Cloud API, for example under `npm run dev`, they say the service is not available.

### End-to-end test

```sh
npm run test:e2e
```

This builds the site, starts the real Cloud service from the application repository with `--static-dir out` on a disposable database at `http://127.0.0.1:8011` (port 8012 serves the desktop callback), and drives sign-up, sign-out, sign-in, password reset, a desktop sign-in approved and declined, promo redemption, model prices, Komet Studio, settings, export and deletion in a headless browser through Playwright. Reset emails are captured instead of sent, and the account pages get the Content-Security-Policy from `deploy/nginx.conf`. It needs Python 3.11+ and the application repository with its `node_modules` installed, found at `../kozmo-app` or `KOZMO_APP_DIR`; without it the script reports the skip and exits successfully. Screenshots go to `test-results/e2e/`.

## Production

The site is live at [kozmo.ch](https://kozmo.ch). See [VPS hosting](deploy/README.md) for the server layout, updates, rollback and the redirects from retired pages.

## Source

- `app/`: pages, metadata and global styles.
- `components/`: website components. `DocsContent.tsx` holds every documentation page; add a page there and to `public/sitemap.xml`.
- `components/ProductFigure.tsx`: the screenshot registry. Each entry names a file in `public/shots/` and its size.
- `public/`: icons, brand assets, the social image and product screenshots.
- `packages/ui/`: the logo and mascot shared with the desktop app’s Komet avatars.
- `scripts/generate-social.mjs`: regenerates `public/brand/social.png`.

## Screenshots

The images in `public/shots/` are captures of the real desktop app, rendered from the application repository’s browser test harness with mocked native services. Replace a capture at the same size so the page layout does not shift, and update its alt text and caption in `ProductFigure.tsx`.

## Content rules

Describe only what the desktop app does today. Check each claim against the application repository before publishing it, and keep the limits (no installer, platform validation, experimental features) up to date.

The desktop application lives in [kozmo-app](https://github.com/LeVraiMattokDev/kozmo-app). Both source repositories are private.

Run `npm run format` to format the sources. Kozmo is licensed under [MIT](LICENSE).
