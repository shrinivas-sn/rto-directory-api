# Decisions Log

Decisions for `rto-directory-api`. Written before the code that follows them.

## 2026-12-01 — Scaffold & Criterion 1 Re-Verification

- **Project location:** `E:\OSC\api-projects\projects\rto-directory-api\` (slug `rto-directory`), standalone git repo on `main`, matching sibling repos inside `E:\OSC\api-projects\projects\`.
- **Tech stack:** Node.js >=22 + Express 5 (`"type": "module"`), `cors`, `express-rate-limit`, React 18 + Vite 5 + `react-router-dom@^6.28.0` per `CONVENTIONS.md` and `DOCS/SEO-AND-INDEXING-GUIDE.md`.
- **Criterion 1 Re-Verification (Live Ingestion Path):**
  - `https://parivahan.gov.in/content/website-policies` (`200 OK`) now requires emailing `wim[dot]rth[at]nic[dot]in` for prior permission, so `parivahan.gov.in` pages are **not** used.
  - `https://analytics.parivahan.gov.in/analytics/copyright` (`200 OK`) explicitly grants open reproduction without requiring specific permission (*"Material featured on this site may be reproduced free of charge in any format or media without requiring specific permission... Where the material is being published or issued to others, the source must be prominently acknowledged"*).
  - **Pinned v1 Ingestion Scope:** v1 ingests exclusively from `https://analytics.parivahan.gov.in/analytics/publicdashboard/vahan` (all 36 States/UTs) and `https://analytics.parivahan.gov.in/analytics/json_rtos?stateCode=<STATE>` (**1,676** official MoRTH/Vahan offices across 36 States/UTs). Street addresses, phone numbers, email addresses, and live RC owner/challan lookups are excluded (`not_provided`) because the open JSON endpoint does not expose office contact details and RC owner records are private personal data under India's DPDP Act / NTR Data Sharing Policy.

## 2026-12-01 — Design & Data Contract Decisions (Stage 4a)

- **Code Canonicalization & Legacy Plate Aliases:**
  - Canonical format `<STATE>-<NUM>` (2-digit zero-padded for `1..99`, e.g., `MH-01`, `MH-12`, and raw digits for `>= 100`, e.g., `TN-612`, `AN-201`), plus `code_compact` (`MH01`, `MH12`).
  - Alias mapping bridges plate prefixes and Vahan state codes: `OD` <-> `OR` (Odisha), `TS` <-> `TG` (Telangana), `UA` -> `UK` (Uttarakhand), `DN` -> `DD` (DNH & DD).
- **Office Categorization (`ingest/lib/normalize.js`):**
  - Preserves all 1,676 official MoRTH/Vahan rows with `office_category` (`registration_office`, `unit_office`, `state_transport_authority`, `checkpost`, `fitness_testing_center`) and `is_standard_plate_code` (`rto_code_num <= 99 && office_category === 'registration_office'`), avoiding silent data loss while letting consumers filter to plate-issuing RTOs.
- **Storage Choice (Committed Normalized JSON + In-Memory `Map` Indexes):**
  - ~1,676 records (~450 KB JSON) load in `<10 ms` at cold start with zero external DB or native SQLite ABI issues on Vercel Serverless (`bom1`).
- **API Endpoints (`/v1`):**
  - `GET /`, `GET /health`, `GET /v1/rto/states`, `GET /v1/rto/states/:state_code`, `GET /v1/rto/lookup/:code`, `GET /v1/rto/search`, `GET /v1/rto/parse`, `GET /v1/rto/sources`, `GET /v1/rto/meta`.
- **Visual Identity (HSRP & Gazette Transport Ledger):**
  - Differentiated from commercial RC SaaS dashboards and all 13 sibling portals: Alabaster Roadway `#F6F7F4`, Card `#FFFFFF`, Asphalt Band `#EAECEF`, Highway Charcoal `#14181F`, IND HSRP Cobalt `#134287`, Milestone Ochre `#A8580A`, Active Signal `#146C43`, Hairline `#D2D8E0`.
  - Typography: `Space Grotesk` (headings), `Plus Jakarta Sans` (body), `JetBrains Mono` (`tabular-nums` codes & plates). Light-mode only, zero eyebrow labels, zero centered hero stack, zero emoji icons, max 110ms transitions disabled under `prefers-reduced-motion`.
- **Manifest (`api.json`):** `deploy.*` is `null`, `repo` is `null`, `routes` is `[]`, and `submission.targets` is `[]` pre-deploy.
- **Build Workflow Choice (Stage 4b/4c):** Executing directly via TDD (`superpowers:test-driven-development`) inside `E:\OSC\api-projects\projects\rto-directory-api\`.

## 2026-12-01 — Quality Gates & Verification Audit (Stage 4d & 4e)

- **`no-ai-slop` attempt 1: PASS** (fixed `15px` mobile `/` horizontal overflow in `frontend/src/styles/global.css` by adding `min-width: 0; max-width: 100%` on grid children/cards/inputs and full-width mobile filter controls; HSRP & Gazette Transport Ledger palette `#F6F7F4` / `#134287` / `#A8580A` / `#146C43`, `Space Grotesk` + `Plus Jakarta Sans` + `JetBrains Mono`, zero eyebrow labels, zero centered hero stack, zero emoji icons, immutable domain records).
- **`no-ai-slop-writing` attempt 1: PASS** (audited `README.md`, `frontend/src/content/guidesData.js`, `DocsPage.jsx`, `pageMeta.js`; zero banned phrases, active voice, concrete counts `1,676` offices / `1,225` standard plate RTOs / `36` States/UTs; trimmed 3 guide `seoTitle` strings to `<= 60` chars so `verify:seo` passed with `0 errors, 0 warnings`).
- **`security-review` attempt 1: PASS** (`app.disable('x-powered-by')`, `X-Content-Type-Options: nosniff`, `cors({ origin: '*' })`, `express-rate-limit` `100 req / 15 min / IP`, `Cache-Control: no-store` on `/health`/429/500, `/guides/:id` regex `^[a-z0-9-]+$`, `PlaygroundPage` `sanitizeRelativePath` blocking external URLs/protocol-relative paths, zero secrets committed).
- **`prod-bug-auditor` attempt 1: PASS** (verified `MH-99` real record vs `MH-89` 404 test, bounded pagination `1..500`/`1..100`, strict query validation `400`/`404` envelopes, and 8-dimension scorecard: Security Pass, Error Handling & Resilience Pass, Observability Pass, Test Coverage & CI Pass, Scalability/Performance Pass, Deployment Hygiene Pass, Data Integrity Pass, Docs/Operability Pass).
- **Verification & Offline Pipeline Probes:**
  - `npm run verify`: PASS (`18/18` ingest+backend tests across 3 suites, `3/3` frontend snapshot+SSR tests, `1/1` dist build test, `verify:seo` `8 pages from the sitemap, 0 errors, 0 warnings`).
  - `manifest.js validate`: `valid: E:\OSC\api-projects\projects\rto-directory-api\api.json`.
  - Offline probes: `portal-routing-config` PASS, `guide-claims` PASS, `no-localhost-source` PASS (`27` files).
- **Live Local Runtime & Chrome Playwright (`§4e`):**
  - Protocol checks: `GET /` (`200` JSON `offices: 1676` & HTML `text/html`, `CORS *`, `nosniff`, no `X-Powered-By`), `GET /health` (`200`, `Cache-Control: no-store`), `12/12` `/v1/rto/*` routes (`200` JSON, `CORS *`), `400 MISSING_PARAM` (`/v1/rto/search`), `404 UNKNOWN_STATE` (`/v1/rto/states/ZZ`), `404` JSON (`/v1/missing`), `404` HTML (`/__missing_page__`).
  - Headless Chrome Playwright (`1280x800` desktop & `390x844` mobile): `9/9` routes `0px` horizontal overflow, `0` console/page/5xx errors, interactive flows verified on `/` (`DL1CAA1234` -> `DL-01 MALL ROAD`, `#state-filter` `MH` -> `AKLUJ` & `MH-12`), `/playground` (`Parse 22BH1234AA` -> `HTTP 200 bharat_series`), and `/status` (`Operational`, `1,676`).
- **Pending (Stage 5+ — stopped at `prod-audit-passed` per `api-idea-scout` §5):** Live Vercel deployment, GitHub repo creation/push, post-deploy `run-checks.js --stage production` + `prod-site-auditor`, `firecrawl-monitor`, and `public-apis` PR submission (awaiting owner go-ahead).

## 2026-12-01 — Live Deployment & Verification (Stage 5)

- **GitHub & CI:** Created public repo `https://github.com/shrinivas-sn/rto-directory-api`, pushed `main`, verified GitHub Actions `ci.yml` (`46641032926`) **PASS**.
- **Vercel Production (`bom1`):** Deployed via `vercel --prod --yes` (`dpl_8WEEKiPDickyvYibKD8j1Fv8fG5S`) to `https://rto-directory-api.vercel.app`.
- **Live Verification:** `run-checks.js --stage production` **12/14 PASS** (`1` WARN `no-localhost-source` in `DOCS/DECISIONS.md` log; `gsc-file` deferred awaiting owner Search Console token), `verify-seo.mjs --live https://rto-directory-api.vercel.app` (`8` pages, `0 errors, 0 warnings`), and live `prod-site-auditor` HTTP probes (`200`, `CORS *`, `nosniff`, `X-Frame-Options: DENY`, `Cache-Control: no-store` on `/health`, `400`/`404` envelopes, real `404` on `/__prod_probe_404__`) **PASS**.
- **`public-apis` Submission:** `run-checks.js --stage pre-pr --target public-apis/public-apis` **8/8 PASS**; opened PR [#9717](https://github.com/public-apis/public-apis/pull/9717) (`shrinivas-sn:add-rto-directory-api` -> `public-apis:master`).
- **Pending (owner-gated):** `firecrawl-monitor` watch on `https://analytics.parivahan.gov.in/analytics/copyright` and Search Console HTML verification (`gsc-file`) post-merge.

## 2026-12-01 — Statewide Registration Series (`AP-39`)

- **Andhra Pradesh (`AP-39`):** Official source fetched from AP Transport Department homepage (`https://www.aptransport.org/images/pdf/go-ms-no-54-transport-roads-and-buldings-dt-31-10-2018.pdf`, Government of Andhra Pradesh, Transport, Roads and Buildings (Tr.I) Department, G.O.Ms.No.54 dated `31-10-2018`).
  - Quote: `"Amendment to Andhra Pradesh Motor Vehicles Rules, 1989 by substituting the First Schedule under Rule 80 of Andhra Pradesh Motor Vehicles Rules, 1989- Preliminary Notification – Issued."` and First Schedule table: `"All Registering Authorities | 39 and subsequent numbers"`.
  - Recorded in committed `data/rto/statewide-series.json`; `/v1/rto/parse` returns `200` with `office_category: "statewide_series"` and `rto: null` (plus `office: null`) when `AP-39` is parsed.
- **Telangana (`TG` / `TS`):** Checked `https://www.transport.telangana.gov.in/html/registration-districtcodes.html` and `https://analytics.parivahan.gov.in/analytics/json_rtos?stateCode=TG` on 2026-12-01. Telangana assigns district-specific codes (`TS01`–`TS38` / `TG1`–`TG38`) rather than a single statewide series; `TS` → `TG` aliases already resolve to individual offices.

