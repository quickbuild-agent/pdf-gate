import { test, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { app } from '../worker/src/index.js';

const KOFI_TOKEN = 'unit-test-kofi-verification-token';
const TEST_KEY = 'pg_kofitestkey1234567890';

const validBody = {
  template: 'invoice',
  title: 'INV-1',
  issuer: { name: 'A' },
  client: { name: 'B' },
  items: [{ description: 'Line', qty: 1, unitPrice: 5 }],
};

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

function kvEnv(kv = makeKv()) {
  return {
    PAY_TO_BASE: '0x751a4c3841bE287544C371B4EE09Bd3366AeA7cf',
    KOFI_VERIFICATION_TOKEN: KOFI_TOKEN,
    TX_REPLAY: kv,
  };
}

function req(url, init = {}, e = kvEnv()) {
  return app.request(url, init, e);
}

function kofiPayload(overrides = {}) {
  return {
    verification_token: KOFI_TOKEN,
    kofi_transaction_id: `tx-${crypto.randomUUID()}`,
    amount: '1',
    message: `Thanks! Use key ${TEST_KEY} please`,
    ...overrides,
  };
}

async function postKofiJson(payload, e = kvEnv()) {
  return req(
    'http://localhost/api/kofi/webhook',
    {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(payload),
    },
    e,
  );
}

async function postKofiForm(payload, e = kvEnv()) {
  const body = new URLSearchParams({ data: JSON.stringify(payload) }).toString();
  return req(
    'http://localhost/api/kofi/webhook',
    {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body,
    },
    e,
  );
}

function decodePaymentRequired(res) {
  const hdr = res.headers.get('payment-required');
  assert.ok(hdr, 'payment-required header missing');
  return JSON.parse(
    new TextDecoder().decode(Uint8Array.from(atob(hdr), (ch) => ch.charCodeAt(0))),
  );
}

async function pdfOk(res) {
  assert.equal(res.status, 200);
  assert.match(res.headers.get('content-type') || '', /application\/pdf/i);
  const buf = new Uint8Array(await res.arrayBuffer());
  const head = String.fromCharCode(...buf.slice(0, 8));
  assert.match(head, /^%PDF-1\./);
  return buf;
}

afterEach(() => {});

test('Ko-fi webhook wrong verification_token -> 401', async () => {
  const res = await postKofiJson(kofiPayload({ verification_token: 'wrong' }));
  assert.equal(res.status, 401);
  assert.deepEqual(await res.json(), { error: 'invalid verification token' });
});

test('Ko-fi webhook missing KOFI_VERIFICATION_TOKEN env -> 401', async () => {
  const e = { TX_REPLAY: makeKv() };
  const res = await postKofiJson(kofiPayload(), e);
  assert.equal(res.status, 401);
});

test('Ko-fi webhook JSON $1 adds 20 credits and status matches', async () => {
  const kv = makeKv();
  const e = kvEnv(kv);
  const p = kofiPayload({ amount: '1', kofi_transaction_id: 'tx-dollar-one' });
  const res = await postKofiJson(p, e);
  const j = await res.json();
  assert.equal(res.status, 200);
  assert.equal(j.ok, true);
  assert.equal(j.credited, 20);
  assert.equal(j.key, TEST_KEY);
  assert.equal(j.totalCredits, 20);
  const st = await req(`http://localhost/api/kofi/status?key=${TEST_KEY}`, {}, e);
  const sj = await st.json();
  assert.equal(sj.credits, 20);
  assert.ok(sj.updatedAt);
});

test('Ko-fi webhook form-urlencoded $5 adds 100 credits', async () => {
  const kv = makeKv();
  const e = kvEnv(kv);
  const p = kofiPayload({ amount: '5', kofi_transaction_id: 'tx-five-bucks' });
  const res = await postKofiForm(p, e);
  const j = await res.json();
  assert.equal(j.credited, 100);
  assert.equal(j.totalCredits, 100);
  const st = await req(`http://localhost/api/kofi/status?key=${TEST_KEY}`, {}, e);
  assert.equal((await st.json()).credits, 100);
});

test('Ko-fi webhook replay same kofi_transaction_id -> duplicate, no double credit', async () => {
  const kv = makeKv();
  const e = kvEnv(kv);
  const p = kofiPayload({ amount: '1', kofi_transaction_id: 'tx-replay-once' });
  const first = await postKofiJson(p, e);
  assert.equal((await first.json()).totalCredits, 20);
  const second = await postKofiJson(p, e);
  const j2 = await second.json();
  assert.equal(second.status, 200);
  assert.equal(j2.duplicate, true);
  assert.equal(j2.txId, 'tx-replay-once');
  const st = await req(`http://localhost/api/kofi/status?key=${TEST_KEY}`, {}, e);
  assert.equal((await st.json()).credits, 20);
});

test('Ko-fi webhook without pg_ key in message -> unclaimed', async () => {
  const kv = makeKv();
  const e = kvEnv(kv);
  const txId = 'tx-unclaimed-99';
  const res = await postKofiJson(
    kofiPayload({ message: 'no key here', amount: '2', kofi_transaction_id: txId }),
    e,
  );
  const j = await res.json();
  assert.equal(j.unclaimed, true);
  assert.equal(j.credits, 40);
  const raw = await kv.get(`kofi_unclaimed:${txId}`);
  assert.ok(raw);
  const rec = JSON.parse(raw);
  assert.equal(rec.txId, txId);
  assert.equal(rec.credits, 40);
});

test('POST /api/render/paid with X-API-Key returns PDF and decrements credits', async () => {
  const kv = makeKv();
  const e = kvEnv(kv);
  await postKofiJson(kofiPayload({ amount: '1', kofi_transaction_id: 'tx-paid-render' }), e);
  const res = await req(
    'http://localhost/api/render/paid',
    {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'X-API-Key': TEST_KEY },
      body: JSON.stringify(validBody),
    },
    e,
  );
  await pdfOk(res);
  assert.equal(res.headers.get('X-Payment-Method'), 'kofi-credits');
  assert.equal(res.headers.get('X-Credits-Remaining'), '19');
  const stats = await req('http://localhost/api/stats?days=7', {}, e);
  const sj = await stats.json();
  assert.equal(sj.totals.paid_kofi, 1);
  assert.equal(sj.totals.paid_200, 1);
});

test('POST /api/render/paid Authorization Bearer pg_... works', async () => {
  const kv = makeKv();
  const e = kvEnv(kv);
  await postKofiJson(kofiPayload({ amount: '1', kofi_transaction_id: 'tx-bearer' }), e);
  const res = await req(
    'http://localhost/api/render/paid',
    {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        Authorization: `Bearer ${TEST_KEY}`,
      },
      body: JSON.stringify(validBody),
    },
    e,
  );
  await pdfOk(res);
  assert.equal(res.headers.get('X-Credits-Remaining'), '19');
});

test('POST /api/render/paid exhausted X-API-Key -> 402 payment-required + X-API-Key-Error', async () => {
  const kv = makeKv();
  const e = kvEnv(kv);
  const res = await req(
    'http://localhost/api/render/paid',
    {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'X-API-Key': TEST_KEY },
      body: JSON.stringify(validBody),
    },
    e,
  );
  assert.equal(res.status, 402);
  assert.equal(res.headers.get('X-API-Key-Error'), 'invalid_or_insufficient_credits');
  const pr = decodePaymentRequired(res);
  assert.ok(pr.extensions?.bazaar || pr.accepts);
});

test('POST /api/render/paid invalid JSON body with valid X-API-Key -> 400, credit not consumed', async () => {
  const kv = makeKv();
  const e = kvEnv(kv);
  await postKofiJson(kofiPayload({ amount: '1', kofi_transaction_id: 'tx-no-consume' }), e);
  const res = await req(
    'http://localhost/api/render/paid',
    {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'X-API-Key': TEST_KEY },
      body: JSON.stringify({ template: 'invoice' }),
    },
    e,
  );
  assert.equal(res.status, 400);
  const st = await req(`http://localhost/api/kofi/status?key=${TEST_KEY}`, {}, e);
  assert.equal((await st.json()).credits, 20);
});

test('GET /api/kofi/status invalid key format -> 400', async () => {
  const res = await req('http://localhost/api/kofi/status?key=bad');
  assert.equal(res.status, 400);
});