import { Hono } from 'hono';
import { paymentMiddleware, x402ResourceServer } from '@x402/hono';
import { ExactEvmScheme } from '@x402/evm/exact/server';
import { HTTPFacilitatorClient } from '@x402/core/server';
import { bazaarResourceServerExtension } from '@x402/extensions/bazaar';
import { facilitator } from '@payai/facilitator';
import { PAYMENT } from '../../src/payment.js';
import { validateRenderPayload, renderPdf, VALID_TEMPLATES } from '../../src/pdf-renderer.js';
import { renderLandingHtml } from './landing.js';
import {
  txHashFromRequest,
  verifyDirectUsdcPayment,
  recordX402TxFromResponseHeaders,
} from './payment-tx.js';
import { buildOpenApiSpec, buildLlmsTxt } from './openapi.js';
import {
  pdfBazaarExtensions,
  buildWellKnownX402,
  buildWellKnownX402Json,
  buildAgentsMd,
  buildSkillMd,
} from './discovery.js';
import { trackMetric, getStatsJson } from './telemetry.js';
import { rapidApiBypassAllowed } from './rapidapi.js';
import {
  apiKeyAuthAttempted,
  apiKeyFromRequest,
  tryConsumeKofiCredit,
  handleKofiWebhook,
  handleKofiStatus,
} from './kofi.js';

const BASE = PAYMENT.network;
const FREE_PATH = '/api/render/free';
const PAID_PATH = '/api/render/paid';

const PAYAI_SUPPORTED = {
  kinds: [{ x402Version: 2, scheme: 'exact', network: BASE }],
  extensions: ['bazaar'],
  signers: { 'eip155:*': [] },
};

class PayAIFacilitator extends HTTPFacilitatorClient {
  async getSupported() {
    return PAYAI_SUPPORTED;
  }
}

const CORS_EXPOSE =
  'PAYMENT-REQUIRED, PAYMENT-RESPONSE, X-PAYMENT-RESPONSE, X-Credits-Remaining, X-Payment-Method, X-API-Key-Error';

function exposeCors(res) {
  const h = new Headers(res.headers);
  h.set('access-control-allow-origin', '*');
  h.set('access-control-expose-headers', CORS_EXPOSE);
  return new Response(res.body, { status: res.status, headers: h });
}

async function with402Body(res) {
  if (!res || res.status !== 402) return res;
  const hdr = res.headers.get('payment-required');
  if (!hdr) return res;
  let pr;
  try {
    pr = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(hdr), (ch) => ch.charCodeAt(0))));
  } catch {
    return res;
  }
  const h = new Headers(res.headers);
  h.set('content-type', 'application/json; charset=utf-8');
  h.delete('content-length');
  h.set('access-control-allow-origin', '*');
  h.set('access-control-expose-headers', CORS_EXPOSE);
  return new Response(JSON.stringify(pr), { status: 402, headers: h });
}

let mw;
function getMw(env) {
  if (mw) return mw;
  const server = new x402ResourceServer(new PayAIFacilitator(facilitator)).register(BASE, new ExactEvmScheme());
  try {
    server.registerExtension?.(bazaarResourceServerExtension);
  } catch {}
  const payTo = env.PAY_TO_BASE || PAYMENT.payTo;
  const routes = {
    [`POST ${PAID_PATH}`]: {
      accepts: [{ scheme: 'exact', price: '$0.05', network: BASE, payTo }],
      description: 'Render clean watermark-free PDF (invoice, receipt, quote, certificate).',
      mimeType: 'application/pdf',
      serviceName: 'PdfGate',
      tags: ['pdf', 'invoice', 'document', 'certificate'],
      extensions: { ...pdfBazaarExtensions() },
    },
  };
  mw = paymentMiddleware(routes, server);
  return mw;
}

export const app = new Hono();

app.options('*', (c) =>
  new Response(null, {
    status: 204,
    headers: {
      'access-control-allow-origin': '*',
      'access-control-allow-methods': 'GET, POST, OPTIONS',
      'access-control-allow-headers':
        c.req.header('access-control-request-headers') ||
        'content-type, payment-signature, x-payment, x-payment-tx, x-rapidapi-proxy-secret, x-api-key, authorization',
      'access-control-expose-headers': CORS_EXPOSE,
      'access-control-max-age': '86400',
    },
  }),
);

app.get('/', async (c) => {
  await trackMetric(c, 'landing_views');
  return c.html(renderLandingHtml());
});

app.get('/openapi.json', (c) =>
  c.json(buildOpenApiSpec(new URL(c.req.url).origin), 200, {
    'content-type': 'application/json',
  }),
);

app.get('/llms.txt', (c) =>
  c.text(buildLlmsTxt(new URL(c.req.url).origin), 200, {
    'content-type': 'text/plain; charset=utf-8',
  }),
);

app.get('/.well-known/x402.json', (c) => {
  const origin = new URL(c.req.url).origin;
  const payTo = c.env.PAY_TO_BASE || PAYMENT.payTo;
  return c.json(buildWellKnownX402Json(origin, payTo), 200, {
    'content-type': 'application/json',
    'cache-control': 'public, max-age=300',
  });
});

app.get('/.well-known/x402', (c) => {
  const origin = new URL(c.req.url).origin;
  const payTo = c.env.PAY_TO_BASE || PAYMENT.payTo;
  return c.json(buildWellKnownX402(origin, payTo), 200, {
    'content-type': 'application/json',
    'cache-control': 'public, max-age=300',
  });
});

app.get('/agents.md', (c) =>
  c.text(buildAgentsMd(new URL(c.req.url).origin), 200, {
    'content-type': 'text/markdown; charset=utf-8',
    'cache-control': 'public, max-age=300',
  }),
);

app.get('/skill.md', (c) =>
  c.text(buildSkillMd(new URL(c.req.url).origin), 200, {
    'content-type': 'text/markdown; charset=utf-8',
    'cache-control': 'public, max-age=300',
  }),
);

app.get('/api/stats', async (c) => {
  const days = Number(c.req.query('days') || 7);
  const data = await getStatsJson(c.env, days);
  return c.json(data);
});

app.get('/health', (c) =>
  c.json({
    ok: true,
    service: 'pdf-gate',
    version: 2,
    templates: [...VALID_TEMPLATES],
    priceUsdc: PAYMENT.amountUsdc,
    priceAtomic: PAYMENT.amountAtomic,
    payTo: c.env.PAY_TO_BASE || PAYMENT.payTo,
    network: PAYMENT.network,
    kofi: {
      url: 'https://ko-fi.com/quynb51448',
      rate: '$1 = 20 PDF credits, $5 = 100 PDF credits',
      authHeader: 'X-API-Key: pg_... (or Authorization: Bearer pg_...)',
      status: 'GET /api/kofi/status?key=pg_...',
    },
    endpoints: {
      landing: 'GET /',
      health: 'GET /health',
      openapi: 'GET /openapi.json',
      llms: 'GET /llms.txt',
      x402: 'GET /.well-known/x402',
      x402Json: 'GET /.well-known/x402.json',
      agentsMd: 'GET /agents.md',
      skillMd: 'GET /skill.md',
      stats: 'GET /api/stats',
      kofiWebhook: 'POST /api/kofi/webhook',
      kofiStatus: 'GET /api/kofi/status',
      free: `POST ${FREE_PATH}`,
      paid: `POST ${PAID_PATH}`,
    },
  }),
);

app.post('/api/kofi/webhook', handleKofiWebhook);
app.get('/api/kofi/status', handleKofiStatus);

async function parseBody(c) {
  return c.req.json().catch(() => null);
}

app.post(FREE_PATH, async (c) => {
  const body = await parseBody(c);
  const v = validateRenderPayload(body);
  if (!v.ok) return c.json({ error: v.error }, 400);
  await trackMetric(c, 'free_renders');
  const bytes = await renderPdf(v.payload, { watermark: true });
  return new Response(bytes, {
    status: 200,
    headers: { 'content-type': 'application/pdf' },
  });
});

async function paidRenderHandler(c) {
  const body = c.get('renderBody');
  const v = validateRenderPayload(body);
  if (!v.ok) return c.json({ error: v.error }, 400);
  await trackMetric(c, 'paid_200');
  if (c.get('kofiPaid')) await trackMetric(c, 'paid_kofi');
  const bytes = await renderPdf(v.payload, { watermark: false });
  const res = new Response(bytes, {
    status: 200,
    headers: { 'content-type': 'application/pdf' },
  });
  if (c.get('directPaid')) res.headers.set('x-billed-by', 'direct-tx');
  if (c.get('rapidApiBypass')) res.headers.set('x-billed-by', 'rapidapi-proxy');
  if (c.get('kofiPaid')) {
    res.headers.set('X-Credits-Remaining', String(c.get('kofiCreditsRemaining')));
    res.headers.set('X-Payment-Method', 'kofi-credits');
  }
  res.headers.set('access-control-allow-origin', '*');
  res.headers.set('access-control-expose-headers', CORS_EXPOSE);
  return res;
}

async function paidPaymentGate(c, next) {
  const body = await parseBody(c);
  const v = validateRenderPayload(body);
  if (!v.ok) return c.json({ error: v.error }, 400);
  c.set('renderBody', body);

  const rapidHeader = c.req.header('X-RapidAPI-Proxy-Secret');
  if (rapidApiBypassAllowed(c.env, rapidHeader)) {
    c.set('rapidApiBypass', true);
    return next();
  }

  if (apiKeyAuthAttempted(c)) {
    const key = apiKeyFromRequest(c);
    if (key) {
      const credit = await tryConsumeKofiCredit(c.env, key);
      if (credit.ok) {
        c.set('kofiPaid', true);
        c.set('kofiCreditsRemaining', credit.remaining);
        return next();
      }
    }
    c.set('apiKeyError', true);
  }

  const txInfo = txHashFromRequest(c, body);
  if (txInfo.present) {
    if (!txInfo.valid) return c.json({ error: txInfo.error }, 400);
    const verified = await verifyDirectUsdcPayment(c.env, txInfo.hash, {
      payTo: c.env.PAY_TO_BASE || PAYMENT.payTo,
      usdc: PAYMENT.usdcBase,
      minAtomic: c.env.PDF_PRICE_USDC || PAYMENT.amountAtomic,
    });
    if (!verified.ok) return c.json({ error: verified.error }, verified.status || 402);
    c.set('directPaid', true);
    return next();
  }

  const gate = await getMw(c.env)(c, next);
  if (gate instanceof Response) {
    if (gate.status === 402) await trackMetric(c, 'paid_402_challenges');
    let out = exposeCors(await with402Body(gate));
    if (c.get('apiKeyError') && out.status === 402) {
      const h = new Headers(out.headers);
      h.set('X-API-Key-Error', 'invalid_or_insufficient_credits');
      out = new Response(out.body, { status: out.status, headers: h });
    }
    return out;
  }
  if (c.res?.status === 200) {
    await recordX402TxFromResponseHeaders(c.env, c.res.headers);
  }
  return gate;
}

app.post(PAID_PATH, paidPaymentGate, paidRenderHandler);

export default {
  fetch(request, env, ctx) {
    return app.fetch(request, env, ctx);
  },
};