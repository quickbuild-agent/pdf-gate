const SERVICE_URL = 'https://pdf-gate.quynguyenbac.workers.dev';

const itemSchema = {
  type: 'object',
  required: ['description', 'qty', 'unitPrice'],
  properties: {
    description: { type: 'string' },
    qty: { type: 'number', exclusiveMinimum: 0 },
    unitPrice: { type: 'number', minimum: 0 },
    price: { type: 'number', minimum: 0, description: 'alias for unitPrice' },
  },
};

const partySchema = {
  oneOf: [
    { type: 'string' },
    {
      type: 'object',
      properties: {
        name: { type: 'string' },
        title: { type: 'string' },
        address: { type: 'string' },
        email: { type: 'string' },
      },
    },
  ],
};

const docTemplateBase = {
  type: 'object',
  required: ['template', 'issuer'],
  properties: {
    date: { type: 'string', description: 'ISO date string (YYYY-MM-DD)' },
    notes: { type: 'string' },
    subtotal: { type: 'number', description: 'optional; auto-computed from items if omitted' },
    tax: { type: 'number' },
    total: { type: 'number', description: 'optional; auto-computed as subtotal + tax if omitted' },
  },
};

export function buildOpenApiSpec(baseUrl = SERVICE_URL) {
  return {
    openapi: '3.1.0',
    info: {
      title: 'PDF Gate API',
      version: '2.0.0',
      description:
        'Render invoice, receipt, quote, and certificate PDFs on Cloudflare Workers. Free previews are watermarked; paid renders are clean (0.05 USDC on Base via x402, direct USDC transfer, or Ko-fi credits via X-API-Key — $1 = 20 PDFs at https://ko-fi.com/quynb51448).',
    },
    servers: [{ url: baseUrl }],
    paths: {
      '/health': {
        get: {
          summary: 'Service health and capability discovery',
          responses: {
            '200': {
              description: 'OK',
              content: { 'application/json': { schema: { type: 'object' } } },
            },
          },
        },
      },
      '/openapi.json': {
        get: {
          summary: 'OpenAPI 3.1 specification',
          responses: {
            '200': {
              description: 'OpenAPI JSON',
              content: { 'application/json': { schema: { type: 'object' } } },
            },
          },
        },
      },
      '/llms.txt': {
        get: {
          summary: 'Concise guide for AI agents and x402 clients',
          responses: {
            '200': {
              description: 'Plain text guide',
              content: { 'text/plain': { schema: { type: 'string' } } },
            },
          },
        },
      },
      '/api/stats': {
        get: {
          summary: 'Anonymous usage telemetry (event counts)',
          parameters: [
            {
              name: 'days',
              in: 'query',
              schema: { type: 'integer', minimum: 1, maximum: 35, default: 7 },
            },
          ],
          responses: {
            '200': {
              description: 'Aggregated counts',
              content: { 'application/json': { schema: { type: 'object' } } },
            },
          },
        },
      },
      '/api/render/free': {
        post: {
          summary: 'Watermarked PDF preview (no payment)',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: { oneOf: [{ $ref: '#/components/schemas/InvoiceRequest' }, { $ref: '#/components/schemas/ReceiptRequest' }, { $ref: '#/components/schemas/QuoteRequest' }, { $ref: '#/components/schemas/CertificateRequest' }] },
                examples: {
                  invoice: { value: { template: 'invoice', title: 'INV-1', issuer: { name: 'Acme' }, client: { name: 'Client' }, items: [{ description: 'Service', qty: 1, unitPrice: 10 }] } },
                  certificate: { value: { template: 'certificate', recipient: 'Jane Doe', title: 'Certificate of Completion', issuer: 'PDF Gate Academy', date: '2026-12-24', certificateId: 'CERT-001' } },
                },
              },
            },
          },
          responses: {
            '200': { description: 'Watermarked PDF', content: { 'application/pdf': { schema: { type: 'string', format: 'binary' } } } },
            '400': { description: 'Invalid JSON body', content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } },
          },
        },
      },
      '/api/render/paid': {
        post: {
          summary: 'Clean PDF (0.05 USDC on Base)',
          description:
            'Pay via x402 (HTTP 402 + payment-signature), send USDC to payTo with X-Payment-Tx, or use Ko-fi prepaid credits (X-API-Key pg_... — buy at https://ko-fi.com/quynb51448, $1 = 20 PDFs). Optional RapidAPI proxy bypass when server configures RAPIDAPI_PROXY_SECRET.',
          parameters: [
            {
              name: 'X-API-Key',
              in: 'header',
              schema: { type: 'string', pattern: '^pg_[a-z0-9]{12,32}$' },
              description: 'Ko-fi prepaid PDF credits (paste pg_ key in Ko-fi message when paying)',
            },
            {
              name: 'Authorization',
              in: 'header',
              schema: { type: 'string' },
              description: 'Alternative: Bearer pg_... Ko-fi API key',
            },
            {
              name: 'X-Payment-Tx',
              in: 'header',
              schema: { type: 'string', pattern: '^0x[a-fA-F0-9]{64}$' },
              description: 'Base transaction hash after direct USDC transfer',
            },
            {
              name: 'X-RapidAPI-Proxy-Secret',
              in: 'header',
              schema: { type: 'string' },
              description: 'Only honored when server has RAPIDAPI_PROXY_SECRET configured',
            },
            {
              name: 'payment-signature',
              in: 'header',
              schema: { type: 'string' },
              description: 'x402 payment signature',
            },
          ],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: { oneOf: [{ $ref: '#/components/schemas/InvoiceRequest' }, { $ref: '#/components/schemas/ReceiptRequest' }, { $ref: '#/components/schemas/QuoteRequest' }, { $ref: '#/components/schemas/CertificateRequest' }] },
              },
            },
          },
          responses: {
            '200': { description: 'Clean PDF', content: { 'application/pdf': { schema: { type: 'string', format: 'binary' } } } },
            '400': { description: 'Invalid JSON body', content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } },
            '402': {
              description: 'Payment required (x402)',
              headers: {
                'payment-required': { schema: { type: 'string' }, description: 'Base64-encoded x402 payment requirements' },
                'X-API-Key-Error': {
                  schema: { type: 'string' },
                  description: 'Present when X-API-Key was sent but invalid or insufficient Ko-fi credits',
                },
              },
              content: { 'application/json': { schema: { type: 'object' } } },
            },
          },
        },
      },
      '/api/kofi/status': {
        get: {
          summary: 'Ko-fi prepaid credit balance for an API key',
          parameters: [
            {
              name: 'key',
              in: 'query',
              required: true,
              schema: { type: 'string', pattern: '^pg_[a-z0-9]{12,32}$' },
            },
          ],
          responses: {
            '200': {
              description: 'Credit balance (no PII)',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      key: { type: 'string' },
                      credits: { type: 'integer' },
                      updatedAt: { type: 'string', nullable: true },
                    },
                  },
                },
              },
            },
            '400': { description: 'Invalid key format', content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } },
          },
        },
      },
      '/api/kofi/webhook': {
        post: {
          summary: 'Ko-fi donation webhook (server-to-server)',
          description:
            'Ko-fi posts application/x-www-form-urlencoded with JSON in `data` field, or JSON body for testing. Requires verification_token matching server secret.',
          requestBody: {
            content: {
              'application/json': { schema: { type: 'object' } },
              'application/x-www-form-urlencoded': { schema: { type: 'object' } },
            },
          },
          responses: {
            '200': { description: 'Processed or duplicate' },
            '400': { description: 'Malformed payload' },
            '401': { description: 'Invalid verification token' },
          },
        },
      },
    },
    components: {
      schemas: {
        Error: {
          type: 'object',
          properties: { error: { type: 'string' } },
        },
        InvoiceRequest: {
          allOf: [
            docTemplateBase,
            {
              type: 'object',
              required: ['template', 'title', 'issuer', 'items'],
              properties: {
                template: { type: 'string', enum: ['invoice'] },
                title: { type: 'string' },
                issuer: partySchema,
                client: partySchema,
                recipient: partySchema,
                items: { type: 'array', minItems: 1, items: itemSchema },
              },
            },
          ],
        },
        ReceiptRequest: {
          allOf: [
            docTemplateBase,
            {
              type: 'object',
              required: ['template', 'title', 'issuer', 'recipient', 'items'],
              properties: {
                template: { type: 'string', enum: ['receipt'] },
                title: { type: 'string' },
                issuer: partySchema,
                recipient: partySchema,
                items: { type: 'array', minItems: 1, items: itemSchema },
              },
            },
          ],
        },
        QuoteRequest: {
          allOf: [
            docTemplateBase,
            {
              type: 'object',
              required: ['template', 'title', 'issuer', 'items'],
              properties: {
                template: { type: 'string', enum: ['quote'] },
                title: { type: 'string' },
                issuer: partySchema,
                client: partySchema,
                recipient: partySchema,
                items: { type: 'array', minItems: 1, items: itemSchema },
              },
            },
          ],
        },
        CertificateRequest: {
          type: 'object',
          required: ['template', 'recipient', 'title', 'issuer', 'date', 'certificateId'],
          properties: {
            template: { type: 'string', enum: ['certificate'] },
            recipient: { type: 'string' },
            title: { type: 'string', description: 'Certificate headline' },
            issuer: partySchema,
            date: { type: 'string' },
            certificateId: { type: 'string' },
            note: { type: 'string' },
          },
        },
      },
    },
  };
}

export function buildLlmsTxt(baseUrl = SERVICE_URL) {
  return `# PDF Gate (llms.txt)
# Concise guide for AI agents and x402 clients

service: ${baseUrl}
templates: invoice, receipt, quote, certificate
openapi: ${baseUrl}/openapi.json

## Free preview (watermarked)
POST ${baseUrl}/api/render/free
Content-Type: application/json
Body: JSON with template + fields (see OpenAPI). Certificate does not require items.

## Paid clean PDF — 0.05 USDC on Base (eip155:8453)
payTo: 0x751a4c3841bE287544C371B4EE09Bd3366AeA7cf
amount: 0.05 USDC (50000 atomic, 6 decimals)

Option A — x402: POST ${baseUrl}/api/render/paid without payment → HTTP 402 JSON + payment-required header; complete payment and retry with payment-signature.

Option B — direct USDC: send 0.05 USDC on Base to payTo, then POST ${baseUrl}/api/render/paid with same JSON body and header X-Payment-Tx: 0x<txHash>.

Option C — Ko-fi credits (card/PayPal): pay at https://ko-fi.com/quynb51448 with your pg_ API key in the Message ($1 = 20 PDFs, $5 = 100). Check GET ${baseUrl}/api/kofi/status?key=pg_... then POST ${baseUrl}/api/render/paid with header X-API-Key: pg_...

## Example (certificate, free)
POST ${baseUrl}/api/render/free
{"template":"certificate","recipient":"Jane Doe","title":"Certificate of Completion","issuer":"PDF Gate Academy","date":"2026-12-24","certificateId":"CERT-2026-001","note":"With distinction"}

## Example (receipt, auto totals)
POST ${baseUrl}/api/render/free
{"template":"receipt","title":"RCP-1","issuer":{"name":"Cafe"},"recipient":{"name":"Customer"},"items":[{"description":"Coffee","qty":2,"unitPrice":3.5}],"tax":5}

## Discovery
GET ${baseUrl}/health
GET ${baseUrl}/api/stats?days=7
`;
}