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

- `no-ai-slop attempt 1: STARTED`
- `no-ai-slop-writing attempt 1: STARTED`
- `security-review attempt 1: STARTED`
- `prod-bug-auditor attempt 1: STARTED`

