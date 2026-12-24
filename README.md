# PDF Gate

Live API: **https://pdf-gate.quynguyenbac.workers.dev**

PDF Gate renders professional PDF documents on Cloudflare Workers using [pdf-lib](https://pdf-lib.js.org/). No external font files — standard Latin fonts only.

## Templates

| Template | Description |
|----------|-------------|
| `invoice` | Itemized invoice with subtotal, tax, total |
| `receipt` | Point-of-sale receipt (tax line shown only when `tax > 0`) |
| `quote` | Quotation / estimate |
| `certificate` | Bordered certificate (no `items` array required) |

## Free vs paid

| Tier | Endpoint | Watermark | Cost |
|------|----------|-----------|------|
| Preview | `POST /api/render/free` | Yes (`PREVIEW — PDF GATE`) | Free |
| Clean | `POST /api/render/paid` | No | **0.05 USDC** on Base (`eip155:8453`) |

**Pay-to address:** `0x751a4c3841bE287544C371B4EE09Bd3366AeA7cf`

### Payment options (paid)

1. **x402** — Call `POST /api/render/paid` without payment; receive HTTP `402` with `payment-required`. Complete payment and retry with `payment-signature` (see `examples/node-x402.mjs`).
2. **Direct USDC** — Send 0.05 USDC on Base to the pay-to address, then call `POST /api/render/paid` with header `X-Payment-Tx: 0x<txHash>`.

## Discovery

- OpenAPI 3.1: [openapi.json](./openapi.json) · live [`/openapi.json`](https://pdf-gate.quynguyenbac.workers.dev/openapi.json)
- AI agent guide: live [`/llms.txt`](https://pdf-gate.quynguyenbac.workers.dev/llms.txt)
- Health: [`GET /health`](https://pdf-gate.quynguyenbac.workers.dev/health)
- Anonymous stats: [`GET /api/stats?days=7`](https://pdf-gate.quynguyenbac.workers.dev/api/stats?days=7)

## Quick start

### Certificate (free preview)

```bash
curl -sS -X POST "https://pdf-gate.quynguyenbac.workers.dev/api/render/free" \
  -H "Content-Type: application/json" \
  -d '{"template":"certificate","recipient":"Jane Doe","title":"Certificate of Completion","issuer":"PDF Gate Academy","date":"2026-12-24","certificateId":"CERT-001"}' \
  --output preview.pdf
```

### Receipt with auto-computed totals

Omit `subtotal` and `total` — they are derived from `items` and optional `tax`:

```bash
curl -sS -X POST "https://pdf-gate.quynguyenbac.workers.dev/api/render/free" \
  -H "Content-Type: application/json" \
  -d '{"template":"receipt","title":"RCP-1","issuer":{"name":"Cafe"},"recipient":{"name":"Guest"},"items":[{"description":"Coffee","qty":2,"unitPrice":3.5}],"tax":5}' \
  --output receipt.pdf
```

More examples: [`examples/curl.sh`](./examples/curl.sh), [`examples/node-x402.mjs`](./examples/node-x402.mjs), [`examples/python-free.py`](./examples/python-free.py).

## License

MIT — see [LICENSE](./LICENSE).