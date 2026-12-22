# Foxnance homepage design

Use 01_Foxnance_Homepage.png as the primary desktop reference. Reconcile its plain wordmark with the fox lockup in Figma node 15-2 and logo_2.jpeg. The mobile composition is an adaptation.

## Shared rules

- The public brand palette lives in `src/styles/brand-tokens.css`. The canvas and header use `--brand-black` (#000000), primary text uses `--brand-white` (#FFFFFF), and accents use `--brand-red` (#ED1F37), the existing rotating homepage headline red. Secondary text and glossy red shades derive from these values. Update the three base values to change the UI palette site-wide. The approved logo uses its original transparency with the brand colors. Embedded artwork retains its supplied colors.
- Homepage card icons use transparent 600 × 420 WebP renders in `public/foxnance/home-icons/`. They retain the card's own glass surface without a separate image backdrop. Inner-page artwork and the partnership and Academy portraits remain unchanged. Render prompts are recorded in `docs/HOME_CARD_ARTWORK.md`.
- `src/styles/foxnance.css` scopes layout and component tokens under .fx. Limit red to accents, selected words and actions. Local Arial and bundled Inter use regular and bold weights.
- Frame up to 1240 px, gutters up to 100 px, gaps 20 px, section rhythm 57 px. Display up to 64 px, section titles 40 px, card titles 24 px and copy 20 px. Use tabular quote figures.
- home-cards.css defines market, account, platform, partnership and education treatments. Cards use 22 px corners, one-pixel edges, a restrained lower reflection and a 3 px pointer lift. Use solid red, charcoal, outlined or dark buttons with 10 px corners, 220 ms transitions and white keyboard outlines.
- home-nav.css handles navigation, drawer and footer. Navigation switches below 1120 px. Grids simplify at 1000 px and stack at 640 px. The hero stacks at 700 px. Shared theme and dialog styles provide base typography, controls and reduced motion. Native dialogs restore focus.
- Components receive typed content from src/data/homepage.ts. Keep business terms there. Keep authentication and provider connections out of the presentation layer.

## Private assets

- The separate 1024 × 576 landscape MP4 supersedes the portrait clip in the ZIP. Copy it unchanged. Keep the fox and chart on the right within the 684 × 410 hero frame. Cap the rendered width at the source width and use identical framing for the poster from the middle of the clip. Reduced motion prevents autoplay. The hero has no visible playback controls.
- The mark is a transparent derivative of logo_2.jpeg. An approved SVG is preferable when supplied. The two device images are WebP derivatives of the separate MT5 and WebTrader PNGs.
- Temporary illustration-only crops come from the supplied mockups. Markets use pages 03–08. Mini account emblems use 01. Tools use 16, the indices graphic and 02. Replace these with standalone masters when available. Never render a whole page image.
- Use the separate Partner.jpeg and Academy.jpeg fox portraits in place of the initial rings and books. Fit the portraits with soft masks and face Academy toward its copy on desktop. Keep the About banner text-only.

## Forex

Use the shared header, footer, Section headings and glossy panel treatment. The desktop Forex hero uses a lossless 586 × 370 WebP crop of the coin artwork from page 03. Run the private media preparation step to regenerate it. The chart uses fixed relative OHLC values from src/data/forex.ts and responsive SVG. Keep the chart static and explicitly illustrative.

## Responsive checks for public pages

- Use the shared fluid wrapper with a 1240px cap. Size art proportionally and reserve the intrinsic aspect ratio. Let content grow, allow translated labels to wrap and prefer logical spacing. Keep text outside images. Fix overflow at the element, never by hiding it on the page.
- Check 320–2560 CSS px, both sides of breakpoints and both orientations. At 1120px the full navigation must fit. Below that width keep mobile controls at least 44px tall and the menu target 44px square. Check text enlargement separately from browser zoom at 125%, 150% and 200%.
- Check keyboard focus, Escape, touch, reduced motion and accessible names. Inspect SVG, glossy borders and art at DPR 1, 2 and 3. Record actual browser engines and distinguish emulation from physical iOS and Android checks.
