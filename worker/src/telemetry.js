const STAT_TTL_SEC = 35 * 24 * 60 * 60;
const METRICS = ['landing_views', 'free_renders', 'paid_402_challenges', 'paid_200', 'paid_kofi'];

function dateStrForOffset(dayOffset) {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - dayOffset);
  return d.toISOString().slice(0, 10);
}

function statKey(dateStr, metric) {
  const uuid8 = crypto.randomUUID().replace(/-/g, '').slice(0, 8);
  return `stat:${dateStr}:${metric}:${Date.now()}-${uuid8}`;
}

function executionCtx(c) {
  try {
    return c.executionCtx;
  } catch {
    return undefined;
  }
}

/** @param {import('hono').Context} c */
export async function trackMetric(c, metric) {
  if (!METRICS.includes(metric)) return;
  const env = c.env;
  if (!env?.TX_REPLAY) return;
  const dateStr = new Date().toISOString().slice(0, 10);
  const key = statKey(dateStr, metric);
  const p = env.TX_REPLAY.put(key, '1', { expirationTtl: STAT_TTL_SEC });
  const ctx = executionCtx(c);
  if (ctx?.waitUntil) ctx.waitUntil(p);
  await p;
}

async function countMetricForDay(kv, dateStr, metric) {
  const prefix = `stat:${dateStr}:${metric}:`;
  let total = 0;
  let cursor;
  do {
    const page = await kv.list({ prefix, cursor });
    total += page.keys.length;
    cursor = page.list_complete ? undefined : page.cursor;
  } while (cursor);
  return total;
}

export async function getStatsJson(env, days = 7) {
  const kv = env?.TX_REPLAY;
  if (!kv) {
    return { ok: true, days, metrics: METRICS, byDate: {}, totals: Object.fromEntries(METRICS.map((m) => [m, 0])) };
  }
  const n = Math.min(Math.max(Number(days) || 7, 1), 35);
  const byDate = {};
  const totals = Object.fromEntries(METRICS.map((m) => [m, 0]));
  for (let i = 0; i < n; i++) {
    const ds = dateStrForOffset(i);
    byDate[ds] = {};
    for (const metric of METRICS) {
      const count = await countMetricForDay(kv, ds, metric);
      byDate[ds][metric] = count;
      totals[metric] += count;
    }
  }
  return { ok: true, days: n, metrics: METRICS, byDate, totals };
}