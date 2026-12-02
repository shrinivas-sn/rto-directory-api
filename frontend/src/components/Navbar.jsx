import React from 'react';
import { NavLink } from 'react-router-dom';
import StatusBadge from './StatusBadge.jsx';

export default function Navbar({ isOnline = true }) {
  return (
    <header className="site-header">
      <div className="nav-inner">
        <NavLink to="/" className="brand-link">
          <span className="brand-ind-badge" aria-hidden="true">IND</span>
          <span>India RTO Directory API</span>
        </NavLink>
        <nav className="nav-links" aria-label="Primary">
          <NavLink to="/" end className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>
            Directory
          </NavLink>
          <NavLink to="/docs" className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>
            Docs
          </NavLink>
          <NavLink to="/playground" className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>
            Playground
          </NavLink>
          <NavLink to="/guides" className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>
            Guides
          </NavLink>
          <NavLink to="/about" className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>
            About
          </NavLink>
          <NavLink to="/status" className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>
            Status
          </NavLink>
          <StatusBadge online={isOnline} />
        </nav>
      </div>
    </header>
  );
}
