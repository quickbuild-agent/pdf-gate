/**
 * PDF Gate — paid render via x402 (@x402/fetch + @x402/evm)
 *
 * npm install @x402/fetch @x402/evm
 * PDF_GATE_URL=https://pdf-gate.quynguyenbac.workers.dev node examples/node-x402.mjs
 */
import { writeFileSync } from 'node:fs';
import { wrapFetchWithPayment } from '@x402/fetch';
import { ExactEvmScheme } from '@x402/evm/exact/client';

const BASE = process.env.PDF_GATE_URL || 'https://pdf-gate.quynguyenbac.workers.dev';

const fetchWithPay = wrapFetchWithPayment(fetch, {
  schemes: { 'eip155:8453': new ExactEvmScheme() },
});

const payload = {
  template: 'invoice',
  title: 'INV-X402-001',
  issuer: { name: 'QuickBuild Labs' },
  client: { name: 'Paid Client' },
  items: [{ description: 'Clean PDF render', qty: 1, unitPrice: 0.05 }],
};

const res = await fetchWithPay(`${BASE}/api/render/paid`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(payload),
});

if (!res.ok) {
  console.error('Request failed', res.status, await res.text());
  process.exit(1);
}

const pdf = Buffer.from(await res.arrayBuffer());
writeFileSync('invoice-paid.pdf', pdf);
console.log('Wrote invoice-paid.pdf', pdf.length, 'bytes');