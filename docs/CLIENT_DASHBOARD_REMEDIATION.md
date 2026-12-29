# Client Dashboard remediation and regression report

Phase 4.1.13F. Branch dashboard-review. Implementation and verification started from b32ef63, which follows the audited application baseline 3c427d2. The pre-existing working changes in demoAuthentication.ts and dashboard-theme.mjs were excluded from the verification snapshot and preserved in the working tree. A later change to hosted-demo.mjs for Super Admin testing was also left untouched and excluded. The legal wording present at b32ef63 was preserved.

## Before and after

| Audit finding | Before | Remediation and evidence |
| --- | --- | --- |
| FX-02 · Withdrawal persistence | A storage failure returned an accepted result. A $100.00 reservation appeared in memory, then disappeared after reopening the repository. | The same fault returned a retryable error and left reserved funds at $0.00. The shared ledger persists one complete record before it confirms a financial mutation or emits an event. The fault suite covers submission, cancellation, deposit credit, payout settlement and transfer. A failed cancellation or payout preserves its existing hold. Replays return the previously saved result without another movement. |
| FX-01 · Deposit detail | A completed deposit and its notification were visible elsewhere while the open receipt stayed Pending. | Open deposit receipts subscribe to funding revisions. Updates follow the same-tab financial event and same-origin storage events. Review selections remain in the form during a revision refresh. Permanent browser coverage exercises write faults and the successful retry in two open tabs. |
| FX-03 · Historical chart | The Jan 29, 2025 sample point changed from $5,320.50 to $5,446.00 after a current-period deposit. | Portfolio and account chart history use the fixed illustrative source. The date caption identifies the sample’s end date. Current equity still updates on settlement. The chart supports tap inspection alongside the existing keyboard and pointer controls. |
| FX-04 · Cross-tab controls | A profile edit remounted the overview and reset the Demo Accounts tab and 1W range. Broad revisions also remounted the account directory. | Revisions refresh data in place. The overview, directory and detail keep valid selections across successful refreshes. Browser tests verify that overview controls and directory search survive updates from another tab. |
| FX-05 · Notification source isolation | A malformed workspace record blocked financial notices with a general load error. | Mandatory notices continue alongside a workspace availability indicator. Promotional notices are withheld when consent preferences cannot be read. Existing read markers and owned destinations are preserved. |
| FX-06 · Unknown client route | A typo displayed planned-module messaging. | The Client fallback displays Page not found and a way back to Dashboard. Future-role placeholders retain their own state. |
| FX-07 · Withdrawal amount labels | History showed a $257.00 debit and Reports showed $250.00 principal under similarly worded labels. | History now identifies the debit and the report, PDF and CSV identify the principal. Fees and values retain their original calculation and field meanings. |
| QA-01 · Academy Course | The suite waited for a Login heading. The shared dialog title was Log in. | The test locates the exact shared heading. Course and quiz assertions are preserved. |

## Shared service follow-through

Account creation and KYC had the same memory-only confirmation pattern. Their versioned stores now report failures and retry with the same request key. A Partner storage read failure now surfaces rather than being treated as an empty record before a write. Support, preferences, promotions and notification read-marker writes already report thrown browser write failures. Their separate records, test fixtures and normal behavior are retained. The scope-specific revision listeners count change events once per store. Financial notification projection reads one ledger snapshot for the three kinds of activity. Super Admin application files were outside the change.

Browser storage remains simulation data. Browsers with Web Locks coordinate supported same-origin tabs. A browser without Web Locks has no cross-tab atomicity guarantee. No new schema version, runtime dependency, provider integration or permission model was introduced.

## Verification results

| Check | Result |
| --- | --- |
| Static checks and builds | ESLint, TypeScript, standard production build, demo production build and all 81 production media validations passed. Homepage regression passed. |
| Services | Account creation, KYC, deposits, withdrawals, transfers, history, partners, reports, promotions, notifications, workspace and Super Admin service suites passed. Financial fault injection and independent reconciliation passed. |
| Persistence and synchronization | Permanent Chrome coverage passed for failed writes, retained retry references, duplicate prevention and same-tab and cross-tab receipt updates. Account creation and KYC browser error suites also passed. |
| Client journey | All 25 steps passed against a local production preview with synthetic reviewer and fee fixtures. Step 07 changed the open receipt to Completed without a reload. The separate step 21 refresh verified persistence. No uncaught page errors were recorded. |
| Financial reconciliation | Seven logical records produced four signed movements. Final account balances were $1,219.80 and $3,623.45, with $5,123.25 aggregate equity. Cancellation and confirmed failure released holds. An uncertain payout retained its hold until settlement. |
| PDF and CSV | Independent parsing matched all 3 statement, 42 commission and 6 journey references across both formats. The PDFs contained 2, 11 and 3 pages respectively. The separate reconciliation CSV contained 7 unique references. Representative PDF pages were rendered and inspected. |
| Browser and responsive | Overview, Reports and workspace passed Chrome, Edge, Firefox and Windows WebKit. Other Client workflows passed Chrome. The 67-route sample covered 825 width checks without page overflow. The 821 px overview table measured 454 px in a 476 px panel. Actual Chrome 200% zoom passed six routes. |
| Accessibility and design | Axe found no violations in 26 sampled states. Keyboard navigation, chart values, drawer focus return, touch chart inspection and reduced motion passed. Desktop, tablet and phone captures were inspected. Existing glass effects and public assets remain in place. |
| Authentication | Local Preview allowed the four synthetic roles and rejected invalid credentials. The Production-policy build rejected demo login even with the demo flag enabled. Super Admin boundary suites passed. |
| Public hover regression | The unchanged Accounts and Trading Conditions suites passed their desktop and touch checks in Chrome, Edge, Firefox and Windows WebKit. |

## Performance comparison

Three local Chrome runs per CPU setting used the same 1440 × 900 production-preview method as the audit. The machine was an Intel i5-7300U with 8 GB RAM. These are lab medians without artificial network latency.

| Measurement | Before | After |
| --- | ---: | ---: |
| Dashboard cold LCP, native CPU | 520 ms | 568 ms |
| Dashboard cold LCP, 4× CPU throttle | 920 ms | 846 ms |
| Dashboard cold CLS | 0.085 | 0.090 |
| Sign-in to balances, native CPU | 964 ms | 968 ms |
| Sign-in to balances, 4× CPU throttle | 1,062 ms | 1,213 ms |
| KYC route, 4× CPU throttle | 965 ms | 730 ms |
| Portal entry, gzip | 38,444 B | 38,725 B |
| Public entry, gzip | 122,017 B | 122,013 B |

The revision store removes duplicate listeners and notification projection reads the ledger once per collection. Timings were mixed and some became slower. The small sample does not establish a field performance improvement. The [full comparison](../.tools/qa/client-remediation/PERFORMANCE.md) includes route timings and raw measurement links.

## Execution history

The initial browser approval was declined with `Automatic approval review failed: workspace routing discovery failed`. It did not execute and supplied no application test result. A standard workspace retry built the isolated preview but Chromium could not access loopback. An authorized local run then completed the journey. Earlier development-fixture navigation timeouts and the initial harness naming error are retained in the logs. The final journey used an isolated production build and authorized synthetic review transitions. No production route or permission bypass was added.

At Phase 4.1.13F, the existing legal-footer assertion expected the former entity name. Phase 4.1.13G aligned it with the owner-approved FoxMatic wording. The public hover suites passed on the authorized rerun.

## Local Git handoff

Source and permanent tests were committed as `8102434`. The documentation commit records this report and the architecture and progress updates. The branch is five commits ahead of its local `origin/dashboard-review` tracking reference after the documentation commit. The unrelated changes in `demoAuthentication.ts`, `dashboard-theme.mjs` and `hosted-demo.mjs` remain unstaged. No remote push or deployment was performed.

## Permanent regression entry point

Run **npm run test:financial-integrity** with the project’s existing local Chrome and Playwright setup. The unit test uses synthetic reads and writes. The browser test starts an isolated loopback Vite server, injects storage faults on the demo ledger only and uses a disposable context. It covers retry keys, duplicate clicks and settlement, balance movements, a peer-tab reservation and both live deposit receipts.

## Verification evidence

The report separates service checks, shared-role tests, existing browser suites and synthetic fault/journey harnesses. Logs, screenshots, raw measurements and sample exports are local in **.tools/qa/client-remediation/**. Baseline artifacts are under **.tools/qa/client-final-audit/**.

- [Before audit and remediation plan](../.tools/qa/client-final-audit/FOXNANCE_CLIENT_DASHBOARD_AUDIT.md)
- [Regression evidence](../.tools/qa/client-remediation/REGRESSION.md)
- [25-step client journey](../.tools/qa/client-remediation/journey.json)
- [Independent finance reconciliation](../.tools/qa/client-remediation/reconciliation.json)
- [Export verification](../.tools/qa/client-remediation/export-verification.json)
- [Responsive and axe matrix](../.tools/qa/client-remediation/routes-browser.json)
- [Actual Chrome zoom](../.tools/qa/client-remediation/actual-browser-zoom.json)
- [Before and after performance](../.tools/qa/client-remediation/PERFORMANCE.md)
- [Final Git status](../.tools/qa/client-remediation/logs/git-final.txt)

## Remaining limitations and approval checkpoint

Native Safari, physical devices, hosted Vercel and real account, KYC, payment and MT5 integrations remain unverified. The original dashboard design attachment was unavailable during the audit. Historical opening and closing statements still indicate unavailable balances. The client owns confirmation of the legal entity wording and commercial policies. Preview measurement is local and uses synthetic data.

Phase 4.1.13G completed final local frontend verification. Client acceptance and hosted verification remain pending. See [client delivery](CLIENT_DELIVERY.md). No push or deployment was performed.
