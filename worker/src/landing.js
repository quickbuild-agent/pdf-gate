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
  <title>PDF Gate — Live Playground</title>
  <style>
    :root { --bg:#0b1220; --card:#121a2b; --text:#e8eef9; --muted:#9fb0cc; --accent:#7dd3fc; --warn:#fbbf24; --err:#f87171; --border:#243049; --pill:#1e293b; }
    * { box-sizing: border-box; }
    body { margin: 0; font-family: ui-sans-serif, system-ui, sans-serif; background: var(--bg); color: var(--text); line-height: 1.5; }
    .wrap { max-width: 1040px; margin: 0 auto; padding: 2rem 1.25rem 4rem; }
    h1 { margin: 0 0 .35rem; font-size: clamp(1.5rem, 4vw, 2rem); letter-spacing: -.02em; }
  .badge { display: inline-block; font-size: .7rem; font-weight: 700; text-transform: uppercase; letter-spacing: .08em; color: var(--accent); border: 1px solid var(--accent); border-radius: 999px; padding: .15rem .55rem; margin-bottom: .75rem; }
    .lead { color: var(--muted); margin-bottom: 1rem; max-width: 62ch; }
  .meta { font-size: .9rem; margin-bottom: 1.5rem; }
  .meta a { color: var(--accent); }
    .grid { display: grid; gap: 1.25rem; }
    @media (min-width: 900px) { .grid-2 { grid-template-columns: 1fr 1fr; } }
    .card { background: var(--card); border: 1px solid var(--border); border-radius: 12px; padding: 1.25rem; }
    .card h2 { margin: 0 0 .75rem; font-size: 1.05rem; }
    label { display: block; font-size: .85rem; color: var(--muted); margin: .65rem 0 .3rem; }
    input, textarea { width: 100%; background: #0a0f18; color: var(--text); border: 1px solid var(--border); border-radius: 8px; padding: .55rem .75rem; font: inherit; }
    textarea#payload { min-height: 220px; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: .78rem; resize: vertical; }
    button { cursor: pointer; border: 0; border-radius: 8px; padding: .55rem 1rem; font-weight: 600; margin: .35rem .35rem 0 0; font: inherit; }
    .btn-primary { background: var(--accent); color: #0c4a6e; }
    .btn-secondary { background: var(--pill); color: var(--text); border: 1px solid var(--border); }
    .btn-ghost { background: transparent; color: var(--muted); border: 1px solid var(--border); font-size: .85rem; padding: .4rem .75rem; }
    .pills { display: flex; flex-wrap: wrap; gap: .45rem; margin: .25rem 0 .5rem; }
    .pill { background: var(--pill); color: var(--muted); border: 1px solid var(--border); border-radius: 999px; padding: .35rem .85rem; font-size: .82rem; font-weight: 600; }
    .pill.active { color: var(--accent); border-color: var(--accent); background: rgba(125,211,252,.08); }
    .pay-box { display: flex; gap: 1rem; flex-wrap: wrap; align-items: flex-start; }
    .addr { word-break: break-all; font-size: .8rem; color: var(--warn); }
    .qr { background: #fff; border-radius: 8px; padding: 4px; border: 1px solid var(--border); }
    .snippet-wrap { position: relative; margin-top: .5rem; }
    pre.snippet { font-size: .72rem; overflow-x: auto; background: #0a0f18; padding: .75rem 2.5rem .75rem .75rem; border-radius: 8px; border: 1px solid var(--border); white-space: pre-wrap; margin: 0; max-height: 280px; }
    .copy-snippet { position: absolute; top: .45rem; right: .45rem; }
    iframe#preview { width: 100%; height: min(480px, 55vh); border: 1px solid var(--border); border-radius: 8px; background: #fff; margin-top: .75rem; }
    .tabs { display: flex; gap: .4rem; flex-wrap: wrap; margin: .5rem 0 0; }
    .tab { background: var(--pill); color: var(--muted); border: 1px solid var(--border); padding: .35rem .65rem; border-radius: 6px; font-size: .78rem; }
    .tab.active { color: var(--accent); border-color: var(--accent); }
    .tabpanel[hidden] { display: none; }
    .row { display: flex; flex-wrap: wrap; gap: .5rem; align-items: center; }
    .stats { font-size: .85rem; color: var(--muted); margin-top: .5rem; min-height: 1.25rem; }
    .err { color: var(--err); font-size: .88rem; margin-top: .5rem; min-height: 0; }
    .err:empty { display: none; }
    #downloadPdf[disabled] { opacity: .45; pointer-events: none; }
  </style>
</head>
<body>
  <div class="wrap">
    <span class="badge">Interactive Live Playground</span>
    <h1>PDF Gate</h1>
    <p class="lead">Generate <strong>invoice</strong>, <strong>receipt</strong>, <strong>quote</strong>, and <strong>certificate</strong> PDFs with <code>pdf-lib</code> on Cloudflare Workers. Free preview is watermarked; pay <strong>$0.05 USDC</strong> on Base (x402) or use <strong>Ko-fi credits</strong> for clean PDFs.</p>
    <p class="meta">API discovery: <a href="/openapi.json">openapi.json</a> · <a href="/llms.txt">llms.txt</a> · <a href="/health">/health</a></p>

    <section class="card" style="margin-bottom:1.25rem;border-color:var(--accent)">
      <h2>No Crypto? Pay with Card / PayPal via Ko-fi ($1 = 20 PDFs, $5 = 100 PDFs)</h2>
      <p style="color:var(--muted);font-size:.9rem">Generate an API key, paste it in the <strong>Message</strong> box when you pay on Ko-fi, then call <code>POST /api/render/paid</code> with <code>X-API-Key</code>.</p>
      <label for="kofiKey">Your API key</label>
      <div class="row" style="margin-bottom:.35rem">
        <input id="kofiKey" readonly placeholder="pg_..." style="flex:1;min-width:12rem" aria-label="Ko-fi API key" />
        <button type="button" class="btn-primary" id="genKofiKey">Generate API Key</button>
        <button type="button" class="btn-secondary" id="copyKofiKey">Copy Key</button>
      </div>
      <p style="font-size:.9rem">Pay at <a href="https://ko-fi.com/quynb51448" target="_blank" rel="noopener">ko-fi.com/quynb51448</a> and paste your <code>pg_...</code> key in the <strong>Message</strong> field on checkout.</p>
      <button type="button" class="btn-secondary" id="checkKofiCredits">Check Credits</button>
      <p id="kofiStatus" style="font-size:.9rem;color:var(--accent);margin-top:.5rem" role="status"></p>
    </section>

    <section class="card" id="playground" style="margin-bottom:1.25rem">
      <h2>Live playground</h2>
      <p style="color:var(--muted);font-size:.88rem;margin:0 0 .5rem">Pick a template, edit JSON, preview instantly — same schema as <code>POST /api/render/free</code> and <code>POST /api/render/paid</code>.</p>
      <span class="label" style="font-size:.85rem;color:var(--muted)">Template</span>
      <div class="pills" role="group" aria-label="Template selector">
        <button type="button" class="pill active" data-template="invoice">invoice</button>
        <button type="button" class="pill" data-template="receipt">receipt</button>
        <button type="button" class="pill" data-template="quote">quote</button>
        <button type="button" class="pill" data-template="certificate">certificate</button>
      </div>
      <label for="payload">JSON editor</label>
      <textarea id="payload" spellcheck="false" aria-label="JSON payload editor"></textarea>
      <div class="row">
        <button type="button" class="btn-primary" id="renderFree">Preview Live PDF (Free Sample)</button>
        <button type="button" class="btn-secondary" id="downloadPdf" disabled>Download PDF</button>
      </div>
      <p class="stats" id="renderStats" aria-live="polite"></p>
      <p class="err" id="playgroundError" role="alert"></p>
      <iframe id="preview" title="Live PDF preview"></iframe>
      <hr style="border:0;border-top:1px solid var(--border);margin:1.25rem 0" />
      <label for="playgroundApiKey">X-API-Key (Ko-fi — client-side only, never stored on server)</label>
      <input id="playgroundApiKey" name="playgroundApiKey" placeholder="pg_..." autocomplete="off" aria-label="X-API-Key for paid render" />
      <button type="button" class="btn-primary" id="renderPaidCredit">Render Clean PDF (1 Credit)</button>
      <p class="stats" id="creditsLine" aria-live="polite"></p>
    </section>

    <section class="card" style="margin-bottom:1.25rem">
      <h2>1-click copy code snippets</h2>
      <p style="color:var(--muted);font-size:.85rem;margin:0 0 .35rem">Reflects the selected template. Includes <strong>Ko-fi X-API-Key</strong> ($1 = 20 PDFs, $5 = 100 PDFs) and <strong>x402 Base USDC</strong> ($0.05/PDF).</p>
      <div class="tabs" role="tablist" aria-label="Code snippet language">
        <button type="button" class="tab active" data-snippet="curl">curl</button>
        <button type="button" class="tab" data-snippet="node">Node.js (fetch)</button>
        <button type="button" class="tab" data-snippet="python">Python (requests)</button>
      </div>
      <div class="snippet-wrap">
        <button type="button" class="btn-ghost copy-snippet" id="copySnippet">Copy</button>
        <pre class="snippet" id="snippetBody"></pre>
      </div>
    </section>

    <div class="grid grid-2">
      <section class="card">
        <h2>x402 Base USDC — $0.05/PDF</h2>
        <div class="pay-box">
          <div class="qr">${PAY_TO_QR_SVG}</div>
          <div>
            <p>Send <strong>0.05 USDC</strong> on Base to:</p>
            <p class="addr" id="payTo">${payTo}</p>
            <p style="color:var(--muted);font-size:.85rem;margin-top:.75rem"><code>POST /api/render/paid</code> without payment returns HTTP <strong>402</strong> + <code>payment-required</code> (see Node snippet with <code>@x402/fetch</code>).</p>
          </div>
        </div>
      </section>
      <section class="card">
        <h2>Direct USDC tx (optional)</h2>
        <label for="txHash">Transaction hash after transfer</label>
        <input id="txHash" name="txHash" placeholder="0x..." autocomplete="off" />
        <button type="button" class="btn-secondary" id="renderPaidTx">Render with X-Payment-Tx</button>
        <p style="color:var(--muted);font-size:.85rem;margin-top:.75rem">Uses the same JSON editor and live preview above.</p>
      </section>
    </div>
  </div>
  <script>
    const samples = ${samplesJson};
    const KOFI_URL = 'https://ko-fi.com/quynb51448';
    const ORIGIN = location.origin;
    let activeTemplate = 'invoice';
    let previewBlobUrl = null;

    const payload = document.getElementById('payload');
    const playgroundError = document.getElementById('playgroundError');
    const renderStats = document.getElementById('renderStats');
    const snippetBody = document.getElementById('snippetBody');
    let activeSnippet = 'curl';

    function setError(msg) {
      playgroundError.textContent = msg || '';
    }

    function loadSample(name) {
      activeTemplate = name;
      document.querySelectorAll('.pill[data-template]').forEach((btn) => {
        btn.classList.toggle('active', btn.dataset.template === name);
      });
      payload.value = JSON.stringify(samples[name], null, 2);
      updateSnippets();
    }

    document.querySelectorAll('.pill[data-template]').forEach((btn) => {
      btn.onclick = () => loadSample(btn.dataset.template);
    });
    loadSample('invoice');

    function parsePayload() {
      try {
        const body = JSON.parse(payload.value);
        setError('');
        return body;
      } catch (e) {
        setError('Invalid JSON: ' + (e.message || 'parse error'));
        return null;
      }
    }

    function formatBytes(n) {
      if (n < 1024) return n + ' B';
      if (n < 1024 * 1024) return (n / 1024).toFixed(1) + ' KB';
      return (n / (1024 * 1024)).toFixed(2) + ' MB';
    }

    function showPdf(buf) {
      if (previewBlobUrl) URL.revokeObjectURL(previewBlobUrl);
      const blob = new Blob([buf], { type: 'application/pdf' });
      previewBlobUrl = URL.createObjectURL(blob);
      document.getElementById('preview').src = previewBlobUrl;
      const dl = document.getElementById('downloadPdf');
      dl.disabled = false;
      dl.onclick = () => {
        const a = document.createElement('a');
        a.href = previewBlobUrl;
        a.download = (activeTemplate || 'document') + '.pdf';
        a.click();
      };
    }

    function randomPgKey() {
      const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
      const arr = new Uint8Array(20);
      crypto.getRandomValues(arr);
      let s = 'pg_';
      for (let i = 0; i < 20; i++) s += chars[arr[i] % chars.length];
      return s;
    }

    function syncApiKeys(k) {
      document.getElementById('playgroundApiKey').value = k;
      document.getElementById('kofiKey').value = k;
    }

    const kofiKeyEl = document.getElementById('kofiKey');
    document.getElementById('genKofiKey').onclick = () => syncApiKeys(randomPgKey());
    document.getElementById('copyKofiKey').onclick = async () => {
      const k = kofiKeyEl.value.trim();
      if (!k) { setError('Generate a Ko-fi API key first'); return; }
      try { await navigator.clipboard.writeText(k); renderStats.textContent = 'API key copied'; } catch { renderStats.textContent = k; }
    };
    kofiKeyEl.addEventListener('input', () => {
      document.getElementById('playgroundApiKey').value = kofiKeyEl.value.trim();
    });
    document.getElementById('playgroundApiKey').addEventListener('input', (e) => {
      kofiKeyEl.value = e.target.value;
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

    function jsonForShell() {
      return payload.value.replace(/'/g, "'\\\\''");
    }

    function compactJson() {
      try { return JSON.stringify(JSON.parse(payload.value)); } catch { return '{}'; }
    }

    function snippetText(kind) {
      const bodyOne = compactJson();
      const key = (document.getElementById('playgroundApiKey').value.trim() || 'pg_your_key_here');
      if (kind === 'curl') {
        return [
          '# Free watermarked preview',
          'curl -sS -X POST "' + ORIGIN + '/api/render/free" \\\\',
          "  -H 'Content-Type: application/json' \\\\",
          "  -d '" + jsonForShell() + "' \\\\",
          '  --output preview.pdf',
          '',
          '# Paid clean PDF — Ko-fi X-API-Key ($1=20, $5=100) — ' + KOFI_URL,
          'curl -sS -X POST "' + ORIGIN + '/api/render/paid" \\\\',
          "  -H 'Content-Type: application/json' \\\\",
          "  -H 'X-API-Key: " + key + "' \\\\",
          "  -d '" + jsonForShell() + "' \\\\",
          '  --output clean.pdf',
          '',
          '# Paid clean PDF — x402 Base USDC $0.05/PDF (use @x402/fetch client; see Node tab)',
          'curl -sS -X POST "' + ORIGIN + '/api/render/paid" \\\\',
          "  -H 'Content-Type: application/json' \\\\",
          "  -d '" + jsonForShell() + "' \\\\",
          '  # → HTTP 402 + payment-required; retry with payment-signature',
        ].join('\\n');
      }
      if (kind === 'node') {
        return [
          "import { wrapFetchWithPayment } from '@x402/fetch';",
          "import { ExactEvmScheme } from '@x402/evm/exact/client';",
          '',
          'const payload = ' + bodyOne + ';',
          '',
          '// Free preview',
          "await fetch('" + ORIGIN + "/api/render/free', {",
          "  method: 'POST',",
          "  headers: { 'Content-Type': 'application/json' },",
          '  body: JSON.stringify(payload),',
          '});',
          '',
          '// Ko-fi credits — buy at ' + KOFI_URL + ' ($1=20 PDFs, $5=100)',
          "await fetch('" + ORIGIN + "/api/render/paid', {",
          "  method: 'POST',",
          "  headers: {",
          "    'Content-Type': 'application/json',",
          "    'X-API-Key': '" + key + "',",
          '  },',
          '  body: JSON.stringify(payload),',
          '});',
          '',
          '// x402 $0.05 USDC on Base',
          'const fetchWithPay = wrapFetchWithPayment(fetch, {',
          "  schemes: { 'eip155:8453': new ExactEvmScheme() },",
          '});',
          "const res = await fetchWithPay('" + ORIGIN + "/api/render/paid', {",
          "  method: 'POST',",
          "  headers: { 'Content-Type': 'application/json' },",
          '  body: JSON.stringify(payload),',
          '});',
        ].join('\\n');
      }
      const pyJson = compactJson().replace(/\\\\/g, '\\\\\\\\').replace(/'/g, "\\'");
      return [
        'import json',
        'import requests',
        '',
        "payload = json.loads('" + pyJson + "')",
        '',
        '# Free preview',
        "requests.post('" + ORIGIN + "/api/render/free', json=payload).content",
        '',
        '# Ko-fi X-API-Key — ' + KOFI_URL + ' ($1=20, $5=100)',
        "requests.post('" + ORIGIN + "/api/render/paid', json=payload, headers={'X-API-Key': '" + key + "'}).content",
        '',
        '# x402: use an x402-capable HTTP client ($0.05 USDC/PDF on Base)',
        "requests.post('" + ORIGIN + "/api/render/paid', json=payload)  # → 402, then pay via x402",
      ].join('\\n');
    }

    function updateSnippets() {
      snippetBody.textContent = snippetText(activeSnippet);
    }

    payload.addEventListener('input', updateSnippets);
    document.getElementById('playgroundApiKey').addEventListener('input', updateSnippets);

    document.querySelectorAll('.tab[data-snippet]').forEach((btn) => {
      btn.onclick = () => {
        document.querySelectorAll('.tab[data-snippet]').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        activeSnippet = btn.dataset.snippet;
        updateSnippets();
      };
    });
    updateSnippets();

    document.getElementById('copySnippet').onclick = async () => {
      const text = snippetBody.textContent;
      try {
        await navigator.clipboard.writeText(text);
        renderStats.textContent = 'Snippet copied to clipboard';
      } catch {
        renderStats.textContent = 'Copy failed — select snippet manually';
      }
    };

    document.getElementById('renderFree').onclick = async () => {
      const body = parsePayload();
      if (!body) return;
      const t0 = performance.now();
      renderStats.textContent = 'Rendering…';
      setError('');
      const res = await fetch('/api/render/free', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const elapsed = Math.round(performance.now() - t0);
      if (!res.ok) {
        const errText = await res.text();
        setError(res.status + ': ' + errText);
        renderStats.textContent = '';
        return;
      }
      const buf = await res.arrayBuffer();
      showPdf(buf);
      renderStats.textContent = 'Rendered in ' + elapsed + ' ms · ' + formatBytes(buf.byteLength) + ' (watermarked preview)';
    };

    async function renderPaid(extraHeaders) {
      const body = parsePayload();
      if (!body) return;
      const t0 = performance.now();
      renderStats.textContent = 'Rendering paid PDF…';
      setError('');
      const res = await fetch('/api/render/paid', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...extraHeaders },
        body: JSON.stringify(body),
      });
      const elapsed = Math.round(performance.now() - t0);
      const creditsHdr = res.headers.get('X-Credits-Remaining');
      if (res.status === 402) {
        let msg = 'Payment required (402). ';
        if (extraHeaders['X-API-Key']) {
          msg += 'Insufficient Ko-fi credits — top up at ' + KOFI_URL + ' ($1 = 20 PDFs, $5 = 100 PDFs).';
        } else {
          msg += 'Use X-API-Key, x402, or X-Payment-Tx. Ko-fi: ' + KOFI_URL;
        }
        try {
          const j = await res.json();
          if (j && j.error) msg = j.error + ' — ' + (extraHeaders['X-API-Key'] ? 'Top up: ' + KOFI_URL : msg);
        } catch { /* keep msg */ }
        setError(msg);
        renderStats.textContent = '';
        document.getElementById('creditsLine').textContent = creditsHdr != null ? 'Credits remaining: ' + creditsHdr : '';
        return;
      }
      if (!res.ok) {
        setError(res.status + ': ' + (await res.text()));
        renderStats.textContent = '';
        return;
      }
      const buf = await res.arrayBuffer();
      showPdf(buf);
      renderStats.textContent = 'Clean PDF in ' + elapsed + ' ms · ' + formatBytes(buf.byteLength);
      document.getElementById('creditsLine').textContent =
        creditsHdr != null ? 'Credits remaining: ' + creditsHdr : '';
    }

    document.getElementById('renderPaidCredit').onclick = async () => {
      const apiKey = document.getElementById('playgroundApiKey').value.trim();
      if (!apiKey) {
        setError('Enter your pg_ X-API-Key (generate above or paste after Ko-fi checkout)');
        return;
      }
      await renderPaid({ 'X-API-Key': apiKey });
    };

    document.getElementById('renderPaidTx').onclick = async () => {
      const tx = document.getElementById('txHash').value.trim();
      if (!tx) { setError('Enter a Base USDC transaction hash'); return; }
      await renderPaid({ 'X-Payment-Tx': tx });
    };
  </script>
</body>
</html>`;
}