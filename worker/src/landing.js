import { PAYMENT } from '../../src/payment.js';

const PAY_TO_QR_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="180" height="180" viewBox="0 0 31 31" shape-rendering="crispEdges" role="img" aria-label="QR code for USDC payment address"><title>USDC pay-to address QR</title><path fill="#ffffff" d="M0 0h31v31H0z"/><path stroke="#0b1220" d="M1 1.5h7m2 0h2m1 0h1m1 0h2m3 0h2m1 0h7M1 2.5h1m5 0h1m3 0h2m1 0h1m1 0h1m2 0h1m3 0h1m5 0h1M1 3.5h1m1 0h3m1 0h1m1 0h1m1 0h1m1 0h1m1 0h3m1 0h1m3 0h1m1 0h3m1 0h1M1 4.5h1m1 0h3m1 0h1m1 0h1m3 0h7m3 0h1m1 0h3m1 0h1M1 5.5h1m1 0h3m1 0h1m1 0h1m1 0h1m3 0h3m2 0h2m1 0h1m1 0h3m1 0h1M1 6.5h1m5 0h1m1 0h4m1 0h3m2 0h2m2 0h1m5 0h1M1 7.5h7m1 0h1m1 0h1m1 0h1m1 0h1m1 0h1m1 0h1m1 0h1m1 0h7M9 8.5h2m2 0h1m3 0h3M1 9.5h1m1 0h5m4 0h3m1 0h2m1 0h2m2 0h5M1 10.5h3m1 0h2m1 0h2m2 0h1m2 0h2m5 0h5m2 0h1M1 11.5h2m2 0h3m2 0h2m2 0h3m1 0h2m2 0h1m1 0h3m1 0h1M1 12.5h1m1 0h3m2 0h2m1 0h3m2 0h3m3 0h2m1 0h1m3 0h1M1 13.5h3m1 0h3m4 0h1m1 0h3m1 0h2m2 0h1m1 0h1m1 0h2M2 14.5h4m2 0h2m1 0h3m3 0h1m2 0h4m1 0h1m3 0h1M1 15.5h1m3 0h1m1 0h1m1 0h1m1 0h1m4 0h2m1 0h1m2 0h1m2 0h2m1 0h1M1 16.5h2m5 0h3m2 0h1m4 0h1m2 0h2m1 0h3m1 0h1M4 17.5h1m1 0h2m1 0h4m3 0h1m1 0h2m1 0h4m2 0h3M1 18.5h2m1 0h1m3 0h1m2 0h1m2 0h1m2 0h1m1 0h1m5 0h1m3 0h1M1 19.5h1m1 0h2m1 0h4m2 0h6m1 0h4m2 0h2M1 20.5h1m1 0h3m2 0h1m1 0h5m4 0h2m1 0h2m4 0h1M1 21.5h1m1 0h6m3 0h2m1 0h3m3 0h8M9 22.5h1m1 0h2m6 0h1m1 0h1m3 0h2m2 0h1M1 23.5h7m4 0h1m3 0h2m1 0h3m1 0h1m1 0h1m2 0h1M1 24.5h1m5 0h1m1 0h1m1 0h1m1 0h1m1 0h1m2 0h4m3 0h2M1 25.5h1m1 0h3m1 0h1m1 0h1m1 0h3m2 0h10m1 0h1m1 0h1M1 26.5h1m1 0h3m1 0h1m1 0h1m1 0h1m3 0h1m4 0h1m3 0h1m3 0h1M1 27.5h1m1 0h3m1 0h1m1 0h2m2 0h2m1 0h3m1 0h2m1 0h1m1 0h4M1 28.5h1m5 0h1m4 0h1m1 0h1m4 0h1m1 0h4m3 0h1M1 29.5h7m1 0h1m1 0h1m1 0h1m2 0h1m5 0h1m2 0h3"/></svg>`;

const SAMPLES = {
  invoice: {
    template: 'invoice',
    title: 'INV-2026-001',
    date: '2026-12-24',
    issuer: { name: 'QuickBuild Labs', address: '123 Demo St' },
    client: { name: 'Acme Corp', address: '456 Client Ave' },
    items: [
      { description: 'PDF render API', qty: 1, unitPrice: 40 },
      { description: 'Support', qty: 2, unitPrice: 15 },
    ],
    subtotal: 70,
    tax: 5.6,
    total: 75.6,
  },
  receipt: {
    template: 'receipt',
    title: 'RCP-8842',
    date: '2026-12-24',
    issuer: { name: 'Corner Cafe' },
    recipient: { name: 'Walk-in Customer' },
    items: [{ description: 'Latte + pastry', qty: 1, unitPrice: 12.5 }],
    tax: 5,
  },
  quote: {
    template: 'quote',
    title: 'QUO-501',
    date: '2026-12-24',
    issuer: { name: 'BuildCo Services' },
    client: { name: 'Future Client LLC' },
    items: [
      { description: 'Design phase', qty: 1, unitPrice: 2500 },
      { description: 'Implementation', qty: 40, unitPrice: 120 },
    ],
    subtotal: 7300,
    tax: 0,
    total: 7300,
    notes: 'Valid 30 days',
  },
  certificate: {
    template: 'certificate',
    recipient: 'Alex Rivera',
    title: 'Certificate of Completion',
    issuer: 'PDF Gate Academy',
    date: '2026-12-24',
    certificateId: 'CERT-2026-042',
    note: 'Successfully completed the API Integration workshop',
  },
};

export function renderLandingHtml() {
  const payTo = PAYMENT.payTo;
  const samplesJson = JSON.stringify(SAMPLES).replace(/</g, '\\u003c');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>PDF Gate</title>
  <style>
    :root { --bg:#0b1220; --card:#121a2b; --text:#e8eef9; --muted:#9fb0cc; --accent:#7dd3fc; --warn:#fbbf24; --border:#243049; }
    * { box-sizing: border-box; }
    body { margin: 0; font-family: ui-sans-serif, system-ui, sans-serif; background: var(--bg); color: var(--text); line-height: 1.5; }
    .wrap { max-width: 960px; margin: 0 auto; padding: 2rem 1.25rem 4rem; }
    h1 { margin: 0 0 .5rem; }
    .lead { color: var(--muted); margin-bottom: 1.5rem; max-width: 60ch; }
  .meta { font-size: .9rem; margin-bottom: 1.5rem; }
  .meta a { color: var(--accent); }
    .grid { display: grid; gap: 1.25rem; }
    @media (min-width: 800px) { .grid { grid-template-columns: 1fr 1fr; } }
    .card { background: var(--card); border: 1px solid var(--border); border-radius: 12px; padding: 1.25rem; }
    label { display: block; font-size: .85rem; color: var(--muted); margin: .5rem 0 .25rem; }
    select, input, textarea { width: 100%; background: #0a0f18; color: var(--text); border: 1px solid var(--border); border-radius: 8px; padding: .55rem .75rem; font: inherit; }
    textarea { min-height: 200px; font-family: ui-monospace, monospace; font-size: .8rem; }
    button { cursor: pointer; border: 0; border-radius: 8px; padding: .55rem 1rem; font-weight: 600; margin: .35rem .35rem 0 0; }
    .btn-primary { background: var(--accent); color: #0c4a6e; }
    .btn-secondary { background: #1e293b; color: var(--text); border: 1px solid var(--border); }
    .pay-box { display: flex; gap: 1rem; flex-wrap: wrap; align-items: flex-start; }
    .addr { word-break: break-all; font-size: .8rem; color: var(--warn); }
    .qr { background: #fff; border-radius: 8px; padding: 4px; border: 1px solid var(--border); }
    pre { font-size: .78rem; overflow-x: auto; background: #0a0f18; padding: .75rem; border-radius: 8px; border: 1px solid var(--border); white-space: pre-wrap; }
    iframe { width: 100%; height: 420px; border: 1px solid var(--border); border-radius: 8px; background: #fff; margin-top: .75rem; }
    .tabs { display: flex; gap: .5rem; margin: .75rem 0 .25rem; }
    .tab { background: #1e293b; color: var(--muted); border: 1px solid var(--border); padding: .35rem .65rem; border-radius: 6px; font-size: .8rem; }
    .tab.active { color: var(--accent); border-color: var(--accent); }
    .tabpanel[hidden] { display: none; }
  </style>
</head>
<body>
  <div class="wrap">
    <h1>PDF Gate</h1>
    <p class="lead">Generate <strong>invoice</strong>, <strong>receipt</strong>, <strong>quote</strong>, and <strong>certificate</strong> PDFs with <code>pdf-lib</code> on Cloudflare Workers. Free preview is watermarked; pay <strong>0.05 USDC</strong> on Base for clean PDFs.</p>
    <p class="meta">API discovery: <a href="/openapi.json">openapi.json</a> · <a href="/llms.txt">llms.txt</a> · <a href="/health">/health</a></p>

    <section class="card" style="margin-bottom:1.25rem;border-color:var(--accent)">
      <h2>No Crypto? Pay with Card / PayPal via Ko-fi ($1 = 20 PDFs, $5 = 100 PDFs)</h2>
      <p style="color:var(--muted);font-size:.9rem">Generate an API key, paste it in the <strong>Message</strong> box when you pay on Ko-fi, then call <code>POST /api/render/paid</code> with <code>X-API-Key</code>.</p>
      <label for="kofiKey">Your API key</label>
      <div style="display:flex;gap:.5rem;flex-wrap:wrap;align-items:center;margin-bottom:.5rem">
        <input id="kofiKey" readonly placeholder="pg_..." style="flex:1;min-width:12rem" aria-label="Ko-fi API key" />
        <button type="button" class="btn-primary" id="genKofiKey">Generate API Key</button>
        <button type="button" class="btn-secondary" id="copyKofiKey">Copy Key</button>
      </div>
      <p style="font-size:.9rem">Pay at <a href="https://ko-fi.com/quynb51448" target="_blank" rel="noopener">ko-fi.com/quynb51448</a> and paste your <code>pg_...</code> key in the <strong>Message</strong> field on checkout.</p>
      <button type="button" class="btn-secondary" id="checkKofiCredits">Check Credits</button>
      <p id="kofiStatus" style="font-size:.9rem;color:var(--accent);margin-top:.5rem" role="status"></p>
      <pre id="kofiCurl" style="margin-top:.75rem">curl -sS -X POST "$ORIGIN/api/render/paid" \\
  -H 'Content-Type: application/json' \\
  -H 'X-API-Key: pg_your_key_here' \\
  -d '{"template":"invoice",...}' \\
  --output paid.pdf</pre>
    </section>

    <section class="card" style="margin-bottom:1.25rem">
      <h2>Try free preview</h2>
      <label for="template">Template</label>
      <select id="template" aria-label="template">
        <option value="invoice">invoice</option>
        <option value="receipt">receipt</option>
        <option value="quote">quote</option>
        <option value="certificate">certificate</option>
      </select>
      <label for="payload">JSON payload</label>
      <textarea id="payload"></textarea>
      <button type="button" class="btn-primary" id="renderFree">Generate Free Preview PDF</button>
      <a id="downloadLink" href="#" download="preview.pdf" style="display:none;margin-left:.5rem;color:var(--accent);font-size:.9rem">Download PDF</a>
      <iframe id="preview" title="PDF preview"></iframe>
    </section>

    <div class="grid">
      <section class="card">
        <h2>Integration snippets</h2>
        <div class="tabs" role="tablist">
          <button type="button" class="tab active" data-tab="curl">curl</button>
          <button type="button" class="tab" data-tab="x402">x402 JS</button>
        </div>
        <div id="panel-curl" class="tabpanel">
          <pre id="curlSnippet"></pre>
        </div>
        <div id="panel-x402" class="tabpanel" hidden>
          <pre>import { wrapFetchWithPayment } from '@x402/fetch';
import { ExactEvmScheme } from '@x402/evm/exact/client';

const fetchWithPay = wrapFetchWithPayment(fetch, {
  schemes: { 'eip155:8453': new ExactEvmScheme() },
});

const payload = JSON.parse(document.getElementById('payload').value);
const res = await fetchWithPay('/api/render/paid', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(payload),
});
const pdf = await res.arrayBuffer();</pre>
        </div>
      </section>
      <section class="card">
        <h2>Paid clean PDF — 0.05 USDC</h2>
        <div class="pay-box">
          <div class="qr">${PAY_TO_QR_SVG}</div>
          <div>
            <p>Send <strong>0.05 USDC</strong> on Base to:</p>
            <p class="addr" id="payTo">${payTo}</p>
          </div>
        </div>
        <label for="apiKeyPaid">X-API-Key (Ko-fi credits, optional)</label>
        <input id="apiKeyPaid" name="apiKeyPaid" placeholder="pg_..." autocomplete="off" />
        <label for="txHash">Transaction hash (direct USDC, optional)</label>
        <input id="txHash" name="txHash" placeholder="0x..." autocomplete="off" />
        <button type="button" class="btn-secondary" id="renderPaid">Render paid PDF</button>
        <p style="color:var(--muted);font-size:.85rem;margin-top:1rem">x402: <code>POST /api/render/paid</code> without payment returns HTTP 402 + <code>payment-required</code>.</p>
      </section>
    </div>
  </div>
  <script>
    const samples = ${samplesJson};
    const tpl = document.getElementById('template');
    const payload = document.getElementById('payload');
    function loadSample() {
      const t = tpl.value;
      payload.value = JSON.stringify(samples[t], null, 2);
      updateCurl();
    }
    tpl.onchange = loadSample;
    loadSample();
    function randomPgKey() {
      const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
      const arr = new Uint8Array(20);
      crypto.getRandomValues(arr);
      let s = 'pg_';
      for (let i = 0; i < 20; i++) s += chars[arr[i] % chars.length];
      return s;
    }
    const kofiKeyEl = document.getElementById('kofiKey');
    function syncKofiCurl() {
      const k = kofiKeyEl.value.trim() || 'pg_your_key_here';
      document.getElementById('kofiCurl').textContent =
        "curl -sS -X POST \\"/api/render/paid\\" \\\\\\n  -H 'Content-Type: application/json' \\\\\\n  -H 'X-API-Key: " + k + "' \\\\\\n  -d '<json payload>' \\\\\\n  --output paid.pdf";
    }
    document.getElementById('genKofiKey').onclick = () => {
      const k = randomPgKey();
      kofiKeyEl.value = k;
      document.getElementById('apiKeyPaid').value = k;
      syncKofiCurl();
    };
    document.getElementById('copyKofiKey').onclick = async () => {
      const k = kofiKeyEl.value.trim();
      if (!k) { alert('Generate a key first'); return; }
      try { await navigator.clipboard.writeText(k); alert('Copied'); } catch { alert(k); }
    };
    kofiKeyEl.addEventListener('input', () => {
      syncKofiCurl();
      document.getElementById('apiKeyPaid').value = kofiKeyEl.value.trim();
    });
    document.getElementById('checkKofiCredits').onclick = async () => {
      const k = kofiKeyEl.value.trim().toLowerCase();
      const st = document.getElementById('kofiStatus');
      if (!/^pg_[a-z0-9]{12,32}$/.test(k)) { st.textContent = 'Enter a valid pg_ key first'; return; }
      const res = await fetch('/api/kofi/status?key=' + encodeURIComponent(k));
      const j = await res.json();
      if (!res.ok) { st.textContent = j.error || res.status; return; }
      st.textContent = 'Credits: ' + j.credits + (j.updatedAt ? ' (updated ' + j.updatedAt + ')' : '');
    };
    function updateCurl() {
      const body = payload.value.replace(/'/g, "'\\\\''");
      document.getElementById('curlSnippet').textContent =
        "curl -sS -X POST \"$ORIGIN/api/render/free\" \\\\\\n  -H 'Content-Type: application/json' \\\\\\n  -d '" + body + "' \\\\\\n  --output preview.pdf";
    }
    payload.addEventListener('input', updateCurl);
    document.querySelectorAll('.tab').forEach((btn) => {
      btn.onclick = () => {
        document.querySelectorAll('.tab').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        document.getElementById('panel-curl').hidden = btn.dataset.tab !== 'curl';
        document.getElementById('panel-x402').hidden = btn.dataset.tab !== 'x402';
      };
    });
    function showPdf(buf) {
      const blob = new Blob([buf], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      document.getElementById('preview').src = url;
      const dl = document.getElementById('downloadLink');
      dl.href = url;
      dl.style.display = 'inline';
    }
    document.getElementById('renderFree').onclick = async () => {
      let body;
      try { body = JSON.parse(payload.value); } catch { alert('Invalid JSON'); return; }
      const res = await fetch('/api/render/free', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      if (!res.ok) { alert(await res.text()); return; }
      showPdf(await res.arrayBuffer());
    };
    document.getElementById('renderPaid').onclick = async () => {
      let body;
      try { body = JSON.parse(payload.value); } catch { alert('Invalid JSON'); return; }
      const tx = document.getElementById('txHash').value.trim();
      const apiKey = document.getElementById('apiKeyPaid').value.trim();
      const headers = { 'Content-Type': 'application/json' };
      if (apiKey) headers['X-API-Key'] = apiKey;
      if (tx) headers['X-Payment-Tx'] = tx;
      const res = await fetch('/api/render/paid', { method: 'POST', headers, body: JSON.stringify(body) });
      if (!res.ok) { alert(await res.text()); return; }
      showPdf(await res.arrayBuffer());
    };
  </script>
</body>
</html>`;
}