# MyFX Markets

A standalone React and TypeScript frontend preview for a brokerage Markets page. The site uses Vite, Tailwind CSS via its Vite plugin, GSAP, Lucide React and a local variable Inter font.

## Local development

Use Node.js 24 LTS with npm. The current workspace has dependencies installed. For a fresh checkout, run the following from the project root.

```sh
npm ci
npm run dev
```

Vite prints the local URL, typically http://localhost:5173. To check and serve a production build, run the following.

```sh
npm run lint
npm run build
npm run preview
```

This Windows workspace also includes an ignored local npm launcher because the supplied Node runtime has no npm on PATH. In PowerShell, use `.\npm.cmd run dev`, `.\npm.cmd run lint` or `.\npm.cmd run build` if needed. The local launcher requires the supplied Node runtime to be on PATH. A fresh checkout only needs standard Node and npm.

## Customize the preview

- Set `VITE_BRAND_NAME=YourBrand` in `.env.local` and restart Vite. The default name and tagline live in `src/data/brand.ts`. The MyFX wordmark is in `src/components/ui/Brand.tsx` and the favicon is `src/assets/mark.svg`.
- Theme values, shared controls, motion preferences and type live in `src/styles/theme.css`.
- The typed snapshot in `src/data/markets.ts` contains 18 illustrative quotes across six categories. Their interfaces live in `src/types/markets.ts`. The ticker and instrument explorer use this same snapshot. Price changes are illustrative daily percentages.
- The original supplied fox banner and six market renders are in `src/assets`. See [artwork notes](docs/artwork.md).
- Check [Vite setup](https://vite.dev/guide/), [Tailwind integration](https://tailwindcss.com/docs/installation/using-vite) and [GSAP React cleanup](https://gsap.com/resources/React/) for development guidance.

## Walkthrough

Use Explore Markets or the Markets menu to jump to the gallery. Select a render or use the arrows, indicators, Left, Right, Home and End keys. Drag the cards with a mouse or swipe the stage on touchscreens. The selected light ring travels with its card, and the red pagination dot follows the same movement. On a desktop pointer, hover or focus the ticker to pause it. Touch and reduced-motion layouts provide manual scrolling.

Browse Instruments opens the searchable quote list. Star symbols, then pick Watchlist in the filter or Trading menu. Stars last until page reload. The selected category button opens the matching list. Login and Open Account are guest previews with no data collection, authentication, payments or execution.

## Scope

The financial data is simulated. No quotes, broker policies, investment services or regulatory status are represented as live. The short [CFD risk notice](https://api-handbook.fca.org.uk/files/sourcebook/COBS.pdf#page=876) is generic demo copy. Replace it with the broker's approved wording for the intended jurisdiction before public release.
