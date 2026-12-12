import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const frontendDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dataDir = path.resolve(frontendDir, '..', 'data', 'rto');
const outFile = path.join(frontendDir, 'src', 'generated', 'snapshot.json');

const states = JSON.parse(fs.readFileSync(path.join(dataDir, 'states.json'), 'utf8'));
const offices = JSON.parse(fs.readFileSync(path.join(dataDir, 'offices.json'), 'utf8'));
const meta = JSON.parse(fs.readFileSync(path.join(dataDir, 'meta.json'), 'utf8'));

const FEATURED_CODES = [
  'MH-01', 'MH-02', 'MH-12', 'MH-14', 'KA-01', 'KA-03', 'KA-05',
  'DL-01', 'DL-02', 'DL-03', 'TN-01', 'TN-07', 'TN-09',
  'TG-09', 'TG-07', 'AP-16', 'AP-31', 'GJ-01', 'GJ-05',
  'UP-16', 'UP-32', 'UP-80', 'RJ-14', 'WB-01', 'WB-02',
  'KL-01', 'KL-07', 'HR-26', 'HR-55', 'PB-10', 'MP-04', 'MP-09',
  'OR-02', 'BR-01', 'JH-01', 'CH-01', 'GA-01', 'AS-01', 'UK-07', 'LA-02',
];

const picked = [];
const seen = new Set();

for (const code of FEATURED_CODES) {
  const hit = offices.find((o) => o.code === code || o.plate_code === code);
  if (hit && !seen.has(hit.code)) {
    seen.add(hit.code);
    picked.push(hit);
  }
}

for (const o of offices) {
  if (picked.length >= 45) break;
  if (o.is_standard_plate_code && !seen.has(o.code)) {
    seen.add(o.code);
    picked.push(o);
  }
}

const sampleOffice = offices.find((o) => o.code === 'MH-12') || picked[0];

fs.mkdirSync(path.dirname(outFile), { recursive: true });
fs.writeFileSync(
  outFile,
  `${JSON.stringify(
    {
      meta,
      states,
      featured_offices: picked,
      sample_office: sampleOffice,
    },
    null,
    2,
  )}\n`,
  'utf8',
);

const stateCounts = new Map();
for (const o of offices) {
  stateCounts.set(o.state_code, (stateCounts.get(o.state_code) || 0) + 1);
}

const compactStates = states.map((s) => ({
  ...s,
  office_count: stateCounts.get(s.code) || 0,
}));

const initialOffices = offices.slice(0, 50).map((o) => ({
  code: o.code,
  plate_code: o.plate_code,
  state_code: o.state_code,
  state_name: o.state_name,
  office_name: o.office_name,
  office_category: o.office_category,
  is_standard_plate_code: Boolean(o.is_standard_plate_code),
}));

fs.writeFileSync(
  path.join(frontendDir, 'src', 'generated', 'rto-code-list.json'),
  `${JSON.stringify(
    {
      meta: {
        attribution: meta.attribution,
        license: meta.license,
        snapshot_year: meta.snapshot_year,
        latest_fetched_at: meta.latest_fetched_at,
        counts: meta.counts,
      },
      states: compactStates,
      initial_offices: initialOffices,
    },
    null,
    2,
  )}\n`,
  'utf8',
);

console.log(
  `[snapshot] Wrote ${states.length} states and ${picked.length} featured offices (${offices.length} total).`,
);
