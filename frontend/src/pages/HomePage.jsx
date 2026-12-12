import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import snapshot from '../generated/snapshot.json';
import CustomSelect from '../components/CustomSelect.jsx';
import CodeSnippet from '../components/CodeSnippet.jsx';
import { useOrigin } from '../lib/site.jsx';

const SAMPLE_PLATES = ['MH12DE1432', 'DL1CAA1234', '22BH1234AA', 'OD02AB1001', 'TS09PA4444'];

const CATEGORY_LABELS = {
  registration_office: 'Registration Office',
  unit_office: 'Unit / MVI Office',
  state_transport_authority: 'State Transport Authority',
  checkpost: 'Checkpost',
  fitness_testing_center: 'Fitness Testing Center',
};

function quickDecode(raw, officesPool) {
  const cleaned = String(raw || '').trim().toUpperCase().replace(/[\s\-_.]+/g, '');
  const bh = cleaned.match(/^(\d{2})BH(\d{4})([A-HJ-NP-Z]{1,2})$/);
  if (bh) {
    return {
      parsed: {
        plate_type: 'bharat_series',
        formatted: `${bh[1]} BH ${bh[2]} ${bh[3]}`,
        registration_year: 2000 + Number.parseInt(bh[1], 10),
        serial: bh[2],
        series: bh[3],
        lookup_code: null,
      },
      office: null,
      note: 'Bharat Series (BH) pan-India registration; not bound to a state RTO.',
    };
  }
  const std =
    cleaned.match(/^([A-Z]{2})(\d{1,2})([A-Z]{1,3})(\d{1,4})$/) ||
    cleaned.match(/^([A-Z]{2})(\d{2})()(\d{4})$/);
  if (!std) return null;
  const rtoNum = Number.parseInt(std[2], 10);
  const padded = String(rtoNum).padStart(2, '0');
  const lookupCode = `${std[1]}-${padded}`;
  const office =
    officesPool.find(
      (o) =>
        o.code === lookupCode ||
        o.plate_code === lookupCode ||
        (o.aliases || []).includes(lookupCode),
    ) || null;
  return {
    parsed: {
      plate_type: 'standard',
      formatted: [std[1], padded, std[3], std[4]].filter(Boolean).join(' '),
      lookup_code: lookupCode,
      series: std[3] || null,
      serial: std[4],
    },
    office,
  };
}

export default function HomePage() {
  const origin = useOrigin();
  const [plateInput, setPlateInput] = useState('MH12DE1432');
  const [liveParse, setLiveParse] = useState(null);
  const [parseError, setParseError] = useState('');
  const [selectedState, setSelectedState] = useState('ALL');
  const [plateOnly, setPlateOnly] = useState('true');
  const [searchText, setSearchText] = useState('');
  const [liveRows, setLiveRows] = useState(null);
  const [loadingRows, setLoadingRows] = useState(false);

  const localDecoded = useMemo(
    () => quickDecode(plateInput, snapshot.featured_offices),
    [plateInput],
  );
  const activeDecode = liveParse || localDecoded;

  const handleDecode = async (value) => {
    const target = String(value ?? plateInput).trim();
    setPlateInput(target);
    setParseError('');
    if (!target) {
      setLiveParse(null);
      return;
    }
    try {
      const res = await fetch(`/v1/rto/parse?number=${encodeURIComponent(target)}`);
      const json = await res.json();
      if (!res.ok) {
        setLiveParse(null);
        setParseError(json?.error?.message || `HTTP ${res.status}`);
        return;
      }
      setLiveParse(json.data);
    } catch {
      setLiveParse(null);
    }
  };

  const handleStateFilter = async (stateCode, onlyStandard = plateOnly) => {
    setSelectedState(stateCode);
    setSearchText('');
    if (stateCode === 'ALL') {
      setLiveRows(null);
      return;
    }
    setLoadingRows(true);
    try {
      const params = new URLSearchParams({ limit: '100' });
      if (onlyStandard === 'true') params.set('plate_only', 'true');
      const res = await fetch(`/v1/rto/states/${encodeURIComponent(stateCode)}?${params.toString()}`);
      const json = await res.json();
      if (res.ok && Array.isArray(json.data)) {
        setLiveRows(json.data);
      }
    } finally {
      setLoadingRows(false);
    }
  };

  const handleSearchSubmit = async (e) => {
    e.preventDefault();
    const q = searchText.trim();
    if (!q) {
      setLiveRows(null);
      return;
    }
    setLoadingRows(true);
    try {
      const params = new URLSearchParams({ q, limit: '50' });
      if (selectedState !== 'ALL') params.set('state', selectedState);
      if (plateOnly === 'true') params.set('plate_only', 'true');
      const res = await fetch(`/v1/rto/search?${params.toString()}`);
      const json = await res.json();
      if (res.ok && Array.isArray(json.data)) {
        setLiveRows(json.data);
      }
    } finally {
      setLoadingRows(false);
    }
  };

  const displayedOffices = useMemo(() => {
    const base = liveRows ?? snapshot.featured_offices;
    return base.filter((row) => {
      if (selectedState !== 'ALL' && !liveRows && row.state_code !== selectedState) return false;
      if (plateOnly === 'true' && !row.is_standard_plate_code) return false;
      if (searchText.trim() && !liveRows) {
        const q = searchText.trim().toLowerCase();
        return `${row.code} ${row.plate_code} ${row.office_name} ${row.state_name}`.toLowerCase().includes(q);
      }
      return true;
    });
  }, [liveRows, selectedState, plateOnly, searchText]);

  const counts = snapshot.meta.counts;

  return (
    <div>
      <section className="hero-grid">
        <div>
          <h1>India RTO Code List and Number Plate API</h1>
          <p className="hero-lead">
            Query all {counts.offices.toLocaleString('en-IN')} official MoRTH / Vahan offices across {counts.states} States
            and Union Territories, resolve legacy OD/OR and TS/TG codes, and parse Indian registration marks over keyless JSON.
          </p>
          <p>
            <Link to="/rto-code-list">RTO code list of India, state wise</Link>
          </p>
          <div className="cta-row">
            <Link to="/playground" className="btn btn-primary">
              Open API Playground
            </Link>
            <Link to="/docs" className="btn">
              Read /v1 Endpoints
            </Link>
            <Link to="/guides" className="btn">
              Integration Guides
            </Link>
          </div>
          <CodeSnippet
            label="Quick cURL"
            code={`curl "${origin}/v1/rto/parse?number=MH12DE1432"`}
          />
        </div>

        <aside className="hsrp-card" aria-label="Interactive Registration Plate Decoder">
          <h2 style={{ fontSize: '1.1rem', marginBottom: '4px' }}>HSRP Plate Decoder</h2>
          <p style={{ fontSize: '0.88rem', color: 'var(--ink-muted)', marginBottom: '10px' }}>
            Test standard state/UT plates or pan-India Bharat Series (BH) numbers against live /v1/rto/parse.
          </p>
          <div className="plate-samples">
            {SAMPLE_PLATES.map((sample) => (
              <button
                key={sample}
                type="button"
                className={`chip-btn${plateInput.toUpperCase() === sample ? ' active' : ''}`}
                onClick={() => handleDecode(sample)}
              >
                {sample}
              </button>
            ))}
          </div>
          <form
            className="control-row"
            onSubmit={(e) => {
              e.preventDefault();
              handleDecode(plateInput);
            }}
          >
            <input
              type="text"
              className="input input-mono"
              aria-label="Vehicle registration number"
              value={plateInput}
              onChange={(e) => setPlateInput(e.target.value)}
              placeholder="e.g. MH12DE1432"
              style={{ flex: 1 }}
            />
            <button type="submit" className="btn btn-primary">
              Decode
            </button>
          </form>

          <div className="plate-visual" aria-live="polite">
            <div className="plate-ind-strip">IND</div>
            <div className="plate-digits">
              {activeDecode?.parsed?.formatted || plateInput.toUpperCase() || 'MH 12 DE 1432'}
            </div>
          </div>

          {parseError ? (
            <div className="badge badge-err">{parseError}</div>
          ) : activeDecode ? (
            <div style={{ fontSize: '0.88rem' }}>
              {activeDecode.office ? (
                <div style={{ display: 'grid', gap: '4px' }}>
                  <div>
                    <strong>Issuing Office:</strong>{' '}
                    <span className="mono">{activeDecode.office.plate_code}</span> — {activeDecode.office.office_name}
                  </div>
                  <div>
                    <strong>State / UT:</strong> {activeDecode.office.state_name} ({activeDecode.office.state_code})
                  </div>
                  <div>
                    <strong>Category:</strong>{' '}
                    <span className="badge badge-blue">
                      {CATEGORY_LABELS[activeDecode.office.office_category] || activeDecode.office.office_category}
                    </span>
                  </div>
                </div>
              ) : (
                <div>
                  <span className="badge badge-warn">Bharat Series ({activeDecode.parsed.registration_year})</span>{' '}
                  <span>{activeDecode.note}</span>
                </div>
              )}
            </div>
          ) : (
            <p style={{ fontSize: '0.86rem', color: 'var(--ink-muted)', margin: 0 }}>
              Press Decode to validate this registration number against /v1/rto/parse.
            </p>
          )}
        </aside>
      </section>

      <section className="stat-strip" aria-label="Dataset Coverage Summary">
        <div className="stat-cell">
          <div className="stat-value">{counts.offices.toLocaleString('en-IN')}</div>
          <div className="stat-label">Active Vahan Offices</div>
        </div>
        <div className="stat-cell">
          <div className="stat-value">{counts.standard_plate_offices.toLocaleString('en-IN')}</div>
          <div className="stat-label">Standard Plate RTO Codes</div>
        </div>
        <div className="stat-cell">
          <div className="stat-value">{counts.states}</div>
          <div className="stat-label">States &amp; Union Territories</div>
        </div>
        <div className="stat-cell">
          <div className="stat-value">0 Keys</div>
          <div className="stat-label">Open CORS &amp; Instant JSON</div>
        </div>
      </section>

      <section className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', flexWrap: 'wrap', gap: '8px', marginBottom: '12px' }}>
          <h2>Regional Transport Office Directory</h2>
          <span className="mono" style={{ fontSize: '0.84rem', color: 'var(--ink-muted)' }}>
            {loadingRows ? 'Fetching live rows...' : `Showing ${displayedOffices.length} offices`}
          </span>
        </div>

        <form className="control-row" onSubmit={handleSearchSubmit}>
          <CustomSelect
            id="state-filter"
            label="State / UT"
            value={selectedState}
            onChange={(val) => handleStateFilter(val, plateOnly)}
            options={[
              { value: 'ALL', label: 'Featured National Sample (All States)' },
              ...snapshot.states.map((s) => ({
                value: s.code,
                label: `${s.code} — ${s.name} (${s.total_offices})`,
              })),
            ]}
          />
          <CustomSelect
            id="plate-filter"
            label="Office Scope"
            value={plateOnly}
            onChange={(val) => {
              setPlateOnly(val);
              if (selectedState !== 'ALL') handleStateFilter(selectedState, val);
            }}
            options={[
              { value: 'true', label: 'Standard Plate RTOs Only (<= 99)' },
              { value: 'all', label: 'All Vahan Offices (incl. UO, STA, Fitness)' },
            ]}
          />
          <label style={{ display: 'inline-flex', flexDirection: 'column', gap: '4px', fontSize: '0.84rem', flex: '1 1 220px' }}>
            <span style={{ color: 'var(--ink-muted)', fontWeight: 600 }}>Search City / RTO Code</span>
            <div style={{ display: 'flex', gap: '8px' }}>
              <input
                type="text"
                className="input"
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                placeholder="e.g. Pune, Koramangala, MH-12"
                style={{ flex: 1 }}
              />
              <button type="submit" className="btn btn-primary">
                Search
              </button>
            </div>
          </label>
        </form>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Plate Code</th>
                <th>Vahan Code</th>
                <th>Office Name</th>
                <th>State / UT</th>
                <th>Category</th>
              </tr>
            </thead>
            <tbody>
              {displayedOffices.slice(0, 60).map((office) => (
                <tr key={`${office.vahan_state_code}-${office.rto_number}`}>
                  <td className="mono" style={{ fontWeight: 700, color: 'var(--accent)' }}>
                    {office.plate_code}
                  </td>
                  <td className="mono">{office.code}</td>
                  <td>{office.office_name}</td>
                  <td>
                    {office.state_name} <span className="mono">({office.state_code})</span>
                  </td>
                  <td>
                    <span className={`badge ${office.is_standard_plate_code ? 'badge-ok' : 'badge-warn'}`}>
                      {CATEGORY_LABELS[office.office_category] || office.office_category}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
