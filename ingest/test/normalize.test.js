import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  parseStateOptions,
  classifyOffice,
  formatRtoCode,
  cleanOfficeName,
  normalizeDataset,
} from '../lib/normalize.js';

describe('ingest/lib/normalize', () => {
  it('extracts state options from analytics HTML and decodes entities', () => {
    const html = `
      <select id="stateCode">
        <option value="">--- Select State ---</option>
        <option value="AN">Andaman &amp; Nicobar Island</option>
        <option value="MH">Maharashtra</option>
        <option value="OR">Odisha</option>
      </select>
    `;
    const states = parseStateOptions(html);
    assert.deepEqual(states, [
      { vahan_code: 'AN', source_name: 'Andaman & Nicobar Island' },
      { vahan_code: 'MH', source_name: 'Maharashtra' },
      { vahan_code: 'OR', source_name: 'Odisha' },
    ]);
  });

  it('formats 1-digit, 2-digit, 3-digit and Odisha OD plate aliases cleanly', () => {
    assert.deepEqual(formatRtoCode('MH', 1), {
      code: 'MH-01',
      code_compact: 'MH01',
      plate_code: 'MH-01',
      plate_code_compact: 'MH01',
    });
    assert.deepEqual(formatRtoCode('OR', 2), {
      code: 'OR-02',
      code_compact: 'OR02',
      plate_code: 'OD-02',
      plate_code_compact: 'OD02',
    });
    assert.deepEqual(formatRtoCode('TN', 612), {
      code: 'TN-612',
      code_compact: 'TN612',
      plate_code: 'TN-612',
      plate_code_compact: 'TN612',
    });
  });

  it('strips trailing state+rtoCode suffix and collapses whitespace in office names', () => {
    assert.equal(cleanOfficeName('BENGALURU CENTRAL  RTO - KA1'), 'BENGALURU CENTRAL RTO');
    assert.equal(cleanOfficeName(' RTO BARNALA - PB19'), 'RTO BARNALA');
    assert.equal(cleanOfficeName('AKLUJ - MH45'), 'AKLUJ');
  });

  it('classifies office categories accurately', () => {
    assert.equal(classifyOffice('AKLUJ - MH45', 45), 'registration_office');
    assert.equal(classifyOffice('ALANGUDI UO - TN641', 641), 'unit_office');
    assert.equal(classifyOffice('Badvel MVI Office - AP104', 104), 'unit_office');
    assert.equal(classifyOffice('STATE TRANSPORT AUTHORITY - AS999', 999), 'state_transport_authority');
    assert.equal(classifyOffice('CHECK POST - PY99', 99), 'checkpost');
    assert.equal(classifyOffice('LADO SARAI FITNESS CENTER - DL201', 201), 'fitness_testing_center');
    assert.equal(classifyOffice('M/S AMBA MOTORS - HR271', 271), 'fitness_testing_center');
  });

  it('normalizes full dataset with counts, aliases, and deterministic sorting', () => {
    const states = [
      { vahan_code: 'MH', source_name: 'Maharashtra' },
      { vahan_code: 'OR', source_name: 'Odisha' },
      { vahan_code: 'TG', source_name: 'Telangana' },
    ];
    const rawOffices = [
      { id: 10, stateCode: 'MH', rtoCode: 12, rtoName: 'PUNE - MH12' },
      { id: 11, stateCode: 'MH', rtoCode: 1, rtoName: 'MUMBAI (CENTRAL) - MH1' },
      { id: 20, stateCode: 'OR', rtoCode: 2, rtoName: 'BHUBANESWAR RTO - OR2' },
      { id: 30, stateCode: 'TG', rtoCode: 9, rtoName: 'RTA HYDERABAD-CENTRAL - TG9' },
      { id: 31, stateCode: 'TG', rtoCode: 116, rtoName: 'UNIT OFFICE ARMOOR - TG116' },
    ];
    const result = normalizeDataset(states, rawOffices);
    assert.equal(result.offices.length, 5);
    assert.equal(result.offices[0].code, 'MH-01');
    assert.equal(result.offices[0].is_standard_plate_code, true);
    assert.equal(result.offices[2].plate_code, 'OD-02');
    assert.deepEqual(result.offices[3].aliases, ['TS-09', 'TS09']);
    assert.equal(result.offices[4].office_category, 'unit_office');
    assert.equal(result.offices[4].is_standard_plate_code, false);
    assert.equal(result.states.length, 3);
    assert.equal(result.states.find((s) => s.code === 'OD').vahan_code, 'OR');
  });
});
