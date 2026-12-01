export const GUIDES = [
  {
    id: 'indian-vehicle-plate-anatomy',
    title: 'Parsing Indian Standard & Bharat Series (BH) Registration Plates',
    seoTitle: 'Parsing Standard & BH Plates — India RTO API',
    summary:
      'How /v1/rto/parse breaks down standard SS-RR-LL-NNNN registration marks, Delhi single-digit codes, and pan-India BH series plates without RC owner lookups.',
    readTime: '5 min read',
    category: 'Plate Parsing',
    date: '2026-12-01',
    keywords: ['indian number plate parser', 'bh series format', 'rto code lookup api'],
    sections: [
      {
        heading: 'Four-Part Standard Format vs. Bharat Series',
        content:
          'Under Section 41 of the Motor Vehicles Act and Central Motor Vehicles Rules (CMVR), standard Indian registration marks combine a two-letter State/UT prefix, a one- or two-digit RTO number, an optional one- to three-letter series, and a four-digit serial (0001 to 9999). Since 2021, Bharat Series (BH) plates use YY BH NNNN XX where YY is the registration year.',
      },
      {
        heading: 'Delhi Single-Digit Codes & Zero-Padding',
        content:
          'Plates issued in Delhi frequently omit the leading zero before the vehicle class letter (for example DL1CAA1234 instead of DL01CAA1234). The /v1/rto/parse endpoint normalizes single-digit RTO numbers to two digits (DL-01, Mall Road) before matching the Parivahan Analytics office master. Live vehicle RC owner names, chassis numbers, and e-Challan records are not provided.',
        code: 'curl "https://rto-directory-api.vercel.app/v1/rto/parse?number=DL1CAA1234"',
      },
      {
        heading: 'Handling Bharat Series (BH) Plates',
        content:
          'Because BH registrations are valid nationwide without state re-registration, /v1/rto/parse returns plate_type: "bharat_series", registration_year, serial, and series with office: null rather than inventing a home RTO.',
        code: 'curl "https://rto-directory-api.vercel.app/v1/rto/parse?number=22BH1234AA"',
      },
    ],
  },
  {
    id: 'odisha-telangana-state-code-aliases',
    title: 'Resolving Odisha (OD/OR) & Telangana (TG/TS) Legacy Plate Prefixes',
    seoTitle: 'Odisha OD/OR & Telangana TG/TS Aliases — RTO API',
    summary:
      'Why Vahan backend tables still index Odisha as OR while plates carry OD, how Telangana shifted from TS to TG in 2024, and how the API resolves both.',
    readTime: '4 min read',
    category: 'Data Normalization',
    date: '2026-12-01',
    keywords: ['od or rto code', 'tg ts telangana rto', 'uttarakhand ua uk code'],
    sections: [
      {
        heading: 'Why Vahan Codes and License Plates Diverge',
        content:
          'In MoRTH Parivahan Analytics, Odisha offices remain keyed under stateCode: "OR" (such as OR-02 Bhubaneswar), even though vehicles registered since 2011 display OD-02 on plates. Similarly, Telangana switched new registrations from TS to TG in 2024, Uttarakhand migrated from UA to UK, and Dadra & Nagar Haveli merged with Daman & Diu under DD (replacing legacy DN).',
      },
      {
        heading: 'Dual-Prefix Lookup & State Endpoints',
        content:
          'Every office record carries both code (its Vahan key) and plate_code (its physical registration prefix), plus an aliases array. Querying /v1/rto/lookup/OD-02 or /v1/rto/lookup/TS-09 resolves cleanly without forcing callers to maintain custom state translation tables.',
        code: 'curl "https://rto-directory-api.vercel.app/v1/rto/lookup/OD-02"\ncurl "https://rto-directory-api.vercel.app/v1/rto/lookup/TS-09"',
      },
      {
        heading: 'Listing State Offices by Canonical or Legacy Code',
        content:
          'Both /v1/rto/states/OD and /v1/rto/states/OR return all 39 Odisha transport offices, while /v1/rto/states/TS maps transparently to TG. Physical street addresses and telephone numbers are unavailable in the open Parivahan Analytics feed and are not exposed.',
        code: 'curl "https://rto-directory-api.vercel.app/v1/rto/states/OD"',
      },
    ],
  },
  {
    id: 'vahan-office-categories-explained',
    title: 'Filtering Standard Plate RTOs vs. Unit Offices & Fitness Centers',
    seoTitle: 'Vahan Office Categories & Filtering — India RTO API',
    summary:
      'Understanding the 1,676 offices in Vahan: 1,225 standard two-digit plate RTOs alongside Unit Offices, State Transport Authorities, and Fitness Testing Centers.',
    readTime: '4 min read',
    category: 'Architecture & Filters',
    date: '2026-12-01',
    keywords: ['vahan office master', 'rto unit office', 'fitness testing center rto'],
    sections: [
      {
        heading: 'Why Parivahan Analytics Lists 1,676 Offices',
        content:
          'The official MoRTH Parivahan Analytics json_rtos endpoint enumerates every administrative node tracked in Vahan 4 across 36 States and Union Territories. Alongside 1,225 standard two-digit plate-issuing RTO/ARTO/DTO/RTA offices, it includes 117 Unit Offices (UO / MVI), 29 State Transport Authorities (STA), 1 border checkpost, and 176 authorized fitness testing centers and automated tracks with 3-digit internal codes.',
      },
      {
        heading: 'Using ?plate_only=true for Dropdowns & Forms',
        content:
          'When populating an automotive registration form or insurance quote selector, pass ?plate_only=true to restrict results to standard two-digit plate-issuing registration offices and omit fitness tracks and unit sub-offices.',
        code: 'curl "https://rto-directory-api.vercel.app/v1/rto/states/MH?plate_only=true"',
      },
      {
        heading: 'Text Search & Provenance Verification',
        content:
          'Free-text search ranks exact code matches first, followed by prefix and office-name matches. Check /v1/rto/meta for the snapshot SHA-256 digest and attribution details; scheduled automatic refresh is not included.',
        code: 'curl "https://rto-directory-api.vercel.app/v1/rto/search?q=pune"\ncurl "https://rto-directory-api.vercel.app/v1/rto/meta"',
      },
    ],
  },
];
