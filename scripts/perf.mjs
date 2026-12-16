// Lab performance measurement in real Chrome with throttling.
//   node scripts/perf.mjs http://localhost:4317/ [label]
// Emulates a mid-range phone: 4x CPU slowdown, ~1.6 Mbps / 150 ms RTT.
import { chromium } from 'playwright-core';

const url = process.argv[2] || 'http://localhost:4317/';
const label = process.argv[3] || url;
const runs = Number(process.env.RUNS || 3);

async function once(browser) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  const cdp = await ctx.newCDPSession(page);
  await cdp.send('Network.enable');
  await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
  await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: (1.6 * 1024 * 1024) / 8, uploadThroughput: (750 * 1024) / 8 });
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  let bytes = 0; let requests = 0;
  cdp.on('Network.loadingFinished', (e) => { bytes += e.encodedDataLength; requests++; });
  await page.addInitScript(() => {
    window.__m = { lcp: 0, cls: 0, tbt: 0 };
    new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__m.lcp = e.startTime; }).observe({ type: 'largest-contentful-paint', buffered: true });
    new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__m.cls += e.value; }).observe({ type: 'layout-shift', buffered: true });
    new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__m.tbt += Math.max(0, e.duration - 50); }).observe({ type: 'longtask', buffered: true });
  });
  const t0 = Date.now();
  await page.goto(url, { waitUntil: 'load', timeout: 120000 });
  const loadMs = Date.now() - t0;
  await page.waitForTimeout(5000); // let idle work, animations and lazy loads settle
  const m = await page.evaluate(() => ({ ...window.__m, fcp: performance.getEntriesByName('first-contentful-paint')[0]?.startTime || 0, dcl: performance.timing.domContentLoadedEventEnd - performance.timing.navigationStart }));
  await ctx.close();
  return { ...m, loadMs, bytes, requests };
}

const browser = await chromium.launch({ channel: 'chrome' });
const all = [];
for (let i = 0; i < runs; i++) all.push(await once(browser));
await browser.close();
const med = (k) => { const v = all.map((r) => r[k]).sort((a, b) => a - b); return v[Math.floor(v.length / 2)]; };
const out = { label, runs, fcpMs: Math.round(med('fcp')), lcpMs: Math.round(med('lcp')), cls: Number(med('cls').toFixed(3)), tbtMs: Math.round(med('tbt')), dclMs: Math.round(med('dcl')), loadMs: Math.round(med('loadMs')), transferKB: Math.round(med('bytes') / 1024), requests: med('requests') };
console.log(JSON.stringify(out));
