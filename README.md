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

`npm run check` runs the type checker, ESLint and the tests in `tests/`. The tests check internal links, the sitemap, the screenshots and the copy. Serve the generated `out/` directory with a static web server. The export does not need a Node server in production.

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
