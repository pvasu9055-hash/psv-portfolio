// Local preview server that mirrors the Vercel deployment:
// static files + /api/chat + the headers from vercel.json (including CSP).
//   npm run dev                       → http://localhost:4317
//   GROQ_API_KEY=… npm run dev        → real model
//   MOCK_GROQ=ok|timeout|429|500|ungrounded npm run dev → scripted model (no quota used)
//   MOCK_GITHUB=fail                  → GitHub API unreachable
import http from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHandler } from '../api/chat.js';
import { mockFetch } from './mock-groq.mjs';

const ROOT = process.env.SITE_ROOT ? path.resolve(process.env.SITE_ROOT) : path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const APP_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PORT = Number(process.env.PORT || 4317);
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.woff2': 'font/woff2', '.pdf': 'application/pdf', '.xml': 'application/xml', '.txt': 'text/plain; charset=utf-8' };
const BLOCKED = /^\/(node_modules|tests|scripts|docs|\.git|\.vercel|qa-artifacts)(\/|$)|\/\.[^/]/;

const vercel = JSON.parse(readFileSync(path.join(APP_ROOT, 'vercel.json'), 'utf8'));
function headersFor(urlPath) {
  const out = {};
  for (const rule of vercel.headers || []) {
    const re = new RegExp(`^${rule.source.replace(/\(\.\*\)/g, '.*')}$`);
    if (re.test(urlPath)) for (const h of rule.headers) out[h.key] = h.value;
  }
  if (process.env.NO_CSP) delete out['Content-Security-Policy'];
  // localhost is plain http: don't upgrade.
  if (out['Content-Security-Policy']) out['Content-Security-Policy'] = out['Content-Security-Policy'].replace('; upgrade-insecure-requests', '');
  return out;
}

const env = { ...process.env };
if (process.env.MOCK_GROQ && !env.GROQ_API_KEY) env.GROQ_API_KEY = 'mock-key';
const fetchImpl = process.env.MOCK_GROQ || process.env.MOCK_GITHUB ? mockFetch(process.env.MOCK_GROQ, process.env.MOCK_GITHUB) : globalThis.fetch;
const chat = createHandler({ env, fetchImpl });

function vercelRes(res) {
  res.status = (code) => { res.statusCode = code; return res; };
  return res;
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  const p = decodeURIComponent(url.pathname);
  for (const [k, v] of Object.entries(headersFor(p))) res.setHeader(k, v);

  if (p === '/api/chat') {
    const chunks = [];
    let size = 0;
    for await (const c of req) { size += c.length; if (size > 1_000_000) break; chunks.push(c); }
    const raw = Buffer.concat(chunks).toString('utf8');
    let parsed; let parseError = false;
    if (String(req.headers['content-type'] || '').startsWith('application/json') && raw) {
      try { parsed = JSON.parse(raw); } catch { parseError = true; }
    }
    Object.defineProperty(req, 'body', { get() { if (parseError) throw new Error('Invalid JSON'); return parsed ?? raw; } });
    return chat(req, vercelRes(res));
  }
  if (p.startsWith('/api/')) { res.statusCode = 404; return res.end('Not found'); }
  if (BLOCKED.test(p)) { res.statusCode = 404; return res.end('Not found'); }

  let file = path.join(ROOT, p === '/' ? 'index.html' : p);
  if (!file.startsWith(ROOT)) { res.statusCode = 403; return res.end(); }
  try {
    const s = await stat(file);
    if (s.isDirectory()) file = path.join(file, 'index.html');
    const body = await readFile(file);
    res.setHeader('Content-Type', TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream');
    res.end(body);
  } catch {
    res.statusCode = 404;
    res.end('Not found');
  }
});

server.listen(PORT, () => console.log(`Preview on http://localhost:${PORT}  (AI: ${env.GROQ_API_KEY ? (process.env.MOCK_GROQ ? `mock:${process.env.MOCK_GROQ}` : 'Groq') : 'not configured → deterministic answers only'})`));
