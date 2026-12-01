# Implementation Plan: Indian Vehicle Registration (RTO) Codes & Directory API (`rto-directory-api`)

Date: 2026-12-01
Workflow: Direct TDD execution (`superpowers:test-driven-development`) inside `E:\OSC\api-projects\projects\rto-directory-api\`.

## Phase 1: Project Manifest & Server Skeleton
- Write `package.json` (Node >=22, `"type": "module"`, Express 5, `cors`, `express-rate-limit`, `npm run verify`).
- Write `vercel.json` (`"framework": "vite"`, `bom1`, `includeFiles: "data/rto/**"`, explicit page rewrites + `/v1/(.*)` -> `/api/index.js`).
- Write `api.json` conforming to `pipeline/manifest/api-manifest.schema.json` (`deploy.*` null pre-deploy, `repo` null, `routes` `[]`).
- Write `api/index.js` entrypoint for Vercel Serverless.

## Phase 2: Ingestion & Normalization (`ingest/`) — TDD
- Write `ingest/test/normalize.test.js` covering:
  - State extraction from `analytics.parivahan.gov.in` HTML (36 States/UTs).
  - Code normalization (`MH` + `1` -> `MH-01` / `MH01`; `TN` + `612` -> `TN-612` / `TN612`; stripping trailing `- STATECODE` from `rtoName`).
  - Office categorization (`registration_office`, `unit_office`, `state_transport_authority`, `checkpost`, `fitness_testing_center`) and `is_standard_plate_code`.
  - State alias metadata (`OR` <-> `OD`, `TG` <-> `TS`, `UK` <-> `UA`, `DD` <-> `DN`).
- Implement `ingest/lib/normalize.js` and `ingest/ingest.js`, run live ingestion from `https://analytics.parivahan.gov.in`, and verify generated `data/rto/offices.json`, `data/rto/states.json`, `data/rto/meta.json`.

## Phase 3: Express 5 `/v1` API & Plate Parser (`backend/`) — TDD
- Write `backend/test/plateParser.test.js` and `backend/test/api.test.js` covering:
  - Standard plates (`MH12DE1432`, `MH-12-DE-1432`, `DL1CAA1234`, `OD02AB1000`, `TS09PA1234`), Bharat Series (`22BH1234AA`), invalid syntax (`400`), unknown state/RTO (`404`).
  - All endpoints: `GET /`, `GET /health`, `GET /v1/rto/states`, `GET /v1/rto/states/:state_code`, `GET /v1/rto/lookup/:code`, `GET /v1/rto/search?q=`, `GET /v1/rto/parse?number=`, `GET /v1/rto/sources`, `GET /v1/rto/meta`.
  - Validation (`400` missing/bad params, `404` unknown state/code with valid state list, CORS `*`, `X-Content-Type-Options: nosniff`, `Cache-Control: no-store` on `/health`).
- Implement `backend/src/lib/plateParser.js`, `backend/src/rto-service.js`, `backend/src/app.js`, `backend/src/index.js`.

## Phase 4: React 18 + Vite 5 SSG Portal (`frontend/`)
- Scaffold `frontend/` with `react-router-dom@^6.28.0`, `Space Grotesk` / `Plus Jakarta Sans` / `JetBrains Mono` typography, HSRP & Gazette Transport Ledger palette (`#F6F7F4` / `#134287` / `#A8580A`).
- Build reusable `Navbar`, `Footer`, `StatusBadge`, `JsonViewer`, `CodeSnippet`, `CustomSelect`, `ErrorBoundary`.
- Build pages: `HomePage` (live HSRP Plate Decoder + State/Office Directory), `DocsPage`, `PlaygroundPage`, `GuidesPage` (3 technical guides), `StatusPage`, `NotFoundPage`.
- Wire `scripts/build-snapshot.mjs`, `scripts/og-image.mjs`, `scripts/prerender.mjs` (emits `dist/404.html`, `sitemap.xml`, `robots.txt`), `scripts/verify-seo.mjs`, `scripts/snapshot.test.mjs`, `scripts/ssr.test.mjs`, `scripts/after-build/*.test.mjs`.

## Phase 5: Verification, Quality Gates (§4d), and Local Runtime Verification (§4e)
- Run `npm run verify`, `manifest.js validate`, and pipeline offline checks (`portal-routing-config`, `docs-route-parity`, `guide-claims`).
- Run all 4 §4d gates (`no-ai-slop`, `no-ai-slop-writing`, `security-review`, `prod-bug-auditor`) and fix any findings.
- Run §4e live local server HTTP checks (`curl` / node) + headless Chromium Playwright across desktop (`1280x800`) and mobile (`390x844`) for all routes + 404 + interactive flows.
- Stop at `prod-audit-passed` in `IDEA-LOG.md` per §5 (do not deploy or submit PRs).
