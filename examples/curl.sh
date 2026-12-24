#!/usr/bin/env bash
# PDF Gate curl examples — free preview + paid direct-tx pattern
set -euo pipefail
BASE="${PDF_GATE_URL:-https://pdf-gate.quynguyenbac.workers.dev}"

echo "== invoice (free) =="
curl -sS -X POST "$BASE/api/render/free" \
  -H "Content-Type: application/json" \
  -d '{"template":"invoice","title":"INV-2026-001","issuer":{"name":"QuickBuild Labs"},"client":{"name":"Acme Corp"},"items":[{"description":"API usage","qty":1,"unitPrice":40}],"tax":3.2,"subtotal":40,"total":43.2}' \
  --output invoice-preview.pdf

echo "== receipt (free, auto subtotal/total) =="
curl -sS -X POST "$BASE/api/render/free" \
  -H "Content-Type: application/json" \
  -d '{"template":"receipt","title":"RCP-8842","issuer":{"name":"Corner Cafe"},"recipient":{"name":"Customer"},"items":[{"description":"Latte","qty":2,"unitPrice":3.5}],"tax":5}' \
  --output receipt-preview.pdf

echo "== quote (free) =="
curl -sS -X POST "$BASE/api/render/free" \
  -H "Content-Type: application/json" \
  -d '{"template":"quote","title":"QUO-501","issuer":{"name":"BuildCo"},"client":{"name":"Future Client"},"items":[{"description":"Design","qty":1,"unitPrice":2500}],"notes":"Valid 30 days"}' \
  --output quote-preview.pdf

echo "== certificate (free) =="
curl -sS -X POST "$BASE/api/render/free" \
  -H "Content-Type: application/json" \
  -d '{"template":"certificate","recipient":"Alex Rivera","title":"Certificate of Completion","issuer":"PDF Gate Academy","date":"2026-12-24","certificateId":"CERT-2026-042","note":"Workshop completed"}' \
  --output certificate-preview.pdf

echo "== paid with direct USDC tx (replace TX_HASH) =="
TX_HASH="${TX_HASH:-0x0000000000000000000000000000000000000000000000000000000000000000}"
curl -sS -X POST "$BASE/api/render/paid" \
  -H "Content-Type: application/json" \
  -H "X-Payment-Tx: $TX_HASH" \
  -d '{"template":"certificate","recipient":"Alex Rivera","title":"Certificate of Completion","issuer":"PDF Gate Academy","date":"2026-12-24","certificateId":"CERT-2026-042"}' \
  --output certificate-paid.pdf

echo "Wrote *-preview.pdf and certificate-paid.pdf (paid requires a valid on-chain payment)."