import React from 'react';
import CodeSnippet from './CodeSnippet.jsx';

export default function JsonViewer({ label = 'JSON Response', data }) {
  const formatted = typeof data === 'string' ? data : JSON.stringify(data, null, 2);
  return <CodeSnippet label={label} code={formatted} />;
}
