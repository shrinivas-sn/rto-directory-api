import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { parseStateOptions, normalizeDataset } from './lib/normalize.js';

const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const RAW_DIR = path.join(ROOT_DIR, 'ingest', 'raw');
const DATA_DIR = path.join(ROOT_DIR, 'data', 'rto');

const DASHBOARD_URL = 'https://analytics.parivahan.gov.in/analytics/publicdashboard/vahan';
const JSON_RTOS_URL = 'https://analytics.parivahan.gov.in/analytics/json_rtos';
const COPYRIGHT_URL = 'https://analytics.parivahan.gov.in/analytics/copyright';

async function fetchWithRetry(url, attempts = 3) {
  let lastError;
  for (let i = 1; i <= attempts; i += 1) {
    try {
      const res = await fetch(url, {
        headers: {
          'User-Agent': 'rto-directory-api-ingest/0.1 (MoRTH Parivahan Analytics open attribution)',
          Accept: 'application/json, text/html;q=0.9',
        },
        signal: AbortSignal.timeout(20000),
      });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status} for ${url}`);
      }
      return res;
    } catch (err) {
      lastError = err;
      if (i < attempts) {
        await new Promise((resolve) => setTimeout(resolve, 600 * i));
      }
    }
  }
  throw lastError;
}

export async function runIngest() {
  const dashboardRes = await fetchWithRetry(DASHBOARD_URL);
  const dashboardHtml = await dashboardRes.text();
  const stateOptions = parseStateOptions(dashboardHtml);
  if (stateOptions.length < 36) {
    throw new Error(`Expected >= 36 states/UTs from Parivahan Analytics, got ${stateOptions.length}`);
  }

  const rawOffices = [];
  for (const state of stateOptions) {
    const url = `${JSON_RTOS_URL}?stateCode=${encodeURIComponent(state.vahan_code)}`;
    const res = await fetchWithRetry(url);
    const rows = await res.json();
    if (!Array.isArray(rows)) {
      throw new Error(`Expected array from ${url}`);
    }
    rawOffices.push(...rows);
  }

  await fs.mkdir(RAW_DIR, { recursive: true });
  await fs.writeFile(
    path.join(RAW_DIR, 'parivahan-rtos-raw.json'),
    JSON.stringify({ fetched_at: new Date().toISOString(), states: stateOptions, offices: rawOffices }, null, 2),
  );

  const { states, offices } = normalizeDataset(stateOptions, rawOffices);
  const fetchedAt = new Date().toISOString();
  const sha256 = crypto.createHash('sha256').update(JSON.stringify({ states, offices })).digest('hex');

  const categoryCounts = offices.reduce((acc, row) => {
    acc[row.office_category] = (acc[row.office_category] || 0) + 1;
    return acc;
  }, {});

  const meta = {
    dataset: 'india-rto-directory',
    fetched_at: fetchedAt,
    snapshot_year: Number(fetchedAt.slice(0, 4)),
    sha256,
    attribution:
      'Ministry of Road Transport and Highways (MoRTH) / National Informatics Centre (NIC), Parivahan Analytics Portal',
    license: {
      short: 'MoRTH Parivahan Analytics Open Copyright Policy',
      url: COPYRIGHT_URL,
      terms:
        'Material featured on analytics.parivahan.gov.in may be reproduced free of charge in any format or media without requiring specific permission, provided it is reproduced accurately, not used in a derogatory or misleading context, and prominently attributed.',
    },
    source: {
      name: 'MoRTH / NIC Parivahan Analytics',
      dashboard_url: DASHBOARD_URL,
      endpoint_url: `${JSON_RTOS_URL}?stateCode=<STATE>`,
      copyright_url: COPYRIGHT_URL,
    },
    scope: 'All 36 States & Union Territories active in Vahan 4 / Parivahan Analytics (RTOs, ARTOs, DTOs, Unit Offices, STAs, Checkposts, and Authorized Fitness Testing Centers)',
    not_provided: [
      'RTO physical street addresses, phone numbers, and email contacts (not exposed in the open Parivahan Analytics json_rtos feed)',
      'Live vehicle RC owner names, chassis/engine numbers, insurance status, or e-Challan records (protected personal data under DPDP Act 2023)',
      'Scheduled automatic refresh cron (RTO office additions are gazetted infrequently without a fixed SLA; refreshed via npm run ingest)',
    ],
    counts: {
      states: states.length,
      offices: offices.length,
      standard_plate_offices: offices.filter((o) => o.is_standard_plate_code).length,
      categories: categoryCounts,
    },
  };

  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(path.join(DATA_DIR, 'states.json'), JSON.stringify(states, null, 2));
  await fs.writeFile(path.join(DATA_DIR, 'offices.json'), JSON.stringify(offices, null, 2));
  await fs.writeFile(path.join(DATA_DIR, 'meta.json'), JSON.stringify(meta, null, 2));

  console.log(
    `[ingest] Wrote ${offices.length} offices across ${states.length} States/UTs (${meta.counts.standard_plate_offices} standard plate codes). sha256=${sha256.slice(0, 12)}`,
  );
  return { states, offices, meta };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  runIngest().catch((err) => {
    console.error('[ingest] Failed:', err);
    process.exit(1);
  });
}
