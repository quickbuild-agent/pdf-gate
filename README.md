# PDF Gate

Live API: **https://pdf-gate.quynguyenbac.workers.dev**

**Interactive Live Playground (v0.3.1):** open [https://pdf-gate.quynguyenbac.workers.dev](https://pdf-gate.quynguyenbac.workers.dev) to pick a template, edit JSON, preview watermarked PDFs inline, test Ko-fi `X-API-Key` credits, and copy `curl` / Node / Python snippets.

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
| Clean | `POST /api/render/paid` | No | **$0.05 USDC** on Base (`eip155:8453`) or Ko-fi credits |

**Pay-to address (crypto):** `0x751a4c3841bE287544C371B4EE09Bd3366AeA7cf`

## Payment options (paid)

Two paths — pick what fits your user or agent.

### Card / PayPal (No Crypto) via Ko-fi

1. Open the **Interactive Live Playground** at the live site and click **Generate API key** (or use `GET /` — issues a `pg_...` key in one click).
2. Pay on Ko-fi: **[ko-fi.com/quynb51448](https://ko-fi.com/quynb51448)** — paste your `pg_...` key in the **Message** box.
   - **$1 = 20 PDF credits**
   - **$5 = 100 PDF credits**
3. Check balance: `GET /api/kofi/status?key=pg_...`
4. Render: `POST /api/render/paid` with header `X-API-Key: pg_...` (or `Authorization: Bearer pg_...`).

### x402 Base USDC (AI agents)

- **$0.05 USDC per PDF** on Base via [x402](https://x402.org/) (`extensions.bazaar` discovery on paid render).
- Alternatives on the same endpoint: send **0.05 USDC** on Base to the pay-to address and call with `X-Payment-Tx: 0x<txHash>`.
- **Agent discovery (5/5):** live routes below — OpenAPI + Bazaar + llms/agents/skill.

| Discovery | URL |
|-----------|-----|
| x402 | [`/.well-known/x402`](https://pdf-gate.quynguyenbac.workers.dev/.well-known/x402) |
| x402 JSON | [`/.well-known/x402.json`](https://pdf-gate.quynguyenbac.workers.dev/.well-known/x402.json) |
| LLMs | [`/llms.txt`](https://pdf-gate.quynguyenbac.workers.dev/llms.txt) |
| Agents | [`/agents.md`](https://pdf-gate.quynguyenbac.workers.dev/agents.md) |
| Skill | [`/skill.md`](https://pdf-gate.quynguyenbac.workers.dev/skill.md) |
| OpenAPI 3.1 | [`/openapi.json`](https://pdf-gate.quynguyenbac.workers.dev/openapi.json) · [copy in repo](./openapi.json) |

## Quick start (`curl`)

Replace `pg_your_key_here` with your Ko-fi-linked key.

### (a) Free preview (watermarked)

```bash
curl -sS -X POST "https://pdf-gate.quynguyenbac.workers.dev/api/render/free" \
  -H "Content-Type: application/json" \
  -d '{"template":"certificate","recipient":"Jane Doe","title":"Certificate of Completion","issuer":"PDF Gate Academy","date":"2026-12-24","certificateId":"CERT-001"}' \
  --output preview.pdf
```

### (b) Paid with Ko-fi `X-API-Key`

```bash
# Optional: check credits first
curl -sS "https://pdf-gate.quynguyenbac.workers.dev/api/kofi/status?key=pg_your_key_here"

curl -sS -X POST "https://pdf-gate.quynguyenbac.workers.dev/api/render/paid" \
  -H "Content-Type: application/json" \
  -H "X-API-Key: pg_your_key_here" \
  -d '{"template":"certificate","recipient":"Jane Doe","title":"Certificate of Completion","issuer":"PDF Gate Academy","date":"2026-12-24","certificateId":"CERT-001"}' \
  --output paid-kofi.pdf
```

### (c) Paid with x402

First request without payment returns HTTP **402** with a `payment-required` header (JSON body). Complete USDC payment on Base, then retry with `payment-signature`.

```bash
# Step 1 — inspect the 402 challenge (no wallet needed)
curl -sS -D - -o /dev/null -X POST "https://pdf-gate.quynguyenbac.workers.dev/api/render/paid" \
  -H "Content-Type: application/json" \
  -d '{"template":"invoice","title":"INV-1","issuer":{"name":"Acme"},"client":{"name":"Client"},"items":[{"description":"Line","qty":1,"unitPrice":5}]}'

# Step 2 — use an x402 client (recommended)
#   npm install @x402/fetch @x402/evm
#   node examples/node-x402.mjs
```

More examples: [`examples/curl.sh`](./examples/curl.sh), [`examples/node-x402.mjs`](./examples/node-x402.mjs), [`examples/python-free.py`](./examples/python-free.py).

## Health & stats

- Health: [`GET /health`](https://pdf-gate.quynguyenbac.workers.dev/health)
- Anonymous stats: [`GET /api/stats?days=7`](https://pdf-gate.quynguyenbac.workers.dev/api/stats?days=7)

## Develop & test

```bash
npm ci
npm test
```

## License

MIT — see [LICENSE](./LICENSE).