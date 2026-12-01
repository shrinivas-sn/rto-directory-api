import React from 'react';
import { Link, useParams } from 'react-router-dom';
import { GUIDES } from '../content/guidesData.js';
import CodeSnippet from '../components/CodeSnippet.jsx';
import NotFoundPage from './NotFoundPage.jsx';
import { DEFAULT_SITE_URL } from '../content/site.js';
import { useOrigin } from '../lib/site.jsx';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
function formatDisplayDate(value) {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value || '');
  return `${String(d.getUTCDate()).padStart(2, '0')} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

export default function GuidesPage() {
  const { id } = useParams();
  const origin = useOrigin();

  if (id && !GUIDES.some((g) => g.id === id)) {
    return <NotFoundPage />;
  }

  const activeGuide = id ? GUIDES.find((g) => g.id === id) : GUIDES[0];

  return (
    <div className="guides-grid">
      <aside aria-label="Guide directory">
        <div className="card" style={{ padding: '14px' }}>
          <h2 style={{ fontSize: '1rem', marginBottom: '10px' }}>Technical Guides ({GUIDES.length})</h2>
          {GUIDES.map((guide) => (
            <Link
              key={guide.id}
              to={`/guides/${guide.id}`}
              className={`guide-nav-card${activeGuide.id === guide.id ? ' active' : ''}`}
            >
              <div className="badge badge-blue" style={{ marginBottom: '6px' }}>
                {guide.category}
              </div>
              <div style={{ fontWeight: 600, fontSize: '0.92rem', lineHeight: 1.35 }}>{guide.title}</div>
            </Link>
          ))}
        </div>
      </aside>

      <article className="card">
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '10px' }}>
          <span className="badge badge-blue">{activeGuide.category}</span>
          <span className="badge badge-warn">{activeGuide.readTime}</span>
          <span className="mono" style={{ fontSize: '0.82rem', color: 'var(--ink-muted)' }}>
            {activeGuide.date}
          </span>
        </div>
        <h1>{activeGuide.title}</h1>
          <p style={{ fontSize: '0.88rem', opacity: 0.78, margin: '4px 0 8px' }}>{`Last updated: ${formatDisplayDate(activeGuide.date)}`}</p>
        <p style={{ fontSize: '1.02rem', color: 'var(--ink-muted)' }}>{activeGuide.summary}</p>

        {activeGuide.sections.map((section) => (
          <section key={section.heading} style={{ marginTop: '20px' }}>
            <h2>{section.heading}</h2>
            <p>{section.content}</p>
            {section.code ? (
              <CodeSnippet
                label="Example Request"
                code={section.code.replaceAll(DEFAULT_SITE_URL, origin)}
              />
            ) : null}
          </section>
        ))}
      </article>
    </div>
  );
}
