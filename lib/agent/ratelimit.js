// ============================================================
// Rate limiting for a serverless endpoint.
//
// Distributed store: Upstash Redis REST API (works from Vercel functions;
// configured through the Vercel Marketplace integration, free tier).
// Env: UPSTASH_REDIS_REST_URL + UPSTASH_REDIS_REST_TOKEN
//   or KV_REST_API_URL + KV_REST_API_TOKEN (names the integration injects).
//
// Without those variables the limiter falls back to per-instance memory.
// That is best-effort only: each serverless instance keeps its own counters.
// If the store is configured but unreachable, AI calls are refused (fail
// closed) while deterministic answers keep working.
// ============================================================

export const RULES = Object.freeze({
  perMinute: { limit: 8, windowSec: 60 },
  perDay: { limit: 80, windowSec: 86400 },
  aiPerDayGlobal: { limit: 1200, windowSec: 86400 }
});

export function storeFromEnv(env = process.env, fetchImpl = globalThis.fetch) {
  const url = env.UPSTASH_REDIS_REST_URL || env.KV_REST_API_URL;
  const token = env.UPSTASH_REDIS_REST_TOKEN || env.KV_REST_API_TOKEN;
  if (url && token) return upstashStore(url, token, fetchImpl);
  return memoryStore();
}

// ---- stores: incr(key, windowSec) → count, or throws ----

const memState = new Map();
export function memoryStore(clock = () => Date.now()) {
  return {
    kind: 'memory',
    async incr(key, windowSec) {
      const now = clock();
      let e = memState.get(key);
      if (!e || e.reset <= now) e = { count: 0, reset: now + windowSec * 1000 };
      e.count += 1;
      memState.set(key, e);
      if (memState.size > 5000) for (const [k, v] of memState) if (v.reset <= now) memState.delete(k);
      return { count: e.count, ttlSec: Math.ceil((e.reset - now) / 1000) };
    }
  };
}
export function resetMemoryStore() { memState.clear(); }

export function upstashStore(url, token, fetchImpl = globalThis.fetch) {
  const base = url.replace(/\/$/, '');
  return {
    kind: 'redis',
    async incr(key, windowSec) {
      const res = await fetchImpl(`${base}/pipeline`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify([['INCR', key], ['EXPIRE', key, String(windowSec), 'NX'], ['TTL', key]]),
        signal: AbortSignal.timeout(1000)
      });
      if (!res.ok) throw new Error(`store_http_${res.status}`);
      const data = await res.json();
      const count = Number(data?.[0]?.result);
      const ttl = Number(data?.[2]?.result);
      if (!Number.isFinite(count)) throw new Error('store_bad_response');
      return { count, ttlSec: ttl > 0 ? ttl : windowSec };
    }
  };
}

/**
 * Check per-client quotas. Returns { allowed, retryAfter, store, storeError }.
 * A store error does NOT block the request (deterministic answers stay up);
 * it sets storeError so the caller refuses to spend model tokens.
 */
export async function checkClient(store, clientKey, rules = RULES) {
  try {
    const m = await store.incr(`rl:m:${clientKey}`, rules.perMinute.windowSec);
    if (m.count > rules.perMinute.limit) return { allowed: false, retryAfter: m.ttlSec, store: store.kind };
    const d = await store.incr(`rl:d:${clientKey}`, rules.perDay.windowSec);
    if (d.count > rules.perDay.limit) return { allowed: false, retryAfter: d.ttlSec, store: store.kind };
    return { allowed: true, store: store.kind };
  } catch {
    return { allowed: true, store: store.kind, storeError: true };
  }
}

/** Consume one unit of the global daily AI budget. false = do not call the model. */
export async function consumeAiBudget(store, rules = RULES) {
  try {
    const g = await store.incr('rl:ai:global', rules.aiPerDayGlobal.windowSec);
    return g.count <= rules.aiPerDayGlobal.limit;
  } catch {
    return false;
  }
}

/** Privacy-preserving client key: salted SHA-256 of the IP, truncated. */
export async function clientKeyFromRequest(headers, salt = process.env.RATE_LIMIT_SALT || 'psv-portfolio') {
  const ip = String(headers['x-real-ip'] || headers['x-vercel-forwarded-for'] || headers['x-forwarded-for'] || 'unknown')
    .split(',')[0].trim().slice(0, 64);
  const bytes = new TextEncoder().encode(`${salt}:${ip}`);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest).slice(0, 12), (b) => b.toString(16).padStart(2, '0')).join('');
}
