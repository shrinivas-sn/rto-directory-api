import React from 'react';

export default function CustomSelect({ id, label, value, onChange, options = [] }) {
  return (
    <label htmlFor={id} style={{ display: 'inline-flex', flexDirection: 'column', gap: '4px', fontSize: '0.84rem' }}>
      {label ? <span style={{ color: 'var(--ink-muted)', fontWeight: 600 }}>{label}</span> : null}
      <select id={id} className="select" value={value} onChange={(e) => onChange(e.target.value)}>
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
    </label>
  );
}
