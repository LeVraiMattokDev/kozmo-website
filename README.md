# Kozmo website

Product website, documentation, and interactive demo for Kozmo. Built with Next.js and exported as static files.

## Development

Requires Node.js 26+ and npm.

```sh
npm ci
npm run dev
```

The site runs at http://127.0.0.1:3000.

```sh
npm run check
npm run build
```

Serve the generated `out/` directory with a static web server. The export does not need a Node server in production.

## Production

The site is live at [kozmo.ch](https://kozmo.ch). See [VPS hosting](deploy/README.md) for the server layout, updates, and rollback.

## Source

- `app/`: pages, metadata, and global styles.
- `components/`: website components and documentation content.
- `public/`: icons, brand assets, and product images.
- `packages/demo/`: browser workspace used by `/demo/`.
- `packages/ui/`, `packages/design-tokens/`: shared components and visual tokens.
- `packages/api-client/`, `packages/types/`: demo data, API client, and contracts.

The demo uses scripted responses and browser storage. It does not run models or commands. Its workspace code is kept in this repository so the site can build independently of the desktop app.

The native application and Core live in [kozmo-app](https://github.com/LeVraiMattokDev/kozmo-app). Both source repositories are private.

Run `npm run format` to format the sources. Kozmo is licensed under [MIT](LICENSE).
