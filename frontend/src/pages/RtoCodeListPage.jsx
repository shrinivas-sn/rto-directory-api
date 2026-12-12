import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import CodeSnippet from '../components/CodeSnippet.jsx';
import rtoListData from '../generated/rto-code-list.json';
import { useOrigin } from '../lib/site.jsx';

export default function RtoCodeListPage() {
  const origin = useOrigin();
  const [selectedState, setSelectedState] = useState('ALL');
  const [filterText, setFilterText] = useState('');
  const [offices, setOffices] = useState(rtoListData.initial_offices);
  const [loadingList, setLoadingList] = useState(false);
  const [plateInput, setPlateInput] = useState('KA01AB1234');
  const [parseResult, setParseResult] = useState(null);
  const [parseError, setParseError] = useState('');
  const [loadingParse, setLoadingParse] = useState(false);
  const abortRef = useRef(null);
  const listAbortRef = useRef(null);

  const snapshotDate = String(rtoListData.meta?.latest_fetched_at || '').slice(0, 10);

  useEffect(() => {
    const q = filterText.trim();
    if (selectedState === 'ALL' && !q) {
      setOffices(rtoListData.initial_offices);
      return;
    }
    listAbortRef.current?.abort();
    const ctrl = new AbortController();
    listAbortRef.current = ctrl;
    setLoadingList(true);
    const url = q
      ? `/v1/rto/search?q=${encodeURIComponent(q)}&limit=100${selectedState !== 'ALL' ? `&state=${encodeURIComponent(selectedState)}` : ''}`
      : `/v1/rto/states/${encodeURIComponent(selectedState)}?limit=200`;
    fetch(url, { signal: ctrl.signal })
      .then((res) => res.json())
      .then((json) => {
        if (!ctrl.signal.aborted && Array.isArray(json.data)) {
          setOffices(json.data);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (listAbortRef.current === ctrl) setLoadingList(false);
      });
    return () => ctrl.abort();
  }, [selectedState, filterText]);

  async function handlePlateLookup(e) {
    e.preventDefault();
    const plate = plateInput.trim();
    if (!plate) {
      setParseError('Enter a vehicle registration number such as KA01AB1234 or MH12DE1432.');
      return;
    }
    abortRef.current?.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    setLoadingParse(true);
    setParseError('');
    try {
      const res = await fetch(`/v1/rto/parse?number=${encodeURIComponent(plate)}`, { signal: ctrl.signal });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setParseResult(null);
        setParseError(json?.error?.message || `HTTP ${res.status}`);
        return;
      }
      setParseResult(json.data);
    } catch (err) {
      if (err.name !== 'AbortError') {
        setParseError(err.message || 'Lookup failed.');
      }
    } finally {
      if (abortRef.current === ctrl) setLoadingParse(false);
    }
  }

  return (
    <div>
      <section className="hero-grid">
        <div>
          <h1>RTO code list of India, state wise</h1>
          <p className="hero-lead">
            State-wise directory of {rtoListData.meta.counts.offices.toLocaleString('en-IN')} RTO offices across{' '}
            {rtoListData.meta.counts.states} States and Union Territories from {rtoListData.meta.attribution} (snapshot{' '}
            {snapshotDate}). Does not show vehicle owner or registration details.
          </p>

          <form className="control-row" onSubmit={handlePlateLookup} style={{ marginTop: 14, marginBottom: 12 }}>
            <label htmlFor="rto-plate-input" className="sr-only">
              Vehicle number plate
            </label>
            <input
              id="rto-plate-input"
              type="text"
              className="input input-mono"
              value={plateInput}
              onChange={(e) => setPlateInput(e.target.value)}
              placeholder="e.g. KA01AB1234 or MH12DE1432"
            />
            <button type="submit" className="btn btn-primary" disabled={loadingParse}>
              {loadingParse ? 'Checking…' : 'Check RTO'}
            </button>
          </form>

          {parseError && (
            <p role="alert" style={{ color: 'var(--danger, #b91c1c)', marginBottom: 10 }}>
              {parseError}
            </p>
          )}

          {parseResult && (
            <div className="panel" style={{ marginBottom: 14 }}>
              <strong>{parseResult.parsed?.formatted || plateInput}</strong>{' '}
              {parseResult.office
                ? `— ${parseResult.office.code} · ${parseResult.office.office_name}, ${parseResult.office.state_name}`
                : `— ${parseResult.state?.name || 'Bharat Series / Special plate'}`}
            </div>
          )}
        </div>
      </section>

      <section className="section">
        <div className="control-row" style={{ marginBottom: 12 }}>
          <label>
            <span className="field-label">State / UT</span>
            <select className="input" value={selectedState} onChange={(e) => setSelectedState(e.target.value)}>
              <option value="ALL">Sample 50 of {rtoListData.meta.counts.offices.toLocaleString('en-IN')} offices</option>
              {rtoListData.states.map((s) => (
                <option key={s.code} value={s.code}>
                  {s.name} ({s.code}) — {s.office_count} offices
                </option>
              ))}
            </select>
          </label>
          <label>
            <span className="field-label">Filter code or office</span>
            <input
              type="search"
              className="input"
              value={filterText}
              onChange={(e) => setFilterText(e.target.value)}
              placeholder="e.g. MH-12, Pune, Bengaluru"
            />
          </label>
        </div>

        <p style={{ color: 'var(--ink-muted)', marginBottom: 10 }}>
          {loadingList
            ? 'Loading RTO offices…'
            : `Showing ${offices.length} offices (select a state or search across all ${rtoListData.meta.counts.offices.toLocaleString('en-IN')}).`}
        </p>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>RTO Code</th>
                <th>Plate Code</th>
                <th>Office Name</th>
                <th>State / UT</th>
                <th>Category</th>
              </tr>
            </thead>
            <tbody>
              {offices.map((o) => (
                <tr key={o.code}>
                  <td>{o.code}</td>
                  <td>{o.plate_code}</td>
                  <td>{o.office_name}</td>
                  <td>
                    {o.state_name} ({o.state_code})
                  </td>
                  <td>{o.office_category}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="section">
        <h2>Use this as an API</h2>
        <p>Parse any Indian vehicle number plate or query offices by state without an API key.</p>
        <CodeSnippet label="Example curl" code={`curl "${origin}/v1/rto/parse?number=KA01AB1234"`} />
        <p>
          <Link to="/docs">Read /v1/rto API documentation</Link>
        </p>
      </section>
    </div>
  );
}
