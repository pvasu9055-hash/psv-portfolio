// POST /api/chat — public, untrusted, internet-facing.
// Thin HTTP layer: origin check → rate limit → validation → orchestrator.
import { validateChatRequest } from '../lib/agent/validate.js';
import { storeFromEnv, checkClient, consumeAiBudget, clientKeyFromRequest } from '../lib/agent/ratelimit.js';
import { runChat } from '../lib/agent/orchestrator.js';
import { fallbackAnswer } from '../lib/router.js';
import { historyKey, signReply, trustedHistory } from '../lib/agent/history.js';

function send(res, status, body, extraHeaders = {}) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  for (const [k, v] of Object.entries(extraHeaders)) res.setHeader(k, v);
  res.status(status).end(JSON.stringify(body));
}

function sameOrigin(headers) {
  const origin = headers.origin;
  if (!origin) return true; // non-browser clients; still rate limited and validated
  try {
    return new URL(origin).host === String(headers['x-forwarded-host'] || headers.host || '');
  } catch {
    return false;
  }
}

function log(entry) {
  // Privacy: no message content, no raw IP.
  console.log(JSON.stringify({ at: new Date().toISOString(), route: 'chat', ...entry }));
}

/**
 * Dependencies are injectable for tests; production uses process.env and fetch.
 */
export function createHandler({ env = process.env, fetchImpl = globalThis.fetch, store } = {}) {
  const limiterStore = store || storeFromEnv(env, fetchImpl);
  const hKey = historyKey(env);
  const signed = (body) => (typeof body.reply === 'string' ? { ...body, sig: signReply(body.reply, hKey) } : body);
  return async function handler(req, res) {
    const started = Date.now();
    if (req.method !== 'POST') return send(res, 405, { error: 'method_not_allowed' }, { Allow: 'POST' });
    if (!sameOrigin(req.headers)) return send(res, 403, { error: 'forbidden_origin' });

    const clientKey = await clientKeyFromRequest(req.headers, env.RATE_LIMIT_SALT || 'psv-portfolio');
    const limit = await checkClient(limiterStore, clientKey);
    if (!limit.allowed) {
      log({ status: 429, client: clientKey.slice(0, 8), store: limit.store, ms: Date.now() - started });
      return send(res, 429, {
        error: 'rate_limited',
        retryAfter: limit.retryAfter,
        reply: `You've reached the question limit for now. Please try again in about ${Math.max(1, Math.ceil(limit.retryAfter / 60))} minute(s). All of the portfolio content stays available on the page.`
      }, { 'Retry-After': String(limit.retryAfter) });
    }

    let body;
    try {
      body = req.body;
    } catch {
      return send(res, 400, { error: 'invalid_json' });
    }
    const v = validateChatRequest({ method: req.method, headers: req.headers, body });
    if (!v.ok) {
      log({ status: v.status, error: v.error, client: clientKey.slice(0, 8) });
      return send(res, v.status, { error: v.error, message: v.message });
    }

    let aiAllowed = !limit.storeError;
    let denyReason = 'limiter';
    if (aiAllowed && env.GROQ_API_KEY) {
      aiAllowed = await consumeAiBudget(limiterStore);
      if (!aiAllowed) denyReason = 'quota';
    }

    try {
      const messages = trustedHistory(v.messages, hKey);
      const out = await runChat({ messages, aiAllowed, denyReason, apiKey: env.GROQ_API_KEY, model: env.GROQ_MODEL || undefined, fetchImpl });
      log({ status: out.status, client: clientKey.slice(0, 8), store: limit.store, ...out.log, ms: Date.now() - started });
      return send(res, out.status, signed(out.body));
    } catch {
      // Last line of defence: still grounded, never an error page.
      const fb = fallbackAnswer(v.messages[v.messages.length - 1].content);
      log({ status: 200, source: 'fallback', reason: 'exception', ms: Date.now() - started });
      return send(res, 200, signed({ reply: fb.reply, source: 'fallback', actions: fb.actions, refs: fb.refs, steps: [], notice: 'Something went wrong on the server, so this answer comes directly from the portfolio data.' }));
    }
  };
}

export default createHandler();
