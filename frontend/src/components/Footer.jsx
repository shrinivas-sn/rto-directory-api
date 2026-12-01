import React from 'react';
import { Link } from 'react-router-dom';
import { PARIVAHAN_COPYRIGHT_URL, PARIVAHAN_DASHBOARD_URL } from '../content/site.js';

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="footer-inner">
        <div>
          Data sourced from{' '}
          <a href={PARIVAHAN_DASHBOARD_URL} target="_blank" rel="noopener noreferrer">
            MoRTH / NIC Parivahan Analytics
          </a>{' '}
          under{' '}
          <a href={PARIVAHAN_COPYRIGHT_URL} target="_blank" rel="noopener noreferrer">
            Open Reproduction Policy
          </a>
          .
        </div>
        <div className="nav-links">
          <Link to="/docs">Docs</Link>
          <Link to="/playground">Playground</Link>
          <Link to="/guides">Guides</Link>
          <Link to="/status">Status</Link>
        </div>
      </div>
    </footer>
  );
}
