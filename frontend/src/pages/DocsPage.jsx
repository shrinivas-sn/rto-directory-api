import React from 'react';
import snapshot from '../generated/snapshot.json';
import CodeSnippet from '../components/CodeSnippet.jsx';
import JsonViewer from '../components/JsonViewer.jsx';
import { useOrigin } from '../lib/site.jsx';

const ROUTES_DOC = [
  {
    method: 'GET',
    path: '/health',
    summary: 'Service health check and dataset coverage counts (Cache-Control: no-store).',
    example: '/health',
  },
  {
    method: 'GET',
    path: '/v1/rto/states',
    summary: 'List all 36 States & Union Territories with canonical plate prefixes, Vahan codes, legacy aliases, and office counts.',
    example: '/v1/rto/states?sort_by=total_offices&order=desc',
  },
  {
    method: 'GET',
    path: '/v1/rto/states/:state_code',
    summary: 'List offices in a State/UT (supports OD/OR, TS/TG, UK/UA, DD/DN aliases). Optional ?plate_only=true, ?category=, ?q=, ?limit=, ?offset=.',
    example: '/v1/rto/states/MH?plate_only=true',
  },
  {
    method: 'GET',
    path: '/v1/rto/lookup/:code',
    summary: 'Look up a single RTO office by code (accepts MH-12, MH12, MH-1, OD-02, TS-09, TN-612). Returns 400 on invalid syntax, 404 when absent.',
    example: '/v1/rto/lookup/MH-12',
  },
  {
    method: 'GET',
    path: '/v1/rto/search',
    summary: 'Free-text search across RTO codes, office names, and state names. Query param q is required (400 MISSING_PARAM when omitted).',
    example: '/v1/rto/search?q=pune',
  },
  {
    method: 'GET',
    path: '/v1/rto/parse',
    summary: 'Parse an Indian standard (MH12DE1432, DL1CAA1234) or Bharat Series (22BH1234AA) registration plate and resolve its issuing RTO.',
    example: '/v1/rto/parse?number=MH12DE1432',
  },
  {
    method: 'GET',
    path: '/v1/rto/sources',
    summary: 'Upstream MoRTH / Parivahan Analytics source details, open copyright URL, and exclusions.',
    example: '/v1/rto/sources',
  },
  {
    method: 'GET',
    path: '/v1/rto/meta',
    summary: 'Snapshot timestamp, SHA-256 integrity hash, and category counts.',
    example: '/v1/rto/meta',
  },
];

export default function DocsPage() {
  const origin = useOrigin();

  return (
    <div style={{ display: 'grid', gap: '20px' }}>
      <section className="card">
        <h1>API Documentation</h1>
        <p style={{ color: 'var(--ink-muted)', marginBottom: 0 }}>
          Keyless, CORS-enabled JSON endpoints under <code>/v1</code>. Rate limit: 100 requests per 15 minutes per IP on
          each server instance.
        </p>
      </section>

      <section className="card">
        <h2>Endpoints</h2>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Method</th>
                <th>Path</th>
                <th>Description</th>
                <th>Example</th>
              </tr>
            </thead>
            <tbody>
              {ROUTES_DOC.map((r) => (
                <tr key={r.path}>
                  <td className="mono" style={{ fontWeight: 700, color: 'var(--signal)' }}>
                    {r.method}
                  </td>
                  <td className="mono">{r.path}</td>
                  <td>{r.summary}</td>
                  <td className="mono" style={{ fontSize: '0.82rem' }}>
                    {r.example}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="card">
        <h2>Success &amp; Error Envelopes</h2>
        <CodeSnippet label="cURL Lookup Example" code={`curl "${origin}/v1/rto/lookup/MH-12"`} />
        <JsonViewer
          label="200 OK — Envelope"
          data={{
            success: true,
            data: snapshot.sample_office,
            meta: {
              count: 1,
              code: snapshot.sample_office.code,
              attribution: snapshot.meta.attribution,
              license: snapshot.meta.license.short,
              snapshot_year: snapshot.meta.snapshot_year,
              latest_fetched_at: snapshot.meta.fetched_at,
            },
          }}
        />
        <JsonViewer
          label="400 / 404 — Error Envelope"
          data={{
            success: false,
            error: {
              code: 'MISSING_PARAM',
              message: "Query parameter 'q' is required (e.g. ?q=pune or ?q=MH-12).",
            },
          }}
        />
      </section>

      <section className="card">
        <h2>What Is Excluded (not_provided)</h2>
        <ul style={{ margin: 0, paddingLeft: '20px' }}>
          {snapshot.meta.not_provided.map((item) => (
            <li key={item} style={{ marginBottom: '6px' }}>
              {item}
            </li>
          ))}
        </ul>
      </section>
      <section className="panel">
        <h2>Machine-Readable Specifications</h2>
        <p>
          Download the <a href="/openapi.json">OpenAPI 3.1 specification</a> (<code>/openapi.json</code>) or the{' '}
          <a href="/llms.txt">LLMs index</a> (<code>/llms.txt</code>).
        </p>
      </section>
    </div>
  );
}
