import React, { useEffect, useState } from 'react';
import snapshot from '../generated/snapshot.json';
import StatusBadge from '../components/StatusBadge.jsx';
import { PARIVAHAN_COPYRIGHT_URL, PARIVAHAN_DASHBOARD_URL } from '../content/site.js';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
function formatDisplayDate(value) {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value || '');
  return `${String(d.getUTCDate()).padStart(2, '0')} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

export default function StatusPage() {
  const [healthState, setHealthState] = useState({ online: true, checkedAt: null });

  useEffect(() => {
    fetch('/health')
      .then((res) => setHealthState({ online: res.ok, checkedAt: new Date().toISOString() }))
      .catch(() => setHealthState({ online: false, checkedAt: new Date().toISOString() }));
  }, []);

  const meta = snapshot.meta;
  const counts = meta.counts;

  return (
    <div style={{ display: 'grid', gap: '20px' }}>
      <section className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
          <h1 style={{ marginBottom: 0 }}>Service Status &amp; Source Provenance</h1>
          <StatusBadge online={healthState.online} />
        </div>
        <p style={{ color: 'var(--ink-muted)', marginTop: '10px', marginBottom: 0 }}>
          {`Last updated: ${formatDisplayDate(meta.fetched_at)}`} · Snapshot ingested at <span className="mono">{meta.fetched_at}</span>.
          {healthState.checkedAt ? ` Live /health probed at ${healthState.checkedAt}.` : ''}
        </p>
      </section>

      <section className="card">
        <h2>Coverage Breakdown</h2>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Metric</th>
                <th>Count</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>States &amp; Union Territories</td>
                <td className="mono">{counts.states}</td>
              </tr>
              <tr>
                <td>Total Active Vahan Offices</td>
                <td className="mono">{counts.offices}</td>
              </tr>
              <tr>
                <td>Standard Two-Digit Plate RTOs</td>
                <td className="mono">{counts.standard_plate_offices}</td>
              </tr>
              <tr>
                <td>Unit / MVI Offices</td>
                <td className="mono">{counts.categories.unit_office}</td>
              </tr>
              <tr>
                <td>State Transport Authorities</td>
                <td className="mono">{counts.categories.state_transport_authority}</td>
              </tr>
              <tr>
                <td>Authorized Fitness Testing Centers</td>
                <td className="mono">{counts.categories.fitness_testing_center}</td>
              </tr>
              <tr>
                <td>Dataset SHA-256 Digest</td>
                <td className="mono" style={{ fontSize: '0.82rem', wordBreak: 'break-all' }}>
                  {meta.sha256}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section className="card">
        <h2>Authoritative Source &amp; License</h2>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Source</th>
                <th>License &amp; Terms</th>
                <th>Endpoint Pattern</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>
                  <a href={PARIVAHAN_DASHBOARD_URL} target="_blank" rel="noopener noreferrer">
                    {meta.source.name}
                  </a>
                </td>
                <td>
                  <a href={PARIVAHAN_COPYRIGHT_URL} target="_blank" rel="noopener noreferrer">
                    {meta.license.short}
                  </a>
                </td>
                <td className="mono" style={{ fontSize: '0.82rem' }}>
                  {meta.source.endpoint_url}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
