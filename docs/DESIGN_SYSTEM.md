# Foxnance homepage design

Use 01_Foxnance_Homepage.png as the primary desktop reference. Reconcile its plain wordmark with the fox lockup in Figma node 15-2 and logo_2.jpeg. The mobile composition is an adaptation.

## Shared rules

- src/styles/foxnance.css scopes tokens under .fx. Canvas #000, hero #111, text #fff, secondary #b9b9bb, accent #ff253e, links #ff4256. Limit red to accents, selected words and actions. Local Arial and bundled Inter use regular and bold weights.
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
