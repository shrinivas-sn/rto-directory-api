import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const frontendDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dataDir = path.resolve(frontendDir, '..', 'data', 'rto');
const meta = JSON.parse(fs.readFileSync(path.join(dataDir, 'meta.json'), 'utf8'));
const publicDir = path.join(frontendDir, 'public');
const outPng = path.join(publicDir, 'og-image.png');
const tempHtml = path.join(publicDir, '.og-image-render.html');

const chromeCandidates = [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
];

const browser = chromeCandidates.find((p) => fs.existsSync(p));
if (!browser) {
  throw new Error(`No headless Chrome/Edge binary found in: ${chromeCandidates.join(', ')}`);
}

const c = meta.counts || {};
const fmt = (n) => Number(n).toLocaleString('en-IN');

const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <style>
      * { box-sizing: border-box; margin: 0; padding: 0; }
      html, body {
        width: 1200px;
        height: 630px;
        overflow: hidden;
        background: #F6F7F4;
        color: #14181F;
        font-family: "Segoe UI", system-ui, -apple-system, sans-serif;
      }
      .frame {
        width: 1200px;
        height: 630px;
        padding: 44px 52px;
        display: flex;
        flex-direction: column;
        justify-content: space-between;
        background: linear-gradient(180deg, #F6F7F4 0%, #EAECEF 100%);
        border: 2px solid #D2D8E0;
      }
      .top {
        display: flex;
        align-items: center;
        justify-content: space-between;
        border-bottom: 1.5px solid #D2D8E0;
        padding-bottom: 18px;
      }
      .brand {
        display: flex;
        align-items: center;
        gap: 14px;
        font-size: 22px;
        font-weight: 700;
        color: #14181F;
      }
      .seal {
        padding: 6px 12px;
        border-radius: 5px;
        background: #134287;
        color: #FFFFFF;
        font-family: Consolas, monospace;
        font-size: 14px;
        font-weight: 700;
        letter-spacing: 0.06em;
      }
      .badge {
        font-family: Consolas, monospace;
        font-size: 14px;
        font-weight: 600;
        color: #A8580A;
        border: 1.5px solid #A8580A;
        padding: 6px 14px;
        border-radius: 4px;
        background: #FFFFFF;
      }
      .main {
        display: grid;
        grid-template-columns: 1.12fr 0.88fr;
        gap: 36px;
        align-items: center;
      }
      h1 {
        font-size: 44px;
        line-height: 1.12;
        color: #14181F;
        margin-bottom: 16px;
      }
      p {
        font-size: 20px;
        line-height: 1.45;
        color: #4A5568;
      }
      .plate-card {
        background: #FFFFFF;
        border: 1.5px solid #D2D8E0;
        border-top: 4px solid #134287;
        border-radius: 6px;
        padding: 22px 24px;
      }
      .card-title {
        font-family: Consolas, monospace;
        font-size: 13.5px;
        color: #134287;
        margin-bottom: 14px;
        font-weight: 700;
      }
      .row {
        display: flex;
        justify-content: space-between;
        padding: 9px 0;
        border-top: 1px solid #EAECEF;
        font-size: 16.5px;
      }
      .row strong {
        font-family: Consolas, monospace;
        color: #14181F;
      }
      .footer {
        display: flex;
        justify-content: space-between;
        align-items: center;
        border-top: 1.5px solid #D2D8E0;
        padding-top: 16px;
        font-size: 15.5px;
        color: #4A5568;
      }
      .mono {
        font-family: Consolas, monospace;
        color: #134287;
        font-weight: 600;
      }
    </style>
  </head>
  <body>
    <div class="frame">
      <div class="top">
        <div class="brand">
          <span class="seal">IND RTO</span>
          <span>India RTO Directory &amp; Vehicle Registration API</span>
        </div>
        <div class="badge">KEYLESS • CORS * • MoRTH</div>
      </div>

      <div class="main">
        <div>
          <h1>Indian RTO Codes &amp; Registration Plate Parser</h1>
          <p>Lookup all ${fmt(c.offices ?? 1676)} active Vahan offices across ${c.states ?? 36} States/UTs and decode standard or Bharat Series plates.</p>
        </div>

        <div class="plate-card">
          <div class="card-title">GET /v1/rto/parse?number=MH12DE1432</div>
          <div class="row"><span>Total Vahan Offices</span><strong>${fmt(c.offices ?? 1676)}</strong></div>
          <div class="row"><span>Standard Plate RTOs</span><strong>${fmt(c.standard_plate_offices ?? 1225)}</strong></div>
          <div class="row"><span>States &amp; Union Territories</span><strong>${c.states ?? 36}</strong></div>
          <div class="row"><span>Plate Formats</span><strong>Standard + BH</strong></div>
          <div class="row"><span>Prefix Aliases</span><strong>OD/OR • TG/TS</strong></div>
        </div>
      </div>

      <div class="footer">
        <span>Source: MoRTH / NIC Parivahan Analytics • Open Reproduction Policy</span>
        <span class="mono">/v1/rto/lookup • /v1/rto/parse • /v1/rto/states</span>
      </div>
    </div>
  </body>
</html>`;

await fs.promises.mkdir(publicDir, { recursive: true });
await fs.promises.writeFile(tempHtml, html);

try {
  execFileSync(
    browser,
    [
      '--headless',
      '--disable-gpu',
      '--hide-scrollbars',
      '--window-size=1200,630',
      `--screenshot=${outPng}`,
      `file:///${tempHtml.replace(/\\/g, '/')}`,
    ],
    { stdio: 'pipe' },
  );
  const stat = await fs.promises.stat(outPng);
  console.log(`[og-image] Generated ${outPng} (${(stat.size / 1024).toFixed(1)} KB)`);
} finally {
  await fs.promises.rm(tempHtml, { force: true });
}
