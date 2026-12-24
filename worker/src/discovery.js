import { declareDiscoveryExtension } from '@x402/extensions/bazaar';
import { PAYMENT } from '../../src/payment.js';
import { VALID_TEMPLATES } from '../../src/pdf-renderer.js';

export const DEFAULT_ORIGIN = 'https://pdf-gate.quynguyenbac.workers.dev';
export const PAID_PATH = '/api/render/paid';
export const FREE_PATH = '/api/render/free';
export const USDC_BASE = PAYMENT.usdcBase;

const RENDER_INPUT_EXAMPLE = {
  template: 'invoice',
  title: 'INV-1001',
  issuer: { name: 'Acme Co', email: 'billing@acme.example' },
  client: { name: 'Client Ltd' },
  items: [{ description: 'Consulting', qty: 2, unitPrice: 150 }],
  date: '2026-12-24',
  tax: 30,
};

const RENDER_INPUT_SCHEMA = {
  type: 'object',
  required: ['template'],
  properties: {
    template: { type: 'string', enum: [...VALID_TEMPLATES] },
    title: { type: 'string' },
    issuer: {
      oneOf: [
        { type: 'string' },
        { type: 'object', properties: { name: { type: 'string' }, address: { type: 'string' }, email: { type: 'string' } } },
      ],
    },
    client: { description: 'invoice/quote client party' },
    recipient: { description: 'receipt recipient or certificate recipient (string or party object)' },
    items: {
      type: 'array',
      items: {
        type: 'object',
        required: ['description', 'qty', 'unitPrice'],
        properties: {
          description: { type: 'string' },
          qty: { type: 'number', exclusiveMinimum: 0 },
          unitPrice: { type: 'number', minimum: 0 },
        },
      },
    },
    date: { type: 'string' },
    certificateId: { type: 'string' },
    note: { type: 'string' },
    tax: { type: 'number' },
    subtotal: { type: 'number' },
    total: { type: 'number' },
  },
};

const PDF_OUTPUT_SCHEMA = {
  type: 'string',
  description: 'Watermark-free PDF bytes; HTTP 200 Content-Type application/pdf',
};

export function pdfBazaarExtensions() {
  const ext = declareDiscoveryExtension({
    method: 'POST',
    bodyType: 'json',
    input: RENDER_INPUT_EXAMPLE,
    inputSchema: RENDER_INPUT_SCHEMA,
    output: {
      example: '%PDF-1.4 … (binary PDF document body)',
      schema: PDF_OUTPUT_SCHEMA,
    },
  });
  if (ext.bazaar?.info?.output) {
    ext.bazaar.info.output.contentType = 'application/pdf';
    ext.bazaar.info.output.type = 'binary';
  }
  return ext;
}

function acceptBlock(payTo) {
  return [
    {
      scheme: 'exact',
      network: PAYMENT.network,
      asset: USDC_BASE,
      amount: PAYMENT.amountAtomic,
      payTo,
      maxTimeoutSeconds: 300,
      extra: { name: 'USD Coin', version: '2' },
    },
  ];
}

export function buildWellKnownX402Json(origin, payTo) {
  const o = origin.replace(/\/$/, '');
  return {
    x402Version: 2,
    name: 'PDF Gate',
    description:
      'Render invoice, receipt, quote, and certificate PDFs (clean, no watermark) via x402 USDC on Base. Free watermarked previews available.',
    site: o,
    contact: 'quickbuild@mail.grokbot.com',
    openapi: `${o}/openapi.json`,
    updated: '2026-12-24',
    resources: [
      {
        url: `${o}${PAID_PATH}`,
        method: 'POST',
        title: 'Paid clean PDF render',
        description: 'Render watermark-free PDF (invoice, receipt, quote, certificate).',
        tags: ['pdf', 'invoice', 'document', 'certificate'],
        price: `$${PAYMENT.amountUsdc}`,
        accepts: acceptBlock(payTo),
      },
      {
        url: `${o}${FREE_PATH}`,
        method: 'POST',
        title: 'Free watermarked PDF preview',
        description: 'Same templates as paid route; output includes watermark.',
        tags: ['pdf', 'free', 'preview'],
        price: '$0',
      },
    ],
  };
}

export function buildWellKnownX402(origin, payTo) {
  const o = origin.replace(/\/$/, '');
  return {
    version: 1,
    resources: [`${o}${PAID_PATH}`, `${o}${FREE_PATH}`],
    instructions: `POST JSON to ${PAID_PATH} for clean PDF (0.05 USDC on Base via x402, direct USDC with X-Payment-Tx, or Ko-fi card/PayPal credits via X-API-Key pg_... — $1=20 PDFs at https://ko-fi.com/quynb51448). Templates: ${VALID_TEMPLATES.join(', ')}. See ${o}/openapi.json and ${o}/agents.md.`,
    accepts: { [`POST ${PAID_PATH}`]: acceptBlock(payTo) },
  };
}

export function buildAgentsMd(origin) {
  const o = origin.replace(/\/$/, '');
  return `# PDF Gate — agent integration

Base URL: ${o}

## Templates
\`invoice\`, \`receipt\`, \`quote\`, \`certificate\` — see \`${o}/openapi.json\`.

## Free preview (watermarked)
\`POST ${FREE_PATH}\` with JSON body (no payment).

## Paid clean PDF — ${PAYMENT.amountUsdc} USDC on Base (\`${PAYMENT.network}\`)
- **payTo:** \`${PAYMENT.payTo}\`
- **amount:** ${PAYMENT.amountAtomic} atomic USDC (6 decimals)

### Option A — x402
1. \`POST ${PAID_PATH}\` with valid JSON, no payment → HTTP 402 + \`PAYMENT-REQUIRED\` header (includes \`extensions.bazaar\`).
2. Pay via x402 and retry with payment signature header.

### Option B — direct Base USDC
Send ${PAYMENT.amountUsdc} USDC to payTo, then \`POST ${PAID_PATH}\` with \`X-Payment-Tx: 0x<txHash>\` and the same JSON body.

### Option C — Ko-fi credits (card / PayPal, no crypto)
1. Generate a \`pg_\` API key on \`${o}/\` or use your own (\`pg_\` + 12–32 alphanumeric chars).
2. Pay at **https://ko-fi.com/quynb51448** and paste your \`pg_...\` key in the Ko-fi **Message** box ($1 = 20 PDFs, $5 = 100 PDFs).
3. Check balance: \`GET /api/kofi/status?key=pg_...\`
4. \`POST ${PAID_PATH}\` with header \`X-API-Key: pg_...\` (or \`Authorization: Bearer pg_...\`) and JSON body.

## Discovery
- \`GET /.well-known/x402\` and \`GET /.well-known/x402.json\`
- \`GET /llms.txt\`, \`GET /skill.md\`, \`GET /openapi.json\`
- \`GET /health\`

Invalid JSON returns HTTP 400 before any 402 challenge.
`;
}

export function buildSkillMd(origin) {
  const o = origin.replace(/\/$/, '');
  return `# Skill: PDF Gate (x402 PDF renderer)

Use this skill when an agent needs a **clean PDF** (invoice, receipt, quote, or certificate) without hosting a renderer.

## Quick start
1. Read \`${o}/openapi.json\` for field requirements per template.
2. Optionally call \`POST ${FREE_PATH}\` to preview (watermarked).
3. For production PDF: pay **${PAYMENT.amountUsdc} USDC** on Base to \`${PAYMENT.payTo}\` or use **x402** on \`POST ${PAID_PATH}\`.

## Minimal invoice example
\`\`\`json
${JSON.stringify(RENDER_INPUT_EXAMPLE, null, 2)}
\`\`\`

## Payment headers
- x402: \`PAYMENT-SIGNATURE\` (from 402 challenge)
- Direct USDC: \`X-Payment-Tx: 0x...\`
- Ko-fi credits: \`X-API-Key: pg_...\` or \`Authorization: Bearer pg_...\` ($1 = 20 PDFs via https://ko-fi.com/quynb51448)

## Ko-fi status
\`GET /api/kofi/status?key=pg_...\` → \`{ key, credits, updatedAt }\`

## Output
HTTP 200, \`Content-Type: application/pdf\`, binary body.

## Errors
- HTTP 400: validation failed (not charged)
- HTTP 402: payment required or insufficient direct transfer
- HTTP 409: replayed transaction hash
`;
}