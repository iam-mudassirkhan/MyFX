# Foxnance progress

## Super Admin · Phase 4.2.2A

- Added the read only Users & Clients directory and client details, including
  search, filters, sorting, pagination and lazy sections.
- The registered demo client reads the existing workspace, account,
  verification, history, withdrawal and partner services. Twenty four
  additional entries contain simulated directory metadata only.
- Directory permission checks restrict reads to Super Admin. Profile changes
  synchronize across same-origin tabs through existing revision events.
- Local verification results and limitations are recorded in
  [Super Admin](SUPER_ADMIN.md). Administrative changes and backend integration
  remain outside this milestone.

## About Us globe

- Replaced the About Us hero artwork with a locally rendered rotating dotted sphere and restrained red glow. Other company heroes retain their existing artwork.
- The canvas pauses outside the viewport and respects reduced-motion preferences. Production build, homepage checks and company checks in Chrome, Edge, Firefox and WebKit passed locally.

## Account entry flow

- Homepage and comparison cards offer Get started with the selected account name, alongside account details. Account entry opens the themed login dialog first, with a Sign up option for new users. Sign-up and login dialogs can switch between each other.
- Login requires a same-origin server endpoint configured through `VITE_LOGIN_PATH` returning `{"status":"authenticated"}` and establishing the session. Without it, the dialog explains that login is unavailable and collects no credentials. Account selection is displayed locally and is not submitted to the signup service.

## Trading tools and economic calendar

- Added interactive forex profit/loss, margin, pip-value and position-size estimates with input validation, manual currency conversion and reset controls.
- Added calendar date, currency, impact and time-zone filters. The default calendar uses labelled demo events. A configurable same-origin provider endpoint supports loading, stale data and retry states.
- Live Forex Factory data remains disconnected pending written commercial permission and a server-side provider integration. Setup and assumptions are documented in [ECONOMIC_CALENDAR.md](ECONOMIC_CALENDAR.md).
- Lint, TypeScript, production build and 81-file asset validation passed. Calculator and mocked provider tests passed, including stale and failed responses. Tools checks passed in Chrome, Edge, Firefox and WebKit, with homepage regression checks passing.

## Academy course and demo assessment

- Added six chapters with two lesson pages each, accessible course navigation and explicit lesson completion. The existing Trading basics topic guide remains available.
- The final quiz at `/academy/quiz` unlocks after all 12 lessons are marked complete. The six-question demo awards one mark per correct answer, requires five marks to pass and displays 100 demo credits on passing. Retakes do not award additional credits.
- Progress, the latest score and the demo credit flag are stored in the current browser. They can be edited or cleared locally and have no cash value. A future backend must authenticate users, verify completion and answers, and issue any real credit idempotently.
- Academy signup opens the existing account dialog. Login uses the existing preview until authentication is connected.
- Added static production route entries, Vercel rewrites and a dedicated `test:academy-course` browser check.
- Lint, TypeScript, production build and validation of 81 media files passed. The course flow passed in Chrome, Edge, Firefox and WebKit. Homepage and existing Academy regression tests passed.
- Automated accessibility checks reported no violations in the tested Academy and lesson views. Responsive lesson widths from 320px to 1440px were checked. Local screenshots are in `.tools/qa/academy-lesson-390.png` and `.tools/qa/academy-lesson-1440.png`.

## Homepage hero image

- Replaced the autoplay hero with the client’s 1600 × 900 JPEG. The production copy retains the original bytes and is approximately 190 KB.
- The homepage preloads the image. Previous homepage videos and their posters have been removed from public assets and build requirements. If the image fails, the hero text and actions remain available.

## Academy trading basics

- Connected the Academy Trading basics card to `/academy/trading-basics`.
- Added a responsive topic guide covering markets, positions, spreads, trade size, order types, leverage, overnight financing and risk. Examples are illustrative and do not describe Foxnance account terms.
- Reused the shared instrument hero, glass panels, Academy artwork, header and footer. Added direct-load support and Academy navigation tests.
- Lint, TypeScript, production build, 84-file asset validation and homepage regression checks passed. Academy navigation, back/forward and reload checks passed in Chrome, Edge, Firefox and WebKit. Responsive and automated accessibility checks passed for Trading basics.
- Reused the transparent Academy books icon in the Trading basics hero. The topic guide highlights the section being read with the navigation dropdown's active styling and becomes a sticky dropdown on smaller screens. Scroll and dropdown interactions passed the Academy browser checks.

## Account signup dialog

- The shared Open Account button opens a responsive signup dialog with personal, contact and country details, international phone validation, and an optional email-code verification flow.
- Added a Google sign-up entry and text-only form section headings. The email and Google service paths remain unconfigured until the server integration is ready. See `docs/SIGNUP.md`.
- Lint, TypeScript, production build and 84-file asset validation passed. Production signup checks passed in Chrome, Edge, Firefox and WebKit, including responsive layouts, touch, focus and automated accessibility checks. Screenshots are in `.tools/qa/signup/`.
- The homepage regression and mocked email verification and Google entry checks passed. Real account creation and email delivery require the server integration.

## Platform artwork

- MetaTrader 5 and WebTrader heroes and experience cards now reuse the transparent homepage 3D WebPs. The original scene assets remain untouched.
- The platform images render without scene masks or colour filters. Production asset validation continues to check their alpha channel.

## Company pages

- Added About us, Contact, Help center and Legal documents under `/company/`, connected through the Company dropdown, footer and homepage About link.
- Shared the instrument hero and glass card styles. Added 15 transparent 3D WebP renders for company heroes and cards. Prompts and source details are in `docs/COMPANY_ARTWORK.md`.
- Contact fields validate locally. Delivery remains unconnected until the client supplies an approved contact integration. Legal documents remain pending client approval.
- Lint, TypeScript, production build, 77-file asset validation, homepage and Tools regressions passed. Company navigation, direct loads, responsive layouts, keyboard interaction, card motion and automated accessibility checks passed in Chrome, Edge, Firefox and WebKit. Local screenshots are in `.tools/qa/company/`.

## Tools and resources

- Added `/tools`, `/tools/economic-calendar` and `/tools/market-news-and-analysis` using the shared header, footer, glass cards and pointer motion.
- Added transparent, optimized 3D WebPs in `public/foxnance/tool-art/`. Existing homepage market artwork is reused for the insight cards. Generation prompts are recorded in `docs/TOOL_ARTWORK.md`.
- Calendar and news remain clearly marked as pending provider integration. Calculator and chart cards open informational previews until specifications and integrations are available.
- Lint, TypeScript, production build, 62-file asset validation, homepage regression and Tools checks passed. Tools navigation, responsive layouts and accessibility were checked in Chrome, Edge, Firefox and WebKit. Desktop, tablet and mobile screenshots were reviewed locally.

## Homepage TradingView prices

- The visible ticker advances every 4.5 seconds in one direction. A brief fade returns it to the first quote at the end of each cycle. The pause/resume button was removed. Phone quotes are centered, and sliding pauses during interaction, off screen or when reduced motion is enabled.
- Local production Chrome checks confirmed actual TradingView sliding at 390px and 1440px. The widget's internal scroll structure is used for alignment, so a TradingView markup change may require an update. Lint, typecheck, build, ticker and homepage tests passed.

- Replaced the illustrative homepage quote strip with TradingView's official dark ticker widget. Symbols are configured in `src/data/tradingView.ts`.
- The widget loads only on the homepage and shows an unavailable message if its script fails. TradingView may delay data depending on the instrument and exchange.
- Local Chrome checks at 390, 768 and 1440 px showed the widget receiving quote updates and no failed requests. The widget paginates symbols to fit the available width. Lint, typecheck, build, homepage and ticker tests passed.
- TradingView supplies the widget and controls data availability. Live production verification and deployment remain with the owner.
- The ticker uses its two-line layout. TradingView attribution sits below the glossy surface and remains visible and clickable.
- The revised layout displayed live quotes in desktop Chrome. Tablet and mobile layout checks passed, but TradingView's WebSocket timed out during the live-data checks in this environment.

## Transparent homepage card artwork

- Added 14 generated, transparent 3D WebP icons for market, account, platform and tool cards. The original inner-page assets and feature portraits remain unchanged.
- Production asset validation, lint, typecheck, build, homepage and theme tests passed. Desktop, tablet and mobile layouts were checked in Chrome.

## Brand palette unification

- Centralized black, white and the existing homepage headline red in `src/styles/brand-tokens.css`. Shared surfaces, headings, accents, controls, charts and the approved logo now use the palette. Gloss and secondary text derive from it.
- Verified the palette and runtime overrides on all 13 public routes with `npm run test:theme`. The production build, lint, typecheck, homepage and Forex regression checks passed. Desktop and mobile previews were reviewed in Chrome.
- Embedded artwork retains its original colors. No deployment was performed.

Current scope is Phase 2.6, Crypto CFDs only. No later market pages are authorized.

## Phase 1 | Foxnance homepage

Primary review reference is Website pages/01_Foxnance_Homepage.png, 1440 by 4505 px. The Figma node 15-2 matches logo_2.jpeg.

## Implementation checklist in reference order

- [x] Header, seven navigation groups, Login and Open Account
- [x] Hero, original animated scene, Start Trading and Explore Markets
- [x] Six illustrative prices and visible non-live label
- [x] Explore our markets, six cards in two rows
- [x] Trading accounts, four minimums and comparison
- [x] Trade your way, MT5 and WebTrader
- [x] IB & Partnerships, Partner fox
- [x] Foxnance Academy, Academy fox
- [x] Tools & resources, three cards
- [x] About us banner
- [x] Footer, trading, resources, company and staging risk copy

## 2026-12-20 | Phase 1 complete for local review

- Checked the supplied 23-page archive, original video, poster, platform artwork and extra JPEGs. Retained React, TypeScript, Tailwind and Vite. The old demo remains at /demo.html in development.
- Implemented the ordered checklist and compared screenshots. The desktop capture is 1440 × 4512. The fox lockup follows the provided logo reference. Eligibility wording is explicit. Mobile stacks the video after the CTAs. The MP4 in dist matches the original SHA-256.
- Production build, ESLint, TypeScript and npm run test:home passed. Headless Chrome 159 verified widths 320, 375, 390, 430, 641, 701, 768, 900, 1024, 1120, 1280, 1440 and 1920. No horizontal overflow or unexpected console errors. Desktop and mobile axe scans reported zero violations. Covered touch drawer, keyboard and focus return, section links, preview dialogs, account comparison, image decode, playback, pause, reduced motion and simulated media failure.
- Initial unthrottled local production sample, fresh Chrome contexts, 1440 × 900 and emulated touch 390 × 844. LCP was 1032 and 284 ms respectively, both on the hero poster. Observed CLS was zero for both. Longest sampled interaction event was 136 ms on both. Measurements precede forced full-page capture. An earlier capture-first run showed about 20 s LCP, which did not reproduce in isolated page-load tests. Event Timing is a lab proxy only. No field INP, real-device, Safari, Firefox, CDN or load-test data.
- Screenshots are private in .tools/qa. No push, public deployment or Phase 2 work.

## Open dependencies

- Use the isolated staging artwork listed in DESIGN_SYSTEM.md until individual source assets arrive. Request a vector mark if available.
- Confirm final company information, contacts, trading terms, risk disclosures, legal documents and destination URLs before publication. The current warning is preview copy. Keep noindex and private asset handling in place.
- Production publishing requires explicit approval and a secure way to provision the ignored assets. Homepage review is available locally without these decisions.

## 2026-12-20 | Client landscape hero update

- Replaced the portrait recording with the separate 60 s, 1024 × 576 client MP4. The production file has the same SHA-256 as the source. Poster captured from 30 s. The right-hand crop retains the fox and chart, with the width capped at native resolution.
- Lint, typecheck, build and test:home passed. Chrome verified playback, fallback, reduced motion, 13 widths without CSS upscaling, and screenshots at 1440, 768 and 390 px. Source detail is limited to 1024 × 576 on high-density displays. Physical phones and other browsers remain untested.
- Local production LCP for desktop / emulated mobile was 956 / 304 ms. CLS was zero. The longest sampled events were 200 / 128 ms. No deployment or client media committed.

## 2026-12-20 | Partner and Academy portraits

- Replaced the rings and books with optimized copies of the supplied fox JPEGs. The Academy portrait faces the copy through a CSS mirror and soft mask. The originals remain untouched. Keep the source JPEGs together with the logo for local preparation.
- Reviewed desktop, tablet and mobile screenshots in Chrome. Lint, typecheck, build and test:home passed across 13 viewport widths. Keyboard, touch, reduced motion and video failure checks passed. Physical phones and Safari remain untested.

## 2026-12-20 | Hero playback controls

- Removed the homepage video overlay button, including its hover state. Playback stays muted and looped. With reduced motion or blocked autoplay the initial view stays on the poster. No separate manual playback control remains.
- Lint, typecheck, production build and test:home passed. Inspected Chrome screenshots at 1440, 768 and 390 px. Verified motion preference changes, touch, keyboard and video failure. Physical device testing remains outstanding.

## 2026-12-20 | Phase 2.1 | Forex complete for local review

- Added /markets/forex to the desktop and mobile Markets menus and the homepage Forex card. Shared the existing site header, previews, section headings and footer. The breadcrumb and account CTA target the existing homepage sections. Other destinations remain previews.
- Compared the rendered page to 03_Foxnance_Forex.png. The shared fox logo and footer spacing follow the current homepage. The 586 × 370 coin illustration is a lossless, private crop because a separate master was unavailable. Restore it with scripts/prepare-media.cjs on a fresh checkout.
- Added semantic instrument rows, 35 deterministic illustrative SVG candles, route metadata and a Vercel rewrite for future hosting. No live services or other inner pages. No push or deployment.
- Lint, typecheck, build, test:home and test:forex passed. Chrome 159 tested Forex widths 320, 375, 390, 768, 1024, 1440 and 1920. Verified direct entry and refresh without fox media requests, keyboard and touch navigation, history, logo, card, footer, account CTA, chart and artwork. No overflow, unexpected console errors or axe violations. Inspected screenshots under .tools/qa. The existing homepage passed 13 widths including playback, reduced motion and fallback.
- Browser checks used local Chrome with mobile emulation. Physical devices, other browser engines and hosted routing remain unverified. Staging stays noindex.

## 2026-12-20 | Phase 2.2 | Precious Metals complete for local review

- Connected /markets/precious-metals to the Markets dropdown and homepage card. Reused the shared header, footer, navigation, headings, buttons, InstrumentHero, InstrumentOverviewTable and CandlestickChart through InstrumentPageLayout. The CTA opens /#accounts. XAU/USD and XAG/USD are the only rows. The illustrative XAU/USD chart follows the same 35-candle pattern as the Forex reference.
- The supplied PNG and ZIP copy of page 04 match at 1440 × 1750. No standalone silver-bar master was included. Prepared public/foxnance/precious-metals-hero.webp locally from a 586 × 370 crop at x754, y105. The lossless 72,886-byte WebP retains the approved texture without resizing, sharpening or generation. The artwork in the 1440px Chrome capture matched the source region pixel for pixel. High-density detail is limited to that source. Use scripts/prepare-media.cjs for private media restoration.
- Desktop chart spacing accounts for the two-row table. Branding and footer spacing follow the current shared site. Inspected desktop, tablet and phone screenshots in .tools/qa. No other market pages or services were added.
- ESLint, TypeScript, production build, test:home, test:forex and test:metals passed. Chrome 159 tested both instrument pages at 320, 375, 390, 768, 1024, 1440 and 1920 px. Verified direct loads, refresh, back/forward, desktop keyboard and touch menus, active states, cards, links, table content, chart, metadata, and no homepage video requests. No overflow, unexpected console errors or axe violations. Homepage playback, reduced motion and media failure checks passed across the regression suite.
- No blocking issues for local review. Physical devices, non-Chromium engines and hosted routes remain unverified. No push or deployment.

## 2026-12-20 | Phase 2.3 | Indices complete for local review

- Added /markets/indices, reachable from the Markets menu and homepage card. Reused InstrumentPageLayout, InstrumentHero, InstrumentOverviewTable, CandlestickChart, header, footer and existing styles. US 500, NAS 100 and GER 40 are examples with conditions pending. US 500 uses the same 35 illustrative candles as the approved Forex chart. Explore accounts still opens /#accounts.
- No standalone master was supplied. The 1440 × 1750 page 05 PNG matches the ZIP copy. The 586 × 370 crop at (754, 105) was encoded locally as lossless WebP (123,136 bytes). At 1440px the artwork matched the reference region pixel for pixel. No resizing, sharpening or recreation. DPR 2 and 3 preserve the composition but source detail is limited. Restore private media with scripts/prepare-media.cjs. The shared fox mark, font rendering, surface gradients and slightly taller footer differ from the mockup.
- Verified all 16 requested widths in Chrome, plus 244 dynamically resized widths from 320 to 2560px including breakpoint neighbors. Inspected captures in .tools/qa/indices-<width>.png. Verified 844 × 390 landscape and desktop Chrome zoom at 125%, 150% and 200%. At 320px with text enlarged to 125%, the header crowded the menu. Allowed the logo to shrink and the CTA to wrap, and reserved a 44px square menu target. Retested without overflow.
- ESLint, TypeScript, production build, test:home, test:forex, test:metals and test:indices passed. Verified keyboard and touch menus, focus and Escape, active states, direct entry and refresh, history, cards, logo, accounts link, chart labels, semantic rows and staging noindex. No unexpected console or HTTP errors, axe violations or homepage video on instrument pages. Homepage playback, fallback and reduced motion passed.
- Local production build, Chrome 159, loopback without throttling, three fresh contexts per size. Median LCP was 284ms at 1440 × 900 DPR 1 and 272ms at 390 × 844 DPR 3. CLS was 0. The longest observed menu event durations were 128ms and 112ms respectively. Field INP and production performance remain unmeasured.
- Additional Windows Playwright checks passed in Chrome 159, Edge 159, Firefox 162 and WebKit 27.2. Covered desktop and touch navigation between the three markets, keyboard focus, reduced motion, SVG bounds, header and table layout, DPR 2 and 3, landscape, resizing and enlarged text. No script or network errors in these checks. WebKit engine coverage does not establish iOS Safari compatibility.
- Physical phones, native Safari, hosted routing and final trading conditions remain unverified. No public deployment, push, new dependencies or additional pages.

## Homepage headline rotation

- Added five two-line headlines that rotate together every five seconds. Both lines fade together. Includes keyboard-accessible pause and resume, with the original headline shown for reduced motion.
- The hero uses native muted inline autoplay and keeps the poster when playback fails or reduced motion is enabled. Vercel served the existing MP4 with HTTP 206 and played in Chrome desktop and mobile emulation. The native autoplay change was verified on the local production build.
- Lint, typecheck, production build and test:home passed. Reviewed Chrome captures at 390, 768 and 1440px. Verified the complete rotation, fixed CTA position at 320px, keyboard pause and resume, and reduced motion. Browser verification was local in Chrome.

## Phase 2.4 | Commodities

- /markets/commodities uses the shared instrument layout, hero, table and static chart, reached through Markets and the homepage card. WTI, Brent and Natural Gas have pending conditions. The WTI illustration matches the approved 35-candle pattern.
- Page 06 PNG (1440 × 1750) matched the archive. Extracted the 586 × 370 barrel region without resizing as a 71,508-byte lossless WebP. DPR 2 and 3 retain the source detail limit. No separate master was supplied. The homepage thumbnail is a fallback. The shared brand mark and footer follow the existing site.
- The earlier media outage came from ignored public files. The new asset has an explicit Git exception. The build checks exact case, signatures and copied bytes for all 24 required files. The production HTML carries the Vercel Git revision when supplied.
- Mobile table columns now accommodate longer market names. At large text sizes horizontal scrolling is local to the table. Screenshots are under .tools/qa/commodities-*.png.
- Local Chrome production preview, three fresh contexts per viewport, median LCP 248ms desktop and 1640ms at 390px DPR 3 with 150ms latency and 1.6 Mbps down. CLS 0. Longest sampled interactions 128ms desktop and 128ms mobile. Field INP, physical phones and regional performance remain unmeasured.

- Lint, typecheck, build and the five page suites passed, including axe and keyboard and touch navigation. A homepage playback timeout during concurrent QA cleared on a standalone rerun. Verified the thumbnail fallback, 16 viewport sizes, 244-width Chrome sweep, landscape, enlarged text and 125/150/200% zoom. Chrome 159, Firefox 162 and WebKit 27.2 passed. The 1440px capture matched the source artwork pixel for pixel.
- Pushed implementation 003765a to MyFX master. The public Vercel Commodities route returned the matching revision and build filenames. The hero returned HTTP 200 with image/webp and the expected size. All 24 media paths matched Git and dist. Private Vercel logs were unavailable.

### Optional WTI chart

[NYMEX:CL1!](https://www.tradingview.com/symbols/NYMEX-CL1!/) is continuous crude futures. Its relationship to a Foxnance CFD, widget availability, exact delay and permitted territories need provider confirmation. [Widget data rules](https://www.tradingview.com/widget-docs/faq/data/) restrict exchange feeds. [TradingView terms](https://www.tradingview.com/policies/) require commercial permission and original attribution. No agreement was supplied, so no widget loads.

A dark autosizing [Advanced Chart](https://www.tradingview.com/widget-docs/widgets/charts/advanced-chart/) could use a reserved responsive frame on Vercel. It adds third-party latency and outages. Review script-src and frame-src for the supplied embed origins, regional availability and timeout fallback before enabling it. For matching broker OHLC, prefer an authorized feed with redistribution rights and [Lightweight Charts](https://tradingview.github.io/lightweight-charts/docs) with its NOTICE and attribution link.

## Homepage V2 media

- The hero uses the supplied 1920 × 1080 H.264 MP4 byte for byte. Video metadata is at the front of the file for progressive playback. A 51,888-byte WebP poster is preloaded and remains available for reduced motion or playback failure.
- Academy and IB & Partnerships use their supplied V2 artwork with responsive, lazy-loaded WebP images. A fresh 390px DPR 1 view selects the 109,506-byte Academy and 50,002-byte Partnership variants. Higher-density displays can use the full-resolution copies.
- All six V2 assets are copied to `dist/foxnance/home-v2`. The build checks exact path case, file signatures and copied bytes. The local production server returned the correct media types and HTTP 206 for an MP4 byte-range request. An authorized Git-based Vercel build needs the private media provisioned before the build. Live Vercel, regional delivery and physical phones remain unverified.
- Lint, typecheck, build and the homepage regression suite passed. Reviewed 390, 768 and 1440px captures. The homepage suite checked 13 widths, keyboard and touch input, reduced motion, simulated video failure and accessibility.
- Chrome, Firefox and Windows WebKit played the V2 video and loaded both artworks at 390, 768 and 1440px. Windows WebKit reported dimensions scaled to the rendered video box during playback. The MP4 served by the build matched the 1080p original. All four market-page regression suites passed.

## Homepage glossy controls and market cards

The headline now rotates automatically every five seconds without a play or pause button. With reduced motion enabled, text changes immediately without the fade.

- Applied the approved demo's reflective black styling to the desktop navigation, mobile menu control, hero actions, price strip and Explore our markets cards. The homepage class scopes these styles to the public landing page.
- Reviewed desktop, tablet and phone screenshots. The homepage browser suite passed 13 widths with no horizontal overflow, console errors or accessibility violations. Keyboard, touch, reduced motion and video failure checks passed. Physical device review remains outstanding.

## Phase 2.5 | Shares CFDs

- The `/markets/shares-cfds` page uses the shared instrument layout, hero, table and illustrative candlestick chart. The Markets dropdown and homepage card link to it.
- The 1440 × 1750 approved reference supplied the 586 × 370 hero crop. The lossless WebP is 68,678 bytes. No standalone higher resolution artwork was available in the supplied archive. The crop preserves the reference pixels without upscaling.
- Desktop and mobile production screenshots are in `.tools/qa/shares-cfds-*.png`. Local verification and its limitations are recorded below.
- Build, lint, typecheck and all six page regression suites passed. The production build validated 27 required media files. Browser HTTP, MIME and image decoding checks passed for all 31 locally available media files.
- Chrome checked 244 desktop widths and seven mobile widths. Edge, Firefox and WebKit checked breakpoint widths and mobile layouts. Keyboard and touch navigation, history, refresh, 125% text, Chrome zoom at 125–200%, artwork fallback and automated accessibility checks passed. Browser checks reported no console errors.
- Three cold Chrome production preview runs measured desktop LCP at 336–724 ms and mobile LCP at 1,656–1,724 ms with 150 ms latency and 200 KB/s download throttling. CLS was 0 in these runs. The sampled navigation event reached 224 ms on desktop and 208 ms on mobile. These local samples do not establish field INP or production performance.
- The shared Foxnance header and footer remain in use. Physical devices and the deployed environment remain unverified.
- Deployment is pending owner verification. No push or deployment was performed.

## Phase 2.6 | Crypto CFDs

- The `/markets/crypto-cfds` route connects the Markets dropdown and homepage card to the shared instrument layout, hero, table and illustrative chart.
- The approved 1440 × 1750 reference supplied the 586 × 370 hero crop. The lossless WebP is 80,054 bytes. No standalone high resolution master was present in the supplied archive. The crop retains the original pixels.
- The table shows BTC/USD and ETH/USD with pending confirmation. The chart uses the approved BTC/USD label and the existing deterministic illustration.
- Mobile heading and table wrapping accommodate long market names and enlarged text. Desktop and mobile production captures are in `.tools/qa/crypto-cfds-*.png`.
- Lint, typecheck and production build passed. The build validated 28 required media files. Local HTTP, MIME and image decoding checks passed for 32 available media files.
- All seven page regression suites passed, including automated accessibility scans. Chrome passed the 244-width sweep. Chrome, Edge, Firefox and Windows WebKit passed breakpoint, touch, keyboard, reduced motion and enlarged text checks. Chrome zoom at 125%, 150% and 200% and the artwork fallback passed.
- WebKit initially canceled an automation navigation wait. The retry verified SPA navigation using the route and a page state marker and passed. A separate Playwright Chromium executable was unavailable. Chrome and Edge covered Chromium. Physical devices and Safari remain untested.
- Three cold Chrome local production runs measured desktop LCP at 220–892 ms and mobile LCP at 1,672–1,704 ms with 150 ms latency and 200 KB/s download throttling. CLS was 0. Sampled navigation events reached 56 ms desktop and 96 ms mobile. Field INP and deployed performance remain unmeasured.
- The existing shared header and footer are retained. Their branding and navigation styling differ from the screenshot's wordmark treatment.
- Deployment and live verification are pending the owner. No push or deployment was performed.

## Phase 2.8 | Trading Accounts

- **Accounts overview.** Accounts overview links scroll to the homepage Trading Accounts section. The legacy `/accounts` route redirects there for existing links.
- **Compare accounts.** `/accounts/compare` now uses the trading accounts design from reference 09, with the hero, four cards, summary table and stronger red Fox Prime styling. The previous reference 23 layout has been removed at the owner's request. The hero action scrolls to the summary table, and each card links to its table row.
- **2.8.3 Trading Conditions — Complete.** `/accounts/trading-conditions` shows the approved specifications and risk awareness. See the verification notes below.
- `src/data/tradingAccounts.ts` holds the shared names, USD deposits, maximum leverage, artwork and featured state. The leverage eligibility notice appears on the page. Fox Prime displays the client-requested Most Selling badge. Sales figures have not been independently verified.
- `AccountCard`, `AccountsHero` and `AccountTable` reuse the site’s navigation, section headings, controls and footer. The card uses layered black glass, metallic edges and a red reflection. The shared tilt hook adds a small perspective rotation on fine-pointer hover. Animation frames update the cursor highlight and tilt without React state changes. Touch and reduced-motion modes retain visible actions and omit hover movement.
- The source archive contained matching copies of references 09 and 23 and no isolated account artwork or dropdown reference. The hero is a lossless 596 × 320 crop of the 1440 × 1600 reference, 87,610 bytes. `scripts/prepare-accounts.cjs` restores it locally. Existing 131 × 124 WebP card crops from the homepage reference are reused at 1,770, 1,916, 2,024 and 2,274 bytes respectively. Their source detail limits high-density rendering. The shared logo and navigation styling follow the existing site.
- Lint, typecheck, build, homepage and all six market regression suites passed. The build checked 29 required media files. Local HTTP and image decoding passed for 31 images, and the video range request returned 206. Chrome passed 244 widths on both Accounts routes. Chrome, Edge, Firefox and Windows WebKit passed keyboard, touch emulation, reduced motion, 125% text and automated accessibility checks. Chrome zoom at 125%, 150% and 200% and DPR 2 and 3 passed. The Accounts suite reported no console or accessibility errors.
- Three cold local Chrome runs per route measured median LCP of 292 ms and 256 ms on desktop, and 1,828 ms and 1,736 ms on mobile with 150 ms latency and 200 KB/s download throttling. CLS was 0. The longest sampled interaction event was 96 ms. Field INP and deployed performance remain unmeasured.
- Local visual evidence is in `.tools/qa/accounts-*.png`, including both pages at 390, 768, 1366, 1440 and 2560 px, the open dropdown, card hover states and the scrolled mobile comparison table. Private artwork inspection files are `.tools/account-art-review.png` and `.tools/accounts-art-comparison.png`. Screenshots remain untracked.
- Physical devices, native Safari, and hosted routing remain unverified. Deployment is pending owner verification. No push or deployment was performed.

## Phase 2.9.1 | MetaTrader 5

- `/platforms/metatrader-5` is linked from the Platforms menu and homepage card. Platform information scrolls to Platform access, and Compare accounts opens the comparison page.
- The page reuses InstrumentHero, Section, GlassPanel and the shared header and footer. The tracked 1000 × 618, 94,546-byte MT5 WebP is used in both sections. Its source resolution limits detail at high densities.
- Local lint, typecheck, production build, homepage regression and MT5 browser tests passed. The build validated 29 media files. Chrome, Edge, Firefox and Windows WebKit passed desktop and touch emulation, navigation, reduced motion and automated accessibility checks. Chrome passed the 244-width sweep.
- Three cold local Chrome runs measured median LCP of 288 ms desktop and 1,836 ms mobile with 150 ms latency and 200 KB/s download throttling. CLS was 0 and the longest sampled interaction was 96 ms. Field INP and hosted performance remain unmeasured.
- Screenshots are in `.tools/qa/metatrader-5-*.png` and `.tools/qa/mt5-*.png`. MT5 connectivity remains pending future integration. Deployment and live verification are pending the owner.

## Phase 2.9.2 | Foxnance WebTrader

- The frontend page is available at `/platforms/webtrader` through the Platforms menu and homepage card. Platform information scrolls to Platform access. Compare accounts opens the existing comparison page.
- The page reuses GlassPanel, useCardTilt, Section, SiteLink and shared navigation. Wide panels use a maximum 1.4 degree rotation, 4px elevation and a pointer spotlight. Touch and reduced motion retain static glass.
- Artwork reuses the tracked 1000 × 618 WebP (78,304 bytes), prepared from the standalone 1000 × 618 PNG in the client archive. Source resolution limits high-density detail.
- WebTrader connectivity is pending future integration. No launch, download or trading execution is enabled.

## Phase 2.8.3 | Trading Conditions

- **Complete for local review.** `/accounts/trading-conditions` is linked from the Accounts menu and footer. Compare accounts opens `/accounts/compare`.
- The page reuses `InstrumentHero`, `Section`, shared navigation and footer. `GlassPanel` uses the Accounts panel reflection and inset tokens. The seven specifications remain To be finalized.
- The table stays stationary on hover with a subtle pointer spotlight and row highlight. Risk awareness lifts 3px on fine-pointer hover. Touch and reduced-motion modes keep all content visible without movement.
- The tracked `indices-hero.webp` matches the reference’s seven-bar composition. It is a 586 × 370 WebP, 123,136 bytes. Its original resolution limits detail on high-density displays.
- Lint, typecheck and the production build passed. The workspace build validated 29 required media files and the isolated staged build validated 27. Local HTTP and decoding checks passed for 31 workspace images and 26 isolated build images. Video range requests returned 206.
- Chrome passed the 244-width sweep and representative sizes. Chrome, Edge, Firefox and Windows WebKit passed desktop and touch emulation, navigation, reduced motion, enlarged text and automated accessibility checks. Chrome zoom at 125%, 150% and 200% and DPR 2 and 3 passed.
- Homepage, all six market pages and Accounts regression suites passed. No console or accessibility errors were reported by the Trading Conditions suite.
- Three cold Chrome runs on the isolated build measured median LCP of 288 ms desktop and 1,952 ms mobile. Mobile used 150 ms latency and 200 KB/s download throttling. CLS was 0. The longest sampled interaction event was 264 ms on mobile, above the 200 ms target. Field INP and hosted performance remain unmeasured.
- Local screenshots are in `.tools/qa/trading-conditions-*.png` and `.tools/qa/conditions-*.png`. The shared logo, navigation and button treatment differ from the reference wordmark and controls.
- Trading specifications remain unconfirmed. Physical devices and native Safari remain untested. Deployment is pending owner verification. No push or deployment was performed.

## Phase 2.10 | IB & Partnerships

- **Complete for local review.** `/ib-partnerships` is linked from the shared header, homepage Grow Together CTA and footer. Vite emits a static route entry for direct access and refresh. The shared hero, section headings, footer, glass panels and card tilt hook are reused.
- The hero, partnership cards and referral card use the existing approved `Partner_v2.jpeg` artwork, 816 × 1280. Its existing WebP variants are 816 × 1280 at 142,274 bytes and 400 × 627 at 50,002 bytes. Responsive image selection reuses the same files across placements. The source remains private and unchanged.
- No standalone marketing illustration was present in the ZIP. The isolated laptop region from the matching page 14 PNG was encoded losslessly as a 160 × 92, 7,958-byte WebP. Its source detail limits larger displays. The production file is included in asset validation.
- All five cards and the banner use shared glass surfaces and pointer lighting. Fine-pointer tilt and elevation use the existing hook. Touch and reduced-motion modes retain static surfaces. Both Become a partner links scroll to resources. Learn more opens an accessible information dialog. Registration, commissions and partner workflows remain pending.
- Lint, TypeScript, production build and validation of 30 required media files passed. The focused production-preview suite passed Chrome, Edge, Firefox and Windows WebKit, including navigation, refresh, history, keyboard, touch, reduced motion, image loading and automated accessibility checks. Chrome passed the 244-width sweep. Representative widths, enlarged text and zoom-equivalent viewport sizes passed. Physical devices and native Safari remain unverified.
- All existing regression suites passed. The homepage suite needed an alternate local port because 4183 was occupied. MetaTrader 5 is present and its suite passed. The previous Accounts timeout did not recur in the sequential run. WebTrader passed.
- Three cold Chrome runs with 150 ms latency and 200 KiB/s download throttling measured median local LCP of 1,016 ms at 1440px and 1,000 ms at 390px. CLS was 0 in these runs. Field INP and hosted performance remain unmeasured.
- Local screenshots are in `.tools/qa/ib-partnerships-*.png`. The approved ring artwork was replaced with the requested Fox. The site keeps its shared logo, navigation and footer styling. No push, deployment or live verification was performed.

- Follow-up for the referral card only. Restored the approved interconnected rings using a lossless 340 × 290 crop of the page 14 reference. The 72,948-byte WebP is validated by the production build. Lint, typecheck, build and the Chrome, Edge, Firefox and WebKit partnership tests passed. The hero and partnership cards retain the Fox.

## Phase 2.11 | Foxnance Academy

- **Complete for local review.** `/academy` is linked from the shared header, homepage Academy card and footer. The homepage card keeps its Fox artwork and glass presentation. The static route entry supports direct access and refresh.
- The hero reuses the homepage Academy Fox, 1280 × 1040 (299,362 bytes) and 640 × 520 (109,506 bytes). The six informational cards reuse GlassPanel, the shared metallic badge, pointer spotlight and perspective tilt. Touch and reduced-motion users retain static glass.
- The client archive contained no standalone Academy resource artwork. The approved 1440 × 1810 reference supplied lossless crops for books at 430 × 275 (80,704 bytes), risk at 160 × 90 (4,658 bytes), globe at 160 × 90 (8,752 bytes) and psychology at 160 × 90 (5,928 bytes). Technical analysis reuses the 160 × 92, 7,958-byte partnership laptop. Market terminology has no artwork. Source resolution limits high-density detail.
- Explore learning and Start learning both scroll to the resource section. Articles, videos and learning destinations remain pending client content.
- Lint, TypeScript, production build and all existing page regression suites passed. The workspace build validated 35 required media files. Academy checks passed Chrome, Edge, Firefox and Windows WebKit, including image decoding and MIME, navigation, history, refresh, keyboard, touch, reduced motion and axe scans.
- Chrome passed the 244-width sweep. Actual Chrome zoom at 125%, 150% and 200%, DPR 2/3, enlarged text and landscape layouts passed. Physical devices and native Safari remain unverified.
- Three cold local Chrome runs with 150 ms latency and 200 KiB/s download throttling measured median LCP of 1,100 ms desktop and 1,180 ms mobile. CLS was 0. The longest sampled CTA interaction event was 56 ms. Field INP and hosted performance remain unmeasured.
- Screenshots are in `.tools/qa/academy-*.png`, including 390, 768, 1366, 1440 and 2560 px, the hero, resources, journey banner, default card and spotlight. Shared navigation and footer retain the existing Foxnance styling.
- Development and production previews were checked locally. Deployment and live verification are pending owner action. No push or deployment was performed.

## Trading Conditions glass follow-up

- The specifications and risk panels now share the homepage glass surface and pointer lighting. Fine-pointer devices use a restrained tilt. Touch and reduced-motion settings retain static surfaces.
- Lint, typecheck, build, homepage tests and Trading Conditions tests passed locally across Chrome, Edge, Firefox and Windows WebKit. Physical devices and hosted behavior remain unverified.
## Homepage hero V3

- The homepage uses the supplied 1920 × 1080, 60-second fast-start MP4 without re-encoding. The local copy matches the source SHA-256. A 1280px WebP frame provides the poster and reduced-motion fallback.
- Lint, typecheck, build and homepage tests passed. Local Chrome, Firefox and Windows WebKit verified autoplay and looping. HTTP range requests returned 206. Hosted playback and physical devices remain unverified.
## Compare Accounts charge columns

- The comparison panel uses the shared glass spotlight and fine-pointer tilt. Spread and swap charges appear between deposit and leverage. Rates remain pending confirmation.
- Local build, lint, typecheck, and focused Chrome, Edge, Firefox and WebKit checks passed at phone, tablet and desktop widths. The full Accounts suite timed out on repeated overview navigation. The homepage suite timed out waiting for a Legal documents button while navigation work was in progress.
## Homepage price fallback

- The TradingView strip shows a full-card unavailable message with connection guidance and a retry action on widget errors, offline status or a 25-second loading timeout.
- The widget has no public price-error event. Its displayed error text is observed inside an isolated same-origin frame. Changes to TradingView’s internal markup or wording may require an update.
- Local live rendering, simulated errors and retry, lint, typecheck, build and homepage tests passed. Hosted behavior remains unverified.
## Market page artwork and glass

- The six market pages reuse the transparent homepage market artwork. The overview and chart panels share the glass surface, pointer lighting and restrained tilt. Touch and reduced-motion users retain static panels.
- Lint, typecheck, build, homepage and all six market browser suites passed locally. Hosted verification remains pending.

## Account pages artwork and glass

- Compare Accounts reuses the homepage's transparent account illustrations. Both account page heroes use new transparent black, silver and red artwork. Prompts are recorded in `docs/ACCOUNT_ARTWORK.md`.
- Account cards and Trading Conditions panels retain pointer lighting and tilt, with static surfaces for touch and reduced-motion settings.
- Lint, typecheck, build, homepage and Trading Conditions tests passed. The focused Accounts suite passed Chrome, Edge, Firefox and WebKit after a separate WebKit retry following a page-load timeout. Phone, tablet and desktop screenshots were inspected locally. Hosted behavior remains unverified.

## Market Insights

- Expanded the selectable educational guides to commodities and crypto, with market overviews, key drivers, watch topics, research links and related headlines from an optional configured feed. The default TradingView widget remains the general news feed. Live sentiment remains unconnected.
- Lint, typecheck, production build, homepage tests, mocked Market Insights tests and Tools tests in Chrome, Edge, Firefox and WebKit passed locally. Reviewed the 390px, 768px and 1440px Tools screenshots. No deployment was performed.

- `/tools/market-news-and-analysis` now offers selectable Forex, metals and global indices guides with research links. It reuses the shared hero, glass cards and existing transparent artwork. The Tools and homepage navigation remain connected.
- The Market updates panel links to the original Forex Factory news page. An optional validated same-origin news endpoint supports filtering, refresh and stale-data warnings. No live feed is connected by default. Commercial rights and a server integration remain pending. See `docs/MARKET_NEWS.md`.
- Lint, typecheck, production build and validation of 81 production media files passed. Market Insights mocked-feed tests, Tools tests in Chrome, Edge, Firefox and WebKit, and homepage regression tests passed locally. Tools tests included automated accessibility and responsive checks. Desktop and mobile screenshots were inspected in `.tools/qa/tools/market-news-and-analysis-*.png`.
- No deployment or live verification was performed.

## TradingView tools widgets

- Economic events and Market updates panels retain their glass styling and stay static on hover. Interactive resource cards keep their existing effects.

- Economic Calendar and Market updates default to TradingView's official dark-theme embeds with visible attribution. Each widget loads on its own page and needs a connection to TradingView.
- A configured custom calendar or news endpoint remains an optional alternative. The widgets do not expose a general-purpose data API. Failed loading offers a retry and a link to TradingView.
- Browser tests use mocked widget loaders for repeatable navigation and accessibility checks. Lint, typecheck, build, Tools, calculator, insights and homepage suites passed locally. Real Chrome production previews at 390px and 1440px loaded both widgets without reported network errors or page overflow.
- External widget availability depends on TradingView and the visitor's network. No deployment was performed.

## Compact cards across pages

- Applied centered, narrower card groups and compact spacing to inner pages, including market panels, accounts, platforms, partnerships, academy, tools and company pages. Long lesson content retains its reading column on mobile.
- Compared local browser layouts with the sizing stylesheet enabled and disabled. Checked all main routes at 390px, 768px and 1440px for horizontal overflow. The audit reported none.
- Local screenshots and audit scripts are stored under the ignored `.tools/qa` directory. No deployment was performed.

## Legal footer and policy drafts

- Added linked policy drafts and a responsive footer disclosure area. Policy routes include local build entries and Vercel rewrites.
- The supplied registration reference is displayed as unverified. The legal entity, address, jurisdiction, restrictions and final policy wording require client and legal review before publication.
- Policy wording is original draft content. No competitor policy text or jurisdiction list has been republished.
- Added a responsive red footer glow and oversized Foxnance logo signature using the existing brand asset. Local phone, tablet and desktop previews showed no horizontal overflow.

## Client-supplied legal disclosures

- Applied the supplied wording to the shared footer and Company Legal Documents page, including the risk and restricted-jurisdiction pages.
- The supplied entity name and registration number are displayed as provided. Their relationship to Foxnance and the jurisdiction restrictions should be verified before publication.

## Phase 4.1.0–4.1.1 | Backend-ready Client Dashboard

- Added the lazy-loaded portal, demo authentication and role guards, shared responsive shell, and Client Dashboard overview. The overview includes live/demo account views, summary balances, the account-performance chart, eight quick actions, recent transactions and a notification preview.
- Checkout uses existing Foxnance media and bundling. The standard production build validated all 81 required media files. The demo production preview decoded the Git-tracked brand image at DPR 2.
- ESLint, TypeScript, standard production build, homepage, signup and TradingView ticker tests passed. A separate smoke check rendered 23 public routes and verified the shared footer and disabled demo access in the standard build.
- Dashboard flows passed Chrome in development and Chrome, Edge, Firefox and Windows WebKit in the local production preview. Chrome checked 320–2560 px, touch, DPR 3, reduced motion, keyboard and automated accessibility. The development fixture verified loading, empty, error and retry states. Physical devices and native Safari remain unverified.
- Local production Chrome reported a 152 ms first contentful paint in one authenticated reload. Three warm reloads reached the balance cards in 1,017–1,074 ms. These are localhost measurements. The portal was split into about 10.23 kB gzip JavaScript and 3.78 kB gzip CSS.
- The legal regression still fails on the pre-existing legal entity-name expectation. Legal content is unchanged in this phase.
- QA captures are in .tools/qa/client-dashboard. See [Client Dashboard](CLIENT_DASHBOARD.md) for role paths, credentials, preview configuration and the backend integration handoff. Only the overview and shared portal foundation are complete. The remaining modules and real integrations require later phases.

## Phase 4.1.2 | My Trading Accounts and Account Details

- Added the responsive account list and detail pages within the existing portal shell. Overview links, sidebar navigation, account menus, platform information and planned action routes are connected.
- Extended the shared account service with ownership-checked detail, separate live/demo summaries and account-specific illustrative performance. Search, status filters and sorting operate on the returned list. No funds move and no real credentials are exposed.
- Reused Foxnance glass surfaces, icon styling, performance charts and shared account types. Account copy feedback is accessible. Demo accounts do not offer money actions.
- The standard production build keeps demo authentication disabled. The separate local preview uses synthetic data. Backend authorization, account endpoints and performance contracts still require client agreement. The previously reported legal entity-name assertion remained outstanding at this stage.
- Local production-preview account flows passed Chrome, Edge, Firefox and Windows WebKit. A WebKit focus issue in the shared menu was reproduced and fixed before the final run. Chrome checked responsive widths from 320 to 2560 px and automated accessibility on both pages. The development check covers an unavailable account and a failed detail read with retry.
- Local screenshots are in .tools/qa/trading-accounts. Standard production demo sign-in was blocked and protected deep links redirected to sign-in. One local warm navigation sample ranged from 168 to 847 ms under concurrent testing. The portal chunk was approximately 13.33 kB gzip JavaScript and 4.73 kB gzip CSS. These measurements do not represent hosted performance.
- Physical devices, native Safari, real backend authorization and hosted Vercel behavior remain unverified. No push or deployment was performed.

## Phase 4.1.3 | Open Live and Demo Trading Accounts

- Added responsive account type selection, configuration, review, confirmation and recovery states. Connected the sidebar, dashboard quick action, promotion and account list to the new routes.
- Extended the asynchronous account service with eligibility, validation and idempotent submission. The versioned local mock repository supplies account details and synchronizes account counts and summaries across views and tabs. Live requests remain pending with zero funds. Demo accounts use separate virtual balances.
- Provisional demo balances and leverage preferences require client approval. The mock defaults to verification required. KYC, funding, authentication, MT5 provisioning and payment integrations remain unconnected. The legal entity-name assertion remained outstanding at this stage.
- TypeScript, ESLint, standard production build, 81 media validations, account service tests, homepage, ticker and signup suites passed. The standard production build blocked demo login and redirected protected links to sign-in. A smoke check rendered 30 public routes.
- Local production-preview creation, account list/details and dashboard flows passed Chrome, Edge, Firefox and Windows WebKit. A WebKit account-list click timed out once and passed on an isolated rerun. Chrome checked 320–2560 px, touch, reduced motion, keyboard and automated accessibility. Development fixtures verified loading failure, retry, submission failure, retained selections and restricted eligibility.
- Creation screenshots are in .tools/qa/account-creation. The lazy creation chunk was approximately 3.98 kB gzip JavaScript and 1.79 kB gzip CSS. One localhost dashboard reload reported a 26 ms response and 152 ms first paint. Physical devices, native Safari and hosted performance remain unverified.
- Phase 4.1.4 KYC Verification awaits approval. No push or deployment was performed.

## Phase 4.1.4 | KYC Verification

- Added the client verification overview, four-step fictional workflow, sample previews, draft resume, review and submission, status history and corrective resubmission. Real document uploads and personal data entry are unavailable.
- Added a typed verification service and separate versioned mock persistence. Account eligibility, dashboard indicators, account details and notification previews use the shared status. KYC approval never activates or funds a live account.
- Added future reviewer and secure-upload boundaries without implementing Admin pages or a real provider. Sample requirements and transitions remain provisional. The legal entity-name assertion remained outstanding at this stage.
- ESLint, TypeScript, production build and validation of 81 production media files passed. KYC service tests and the development error, retry and duplicate-submission fixture passed. Homepage, ticker and signup regressions passed. A standard production smoke check verified 30 public routes and disabled demo authentication.
- Dashboard, trading accounts and account creation flows passed Chrome, Edge, Firefox and Windows WebKit. KYC workflow checks passed those browsers on the local demo preview. Chrome checked 320–2560 px, touch, reduced motion and automated accessibility. Local screenshots are in .tools/qa/kyc.
- The lazy KYC chunk measured approximately 4.65 kB gzip JavaScript and 1.46 kB gzip CSS. Physical devices, native Safari, hosted behavior and real backend authorization remain unverified.
- Phase 4.1.4 is complete for local review. Phase 4.1.5 Deposit Funds remains pending approval. No push or deployment was performed.

## Phase 4.1.5 | Deposit Funds

- Added the responsive deposit configuration, review, confirmation and status page inside the existing client shell. The design follows the deposit panel in the approved dashboard reference, with shared glass surfaces and red accents.
- Connected the Funds menu, quick action and account actions. Account preselection is checked against the current mock client and KYC eligibility. Pending and demo accounts cannot be funded.
- Added typed financial contracts, a versioned per-client mock repository, integer amount validation, status history and idempotent balance movements. Dashboard, account views, recent transactions and notifications share the same records.
- The default payment categories and limits are provisional. Fees and credited amounts remain unconfigured. Isolated tests provide synthetic approved eligibility and explicit fees to verify completed and unsuccessful outcomes. No real payment or MT5 connection is active.
- Service tests verify duplicate protection, ownership, balance preservation and single credit. A synchronization test checks account, dashboard, transaction and notification results. The development failure fixture verifies retry with the same request key.
- TypeScript, ESLint, the standard build and validation of 81 production media files passed. Local browser checks cover responsive layouts, keyboard, touch, reduced motion, accessibility and the deposit workflow. Browser captures are in .tools/qa/deposits.
- Sequential local preview runs passed the dashboard, account list and details, account creation, KYC and deposit workflows in Chrome, Edge, Firefox and Windows WebKit. The deposit page chunk measured approximately 4.49 kB gzip JavaScript and 1.13 kB gzip CSS. One localhost dashboard reload reported a 10 ms response and 184 ms first paint.
- Homepage and TradingView ticker regressions passed, along with signup integration and a standard-build smoke check of 30 public routes and disabled demo authentication. Signup passed in Chrome, Edge and Firefox. Windows WebKit passed the isolated signup check with axe run directly on the page after the Playwright accessibility helper closed the browser on two attempts.
- Browser persistence and frontend permissions are demonstration mechanisms. Production requires server-side authorization, payment confirmation, an authoritative ledger and reconciliation. Physical devices, native Safari and hosted behavior remain unverified. The legal entity-name assertion remained outstanding at this stage.

Phase 4.1.5 is ready for local review. Phase 4.1.6 Withdraw Funds awaits approval. No push or deployment was performed.

## Login focus and preview guidance

- Fixed the nested focus outline on the login email and password fields. The outer field retains a visible focus indicator and the password visibility button retains keyboard focus styling.
- Chrome, Edge, Firefox and Windows WebKit passed the focused login checks. Desktop and mobile captures are in .tools/qa/login-focus. ESLint, TypeScript, production build, 81 media validations and the homepage regression passed. The homepage screenshot check timed out once and passed on retry.
- The standard build keeps demo login disabled. A protected Vercel Preview can be configured for fictional client review as described in CLIENT_DASHBOARD.md. No deployment or environment setting was changed.

## Hosted dashboard review access

- Added deployment-aware demo access. Vercel Preview requires an explicit demo flag, and Vercel Production rejects shared demo credentials even when the flag is set. Unknown hosted environments are denied.
- A simulated Vercel Preview build passed Chrome sign-in, invalid-password and refresh checks for all four roles. A simulated Production build rejected demo sign-in and redirected protected routes. No hosted deployment or Vercel settings were changed.
- ESLint, TypeScript, the standard production build, 81 production media validations and the homepage regression passed. The protected preview setup is documented in CLIENT_DASHBOARD.md.

## Client dashboard brand accents

- Removed the overview demo badge, profile demo badge and the “Demo only” badges on verification and deposit screens. Sample document previews retain a “Sample document” label. Contextual notices still explain that data, verification and financial actions are simulated.
- Added shared Foxnance red accents to portal navigation, page headings, primary controls, selected account cards, verification steps, icons and interactive card edges. Positive and negative financial indicators retain their meaning.
- Chrome checks covered overview, accounts, open account, verification and deposits at 1440, 768 and 390 px. Desktop, tablet and mobile captures were reviewed locally under .tools/qa/dashboard-theme. Account creation and KYC workflow checks passed in a local demo build. ESLint, TypeScript, the standard build, 81 media validations and homepage regression passed. An initial dev-server browser timeout and a sample-label test selector were resolved on retry.
- No hosted deployment or production settings were changed.

## Phase 4.1.6 Withdraw Funds

- Implemented the client reference layout with Foxnance glass panels and shared red, black and white tokens. The sidebar, overview actions, trading account menus and account details link to withdrawal configuration, review, and request status.
- The shared financial record adds withdrawals without resetting Phase 4.1.5 deposits. Submission holds the confirmed debit, rejection or safe cancellation releases it, and verified simulated settlement records a single negative movement. Unknown outcomes retain the hold. KYC and authorization use the existing demo gates. See WITHDRAWAL_ARCHITECTURE.md for the provisional policy and backend boundaries.
- Verified the service and persistence scenarios, the older-record migration, duplicate completion protection and concurrent deposit coexistence. Chrome, Edge, Firefox and WebKit passed the withdrawal workflow. Chrome also confirmed two-tab over-reservation protection, retry after release, keyboard entry, access restrictions, touch navigation, no horizontal overflow between 320 and 2560 px and automated accessibility checks. Reviewed desktop, tablet and mobile captures in .tools/qa/withdrawals.
- Lint, typecheck, production build, asset validation and homepage regression passed. The Chrome dashboard suite passed using the committed test. An unrelated local assertion expects a different demo display name and remains outside this phase. The trading account, account creation, KYC and deposit checks passed in Chrome. The form, review and cancellation passed at a 720 CSS pixel viewport with DPR 2, equivalent to the layout at 200% zoom on a 1440 pixel viewport. Native Safari, browser zoom controls and production financial integrations remain unverified.
- The public smoke check rendered 24 routes. Signup, sign-in, simulated production authentication, TradingView ticker, public Accounts, Tools, Academy and MetaTrader 5 checks passed. Final WebKit withdrawal testing passed in a fresh session after browser process crashes. The wider Company suite still encountered a WebKit process closure, and the Forex suite timed out on its existing footer-link assertion. The Legal Footer suite still flags the documented legal entity-name mismatch. No public route or legal copy changed in this phase.
- Local development is available on port 5176 and the demo build on 4188. The withdrawal entry chunk is about 4.77 kB gzip JavaScript and 0.90 kB gzip CSS with the shared styles already cached. Phase 4.1.5 is commit 14929ea. Phase 4.1.7 awaits approval.

## Phase 4.1.7 Internal Transfer and Transaction History

- Added simulated internal transfers and unified, searchable transaction history with detail views. Navigation connects the dashboard, account actions and Funds section. Existing withdrawal holds and transfer holds share the same available-funds calculation.
- Transfers revalidate ownership, KYC, account eligibility and available funds under the shared mock repository lock. Completed transfers record linked, balanced movements once. Pending and uncertain requests retain their reservations. See TRANSFER_HISTORY_ARCHITECTURE.md for assumptions and production requirements.
- The mock uses provisional USD limits and a zero fee. Default KYC is not approved automatically. Browser workflow tests use an isolated synthetic approved-KYC fixture. Browser storage and frontend guards are for demonstration only.
- ESLint, TypeScript, the standard build, 81 production media validations and the homepage check passed. Transfer and history workflows passed in Chrome, Edge, Firefox and WebKit, with responsive captures in .tools/qa/phase417. Chrome also checked two-tab reservation protection and touch navigation. Native Safari and physical devices remain unverified.
- Transfer, history, deposit and withdrawal service tests passed. The transfer tests cover a $3,500 balance with a $1,000 withdrawal hold, rejection of a $3,000 transfer, balanced settlement, replay protection, concurrent reservations and migration. Dashboard, deposit and withdrawal browser regressions passed in Chrome against the local demo build. The dashboard check used the committed test because the owner's unrelated local assertion is preserved.
- The Company suite passed Chrome, Edge and Firefox. Its WebKit accessibility helper closed the browser; the isolated WebKit rerun passed with the accessibility scan executed directly on the page. The Forex suite still times out on the existing footer link selector for /#platforms, reproduced before this phase. Legal Footer still expects the former entity name while the site says FoxMatic; the client must confirm the entity. No legal copy was changed.
- Public ticker and signup checks passed. Additional public suites encountered browser closure or resource errors in WebKit, a hover timeout in Accounts, and a signup integration navigation timeout. These results remain unverified in the full suite. The transfer and history browser checks were rerun on an unrestricted port after Firefox rejected port 4190.
- The local demo production build is available on port 4201. The transfer and history entry chunks measured approximately 3.81 kB and 3.04 kB gzip JavaScript respectively, plus 0.35 kB and 0.87 kB gzip CSS. No hosted deployment or production settings were changed. Phase 4.1.8 IB / Partner Dashboard remains pending approval.
- Simulated Vercel Preview authentication passed for all four roles, invalid passwords and refresh. The simulated Production build rejected demo login even with the demo flag enabled. Accounts hover and signup integration navigation timed out again on isolated retry. The full Tools, Academy and MT5 suites also did not finish successfully in WebKit.

## Phase 4.2.0 and 4.2.1 | Super Admin foundation and overview

- Implemented the guarded, lazy-loaded /super-admin/dashboard with shared portal navigation infrastructure and a read-only service adapter. Added six KPIs and eleven panels in the reference order, 17 navigation entries, debounced search, notification preview, responsive drawer, role details and selections, synchronized date and chart ranges, and honest upcoming-module destinations. [Architecture, sources and QA commands](SUPER_ADMIN.md).
- PASS. ESLint, TypeScript, standard build, 81 asset validations, homepage regression including keyboard, touch, reduced motion and failed hero image fallback, and seven service suites. The current homepage uses a JPEG and the homepage test verifies zero video requests. Video failure is not applicable.
- PASS. Standard production rejected the Super Admin demo login and ignored an existing demo marker. Chrome rendered 12 noindex public routes including the homepage, six markets, account routes, MT5 and WebTrader. Separate demo builds passed role isolation, refresh, logout, spotlight, tilt, reduced motion and all 16 upcoming sidebar destinations. Demo URLs use loopback 5232 for development and 4233 for the demo build. Standard preview uses 4232.
- PASS. Super Admin interactions passed Chrome, Edge, Firefox and Windows WebKit. Chrome also passed desktop and mobile axe WCAG A/AA checks, touch drawer, retry after invalid isolated storage, and width checks at 320, 360, 375, 390, 412, 430, 535, 536, 600, 720, 768, 780, 781, 820, 900, 901, 1024, 1160, 1280, 1300, 1320, 1340, 1366, 1440, 1480, 1500, 1536, 1600 and 1920 px. Reviewed phone, tablet, laptop and desktop screenshots under .tools/qa/super-admin. Refined icon geometry, chart variation, table density, KPI sizing and the profile accessible name. Narrow phones allow local horizontal scrolling in permission tables.
- PASS. Disposable Chrome storage verified client KYC submission and admin notification, a pending $125.50 deposit, $1,000 held withdrawal and one completed $100 internal transfer across two tabs and role switches. No external settlement was added. The client returned to $5,000 total and $1,400 source balance with unchanged records. Financial tests used an approved KYC fixture. Chrome client account details, creation, KYC, deposit, withdrawal, transfer and history workflows passed on the foundation build. Edge passed the client portal suite on the final demo build.
- FAIL. The unmodified Client Dashboard Chrome test measures a 547.70px table inside a 476px panel at 821px on both isolated baseline 32c6193 and this phase. The Forex footer selector for /#platforms and the Legal Footer former entity-name expectation against FoxMatic both failed before and after this change. Client tests and legal copy were left unchanged.
- NOT RUN. Physical devices, native Safari, the full public regression matrix including the previously intermittent Accounts hover and signup integration checks, and hosted Vercel verification. Role policies, volume, session counts and health remain illustrative. Browser storage and mock authorization are local demonstration mechanisms. No remote push or deployment. Phase 4.2.2 remains pending approval.

## Phase 4.1.8 — IB / Partner Dashboard

- Implemented A–D for local review. See [Partner architecture](PARTNER_ARCHITECTURE.md) for contracts, assumptions, eligibility, persistence and administrative handoff. No change to public signup, production flags, trading ledger or Super Admin pages. Reports and Statements (4.1.9) awaits approval.
- Passed ESLint, TypeScript, standard production build with 81 media assets, homepage, ticker, public partnerships, signup, hosted demo configuration and Company. A Chrome smoke check rendered 35 generated public entries with external requests blocked. The hosted configuration suite tested four demo roles and disabled production login locally.
- Partner workflows passed on Chrome, Edge, Firefox and WebKit. Chrome checked axe WCAG A/AA rules, reduced motion, touch navigation and horizontal page overflow at nine widths from 320 to 2560. Screenshots are local at .tools/qa/partner. Chrome development testing also opened the approved commission from the notification menu. Clipboard fallback is stubbed. OS sharing, physical devices, native Safari and actual 200% browser zoom were not verified.
- Passed partner, account creation, KYC, deposit, withdrawal, transfer, transaction history and Super Admin service checks. Partner writes left the persisted finance ledger and balances intact with a withdrawal reservation and a completed transfer. Campaign refresh, ownership, invalid records and retry were checked. The new partner namespace needs no legacy data rewrite.
- Chrome passed trading accounts and details, account creation, KYC, deposits (retry after a preview rebuild interrupted reload), withdrawals and transfer/history workflows. Edge passed Client Dashboard overview.
- Three known failures reproduced. Chrome Client Dashboard still measures a 547.70px accounts table in a 476px panel at 821px. Forex times out looking for the footer link to /#platforms. The legal test expects the former entity name while the site says FoxMatic. Client confirmation remains pending. Tests and legal copy were not altered to conceal discrepancies.
- Local development 5258, local demo build 4258, standard production preview 4259. PartnerPage gzip sizes 4.71 kB JS and 1.32 kB CSS, excluding shared code. No deployment or remote push.

## Phase 4.1.9 — Reports and Statements

- Implemented nine read-only report types, filtered previews, paginated results and branded PDF and CSV exports. The shared report service reads existing account, transaction, reservation and partner services. See [Reporting architecture](REPORTING_ARCHITECTURE.md).
- Financial tests cover requested principal and separately recorded fees, pending and rejected activity, transfer direction and single-count volume, UTC boundaries, currency rejection, commission totals, ownership and unchanged ledger state. Historical opening and closing balances remain unavailable without a complete ledger and balance snapshots.
- Fixed the accounts table at 821px by responding to the panel width. Verified widths from 320 to 2560px, including 768, 800, 820, 821, 822, 834, 900 and 1024px. Before and after captures are in the ignored local QA directory.
- ESLint, TypeScript, production build, 81 media validations, homepage checks, report service checks and the dashboard financial service suites passed. Client workflows and Super Admin synchronization passed in Chrome. Reports passed Chrome, Edge, Firefox and Windows WebKit. Chrome axe checks passed. Actual Edge 200% zoom reduced the viewport from 1414 to 707 CSS pixels without page overflow.
- PDF and CSV samples were generated locally. The commission export contained 42 unique records and matched the preview across pages. The 11-page PDF was parsed and rendered for visual inspection. Report UI, service and export chunks measured approximately 3.22, 2.47 and 1.96 kB gzip respectively, plus 0.80 kB CSS.
- The Forex footer test now checks the existing MetaTrader 5 destination. The Legal Footer assertion still expects the former entity name while the site says FoxMatic. This pre-existing legal discrepancy remains pending client confirmation. No legal text changed.
- Local hosted-auth simulation passed for all four roles in Preview and rejected demo login in Production. Public signup, partnerships, ticker, Company, Accounts, Tools, Academy, MetaTrader 5 and signup integration suites passed.
- Local development uses port 5258 and the demo-enabled production preview uses 4265. The standard production preview is on 4259. No hosted deployment or push was made. Physical devices and native Safari remain unverified. Phase 4.1.10 awaits approval.

## Phase 4.1.10 — Promotions and Bonuses

- Implemented 4.1.10A–D for local review. The guarded client routes provide a campaign overview, details and terms confirmation, participation requests, My Bonuses and promotional history. [Promotion architecture](PROMOTION_ARCHITECTURE.md) documents contracts, lifecycle and future role integration.
- The asynchronous mock service revalidates eligibility and terms, prevents duplicate requests, validates ownership and stores versioned synthetic records separately per client. Notifications link to owned participation records. Benefits are non-cash and no trading balances, reservations, transfers or commissions are credited or modified.
- ESLint, TypeScript, production builds and 81 media asset validations passed. Promotion service and financial isolation tests passed. Browser workflows passed Chrome, Edge, Firefox and Windows WebKit, including navigation, refresh, cross-tab updates, keyboard, touch, responsive widths and Chrome axe checks.
- Actual Edge 200% zoom reduced the viewport from 1414 to 707 CSS pixels without overflow. The 821px account table check passed. Local screenshots are in .tools/qa/promotions and are excluded from Git.
- Existing financial service and workflow regressions, Reports and Statements and PDF/CSV exports passed. Public homepage, ticker, signup, Company, Accounts, Forex, Academy, MT5, WebTrader and hosted demo checks passed. Partnerships and Tools passed on isolated WebKit retries. All six instrument suites passed. The public Market Insights browser test timed out on its original local port and passed unchanged on an alternate port. The legal footer assertion still expects the former entity name while the site says FoxMatic; client confirmation remains pending.
- Local development uses 5260, the demo-enabled production preview uses 4272 and the standard production preview uses 4271. Standard production disables demo authentication. Campaign conditions and benefits are illustrative and need approval. No remote push, deployment or production configuration changes were made. Phase 4.1.11 awaits approval.

## Phase 4.1.11 — Notifications and Announcements

- Completed 4.1.11A–D for local review. The client notification center, header bell, overview preview and announcements share the existing domain feed and client-scoped read metadata. See [Notification architecture](NOTIFICATION_ARCHITECTURE.md) for source mappings, lifecycle, ownership and future role and delivery boundaries. Archive and external delivery are intentionally unavailable.
- Notification service tests passed for filtering, pagination, ownership, lifecycle visibility, duplicate protection, read persistence and financial isolation. Repeated KYC statuses receive distinct event IDs. The header shows one related action per target while retaining the individual historical notices.
- Notification workflows passed Chrome, Edge, Firefox and Windows WebKit after correcting test waits for asynchronous navigation and filtered results. Chrome verified cross-tab account-event creation, read and unread changes, bulk read, refresh, role guards, keyboard dismissal, axe WCAG A/AA checks and widths from 320 to 2560px. The 821px accounts table fit. Edge actual 200% zoom reduced 1414 to 707 CSS pixels without overflow. Development mobile touch and reduced motion passed.
- ESLint, TypeScript, standard and demo production builds and 81 media validations passed. Client overview, accounts, creation, KYC, deposits, withdrawals, transfer/history, partner, reports and promotions browser regressions passed in Chrome. Their service suites passed. The transfer dropdown initially exposed duplicate destination links; the fix and workflow were rechecked.
- Homepage, ticker, signup, hosted demo policy, theme and Company suites passed. A 23-route standard production smoke check passed with external requests blocked. The full signup-integration development run timed out on page load, including an isolated retry. The same signup assertions passed against a separately configured local production preview with external requests blocked. The optional full multi-browser public sweep was stopped after the lengthy run. No production settings were changed.
- Local development uses 5271, the demo-enabled production preview 4273 and the standard production preview 4271. Screenshots are in the ignored .tools/qa/notifications directory. Windows WebKit is not native Safari or a physical device. Browser storage remains a local demonstration mechanism. The legal entity discrepancy remains unchanged. No push or deployment was made. Phase 4.1.12 awaits approval.

## Phase 4.1.12 — Support, Profile and Security Settings

- Completed 4.1.12A–E for local review. Support Center reuses public FAQs and connects owned synthetic tickets, replies, lifecycle history and existing notifications. Profile display names synchronize with the dashboard. Contact, password and MFA changes are simulations only. Preferences cover English, display formats, timezone and optional in-app promotions.
- The versioned client workspace store is isolated from existing financial and KYC repositories. Service tests verified ownership rejection, idempotency, closed-ticket restrictions, synthetic reviewer boundaries, no stored password or contact values, and unchanged financial, KYC, partner, promotion and report snapshots. No real authentication, delivery, file uploads or session revocation is connected.
- ESLint, TypeScript, the standard production build and 81 media asset validations passed. Service suites for accounts, KYC, deposits, withdrawals, transfers, history, partners, reports, promotions, notifications and the client workspace passed. Chrome dashboard workflow regressions passed. The new workflow passed Chrome, Edge, Firefox and Windows WebKit after test synchronization was corrected to wait for a conversation article and the admin landing route.
- Chrome responsive and axe checks passed for support, ticket creation, profile, security and preferences. Widths 320–2560px and the 820/821/822px accounts layout were checked. Actual Edge zoom at 200% reduced 1414 to 707 CSS pixels without horizontal page overflow. Screenshots remain in .tools/qa/client-workspace and are excluded from Git.
- Homepage, ticker, Company, signup and configured signup integration passed. The earlier development signup timeout did not reproduce in an isolated rerun after excluding generated .tools files from Vite watching. Concurrent rebuilds and reloads were observed during earlier runs; the exact cause of the prior timeout was not conclusively established. A standard production smoke test passed 34 public routes. Hosted policy simulation passed all four preview roles and rejected demo login in Production.
- Local development uses 5295 and the demo-enabled production preview uses 4286. The standard production build disables demo authentication. No push, deployment or production environment changes were made. Windows WebKit does not verify native Safari or physical devices.
- The public entry changed by about 32 raw bytes against the prior local notifications build. The portal entry grew about 11 kB raw. New lazy Support and Settings chunks are about 3.82 and 3.37 kB gzip, plus 1.80 kB gzip workspace CSS. These are build sizes, not network performance measurements.
- Existing legal entity wording remains unchanged pending client confirmation. Phase 4.1.13, complete Client Dashboard audit and approval, remains pending authorization.

## Phase 4.1.13A–E | Independent Client Dashboard audit

- Audited `dashboard-review` at `3c427d2530d77973e6ed9951fa6f1da4fc5b3626`. The worktree was clean at inspection. Builds, test runs and evidence used a separate local snapshot. The report, route inventory and regression logs are under the ignored `.tools/qa/client-final-audit/` directory.
- Completed the 25-step synthetic journey with a reload to recover the stale deposit detail. Reconciled balances, reservations, retries, history and exported statements against independent integer-cent expectations. Verified two high-priority findings. Open deposit details can stay Pending after settlement. A failed browser storage write can return an accepted withdrawal, then lose both the request and reservation on reload.
- Chrome tested 67 route samples and 825 viewport checks. The 821 px account table fit its panel. Actual Chrome 200% zoom and sampled keyboard, touch, reduced motion and axe checks completed. Overview, Reports and Support/Settings passed in Chrome, Edge, Firefox and Windows WebKit. Original Dashboard reference, native Safari, physical devices and hosted Vercel remain unverified.
- Lint, typecheck, both builds, media validation and the localhost homepage retry passed. The audit report records public suite failures and retries, legal entity confirmation and the historical Signup timeout investigation. The dashboard and backend remain synthetic.
- Phase 4.1.13F awaits approval of the remediation plan. This audit added documentation and local evidence. It made no application changes, commit, push or deployment.

## Phase 4.1.13F — Remediation and regression testing

- Corrected financial persistence so a failed storage write cannot confirm a request or publish a reservation or movement. Account creation and KYC now report storage failures as well. Added permanent fault, retry, duplicate and cross-tab regression coverage.
- Deposit receipts and other funding views refresh from shared revisions without a manual reload. Dashboard and account controls retain their selections. Fixed illustrative chart history, touch inspection, unknown client routes, withdrawal report labels and notification source isolation. Corrected the Academy Course test selector.
- The complete 25-step synthetic journey passed without a deposit reload workaround. Independent integer-cent reconciliation, PDF/CSV reference checks, browser workflows, responsive and accessibility checks, lint, typecheck, both builds, media validation and the homepage checks passed. The existing legal-footer assertion still expected the former entity name at this stage.
- See the [remediation report](CLIENT_DASHBOARD_REMEDIATION.md) for evidence, performance comparisons and limitations. Browser storage and demo authentication remain local simulations. Native Safari, physical devices and hosted behavior remain unverified. No push or deployment was made. Phase 4.1.13G awaits approval.

## Phase 4.1.13G — Final delivery and client approval

- The clean Client Dashboard frontend candidate passed final local verification. The footer and legal documents use FoxMatic, and the legal regression checks the approved name and registration wording. Sample account terms are labeled as illustrative and the unverified sales badge was changed to Featured.
- The production journey passed 25 of 25 steps without a reload workaround. Financial fault, retry, cross-tab, reconciliation and PDF/CSV checks passed. Browser, responsive, accessibility, public navigation, Academy Course, authentication restrictions, lint, typecheck and both builds passed.
- Follow-up local performance measurements did not reproduce the larger earlier slowdowns. No further runtime optimization or visual redesign was made. See [client delivery](CLIENT_DELIVERY.md) for measurements, local preview instructions, limitations and the protected Preview recommendation.
- Three unrelated edits remain unstaged and separate from the verified candidate. The local authentication edit has a demo-name mismatch with the shared profile and its edited theme test. Use the clean candidate for demonstration pending separate review.
- Actual client approval, native Safari and physical-device checks, and hosted deployment verification remain pending. No push or deployment was made.

## Phase 4.2.2A corrections and 4.2.2B — Client administration

- Corrected distinct active-live client counts, global directory search matching, chronological recent users with missing dates last, and session-scoped directory navigation state. The correction checkpoint is `8c01464`.
- Added simulated client status management, staff notes, representative assignment, client-specific history and controlled filtered CSV export. See [Super Admin architecture](SUPER_ADMIN.md) for permissions, persistence and backend boundaries.
- Administrative records use separate versioned browser storage. Status changes do not enforce login, trading or payment restrictions. The demo does not grant sales access or change KYC and financial records.
- Isolated service tests passed for permissions, transitions, duplicate and stale operations, notes, assignments, export, malformed records, write failures and unchanged financial snapshots. Directory and platform services, workspace service, financial persistence and synchronization passed.
- Local preview regressions passed for Super Admin foundation, overview, directory, cross-dashboard synchronization, standard production authentication and the client workspace workflow. Homepage and asset checks passed.
- Mobile touch emulation, short viewport, long text and reduced motion passed. The management browser test covers cross-tab conflicts, refresh, filtering, CSV, keyboard dismissal and axe checks. A Windows WebKit focus restoration failure was corrected. Final management workflows passed Chrome, Edge, Firefox and Windows WebKit. Native Safari and physical mobile keyboards remain untested.
- Screenshots are in the ignored `.tools/qa/client-management/` directory. The local demo preview uses port 4233, development uses 5232, and the standard production preview uses 4232. No push, deployment or backend integration was made. Phase 4.2.3 awaits approval.

## Phase 4.2.3 — Super Admin management

- Implemented the administrator directory and details, simulated invitations, profile names, status transitions, role templates and action history. The Super Admin identity is protected. Existing Admin and Sales login permissions remain unchanged.
- Administrator metadata uses its own versioned browser store with operation IDs, version checks, same-origin notifications and Web Locks where available. Browser storage remains editable and cannot provide production authorization or durable auditing. No credentials or email delivery are created.
- PASS for lint, TypeScript, standard and demo builds, 81 asset checks, homepage regression and administrator service tests. Service tests cover independent permissions, invalid templates, protected identity, stale versions, duplicate invitations, storage failures and unchanged financial snapshots with a pending withdrawal.
- PASS for administrator workflows in Chrome, Edge, Firefox and Windows WebKit against the final local demo build. Chrome checked 320–1920px including 820, 821 and 822, touch emulation, reduced motion and axe rules. An accessible button-name issue was fixed and retested.
- PASS for Super Admin overview, client directory, client management services, cross-dashboard KYC and financial synchronization, Client Dashboard and workspace workflows, financial services and standard production demo-login protection. The foundation test initially expected the old upcoming page for Admin Management. Its route assertion was updated and rerun.
- Final demo preview uses port 4234, standard production preview uses 4232 and development uses 5232. Screenshots remain in the ignored `.tools/qa/administrator-management/` directory. Native Safari and physical devices remain untested. No push or deployment was made. Phase 4.2.4 requires separate approval.

## Phase 4.2.4 — Super Admin Sales Team

- Implemented the Sales Team directory and representative details with assigned clients, performance and administrative history. Simulated invitations, profile edits, status changes and client assignments use confirmation dialogs.
- Existing representative IDs and client assignments are preserved. Both management screens use the existing client administration records. New sales metadata uses versioned browser storage. No credentials, emails, partner identities, financial transactions or commission records are created.
- PASS for lint, TypeScript, standard and demo builds, 81 asset checks, homepage regression and focused Sales Team service tests. Financial snapshots with a pending withdrawal and reserved funds remained unchanged.
- PASS for Sales Team workflows in Chrome, Edge, Firefox and Windows WebKit, including shared assignments, cross-tab stale updates, route isolation, keyboard focus and axe checks. Chrome checked widths 320–1920px including 820, 821 and 822, plus touch emulation and reduced motion.
- PASS for Super Admin foundation, overview, directory, client management, administrator management, cross-dashboard synchronization, Client Dashboard, workspace workflow, financial synchronization and standard production demo-auth protection. Financial persistence and shared service tests passed.
- Local demo preview is on port 4235 and standard production preview on 4236. Screenshots and regression logs remain in the ignored `.tools/qa/sales-team/` directory. Native Safari and physical mobile devices remain untested. Browser storage is editable and locking is best effort where Web Locks are unavailable.
- Phase 4.2.5 remains deferred pending approval. No push, deployment or backend integration was performed.

## Phase 4.2.5 — Super Admin Roles & Permissions

- Added the role directory and detail routes, permission matrix, custom template creation, duplication, editing and status controls. Comparison, effective permission and staff assignment previews are available. Protected system templates cannot be edited or escalated.
- The typed catalog limits actions and scopes. Sales previews are limited to assigned resources and own notifications. Financial execution and privileged controls remain locked. Existing session grants remain independent of the preview configuration.
- Role changes and history share a versioned local store with validation, operation IDs, version checks and cross-tab notifications. Web Locks serialize writes where available. Browser history is editable and writes may race without locking.
- PASS for ESLint, TypeScript, production and demo builds, 81 asset checks and homepage regression. Focused role, administrator, sales, client management, directory, platform, workspace and financial service checks passed. Financial snapshots with a pending withdrawal and reserved funds remained unchanged.
- PASS for role workflows in Chrome, Edge, Firefox and Windows WebKit against the final demo build. Chrome covered 320–1920px including 820, 821 and 822, touch emulation, reduced motion, keyboard dismissal, focus and axe checks. Cross-tab stale edits and refresh persistence passed.
- PASS for Super Admin foundation, overview, client directory and management, Admin Management, Sales Team, cross-dashboard synchronization, Client Dashboard and workspace, financial synchronization and standard production demo-auth protection.
- Local demo preview uses port 4238 and standard production preview uses port 4236. Screenshots and logs are in the ignored `.tools/qa/role-management/` directory. Native Safari and physical mobile devices remain untested.
- Staff assignment is preview-only because existing staff contracts cannot safely store custom template references. Production needs server-side policy enforcement and durable auditing. Phase 4.2.6 remains deferred. No push or deployment was performed.

## Phase 4.2.6 — Super Admin Approval Center

- Added the request queue, details, decision confirmation, history and simulated rule configuration. Shared withdrawals, KYC submissions and live creation requests provide the source data. No synthetic pending requests are added.
- Review outcomes are separate local metadata. Source status, balances, reservations, KYC and trading accounts remain unchanged. Critical rules are protected and future policy settings remain previews.
- Versioned storage, operation IDs, source revisions, local write serialization and Web Locks support refresh and cross-tab updates. Without Web Locks, separate tabs can race. Source and review storage are not a single transaction.
- PASS for focused service tests covering authorization, owner mapping, source eligibility, duplicate and stale decisions, protected rules, storage errors and unchanged financial snapshots with reserved funds. PASS for lint, TypeScript, both builds and 81 asset checks.
- PASS for Approval Center workflows in Chrome, Edge, Firefox and Windows WebKit after correcting Escape focus restoration. Chrome covered 320–1920px including 820, 821 and 822, touch emulation, reduced motion and axe checks. Cross-tab conflicts and refresh passed. Screenshots and logs remain in the ignored `.tools/qa/approval-center/` directory. Local demo preview uses port 4240. Native Safari and physical mobile devices remain untested.
- PASS for Super Admin foundation, overview, directory, client and administrator management, Sales Team, roles, cross-dashboard synchronization, Client Dashboard, workspace, financial synchronization, homepage and standard production demo-auth protection. Production needs server-side scope, maker-checker, transactional auditing and separately authorized execution. Phase 4.2.7 remains deferred. No push or deployment was performed.

## Phase 4.2.7 — Super Admin Trading Accounts Management

- Added the trading account directory and account details with shared ownership, financial, transaction and approval projections. The directory supports search, filters, sorting, pagination and responsive cards. Pending live requests remain unprovisioned.
- Administrative flags, notes and restriction or suspension requests are simulated metadata only. Account status, funds, reservations, KYC and authentication remain unchanged. Versioned local storage records events with operation IDs and version checks. Web Locks are used where available.
- PASS for focused service checks, ESLint, TypeScript, production and demo builds, 81 asset validations and homepage regression. Standard production demo authentication protection passed.
- PASS for Super Admin foundation, overview, directory, client and administrator management, Sales Team, roles, Approval Center, cross-dashboard sync, Client Dashboard, workspace and financial synchronization. Shared service checks cover account creation, KYC, deposits, withdrawals, transfers, transaction history and financial persistence. Chrome workflow checks also passed for account creation, KYC, deposits, withdrawals and transfer history.
- Trading account browser QA covered Chrome, Edge, Firefox and Windows WebKit, including 320–1920px widths, 820/821/822px, keyboard focus, cross-tab stale updates, reduced motion and axe checks. Chrome also covered touch emulation and client-created account and withdrawal synchronization.
- Local previews use `http://127.0.0.1:5241/super-admin/trading-accounts` for development and `http://127.0.0.1:4243/super-admin/trading-accounts` for the demo production build. Standard production preview uses port 4242. Screenshots and logs remain in the ignored `.tools/qa/trading-accounts/` directory.
- Browser storage is editable and origin/profile specific. Cross-tab writes can race without Web Locks. Native Safari and physical mobile devices remain untested. Server-side authorization and audit enforcement remain future work. Phase 4.2.8 KYC Management remains deferred. No push or deployment was performed.

## Phase 4.2.9 — Super Admin Deposit Management

- Added the deposit directory, detail sections, source timeline, payment method summary and simulated review controls. Shared deposit requests and account ownership provide the data. Completed totals use source credited amounts in integer minor units, with no contribution from pending requests or transfers.
- Approval Center now includes pending deposit requests under a protected review rule. Follow-up and rejection decisions share its versioned metadata store. Source status, payments, balances, reservations, KYC and ledger movements remain unchanged by review.
- PASS for focused deposit and approval service tests, 17 shared service regressions, ESLint, TypeScript, standard and demo builds, 81 asset checks, homepage regression and standard production demo-auth protection.
- PASS for Chrome, Edge, Firefox and Windows WebKit deposit workflows. Chrome covered 320–1920px including 820, 821 and 822, touch emulation, reduced motion, focus restoration and axe checks. Screenshots and logs remain in the ignored `.tools/qa/super-admin-deposits/` directory.
- Dashboard and financial browser regressions passed. Overview and synchronization assertions were updated for the additional protected rule and pending deposit approval, then rerun successfully. Native Safari and physical mobile devices remain untested.
- Local development uses `http://127.0.0.1:5242/super-admin/deposits` and the demo production preview uses `http://127.0.0.1:4249/super-admin/deposits`. Browser-local data is profile and origin specific. Without Web Locks, separate tabs can race.
- Real payment verification, provider integration and settlement remain deferred. Production requires server authorization, transactional idempotency and durable reconciliation. Withdrawal Management remains deferred to Phase 4.2.10. No push or deployment was performed.

## Phase 4.2.8 — Super Admin KYC & Verification Management

- Added the KYC directory and request details with source-status counts, search, filters, pagination, requirements, fictional sample summaries and review history. Shared verification records and client ownership resolve the queue. Drafts do not enter it.
- Approval Center stores simulated follow-up, rejection and information-request outcomes. These decisions leave source KYC, account eligibility, balances, reservations and transactions unchanged. No documents are uploaded or retrieved, and no client notification is sent.
- Super Admin demo permissions protect reads, reviews and history. Shared version checks, operation IDs and locking protect local review writes where supported. Browser storage is editable and profile/origin specific, and writes may race without Web Locks.
- PASS for focused KYC service checks, shared service regressions, ESLint, TypeScript, standard and demo builds, 81 asset validations, homepage regression and standard production demo-auth protection. Browser workflows cover Chrome, Edge, Firefox and Windows WebKit, including cross-tab updates, keyboard focus, axe checks and responsive widths from 320 to 1920px.
- Local development uses `http://127.0.0.1:5241/super-admin/kyc` and the demo production preview uses `http://127.0.0.1:4246/super-admin/kyc`. Screenshots and logs are in the ignored `.tools/qa/kyc-management/` directory. Native Safari and physical mobile devices remain untested.
- Production requires server-side reviewer authorization, protected document access, durable transactional audit and separately authorized verification transitions. Deposit and Withdrawal Management remain deferred. No push or deployment was performed.

## Phase 4.2.10 — Super Admin Withdrawal Management

- Added the withdrawal directory and details, including recorded amounts, safe demo method information, account availability, reservation state and source timeline. Shared owner-scoped services supply all financial data.
- Review decisions use the existing protected Approval Center workflow. Approval for follow-up and rejection leave the source request, held funds, balances, transfers, KYC and ledger unchanged. Client cancellation remains available through the existing client workflow.
- PASS for focused withdrawal oversight and approval tests, 19 shared service regression suites, ESLint, TypeScript, standard and demo builds, 81 asset checks and homepage regression. Financial snapshots cover held withdrawal and transfer reservations, completed and reconciliation fixtures and rejected over-availability transfers.
- PASS for Chrome, Edge, Firefox and Windows WebKit withdrawal workflows. Chrome covers 320–1920px including 820, 821 and 822, touch emulation, keyboard dismissal and focus restoration, reduced motion and axe checks. Screenshots remain in the ignored `.tools/qa/super-admin-withdrawals/` directory. Native Safari and physical mobile devices remain untested.
- Local development uses `http://127.0.0.1:5250/super-admin/withdrawals`. The final demo preview uses `http://127.0.0.1:4252/super-admin/withdrawals` and standard production preview uses port 4251. Browser-local data is origin and profile specific. Without Web Locks separate tabs can race.
- Production requires server-side financial authorization, durable audit, idempotent payout attempts and reconciliation. No real payout or banking integration is connected. Financial Oversight remains deferred to Phase 4.2.11. No push or deployment was performed.
- The final demo build passed withdrawal workflows in all four browsers. The broader browser regression batch passed except for a financial synchronization timeout during the initial run. That test passed on a standalone rerun. Standard production authentication protection passed.

## Phase 4.S.1 - Foxnance Assistant

- Mounted a single public launcher and lazy native chat dialog. Reused the existing metallic partnership Fox and brand tokens. Preserved the current home-v3 still image, headline animation, ticker and image-failure behavior. The existing homepage test asserts zero video requests, so no hero video failure test applies.
- Added 48 project-based English FAQs, 12 main actions including direct handoff, related links, conversation reset, simulated pending requests and a Sales Agent notification contract. See ASSISTANT.md for sources, storage, ownership, lifecycle, event fields and future integration. No shared inbox, delivery, agent replies or ticket conversion are enabled.
- The demo uses a 30-minute tab session with up to 40 normalized turns. Free text and contact details stay out of storage. Demo sign-in and sign-out clear only the assistant key. Unavailable storage degrades to memory. The standard build directs visitors to Help Centre and Contact Us. The existing enquiry form cannot deliver messages.
- Passed lint, typecheck, standard production build with 81 media checks, local demo build and the assistant service tests. All 22 pre-existing service suites plus financial persistence passed. Chrome regressions passed for Client Dashboard, workspace, notifications, Super Admin, deposits, withdrawals, production protection, palette and ticker. Browser storage sentinels stayed unchanged through handoff and cancellation.
- Chrome demo and Edge standard assistant tests passed 14 viewport cases each, including 320 to 1920 px, landscape and short screens, with touch simulation, keyboard, focus, reduced motion, safe long text, navigation and axe checks. Additional Chrome checks covered 22 public routes and effective viewport sizes for 125%, 150% and 200% zoom. Physical mobile keyboards, actual browser zoom controls, device cutouts and native Safari were not tested.
- Automated browsers were denied loopback network access. Local compiled files were supplied to Playwright requests from disk using an ignored QA helper. The original test:home direct run was blocked. With local routing the live TradingView scripts remained blocked. The final test:home run passed with the existing ticker fixture, zero console errors and zero reported accessibility violations. External feed reliability remains unverified. The local demo was separately opened in the in-app browser.
- Company and signup checks passed Chrome and Edge. Both broader runs stopped at Firefox, which crashed before creating a page even on a standalone retry. WebKit independently opened the Help Centre assistant. Full WebKit workflows remain unverified.
- Development http://127.0.0.1:5261/ and built previews http://127.0.0.1:4262/ (demo) and http://127.0.0.1:4261/ (standard). Local screenshots and the review gallery are in .tools/qa/assistant/Assistant-preview.html. No commit, branch change, push or deployment.

### Assistant visual follow-up

- Replaced the partnership portrait crop and duplicate badge with a generated silver and red Fox headset emblem shared by the floating launcher and chat header. The original website artwork is unchanged. The new transparent 256px WebP is 23,508 bytes.
- The greeting appears after one second, stays six seconds and fades toward the launcher. It returns once after a 5.5-second pause. A session flag limits replays. Dismissal, Escape, scrolling or opening chat stops the sequence. Hover and keyboard focus pause dismissal. Reduced motion shows a single static greeting.
- Chrome and Edge verified the timed greeting, dismissal, focus, touch, reduced motion, reopening and session behavior using local build fixtures. The assistant regression suite passed 14 viewport cases in Chrome demo and Edge standard mode. Added a control-overlap check after visual review at tablet width and verified the launcher and greeting shift clear of the market action. Screenshots are under .tools/qa/assistant/chrome-greeting and msedge-greeting. Physical mobile devices remain untested.

### Greeting visibility correction

- Reproduced the missing greeting on same-tab reload and during the first second of scrolling. The previous session gate and scroll cancellation have been removed. A visible page now starts the greeting after 650 ms on each full load, even with an old seen marker. Hidden tabs resume on visibility and open dialogs or focused form fields defer the greeting. Dismissal still ends the current sequence.
- Chrome and Edge passed tests/assistant-greeting.mjs with a previously seen marker, reloads, early scroll, fade and return, dismissal, keyboard, touch and reduced motion. Used the local compiled demo fixture. Browser storage for conversations is unchanged. No deployment.
## Phase 4.2.11 — Financial Oversight

- Added the financial oversight directory and transaction details with shared owner-scoped financial services. The overview funding cards use the same completion-based live-account definitions. Added daily funding and transfer charts, reservation visibility, simulated consistency observations and permission-controlled CSV export.
- Completed deposits use credits, completed withdrawals use payouts, and net funding subtracts payouts from credits. Fees and transfers are excluded from external funding. Current holds and reconciliation-required source counts span all dates. Legacy samples lack verified completion coverage and are excluded from funding totals. UTC date ranges include the final day.
- PASS for the focused financial oversight service tests and 19 other service suites, including financial persistence, account creation, KYC, deposits, withdrawals, transfers, history, approvals and the assistant. Financial snapshots remain unchanged after review and oversight reads. Batch source reads avoid per-account deposit and withdrawal queries.
- PASS for the final focused browser workflow in Chrome, Edge, Firefox and WebKit. Chrome covered 320–1920px including 820, 821 and 822px, keyboard and reduced-motion behavior, axe checks, CSV, filters, cross-tab changes and recovery. Desktop, tablet, mobile, details, filters, reservations, reconciliation and empty-state screenshots remain in ignored `.tools/qa/financial-oversight/`.
- PASS for lint, TypeScript, standard and demo production builds, homepage regression and 81 asset checks. Standard production rejected demo login and ignored a stored demo session marker. The existing Chrome dashboard, financial workflow and assistant browser regression suites passed. The foundation navigation test initially expected the old upcoming-page back link and passed after updating it for the implemented destination.
- Local development preview is `http://127.0.0.1:5260/super-admin/financial-oversight`. The final demo build is at `http://127.0.0.1:4263/super-admin/financial-oversight`. Standard production preview uses port 4261.
- Financial oversight is read-only. Browser-local storage and synchronization are limited to the same origin and profile. Production needs server authorization, durable audit, bounded queries and independently verified reconciliation evidence. No provider, payout execution or balance adjustment was added. IB & Partners Management remains deferred. No push or deployment was performed.

## Phase 4.2.12 — IB & Partners Management

- Added the partner directory and detail sections for overview, direct referrals, affiliate network, commissions, campaigns and private administrative history. The existing shared partner service supplies the registered profile and its book. Masked referrals remain sample-only.
- Approved unpaid, paid, pending and rejected commission amounts use validated integer USD minor units. No payout, balance movement or source status change is performed. The Approval Center does not support partner decisions.
- Simulated flags, restriction, suspension and reactivation requests and private notes use a separate versioned metadata store. Permission, actor, source revision, operation ID and version checks guard changes. Same-origin events refresh both dashboards. Browser locks are optional and source and metadata writes are not atomic together.
- PASS for focused service tests, shared service regressions, lint, TypeScript, standard and demo builds, homepage and 81 media validations. Standard production rejected demo login and ignored the demo session marker.
- Focused browser checks cover directory and detail navigation, source campaign synchronization, stale confirmation rejection, private notes, keyboard dismissal, focus restoration and responsive widths from 320 to 1920px. Chrome runs axe checks and touch emulation. Screenshots remain in ignored `.tools/qa/partner-management/`.
- PASS for the final demo browser workflow in Chrome, Edge, Firefox and WebKit. Chrome covered touch emulation, axe checks, 320–1920px including 820/821/822px, private notes, stale confirmation and cross-tab campaign updates. WebKit initially exposed missing trigger focus on click; the filter trigger now receives focus explicitly and the final run passed.
- PASS for the existing Chrome overview, directory, administrator, sales, roles, approval, trading account, KYC, deposit, withdrawal, oversight, synchronization, Client Dashboard, partner and assistant browser regressions on the preceding demo build. The final standard build, homepage and focused service checks passed again.
- Development preview uses `http://127.0.0.1:5260/super-admin/partners`. The final local demo preview uses `http://127.0.0.1:4266/super-admin/partners`. Native mobile devices and production partner authorization remain untested. Promotions Management is deferred. No push or deployment was performed.

## Phase 4.2.13 — Promotions & Campaign Management

- Added the Super Admin campaign directory and detail screens, draft creation, duplication, editing, UTC schedules, eligibility configuration, versioned terms, participation and benefit oversight, and administrative history.
- Client and admin share the resolved seed and versioned campaign catalog. Existing participation and benefit records retain their references and accepted terms. Drafts and hidden campaigns remain outside the public library.
- Publication requires a local simulated request, approval and a separate publish or resume action. Approval Center promotion rules remain preview-only. Editing paused or draft campaigns invalidates prior review. No cash, credit, payment, commission or real benefit execution is connected.
- PASS for focused service tests, shared service regressions, lint, TypeScript, standard and demo builds, homepage and 81 asset validations. Standard production rejected demo login and ignored a stored demo session marker.
- PASS for Chrome, Edge, Firefox and WebKit publication, participation, pause, terms and cross-tab workflows. Chrome covered 320–1920px including 820/821/822px, touch emulation and axe checks. Visual QA corrected date input normalization, tablet cards, editor close positioning and review text layout.
- Existing Chrome dashboard, client promotions, partner, financial, approval, role, sales and assistant regressions passed. The foundation test initially expected an upcoming page for Promotions; its updated route assertion passed on rerun.
- Development preview uses `http://127.0.0.1:5260/super-admin/promotions`. The final demo preview uses `http://127.0.0.1:4270/super-admin/promotions`. Screenshots stay in ignored `.tools/qa/promotion-management/`. Browser-local storage is limited to one origin and profile, and tabs can race without Web Locks. Production authorization, durable audit and separate reviewers remain future work. Reports & Analytics and CMS are deferred.
## Phase 4.2.14 — Reports & Analytics

- Added the platform reporting dashboard, source-backed library, configuration,
  snapshot preview, PDF/CSV exports and local generation history.
- Shared financial oversight defines completed live funding and coverage.
  Current counts, reservations and simulated review outcomes remain separate.
- Platform permissions are checked at route, generation, data and export
  boundaries. Client reporting remains owner-scoped. Report snapshots stay in
  memory and local history stores metadata only.
- Focused service and browser tests cover permissions, shared data, exports,
  responsive widths, accessibility and same-origin history updates. Browser
  storage is limited to one profile and origin. Production requires server
  authorization and durable audit. CMS remains deferred.
## Phase 4.2.15 — CMS & Website Content

- Added a structured editorial CMS for the homepage, About Us, Help Centre
  and Academy hero descriptions, plus the About Us introduction.
- Added authenticated previews using public components, draft editing,
  comparison, review, explicit local publication, scheduling and restoration.
- Legal content, trading specifications, navigation and bundled artwork
  remain code-managed. The media library is read-only.
- CMS permissions are separate from preview role policies. Browser-local
  versions and history use revision checks and Web Locks where available.
  Scheduled changes are evaluated by an open demo app. Production requires
  server authorization, independent review and durable publication services.

## Phase 4.2.16 — System Settings

- Added typed administrative settings, category review and reset, local
  configuration history and read-only security, financial and integration
  summaries. Client preferences and financial rules remain unchanged.
- Directory page-size and report-period defaults apply to new views.
  Administrative date display uses regional settings. Number and
  notification preferences are explicitly preview-only.
- Settings require Super Admin demo permissions. Version checks, operation
  IDs and optional Web Locks protect local writes. Same-origin tabs share
  revisions; browser storage is not a production audit or security boundary.
- PASS for lint, TypeScript, standard and demo builds, homepage, 81 asset
  checks, focused settings service and standard production authentication.
  Existing Chrome Super Admin, Client Dashboard, workspace and assistant
  regressions passed on the local demo build.
- Settings browser workflows cover 320–1920px including 820/821/822px,
  keyboard dismissal, focus restoration, same-origin updates, session
  switching and touch emulation. Chrome includes an axe accessibility scan.
  Screenshots are kept in ignored `.tools/qa/system-settings/`.
- The original MetaTrader Firefox test still FAILS its console assertion
  after an immediate reload reports an Inter font download warning.
  The separate cold-load and font-ready warm-reload diagnostic passed.

## Phase 4.2.17 — Activity Logs & Administrative Audit Viewer

Implemented the read-only Super Admin activity directory and event details,
source-qualified aggregation, filters, CSV export and source permission checks.
The viewer uses existing browser-local histories and adds no writable audit
store. See SUPER_ADMIN.md for coverage, privacy and backend requirements.
ESLint, TypeScript, standard and demo builds, asset validation and homepage
regression passed. The focused audit service and browser workflows passed in
Chrome, Edge, Firefox and WebKit. Responsive widths from 320 to 1920, including
820/821/822, were checked. Chrome axe checks passed. Existing Super Admin,
Client Dashboard and financial service regressions passed, including financial
synchronization and production authentication protection.

The original MetaTrader Firefox test still fails its console assertion on an
Inter font download warning during immediate reload. The separate cold-load,
warm-reload and immediate-reload diagnostic reported no errors. No assertions
were weakened. Screenshots remain outside Git in `.tools/qa/activity-audit`.

## Phase 4.2.18 — Notifications Management & Operational Inbox

- Added the Super Admin notification directory and detail routes, with a shared
  header bell and sidebar unread count. Read-state actions are explicit and
  scoped to the demo administrator recipient.
- Pending Approval Center requests and existing administrative audit events
  provide the inbox data. Client notifications, business records and review
  decisions remain separate. System Settings notification preferences remain
  preview-only.
- Added service tests for authorization, deduplication, filtering, storage
  failures, recipient isolation and financial preservation. Browser tests
  cover responsive layouts, keyboard and touch interaction, cross-tab updates,
  navigation and client inbox isolation.
- Screenshots are outside Git in `.tools/qa/platform-notifications/`.
  Browser-local state is not a production delivery or security boundary.
- Lint, TypeScript, standard and demo builds, 81 asset checks, homepage and
  production demo-auth protection passed. Focused service tests and existing
  Super Admin, Client Dashboard and financial regressions passed. The original
  financial synchronization test passed on an isolated rerun after initial
  timeouts. Chrome accessibility checks reported no violations.
- The original MetaTrader Firefox test still fails its console assertion on
  an Inter font download warning during immediate reload. The separate cold
  and warm font diagnostic passed. The MetaTrader assertions remain unchanged.

## Phase 4.2.19 — Final Super Admin integration

- Recorded a clean `dashboard-review` baseline at `ce3b22a`.
- Verified all 18 sidebar destinations and added an integrated browser check
  for direct routes, responsive widths, search, refresh and navigation.
- Corrected search detail links and WebKit pointer navigation. Search and
  overview now respect the relevant resource permissions. Unavailable overview
  values remain unavailable instead of being read under broader access.
- Restricted Approval Center projections and history to the corresponding
  resource permissions. Live account decisions also require trading account
  review permission.
- Final lint, TypeScript, standard build, demo build, homepage and 81-file
  asset validation passed. Standard production demo-auth protection passed.
  The focused service suite passed after an isolated rerun of the platform
  service test following a host memory allocation failure.
- Integrated route checks passed in Chrome, Edge, Firefox and WebKit. The
  checks cover 320–1920px including 820/821/822px. Chrome, Edge and Firefox
  accessibility scans passed. WebKit's accessibility scan crashed and was
  not counted as a pass. Native Safari and physical devices were not tested.
- The original MetaTrader Firefox test failed its console assertion on the
  Inter font warning after immediate reload. The separate cold/warm font
  diagnostic passed. The original test and its assertions were unchanged.
- Representative screenshots are outside Git in
  `.tools/qa/final-integration/screenshots/chrome/`.
- The first integrated Chrome scan crashed under memory pressure and passed
  on a lean rerun. WebKit initially closed the search menu before click
  navigation. The corrected interaction passed the WebKit rerun.
- The initial concurrent browser runs reported allocation errors and
  navigation timeouts. Isolated reruns passed for Approval Center, deposits,
  withdrawals, financial oversight, platform reports, CMS and the Client
  Dashboard. The earlier failures remain recorded in the local QA logs.
- The Client Workspace and original financial synchronization workflows also
  passed on isolated reruns. Other full browser workflows were not rerun in
  this phase after the time-limited priority pass. Their service checks and
  integrated route checks passed. The initial broad browser pass covered
  foundation, overview, synchronization, directory, client management,
  administrators, sales, roles, approvals, trading accounts and KYC.
