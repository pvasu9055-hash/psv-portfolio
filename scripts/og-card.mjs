// Renders assets/img/og-card.jpg (1200 × 630 link-preview image) from the
// same artwork and stylesheet as the site, so the preview always matches.
//   node scripts/og-card.mjs
import { chromium } from 'playwright-core';
import { writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { heroScene } from './art.mjs';
import { profile } from '../data/portfolio.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dir = mkdtempSync(path.join(tmpdir(), 'og-'));
const css = pathToFileURL(path.join(ROOT, 'assets/css/site.css')).href;
const page = `<!doctype html><html lang="en" data-theme="light"><head><meta charset="utf-8"><link rel="stylesheet" href="${css}">
<style>
  body { margin: 0; width: 1200px; height: 630px; overflow: hidden; display: grid; grid-template-columns: 500px 1fr; align-items: center; gap: 36px; padding: 0 48px 0 60px; box-sizing: border-box; border: 10px solid #1d1712; background-image: radial-gradient(circle at 1px 1px, rgba(29,23,18,.17) 1px, transparent 1.6px); background-size: 18px 18px; }
  .display { font-size: 66px; margin: 0 0 22px; }
  .who { font: 600 24px var(--sans); margin: 0; }
  .site { font: 500 19px var(--mono); color: #a32e1c; letter-spacing: .06em; margin: 8px 0 0; }
  .scene__frame { aspect-ratio: 1000 / 640; }
  * { animation: none !important; }
  .a-doc { opacity: 1 !important; } .a-doc--2 { transform: translateX(62px); } .a-doc--3 { transform: translateX(124px); }
</style></head><body>
<div><p class="kicker"><span class="kicker__chip">Now playing</span></p><h1 class="display">I turn tangled workflows into <em>dependable software.</em></h1>
<p class="who">${profile.name} · ${profile.role}</p><p class="site">vasutech.online</p></div>
<div class="scene__frame">${heroScene()}</div></body></html>`;
writeFileSync(path.join(dir, 'og.html'), page);
const browser = await chromium.launch({ channel: 'chrome' });
const p = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await p.goto(pathToFileURL(path.join(dir, 'og.html')).href, { waitUntil: 'networkidle' });
await p.evaluate(() => document.fonts.ready);
await p.screenshot({ path: path.join(ROOT, 'assets/img/og-card.jpg'), type: 'jpeg', quality: 86 });
await browser.close();
rmSync(dir, { recursive: true, force: true });
console.log('wrote assets/img/og-card.jpg');
