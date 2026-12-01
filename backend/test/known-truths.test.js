import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createApp } from '../src/app.js';

async function getJson(server, path) {
  const { port } = server.address();
  const res = await fetch(`http://127.0.0.1:${port}${path}`);
  return { status: res.status, json: await res.json() };
}

describe('known-truths (independent secondary sources)', () => {
  let server;

  before(async () => {
    const { app } = createApp({ rateLimit: false, quiet: true });
    server = app.listen(0, '127.0.0.1');
    await new Promise((r) => server.once('listening', r));
  });

  after(async () => {
    await new Promise((r) => server.close(r));
  });

  // Source: https://www.aptransport.org/html/registration-districtcodes.html
  // Quote: "2 | Ananthapur | 02"
  it('AP-02 resolves to Anantapur in Andhra Pradesh', async () => {
    const { status, json } = await getJson(server, '/v1/rto/lookup/AP-02');
    assert.equal(status, 200);
    assert.equal(json.data.state_code, 'AP');
    assert.match(json.data.office_name, /anantapur/i);
  });

  // Source: https://www.aptransport.org/html/registration-districtcodes.html
  // Quote: "20 | Visakhapatnam | 31,32,33 & 34"
  it('AP-31 resolves to Visakhapatnam in Andhra Pradesh', async () => {
    const { status, json } = await getJson(server, '/v1/rto/lookup/AP-31');
    assert.equal(status, 200);
    assert.equal(json.data.state_code, 'AP');
    assert.match(json.data.office_name, /vishakapatnam|visakhapatnam/i);
  });

  // Source: https://www.transport.telangana.gov.in/html/registration-districtcodes.html
  // Quote: "1 | ADILABAD | TS01"
  it('TS-01 resolves to Adilabad in Telangana', async () => {
    const { status, json } = await getJson(server, '/v1/rto/lookup/TS-01');
    assert.equal(status, 200);
    assert.equal(json.data.state_code, 'TG');
    assert.match(json.data.office_name, /adilabad/i);
  });

  // Source: https://www.transport.telangana.gov.in/html/registration-districtcodes.html
  // Quote: "9 | HYDERABAD | TS09, TS10, TS11, TS12, TS13"
  it('TS-09 resolves to Hyderabad in Telangana', async () => {
    const { status, json } = await getJson(server, '/v1/rto/lookup/TS-09');
    assert.equal(status, 200);
    assert.equal(json.data.state_code, 'TG');
    assert.match(json.data.office_name, /hyderabad/i);
  });

  // Source: https://en.wikipedia.org/wiki/List_of_RTO_districts_in_India
  // Quote: "MH-12 Pune Location: Sangam Bridge, Raja Bahadur Mills Road, Pune Jurisdiction: Pune"
  it('MH-12 resolves to Pune in Maharashtra', async () => {
    const { status, json } = await getJson(server, '/v1/rto/lookup/MH-12');
    assert.equal(status, 200);
    assert.equal(json.data.state_code, 'MH');
    assert.match(json.data.office_name, /pune/i);
  });
});
