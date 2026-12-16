# Portfolio v2 — engineering notes

Branch `portfolio-v2`. Baseline tag `v1-baseline` (= `4e000fb`, identical to `master` and production at the start of this work).

## Running it

```bash
npm install                       # playwright-core only (dev); the site itself has no runtime deps
npm run dev                       # http://localhost:4317, deterministic answers only
GROQ_API_KEY=… npm run dev        # real model
MOCK_GROQ=ok npm run dev          # scripted model: ok | timeout | 429 | 500 | ungrounded | html | unknown-tool | bad-json
npm run generate                  # rebuild index.html, sitemap.xml, robots.txt from data/
npm test                          # 69 node:test tests (no network)
npm run qa                        # 42 real-Chrome checks; screenshots in qa-artifacts/
node scripts/perf.mjs <url>       # throttled lab measurement (mobile, 4x CPU, ~1.6 Mbps, 150 ms RTT)
```

The local server applies the same headers as `vercel.json`, including the CSP, so CSP mistakes surface locally.

## Architecture

### Before (v1)

```
index.html (90 KB: inline CSS + inline JS + duplicated project data)
  └─ fetch /api/chat ─► api/chat.js ─► Groq (tools from api/tools.js, data in api/portfolioData.js)
                          │ client messages spread straight after the system prompt
                          │ tool JSON sliced at 800 chars; retries sleep up to 20 s
                          └─ reply inserted with innerHTML; actions via setTimeout(i*250), each modal overwrote the last
```

### After (v2)

```
data/portfolio.js  ← single source of truth (facts, evidence levels, stages, projects, architecture nodes)
   ├─ scripts/generate.mjs  → index.html (all content pre-rendered; works without JS or AI), sitemap.xml, robots.txt
   ├─ lib/knowledge.js      → typed views + search (isomorphic: server and browser import the same module)
   ├─ lib/router.js         → deterministic intent router; answers exact questions; also the grounded fallback
   └─ lib/actions.js        → UI-action contract (allowlisted data, never URLs or code)

Browser                                        Vercel function  POST /api/chat
 theme-init.js (sync, head)                     api/chat.js
   theme · .js class · menu toggle                origin check → rate limit → validate → history HMAC check
 app.js (module) – isolated features              └─ lib/agent/orchestrator.js
   diagrams · skills · recruiter · copy               1. router (confident? answer, no model call)
   lab.js (lazy on scroll)                            2. AI allowed? (key, limiter, global budget) else fallback
   assistant.js (lazy on first use)                   3. tool loop: ≤4 rounds, ≤8 calls, 22 s deadline
     live search from lib/knowledge.js                   lib/agent/tools.js (typed, validated args, ≤8 KB JSON)
     safe renderer lib/markup.js (DOM only)              lib/agent/llm.js (timeout, one short retry)
     actions run in order, each verified              4. output gates: HTML strip, URL allowlist,
     local fallback via lib/router.js                    ungrounded figures, undocumented tech,
                                                         employment claims → grounded fallback
                                                   rate limit: lib/agent/ratelimit.js (Upstash REST / memory)
```

Why no framework: the site is one document with a few islands of interaction. Pre-rendering from a data module gives SEO, no-JS behaviour and zero runtime dependencies. A framework would add a build step, hydration cost and maintenance without a user-visible benefit.

## Audit of the 17 findings

| # | Finding | Classification | Root cause → correction |
|---|---|---|---|
| 1 | innerHTML with untrusted content | **Confirmed defect** (XSS) | `addMsg`/`appendModalSection` built HTML from model text. → `lib/markup.js` parses a small markdown subset into tokens; `assistant.js` builds DOM with `textContent`; links only if allowlisted. Browser test injects `<img onerror>` and `javascript:` links: nothing executes. |
| 2 | No distributed rate limiting | **Confirmed defect** | In-memory map per serverless instance. → Upstash Redis REST pipeline (INCR, EXPIRE NX, TTL), per-client 8/min and 80/day on a salted IP hash, plus a global 1,200/day AI budget. **Production status: not configured, not verified against a real Redis**; see "Required configuration". |
| 3 | No request-size/history limits | **Confirmed defect** | → 16 KB body, ≤12 messages, 1,000 chars per user turn, 4,000 per assistant turn, 8 turns of context; control and bidi characters stripped. |
| 4 | Tool output truncated at 800 chars | **Confirmed defect** | `JSON.stringify(...).slice(0, 800)`. → Tools return projections the model asks for (`fields`); results over 8 KB are replaced by a structured `result_too_large` error, never cut. |
| 5 | Malformed JSON to the model | **Confirmed defect** (consequence of 4) | → Every tool result is serialised whole; a test asserts every tool returns parseable JSON ≤ 8 KB for every valid input. |
| 6 | Client roles not validated | **Confirmed defect** | Client messages were spread after the system prompt, so a `system` turn could be injected. → Only `user`/`assistant` accepted; extra fields dropped; last turn must be `user`; assistant turns must carry a valid server HMAC or are dropped (added during self-review). |
| 7 | Outdated academic identity in prompt | **Confirmed defect** | Prompt said "final-year B.Tech CSE student". → Prompt states only the PACPL role; everything else must come from tools. Academic years are not used as identity. |
| 8 | Unsupported technology claims | **Confirmed defect** | Model answered from its own knowledge. → Technology lookups are deterministic from the registry; AI replies naming undocumented technologies fall back. |
| 9 | Ungrounded AI fallback | **Confirmed defect** | `plainFallback` re-asked the model without tools. → Fallback is the deterministic router, the same code the browser runs offline. |
| 10 | Actions overwrite architecture/evidence | **Confirmed defect** | Both actions rewrote one modal body; timed dispatch. → Panels are independent `<details>`; actions run sequentially, each verified, with a visible ✓/✗ log. Browser test: overview, architecture and evidence all remain open. |
| 11 | Data duplicated front/back | **Confirmed defect** | Two hand-maintained copies. → `data/portfolio.js` feeds the page, the API and the browser; `npm test` fails if `index.html` drifts from the data. |
| 12 | LinkedIn → generic homepage | **Confirmed defect** | Placeholder `https://linkedin.com/`. → Hidden (`linkedin: null`) until a real profile URL exists. Test asserts no LinkedIn link. |
| 13 | Skill percentages without evidence | **Design limitation** | → Removed. Three evidence levels (used in public code / researching at PACPL / listed on résumé); each chip opens the projects behind it. |
| 14 | Startup animation delays content | **Confirmed defect** | 6.2 s intro overlay. → Removed; content is in the first HTML response. |
| 15 | Timeout and quota risks | **Confirmed defect** | Retries slept up to 20 s, no overall deadline. → 22 s deadline, ≤15 s per call, one retry only if Retry-After ≤ 2 s, `maxDuration` 30 s; deterministic answers need no model at all. |
| 16 | Unverified claims | **Confirmed defect** | Freelance "50% faster deployments", "100+ commits", "50+ concurrent sessions", "serving real users", "<3 s", "AI threat detection", fake 78% match score. → Removed from the site; a test fails if they return. Each case study separates "verified in code" from "not verifiable in code". **The résumé PDF still contains some of these** (see limitations). |
| 17 | Mobile/a11y problems | **Confirmed defect** (partly) | Custom cursor, particle canvas, 50 ms age clock, phone number in a terminal widget. → Removed. Verified at 360–1920 px in both themes; ≥12 px labels, 44 px targets, skip link, visible focus on all 88 tab stops, reduced motion respected. |

## Security model

* **Inputs**: strict JSON schema in `lib/agent/validate.js`; same-origin check for browser requests; rate limiting before any work.
* **Model context**: the system prompt carries no facts except the role. Tool results and GitHub data are labelled as untrusted data. GitHub free-text descriptions are not passed to the model at all, and only `pvasu9055-hash` repository URLs are kept.
* **Tools**: closed registry, `additionalProperties: false`, enums for ids; unknown tools and bad arguments become structured errors; ≤8 calls, ≤4 rounds.
* **Outputs**: HTML stripped; links outside the knowledge-base allowlist removed; replies with figures absent from the grounding text, undocumented technologies, or employment claims beyond PACPL are replaced by the deterministic answer.
* **UI actions**: four allowlisted types with ids, validated on the server and again in the browser; links are resolved by the browser from its own data.
* **History**: assistant turns are HMAC-signed by the server; forged or unsigned ones are dropped.
* **Headers**: strict CSP (`script-src 'self'`, no inline script or style, `frame-ancestors 'none'`), nosniff, Referrer-Policy, Permissions-Policy, X-Frame-Options, COOP. The page has no inline scripts, handlers or style attributes (tested).
* **Privacy**: logs contain no message text and no raw IP; the limiter key is a salted, truncated SHA-256.

## Performance (lab, measured locally)

Mobile emulation 390×844 @2x, 4× CPU slowdown, ~1.6 Mbps / 150 ms RTT, cache disabled, median of 5 runs, local server (no compression, no CDN). Script: `scripts/perf.mjs`.

| Metric | v1 baseline | v2 |
|---|---|---|
| First Contentful Paint | 3,104 ms | 2,180 ms |
| Largest Contentful Paint | 3,104 ms¹ | 2,360 ms |
| Cumulative Layout Shift | 0 | 0 (was 0.331 before the self-review fix) |
| Total Blocking Time | 882 ms (1,633 ms in a 3-run sample) | 25 ms |
| Requests (initial) | 8 | 11 |
| Transfer (uncompressed, local) | 309 KB | 359 KB |
| Initial payload, Brotli-estimated | ~135 KB | ~201 KB |

¹ v1's LCP element is the intro overlay text; its real content stayed hidden behind the 6.2 s intro, so v1's time to usable content is much worse than its LCP figure.

The larger payload is almost entirely the self-hosted fonts (140 KB: Newsreader roman and italic, IBM Plex Sans, IBM Plex Mono). That is a deliberate trade-off for the typographic identity. The fonts are cached as immutable, and `font-display: swap` keeps text visible meanwhile. Not measured: real-user field data, CDN/Brotli behaviour on Vercel, and AI response latency against the real Groq API (all AI tests use a mocked model).

## Required production configuration

| Variable | Needed for | If missing |
|---|---|---|
| `GROQ_API_KEY` | AI answers | Deterministic answers and the grounded fallback only, with a notice |
| `UPSTASH_REDIS_REST_URL` + `UPSTASH_REDIS_REST_TOKEN` (or `KV_REST_API_URL` + `KV_REST_API_TOKEN` from the Vercel Marketplace integration) | Distributed rate limiting and the global AI budget | Per-instance memory limits only: **best-effort, not a real global limit** |
| `RATE_LIMIT_SALT` | Salting the client hash | A fixed default salt |
| `CHAT_HISTORY_KEY` | Signing assistant turns across instances | Falls back to `RATE_LIMIT_SALT`; if neither is set, uses a per-instance random key, and follow-ups may lose context across instances |
| `GROQ_MODEL` (optional) | Model override | `openai/gpt-oss-20b` |

The Upstash integration is implemented and unit-tested against a mocked REST API, including failure handling (fail closed for AI). It has **not** been exercised against a real Redis instance, so this document does not claim it works in production.

## Known limitations

* The résumé PDF (`resume (1).pdf`) predates the internship. It still contains the freelance entry, the "50%" claim and a phone number. It needs a new export by the owner; the site says the page is the current source.
* The Skill Gap Analyzer's live API source is not public, so its AI features are listed under "not verifiable in code".
* The CivilianShield live demo on Render's free tier can take tens of seconds to wake; the case study says so.
* Journal: the infrastructure exists (`data/journal.js`), but the section stays hidden until a real article is published.
* LinkedIn stays hidden until a real profile URL is supplied.
* The AI output gates are heuristics (figures, technology names, employment phrasing). They reduce, but cannot eliminate, the chance of a misleading sentence; exact questions never reach the model.
