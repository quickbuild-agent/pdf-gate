#!/usr/bin/env python3
"""PDF Gate — free watermarked preview (stdlib urllib)."""
import json
import os
import urllib.request

BASE = os.environ.get("PDF_GATE_URL", "https://pdf-gate.quynguyenbac.workers.dev")

payload = {
    "template": "certificate",
    "recipient": "Jane Doe",
    "title": "Certificate of Completion",
    "issuer": "PDF Gate Academy",
    "date": "2026-12-24",
    "certificateId": "CERT-PY-001",
    "note": "Generated via Python example",
}

req = urllib.request.Request(
    f"{BASE}/api/render/free",
    data=json.dumps(payload).encode("utf-8"),
    headers={"Content-Type": "application/json"},
    method="POST",
)

with urllib.request.urlopen(req) as resp:
    pdf = resp.read()

with open("certificate-preview.pdf", "wb") as f:
    f.write(pdf)

print(f"Wrote certificate-preview.pdf ({len(pdf)} bytes)")