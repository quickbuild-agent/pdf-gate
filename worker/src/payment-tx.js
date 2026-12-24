const HASH_RE = /^0x[0-9a-fA-F]{64}$/;
export const TRANSFER_TOPIC = '0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef';

const DEFAULT_BASE_RPC_URLS = [
  'https://mainnet.base.org',
  'https://base-rpc.publicnode.com',
  'https://base.drpc.org',
  'https://1rpc.io/base',
];

const RPC_HEADERS = {
  'Content-Type': 'application/json',
  Accept: 'application/json',
  'User-Agent': 'pdf-gate/1.0',
};

const memoryReplay = new Map();

export const DEFAULT_MAX_TX_AGE_SECONDS = 86400;

export function baseRpcUrls(env) {
  const out = [];
  if (env.BASE_RPC_URLS) {
    const raw = String(env.BASE_RPC_URLS);
    for (const u of raw.split(/[\s,]+/)) {
      const t = u.trim();
      if (t) out.push(t);
    }
  }
  if (env.BASE_RPC_URL && String(env.BASE_RPC_URL).trim()) {
    out.unshift(String(env.BASE_RPC_URL).trim());
  }
  if (env.BASE_RPC && String(env.BASE_RPC).trim()) {
    out.unshift(String(env.BASE_RPC).trim());
  }
  for (const u of DEFAULT_BASE_RPC_URLS) {
    if (!out.includes(u)) out.push(u);
  }
  return out;
}

async function rpcCallOne(url, method, params, signal) {
  const res = await fetch(url, {
    method: 'POST',
    headers: RPC_HEADERS,
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }),
    signal,
  });
  if (!res.ok) {
    const err = new Error(`HTTP ${res.status}`);
    err.httpStatus = res.status;
    throw err;
  }
  const j = await res.json().catch(() => ({}));
  if (j.error) {
    const err = new Error(j.error.message || 'rpc error');
    err.rpcError = j.error;
    throw err;
  }
  return j.result;
}

export async function rpcWithFailover(env, method, params) {
  const urls = baseRpcUrls(env);
  let lastError;
  let triedNullReceipt = false;
  for (let i = 0; i < urls.length; i++) {
    const url = urls[i];
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 12_000);
      let result;
      try {
        result = await rpcCallOne(url, method, params, controller.signal);
      } finally {
        clearTimeout(timer);
      }
      if (method === 'eth_getTransactionReceipt' && result == null) {
        triedNullReceipt = true;
        if (i < urls.length - 1) continue;
      }
      return { result, triedNullReceipt };
    } catch (e) {
      lastError = e;
    }
  }
  const err = new Error(lastError?.message || 'Base RPC unavailable');
  err.allFailed = true;
  throw err;
}

export function txHashFromRequest(c, body) {
  const h = c.req.header('X-Payment-Tx') || c.req.header('x-payment-tx') || body?.txHash;
  const tx = String(h || '').trim();
  if (!tx) return { present: false };
  if (!HASH_RE.test(tx)) return { present: true, valid: false, error: 'invalid tx hash format' };
  return { present: true, valid: true, hash: tx };
}

function topicAddress(topic) {
  if (!topic || topic.length < 42) return '';
  return ('0x' + topic.slice(-40)).toLowerCase();
}

function parseUint(hex) {
  try {
    return BigInt(hex || '0x0');
  } catch {
    return 0n;
  }
}

function hexToSec(hex) {
  try {
    return Number(BigInt(hex || '0x0'));
  } catch {
    return NaN;
  }
}

export async function wasTxUsed(env, hash) {
  const key = 'tx:' + hash.toLowerCase();
  if (env.TX_REPLAY?.get) {
    const v = await env.TX_REPLAY.get(key);
    return !!v;
  }
  return memoryReplay.has(key);
}

export async function markTxUsed(env, hash, meta = {}) {
  const key = 'tx:' + hash.toLowerCase();
  const value = JSON.stringify({
    source: meta.source || 'direct',
    recordedAt: meta.recordedAt || new Date().toISOString(),
  });
  if (env.TX_REPLAY?.put) {
    await env.TX_REPLAY.put(key, value, { expirationTtl: 60 * 60 * 24 * 30 });
    return;
  }
  memoryReplay.set(key, value);
  if (memoryReplay.size > 10_000) memoryReplay.clear();
}

export function parsePaymentResponseTxHash(headerValue) {
  if (!headerValue) return null;
  const raw = String(headerValue).trim();
  let jsonText = raw;
  try {
    if (!raw.startsWith('{')) {
      jsonText = new TextDecoder().decode(Uint8Array.from(atob(raw), (ch) => ch.charCodeAt(0)));
    }
  } catch {
    jsonText = raw;
  }
  let obj;
  try {
    obj = JSON.parse(jsonText);
  } catch {
    return null;
  }
  const h = obj.transaction || obj.txHash || obj.tx || obj.transactionHash;
  if (!h || !HASH_RE.test(String(h))) return null;
  return String(h).toLowerCase();
}

export async function recordX402TxFromResponseHeaders(env, headers) {
  const hdr =
    headers.get('PAYMENT-RESPONSE') ||
    headers.get('payment-response') ||
    headers.get('X-PAYMENT-RESPONSE') ||
    headers.get('x-payment-response');
  const hash = parsePaymentResponseTxHash(hdr);
  if (!hash) return;
  if (await wasTxUsed(env, hash)) return;
  await markTxUsed(env, hash, { source: 'x402' });
}

export async function verifyDirectUsdcPayment(env, hash, { payTo, usdc, minAtomic, maxAgeSeconds }) {
  const maxAge = maxAgeSeconds ?? DEFAULT_MAX_TX_AGE_SECONDS;
  if (await wasTxUsed(env, hash)) {
    return { ok: false, status: 409, error: 'transaction hash already used (replay)' };
  }
  let receipt;
  try {
    const { result } = await rpcWithFailover(env, 'eth_getTransactionReceipt', [hash]);
    receipt = result;
  } catch (e) {
    if (e.allFailed) {
      return { ok: false, status: 503, error: 'Base RPC unavailable' };
    }
    return { ok: false, status: 503, error: 'Base RPC unavailable' };
  }
  if (!receipt) return { ok: false, status: 402, error: 'transaction not found or pending' };
  if (receipt.status !== '0x1') return { ok: false, status: 400, error: 'transaction failed on-chain' };

  let block;
  try {
    const { result } = await rpcWithFailover(env, 'eth_getBlockByNumber', [receipt.blockNumber, false]);
    block = result;
  } catch (e) {
    if (e.allFailed) {
      return { ok: false, status: 503, error: 'Base RPC unavailable' };
    }
    return { ok: false, status: 503, error: 'Base RPC unavailable' };
  }
  const blockTs = hexToSec(block?.timestamp);
  const nowSec = Math.floor(Date.now() / 1000);
  if (!Number.isFinite(blockTs) || nowSec - blockTs > maxAge) {
    return { ok: false, status: 402, error: 'transaction too old (>24h)' };
  }

  const wantTo = payTo.toLowerCase();
  const token = usdc.toLowerCase();
  const min = BigInt(minAtomic);
  let paid = 0n;
  for (const log of receipt.logs || []) {
    if ((log.address || '').toLowerCase() !== token) continue;
    const topics = log.topics || [];
    if ((topics[0] || '').toLowerCase() !== TRANSFER_TOPIC) continue;
    const to = topicAddress(topics[2]);
    if (to !== wantTo) continue;
    paid += parseUint(log.data);
  }
  if (paid < min) {
    return { ok: false, status: 402, error: `insufficient USDC transfer (need >= ${minAtomic} atomic)` };
  }
  await markTxUsed(env, hash, { source: 'direct' });
  return { ok: true, amount: paid.toString() };
}