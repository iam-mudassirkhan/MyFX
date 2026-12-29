# Phase 4.1.13G · Client delivery

## Scope and approval

The release candidate is the Client Dashboard frontend with the delivery corrections. Verification used an isolated snapshot of the committed application and the delivery changes. Three unrelated working-tree edits are preserved separately and are excluded from the release candidate. Client acceptance and hosted verification remain pending.

FoxMatic Financial Services Limited is the owner-approved frontend entity name. The footer and legal disclosure already use this name. The legal regression now checks the same full wording and registration number. No other legal terms or Foxnance branding changed. Independent verification of legal and commercial statements remains with the client.

The account badge now reads “Featured” in place of an unverified sales claim. Account creation labels funding and leverage values as samples requiring client approval. The existing account options, values and visual treatment are unchanged.

## Local demonstration

Use a fresh browser profile or clear only the local demo site data before a new demonstration. Existing browser data is retained by design. Never enter real credentials, identity documents or payment information.

For the verified candidate, create a clean detached worktree after the delivery commits. This keeps the three unrelated local edits out of the demonstration.

```powershell
$release = git rev-parse HEAD
git worktree add --detach ..\Foxnance-client-review $release
Set-Location ..\Foxnance-client-review
```

Run the development preview from that worktree in PowerShell.

```powershell
npm.cmd ci
npm.cmd run dev -- --host 127.0.0.1 --port 5173
```

Open [development sign-in](http://127.0.0.1:5173/sign-in).

For a separate production-mode demo build, use another terminal.

```powershell
$env:VITE_DASHBOARD_DEMO = 'true'
node node_modules/vite/bin/vite.js build --outDir .tools/client-demo-dist
Remove-Item Env:VITE_DASHBOARD_DEMO
node node_modules/vite/bin/vite.js preview --outDir .tools/client-demo-dist --host 127.0.0.1 --port 4185
```

Open [local production-mode demo sign-in](http://127.0.0.1:4185/sign-in). This separate local build enables synthetic access. For the standard production build, leave the demo flag unset or false.

```powershell
npm.cmd run build
npm.cmd run preview -- --host 127.0.0.1 --port 4173
```

Open [standard production preview](http://127.0.0.1:4173/sign-in). Demo login is disabled in the standard build.

| Demo role | Email | Password |
| --- | --- | --- |
| Client | client@foxnance.com | 123456 |
| Super Admin | superadmin@foxnance.com | 123456 |
| Admin | admin@foxnance.com | 123456 |
| Sales | sales@foxnance.com | 123456 |

For the client demonstration, sign in as Client, review the overview and account details, visit the funds and verification screens, and inspect reports, notifications and support. Use only the provided sample choices. Funding, identity review, balances and security actions are simulated. A pending request does not move real money. No live payment, MT5, identity verification or server authentication is connected. The frontend does not provide a real security boundary.

## GitHub handoff

Review the committed candidate and the separate local edits first.

The verified application and test corrections are in local commit `43ea6e8`. The delivery documentation is in the following local commit on `dashboard-review`. The three unrelated edits remain unstaged.

```powershell
git status --short --branch
git log -4 --oneline
git diff --stat
```

The unrelated edits in `src/dashboard/demoAuthentication.ts`, `tests/dashboard-theme.mjs` and `tests/hosted-demo.mjs` remain local. Review them separately before ever committing them. Do not use `git add .` for this handoff.

The separate authentication edit names the client Samar Khan while the shared demo profile still renders John Doe. The edited theme test expects Samar Khan and fails in that working copy. The verified clean candidate consistently uses John Doe. Use the detached worktree above for the demonstration and resolve the separate edit with its owner before merging it.

After authorization, confirm that `dashboard-review` is a Preview branch in Vercel and push the committed HEAD to the matching GitHub branch.

```powershell
git push origin HEAD:refs/heads/dashboard-review
```

This pushes commits only. If the branch is configured as the production branch, stop and choose a separately approved non-production review branch first. A non-fast-forward rejection requires review of the remote changes.

## Vercel review and production release

1. In the Vercel project, connect the intended GitHub repository. Select the Vite framework preset, repository root, `npm ci` as the install command, `npm run build` as the build command and `dist` as the output directory.
2. In Project Settings, confirm the Production branch differs from `dashboard-review`. Enable access to System Environment Variables so the build receives `VERCEL_ENV`.
3. For a protected client review, set `VITE_DASHBOARD_DEMO=true` for Preview only, preferably limited to the review branch. Leave `VITE_LOGIN_PATH` unset for that demo. Enable Deployment Protection for the Preview and invite the client through the configured protection mechanism. Use an authenticated or appropriately scoped share link.
4. Push the review branch after authorization. If environment settings changed, create a new Preview deployment from the same commit. Open its generated protected URL at `/sign-in`. Check the homepage, legal documents, client deep links, refresh, media and demo access. Confirm the displayed revision and protection before sharing.
5. Keep the Production value of `VITE_DASHBOARD_DEMO` unset or `false`. Configure a real same-origin `VITE_LOGIN_PATH` only when a reviewed backend is ready. That setting alone does not connect the dashboard to a real session. Do not place secrets in `VITE_` variables.
6. After explicit client and release approval, open a GitHub pull request from the review branch into the verified Production branch, review the committed diff and merge it. The Git integration can then create a Production deployment. Verify its revision, public routes, assets, legal wording and that demo sign-in is rejected. Keep the hosted result and client approval recorded separately.

The application rejects demo authentication in hosted Production even if the flag is accidentally true. The Preview flag still enables all four fictional roles, so protection must be enabled before sharing. `vercel.json` provides route rewrites and the build emits public route entries. The local checks cannot establish hosted routing, access protection, domain configuration or deployment success.

Vercel documentation covers [system environment variables](https://vercel.com/docs/environment-variables/system-environment-variables), [deployment protection](https://vercel.com/docs/deployment-protection), [Git deployments](https://vercel.com/docs/git) and [rewrites](https://vercel.com/docs/routing/rewrites).

## Verification and limitations

The clean candidate passed ESLint, TypeScript, standard and demo production builds, and validation of 81 production media files. The 25-step production-mode journey passed without a deposit reload workaround or page errors. Storage fault injection verified that failed withdrawals do not confirm or reserve funds, retries retain their request identity, duplicate submissions do not duplicate movements, and open deposit details update across tabs. Account creation and KYC storage-failure retries also passed.

Independent integer-cent reconciliation covered seven logical records and four movements, including fees, cancellation, uncertain payouts and transfers. PDF and CSV verification matched 3 statement, 42 commission and 6 journey references without duplicates. The respective PDFs contained 2, 11 and 3 pages. A separate seven-row reconciled CSV also passed.

The regression matrix covered the client workflows, public pages, Academy Course, role boundaries and demo authentication restrictions. Chrome, Edge, Firefox and Windows WebKit passed the dashboard, reports and workspace checks. The broader responsive audit covered 67 route samples and 825 viewport checks, with 26 axe states, keyboard and touch checks, and actual 200% browser zoom. Three initial development fault-test runs used the wrong process mode and timed out. The unchanged tests passed with development mode restored.

Local deployment-readiness checks covered 117 route paths, the configured rewrites and entry assets. Scanning the production text assets found no obsolete legal name. The standard production build rejects demo sign-in, including when the demo flag is set in the hosted-policy simulation. Preview simulation passed the four fictional roles.

Local evidence lives in `.tools/qa/client-delivery/` and is excluded from Git. The final production checks and earlier broader matrix are recorded in `logs/final-candidate-status.jsonl` and `logs/verification-status.jsonl`. The three development-mode retries are in `logs/final-checks.jsonl`. Independent results are in `journey-final.json`, `reconciliation.json`, `export-verification.json`, `routes-browser.json` and `readiness.json`.

The previous three-run lab reported slower native Accounts navigation and throttled Reports, Settings and sign-in. A targeted follow-up alternated the audit and release production previews in six fresh Chrome contexts per CPU setting. The table shows median elapsed milliseconds on the same local machine.

| Route or action | Audit 1× | Release 1× | Audit 4× | Release 4× |
| --- | ---: | ---: | ---: | ---: |
| Sign-in to balances | 918.5 | 910.0 | 1176.3 | 1075.2 |
| My Accounts | 91.8 | 83.2 | 278.6 | 281.7 |
| KYC Verification | 391.5 | 390.9 | 791.5 | 520.7 |
| Reports | 397.3 | 397.8 | 613.0 | 530.9 |
| Support | 390.1 | 385.1 | 534.6 | 542.3 |
| Settings | 387.5 | 392.3 | 483.9 | 491.7 |

The larger slowdowns did not reproduce in this follow-up. The measurements include browser automation and heading readiness. They do not measure real network or field performance. No further application optimization or visual change was justified. The existing scoped revision listeners and single ledger read per notification collection remain in place.

## Delivery checkpoint

The verified clean Client Dashboard frontend is complete for a local synthetic demonstration. Client acceptance, legal and commercial confirmation, and hosted deployment verification are pending. No GitHub push or Vercel deployment was performed.

Native Safari, physical devices, hosted protection and real network behavior remain unverified. Browser storage and frontend role guards provide demonstration behavior only. Browsers without Web Locks cannot guarantee cross-tab serialization. Historical opening and closing balances remain unavailable without a complete ledger. Real identity, authorization, KYC, payments, MT5, security operations and audited financial processing require a backend. PDF export has a limited glyph set and browser-side scale constraints.
