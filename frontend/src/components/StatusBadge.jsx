import React from 'react';

export default function StatusBadge({ online = true, label }) {
  const text = label || (online ? 'Operational' : 'Offline');
  return <span className={`badge ${online ? 'badge-ok' : 'badge-err'}`}>{text}</span>;
}
