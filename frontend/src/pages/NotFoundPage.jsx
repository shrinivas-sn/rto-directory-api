import React from 'react';
import { Link } from 'react-router-dom';

export default function NotFoundPage() {
  return (
    <section className="card">
      <h1>Page not found</h1>
      <p style={{ color: 'var(--ink-muted)' }}>
        The route you requested does not exist on the India RTO Directory API portal.
      </p>
      <div className="cta-row" style={{ marginBottom: 0 }}>
        <Link to="/" className="btn btn-primary">
          Back to Directory
        </Link>
        <Link to="/docs" className="btn">
          API Docs
        </Link>
      </div>
    </section>
  );
}
