import React, { useState } from 'react';
import JsonViewer from '../components/JsonViewer.jsx';
import CodeSnippet from '../components/CodeSnippet.jsx';
import { useOrigin } from '../lib/site.jsx';

const PRESETS = [
  { label: 'Parse MH12DE1432', path: '/v1/rto/parse?number=MH12DE1432' },
  { label: 'Parse 22BH1234AA', path: '/v1/rto/parse?number=22BH1234AA' },
  { label: 'Lookup OD-02 (Odisha)', path: '/v1/rto/lookup/OD-02' },
  { label: 'Maharashtra Plate RTOs', path: '/v1/rto/states/MH?plate_only=true' },
  { label: 'Search "Pune"', path: '/v1/rto/search?q=pune' },
  { label: 'All 36 States/UTs', path: '/v1/rto/states' },
  { label: 'Metadata & Counts', path: '/v1/rto/meta' },
  { label: 'Health Check', path: '/health' },
];

export function sanitizeRelativePath(raw) {
  const trimmed = String(raw || '').trim();
  if (!trimmed.startsWith('/v1/') && trimmed !== '/health') {
    return null;
  }
  if (trimmed.startsWith('//') || trimmed.includes('://')) {
    return null;
  }
  return trimmed;
}

export default function PlaygroundPage() {
  const origin = useOrigin();
  const [pathInput, setPathInput] = useState(PRESETS[0].path);
  const [statusLine, setStatusLine] = useState('');
  const [responseBody, setResponseBody] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');

  const runRequest = async (targetPath = pathInput) => {
    const safePath = sanitizeRelativePath(targetPath);
    if (!safePath) {
      setErrorMsg('Only relative /v1/... or /health paths can be executed from the playground.');
      return;
    }
    setPathInput(safePath);
    setErrorMsg('');
    const started = performance.now();
    try {
      const res = await fetch(safePath);
      const elapsed = Math.round(performance.now() - started);
      const json = await res.json();
      setStatusLine(`HTTP ${res.status} • ${elapsed} ms`);
      setResponseBody(json);
    } catch (err) {
      setStatusLine('Network error');
      setErrorMsg(err?.message || 'Request failed');
    }
  };

  return (
    <div style={{ display: 'grid', gap: '20px' }}>
      <section className="card">
        <h1>Interactive API Playground</h1>
        <p style={{ color: 'var(--ink-muted)' }}>
          Send live keyless GET requests to this server&apos;s <code>/v1</code> endpoints and inspect the JSON response envelope.
        </p>
        <div className="plate-samples">
          {PRESETS.map((preset) => (
            <button
              key={preset.path}
              type="button"
              className={`chip-btn${pathInput === preset.path ? ' active' : ''}`}
              onClick={() => runRequest(preset.path)}
            >
              {preset.label}
            </button>
          ))}
        </div>
        <form
          className="control-row"
          onSubmit={(e) => {
            e.preventDefault();
            runRequest(pathInput);
          }}
        >
          <input
            type="text"
            className="input input-mono"
            aria-label="Relative API endpoint path"
            value={pathInput}
            onChange={(e) => setPathInput(e.target.value)}
            style={{ flex: 1 }}
          />
          <button type="submit" className="btn btn-primary">
            Send GET
          </button>
        </form>

        {statusLine ? (
          <div style={{ marginBottom: '10px' }}>
            <span className="badge badge-blue">{statusLine}</span>
          </div>
        ) : null}
        {errorMsg ? <div className="badge badge-err">{errorMsg}</div> : null}

        <CodeSnippet
          label="cURL"
          code={`curl "${origin}${sanitizeRelativePath(pathInput) || '/v1/rto/parse?number=MH12DE1432'}"`}
        />
        {responseBody ? (
          <JsonViewer label="Live Response" data={responseBody} />
        ) : (
          <p style={{ fontSize: '0.9rem', color: 'var(--ink-muted)', margin: 0 }}>
            Click a preset or Send GET to inspect the JSON payload.
          </p>
        )}
      </section>
    </div>
  );
}
