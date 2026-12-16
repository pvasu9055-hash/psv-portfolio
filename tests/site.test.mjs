import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { projects, certifications, SITE } from '../data/portfolio.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const html = readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const vercel = JSON.parse(readFileSync(path.join(ROOT, 'vercel.json'), 'utf8'));
const text = html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

describe('generated output', () => {
  test('index.html, sitemap.xml and robots.txt match the data (no drift)', () => {
    execFileSync(process.execPath, [path.join(ROOT, 'scripts/generate.mjs'), '--check'], { stdio: 'pipe' });
  });
});

describe('CSP compatibility', () => {
  test('no inline scripts, event handlers, style attributes or javascript: URLs', () => {
    const scripts = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)];
    for (const [, attrs, body] of scripts) {
      if (/type="application\/ld\+json"/.test(attrs)) continue; // data, not executed
      assert.match(attrs, /\bsrc="/, `inline script: ${attrs}`);
      assert.equal(body.trim(), '');
    }
    assert.doesNotMatch(html, /\son[a-z]+\s*=/i);
    assert.doesNotMatch(html, /\sstyle\s*=/i);
    assert.doesNotMatch(html, /javascript:/i);
  });
  test('vercel.json sends a strict CSP and security headers on every path', () => {
    const all = vercel.headers.find((h) => h.source === '/(.*)').headers;
    const get = (k) => all.find((h) => h.key === k)?.value;
    const csp = get('Content-Security-Policy');
    assert.match(csp, /default-src 'self'/);
    assert.match(csp, /script-src 'self'(;|$)/);
    assert.doesNotMatch(csp, /unsafe-inline|unsafe-eval|\*/);
    assert.match(csp, /frame-ancestors 'none'/);
    assert.equal(get('X-Content-Type-Options'), 'nosniff');
    assert.ok(get('Referrer-Policy'));
    assert.ok(get('Permissions-Policy'));
  });
  test('vasutech.online is canonical; no host redirect in code (Vercel domain settings own it, so no redirect loop)', () => {
    assert.ok(!(vercel.redirects || []).some((x) => (x.has || []).some((h) => h.type === 'host')));
    assert.match(html, /<link rel="canonical" href="https:\/\/vasutech\.online\/">/);
    assert.doesNotMatch(html, /www\.vasutech\.online/);
  });
});

describe('content honesty and privacy', () => {
  test('no phone number, date of birth, or placeholder LinkedIn', () => {
    assert.doesNotMatch(html, /tel:|\+91|\b\d{5}\s?\d{5}\b/);
    assert.doesNotMatch(html, /linkedin\.com/i);
    assert.doesNotMatch(text, /born on|date of birth|\bDOB\b/i);
  });
  test('only the approved contact channels appear', () => {
    const mails = new Set([...html.matchAll(/mailto:([^"?]+)/g)].map((m) => m[1]));
    assert.deepEqual([...mails], ['pvasu9055@gmail.com']);
    assert.match(html, /https:\/\/github\.com\/pvasu9055-hash"/);
  });
  test('claims removed in the audit do not come back', () => {
    for (const re of [/50%/, /100\+ commits/i, /50\+ concurrent/i, /serving real users/i, /under 3 seconds/i, /AI threat detection/i, /\b\d{2}%\s*(?:proficien|skill)/i, /freelanc/i, /SmartERP/i, /bug bounty/i]) {
      assert.doesNotMatch(text, re, String(re));
    }
  });
  test('internship is never described as production work', () => {
    const section = html.slice(html.indexOf('id="internship"'), html.indexOf('id="work"'));
    assert.match(section, /AI Automation Intern/);
    assert.match(section, /PPS Anantams Corporation Pvt Ltd/);
    assert.doesNotMatch(section.replace(/<[^>]+>/g, ' '), /\b(?:deployed|in production|live system|shipped to customers)\b/i);
  });
  test('job simulations are labelled as such and certificate IDs are preserved', () => {
    for (const c of certifications) if (c.credentialId) assert.ok(html.includes(c.credentialId), c.credentialId);
    assert.match(text, /HackerRank/);
    const rows = [...html.matchAll(/<tr>[\s\S]*?<\/tr>/g)].map((m) => m[0]).filter((r) => /Deloitte|JPMorgan/.test(r));
    assert.equal(rows.length, 2);
    for (const r of rows) assert.match(r, /Virtual job simulation, not employment/, r);
    for (const m of text.matchAll(/(?:worked|interned|employed) (?:at|for) (?:Deloitte|JPMorgan)/gi)) assert.fail(m[0]);
  });
  test('generated imagery is labelled as an illustration', () => {
    assert.match(text, /Illustration, not a photograph/);
  });
});

describe('links and assets', () => {
  test('résumé link points at the existing PDF and offers a download name', () => {
    const file = decodeURIComponent(SITE.resume.href);
    assert.ok(existsSync(path.join(ROOT, file)), file);
    assert.match(html, new RegExp(`href="${SITE.resume.href.replace(/[()]/g, '\\$&')}"[^>]*download="${SITE.resume.downloadName}"`));
  });
  test('every local src/href in the page exists', () => {
    const refs = [...html.matchAll(/\s(?:src|href|srcset)="([^"#][^"]*)"/g)].flatMap((m) => m[1].split(',').map((s) => s.trim().split(/\s+/)[0]));
    const local = refs.filter((u) => u && !/^(?:https?:|mailto:|data:)/.test(u));
    assert.ok(local.length > 10);
    for (const u of local) assert.ok(existsSync(path.join(ROOT, decodeURIComponent(u.replace(/^\//, '')))), u);
  });
  test('every project links to its repository and has an image with real dimensions', () => {
    for (const p of projects) {
      assert.ok(html.includes(`href="${p.links.repo}"`), p.id);
      for (const [src] of p.image.variants) assert.ok(statSync(path.join(ROOT, src)).size > 1000, src);
    }
  });
  test('every in-page anchor has a target', () => {
    const ids = new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));
    for (const [, id] of html.matchAll(/href="#([^"]+)"/g)) assert.ok(ids.has(id), `#${id}`);
  });
  test('one h1, and heading levels never skip', () => {
    const levels = [...html.matchAll(/<h([1-6])\b/g)].map((m) => Number(m[1]));
    assert.equal(levels.filter((l) => l === 1).length, 1);
    for (let i = 1; i < levels.length; i++) assert.ok(levels[i] <= levels[i - 1] + 1, `h${levels[i - 1]} → h${levels[i]} at #${i}`);
  });
  test('every image has alt text and explicit dimensions', () => {
    for (const [tag] of html.matchAll(/<img\b[^>]*>/g)) {
      assert.match(tag, /\salt="/, tag);
      assert.match(tag, /\swidth="\d+"/, tag);
      assert.match(tag, /\sheight="\d+"/, tag);
    }
  });
});

describe('cartoon artwork (V3)', () => {
  const heads = [...html.matchAll(/<g class="ag-head">[\s\S]*?<path class="ag-curl"[^>]*\/>\s*<\/g>/g)].map((m) => m[0]);
  test('the character is drawn from one definition: every appearance has an identical face', () => {
    assert.ok(heads.length >= 7, `expected the character in at least 7 places, found ${heads.length}`);
    for (const h of heads) assert.equal(h, heads[0]);
  });
  test('every illustrated scene is named for assistive technology, and decorative art is hidden', () => {
    for (const [tag] of html.matchAll(/<svg\b[^>]*>/g)) {
      if (/role="(?:img|group|button)"/.test(tag)) {
        const m = /aria-labelledby="([^"]+)"|aria-label="[^"]+"/.exec(tag);
        assert.ok(m, `role=img without a name: ${tag.slice(0, 120)}`);
        if (m[1]) assert.match(html, new RegExp(`<(?:title|desc) id="${m[1]}">[^<]{20,}`), m[1]);
      } else {
        assert.match(tag, /aria-hidden="true"|class="vasu |class="scene__bg/, `unlabelled svg: ${tag.slice(0, 120)}`);
      }
    }
  });
  test('the cartoon is labelled as an illustration wherever it stands in for the person', () => {
    assert.match(text, /The workshop\. Illustration: cartoon Vasu/);
    assert.match(text, /Illustration, not a photograph: the cartoon Vasu/);
  });
  test('recruiter mode and the iris transition are in the markup; artwork needs no network request', () => {
    assert.match(html, /data-mode-bar/);
    assert.ok((html.match(/data-mode-toggle/g) || []).length >= 2);
    assert.match(html, /class="iris"/);
    assert.doesNotMatch(html, /<image\b|xlink:href="http|href="http[^"]*\.(?:svg|png|json|lottie)"/i);
  });
  test('ids inside inline SVG are unique', () => {
    const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
    const dup = ids.filter((id, i) => ids.indexOf(id) !== i);
    assert.deepEqual(dup, []);
  });
});
