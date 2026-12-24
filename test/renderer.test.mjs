import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  validateRenderPayload,
  renderPdf,
  computeTotals,
  shouldShowTaxLine,
  VALID_TEMPLATES,
} from '../src/pdf-renderer.js';

const base = {
  template: 'invoice',
  title: 'T-1',
  issuer: { name: 'Issuer Co' },
  client: { name: 'Client Co' },
  items: [{ description: 'Item A', qty: 1, unitPrice: 10 }],
};

function pdfOk(bytes) {
  const head = String.fromCharCode(...bytes.slice(0, 8));
  assert.ok(head.startsWith('%PDF-1.'));
}

for (const template of ['invoice', 'receipt', 'quote']) {
  test(`render ${template} watermarked and clean`, async () => {
    const body = {
      ...base,
      template,
      ...(template === 'receipt' ? { recipient: base.client, client: undefined } : {}),
    };
    const v = validateRenderPayload(body);
    assert.equal(v.ok, true);
    pdfOk(await renderPdf(v.payload, { watermark: true }));
    pdfOk(await renderPdf(v.payload, { watermark: false }));
  });
}

test('validate rejects bad template and missing fields', () => {
  assert.equal(validateRenderPayload({ ...base, template: 'bogus' }).ok, false);
  assert.equal(validateRenderPayload({ ...base, title: '' }).ok, false);
  assert.equal(validateRenderPayload({ ...base, issuer: null }).ok, false);
  assert.equal(validateRenderPayload({ ...base, client: '' }).ok, false);
  assert.equal(validateRenderPayload({ ...base, items: [] }).ok, false);
  assert.equal(validateRenderPayload({ ...base, items: [{ description: 'x' }] }).ok, false);
});

test('receipt tax > 0 enables Tax line', async () => {
  const body = {
    template: 'receipt',
    title: 'R-1',
    issuer: { name: 'Shop' },
    recipient: { name: 'Buyer' },
    items: [{ description: 'Goods', qty: 2, unitPrice: 10 }],
    tax: 5,
  };
  const v = validateRenderPayload(body);
  assert.equal(v.ok, true);
  const totals = computeTotals(v.payload.items, v.payload.subtotal, v.payload.tax, v.payload.total);
  assert.ok(shouldShowTaxLine('receipt', totals.tax));
  pdfOk(await renderPdf(v.payload, { watermark: false }));
});

test('receipt tax 0 or omitted hides Tax line', async () => {
  for (const tax of [0, undefined]) {
    const body = {
      template: 'receipt',
      title: 'R-2',
      issuer: { name: 'Shop' },
      recipient: { name: 'Buyer' },
      items: [{ description: 'Goods', qty: 1, unitPrice: 10 }],
      ...(tax === undefined ? {} : { tax: 0 }),
    };
    const v = validateRenderPayload(body);
    const totals = computeTotals(v.payload.items, v.payload.subtotal, v.payload.tax, v.payload.total);
    assert.equal(shouldShowTaxLine('receipt', totals.tax), false);
    pdfOk(await renderPdf(v.payload, { watermark: false }));
  }
});

test('auto-compute subtotal and total when omitted', () => {
  const items = [
    { qty: 2, unitPrice: 10 },
    { qty: 1, unitPrice: 5 },
  ];
  const t = computeTotals(items, undefined, 5, undefined);
  assert.equal(t.subtotal, 25);
  assert.equal(t.total, 30);
});

test('preserve explicit subtotal and total', () => {
  const items = [{ qty: 1, unitPrice: 10 }];
  const t = computeTotals(items, 99, 0, 99);
  assert.equal(t.subtotal, 99);
  assert.equal(t.total, 99);
});

test('receipt auto totals when subtotal/total omitted', async () => {
  const body = {
    template: 'receipt',
    title: 'R-3',
    issuer: { name: 'Cafe' },
    recipient: { name: 'Guest' },
    items: [{ description: 'Coffee', qty: 2, unitPrice: 3.5 }],
    tax: 5,
  };
  const v = validateRenderPayload(body);
  const totals = computeTotals(v.payload.items, v.payload.subtotal, v.payload.tax, v.payload.total);
  assert.equal(totals.subtotal, 7);
  assert.equal(totals.total, 12);
  pdfOk(await renderPdf(v.payload, { watermark: false }));
});

test('certificate validation missing fields -> not ok', () => {
  const partial = {
    template: 'certificate',
    recipient: 'A',
    title: 'T',
    issuer: 'I',
    date: '2026-01-01',
  };
  assert.equal(validateRenderPayload(partial).ok, false);
});

test('certificate renders watermarked and clean', async () => {
  const body = {
    template: 'certificate',
    recipient: 'Jane',
    title: 'Award',
    issuer: 'School',
    date: '2026-12-24',
    certificateId: 'C-1',
    note: 'Great job',
  };
  const v = validateRenderPayload(body);
  assert.equal(v.ok, true);
  pdfOk(await renderPdf(v.payload, { watermark: true }));
  pdfOk(await renderPdf(v.payload, { watermark: false }));
});

test('VALID_TEMPLATES includes certificate', () => {
  assert.deepEqual(VALID_TEMPLATES, ['invoice', 'receipt', 'quote', 'certificate']);
});