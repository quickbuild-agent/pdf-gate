import { test, mock, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { app } from '../worker/src/index.js';
import {
  TRANSFER_TOPIC,
  markTxUsed,
  rpcWithFailover,
  parsePaymentResponseTxHash,
  verifyDirectUsdcPayment,
} from '../worker/src/payment-tx.js';
import { PAYMENT } from '../src/payment.js';
import { buildOpenApiSpec } from '../worker/src/openapi.js';

const env = {
  PAY_TO_BASE: PAYMENT.payTo,
  PDF_PRICE_USDC: PAYMENT.amountAtomic,
  BASE_RPC: 'https://mainnet.base.org',
};

const validBody = {
  template: 'invoice',
  title: 'INV-1',
  issuer: { name: 'A' },
  client: { name: 'B' },
  items: [{ description: 'Line', qty: 1, unitPrice: 5 }],
};

const certificateBody = {
  template: 'certificate',
  recipient: 'Jane Doe',
  title: 'Certificate of Completion',
  issuer: 'Academy',
  date: '2026-12-24',
  certificateId: 'CERT-1',
};

const FRESH_BLOCK_TS = '0x' + Math.floor(Date.now() / 1000 - 60).toString(16);

function makeKv() {
  const store = new Map();
  return {
    get: async (k) => store.get(k),
    put: async (k, v, _opts) => store.set(k, v),
    list: async ({ prefix, cursor }) => {
      const keys = [...store.keys()]
        .filter((k) => k.startsWith(prefix))
        .sort()
        .map((name) => ({ name }));
      if (cursor) {
        const idx = keys.findIndex((x) => x.name === cursor);
        return { keys: keys.slice(idx + 1), list_complete: true };
      }
      return { keys, list_complete: true };
    },
  };
}

function rpcFetchMock(handlers) {
  return async (url, init) => {
    const body = JSON.parse(init.body);
    const method = body.method;
    const fn = handlers[method] || handlers.default;
    if (!fn) return { ok: false, status: 500, json: async () => ({ error: { message: 'no mock' } }) };
    return fn(url, body.params);
  };
}

function receiptAndBlockMocks(receipt, block = { timestamp: FRESH_BLOCK_TS }) {
  return rpcFetchMock({
    eth_getTransactionReceipt: async () => ({
      ok: true,
      json: async () => ({ result: receipt }),
    }),
    eth_getBlockByNumber: async () => ({
      ok: true,
      json: async () => ({ result: block }),
    }),
  });
}

function req(url, init = {}, e = env) {
  return app.request(url, init, e);
}

function decodePaymentRequired(res) {
  const hdr = res.headers.get('payment-required');
  assert.ok(hdr, 'payment-required header missing');
  return JSON.parse(
    new TextDecoder().decode(Uint8Array.from(atob(hdr), (ch) => ch.charCodeAt(0))),
  );
}

async function pdfHead(res) {
  assert.equal(res.status, 200);
  assert.match(res.headers.get('content-type') || '', /application\/pdf/i);
  const buf = new Uint8Array(await res.arrayBuffer());
  assert.equal(String.fromCharCode(...buf.slice(0, 5)), '%PDF-');
  return buf;
}

afterEach(() => {
  mock.restoreAll();
});

test('GET / returns HTML with QR, payTo, templates', async () => {
  const res = await req('http://localhost/');
  assert.equal(res.status, 200);
  const html = await res.text();
  assert.match(html, /<svg[\s>]/i);
  assert.match(html, new RegExp(PAYMENT.payTo.slice(2), 'i'));
  assert.match(html, /invoice/);
  assert.match(html, /receipt/);
  assert.match(html, /quote/);
  assert.match(html, /certificate/);
  assert.match(html, /openapi\.json/);
});

test('GET / inline script blocks are valid JavaScript (vm.Script)', async () => {
  const html = await (await req('http://localhost/')).text();
  const blocks = [...html.matchAll(/<script>([\s\S]*?)<\/script>/gi)].map((m) => m[1]);
  assert.ok(blocks.length >= 1, 'expected at least one inline script block');
  for (const code of blocks) {
    assert.doesNotThrow(() => new vm.Script(code), SyntaxError);
  }
});

test('GET / Interactive Live Playground includes editor, preview, snippets, Ko-fi', async () => {
  const html = await (await req('http://localhost/')).text();
  assert.match(html, /Interactive Live Playground/i);
  for (const t of ['invoice', 'receipt', 'quote', 'certificate']) {
    assert.match(html, new RegExp(`data-template="${t}"`));
  }
  assert.match(html, /id="payload"/);
  assert.match(html, /Preview Live PDF \(Free Sample\)/);
  assert.match(html, /id="preview"/);
  assert.match(html, /id="downloadPdf"/);
  assert.match(html, /data-snippet="curl"/);
  assert.match(html, /Node\.js \(fetch\)/);
  assert.match(html, /Python \(requests\)/);
  assert.match(html, /id="copySnippet"/);
  assert.match(html, /id="playgroundApiKey"/);
  assert.match(html, /Render Clean PDF \(1 Credit\)/);
  assert.match(html, /https:\/\/ko-fi\.com\/quynb51448/);
  assert.match(html, /revokeObjectURL/);
  assert.match(html, /X-Credits-Remaining/);
});

test('GET /health lists 4 templates and endpoints', async () => {
  const res = await req('http://localhost/health');
  const j = await res.json();
  assert.equal(j.ok, true);
  assert.deepEqual(j.templates, ['invoice', 'receipt', 'quote', 'certificate']);
  assert.equal(j.priceAtomic, '50000');
  assert.ok(j.endpoints.openapi);
  assert.ok(j.endpoints.llms);
  assert.ok(j.endpoints.x402);
  assert.ok(j.endpoints.agentsMd);
  assert.ok(j.endpoints.skillMd);
  assert.ok(j.endpoints.stats);
});

for (const path of ['/.well-known/x402', '/.well-known/x402.json', '/llms.txt', '/agents.md', '/skill.md']) {
  test(`GET ${path} returns 200`, async () => {
    const res = await req(`http://localhost${path}`);
    assert.equal(res.status, 200);
  });
}

test('GET /openapi.json OpenAPI 3.1.0', async () => {
  const res = await req('http://localhost/openapi.json');
  assert.equal(res.status, 200);
  assert.match(res.headers.get('content-type') || '', /application\/json/i);
  const j = await res.json();
  assert.equal(j.openapi, '3.1.0');
  assert.ok(j.paths['/api/render/free']);
  assert.ok(j.paths['/api/render/paid']);
  assert.ok(j.components.schemas.CertificateRequest);
  const built = buildOpenApiSpec('http://localhost');
  assert.equal(built.openapi, '3.1.0');
});

test('GET /llms.txt text/plain', async () => {
  const res = await req('http://localhost/llms.txt');
  assert.equal(res.status, 200);
  assert.match(res.headers.get('content-type') || '', /text\/plain/i);
  const t = await res.text();
  assert.match(t, /certificate/);
  assert.match(t, /openapi/);
});

for (const template of ['invoice', 'receipt', 'quote']) {
  test(`POST /api/render/free ${template}`, async () => {
    const body = {
      ...validBody,
      template,
      ...(template === 'receipt' ? { recipient: validBody.client } : {}),
    };
    await pdfHead(
      await req('http://localhost/api/render/free', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body),
      }),
    );
  });
}

test('POST /api/render/free certificate', async () => {
  await pdfHead(
    await req('http://localhost/api/render/free', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(certificateBody),
    }),
  );
});

test('certificate missing field returns 400', async () => {
  const res = await req('http://localhost/api/render/free', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ ...certificateBody, certificateId: '' }),
  });
  assert.equal(res.status, 400);
});

test('invalid body returns 400 on free and paid before 402', async () => {
  for (const path of ['/api/render/free', '/api/render/paid']) {
    const res = await req(`http://localhost${path}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ template: 'nope' }),
    });
    assert.equal(res.status, 400);
    assert.equal(res.headers.get('payment-required'), null);
  }
});

test('POST /api/render/paid unpaid returns 402 with payment-required', async () => {
  const kvEnv = { ...env, TX_REPLAY: makeKv() };
  const res = await req(
    'http://localhost/api/render/paid',
    {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(validBody),
    },
    kvEnv,
  );
  assert.equal(res.status, 402);
  assert.ok(res.headers.get('payment-required'));
  const j = await res.json();
  const accept = j.accepts?.[0] || j.paymentRequirements?.accepts?.[0];
  const amount = accept?.amount || accept?.maxAmountRequired;
  const payTo = (accept?.payTo || '').toLowerCase();
  assert.ok(String(amount).includes('50000') || accept?.price === '$0.05');
  assert.equal(payTo, PAYMENT.payTo.toLowerCase());
});

test('POST /api/render/paid 402 payment-required includes extensions.bazaar', async () => {
  const res = await req('http://localhost/api/render/paid', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(validBody),
  });
  assert.equal(res.status, 402);
  const pr = decodePaymentRequired(res);
  const bz = pr.extensions?.bazaar?.info;
  assert.ok(bz?.input, 'bazaar info.input');
  assert.equal(bz.input.method, 'POST');
  assert.equal(bz.input.bodyType, 'json');
  assert.ok(bz?.output, 'bazaar info.output');
  assert.equal(bz.output.contentType, 'application/pdf');
  assert.ok(typeof bz.output.example === 'string' || bz.output.example);
});

test('concurrent free renders increment stats', async () => {
  const kv = makeKv();
  const kvEnv = { ...env, TX_REPLAY: kv };
  const body = JSON.stringify(validBody);
  const opts = {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body,
  };
  await Promise.all(
    Array.from({ length: 5 }, () => req('http://localhost/api/render/free', opts, kvEnv)),
  );
  const stats = await req('http://localhost/api/stats?days=7', {}, kvEnv);
  const j = await stats.json();
  assert.equal(j.totals.free_renders, 5);
});

test('RapidAPI: unset secret + header -> 402', async () => {
  const res = await req('http://localhost/api/render/paid', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'X-RapidAPI-Proxy-Secret': 'test',
    },
    body: JSON.stringify(validBody),
  });
  assert.equal(res.status, 402);
});

test('RapidAPI: set secret + wrong header -> 402', async () => {
  const secretEnv = { ...env, RAPIDAPI_PROXY_SECRET: 'correct-secret-value' };
  const res = await req(
    'http://localhost/api/render/paid',
    {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'X-RapidAPI-Proxy-Secret': 'wrong',
      },
      body: JSON.stringify(validBody),
    },
    secretEnv,
  );
  assert.equal(res.status, 402);
});

test('RapidAPI: set secret + matching header -> 200 PDF', async () => {
  const secret = 'rapid-test-secret-xyz';
  const secretEnv = { ...env, RAPIDAPI_PROXY_SECRET: secret, TX_REPLAY: makeKv() };
  const res = await req(
    'http://localhost/api/render/paid',
    {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'X-RapidAPI-Proxy-Secret': secret,
      },
      body: JSON.stringify(validBody),
    },
    secretEnv,
  );
  await pdfHead(res);
});

test('RapidAPI: valid header + invalid body -> 400', async () => {
  const secret = 'rapid-test-secret-xyz';
  const secretEnv = { ...env, RAPIDAPI_PROXY_SECRET: secret };
  const res = await req(
    'http://localhost/api/render/paid',
    {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'X-RapidAPI-Proxy-Secret': secret,
      },
      body: JSON.stringify({ template: 'invoice' }),
    },
    secretEnv,
  );
  assert.equal(res.status, 400);
});

test('direct tx: valid 0.05 USDC unlocks paid PDF', async () => {
  const hash = '0x' + 'b'.repeat(64);
  const payToTopic = '0x' + PAYMENT.payTo.slice(2).toLowerCase().padStart(64, '0');
  const receipt = {
    status: '0x1',
    blockNumber: '0x1',
    logs: [
      {
        address: PAYMENT.usdcBase,
        topics: [TRANSFER_TOPIC, '0x' + '1'.repeat(64), payToTopic],
        data: '0x' + BigInt(PAYMENT.amountAtomic).toString(16).padStart(64, '0'),
      },
    ],
  };
  mock.method(globalThis, 'fetch', receiptAndBlockMocks(receipt));
  const res = await req('http://localhost/api/render/paid', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'X-Payment-Tx': hash },
    body: JSON.stringify(validBody),
  });
  await pdfHead(res);
  assert.equal(res.headers.get('x-billed-by'), 'direct-tx');
});

test('direct tx: replay rejected', async () => {
  const hash = '0x' + 'f'.repeat(64);
  await markTxUsed(env, hash);
  const res = await req('http://localhost/api/render/paid', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'X-Payment-Tx': hash },
    body: JSON.stringify(validBody),
  });
  assert.equal(res.status, 409);
});

test('direct tx older than 24h returns 402', async () => {
  const hash = '0x' + '2'.repeat(64);
  const oldTs = '0x' + (Math.floor(Date.now() / 1000) - 90000).toString(16);
  const payToTopic = '0x' + PAYMENT.payTo.slice(2).toLowerCase().padStart(64, '0');
  mock.method(
    globalThis,
    'fetch',
    receiptAndBlockMocks(
      {
        status: '0x1',
        blockNumber: '0x99',
        logs: [
          {
            address: PAYMENT.usdcBase,
            topics: [TRANSFER_TOPIC, '0x' + '1'.repeat(64), payToTopic],
            data: '0x' + BigInt(PAYMENT.amountAtomic).toString(16).padStart(64, '0'),
          },
        ],
      },
      { timestamp: oldTs },
    ),
  );
  const res = await req('http://localhost/api/render/paid', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'X-Payment-Tx': hash },
    body: JSON.stringify(validBody),
  });
  assert.equal(res.status, 402);
});

test('direct tx: insufficient amount rejected', async () => {
  const hash = '0x' + 'd'.repeat(64);
  const payToTopic = '0x' + PAYMENT.payTo.slice(2).toLowerCase().padStart(64, '0');
  mock.method(
    globalThis,
    'fetch',
    receiptAndBlockMocks({
      status: '0x1',
      blockNumber: '0x1',
      logs: [
        {
          address: PAYMENT.usdcBase,
          topics: [TRANSFER_TOPIC, '0x' + '1'.repeat(64), payToTopic],
          data: '0x' + BigInt(1).toString(16).padStart(64, '0'),
        },
      ],
    }),
  );
  const res = await req('http://localhost/api/render/paid', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'X-Payment-Tx': hash },
    body: JSON.stringify(validBody),
  });
  assert.equal(res.status, 402);
});

test('RPC failover: first RPC 429 then success', async () => {
  const hash = '0x' + '1'.repeat(64);
  const payToTopic = '0x' + PAYMENT.payTo.slice(2).toLowerCase().padStart(64, '0');
  const receipt = {
    status: '0x1',
    blockNumber: '0xabc',
    logs: [
      {
        address: PAYMENT.usdcBase,
        topics: [TRANSFER_TOPIC, '0x' + '1'.repeat(64), payToTopic],
        data: '0x' + BigInt(PAYMENT.amountAtomic).toString(16).padStart(64, '0'),
      },
    ],
  };
  let call = 0;
  mock.method(globalThis, 'fetch', async (url, init) => {
    call++;
    const body = JSON.parse(init.body);
    if (call === 1) return { ok: false, status: 429, json: async () => ({}) };
    if (body.method === 'eth_getTransactionReceipt') {
      return { ok: true, json: async () => ({ result: receipt }) };
    }
    if (body.method === 'eth_getBlockByNumber') {
      return { ok: true, json: async () => ({ result: { timestamp: FRESH_BLOCK_TS } }) };
    }
    return { ok: true, json: async () => ({ result: null }) };
  });
  const res = await req('http://localhost/api/render/paid', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'X-Payment-Tx': hash },
    body: JSON.stringify(validBody),
  });
  assert.equal(res.status, 200);
  assert.ok(call >= 2);
});

test('x402 tx in TX_REPLAY blocks X-Payment-Tx with 409', async () => {
  const hash = '0x' + '3'.repeat(64);
  const kv = new Map();
  const kvEnv = {
    ...env,
    TX_REPLAY: {
      get: async (k) => kv.get(k),
      put: async (k, v) => kv.set(k, v),
    },
  };
  await markTxUsed(kvEnv, hash, { source: 'x402' });
  const res = await app.request(
    'http://localhost/api/render/paid',
    {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'X-Payment-Tx': hash },
      body: JSON.stringify(validBody),
    },
    kvEnv,
  );
  assert.equal(res.status, 409);
});

test('parsePaymentResponseTxHash accepts base64 PAYMENT-RESPONSE', () => {
  const tx = '0x' + '4'.repeat(64);
  const b64 = btoa(JSON.stringify({ transaction: tx }));
  assert.equal(parsePaymentResponseTxHash(b64), tx.toLowerCase());
});

test('rpcWithFailover tries backup when receipt is null on first node', async () => {
  let n = 0;
  mock.method(globalThis, 'fetch', async (url, init) => {
    const body = JSON.parse(init.body);
    n++;
    if (body.method === 'eth_getTransactionReceipt' && n === 1) {
      return { ok: true, json: async () => ({ result: null }) };
    }
    if (body.method === 'eth_getTransactionReceipt') {
      return { ok: true, json: async () => ({ result: { status: '0x1', blockNumber: '0x1', logs: [] } }) };
    }
    return { ok: true, json: async () => ({ result: { timestamp: FRESH_BLOCK_TS } }) };
  });
  const { result } = await rpcWithFailover({ BASE_RPC: 'https://rpc-a.test' }, 'eth_getTransactionReceipt', [
    '0x' + '5'.repeat(64),
  ]);
  assert.ok(result);
});

test('verifyDirectUsdcPayment returns 503 when all RPCs fail', async () => {
  mock.method(globalThis, 'fetch', async () => {
    throw new Error('network down');
  });
  const out = await verifyDirectUsdcPayment(env, '0x' + '6'.repeat(64), {
    payTo: PAYMENT.payTo,
    usdc: PAYMENT.usdcBase,
    minAtomic: PAYMENT.amountAtomic,
  });
  assert.equal(out.ok, false);
  assert.equal(out.status, 503);
});