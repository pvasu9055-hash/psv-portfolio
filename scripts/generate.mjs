// ============================================================
// Static page generator.
// Renders index.html, sitemap.xml and robots.txt from data/*.js so the
// whole portfolio is readable without JavaScript and without the AI.
//   node scripts/generate.mjs          → write files
//   node scripts/generate.mjs --check  → exit 1 if committed output is stale
// All dynamic text goes through esc(); no data value is ever inserted raw.
// ============================================================
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import * as D from '../data/portfolio.js';
import { articles } from '../data/journal.js';
import { rankProjectsForRole, techName, skillEvidence } from '../lib/knowledge.js';
import * as ART from './art.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BUILD_DATE = process.env.BUILD_DATE || '2026-12-17';

export function esc(v) {
  return String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
const html = (strings, ...vals) => strings.reduce((out, s, i) => out + s + (i < vals.length ? (Array.isArray(vals[i]) ? vals[i].join('') : vals[i] ?? '') : ''), '');
const map = (list, fn) => list.map(fn).join('');
const stage = (id) => `<span class="stage stage--${esc(id)}">${esc(D.STAGES[id].label)}</span>`;
const evMark = (ev) => `<span class="ev ev--${esc(ev)}" title="${esc(D.EVIDENCE[ev].note)}">${esc(D.EVIDENCE[ev].label)}</span>`;
const ext = (href, label, cls = '') => `<a class="${cls}" href="${esc(href)}" rel="noopener" target="_blank">${esc(label)}<span class="sr-only"> (opens in a new tab)</span></a>`;
const publishedArticles = articles.filter((a) => a.published);

function picture(img, sizes, cls = '', loading = 'lazy') {
  const srcset = img.variants.map(([src, w]) => `${src} ${w}w`).join(', ');
  const src = img.variants[img.variants.length - 1][0];
  return `<img class="${cls}" src="${esc(src)}" srcset="${esc(srcset)}" sizes="${esc(sizes)}" width="${img.w}" height="${img.h}" alt="${esc(img.alt)}" loading="${loading}" decoding="async">`;
}

// ---------------------------------------------------------------- head
function head() {
  const person = {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: D.profile.name,
    alternateName: 'Vasu',
    jobTitle: D.profile.role,
    worksFor: { '@type': 'Organization', name: D.profile.company },
    url: D.SITE.url,
    image: `${D.SITE.url}assets/img/vasu-photo-800.webp`,
    sameAs: [D.contact.github],
    knowsAbout: [...new Set(D.skillGroups.flatMap((g) => g.items.filter((i) => i.level === 'applied').map((i) => techName(i.tech))))]
  };
  return html`<!DOCTYPE html>
<html lang="en-IN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(D.SITE.title)}</title>
<meta name="description" content="${esc(D.SITE.description)}">
<link rel="canonical" href="${esc(D.SITE.url)}">
<meta name="color-scheme" content="light dark">
<meta name="theme-color" content="#f4e6c8" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#1e1614" media="(prefers-color-scheme: dark)">
<meta property="og:type" content="profile">
<meta property="og:url" content="${esc(D.SITE.url)}">
<meta property="og:title" content="${esc(D.SITE.title)}">
<meta property="og:description" content="${esc(D.SITE.description)}">
<meta property="og:image" content="${esc(D.SITE.ogImage)}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="Penkey Sri Vasu: “I turn tangled workflows into dependable software.” Cartoon Vasu in his workshop.">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="favicon.svg" type="image/svg+xml">
<link rel="preload" href="assets/fonts/newsreader-var.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="assets/fonts/ibmplexsans-var.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="assets/fonts/newsreader-italic-400.woff2" as="font" type="font/woff2" crossorigin>
<link rel="modulepreload" href="assets/js/page-actions.js">
<link rel="modulepreload" href="assets/js/motion.js">
<link rel="stylesheet" href="assets/css/site.css">
<script src="assets/js/theme-init.js"></script>
<script type="module" src="assets/js/app.js"></script>
<script type="application/ld+json">${JSON.stringify(person).replace(/</g, '\\u003c')}</script>
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
`;
}

// ---------------------------------------------------------------- header
const LAMP_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true" width="20" height="20"><path d="M12 1v5" stroke="currentColor" stroke-width="1.6"/><path d="M7 6h10l3 7H4z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path class="lamp-ray" d="M12 16v2M7 16l-1.5 2M17 16l1.5 2" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>';
function header() {
  const links = [
    ['internship', 'Internship'], ['work', 'Projects'], ['lab', 'Lab'], ['skills', 'Skills'],
    ...(publishedArticles.length ? [['journal', 'Journal']] : []), ['contact', 'Contact']
  ];
  return html`<header class="site-header">
  <div class="wrap header-row">
    <a class="wordmark" href="#top" aria-label="Penkey Sri Vasu — back to top">${ART.vasuHead({ size: 40, cls: 'wordmark__face' })}<span class="wordmark__name">Vasu</span><span class="wordmark__sub">workshop</span></a>
    <nav class="site-nav" aria-label="Primary">
      <button class="nav-toggle" type="button" aria-expanded="false" aria-controls="nav-list"><span class="sr-only">Open </span>Menu</button>
      <ul id="nav-list" class="nav-list">
        ${map(links, ([id, label]) => `<li><a href="#${id}">${label}</a></li>`)}
        <li class="nav-list__cta"><a href="#recruiter" class="btn btn--small btn--ghost" data-recruiter-link data-mode-toggle>Recruiter mode</a></li>
      </ul>
    </nav>
    <div class="header-tools">
      <button type="button" class="btn btn--small btn--ask" data-ask-open aria-haspopup="dialog" hidden><span>Ask</span> <kbd class="kbd" data-kbd>Ctrl K</kbd></button>
      <button type="button" class="icon-btn" data-theme-toggle aria-label="Switch to the night workshop" hidden>${LAMP_ICON}</button>
    </div>
  </div>
</header>
<p class="mode-bar" data-mode-bar><span>Recruiter mode: the essentials first, no illustrations or animation.</span> <button type="button" class="btn btn--small btn--ghost" data-mode-exit>Back to the workshop</button></p>
`;
}

// ---------------------------------------------------------------- hero
function hero() {
  const p = D.profile;
  return html`<section id="top" class="hero" aria-labelledby="hero-title">
  <div class="wrap hero__grid">
    <div class="hero__title">
      <p class="kicker"><span class="kicker__chip">Now playing</span> ${esc(p.name)} <span aria-hidden="true">—</span> ${esc(p.role)}, ${esc(p.companyShort)}</p>
      <h1 id="hero-title" class="display">I turn tangled workflows into <em>dependable software.</em></h1>
    </div>
    <figure class="hero__stage scene" data-scene="hero">
      <div class="scene__frame">
        ${ART.heroScene()}
        <p class="bubble" data-bubble aria-live="polite"></p>
      </div>
      <figcaption class="caption"><span class="caption__tag">Scene 1</span> The workshop. Illustration: cartoon Vasu, with Pip and Bolt, the workshop mascots. <button type="button" class="link-btn" data-poke hidden>Say hello</button> <button type="button" class="link-btn" data-anim-toggle aria-pressed="false" hidden>Pause animation</button></figcaption>
    </figure>
    <div class="hero__body">
      <p class="lede">${esc(p.intro)}</p>
      <div class="hero__actions">
        <a class="btn btn--ink" href="#work">See the projects</a>
        <a class="btn btn--ghost" href="#recruiter" data-recruiter-link data-mode-toggle>Recruiter mode</a>
        <a class="link-download" href="${esc(D.SITE.resume.href)}" download="${esc(D.SITE.resume.downloadName)}">Résumé <span class="muted">(PDF)</span></a>
      </div>
      <dl class="index-card" aria-label="Currently">
        ${map(p.currently, (c) => `<div><dt>${esc(c.label)}</dt><dd>${esc(c.value)}</dd></div>`)}
      </dl>
      <p class="hero__hint" data-ask-hint hidden>Questions? Press <kbd class="kbd" data-kbd>Ctrl K</kbd> to ask mini-Vasu. Answers come only from what this site documents.</p>
    </div>
  </div>
</section>
`;
}

// ---------------------------------------------------------------- internship
function internship() {
  const e = D.experience[0];
  const order = ['research', 'exploration', 'proposal', 'poc', 'implementation', 'testing', 'production'];
  const used = new Set(e.streams.map((s) => s.stage));
  return html`<section id="internship" class="section section--ink" aria-labelledby="internship-title">
  <div class="wrap internship">
    <div class="internship__intro">
      <p class="kicker kicker--light">Current role</p>
      <h2 id="internship-title" class="h2">${esc(e.role)} at ${esc(e.org)} <span class="nowrap">(${esc(e.orgShort)})</span></h2>
      <p>${esc(e.summary)}</p>
      <figure class="scene scene--intern" data-scene="intern"><div class="scene__frame">${ART.internshipScene()}</div></figure>
      <p class="note-box"><strong>On confidentiality.</strong> ${esc(e.confidentiality)}</p>
    </div>
    <div class="internship__body">
      <figure class="stage-track" aria-labelledby="stage-cap">
        <figcaption id="stage-cap" class="mono-label">Where my internship work sits on the path from idea to production</figcaption>
        <ol class="stage-track__list">
          ${map(order, (s) => `<li class="stage-track__step${used.has(s) ? ' is-used' : ''}${s === 'production' ? ' is-never' : ''}"><svg class="stage-track__icon" viewBox="0 0 32 32" width="32" height="32" aria-hidden="true">${ART.STAGE_ICON[s]}</svg><span class="stage-track__label">${esc(D.STAGES[s].label)}</span><span class="sr-only">${used.has(s) ? ' — includes current work' : s === 'production' ? ' — none of the internship work is described as production' : ' — no current work at this stage'}</span></li>`)}
        </ol>
        <p class="stage-track__note">Lit stations show stages my current work reaches. The production station is crossed out: I don't describe any of it as production.</p>
      </figure>
      <ul class="ledger" aria-label="Internship workstreams">
        ${map(e.streams, (s) => `<li class="ledger__row"><div class="ledger__stage">${stage(s.stage)}</div><div><h3 class="ledger__title">${esc(s.title)}</h3><p>${esc(s.text)}</p></div></li>`)}
      </ul>
    </div>
  </div>
</section>
`;
}

// ---------------------------------------------------------------- architecture diagram
function architecture(p) {
  const a = p.architecture;
  const nodeName = (id) => a.nodes.find((n) => n.id === id)?.label || id;
  const inbound = (id) => a.nodes.filter((n) => n.links.includes(id)).map((n) => n.label);
  return html`<div class="arch" data-arch="${esc(p.id)}">
  <p class="arch__summary">${esc(a.summary)}</p>
  <div class="arch__diagram" role="group" aria-label="${esc(p.name)} architecture components. Select a component to see its responsibility and connections.">
    ${map(a.layers, (layer, li) => `<div class="arch__layer"><p class="arch__layer-name">${esc(layer)}</p>${map(a.nodes.filter((n) => n.layer === li), (n) => `<button type="button" class="arch__node" data-node="${esc(n.id)}" data-links="${esc(n.links.join(' '))}" aria-pressed="false" aria-controls="arch-detail-${esc(p.id)}" disabled>${esc(n.label)}</button>`)}</div>`)}
  </div>
  <div class="arch__detail" id="arch-detail-${esc(p.id)}" aria-live="polite"></div>
  <dl class="arch__list">
    ${map(a.nodes, (n) => `<div class="arch__item" data-node-detail="${esc(n.id)}"><dt>${esc(n.label)} ${evMark(n.evidence)}</dt><dd><p>${esc(n.role)}</p>${n.links.length ? `<p class="arch__rel"><span class="mono-label">Calls</span> ${esc(n.links.map(nodeName).join(', '))}</p>` : ''}${inbound(n.id).length ? `<p class="arch__rel"><span class="mono-label">Called by</span> ${esc(inbound(n.id).join(', '))}</p>` : ''}<p class="arch__where"><span class="mono-label">Source</span> <code>${esc(n.where)}</code></p></dd></div>`)}
  </dl>
</div>`;
}

// ---------------------------------------------------------------- project visuals
const replay = '<button type="button" class="scene-replay" data-replay hidden>Replay scene</button>';
const VISUAL = {
  docsign: (p) => `<div class="visual visual--doc scene" data-scene="docsign">${ART.projectBackdrop('docsign')}<div class="doc-sheet">${picture(p.image, '(min-width: 1100px) 1000px, 92vw', 'shot')}<div class="doc-sheet__sign" aria-hidden="true">${ART.SIGNATURE}<span class="mono-label">signed · audit entry written</span>${ART.STAMP}</div></div>${ART.PEN}${replay}</div>`,
  civilianshield: (p) => `<div class="visual visual--map scene" data-scene="civilianshield">${ART.projectBackdrop('civilianshield')}<div class="phone">${picture(p.image, '(min-width: 960px) 300px, 70vw', 'shot')}</div><p class="visual__coord mono-label" aria-hidden="true">lat/long from the Geolocation API</p>${replay}</div>`,
  skillgap: (p) => `<div class="visual visual--sets scene" data-scene="skillgap">${ART.projectBackdrop('skillgap')}<div class="sets__shot">${picture(p.image, '(min-width: 960px) 300px, 70vw', 'shot')}</div>${replay}</div>`,
  aicode: (p) => `<div class="visual visual--diff scene" data-scene="aicode"><div class="diff-col"><pre class="diff" aria-hidden="true"><span class="d-">- const r = await review(code)</span>
<span class="d+">+ const r = await Promise.all(</span>
<span class="d+">+   agents.map((a) =&gt; a.run(code, ctx))</span>
<span class="d+">+ )</span></pre>${ART.projectBackdrop('aicode')}</div><div class="diff__shot">${picture(p.image, '(min-width: 1100px) 620px, 92vw', 'shot')}</div>${replay}</div>`
};

function project(p, i) {
  const verified = p.stack.filter((s) => s.evidence === 'repo');
  const other = p.stack.filter((s) => s.evidence !== 'repo');
  return html`<article id="project-${esc(p.id)}" class="case case--${esc(p.id)}" aria-labelledby="project-${esc(p.id)}-title">
  ${VISUAL[p.id](p)}
  <div class="case__text">
    <p class="kicker"><span class="kicker__chip">Set ${i + 1}</span> ${esc(p.kind)} · ${esc(p.year)} · ${stage(p.stage)}</p>
    <h3 id="project-${esc(p.id)}-title" class="h3">${esc(p.name)}</h3>
    <p class="case__tagline">${esc(p.tagline)}</p>
    <dl class="facts">
      <div><dt>Problem</dt><dd>${esc(p.problem)}</dd></div>
      <div><dt>My part</dt><dd>${esc(p.contribution)}</dd></div>
    </dl>
    <p class="case__stack"><span class="mono-label">Verified in code</span> ${esc(verified.map((s) => techName(s.tech)).join(' · '))}${other.length ? `<br><span class="mono-label">Not verifiable in code</span> ${esc(other.map((s) => techName(s.tech)).join(' · '))}` : ''}</p>
    <p class="case__links">${ext(p.links.repo, 'Source code')}${p.links.repo2 ? ext(p.links.repo2, 'Earlier Java version') : ''}${ext(p.links.demo, 'Live demo')}</p>
  </div>
  <div class="case__files">
    <details class="panel" data-panel="overview">
      <summary><span class="panel__title">How it works</span><span class="panel__hint">solution, logic, lessons</span></summary>
      <div class="panel__body cols">
        <div><h4 class="h4">Solution</h4><p>${esc(p.solution)}</p><h4 class="h4">Logic worth noting</h4><ul>${map(p.logic, (x) => `<li>${esc(x)}</li>`)}</ul></div>
        <div><h4 class="h4">What I learned</h4><ul>${map(p.lessons, (x) => `<li>${esc(x)}</li>`)}</ul><h4 class="h4">Good interview topics</h4><ul>${map(p.discuss, (x) => `<li>${esc(x)}</li>`)}</ul></div>
      </div>
    </details>
    <details class="panel" data-panel="architecture">
      <summary><span class="panel__title">Architecture</span><span class="panel__hint">interactive diagram</span></summary>
      <div class="panel__body">${architecture(p)}</div>
    </details>
    <details class="panel" data-panel="evidence">
      <summary><span class="panel__title">Evidence &amp; limitations</span><span class="panel__hint">what the code shows, what it doesn't</span></summary>
      <div class="panel__body cols">
        <div>
          <h4 class="h4">Evidence</h4>
          <table class="evidence-table"><caption class="sr-only">Technologies and where they can be verified</caption><thead><tr><th scope="col">Technology</th><th scope="col">Evidence</th><th scope="col">Where</th></tr></thead><tbody>
          ${map(p.stack, (s) => `<tr><td>${esc(techName(s.tech))}</td><td>${evMark(s.evidence)}</td><td><code>${esc(s.where)}</code></td></tr>`)}
          </tbody></table>
        </div>
        <div>
          <h4 class="h4">Security</h4><ul>${map(p.security, (x) => `<li>${esc(x)}</li>`)}</ul>
          <h4 class="h4">Testing</h4><ul>${map(p.testing, (x) => `<li>${esc(x)}</li>`)}</ul>
          <h4 class="h4">Known limitations</h4><ul class="limits">${map(p.limitations, (x) => `<li>${esc(x)}</li>`)}</ul>
        </div>
      </div>
    </details>
  </div>
</article>
`;
}

function work() {
  return html`<section id="work" class="section" aria-labelledby="work-title">
  <div class="wrap">
    <header class="section-head">
      <p class="kicker">Selected work</p>
      <h2 id="work-title" class="h2">Four projects, four sets. All with public code.</h2>
      <p class="section-head__lede">Each case file separates what the code shows from what I've only stated. Where an earlier description of mine went further than the code, I say so in the limitations.</p>
    </header>
    ${map(D.projects, project)}
  </div>
</section>
`;
}

// ---------------------------------------------------------------- story
function story() {
  return html`<section id="story" class="section" aria-labelledby="story-title">
  <div class="wrap story">
    <div class="story__figures">
      <figure class="polaroid">
        <img src="assets/img/vasu-photo-800.webp" srcset="assets/img/vasu-photo-480.webp 480w, assets/img/vasu-photo-800.webp 800w" sizes="(min-width: 960px) 300px, 60vw" width="800" height="800" loading="lazy" decoding="async" alt="Photograph of Penkey Sri Vasu: curly hair, beard, dark blazer over a white shirt, outdoors.">
        <figcaption class="caption"><span class="caption__tag">Fig. 1</span> Photograph.</figcaption>
      </figure>
      <figure class="polaroid polaroid--toon">
        ${ART.vasuHead({ size: 300, cls: 'story__toon' })}
        <figcaption class="caption"><span class="caption__tag">Fig. 2</span> Illustration, not a photograph: the cartoon Vasu used across this site.</figcaption>
      </figure>
    </div>
    <div class="story__text">
      <p class="kicker">How I got here</p>
      <h2 id="story-title" class="h2">Curiosity first, then evidence.</h2>
      ${map(D.story, (para) => `<p>${esc(para)}</p>`)}
      <h3 class="h4 method__title">How I work through a problem</h3>
      <ol class="method">
        ${map(D.method, (m) => `<li class="method__step"><h4 class="method__name">${esc(m.title)}</h4><p>${esc(m.text)}</p></li>`)}
      </ol>
    </div>
  </div>
</section>
`;
}

// ---------------------------------------------------------------- interlude
function interlude() {
  return html`<section class="interlude" aria-labelledby="interlude-title">
  <div class="wrap interlude__inner">
    <h2 id="interlude-title" class="interlude__title">From the Bay of Bengal to a notebook grid.</h2>
    <figure class="interlude__art scene" data-scene="journey">
      ${ART.journey()}
      <figcaption class="caption caption--light">Hometown on the east coast; university on the west. About 1,100 km apart in a straight line.</figcaption>
    </figure>
  </div>
</section>
`;
}

// ---------------------------------------------------------------- lab
function lab() {
  return html`<section id="lab" class="section section--lab" aria-labelledby="lab-title">
  <div class="wrap">
    <header class="section-head section-head--wide">
      <div>
        <p class="kicker">Automation lab</p>
        <h2 id="lab-title" class="h2">Two working experiments, on purpose small.</h2>
        <p class="section-head__lede">They show how I reason about automation. Both run entirely in your browser on <strong>synthetic data</strong>. Neither is connected to any company system, account, customer or payment provider.</p>
      </div>
      <figure class="scene scene--lab" data-scene="lab"><div class="scene__frame">${ART.labScene()}</div></figure>
    </header>
    <div class="lab">
      <article class="experiment" id="exp-gateway" aria-labelledby="exp-gateway-title">
        <p class="exp-tags">${stage('poc')}<span class="tag tag--synthetic">Synthetic data</span></p>
        <h3 id="exp-gateway-title" class="h3">Gateway decision matrix</h3>
        <p>When I compare payment providers, the decision depends on what the business weights most. Change the weights and watch the ranking and its explanation change. The providers and their scores are invented placeholders, not assessments of real companies.</p>
        <p class="aside-note">At PACPL I research real providers such as Razorpay and Zoho Payments. Those findings are internal, so this tool demonstrates the method only.</p>
        <div class="flasks" data-flasks aria-hidden="true"></div>
        <div class="matrix" data-matrix>
          <noscript><p class="noscript-note">This experiment needs JavaScript. The method: score each provider 1–5 per criterion, multiply by the weight you choose, and compare the totals together with the criteria that decided them.</p></noscript>
        </div>
      </article>
      <article class="experiment" id="exp-webhook" aria-labelledby="exp-webhook-title">
        <p class="exp-tags">${stage('poc')}<span class="tag tag--synthetic">Synthetic events</span></p>
        <h3 id="exp-webhook-title" class="h3">Payment webhook simulator</h3>
        <p>Payment webhooks arrive late, twice, out of order, or forged. Choose what goes wrong, run the handler, and read its log: signature check, idempotency, a state machine that never moves backwards, and retries with backoff.</p>
        <ol class="pipeline" data-pipeline aria-hidden="true"></ol>
        <div class="sim" data-sim>
          <noscript><p class="noscript-note">This simulator needs JavaScript. The design it demonstrates: verify the signature first, drop events already processed, only allow forward state transitions, and retry downstream calls with backoff.</p></noscript>
        </div>
      </article>
      <article class="experiment experiment--method" aria-labelledby="exp-method-title">
        <p class="exp-tags"><span class="tag">Method</span></p>
        <h3 id="exp-method-title" class="h3">How I evaluate an AI tool or a local model</h3>
        <div class="method-cols">
        <div>
        <ol class="checklist">
          <li><strong>Task first.</strong> Test on samples of the real task, not on the vendor's demo prompts.</li>
          <li><strong>Data handling.</strong> Where does input go, is it retained, and can it stay on our machines? This is the main reason to consider local models.</li>
          <li><strong>Fit to hardware.</strong> For local models: memory needed, speed on the target machine, and whether quality survives quantisation.</li>
          <li><strong>Failure behaviour.</strong> Timeouts, rate limits, malformed output. Is there a safe fallback?</li>
          <li><strong>Cost and licence.</strong> Per-call pricing at realistic volume, and licence terms for commercial use.</li>
        </ol>
        </div>
        <div>
        <h3 class="h4">How I use AI assistants when writing code</h3>
        <ul class="checklist checklist--plain">
          <li>I write the specification and the tests' intent myself.</li>
          <li>Generated code is reviewed line by line, like a colleague's pull request.</li>
          <li>Nothing ships without running the tests, including failure cases.</li>
        </ul>
        </div>
        </div>
      </article>
    </div>
  </div>
</section>
`;
}

// ---------------------------------------------------------------- skills
function skills() {
  const marker = (lvl) => `<span class="lvl lvl--${lvl}" aria-hidden="true"></span>`;
  const all = D.skillGroups.flatMap((g) => g.items.map((i) => i.tech));
  return html`<section id="skills" class="section" aria-labelledby="skills-title">
  <div class="wrap">
    <header class="section-head section-head--wide section-head--tools">
      <div>
        <p class="kicker">The toolkit</p>
        <h2 id="skills-title" class="h2">No percentages. Pick a tool to see the work behind it.</h2>
        <ul class="legend" aria-label="Legend">
          ${map(Object.entries(D.LEVELS), ([k, v]) => `<li>${marker(k)}<strong>${esc(v.label)}</strong> <span class="muted">— ${esc(v.note)}</span></li>`)}
        </ul>
      </div>
      <div class="scene scene--toolbox" data-scene="toolbox">${ART.toolboxScene()}</div>
    </header>
    <div class="skills">
      <div class="skills__groups">
        ${map(D.skillGroups, (g) => `<div class="skill-group"><h3 class="mono-label"><svg class="tool-icon" viewBox="0 0 32 32" width="26" height="26" aria-hidden="true">${ART.TOOL_ICON[g.id] || ''}</svg>${esc(g.label)}</h3><ul class="chips">${map(g.items, (i) => `<li><a class="chip chip--${i.level}" href="#skill-${esc(i.tech)}" data-skill="${esc(i.tech)}">${marker(i.level)}${esc(techName(i.tech))}<span class="sr-only"> — ${esc(D.LEVELS[i.level].label)}</span></a></li>`)}</ul></div>`)}
      </div>
      <div class="skills__viewer" data-skill-viewer aria-live="polite">
        <p class="skills__placeholder">Pick a tool from the rack to see the projects and internship work that use it.</p>
      </div>
    </div>
    <details class="skills__index">
      <summary>Evidence index for every skill</summary>
      <div class="skills__index-list">
        ${map(all, (id) => {
          const ev = skillEvidence(id);
          return `<div class="skill-detail" id="skill-${esc(id)}" data-skill-detail="${esc(id)}" tabindex="-1"><h4 class="h4">${esc(ev.name)} <span class="muted">· ${esc(ev.levelLabel)}</span></h4>${ev.note ? `<p class="muted">${esc(ev.note)}</p>` : ''}${ev.projects.length ? `<ul>${map(ev.projects, (x) => `<li><a href="#project-${esc(x.id)}">${esc(x.name)}</a> — ${esc(D.EVIDENCE[x.evidence].label)}: <code>${esc(x.where)}</code></li>`)}</ul>` : ''}${ev.internship.length ? `<p>PACPL internship: ${esc(ev.internship.map((s) => `${s.title} (${D.STAGES[s.stage].label})`).join('; '))}</p>` : ''}${ev.thisSite ? `<p>Also used to build <a href="${esc(D.thisSite.repo)}" rel="noopener" target="_blank">this portfolio<span class="sr-only"> (opens in a new tab)</span></a>.</p>` : ''}${!ev.projects.length && !ev.internship.length && !ev.thisSite ? '<p>No project evidence on this site yet.</p>' : ''}</div>`;
        })}
      </div>
    </details>
  </div>
</section>
`;
}

// ---------------------------------------------------------------- recruiter
function recruiter() {
  const intern = ['How do you compare payment providers without bias?', 'How do you decide whether a process is worth automating?'];
  return html`<section id="recruiter" class="section section--brief" aria-labelledby="recruiter-title">
  <div class="wrap">
    <header class="section-head">
      <p class="kicker">Recruiter mode</p>
      <h2 id="recruiter-title" class="h2">The two-minute version.</h2>
      <p class="section-head__lede">Pick a role. The matching is deterministic and explained: no AI, no scores out of 100, no hiring verdicts. It works even if the assistant is offline.</p>
    </header>
    <div class="brief">
      <aside class="brief__card" aria-label="Candidate summary">
        <div class="brief__id"><img class="brief__photo" src="assets/img/vasu-photo-480.webp" width="480" height="480" loading="lazy" decoding="async" alt="Photograph of Penkey Sri Vasu."><h3 class="h4">${esc(D.profile.name)}</h3></div>
        <p>${esc(D.profile.summary)}</p>
        <dl class="brief__facts">
          <div><dt>Current role</dt><dd>${esc(D.profile.role)}, ${esc(D.profile.company)} (${esc(D.profile.companyShort)})</dd></div>
          <div><dt>Education</dt><dd>${esc(D.education[0].level)}, ${esc(D.education[0].institution)} · ${esc(D.education[0].period)} · ${esc(D.education[0].detail)}</dd></div>
          <div><dt>Languages</dt><dd>${esc(D.profile.languages.join(', '))}</dd></div>
          <div><dt>Contact</dt><dd><a href="mailto:${esc(D.contact.email)}">${esc(D.contact.email)}</a></dd></div>
        </dl>
        <p class="brief__actions"><a class="btn btn--ink btn--small" href="${esc(D.SITE.resume.href)}" download="${esc(D.SITE.resume.downloadName)}">Download résumé</a> ${ext(D.contact.github, 'GitHub', 'btn btn--ghost btn--small')}</p>
        <p class="muted small">The résumé PDF doesn't yet mention the internship; this page is the current source.</p>
      </aside>
      <div class="brief__match">
        <fieldset class="role-picker">
          <legend class="mono-label">Hiring for</legend>
          ${map(D.roles, (r, i) => `<label class="role-pill"><input type="radio" name="role" value="${esc(r.id)}" id="role-${esc(r.id)}"${i === 0 ? ' checked' : ''}><span>${esc(r.label)}</span></label>`)}
        </fieldset>
        ${map(D.roles, (r) => {
          const rank = rankProjectsForRole(r.id);
          const top = rank.results.slice(0, 2);
          const topics = [...D.projects.find((p) => p.id === top[0].id).discuss.slice(0, 3), ...(r.id === 'ai' ? intern : intern.slice(1))];
          return `<div class="role-panel" data-role-panel="${esc(r.id)}" id="panel-${esc(r.id)}">
          <h3 class="h4">${esc(r.label)}</h3>
          <p>${esc(r.pitch)}</p>
          <ol class="matches">${map(top, (m, i) => {
            const p = D.projects.find((x) => x.id === m.id);
            return `<li class="match"><p class="match__head"><span class="mono-label">${i === 0 ? 'Start with' : 'Then'}</span> <a href="#project-${esc(p.id)}" class="match__name">${esc(p.name)}</a></p><p class="match__why">Matches ${m.verified.length} role signal${m.verified.length === 1 ? '' : 's'} verified in public code: ${esc(m.verified.map(techName).join(', '))}${m.selfReported.length ? `; plus ${esc(m.selfReported.map(techName).join(', '))} (self-reported)` : ''}.</p><p class="match__links">${ext(p.links.repo, 'Code')}${ext(p.links.demo, 'Demo')}<a href="#project-${esc(p.id)}" data-open-panel="${esc(p.id)}:architecture">Architecture</a></p></li>`;
          })}</ol>
          <h4 class="h4">Worth asking about</h4>
          <ul>${map(topics, (t) => `<li>${esc(t)}</li>`)}</ul>
          <p class="rule"><span class="mono-label">How this is ranked</span> ${esc(rank.rule)}</p>
        </div>`;
        })}
      </div>
    </div>
  </div>
</section>
`;
}

// ---------------------------------------------------------------- credentials
function credentials() {
  return html`<section id="credentials" class="section" aria-labelledby="cred-title">
  <div class="wrap creds">
    <div>
      <p class="kicker">Education</p>
      <h2 id="cred-title" class="h2">Education &amp; certifications</h2>
      <ol class="edu">${map(D.education, (e) => `<li><h3 class="h4">${esc(e.level)}</h3><p>${esc(e.institution)}</p><p class="mono-label">${esc(e.period)} · ${esc(e.detail)}</p></li>`)}</ol>
    </div>
    <div class="cert-frame">
      <table class="cert-table">
        <caption class="mono-label">Certifications</caption>
        <thead><tr><th scope="col">Certification</th><th scope="col">Issuer</th><th scope="col">Credential ID</th></tr></thead>
        <tbody>${map(D.certifications, (c) => `<tr><th scope="row">${esc(c.name)}<span class="cert-type">${esc(c.type)}</span></th><td>${esc(c.issuer)}</td><td>${c.credentialId ? `<code>${esc(c.credentialId)}</code>` : '<span class="muted">—</span>'}</td></tr>`)}</tbody>
      </table>
      <p class="muted small">Forage programmes are virtual job simulations, not employment.</p>
    </div>
  </div>
</section>
`;
}

// ---------------------------------------------------------------- journal (hidden until real articles exist)
function journal() {
  if (!publishedArticles.length) return '';
  const block = (b) => {
    if (b.type === 'h') return `<h4 class="h4">${esc(b.text)}</h4>`;
    if (b.type === 'code') return `<pre class="code"><code data-lang="${esc(b.lang || '')}">${esc(b.text)}</code></pre>`;
    if (b.type === 'list') return `<ul>${map(b.items, (x) => `<li>${esc(x)}</li>`)}</ul>`;
    return `<p>${esc(b.text)}</p>`;
  };
  const sorted = [...publishedArticles].sort((a, b) => b.date.localeCompare(a.date));
  return html`<section id="journal" class="section" aria-labelledby="journal-title">
  <div class="wrap">
    <header class="section-head"><p class="kicker">Engineering journal</p><h2 id="journal-title" class="h2">Notes worth keeping.</h2></header>
    ${map(sorted, (a) => `<article class="article" id="journal-${esc(a.slug)}"><p class="kicker"><time datetime="${esc(a.date)}">${esc(a.date)}</time> · ${esc(a.topic)}</p><h3 class="h3">${esc(a.title)}</h3><p class="lede">${esc(a.summary)}</p><details class="panel"><summary><span class="panel__title">Read the article</span></summary><div class="panel__body">${map(a.body || [], block)}${a.related?.length ? `<p class="mono-label">Related: ${map(a.related, (id) => `<a href="#project-${esc(id)}">${esc(D.projects.find((p) => p.id === id)?.name || id)}</a> `)}</p>` : ''}</div></details></article>`)}
  </div>
</section>
`;
}

// ---------------------------------------------------------------- contact + footer
function contactSection() {
  return html`<section id="contact" class="section section--contact" aria-labelledby="contact-title">
  <div class="wrap contact">
    <figure class="scene scene--contact" data-scene="contact"><div class="scene__frame">${ART.contactScene()}</div></figure>
    <div class="contact__text">
    <p class="kicker">Curtain call</p>
    <h2 id="contact-title" class="display display--contact">Write to me.</h2>
    <p class="contact__email"><a href="mailto:${esc(D.contact.email)}">${esc(D.contact.email)}</a> <button type="button" class="btn btn--small btn--ghost" data-copy="${esc(D.contact.email)}" hidden>Copy email</button></p>
    <p class="contact__links">${ext(D.contact.github, 'GitHub · pvasu9055-hash')}<a href="${esc(D.contact.portfolio)}">vasutech.online</a><a href="${esc(D.SITE.resume.href)}" download="${esc(D.SITE.resume.downloadName)}">Résumé (PDF)</a></p>
    <p class="muted">Open to software engineering and AI automation roles. Email is the quickest way to reach me.</p>
    </div>
  </div>
</section>
<footer class="site-footer">
  <div class="wrap footer-row">
    <p>© 2026 ${esc(D.profile.name)}</p>
    <p>Hand-built without a framework. No trackers. <a href="${esc(D.thisSite.repo)}" rel="noopener" target="_blank">Source on GitHub<span class="sr-only"> (opens in a new tab)</span></a>. Updated <time datetime="${BUILD_DATE}">${esc(new Date(`${BUILD_DATE}T00:00:00Z`).toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' }))}</time>.</p>
  </div>
</footer>
<div class="toast" role="status" aria-live="polite" data-toast></div>
<div class="iris" aria-hidden="true"><div class="iris__hole"></div></div>
`;
}

function assistantShell() {
  return html`<button type="button" class="ask-fab" data-ask-open aria-haspopup="dialog" hidden>${ART.vasuHead({ size: 40, cls: 'mini-vasu' })}<span>Ask about my work</span></button>
<dialog class="assistant" aria-labelledby="assistant-title" data-assistant>
  <div class="assistant__head">
    ${ART.vasuHead({ size: 56, cls: 'mini-vasu assistant__face' })}
    <div class="assistant__heading"><h2 id="assistant-title" class="assistant__title">Ask mini-Vasu</h2><p class="assistant__sub">Answers come from this site's data. AI is only used when a question needs it.</p></div>
    <button type="button" class="icon-btn" data-ask-close aria-label="Close assistant"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg></button>
  </div>
  <div class="assistant__log" data-log role="log" aria-live="polite" aria-relevant="additions"></div>
  <form class="assistant__form" data-ask-form autocomplete="off">
    <label for="ask-input" class="sr-only">Ask a question or search the portfolio</label>
    <div class="assistant__inputrow">
      <input id="ask-input" name="q" type="text" maxlength="1000" placeholder="Ask a question, or search projects and skills…" role="combobox" aria-expanded="false" aria-controls="ask-results" aria-autocomplete="list" required>
      <button type="submit" class="btn btn--ink btn--small">Ask</button>
    </div>
    <ul id="ask-results" class="assistant__results" role="listbox" aria-label="Matching parts of the portfolio" hidden></ul>
  </form>
</dialog>
`;
}

export function renderPage() {
  return [
    head(), header(),
    '<main id="main">\n', hero(), internship(), work(), story(), interlude(), lab(), skills(), recruiter(), credentials(), journal(), '</main>\n',
    contactSection(), assistantShell(),
    '</body>\n</html>\n'
  ].join('');
}

export function renderSitemap() {
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url><loc>${D.SITE.url}</loc><lastmod>${BUILD_DATE}</lastmod></url>\n</urlset>\n`;
}

export function renderRobots() {
  return `User-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: ${D.SITE.url}sitemap.xml\n`;
}

const OUTPUTS = { 'index.html': renderPage, 'sitemap.xml': renderSitemap, 'robots.txt': renderRobots };

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const check = process.argv.includes('--check');
  let stale = [];
  for (const [file, fn] of Object.entries(OUTPUTS)) {
    const target = path.join(ROOT, file);
    const next = fn();
    if (check) {
      let cur = '';
      try { cur = readFileSync(target, 'utf8'); } catch { /* missing */ }
      if (cur !== next) stale.push(file);
    } else {
      writeFileSync(target, next);
      console.log(`wrote ${file} (${next.length.toLocaleString()} bytes)`);
    }
  }
  if (check && stale.length) {
    console.error(`Generated files are stale: ${stale.join(', ')}. Run: npm run generate`);
    process.exit(1);
  }
}
