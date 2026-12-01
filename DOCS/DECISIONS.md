# Decisions Log

Decisions for `rto-directory-api`. Written before the code that follows them.

## 2026-12-01 — Scaffold & Criterion 1 Re-Verification

- **Project location:** `E:\OSC\api-projects\projects\rto-directory-api\` (slug `rto-directory`), standalone git repo on `main`, matching sibling repos inside `E:\OSC\api-projects\projects\`.
- **Tech stack:** Node.js >=22 + Express 5 (`"type": "module"`), `cors`, `express-rate-limit`, React 18 + Vite 5 + `react-router-dom@^6.28.0` per `CONVENTIONS.md` and `DOCS/SEO-AND-INDEXING-GUIDE.md`.
- **Criterion 1 Re-Verification (Live Ingestion Path):**
  - `https://parivahan.gov.in/content/website-policies` (`200 OK`) now requires emailing `wim[dot]rth[at]nic[dot]in` for prior permission, so `parivahan.gov.in` pages are **not** used.
  - `https://analytics.parivahan.gov.in/analytics/copyright` (`200 OK`) explicitly grants open reproduction without requiring specific permission (*"Material featured on this site may be reproduced free of charge in any format or media without requiring specific permission... Where the material is being published or issued to others, the source must be prominently acknowledged"*).
  - **Pinned v1 Ingestion Scope:** v1 ingests exclusively from `https://analytics.parivahan.gov.in/analytics/publicdashboard/vahan` (all 36 States/UTs) and `https://analytics.parivahan.gov.in/analytics/json_rtos?stateCode=<STATE>` (**1,676** official MoRTH/Vahan offices across 36 States/UTs). Street addresses, phone numbers, email addresses, and live RC owner/challan lookups are excluded (`not_provided`) because the open JSON endpoint does not expose office contact details and RC owner records are private personal data under India's DPDP Act / NTR Data Sharing Policy.
