// Real-browser QA (installed Chrome via playwright-core).
//   npm run qa            → starts a local preview with a mocked model, runs
//                           every check, writes screenshots to qa-artifacts/
// Exit code 1 if any check fails. Nothing here touches production.
import { chromium } from 'playwright-core';
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PORT = Number(process.env.QA_PORT || 4327);
const BASE = `http://localhost:${PORT}/`;
const OUT = path.join(ROOT, 'qa-artifacts');
const WIDTHS = [360, 390, 768, 1024, 1366, 1920];
mkdirSync(OUT, { recursive: true });

const results = [];
async function check(name, fn) {
  try {
    const note = await fn();
    results.push({ name, ok: true, note: note || '' });
    console.log(`  ✓ ${name}${note ? ` — ${note}` : ''}`);
  } catch (err) {
    results.push({ name, ok: false, note: err.message.split('\n')[0] });
    console.log(`  ✗ ${name} — ${err.message.split('\n')[0]}`);
  }
}
const expect = (cond, msg) => { if (!cond) throw new Error(msg); };

// ------------------------------------------------------------ server
const server = spawn(process.execPath, ['scripts/dev-server.mjs'], { cwd: ROOT, env: { ...process.env, PORT: String(PORT), MOCK_GROQ: 'ok', MOCK_GITHUB: 'fail', GROQ_API_KEY: '' }, stdio: ['ignore', 'pipe', 'pipe'] });
await new Promise((resolve, reject) => {
  const t = setTimeout(() => reject(new Error('server did not start')), 10000);
  server.stdout.on('data', (d) => { if (String(d).includes('Preview on')) { clearTimeout(t); resolve(); } });
  server.on('exit', (c) => reject(new Error(`server exited ${c}`)));
});

const browser = await chromium.launch({ channel: 'chrome' });

/** New page that records console errors, page errors and CSP violations. */
async function open(opts = {}, url = BASE) {
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 860 }, ...opts });
  const page = await ctx.newPage();
  page.problems = [];
  page.on('console', (m) => { if (m.type() === 'error') page.problems.push(`console: ${m.text()}`); });
  page.on('pageerror', (e) => page.problems.push(`pageerror: ${e.message}`));
  await page.addInitScript(() => {
    document.addEventListener('securitypolicyviolation', (e) => console.error(`CSP violation: ${e.violatedDirective} ${e.blockedURI}`));
  });
  await page.goto(url, { waitUntil: 'networkidle' });
  return page;
}
async function waitForScrollEnd(p) {
  // section navigation plays an iris wipe first; the jump happens mid-wipe
  await p.waitForTimeout(60);
  await p.waitForFunction(() => !document.documentElement.classList.contains('is-irising'), null, { timeout: 5000 });
  let last = -1;
  for (let i = 0; i < 40; i++) {
    await p.waitForTimeout(120);
    const y = await p.evaluate(() => scrollY);
    if (y === last) return;
    last = y;
  }
}
const noProblems = (page) => expect(!page.problems.length, page.problems.join(' | '));

try {
  // ---------------------------------------------------------- layouts
  console.log('\nLayouts');
  for (const theme of ['light', 'dark']) {
    for (const w of WIDTHS) {
      await check(`${w}px ${theme}: no horizontal overflow, no errors`, async () => {
        const page = await open({ viewport: { width: w, height: w < 800 ? 800 : 900 }, colorScheme: theme, isMobile: w < 800, hasTouch: w < 800 });
        // scroll through once so lazily initialised content (lab) is laid out too
        await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 700) { scrollTo({ top: y, behavior: 'instant' }); await new Promise((r) => setTimeout(r, 25)); } scrollTo({ top: 0, behavior: 'instant' }); });
        await page.waitForSelector('.flask', { timeout: 5000 });
        await page.waitForTimeout(300);
        const over = await page.evaluate(() => {
          const vw = document.documentElement.clientWidth;
          return [...document.querySelectorAll('body *')].filter((e) => {
            const r = e.getBoundingClientRect();
            if (!r.width) return false;
            let p = e.parentElement; // ignore content inside intentional horizontal scrollers
            while (p) { const s = getComputedStyle(p); if (s.overflowX === 'auto' || s.overflowX === 'scroll' || s.overflowX === 'hidden') return false; p = p.parentElement; }
            return r.right > vw + 1;
          }).slice(0, 5).map((e) => `${e.tagName.toLowerCase()}.${[...e.classList].join('.')}`);
        });
        await page.screenshot({ path: path.join(OUT, `${w}-${theme}-top.png`) });
        if (theme === 'light') await page.screenshot({ path: path.join(OUT, `${w}-${theme}-full.png`), fullPage: true });
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), `page scrolls horizontally: ${over.join(', ')}`);
        expect(!over.length, `elements past the viewport: ${over.join(', ')}`);
        noProblems(page);
        await page.context().close();
      });
    }
  }

  await check('small text stays readable at 360px (≥ 12px computed)', async () => {
    const page = await open({ viewport: { width: 360, height: 800 }, isMobile: true });
    const tiny = await page.evaluate(() => [...document.querySelectorAll('p, li, a, button, dd, td, th, span, label, figcaption')]
      .filter((e) => e.offsetParent && e.textContent.trim() && parseFloat(getComputedStyle(e).fontSize) < 12)
      .slice(0, 5).map((e) => `${e.tagName.toLowerCase()}.${e.className} "${e.textContent.trim().slice(0, 30)}" ${getComputedStyle(e).fontSize}`));
    expect(!tiny.length, tiny.join(' | '));
    await page.context().close();
  });

  await check('touch targets on mobile are at least 40px tall', async () => {
    const page = await open({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    const small = await page.evaluate(() => [...document.querySelectorAll('button, .btn, summary, .nav-toggle, input[type=radio] + label, .chip')]
      .filter((e) => e.offsetParent && e.getBoundingClientRect().height < 40)
      .slice(0, 6).map((e) => `${e.tagName.toLowerCase()}.${e.className} ${Math.round(e.getBoundingClientRect().height)}px "${e.textContent.trim().slice(0, 20)}"`));
    expect(!small.length, small.join(' | '));
    await page.context().close();
  });

  // ---------------------------------------------------------- functional
  console.log('\nFunctional');
  const page = await open();

  await check('JS-only controls are revealed', async () => {
    for (const sel of ['[data-theme-toggle]', '.ask-fab', '[data-copy]']) expect(await page.isVisible(sel), `${sel} hidden`);
    expect(await page.evaluate(() => document.documentElement.classList.contains('js')), 'no .js class');
  });

  await check('navigation links reach their sections', async () => {
    for (const id of ['internship', 'work', 'lab', 'skills', 'contact']) {
      await page.click(`.site-nav a[href="#${id}"]`);
      await waitForScrollEnd(page);
      const [top, atBottom] = await page.evaluate((i) => [document.getElementById(i).getBoundingClientRect().top, Math.ceil(scrollY + innerHeight) >= document.documentElement.scrollHeight - 2], id);
      // the last section cannot reach the top when the page ends first; then it must be fully in view
      expect(Math.abs(top) < 140 || (atBottom && top >= 0 && top < 860), `#${id} top at ${Math.round(top)}px`);
    }
  });

  await check('résumé link serves the PDF with a download name', async () => {
    const a = page.locator('a[download]').first();
    const href = await a.getAttribute('href');
    const res = await page.request.get(new URL(href, BASE).toString());
    expect(res.status() === 200, `status ${res.status()}`);
    expect((res.headers()['content-type'] || '').includes('pdf'), res.headers()['content-type']);
    expect((await a.getAttribute('download')).endsWith('.pdf'), 'download name');
  });

  await check('contact links are only email and GitHub', async () => {
    const hrefs = await page.$$eval('#contact a', (as) => as.map((a) => a.href));
    expect(hrefs.some((h) => h === 'mailto:pvasu9055@gmail.com'), 'mailto missing');
    expect(hrefs.some((h) => h.startsWith('https://github.com/pvasu9055-hash')), 'github missing');
    expect(!hrefs.some((h) => /linkedin|tel:/.test(h)), hrefs.join());
  });

  await check('copy email writes to the clipboard and confirms', async () => {
    await page.context().grantPermissions(['clipboard-read', 'clipboard-write'], { origin: BASE });
    await page.click('[data-copy]');
    await page.waitForTimeout(200);
    const clip = await page.evaluate(() => navigator.clipboard.readText());
    expect(clip === 'pvasu9055@gmail.com', `clipboard: ${clip}`);
    expect(/copied/i.test(await page.textContent('.toast')), 'no toast');
  });

  await check('theme toggle persists across reloads', async () => {
    const before = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    await page.click('[data-theme-toggle]');
    await page.waitForFunction((b) => getComputedStyle(document.body).backgroundColor !== b, before, { timeout: 3000 }).catch(() => {});
    await page.waitForTimeout(700); // view transition (lamp light spreading) finishes
    const after = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    expect(before !== after, 'colour did not change');
    expect(await page.evaluate(() => getComputedStyle(document.querySelector('.s-night')).display !== 'none'), 'night scenery not shown in the night workshop');
    await page.reload({ waitUntil: 'networkidle' });
    const reloaded = await page.evaluate(() => [document.documentElement.dataset.theme, getComputedStyle(document.body).backgroundColor]);
    expect(reloaded[1] === after, `after reload ${reloaded.join(' ')}`);
    await page.click('[data-theme-toggle]');
    return `stored "${reloaded[0]}"`;
  });

  await check('case-study panels open independently (architecture + evidence together)', async () => {
    const art = page.locator('#project-civilianshield');
    await art.locator('details[data-panel="architecture"] > summary').click();
    await art.locator('details[data-panel="evidence"] > summary').click();
    const open = await art.locator('details[open]').evaluateAll((ds) => ds.map((d) => d.dataset.panel));
    expect(open.includes('architecture') && open.includes('evidence'), open.join());
  });

  await check('architecture diagram: selecting a node updates detail and linked nodes', async () => {
    const art = page.locator('#project-civilianshield');
    const node = art.locator('.arch__node[data-node="client"]');
    await node.click();
    expect(await node.getAttribute('aria-pressed') === 'true', 'not pressed');
    const linked = await art.locator('.arch__node.is-linked').evaluateAll((n) => n.map((x) => x.dataset.node));
    for (const id of ['sos', 'threats', 'users']) expect(linked.includes(id), `missing link ${id}: ${linked}`);
    const detail = await art.locator('.arch__detail').innerText();
    expect(detail.length > 20, 'empty detail');
    await node.focus();
    await page.keyboard.press('ArrowRight');
    const pressed = await art.locator('.arch__node[aria-pressed="true"]').getAttribute('data-node');
    expect(pressed !== 'client', 'arrow key did not move selection');
  });

  await check('skills explorer shows the evidence behind a chip', async () => {
    await page.click('[data-skill="java"]');
    const t = await page.locator('[data-skill-viewer]').innerText();
    expect(/CivilianShield/.test(t) && /Skill Gap/.test(t), t.slice(0, 120));
    expect(await page.getAttribute('[data-skill="java"]', 'aria-current') === 'true', 'aria-current');
  });

  await check('recruiter mode switches role panels', async () => {
    await page.click('label:has(#role-java)');
    const visible = await page.$$eval('[data-role-panel]', (ps) => ps.filter((p) => p.offsetParent).map((p) => p.dataset.rolePanel));
    expect(visible.length === 1 && visible[0] === 'java', visible.join());
    await page.click('label:has(#role-backend)');
  });

  await check('automation lab: weights change the ranking; simulator contrasts handlers', async () => {
    await page.locator('#lab').scrollIntoViewIfNeeded();
    await page.waitForSelector('#w-fees');
    const before = await page.textContent('.matrix__result');
    for (const id of ['api', 'hooks', 'settle', 'recurring', 'effort']) await page.fill(`#w-${id}`, '0');
    await page.fill('#w-fees', '5');
    const after = await page.textContent('.matrix__result');
    expect(before !== after && /Provider A leads/.test(after), after);
    await page.check('#sim-outOfOrder');
    await page.check('#sim-forged');
    await page.check('#sim-timeout');
    await page.click('text=Run naive handler');
    const naive = await page.textContent('.sim__summary');
    await page.click('text=Run safe handler');
    const safe = await page.textContent('.sim__summary');
    expect(/fulfilled 1 time\b/.test(safe) && /1 forged rejected/.test(safe), safe);
    expect(!/fulfilled 1 time\b.*captured/.test(naive) || /refunded|authorized/.test(naive), naive);
  });

  await check('lab flasks follow the weighted ranking; envelopes show each event outcome', async () => {
    const lead = await page.$$eval('.flask.is-lead figcaption', (f) => f.map((x) => x.textContent));
    expect(lead.length === 1 && lead[0] === 'Provider A', `lead flask: ${lead}`);
    const heights = await page.$$eval('.flask__liq', (ls) => ls.map((l) => l.getBoundingClientRect().height));
    expect(heights[0] > heights[1] && heights[0] > heights[2], `liquid heights ${heights.map(Math.round)}`);
    const envs = await page.$$eval('.pipeline .env', (es) => es.map((e) => e.className.replace('env env--', '')));
    expect(envs.includes('err') && envs.length >= 4, `envelopes: ${envs}`);
  });

  await check('journal is hidden while there are no published articles', async () => {
    expect(!(await page.$('#journal')), 'journal section rendered');
    expect(!(await page.$('a[href="#journal"]')), 'journal nav link rendered');
  });

  // ---------------------------------------------------------- assistant
  console.log('\nAssistant');
  await check('Ctrl+K opens the assistant; Escape closes it and returns focus', async () => {
    await page.click('[data-skill="react"]');
    await page.keyboard.press('Control+k');
    await page.waitForSelector('[data-assistant][open]');
    expect(await page.evaluate(() => document.activeElement.id) === 'ask-input', 'focus not in input');
    await page.keyboard.press('Escape');
    await page.waitForTimeout(100);
    expect(!(await page.$('[data-assistant][open]')), 'still open');
    expect(await page.evaluate(() => document.activeElement.dataset.skill) === 'react', 'focus not returned');
  });

  await check('live search suggests and navigates with the keyboard', async () => {
    await page.keyboard.press('Control+k');
    await page.fill('#ask-input', 'pgvec');
    try {
      await page.waitForSelector('#ask-results:not([hidden]) li', { timeout: 5000 });
    } catch {
      const st = await page.evaluate(() => ({ open: document.querySelector('[data-assistant]').open, val: document.querySelector('#ask-input').value, hidden: document.querySelector('#ask-results').hidden, n: document.querySelectorAll('#ask-results li').length, active: document.activeElement.id || document.activeElement.tagName, expanded: document.querySelector('#ask-input').getAttribute('aria-expanded') }));
      throw new Error(`no results: ${JSON.stringify(st)}`);
    }
    await page.keyboard.press('ArrowDown');
    expect(await page.getAttribute('#ask-input', 'aria-activedescendant') === 'ask-r-0', 'no activedescendant');
    await page.keyboard.press('Escape');
    await page.fill('#ask-input', '');
  });

  const askAndWait = async (q) => {
    await page.evaluate(() => document.querySelectorAll('[data-log] .msg--bot').forEach((m) => { m.dataset.seen = '1'; }));
    await page.fill('#ask-input', q);
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => document.querySelector('[data-log] .msg--bot:not([data-seen])') && !document.querySelector('[data-log] .thinking'), null, { timeout: 15000 });
    await page.waitForTimeout(400); // actions run sequentially after render
    return page.locator('[data-log] .msg--bot:not([data-seen])').last();
  };

  await check('multi-step request: Java project overview + architecture + evidence + résumé, all verified', async () => {
    await page.evaluate(() => document.querySelectorAll('details[open]').forEach((d) => { d.open = false; }));
    const msg = await askAndWait('Show the most relevant Java backend project, explain its architecture, show the evidence and give me the résumé');
    const log = await msg.locator('.action-log li').allInnerTexts();
    expect(log.length === 4 && log.every((l) => l.startsWith('✓')), log.join(' | '));
    const open = await page.locator('#project-civilianshield details[open]').evaluateAll((ds) => ds.map((d) => d.dataset.panel));
    expect(['overview', 'architecture', 'evidence'].every((p) => open.includes(p)), `open: ${open}`);
    expect(await msg.locator('a[href*="resume"]').count() === 1, 'no résumé button');
    await waitForScrollEnd(page);
    await page.screenshot({ path: path.join(OUT, 'assistant-multistep-desktop.png') });
  });

  await check('assistant renders model HTML as text (no element injection)', async () => {
    await page.route('**/api/chat', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ reply: 'Hi <img src=x onerror="window.__pwned=1"> [x](javascript:window.__pwned=2) **ok**', source: 'ai', actions: [{ type: 'eval', code: 'window.__pwned=3' }, { type: 'offerLink', kind: 'repo', projectId: 'docsign', href: 'https://evil.example' }], refs: [], steps: [] }) }));
    const msg = await askAndWait('test rendering');
    await page.unroute('**/api/chat');
    expect(await page.evaluate(() => window.__pwned) === undefined, 'payload executed');
    expect(await msg.locator('img').count() === 0, 'img element created');
    expect(await msg.locator('a[href^="javascript"]').count() === 0, 'javascript link created');
    const links = await msg.locator('a').evaluateAll((as) => as.map((a) => a.href));
    expect(links.every((h) => h.startsWith('https://github.com/pvasu9055-hash/')), links.join());
    expect(/Skipped an unsupported step/.test(await msg.innerText()), 'invalid action not reported');
  });

  await check('AI service unreachable → grounded local answer with notice', async () => {
    await page.route('**/api/chat', (route) => route.abort('failed'));
    const msg = await askAndWait('Which projects use Node.js?');
    await page.unroute('**/api/chat');
    const t = await msg.innerText();
    expect(/DocSign/.test(t) && /AI Code Review/.test(t), t.slice(0, 200));
    expect(/couldn’t be reached/.test(t), 'no notice');
  });

  await check('rate limited (429) → friendly notice plus local answer', async () => {
    await page.route('**/api/chat', (route) => route.fulfill({ status: 429, contentType: 'application/json', headers: { 'Retry-After': '60' }, body: JSON.stringify({ error: 'rate_limited', reply: 'You’ve reached the question limit for now.' }) }));
    const msg = await askAndWait("What is Vasu's current role?");
    await page.unroute('**/api/chat');
    const t = await msg.innerText();
    expect(/question limit/.test(t) && /AI Automation Intern/.test(t), t.slice(0, 200));
  });

  await check('assistant AI path through the real endpoint (mocked model)', async () => {
    page.problems.length = 0; // earlier checks failed requests on purpose
    const msg = await askAndWait('How does Vasu approach testing?');
    const t = await msg.innerText();
    expect(/AI answer · grounded in tool results/i.test(t), `expected the AI path, got: ${t.slice(0, 160)}`);
    noProblems(page);
    return t.split('\n').find((l) => /AI answer/i.test(l));
  });
  await page.context().close();

  await check('mobile: assistant is a bottom sheet and gets out of the way after page actions', async () => {
    const m = await open({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    await m.tap('.ask-fab');
    await m.waitForSelector('[data-assistant][open]');
    const box = await m.locator('[data-assistant]').boundingBox();
    expect(box.width >= 389 && box.width <= 391 && box.x <= 0.5 && box.y + box.height >= 843, `not a full-width bottom sheet: ${JSON.stringify(box)}`);
    await m.screenshot({ path: path.join(OUT, 'assistant-mobile-open.png') });
    await m.fill('#ask-input', 'Explain the architecture of CivilianShield');
    await m.keyboard.press('Enter');
    await m.waitForFunction(() => !document.querySelector('[data-assistant][open]'), null, { timeout: 15000 });
    const openPanels = await m.locator('#project-civilianshield details[open]').evaluateAll((ds) => ds.map((d) => d.dataset.panel));
    expect(openPanels.includes('architecture'), openPanels.join());
    await waitForScrollEnd(m);
    const top = await m.evaluate(() => document.getElementById('project-civilianshield').getBoundingClientRect().top);
    expect(top > -40 && top < 200, `case study not scrolled into view (top ${Math.round(top)}px)`);
    await m.screenshot({ path: path.join(OUT, 'assistant-mobile-after-action.png') });
    expect(await m.isVisible('.ask-fab'), 'fab not restored');
    noProblems(m);
    await m.context().close();
  });

  await check('mobile navigation menu opens, closes with Escape, and links work', async () => {
    const m = await open({ viewport: { width: 360, height: 780 }, isMobile: true, hasTouch: true });
    await m.tap('.nav-toggle');
    expect(await m.getAttribute('.nav-toggle', 'aria-expanded') === 'true', 'not expanded');
    await m.screenshot({ path: path.join(OUT, 'nav-mobile-open.png') });
    await m.keyboard.press('Escape');
    expect(await m.getAttribute('.nav-toggle', 'aria-expanded') === 'false', 'not closed');
    await m.tap('.nav-toggle');
    await m.tap('#nav-list a[href="#skills"]');
    await m.waitForTimeout(700);
    expect(await m.getAttribute('.nav-toggle', 'aria-expanded') === 'false', 'menu stayed open');
    await m.context().close();
  });

  // ---------------------------------------------------------- cartoon experience
  console.log('\nCartoon experience');
  await check('hero: saying hello makes Vasu react (speech bubble + grin), then he settles', async () => {
    const p = await open();
    await p.waitForTimeout(1500); // automatic greeting
    await p.click('[data-poke]');
    await p.waitForTimeout(150);
    const s1 = await p.evaluate(() => ({ text: document.querySelector('[data-bubble]').textContent, on: document.querySelector('[data-bubble]').classList.contains('is-on'), mood: document.getElementById('hero-vasu').dataset.mood, hop: document.getElementById('hero-vasu').classList.contains('is-poked') }));
    expect(s1.on && s1.text.length > 10 && s1.mood === 'grin' && s1.hop, JSON.stringify(s1));
    await p.waitForTimeout(1100);
    expect(await p.evaluate(() => document.getElementById('hero-vasu').dataset.mood) === 'smile', 'mood did not reset');
    noProblems(p);
    await p.context().close();
    return s1.text;
  });

  await check('hero: pupils follow the pointer (fine pointer only)', async () => {
    const p = await open();
    await p.mouse.move(5, 5);
    await p.waitForTimeout(100);
    const a = await p.evaluate(() => document.getElementById('hero-vasu').style.getPropertyValue('--lx'));
    await p.mouse.move(1360, 700);
    await p.waitForTimeout(100);
    const b = await p.evaluate(() => document.getElementById('hero-vasu').style.getPropertyValue('--lx'));
    expect(parseFloat(a) < 0 && parseFloat(b) > 0, `--lx ${a} → ${b}`);
    await p.context().close();
  });

  await check('scenes off screen are paused; on-screen loops run', async () => {
    const p = await open();
    await p.waitForTimeout(500);
    const r = await p.evaluate(() => {
      const anims = document.getAnimations();
      const inScene = (a, live) => { const s = a.effect?.target?.closest?.('.scene'); return s && s.classList.contains('is-live') === live; };
      return { offRunning: anims.filter((a) => inScene(a, false) && a.playState === 'running').length, onRunning: anims.filter((a) => inScene(a, true) && a.playState === 'running').length, live: [...document.querySelectorAll('.scene.is-live')].map((s) => s.dataset.scene) };
    });
    expect(r.offRunning === 0, `${r.offRunning} animations running in off-screen scenes`);
    expect(r.onRunning > 5 && r.live.includes('hero'), JSON.stringify(r));
    await p.evaluate(() => document.getElementById('contact').scrollIntoView({ behavior: 'instant' }));
    await p.waitForTimeout(400);
    const hero = await p.evaluate(() => [document.querySelector('[data-scene="hero"]').classList.contains('is-live'), document.querySelector('[data-scene="contact"]').classList.contains('is-live')]);
    expect(!hero[0] && hero[1], `hero live ${hero[0]}, contact live ${hero[1]}`);
    await p.context().close();
    return `${r.onRunning} loops running on screen, 0 off screen`;
  });

  await check('idle rest: visible scenes freeze after 12 s without input and wake on input', async () => {
    const p = await open();
    const running = () => p.evaluate(() => document.querySelector('[data-scene="hero"]').getAnimations({ subtree: true }).filter((a) => a.playState === 'running').length);
    await p.waitForTimeout(13000);
    const resting = await running();
    await p.mouse.move(400, 400);
    await p.waitForTimeout(150);
    const awake = await running();
    expect(resting === 0 && awake > 5, `running while resting ${resting}, after input ${awake}`);
    await p.context().close();
    return `${awake} hero loops resume on input`;
  });

  await check('set pieces play when a scene enters and can be replayed', async () => {
    const p = await open();
    const s = p.locator('[data-scene="docsign"]');
    expect(!(await s.evaluate((e) => e.classList.contains('is-played'))), 'played before entering');
    await s.scrollIntoViewIfNeeded();
    await p.waitForTimeout(300);
    expect(await s.evaluate((e) => e.classList.contains('is-played')), 'not played on entering');
    await s.locator('[data-replay]').click();
    const running = await s.evaluate((e) => e.getAnimations({ subtree: true }).filter((a) => a.playState === 'running').length);
    expect(running > 0, 'replay did not restart the animation');
    await p.context().close();
  });

  await check('section navigation: iris wipe, lands on the section, history updated', async () => {
    const p = await open();
    await p.click('.site-nav a[href="#lab"]');
    await p.waitForTimeout(120);
    const mid = await p.evaluate(() => document.querySelector('.iris').className);
    expect(/is-closing/.test(mid), `iris state mid-way: ${mid}`);
    await waitForScrollEnd(p);
    const r = await p.evaluate(() => [Math.round(document.getElementById('lab').getBoundingClientRect().top), location.hash, document.activeElement.id]);
    expect(Math.abs(r[0]) < 140 && r[1] === '#lab' && r[2] === 'lab', JSON.stringify(r));
    await p.context().close();
  });

  await check('recruiter mode: artwork off, brief first, persisted, and reversible', async () => {
    const p = await open();
    await p.click('.hero__actions [data-mode-toggle]');
    await p.waitForTimeout(800);
    const s = await p.evaluate(() => ({
      on: document.documentElement.classList.contains('mode-recruiter'),
      visibleScenes: [...document.querySelectorAll('.scene, .interlude')].filter((e) => e.getClientRects().length).length,
      firstAfterHero: [...document.querySelectorAll('main > section[id]')].filter((e) => e.getClientRects().length).sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top)[1]?.id,
      running: document.getAnimations().filter((a) => a.playState === 'running').length,
      bar: getComputedStyle(document.querySelector('[data-mode-bar]')).display
    }));
    expect(s.on && s.visibleScenes === 0 && s.firstAfterHero === 'recruiter' && s.bar !== 'none', JSON.stringify(s));
    expect(s.running === 0, `${s.running} animations still running`);
    await p.screenshot({ path: path.join(OUT, 'recruiter-mode-1366.png') });
    await p.reload({ waitUntil: 'networkidle' });
    expect(await p.evaluate(() => document.documentElement.classList.contains('mode-recruiter')), 'not persisted');
    await p.click('[data-mode-exit]');
    expect(!(await p.evaluate(() => document.documentElement.classList.contains('mode-recruiter'))), 'exit failed');
    await p.reload({ waitUntil: 'networkidle' });
    expect(!(await p.evaluate(() => document.documentElement.classList.contains('mode-recruiter'))), 'exit not persisted');
    noProblems(p);
    await p.context().close();
    return `${s.running} running animations in recruiter mode`;
  });

  await check('recruiter link ?view=recruiter opens straight into recruiter mode with no artwork painted', async () => {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    const p = await ctx.newPage();
    await p.goto(`${BASE}?view=recruiter`, { waitUntil: 'networkidle' });
    const r = await p.evaluate(() => [document.documentElement.classList.contains('mode-recruiter'), document.querySelector('.hero__stage').getClientRects().length]);
    expect(r[0] && r[1] === 0, JSON.stringify(r));
    await p.screenshot({ path: path.join(OUT, 'recruiter-mode-390.png') });
    await ctx.close();
  });

  await check('assistant: mini-Vasu thinks while waiting, then reacts to the answer', async () => {
    const p = await open();
    let release;
    const gate = new Promise((r) => { release = r; });
    await p.route('**/api/chat', async (route) => { await gate; route.continue(); });
    await p.click('.ask-fab');
    await p.waitForSelector('[data-assistant][open]');
    await p.fill('#ask-input', "What is Vasu's current role?");
    await p.keyboard.press('Enter');
    await p.waitForTimeout(150);
    const thinking = await p.evaluate(() => document.querySelector('.assistant__face').dataset.mood);
    release();
    await p.waitForFunction(() => document.querySelector('[data-log] .msg--bot') && !document.querySelector('[data-log] .thinking'), null, { timeout: 15000 });
    const after = await p.evaluate(() => document.querySelector('.assistant__face').dataset.mood);
    expect(thinking === 'think' && after === 'grin', `moods: ${thinking} → ${after}`);
    await p.context().close();
  });

  // ---------------------------------------------------------- resilience
  console.log('\nResilience');
  await check('JavaScript disabled: all content readable, JS-only controls hidden', async () => {
    const p = await open({ javaScriptEnabled: false });
    for (const t of ['AI Automation Intern', 'DocSign', 'CivilianShield', 'Skill Gap Analyzer', 'AI Code Review Assistant', 'Gateway decision matrix', 'pvasu9055@gmail.com']) {
      expect((await p.textContent('body')).includes(t), `missing "${t}"`);
    }
    expect(!(await p.isVisible('.ask-fab')), 'assistant button visible without JS');
    expect(await p.isVisible('#hero-vasu'), 'hero artwork missing without JS');
    expect(!(await p.isVisible('[data-poke]')) && !(await p.isVisible('[data-replay]')), 'JS-only scene controls visible without JS');
    expect(await p.isVisible('#nav-list a[href="#work"]'), 'nav not usable');
    await p.locator('#project-docsign details[data-panel="architecture"] > summary').click();
    expect(await p.locator('#project-docsign .arch__list').isVisible(), 'architecture list not visible without JS');
    await p.screenshot({ path: path.join(OUT, 'nojs-1366.png') });
    await p.context().close();
  });

  await check('missing image: layout holds and alt text remains', async () => {
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 860 } });
    const p = await ctx.newPage();
    await p.route('**/docsign-*.webp', (r) => r.abort());
    await p.goto(BASE, { waitUntil: 'networkidle' });
    const box = await p.locator('#project-docsign img').first().boundingBox();
    expect(box && box.height > 100, `collapsed: ${JSON.stringify(box)}`);
    expect(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'overflow');
    await ctx.close();
  });

  await check('assistant module fails to load → page still works, user told', async () => {
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 860 } });
    const p = await ctx.newPage();
    await p.route('**/assets/js/assistant.js', (r) => r.abort());
    await p.goto(BASE, { waitUntil: 'networkidle' });
    await p.click('.ask-fab');
    await p.waitForTimeout(300);
    expect(/could not load/.test(await p.textContent('.toast')), 'no toast');
    await p.click('label:has(#role-ai)');
    expect(await p.isChecked('#role-ai'), 'recruiter mode unusable without the assistant');
    await ctx.close();
  });

  await check('module bundle blocked → recruiter mode still toggles (owned by the sync script)', async () => {
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 860 } });
    const p = await ctx.newPage();
    await p.route('**/assets/js/app.js', (r) => r.abort());
    await p.goto(BASE, { waitUntil: 'networkidle' });
    await p.click('.hero__actions [data-mode-toggle]');
    expect(await p.evaluate(() => document.documentElement.classList.contains('mode-recruiter')), 'did not enter');
    await p.click('[data-mode-exit]');
    expect(!(await p.evaluate(() => document.documentElement.classList.contains('mode-recruiter'))), 'did not exit');
    await ctx.close();
  });

  await check('module bundle blocked → mobile menu still works, no dead JS-only buttons shown', async () => {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    const p = await ctx.newPage();
    await p.route('**/assets/js/app.js', (r) => r.abort());
    await p.goto(BASE, { waitUntil: 'networkidle' });
    await p.tap('.nav-toggle');
    expect(await p.getAttribute('.nav-toggle', 'aria-expanded') === 'true', 'menu did not open');
    await p.tap('#nav-list a[href="#work"]');
    expect(await p.getAttribute('.nav-toggle', 'aria-expanded') === 'false', 'menu did not close');
    for (const sel of ['.ask-fab', '[data-theme-toggle]', '[data-copy]']) expect(!(await p.isVisible(sel)), `${sel} visible but cannot work`);
    await ctx.close();
  });

  await check('reduced motion: no smooth scrolling or animations', async () => {
    const p = await open({ reducedMotion: 'reduce' });
    const s = await p.evaluate(() => [getComputedStyle(document.documentElement).scrollBehavior, [...document.querySelectorAll('*')].filter((e) => { const cs = getComputedStyle(e); return parseFloat(cs.animationDuration) > 0.02 && cs.animationName !== 'none'; }).length]);
    expect(s[0] !== 'smooth' && s[1] === 0, JSON.stringify(s));
    await p.click('.site-nav a[href="#skills"]');
    await p.waitForTimeout(100);
    const r = await p.evaluate(() => [document.querySelector('.iris').className, Math.round(document.getElementById('skills').getBoundingClientRect().top), getComputedStyle(document.querySelector('.sig-path')).strokeDashoffset]);
    expect(r[0] === 'iris' && Math.abs(r[1]) < 140, `navigation under reduced motion: ${r}`);
    expect(parseFloat(r[2]) === 0, `signature should show its final frame, dashoffset ${r[2]}`);
    await p.context().close();
  });

  await check('keyboard only: skip link, visible focus, every control reachable', async () => {
    const p = await open();
    await p.keyboard.press('Tab');
    const first = await p.evaluate(() => [document.activeElement.className, document.activeElement.getAttribute('href')]);
    expect(/skip/.test(first[0]), `first tab stop ${first}`);
    let missingOutline = [];
    const seen = new Set();
    for (let i = 0; i < 140; i++) {
      await p.keyboard.press('Tab');
      const info = await p.evaluate(() => {
        const e = document.activeElement;
        if (e === document.body || e === document.documentElement) return { wrapped: true };
        const cs = getComputedStyle(e);
        const r = e.getBoundingClientRect();
        return { key: `${e.tagName}.${e.className}.${e.getAttribute('href') || e.dataset.node || e.id || e.textContent.trim().slice(0, 15)}`, outline: cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) > 0, shadow: cs.boxShadow !== 'none', visible: r.width > 0 && r.height > 0 };
      });
      if (info.wrapped) break;
      seen.add(info.key);
      if (!(info.outline || info.shadow)) missingOutline.push(info.key);
      if (!info.visible) missingOutline.push(`invisible:${info.key}`);
    }
    missingOutline = [...new Set(missingOutline)];
    expect(!missingOutline.length, missingOutline.slice(0, 5).join(' | '));
    await p.context().close();
    return `${seen.size} distinct focus stops checked`;
  });

  await check('no CSP violations or errors across the whole page under the production headers', async () => {
    const p = await open();
    await p.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 600) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 30)); } });
    await p.waitForTimeout(500);
    noProblems(p);
    const csp = (await p.request.get(BASE)).headers()['content-security-policy'];
    expect(/script-src 'self'/.test(csp), 'CSP header missing on local preview');
    await p.context().close();
  });
} finally {
  await browser.close();
  server.kill();
}

const failed = results.filter((r) => !r.ok);
writeFileSync(path.join(OUT, 'qa-results.json'), JSON.stringify({ at: new Date().toISOString(), passed: results.length - failed.length, failed: failed.length, results }, null, 2));
console.log(`\n${results.length - failed.length}/${results.length} checks passed. Screenshots: ${path.relative(ROOT, OUT)}/`);
process.exit(failed.length ? 1 : 0);
