# Foxnance website

React 19, TypeScript, Vite 8, Tailwind CSS 4 and Lucide. The homepage uses CSS motion and local media. The earlier MyFX prototype still uses GSAP and is available in development at `/demo.html`. The public frontend contains the homepage at `/`, Forex at `/markets/forex`, Precious Metals at `/markets/precious-metals` and Indices at `/markets/indices`. Vite serves these paths. Other static hosts need a fallback to `/index.html` for all instrument URLs. See vercel.json. Existing archives in delivery belong to the older prototype.

## Local work

Use Node.js 24 and npm (verified with 24.24.0 and 12.2.3). On this workstation the ignored launcher `.\npm.cmd` can be used instead of npm. No environment keys or external accounts are required.

```sh
npm ci
npm run dev -- --host 127.0.0.1
```

Open the URL printed by Vite, normally [local homepage](http://127.0.0.1:5173/). This workspace already has the prepared media. **On a fresh checkout, restore private media before starting or building.** A checkout alone cannot reproduce the visuals.

## Private media and QA tools

The quantities below are tool versions used locally. Keep utilities separate from the production bundle. Install Google Chrome locally for QA. Use this once on a fresh checkout.

```sh
npm install --prefix .tools --no-save sharp@0.35.6 playwright-core@1.66.0 @axe-core/playwright@4.14.1
```

Restore the authorized private `public/foxnance` directory or extract the supplied archive outside the served project. Pass the extracted folder and separate logo JPEG to the preparation script. Keep `Partner_v2.jpeg` and `Academy_v2.jpeg` alongside the logo or supply their directory as a third argument. In PowerShell run

```powershell
$env:NODE_PATH = (Resolve-Path .tools/node_modules).Path
node scripts/prepare-media.cjs "path/to/extracted-folder" "path/to/logo_2.jpeg"
```

The script writes local image derivatives to `public/foxnance`. It places the partnership and Academy portraits in `public/foxnance/home-v2`. The approved homepage hero JPEG belongs at `public/foxnance/home-v3/home-hero-v3.jpg`. Keep the originals outside the output directory. The built site contains client media. Keep it private.

For an authorized Vercel release, provide the required production images before running `npm run build`, and serve the resulting `dist`. The asset check verifies the homepage JPEG and other required images. After release, verify the hero JPEG and portrait sizes on the deployed URL.

## Checks

```sh
npm run lint
npm run typecheck
npm run build
npm run test:home
npm run test:financial-integrity
npm run test:forex
npm run test:metals
npm run test:indices
npm run preview -- --host 127.0.0.1
```

The public browser tests serve the built site temporarily on loopback ports 4183 through 4186, use installed Chrome, and save screenshots in `.tools/qa`. Run them after rebuilding to check navigation, layout, accessibility and homepage media. See [progress](docs/PROGRESS.md) for coverage and limitations.

The financial integrity suite uses an isolated Vite server and disposable Chrome storage. It injects read and write failures, verifies durable retries and checks that open deposit details synchronize between tabs.

[Requirements](docs/REQUIREMENTS.md) · [Design](docs/DESIGN_SYSTEM.md) · [Roadmap](docs/ROADMAP.md) · [Client delivery](docs/CLIENT_DELIVERY.md)
