import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { parseMarkup, parseInline } from '../lib/markup.js';
import { sanitizeActions, validateAction, MAX_ACTIONS } from '../lib/actions.js';
import { validateChatRequest, cleanText } from '../lib/agent/validate.js';
import { memoryStore, resetMemoryStore, upstashStore, checkClient, consumeAiBudget, storeFromEnv, clientKeyFromRequest } from '../lib/agent/ratelimit.js';
import { TOOLS, executeToolCall, MAX_RESULT_BYTES, resetGithubCache } from '../lib/agent/tools.js';
import { sanitizeReply, ungroundedFigures } from '../lib/agent/orchestrator.js';
import { allowedUrls, projects, resolveRoleId, hasTerm, search } from '../lib/knowledge.js';
import { json } from './helpers.mjs';

const ALLOWED = allowedUrls();
const allow = (u) => ALLOWED.has(u);
const flatText = (blocks) => JSON.stringify(blocks);

describe('markup renderer (XSS)', () => {
  const payloads = [
    '<img src=x onerror=alert(1)>',
    '<script>alert(1)</script>',
    '"><svg/onload=alert(1)>',
    '[click](javascript:alert(1))',
    '[x](data:text/html;base64,PHNjcmlwdD4=)',
    '**<b onmouseover=alert(1)>bold</b>**',
    '`<iframe src=//evil>`'
  ];
  test('payloads become text tokens; only allowlisted links survive as links', () => {
    for (const p of payloads) {
      const blocks = parseMarkup(p, allow);
      const tokens = blocks.flatMap((b) => (b.type === 'ul' ? b.items.flat() : b.lines.flat()));
      for (const t of tokens) {
        assert.ok(['text', 'strong', 'em', 'code', 'link'].includes(t.t));
        if (t.t === 'link') assert.ok(ALLOWED.has(t.href), t.href);
      }
      assert.ok(!tokens.some((t) => t.t === 'link'), p);
    }
  });
  test('allowlisted links are kept', () => {
    const repo = projects[0].links.repo;
    const toks = parseInline(`see [code](${repo})`, allow);
    assert.deepEqual(toks.at(-1), { t: 'link', text: 'code', href: repo });
  });
  test('lists and paragraphs', () => {
    const b = parseMarkup('Intro **bold**\n\n- one\n- two *em*\n\nEnd', allow);
    assert.deepEqual(b.map((x) => x.type), ['p', 'ul', 'p']);
    assert.equal(b[1].items.length, 2);
  });
  test('pathological input terminates quickly', () => {
    const t0 = Date.now();
    parseMarkup('*'.repeat(5000) + '_'.repeat(5000) + '['.repeat(3000), allow);
    assert.ok(Date.now() - t0 < 500);
  });
});

describe('action contract', () => {
  test('rejects unknown types, ids, sections and URLs', () => {
    assert.equal(validateAction({ type: 'eval', code: 'alert(1)' }), null);
    assert.equal(validateAction({ type: 'openCaseStudy', projectId: '../../etc' }), null);
    assert.equal(validateAction({ type: 'navigate', section: 'javascript:alert(1)' }), null);
    assert.equal(validateAction({ type: 'offerLink', kind: 'url', href: 'https://evil.example' }), null);
    assert.deepEqual(validateAction({ type: 'offerLink', kind: 'repo', projectId: 'docsign', href: 'https://evil.example' }), { type: 'offerLink', kind: 'repo', projectId: 'docsign' });
  });
  test('keeps order, removes duplicates, bounds the count', () => {
    const list = [
      { type: 'openCaseStudy', projectId: 'docsign', panel: 'architecture' },
      { type: 'openCaseStudy', projectId: 'docsign', panel: 'evidence' },
      { type: 'openCaseStudy', projectId: 'docsign', panel: 'architecture' },
      ...Array.from({ length: 10 }, () => ({ type: 'offerResume' })),
      ...projects.map((p) => ({ type: 'openCaseStudy', projectId: p.id }))
    ];
    const out = sanitizeActions(list);
    assert.deepEqual(out.slice(0, 3).map((a) => a.panel || a.type), ['architecture', 'evidence', 'offerResume']);
    assert.ok(out.length <= MAX_ACTIONS);
  });
});

describe('request validation', () => {
  const req = (body, headers = {}) => ({ method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body });
  test('strips control and bidi characters', () => {
    assert.equal(cleanText('a\u0000b‮c​d'), 'abcd');
  });
  test('declared oversize content-length is refused before parsing', () => {
    assert.equal(validateChatRequest(req({ messages: [{ role: 'user', content: 'hi' }] }, { 'content-length': '999999' })).status, 413);
  });
  test('prototype-pollution shaped bodies are just invalid', () => {
    const v = validateChatRequest(req('{"__proto__":{"admin":true},"messages":[{"role":"user","content":"hi"}]}'));
    assert.equal(v.ok, true);
    assert.equal({}.admin, undefined);
    assert.deepEqual(Object.keys(v.messages[0]), ['role', 'content']);
  });
  test('extra fields on messages are dropped', () => {
    const v = validateChatRequest(req({ messages: [{ role: 'user', content: 'hi', name: 'system', tool_calls: [] }] }));
    assert.deepEqual(v.messages, [{ role: 'user', content: 'hi' }]);
  });
});

describe('rate limiter', () => {
  test('memory store counts per window and resets', async () => {
    resetMemoryStore();
    let now = 0;
    const s = memoryStore(() => now);
    const rules = { perMinute: { limit: 2, windowSec: 60 }, perDay: { limit: 100, windowSec: 86400 }, aiPerDayGlobal: { limit: 1, windowSec: 86400 } };
    assert.equal((await checkClient(s, 'k', rules)).allowed, true);
    assert.equal((await checkClient(s, 'k', rules)).allowed, true);
    const third = await checkClient(s, 'k', rules);
    assert.equal(third.allowed, false);
    assert.equal(third.retryAfter, 60);
    now += 61_000;
    assert.equal((await checkClient(s, 'k', rules)).allowed, true);
    assert.equal(await consumeAiBudget(s, rules), true);
    assert.equal(await consumeAiBudget(s, rules), false);
  });

  test('Upstash store sends one pipeline (INCR, EXPIRE NX, TTL) with the bearer token', async () => {
    const seen = [];
    const f = async (url, init) => {
      seen.push({ url, init });
      return json(200, [{ result: 3 }, { result: 0 }, { result: 42 }]);
    };
    const s = upstashStore('https://example-redis.upstash.io/', 'tok', f);
    const r = await s.incr('rl:m:abc', 60);
    assert.deepEqual(r, { count: 3, ttlSec: 42 });
    assert.equal(seen[0].url, 'https://example-redis.upstash.io/pipeline');
    assert.equal(seen[0].init.headers.Authorization, 'Bearer tok');
    assert.deepEqual(JSON.parse(seen[0].init.body), [['INCR', 'rl:m:abc'], ['EXPIRE', 'rl:m:abc', '60', 'NX'], ['TTL', 'rl:m:abc']]);
  });

  test('store failure: requests continue, AI budget is refused (fail closed)', async () => {
    for (const f of [async () => json(500, {}), async () => { throw new TypeError('fetch failed'); }, async () => json(200, { nonsense: true })]) {
      const s = upstashStore('https://x.upstash.io', 't', f);
      const c = await checkClient(s, 'k');
      assert.equal(c.allowed, true);
      assert.equal(c.storeError, true);
      assert.equal(await consumeAiBudget(s), false);
    }
  });

  test('env selection: Upstash or Vercel KV names, else memory', () => {
    assert.equal(storeFromEnv({}).kind, 'memory');
    assert.equal(storeFromEnv({ UPSTASH_REDIS_REST_URL: 'https://a', UPSTASH_REDIS_REST_TOKEN: 't' }).kind, 'redis');
    assert.equal(storeFromEnv({ KV_REST_API_URL: 'https://a', KV_REST_API_TOKEN: 't' }).kind, 'redis');
    assert.equal(storeFromEnv({ KV_REST_API_URL: 'https://a' }).kind, 'memory');
  });

  test('client key is a salted hash, not the IP', async () => {
    const a = await clientKeyFromRequest({ 'x-forwarded-for': '203.0.113.5, 10.0.0.1' }, 's1');
    const b = await clientKeyFromRequest({ 'x-forwarded-for': '203.0.113.5' }, 's1');
    const c = await clientKeyFromRequest({ 'x-forwarded-for': '203.0.113.5' }, 's2');
    assert.equal(a, b);
    assert.notEqual(a, c);
    assert.doesNotMatch(a, /203/);
  });
});

describe('tool registry', () => {
  const call = (name, args) => executeToolCall({ id: 'x', function: { name, arguments: JSON.stringify(args) } }, { fetchImpl: async () => { throw new Error('offline'); } });

  test('every data tool returns valid JSON within the size bound for every valid input', async () => {
    resetGithubCache();
    const inputs = {
      get_profile: [{}],
      get_internship: [{}],
      list_projects: [{}],
      get_project: projects.flatMap((p) => [{ project_id: p.id }, { project_id: p.id, fields: ['overview', 'architecture', 'evidence', 'security', 'testing', 'limitations', 'lessons', 'discuss'] }]),
      find_projects_for_role: ['backend', 'fullstack', 'ai', 'java'].map((role) => ({ role })),
      lookup_technology: [{ name: 'java' }, { name: 'Node.js' }, { name: 'kubernetes' }, { name: 'x'.repeat(60) }],
      compare_projects: [{ project_a: 'docsign', project_b: 'civilianshield' }, { project_a: 'aicode', project_b: 'skillgap' }],
      get_certifications: [{}],
      search_portfolio: [{ query: 'payment webhooks' }, { query: '<script>' }],
      get_github_repositories: [{}]
    };
    for (const [name, list] of Object.entries(inputs)) {
      assert.ok(TOOLS[name], name);
      for (const args of list) {
        const r = await call(name, args);
        assert.ok(r.content.length <= MAX_RESULT_BYTES, `${name} ${r.content.length}`);
        const parsed = JSON.parse(r.content);
        assert.notEqual(parsed.error, 'result_too_large', `${name} ${JSON.stringify(args)}`);
        if (name !== 'get_github_repositories' && name !== 'lookup_technology') assert.equal(r.ok, true, `${name} ${JSON.stringify(args)} → ${r.content}`);
      }
    }
  });

  test('every tool with parameters rejects unexpected arguments', async () => {
    for (const name of Object.keys(TOOLS)) {
      const r = await call(name, { definitely_not_a_param: 1 });
      assert.equal(JSON.parse(r.content).error, 'invalid_arguments', name);
    }
  });
});

describe('reply sanitising and grounding', () => {
  test('HTML removed, foreign URLs removed, allowed URLs kept', () => {
    const repo = projects[1].links.repo;
    const s = sanitizeReply(`<b>hi</b> <script>x</script> https://evil.example/a and ${repo}.`);
    assert.doesNotMatch(s, /<|evil/);
    assert.ok(s.includes(repo));
  });
  test('figures not present in grounding are flagged', () => {
    assert.deepEqual(ungroundedFigures('It has 5,000 users and 99% uptime', 'nothing here'), ['5,000 users', '99%']);
    assert.deepEqual(ungroundedFigures('CGPA 7.25', 'cgpa 7.25/10'), []);
  });
});

describe('knowledge helpers', () => {
  test('term matching respects word boundaries (the Java/JavaScript bug does not repeat here)', () => {
    assert.equal(hasTerm('i know javascript', 'java'), false);
    assert.equal(hasTerm('java and spring', 'java'), true);
    assert.equal(hasTerm('c++ and c#', 'c++'), true);
    assert.notEqual(resolveRoleId('javascript developer'), 'java');
  });
  test('search finds projects, skills and sections', () => {
    const r = search('pgvector');
    assert.ok(r.some((x) => x.type === 'skill'));
    assert.ok(search('docsign').some((x) => x.type === 'project' && x.id === 'docsign'));
  });
});

describe('employment-claim gate', async () => {
  const { unsupportedEmployment } = await import('../lib/agent/orchestrator.js');
  test('flags claimed employers other than PACPL', () => {
    assert.equal(unsupportedEmployment('Vasu worked at Google for two years.').length, 1);
    assert.equal(unsupportedEmployment('He was a senior engineer at Microsoft.').length, 1);
    assert.equal(unsupportedEmployment('He is employed by Infosys.').length, 1);
  });
  test('allows the real role and non-employment wording', () => {
    assert.deepEqual(unsupportedEmployment('He works at PACPL as an AI Automation Intern.'), []);
    assert.deepEqual(unsupportedEmployment('He works at PPS Anantams Corporation Pvt Ltd.'), []);
    assert.deepEqual(unsupportedEmployment('He completed the Deloitte job simulation on Forage.'), []);
    assert.deepEqual(unsupportedEmployment('He worked with React and worked on DocSign.'), []);
  });
});
