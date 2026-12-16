// Test helpers: a fake Vercel req/res pair and canned Groq responses.
import { GROQ_URL } from '../lib/agent/llm.js';

export function fakeReq({ method = 'POST', body, headers = {}, ip = '203.0.113.7' } = {}) {
  const raw = body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body);
  return {
    method,
    headers: { 'content-type': 'application/json', host: 'www.vasutech.online', origin: 'https://www.vasutech.online', 'x-real-ip': ip, ...(raw ? { 'content-length': String(Buffer.byteLength(raw)) } : {}), ...headers },
    get body() {
      if (raw === undefined) return undefined;
      try { return JSON.parse(raw); } catch { throw new Error('Invalid JSON'); }
    }
  };
}

export function fakeRes() {
  const res = { statusCode: 200, headers: {}, body: undefined };
  res.status = (c) => { res.statusCode = c; return res; };
  res.setHeader = (k, v) => { res.headers[k.toLowerCase()] = v; };
  res.getHeader = (k) => res.headers[k.toLowerCase()];
  res.json = (b) => { res.body = b; return res; };
  res.send = (b) => { res.body = typeof b === 'string' ? JSON.parse(b) : b; return res; };
  res.end = (b) => { if (b !== undefined && res.body === undefined) { try { res.body = JSON.parse(b); } catch { res.body = b; } } return res; };
  return res;
}

export async function call(handler, opts) {
  const res = fakeRes();
  await handler(fakeReq(opts), res);
  return res;
}

export const ask = (q) => ({ messages: [{ role: 'user', content: q }] });

export const json = (status, body, headers = {}) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', ...headers } });

/**
 * Scripted model: `turns` is a list of functions (body) => Response | Promise,
 * consumed one per Groq call. Records every request body for inspection.
 */
export function scriptedFetch(turns, { github } = {}) {
  const calls = [];
  const f = async (url, init = {}) => {
    const u = String(url);
    if (u === GROQ_URL) {
      const body = JSON.parse(init.body);
      calls.push(body);
      const turn = turns[Math.min(calls.length - 1, turns.length - 1)];
      return turn(body, init);
    }
    if (u.startsWith('https://api.github.com/')) {
      if (!github) throw new TypeError('fetch failed');
      return github(u, init);
    }
    throw new Error(`unexpected fetch ${u}`);
  };
  f.calls = calls;
  return f;
}

export const toolCall = (name, args, id = `c_${name}`) => ({ id, type: 'function', function: { name, arguments: typeof args === 'string' ? args : JSON.stringify(args) } });
export const modelTools = (...calls) => () => json(200, { choices: [{ message: { role: 'assistant', content: null, tool_calls: calls } }] });
export const modelSays = (content) => () => json(200, { choices: [{ message: { role: 'assistant', content } }] });
