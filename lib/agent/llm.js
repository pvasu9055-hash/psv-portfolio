// Groq chat-completions client with bounded time and controlled retries.
// Never throws: returns { ok:true, data } or { ok:false, kind, status }.

export const GROQ_URL = 'https://api.groq.com/openai/v1/chat/completions';
export const DEFAULT_MODEL = 'openai/gpt-oss-20b';

export async function callModel({ messages, tools, apiKey, model = DEFAULT_MODEL, deadline, fetchImpl = globalThis.fetch, now = Date.now, maxTokens = 700 }) {
  if (!apiKey) return { ok: false, kind: 'config' };
  for (let attempt = 0; attempt < 2; attempt++) {
    const remaining = deadline - now();
    if (remaining < 1500) return { ok: false, kind: 'timeout' };
    let res;
    try {
      res = await fetchImpl(GROQ_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
        body: JSON.stringify({ model, messages, tools, tool_choice: 'auto', max_tokens: maxTokens, temperature: 0.2 }),
        signal: AbortSignal.timeout(Math.min(remaining - 500, 15000))
      });
    } catch (err) {
      return { ok: false, kind: err?.name === 'TimeoutError' || err?.name === 'AbortError' ? 'timeout' : 'network' };
    }
    if (res.ok) {
      try {
        return { ok: true, data: await res.json() };
      } catch {
        return { ok: false, kind: 'bad_response', status: res.status };
      }
    }
    const retryable = res.status === 429 || res.status >= 500;
    const retryAfter = Number(res.headers?.get?.('retry-after'));
    const waitMs = Number.isFinite(retryAfter) ? retryAfter * 1000 : 800;
    // One retry, only if the wait is short and the deadline allows it.
    if (attempt === 0 && retryable && waitMs <= 2000 && deadline - now() > waitMs + 4000) {
      await new Promise((r) => setTimeout(r, waitMs));
      continue;
    }
    return { ok: false, kind: res.status === 429 ? 'rate_limited' : 'upstream', status: res.status };
  }
  return { ok: false, kind: 'upstream' };
}
