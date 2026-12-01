import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { normalizeLookupCode, parsePlateNumber } from './lib/plateParser.js';

const DEFAULT_DATA_DIR = fileURLToPath(new URL('../../data/rto', import.meta.url));
export const ATTRIBUTION_FALLBACK =
  'Ministry of Road Transport and Highways (MoRTH) / National Informatics Centre (NIC), Parivahan Analytics Portal';

export const OFFICE_CATEGORIES = [
  'registration_office',
  'unit_office',
  'state_transport_authority',
  'checkpost',
  'fitness_testing_center',
];

export class ApiError extends Error {
  constructor(status, code, message, extra = {}) {
    super(message);
    this.status = status;
    this.code = code;
    this.extra = extra;
  }
}

function parseBoolParam(value, paramName) {
  if (value === undefined || value === '') return undefined;
  if (value === 'true' || value === '1') return true;
  if (value === 'false' || value === '0') return false;
  throw new ApiError(400, 'INVALID_PARAM', `Parameter '${paramName}' must be 'true' or 'false'.`);
}

function parseIntParam(value, paramName, { min, max, fallback }) {
  if (value === undefined || value === '') return fallback;
  if (!/^\d+$/.test(String(value))) {
    throw new ApiError(400, 'INVALID_PARAM', `Parameter '${paramName}' must be an integer.`);
  }
  const num = Number.parseInt(value, 10);
  if (num < min || num > max) {
    throw new ApiError(400, 'INVALID_PARAM', `Parameter '${paramName}' must be between ${min} and ${max}.`);
  }
  return num;
}

export class RtoService {
  constructor(options = {}) {
    const dataDir = options.dataDir ?? DEFAULT_DATA_DIR;
    this.states = JSON.parse(fs.readFileSync(path.join(dataDir, 'states.json'), 'utf8'));
    this.offices = JSON.parse(fs.readFileSync(path.join(dataDir, 'offices.json'), 'utf8'));
    this.meta = JSON.parse(fs.readFileSync(path.join(dataDir, 'meta.json'), 'utf8'));
    const statewidePath = path.join(dataDir, 'statewide-series.json');
    this.statewideSeries = fs.existsSync(statewidePath)
      ? JSON.parse(fs.readFileSync(statewidePath, 'utf8'))
      : [];
    this.statewideSeriesByCode = new Map(
      this.statewideSeries.map((entry) => [entry.series_code.toUpperCase(), entry]),
    );

    this.stateByKey = new Map();
    for (const s of this.states) {
      this.stateByKey.set(s.code.toUpperCase(), s);
      this.stateByKey.set(s.vahan_code.toUpperCase(), s);
      for (const lp of s.legacy_prefixes || []) {
        this.stateByKey.set(lp.toUpperCase(), s);
      }
    }

    this.officeByCode = new Map();
    this.officesByState = new Map();
    for (const office of this.offices) {
      const keys = [
        office.code,
        office.code_compact,
        office.plate_code,
        office.plate_code_compact,
        ...(office.aliases || []),
      ];
      for (const k of keys) {
        if (k) this.officeByCode.set(k.toUpperCase(), office);
      }
      const sc = office.state_code.toUpperCase();
      if (!this.officesByState.has(sc)) this.officesByState.set(sc, []);
      this.officesByState.get(sc).push(office);
    }

    this.validStateCodes = this.states.map((s) => s.code);
  }

  resolveState(rawCode) {
    const key = String(rawCode || '').trim().toUpperCase();
    const state = this.stateByKey.get(key);
    if (!state) {
      throw new ApiError(
        404,
        'UNKNOWN_STATE',
        `Unknown state/UT code '${rawCode}'. Valid codes: ${this.validStateCodes.join(', ')} (also accepts legacy OR, TS, UA, DN).`,
      );
    }
    return state;
  }

  validateCategory(category) {
    if (category === undefined || category === '') return undefined;
    const normalized = String(category).trim().toLowerCase();
    if (!OFFICE_CATEGORIES.includes(normalized)) {
      throw new ApiError(
        400,
        'INVALID_CATEGORY',
        `Unknown office_category '${category}'. Valid categories: ${OFFICE_CATEGORIES.join(', ')}.`,
      );
    }
    return normalized;
  }

  listStates(query = {}) {
    const q = String(query.q || '').trim().toLowerCase();
    const sortBy = String(query.sort_by || 'code').trim();
    const order = String(query.order || 'asc').trim().toLowerCase();

    if (!['code', 'name', 'total_offices', 'standard_plate_offices'].includes(sortBy)) {
      throw new ApiError(
        400,
        'INVALID_PARAM',
        "Parameter 'sort_by' must be one of: code, name, total_offices, standard_plate_offices.",
      );
    }
    if (!['asc', 'desc'].includes(order)) {
      throw new ApiError(400, 'INVALID_PARAM', "Parameter 'order' must be 'asc' or 'desc'.");
    }

    let items = this.states.filter((s) => {
      if (!q) return true;
      return (
        s.code.toLowerCase().includes(q) ||
        s.vahan_code.toLowerCase().includes(q) ||
        s.name.toLowerCase().includes(q)
      );
    });

    items = [...items].sort((a, b) => {
      const av = a[sortBy];
      const bv = b[sortBy];
      const cmp = typeof av === 'number' ? av - bv : String(av).localeCompare(String(bv));
      return order === 'desc' ? -cmp : cmp;
    });

    return { items, filters: { ...(q ? { q } : {}), sort_by: sortBy, order } };
  }

  filterOffices(pool, query = {}, defaultLimit = 100, maxLimit = 500) {
    const category = this.validateCategory(query.category);
    const plateOnly = parseBoolParam(query.plate_only, 'plate_only');
    const limit = parseIntParam(query.limit, 'limit', { min: 1, max: maxLimit, fallback: defaultLimit });
    const offset = parseIntParam(query.offset, 'offset', { min: 0, max: 10000, fallback: 0 });
    const q = String(query.q || '').trim().toLowerCase();

    const filtered = pool.filter((office) => {
      if (category && office.office_category !== category) return false;
      if (plateOnly === true && !office.is_standard_plate_code) return false;
      if (plateOnly === false && office.is_standard_plate_code) return false;
      if (q) {
        const hay = `${office.code} ${office.code_compact} ${office.plate_code} ${office.plate_code_compact} ${(office.aliases || []).join(' ')} ${office.office_name} ${office.state_name}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return {
      items: filtered.slice(offset, offset + limit),
      total_matched: filtered.length,
      filters: {
        ...(q ? { q } : {}),
        ...(category ? { category } : {}),
        ...(plateOnly !== undefined ? { plate_only: plateOnly } : {}),
        limit,
        offset,
      },
    };
  }

  getStateOffices(rawStateCode, query = {}) {
    const state = this.resolveState(rawStateCode);
    const pool = this.officesByState.get(state.code) || [];
    const result = this.filterOffices(pool, query, 200, 500);
    return {
      state,
      ...result,
      filters: { state: state.code, ...result.filters },
    };
  }

  lookupOffice(rawCode) {
    const normalized = normalizeLookupCode(rawCode);
    if (!normalized) {
      throw new ApiError(
        400,
        'INVALID_RTO_CODE',
        `Invalid RTO code '${rawCode}'. Expected format like MH-12, MH12, DL-01, or TN-612.`,
      );
    }
    const office = this.officeByCode.get(normalized.toUpperCase());
    if (!office) {
      throw new ApiError(404, 'RTO_NOT_FOUND', `No registered RTO office found for code '${normalized}'.`);
    }
    return office;
  }

  searchOffices(query = {}) {
    const q = String(query.q || '').trim();
    if (!q) {
      throw new ApiError(400, 'MISSING_PARAM', "Query parameter 'q' is required (e.g. ?q=pune or ?q=MH-12).");
    }

    let pool = this.offices;
    let resolvedStateCode;
    if (query.state !== undefined && query.state !== '') {
      const state = this.resolveState(query.state);
      pool = this.officesByState.get(state.code) || [];
      resolvedStateCode = state.code;
    }

    const qUpper = q.toUpperCase();
    const qCompact = qUpper.replace(/[-\s]+/g, '');
    const result = this.filterOffices(pool, { ...query, q }, 500, 500);
    const ranked = [...result.items].sort((a, b) => {
      const score = (o) => {
        if (o.code === qUpper || o.plate_code === qUpper || o.code_compact === qCompact || o.plate_code_compact === qCompact) return 0;
        if (o.code.startsWith(qUpper) || o.plate_code.startsWith(qUpper) || o.office_name.toUpperCase().startsWith(qUpper)) return 1;
        return 2;
      };
      const diff = score(a) - score(b);
      return diff !== 0 ? diff : a.code.localeCompare(b.code);
    });

    const limit = parseIntParam(query.limit, 'limit', { min: 1, max: 100, fallback: 25 });
    const offset = parseIntParam(query.offset, 'offset', { min: 0, max: 10000, fallback: 0 });
    return {
      items: ranked.slice(offset, offset + limit),
      total_matched: ranked.length,
      filters: {
        q,
        ...(resolvedStateCode ? { state: resolvedStateCode } : {}),
        ...(result.filters.category ? { category: result.filters.category } : {}),
        ...(result.filters.plate_only !== undefined ? { plate_only: result.filters.plate_only } : {}),
        limit,
        offset,
      },
    };
  }

  parseVehicleNumber(rawNumber) {
    const raw = String(rawNumber || '').trim();
    if (!raw) {
      throw new ApiError(400, 'MISSING_PARAM', "Query parameter 'number' is required (e.g. ?number=MH12DE1432).");
    }
    const parsed = parsePlateNumber(raw);
    if (!parsed.valid) {
      throw new ApiError(400, 'INVALID_PLATE_FORMAT', parsed.reason);
    }
    if (parsed.plate_type === 'bharat_series') {
      return {
        parsed,
        state: null,
        office: null,
        note: 'Bharat Series (BH) registration is valid pan-India and is not bound to a state RTO code.',
      };
    }

    const state = this.stateByKey.get(parsed.state_prefix);
    const office = this.officeByCode.get(parsed.lookup_code.toUpperCase()) || null;
    if (!state || !office) {
      const statewide = state ? this.statewideSeriesByCode.get(parsed.lookup_code.toUpperCase()) : null;
      if (statewide) {
        return {
          parsed,
          state: {
            code: state.code,
            vahan_code: state.vahan_code,
            name: state.name,
          },
          office: null,
          rto: null,
          office_category: 'statewide_series',
          statewide_series: statewide,
          note: `Series '${statewide.series_code}' is a statewide registration series for ${state.name} and is not tied to a single RTO office in the Parivahan office feed.`,
        };
      }
      throw new ApiError(
        404,
        'RTO_NOT_FOUND',
        `Plate '${parsed.formatted}' matches Indian syntax, but RTO code '${parsed.lookup_code}' was not found in the active MoRTH directory.`,
      );
    }
    return {
      parsed,
      state: {
        code: state.code,
        vahan_code: state.vahan_code,
        name: state.name,
      },
      office,
    };
  }

  sources() {
    return [
      {
        id: 'parivahan-analytics-vahan',
        name: this.meta.source.name,
        dashboard_url: this.meta.source.dashboard_url,
        endpoint_url: this.meta.source.endpoint_url,
        copyright_url: this.meta.source.copyright_url,
        license: this.meta.license.short,
        terms: this.meta.license.terms,
        attribution: this.meta.attribution,
        fetched_at: this.meta.fetched_at,
        counts: this.meta.counts,
        not_provided: this.meta.not_provided,
      },
    ];
  }

  coverage() {
    return this.meta.counts;
  }

  provenance() {
    return {
      dataset: this.meta.dataset,
      snapshot_year: this.meta.snapshot_year,
      fetched_at: this.meta.fetched_at,
      sha256: this.meta.sha256,
      attribution: this.meta.attribution,
      license: this.meta.license,
      source: this.meta.source,
      scope: this.meta.scope,
      not_provided: this.meta.not_provided,
      counts: this.meta.counts,
    };
  }
}
