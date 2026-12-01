import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { parsePlateNumber, normalizeLookupCode } from '../src/lib/plateParser.js';

describe('backend/src/lib/plateParser', () => {
  it('parses standard Indian plates with or without separators', () => {
    const p1 = parsePlateNumber('MH12DE1432');
    assert.equal(p1.valid, true);
    assert.equal(p1.plate_type, 'standard');
    assert.equal(p1.state_prefix, 'MH');
    assert.equal(p1.rto_number, 12);
    assert.equal(p1.lookup_code, 'MH-12');
    assert.equal(p1.series, 'DE');
    assert.equal(p1.serial, '1432');
    assert.equal(p1.formatted, 'MH 12 DE 1432');

    const p2 = parsePlateNumber('mh-12-de-1432');
    assert.equal(p2.normalized, 'MH12DE1432');
  });

  it('handles Delhi single-digit RTO codes and 3-letter series', () => {
    const p = parsePlateNumber('DL1CAA1234');
    assert.equal(p.valid, true);
    assert.equal(p.state_prefix, 'DL');
    assert.equal(p.rto_number, 1);
    assert.equal(p.lookup_code, 'DL-01');
    assert.equal(p.series, 'CAA');
    assert.equal(p.serial, '1234');
  });

  it('parses Odisha OD and Telangana TS legacy prefixes', () => {
    const od = parsePlateNumber('OD02AB1001');
    assert.equal(od.lookup_code, 'OD-02');
    const ts = parsePlateNumber('TS09PA4444');
    assert.equal(ts.lookup_code, 'TS-09');
  });

  it('parses Bharat Series (BH) registration plates', () => {
    const bh = parsePlateNumber('22BH1234AA');
    assert.equal(bh.valid, true);
    assert.equal(bh.plate_type, 'bharat_series');
    assert.equal(bh.registration_year, 2022);
    assert.equal(bh.serial, '1234');
    assert.equal(bh.series, 'AA');
    assert.equal(bh.formatted, '22 BH 1234 AA');
    assert.equal(bh.lookup_code, null);
  });

  it('rejects invalid plate strings and zero serials', () => {
    assert.equal(parsePlateNumber('MH12').valid, false);
    assert.equal(parsePlateNumber('INVALID').valid, false);
    assert.equal(parsePlateNumber('MH12DE0000').valid, false);
  });

  it('normalizes RTO lookup codes (1-digit, 2-digit, 3-digit)', () => {
    assert.equal(normalizeLookupCode('mh12'), 'MH-12');
    assert.equal(normalizeLookupCode('MH-1'), 'MH-01');
    assert.equal(normalizeLookupCode('TN612'), 'TN-612');
    assert.equal(normalizeLookupCode('bad!'), null);
  });
});
