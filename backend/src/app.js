import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import { rateLimit } from 'express-rate-limit';
import { ApiError, ATTRIBUTION_FALLBACK, RtoService } from './rto-service.js';

const NAME = 'India RTO Directory & Vehicle Registration API';

const ENDPOINTS = [
  'GET /',
  'GET /health',
  'GET /v1/rto/states[?q=&sort_by=code|name|total_offices|standard_plate_offices&order=asc|desc]',
  'GET /v1/rto/states/:state_code[?q=&category=&plate_only=true|false&limit=&offset=]',
  'GET /v1/rto/lookup/:code',
  'GET /v1/rto/search?q=...[&state=&category=&plate_only=true|false&limit=&offset=]',
  'GET /v1/rto/parse?number=...',
  'GET /v1/rto/sources',
  'GET /v1/rto/meta',
];

const distDir = fileURLToPath(new URL('../../frontend/dist', import.meta.url));
const SUBPAGES = ['/docs', '/playground', '/status', '/guides'];

export function createApp(options = {}) {
  const app = express();
  const svc = options.rtoService ?? new RtoService({ dataDir: options.dataDir });

  app.set('trust proxy', options.trustProxy ?? 1);
  app.disable('x-powered-by');
  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    next();
  });
  app.use(cors({ origin: '*', methods: ['GET', 'HEAD', 'OPTIONS'], allowedHeaders: ['Content-Type', 'Accept'] }));

  const limiter =
    options.rateLimit !== false
      ? rateLimit({
          windowMs: 15 * 60 * 1000,
          limit: options.rateLimitMax ?? 100,
          standardHeaders: false,
          legacyHeaders: false,
          handler: (req, res) => {
            res.setHeader('Cache-Control', 'no-store');
            return res.status(429).json({
              success: false,
              error: {
                code: 'RATE_LIMITED',
                message: 'Too many requests. The limit is 100 requests per 15 minutes per IP address on each server instance.',
              },
            });
          },
        })
      : (req, res, next) => next();

  const resolveLicenseLabel = () => {
    const lic = svc.meta?.license;
    if (typeof lic === 'string') return lic;
    if (lic && typeof lic === 'object') return lic.short || 'MoRTH Parivahan Analytics Open Copyright Policy';
    return 'MoRTH Parivahan Analytics Open Copyright Policy';
  };

  const ok = (res, data, meta = {}) => {
    const { fetched_at, attribution, snapshot_year } = svc.meta || {};
    res.status(200).json({
      success: true,
      data,
      meta: {
        ...meta,
        attribution: attribution ?? ATTRIBUTION_FALLBACK,
        license: resolveLicenseLabel(),
        snapshot_year: snapshot_year ?? 2026,
        latest_fetched_at: fetched_at,
      },
    });
  };

  const info = (req, res) =>
    ok(res, {
      name: NAME,
      description:
        "Free, keyless REST API serving India's official Regional Transport Office (RTO) directory and vehicle registration code parser from MoRTH / NIC Parivahan Analytics.",
      snapshot_year: svc.meta?.snapshot_year ?? 2026,
      scope: svc.meta?.scope,
      not_provided: svc.meta?.not_provided,
      counts: svc.coverage(),
      endpoints: ENDPOINTS,
      rate_limit: '100 requests per 15 minutes per IP address, counted on each server instance',
      status: 'operational',
    });

  const staticDistDir = options.distDir ?? distDir;
  if (fs.existsSync(staticDistDir)) {
    app.use(express.static(staticDistDir, { index: false, redirect: false }));

    app.get('/', (req, res, next) => {
      const indexFile = path.join(staticDistDir, 'index.html');
      return req.accepts(['json', 'html']) === 'html' && fs.existsSync(indexFile) ? res.sendFile(indexFile) : next();
    });

    const sendSubpage = (file) => (req, res, next) => {
      const target = path.join(staticDistDir, file);
      return req.accepts(['html', 'json']) === 'html' && fs.existsSync(target) ? res.sendFile(target) : next();
    };

    for (const page of SUBPAGES) {
      app.get(page, sendSubpage(`${page.slice(1)}/index.html`));
    }

    app.get('/guides/:id', (req, res, next) => {
      const target = path.join(staticDistDir, 'guides', req.params.id, 'index.html');
      return req.accepts(['html', 'json']) === 'html' && /^[a-z0-9-]+$/.test(req.params.id) && fs.existsSync(target)
        ? res.sendFile(target)
        : next();
    });
  }

  app.get('/', limiter, info);
  app.get('/health', limiter, (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    return info(req, res);
  });

  const v1 = express.Router();
  v1.use(limiter);

  v1.get('/rto/states', (req, res) => {
    const result = svc.listStates(req.query);
    ok(res, result.items, {
      count: result.items.length,
      ...result.filters,
    });
  });

  v1.get('/rto/states/:state_code', (req, res) => {
    const result = svc.getStateOffices(req.params.state_code, req.query);
    ok(res, result.items, {
      count: result.items.length,
      total_matched: result.total_matched,
      state_name: result.state.name,
      vahan_state_code: result.state.vahan_code,
      ...result.filters,
    });
  });

  v1.get('/rto/lookup/:code', (req, res) => {
    const record = svc.lookupOffice(req.params.code);
    ok(res, record, { count: 1, code: record.code });
  });

  v1.get('/rto/search', (req, res) => {
    const result = svc.searchOffices(req.query);
    ok(res, result.items, {
      count: result.items.length,
      total_matched: result.total_matched,
      ...result.filters,
    });
  });

  v1.get('/rto/parse', (req, res) => {
    const result = svc.parseVehicleNumber(req.query.number);
    ok(res, result, { count: 1, number: result.parsed.normalized });
  });

  v1.get('/rto/sources', (req, res) => {
    const list = svc.sources();
    ok(res, list, { count: list.length });
  });

  v1.get('/rto/meta', (req, res) => {
    const counts = svc.coverage();
    ok(res, svc.provenance(), { count: counts.offices ?? svc.offices.length });
  });

  app.use('/v1', v1);

  app.use((req, res) => {
    if (
      req.accepts(['json', 'html']) === 'html' &&
      req.path !== '/v1' &&
      !req.path.startsWith('/v1/') &&
      fs.existsSync(path.join(staticDistDir, '404.html'))
    ) {
      return res.status(404).sendFile(path.join(staticDistDir, '404.html'));
    }
    return res.status(404).json({
      success: false,
      error: {
        code: 'NOT_FOUND',
        message: `Route '${req.method} ${req.path}' not found. See GET /health for the endpoint list.`,
      },
    });
  });

  app.use((err, req, res, next) => { // eslint-disable-line no-unused-vars
    if (err instanceof ApiError) {
      return res.status(err.status).json({
        success: false,
        error: { code: err.code, message: err.message, ...err.extra },
      });
    }
    if (!options.quiet) console.error(err);
    res.setHeader('Cache-Control', 'no-store');
    return res.status(500).json({
      success: false,
      error: { code: 'INTERNAL_ERROR', message: 'An unexpected internal server error occurred.' },
    });
  });

  return { app, svc };
}
