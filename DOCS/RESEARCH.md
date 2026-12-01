# Candidate: Indian Vehicle Registration (RTO) Codes & Regional Transport Office Directory API

Date: 2026-09-25
Researched by: api-idea-scout (discovery mode)

## Idea

A keyless REST API serving India's complete Regional Transport Office (RTO) directory and vehicle registration code system (e.g., `MH-12` -> Pune, Maharashtra; `KA-01` -> Koramangala/Bangalore Central, Karnataka; `DL-01` -> Mall Road, Delhi). Sourced from the Ministry of Road Transport and Highways (MoRTH) / Parivahan Sewa, the API provides state-wise RTO codes, office locations, district jurisdiction, official contact details, vehicle category series issued, and an automated vehicle number parser utility.

Developers building automotive platforms, car rental apps, parking management tools, logistics/fleet trackers, insurance quote generators, and used-vehicle marketplaces (Spinny, Cars24, CarDekho) constantly need to parse registration marks (e.g. `MH12AB1234`) and identify the issuing RTO, district, and state. Today, developers either pay steep per-call fees to commercial RC verification APIs (Cashfree, Surepass, Perfios) or rely on incomplete, unmaintained CSV files scattered across GitHub.

## Data source

Primary source:
- Ministry of Road Transport and Highways (MoRTH) / Parivahan Sewa (`https://parivahan.gov.in`):
  - State Transport Departments Directory & RTO Office Master.
  - Vahan National Portal location master records.

Secondary & Catalog Source:
- Open Government Data Platform India (`data.gov.in`) & DataMeet / India-Codes open datasets:
  - Consolidations of state transport department gazetted RTO codes.

Sources:
- https://parivahan.gov.in
- https://morth.nic.in
- https://data.gov.in

## License findings

**Parivahan (MoRTH) Copyright Policy** (`https://parivahan.gov.in`):
> "Material featured on the Parivahan portal may be reproduced free of charge in any format or media without requiring specific permission, provided the material is reproduced accurately and not used in a derogatory or misleading context. If the material is published or issued to others, the source must be prominently acknowledged."

The directory of public administrative offices and official vehicle code prefixes is open government information explicitly permitted for free reproduction with attribution under the Ministry's standard copyright policy.

Criterion 1 is a clean **pass**.

## Duplication check

- **public-apis GitHub repository & public-apis.io**: Searched for `RTO`, `vehicle registration`, `Parivahan`, `transport India`. Zero public APIs exist.
- **Direct web search (`"RTO code" API India free`, `"vehicle registration" RTO API`)**: 
  - Commercial providers (Cashfree, Perfios, Surepass, CarInfo, RapidAPI) offer paid "Vehicle RC Verification" APIs that look up vehicle owner details and RC status on a per-credit basis. These are expensive, require business KYC, and are overkill for simply resolving an RTO code or district.
  - No hosted, free, keyless REST API serves RTO directory data or code lookups.
- **GitHub search**:
  - Found several static CSV/JSON dumps (e.g., `India-Codes/csv/RTO.csv`, Gists, and unmaintained apps like `rto-code-app`), but no active, hosted REST service with CORS, endpoints, or a queryable schema.
  - Community forums and StackOverflow threads repeatedly show developers asking for an API to parse Indian registration numbers into RTO details without paying for RC verification APIs.

Criterion 2 is a clean **pass**.

## Update cadence

- New RTO offices, split jurisdictions, and new registration code series (e.g., when new administrative districts are created such as Vijayanagara in Karnataka `KA-71`, or Malerkotla in Punjab `PB-91`) are notified periodically via State Gazette notifications.
- The underlying directory changes infrequently (a handful of new RTOs gazetted annually across the country).
- While suitable for periodic verification and quarterly refresh, there is no published fixed government release SLA for directory revisions. Per the strict evaluation rules of `api-idea-scout`, this must be recorded as unconfirmed rather than assumed.

Criterion 3 is **unconfirmed**.

## Scope sketch

A clean, 5-endpoint v1:
- `GET /v1/rto/lookup/{code}` — Lookup by RTO code (e.g. `MH-12` -> returns Pune RTO, address, district, state, zone).
- `GET /v1/rto/states` — List all 36 States and Union Territories with state codes and total RTO counts.
- `GET /v1/rto/states/{state_code}` — List all registered RTOs within a specific state (e.g. `MH`, `KA`, `DL`).
- `GET /v1/rto/search?q=pune` — Free-text search by city, district, or office name.
- `GET /v1/rto/parse?number=MH12DE1432` — Utility endpoint that parses an Indian vehicle registration plate string, validates syntax, extracts state and RTO series, and returns full issuing office details.

Data volume: ~1,100 RTOs across India, ~500 KB flat JSON or SQLite database. Directly comparable to `calendar-api` and `lgd-admin-hierarchy-api`.

Criterion 4 is a clean **pass**.

## Scorecard

| # | Criterion | Result |
|---|---|---|
| 1 | Data source exists & is legally redistributable | **pass** — Parivahan / MoRTH copyright policy explicitly allows free reproduction with attribution. |
| 2 | Not already well-served | **pass** — No free hosted REST API exists; commercial APIs charge per RC lookup, and open-source alternatives are unhosted static CSVs. |
| 3 | Sane update cadence | **unconfirmed** — Administrative code additions are gazetted periodically as districts reorganize, but without a published fixed schedule. |
| 4 | Buildable v1 scope | **pass** — ~1,100 RTO records across 5 endpoints; perfectly suited for lightweight Node.js + Express backend. |
| 5 | Awesome-list submission fit | **pass** — Completely keyless, CORS-enabled, HTTPS, root route 200, zero auth. |

## Verdict: go

Verdict is `go` (Criteria 1, 2, and 5 pass; Criterion 3 is unconfirmed, mirroring `lgd-admin-hierarchy-api`). High practical developer utility across India's automotive, travel, and logistics developer community.

## Criterion 1 Re-Verification (2026-12-01)

Live verification during build handoff (`2026-12-01`) surfaced an important distinction between the main Parivahan portal and the Parivahan Analytics portal:

- **`https://parivahan.gov.in/content/website-policies`** (`200 OK`) currently states: *"Content featured on this website may be reproduced partly or fully, free of charge, after taking proper permission by sending a mail to Web Information Manager (wim[dot]rth[at]nic[dot]in)."* Therefore, `parivahan.gov.in` pages requiring prior emailed permission are **not** used as the ingestion path.
- **`https://analytics.parivahan.gov.in/analytics/copyright`** (`200 OK`, `© 2026 Government of India. This Website belongs to Ministry of Road Transport & Highways (MoRTH) Government of India`) explicitly states:
  > *"Material featured on this site may be reproduced free of charge in any format or media without requiring specific permission. This is subject to the material being reproduced accurately and not being used in a derogatory manner or in a misleading context. Where the material is being published or issued to others, the source must be prominently acknowledged. However, the permission to reproduce this material does not extend to any material on this site, which is explicitly identified as being the copyright of a third party."*
- **Pinned Live Ingestion Path (verified `200 OK`, `2026-12-01`):**
  1. `https://analytics.parivahan.gov.in/analytics/publicdashboard/vahan` — enumerates all **36** States and Union Territories (`stateCode`, e.g., `AN`..`WB`).
  2. `https://analytics.parivahan.gov.in/analytics/json_rtos?stateCode=<STATE>` — official JSON endpoint returning all **1,676** active MoRTH / Vahan registering offices, regional transport authorities, unit offices, and authorized fitness/testing centers across all 36 States/UTs (`id`, `rtoCode`, `rtoName`, `stateCode`).

Criterion 1 remains **pass** exclusively on the **`analytics.parivahan.gov.in`** official MoRTH/NIC JSON feed + explicit open reproduction policy with prominent source attribution.
