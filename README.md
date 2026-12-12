# India RTO Directory & Vehicle Registration API

Free, keyless REST API serving India's official Regional Transport Office (RTO) directory and vehicle registration plate parser from MoRTH / NIC Parivahan Analytics.

## Coverage & Scope

- **1,676** active transport offices across all **36** States and Union Territories (`1,225` standard two-digit plate RTOs, `117` Unit / MVI offices, `29` State Transport Authorities, `1` border checkpost, `176` authorized fitness testing centers, and `128` other sub-offices).
- **Zero-auth, keyless JSON** under `/v1` with open CORS (`*`), `100 req / 15 min / IP` rate limiting, and state prefix alias support (`OD`/`OR`, `TG`/`TS`, `UK`/`UA`, `DD`/`DN`).
- **Not provided:** physical street addresses, phone numbers, email contacts, and live RC owner/challan records.

## Endpoints

- `GET /` — API metadata (or HTML portal when `Accept: text/html`)
- `GET /health` — Service health & dataset counts (`Cache-Control: no-store`)
- `GET /v1/rto/states` — All 36 States/UTs with office counts
- `GET /v1/rto/states/:state_code` — Offices in a State/UT (`?plate_only=true`, `?category=`, `?q=`, `?limit=`, `?offset=`)
- `GET /v1/rto/lookup/:code` — Single office lookup (`MH-12`, `MH12`, `OD-02`, `TS-09`, `TN-612`)
- `GET /v1/rto/search?q=...` — Free-text search across codes, names, and states
- `GET /v1/rto/parse?number=...` — Standard (`MH12DE1432`, `DL1CAA1234`) and Bharat Series (`22BH1234AA`) plate parser
- `GET /v1/rto/sources` — Upstream source & copyright attribution
- `GET /v1/rto/meta` — Snapshot timestamp, SHA-256 digest, and category counts

## Source & License

Sourced from the Ministry of Road Transport and Highways (MoRTH) / National Informatics Centre (NIC) **Parivahan Analytics** portal (`https://analytics.parivahan.gov.in/analytics/publicdashboard/vahan`) via `json_rtos`, under the [Parivahan Analytics Copyright Policy](https://analytics.parivahan.gov.in/analytics/copyright), which permits free reproduction without prior permission with prominent source attribution.

## Development & Verification

```bash
npm install
npm run ingest
npm test
npm run verify
npm start
```

## Licence

Code: MIT (see LICENSE). Data: MoRTH / Parivahan Analytics Copyright Policy (https://analytics.parivahan.gov.in/analytics/copyright — free reproduction without prior permission with prominent source attribution)

Attribution: Ministry of Road Transport and Highways (MoRTH) / National Informatics Centre (NIC), Parivahan Analytics Portal

<!-- identity:start -->
## Built by

Built and maintained by [Shrinivas Nemagoudar](https://www.shrinivasn.com/) ([GitHub](https://github.com/shrinivas-sn)). Why this API exists, and how to report a bug, a data error or a feature request: [About page](https://rto-directory-api.vercel.app/about).
More free India data APIs by Shrinivas Nemagoudar: [23 more on the About page](https://rto-directory-api.vercel.app/about#more-apis).
<!-- identity:end -->
