# Design Spec: Indian Vehicle Registration (RTO) Codes & Directory API (`rto-directory-api`)

Date: 2026-12-01
Status: Approved (`design-approved`)

## 1. Domain & Problem Statement
Developers building fleet trackers, parking gates, logistics dispatchers, EV charging portals, and insurance quote forms need a fast, keyless way to resolve Indian Regional Transport Office (RTO) codes (such as `MH-12`, `KA-01`, `DL-01`, `OD-02`, `TG-09`) and parse registration numbers (`MH12DE1432`, `DL1CAA1234`, `22BH1234AA`) without paying per-call fees to commercial RC-verification providers or relying on unmaintained, unlicensed GitHub CSVs.

## 2. Live Data Source & License (Re-verified 2026-12-01)
- **Primary & Sole Ingestion Path:** MoRTH / NIC **Parivahan Analytics** (`https://analytics.parivahan.gov.in`):
  - State index: `https://analytics.parivahan.gov.in/analytics/publicdashboard/vahan` (enumerates all 36 States and Union Territories).
  - RTO JSON feed: `https://analytics.parivahan.gov.in/analytics/json_rtos?stateCode=<STATE>` (1,676 official offices across all 36 States/UTs).
- **License:** `https://analytics.parivahan.gov.in/analytics/copyright` explicitly permits free reproduction in any format or media without requiring specific permission, provided material is reproduced accurately, not used in a derogatory or misleading context, and the source (MoRTH / NIC Parivahan Analytics) is prominently acknowledged.
- **Explicit Exclusions (`not_provided`):**
  - Street addresses, telephone numbers, and email contacts (not exposed in the open `json_rtos` feed).
  - Live RC owner details, challans, insurance, and fitness expiry (protected personal data under DPDP Act 2023 / NTR Data Sharing Policy).
  - Automated periodic refresh cron (RTO office additions are gazetted infrequently without a fixed SLA; manual `npm run ingest` re-syncs the snapshot).

## 3. Data Model & Architecture
- **Storage:** Committed normalized JSON (`data/rto/offices.json`, `data/rto/states.json`, `data/rto/meta.json`) loaded once at cold start into in-memory `Map` indexes (`O(1)` lookup by code/alias, indexed state buckets). Chosen over SQLite/Postgres because 1,676 records (~450 KB) load in `<10 ms` with zero native binary or external DB dependencies on Vercel `bom1`.
- **Code Normalization & State Aliases:**
  - Canonical code format: `<STATE>-<PADDED_NUM>` (e.g., `MH-01`, `MH-12`, `TN-612`), plus `code_compact` (`MH01`, `MH12`, `TN612`).
  - Plate prefix mapping: Vahan uses `OR` for Odisha while plates use `OD`; Telangana uses `TG` (post-2024) with legacy plates `TS`; Uttarakhand uses `UK` with legacy `UA`; Dadra & Nagar Haveli and Daman & Diu uses `DD` with legacy `DN`. Both `/v1/rto/lookup/:code`, `/v1/rto/states/:state_code`, and `/v1/rto/parse` resolve canonical and legacy prefixes seamlessly.
- **Office Categorization (`office_category`):**
  - `registration_office`: Standard RTO/ARTO/DTO/RTA/RLA/SRTO offices.
  - `unit_office`: Unit Offices and MVI sub-offices (`UO`, `UNIT OFFICE`, `MVI Office`).
  - `state_transport_authority`: State Transport Authority / HQ offices (`STA`, `RTA TC`).
  - `checkpost`: Border enforcement checkposts.
  - `fitness_testing_center`: Authorized fitness centers, automated testing stations, and tracks (`rtoCode > 99`).
  - `is_standard_plate_code`: `true` when `rto_code_num <= 99` and `office_category === 'registration_office'`.

## 4. API Surface (`/v1`, `CONVENTIONS.md` Envelope)
- `GET /` — API metadata JSON (or HTML portal when `Accept: text/html`).
- `GET /health` — Service health & dataset counts (`Cache-Control: no-store`).
- `GET /v1/rto/states` — All 36 States/UTs with canonical code, plate prefix, legacy aliases, and office counts.
- `GET /v1/rto/states/:state_code` — Offices in a state (`?category=`, `?plate_only=true|false`, `?limit=`, `?offset=`). Unknown state returns `404` with valid state codes.
- `GET /v1/rto/lookup/:code` — Lookup single office by RTO code (`MH-12`, `MH12`, `OD-02`, `TS-09`). Invalid syntax returns `400`; unknown code returns `404`.
- `GET /v1/rto/search?q=...` — Free-text search across code, office name, and state (`q` required -> `400` if missing).
- `GET /v1/rto/parse?number=...` — Parse Indian standard (`MH12DE1432`, `DL1CAA1234`) and Bharat Series (`22BH1234AA`) plates (`number` required -> `400` if missing or invalid syntax; `404` if valid syntax but unknown state/RTO).
- `GET /v1/rto/sources` — Source attribution, license text, and exclusion list.
- `GET /v1/rto/meta` — Dataset counts, SHA-256 fingerprint, and fetch timestamp.

## 5. Visual Identity ("HSRP & Gazette Transport Ledger")
- Light-mode only, distinct from commercial RC SaaS dashboards (dark/purple/orange) and sibling portals:
  - Canvas `#F6F7F4`, Surface `#FFFFFF`, Alt Band `#EAECEF`, Ink `#14181F`, Muted `#4A5568`, Border `#D2D8E0`
  - Primary Accent: IND HSRP Cobalt `#134287`; Secondary Accent: Milestone Ochre `#A8580A`; Signal Green `#146C43`
  - Fonts: `Space Grotesk` (headings), `Plus Jakarta Sans` (body), `JetBrains Mono` (`tabular-nums` codes & plate tokens)
- Pages (`react-router-dom@^6.28.0`, SSG prerendered + `dist/404.html`): `/`, `/docs`, `/playground`, `/guides`, `/guides/:id`, `/status`, `*` (404).
- Signature `/` widget: Interactive Indian Registration Plate Decoder alongside a filterable State & Office Directory table.
