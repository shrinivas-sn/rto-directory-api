import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptsDir = path.dirname(fileURLToPath(import.meta.url));
const snapFile = path.resolve(scriptsDir, '..', 'src', 'generated', 'snapshot.json');

test('build-snapshot generates verified RTO counts across 36 States/UTs', () => {
  const snap = JSON.parse(fs.readFileSync(snapFile, 'utf8'));
  assert.equal(snap.meta.counts.offices, 1676);
  assert.equal(snap.meta.counts.states, 36);
  assert.equal(snap.states.length, 36);
  assert.ok(snap.featured_offices.length >= 40);
  const pune = snap.featured_offices.find((o) => o.code === 'MH-12');
  assert.ok(pune, 'Expected MH-12 in featured_offices');
});
