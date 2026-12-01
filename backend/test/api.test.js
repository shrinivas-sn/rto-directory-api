import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createApp } from '../src/app.js';

function request(server, path, headers = {}) {
  const addr = server.address();
  return new Promise((resolve, reject) => {
    const req = http.request(
      {
        hostname: '127.0.0.1',
        port: addr.port,
        path,
        method: 'GET',
        headers,
      },
      (res) => {
        let body = '';
        res.on('data', (chunk) => {
          body += chunk;
        });
        res.on('end', () => {
          let json = null;
          try {
            json = JSON.parse(body);
          } catch {
            // non-json response
          }
          resolve({ status: res.statusCode, headers: res.headers, body, json });
        });
      },
    );
    req.on('error', reject);
    req.end();
  });
}

describe('backend/src/app /v1 API', () => {
  let server;

  before(async () => {
    const { app } = createApp({ rateLimit: false, quiet: true });
    server = app.listen(0, '127.0.0.1');
    await new Promise((resolve) => server.once('listening', resolve));
  });

  after(async () => {
    await new Promise((resolve) => server.close(resolve));
  });

  it('returns 200 JSON on GET / and /health with CORS and security headers', async () => {
    const root = await request(server, '/', { Accept: 'application/json' });
    assert.equal(root.status, 200);
    assert.equal(root.headers['access-control-allow-origin'], '*');
    assert.equal(root.headers['x-content-type-options'], 'nosniff');
    assert.equal(root.headers['x-powered-by'], undefined);
    assert.equal(root.json.success, true);
    assert.equal(root.json.data.counts.states, 36);
    assert.ok(root.json.data.counts.offices >= 1600);

    const health = await request(server, '/health');
    assert.equal(health.status, 200);
    assert.equal(health.headers['cache-control'], 'no-store');
    assert.equal(health.json.success, true);
  });

  it('lists all 36 states/UTs on GET /v1/rto/states', async () => {
    const res = await request(server, '/v1/rto/states');
    assert.equal(res.status, 200);
    assert.equal(res.json.success, true);
    assert.equal(res.json.data.length, 36);
    assert.equal(res.json.meta.count, 36);
  });

  it('returns state offices on GET /v1/rto/states/:state_code including OD/TS aliases and 404 on unknown state', async () => {
    const mh = await request(server, '/v1/rto/states/MH?plate_only=true');
    assert.equal(mh.status, 200);
    assert.ok(mh.json.data.every((o) => o.is_standard_plate_code === true));
    assert.ok(mh.json.data.some((o) => o.code === 'MH-12'));

    const od = await request(server, '/v1/rto/states/OD');
    assert.equal(od.status, 200);
    assert.equal(od.json.data[0].state_code, 'OD');

    const bad = await request(server, '/v1/rto/states/ZZ');
    assert.equal(bad.status, 404);
    assert.equal(bad.json.success, false);
    assert.equal(bad.json.error.code, 'UNKNOWN_STATE');
    assert.match(bad.json.error.message, /MH/);
  });

  it('looks up individual RTO codes on GET /v1/rto/lookup/:code with 400 and 404 handling', async () => {
    const pune = await request(server, '/v1/rto/lookup/MH-12');
    assert.equal(pune.status, 200);
    assert.equal(pune.json.data.code, 'MH-12');
    assert.match(pune.json.data.office_name, /PUNE/i);

    const compact = await request(server, '/v1/rto/lookup/od2');
    assert.equal(compact.status, 200);
    assert.equal(compact.json.data.plate_code, 'OD-02');

    const invalid = await request(server, '/v1/rto/lookup/NOT-VALID');
    assert.equal(invalid.status, 400);
    assert.equal(invalid.json.error.code, 'INVALID_RTO_CODE');

    const missing = await request(server, '/v1/rto/lookup/MH-89');
    assert.equal(missing.status, 404);
    assert.equal(missing.json.error.code, 'RTO_NOT_FOUND');
  });

  it('searches RTOs on GET /v1/rto/search and requires q', async () => {
    const noQ = await request(server, '/v1/rto/search');
    assert.equal(noQ.status, 400);
    assert.equal(noQ.json.error.code, 'MISSING_PARAM');

    const pune = await request(server, '/v1/rto/search?q=pune');
    assert.equal(pune.status, 200);
    assert.ok(pune.json.data.some((o) => o.code === 'MH-12'));
  });

  it('parses standard and BH registration numbers on GET /v1/rto/parse', async () => {
    const noNum = await request(server, '/v1/rto/parse');
    assert.equal(noNum.status, 400);
    assert.equal(noNum.json.error.code, 'MISSING_PARAM');

    const std = await request(server, '/v1/rto/parse?number=MH12DE1432');
    assert.equal(std.status, 200);
    assert.equal(std.json.data.parsed.lookup_code, 'MH-12');
    assert.equal(std.json.data.office.code, 'MH-12');

    const dl = await request(server, '/v1/rto/parse?number=DL1CAA1234');
    assert.equal(dl.status, 200);
    assert.equal(dl.json.data.office.code, 'DL-01');

    const bh = await request(server, '/v1/rto/parse?number=22BH1234AA');
    assert.equal(bh.status, 200);
    assert.equal(bh.json.data.parsed.plate_type, 'bharat_series');
    assert.equal(bh.json.data.office, null);

    const badFormat = await request(server, '/v1/rto/parse?number=BADPLATE');
    assert.equal(badFormat.status, 400);
    assert.equal(badFormat.json.error.code, 'INVALID_PLATE_FORMAT');

    const unknownRto = await request(server, '/v1/rto/parse?number=ZZ99AA1234');
    assert.equal(unknownRto.status, 404);
    assert.equal(unknownRto.json.error.code, 'RTO_NOT_FOUND');
  });

  it('parses AP39 statewide series', async () => {
    const res = await request(server, '/v1/rto/parse?number=AP39XY1111');
    assert.equal(res.status, 200);
    assert.equal(res.json.success, true);
    assert.equal(res.json.data.parsed.lookup_code, 'AP-39');
    assert.equal(res.json.data.state.code, 'AP');
    assert.equal(res.json.data.office_category, 'statewide_series');
    assert.equal(res.json.data.rto, null);
    assert.equal(res.json.data.office, null);
  });

  it('returns sources, meta, and JSON 404 on unknown /v1 routes', async () => {
    const sources = await request(server, '/v1/rto/sources');
    assert.equal(sources.status, 200);
    assert.equal(sources.json.data.length, 1);

    const meta = await request(server, '/v1/rto/meta');
    assert.equal(meta.status, 200);
    assert.ok(meta.json.data.sha256);

    const notFound = await request(server, '/v1/unknown');
    assert.equal(notFound.status, 404);
    assert.equal(notFound.json.error.code, 'NOT_FOUND');
  });
});
