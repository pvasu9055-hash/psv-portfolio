// Animation cost measurement: main-thread busy time while the page sits
// idle, per variant, in real Chrome.
//   node scripts/perf-motion.mjs [url]
// Variants:
//   static        reduced motion (no animation at all) — the floor
//   shipped       the site as built, while the visitor is active (loops step at 12 fps, off-screen scenes paused)
//   resting       the site as built after 12 s without input (visible scenes freeze until the next input)
//   smooth        same as shipped, but every loop eased at 60 fps instead of stepped
//   no-pausing    every scene forced "live", as if there were no IntersectionObserver
// Each runs at desktop (1366, no throttle) and mobile (390, 4x CPU slowdown).
import { chromium } from 'playwright-core';

const url = process.argv[2] || 'http://localhost:4317/';
const SECONDS = Number(process.env.SECONDS || 6);
const RUNS = Number(process.env.RUNS || 3);
const SMOOTH = `.scene * { animation-timing-function: ease-in-out !important; } .a-gear .gear, .a-gear-slow .gear, .a-doc { animation-timing-function: linear !important; }`;

async function measure(browser, { mobile, variant, scrollTo }) {
  const ctx = await browser.newContext({
    viewport: mobile ? { width: 390, height: 844 } : { width: 1366, height: 860 },
    isMobile: mobile, hasTouch: mobile, deviceScaleFactor: mobile ? 2 : 1,
    reducedMotion: variant === 'static' ? 'reduce' : 'no-preference',
    bypassCSP: true // only so the measurement can inject its variant stylesheet
  });
  const page = await ctx.newPage();
  await page.goto(url, { waitUntil: 'networkidle' });
  if (variant === 'smooth') await page.addStyleTag({ content: SMOOTH });
  if (variant === 'no-pausing') await page.evaluate(() => document.querySelectorAll('.scene').forEach((s) => { s.classList.add('is-live', 'is-played'); s.classList.remove('scene'); }));
  // the measurement sends no input, so 'shipped' must finish before the 12 s rest begins (2.5 + 6 s)
  if (scrollTo) await page.evaluate((id) => document.getElementById(id).scrollIntoView({ behavior: 'instant' }), scrollTo);
  await page.waitForTimeout(variant === 'resting' ? 13500 : 2500); // greeting, set pieces and lazy modules settle (resting: past the 12 s rest)
  const cdp = await ctx.newCDPSession(page);
  if (mobile) await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  await cdp.send('Performance.enable');
  const get = async () => Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((m) => [m.name, m.value]));
  const a = await get();
  await page.waitForTimeout(SECONDS * 1000);
  const b = await get();
  const frames = await page.evaluate((s) => new Promise((res) => { let n = 0; const t0 = performance.now(); const f = () => { n++; if (performance.now() - t0 < s * 1000) requestAnimationFrame(f); else res(n / s); }; requestAnimationFrame(f); }), 2);
  await ctx.close();
  const per = (k) => ((b[k] - a[k]) * 1000) / SECONDS; // ms of work per second of wall time
  return { taskMsPerSec: per('TaskDuration'), styleMsPerSec: per('RecalcStyleDuration'), layoutMsPerSec: per('LayoutDuration'), fps: frames };
}

const browser = await chromium.launch({ channel: 'chrome' });
const rows = [];
for (const mobile of [false, true]) {
  for (const [variant, scrollTo] of [['static'], ['shipped'], ['resting'], ['smooth'], ['no-pausing'], ['shipped', 'credentials']]) {
    const runs = [];
    for (let i = 0; i < RUNS; i++) runs.push(await measure(browser, { mobile, variant, scrollTo }));
    const med = (k) => runs.map((r) => r[k]).sort((x, y) => x - y)[Math.floor(runs.length / 2)];
    const row = { device: mobile ? 'mobile 390 · 4x CPU' : 'desktop 1366', variant: scrollTo ? `${variant} (scrolled to #${scrollTo}, no scene in view)` : variant, 'main-thread ms/s': Math.round(med('taskMsPerSec')), 'style ms/s': Math.round(med('styleMsPerSec')), 'layout ms/s': Math.round(med('layoutMsPerSec') * 10) / 10 };
    rows.push(row);
    console.log(JSON.stringify(row));
  }
}
await browser.close();
console.table(rows);
