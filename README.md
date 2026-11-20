# Kozmo website

Product website and documentation for Kozmo, a desktop app for a small team of AI bots, each with its own computer. Built with Next.js and exported as static files.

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

`npm run check` runs the type checker, ESLint and the tests in `tests/`. The tests check internal links, the sitemap, the screenshots, the redirects from retired addresses in `deploy/nginx.conf`, and that the copy does not describe earlier versions of Kozmo. Serve the generated `out/` directory with a static web server. The export does not need a Node server in production.

## Production

The site is live at [kozmo.ch](https://kozmo.ch). See [VPS hosting](deploy/README.md) for the server layout, updates, rollback and the redirects from retired pages.

## Source

- `app/`: pages, metadata and global styles (`editorial.css` holds the page styles).
- `components/`: website components. `DocsContent.tsx` holds every documentation page; add a page there and to `public/sitemap.xml`.
- `components/ProductFigure.tsx`: the screenshot registry. Each entry names a file in `public/shots/`, its size and its pixel density.
- `components/BotTeam.tsx`: the four bots drawn on the home page.
- `public/`: icons, brand assets, the social image and product screenshots.
- `packages/ui/`: the logo, the mascot and `BotAvatar`, which draws bots with the same shapes, faces, colours and extras as the desktop app (`src/renderer/ui/bots/avatarArt.ts` in the application repository).
- `scripts/generate-social.mjs`: regenerates `public/brand/social.png`.

## Screenshots

The images in `public/shots/` are captures of the desktop app. All but one show the app’s interface on its scripted in-browser data (`npm run dev:ui` in the application repository), at 1440 × 900 with twice the pixel density, in the dark theme, saved as WebP. `opencode-real.webp` is a capture of the real app running OpenCode’s free model in an isolated container, at 1280 × 820. Replace a capture at the same size so the page layout does not shift, and update its alt text and caption in `ProductFigure.tsx`.

## Content rules

Describe only what the desktop app does today. Check each claim against the application repository (`README.md`, `docs/user-guide.md`, `docs/install.md`, `docs/providers.md`, `docs/ARCHITECTURE.md`) before publishing it, and keep the limits up to date: no published or signed installer, Linux as the only platform tested for real, subscription sign-ins tested only up to the step that needs a real account, and what isolation does not protect.

The desktop application lives in [kozmo-app](https://github.com/LeVraiMattokDev/kozmo-app). Both source repositories are private.

Run `npm run format` to format the sources. Kozmo is licensed under [MIT](LICENSE).
