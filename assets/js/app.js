// ============================================================
// Progressive enhancement for the pre-rendered page.
// Everything readable already exists in the HTML; this module adds
// interaction. If it fails to load, the page stays fully usable, and each
// feature is initialised in isolation so one failure can't disable the rest.
// ============================================================
import { openCaseStudy, navigateTo, toast, scrollToEl, reducedMotion } from './page-actions.js';
import { initScenes, initHero, initJourney, initIris, initMotionToggle } from './motion.js';

const root = document.documentElement;
const $ = (sel, ctx = document) => ctx.querySelector(sel);
const $$ = (sel, ctx = document) => [...ctx.querySelectorAll(sel)];

function feature(name, init) {
  try {
    init();
  } catch (err) {
    console.error(`[${name}] failed to initialise`, err);
  }
}

root.classList.add('js'); // normally already set by theme-init.js

// ---------------------------------------------------------------- shared helpers
const viewer = $('[data-skill-viewer]');
export function showSkill(id, { focus = false } = {}) {
  const src = document.getElementById(`skill-${id}`);
  if (!src || !viewer) return false;
  viewer.replaceChildren(...[...src.childNodes].map((c) => c.cloneNode(true)));
  viewer.classList.remove('is-new');
  void viewer.offsetWidth;
  viewer.classList.add('is-new');
  $$('[data-skill]').forEach((c) => c.setAttribute('aria-current', String(c.dataset.skill === id)));
  if (focus && window.matchMedia('(max-width: 960px)').matches) scrollToEl(viewer);
  return true;
}

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.className = 'sr-only';
    document.body.append(ta);
    ta.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch { ok = false; }
    ta.remove();
    return ok;
  }
}

// ---------------------------------------------------------------- JS-only controls
feature('reveal', () => {
  $$('[data-ask-open], [data-theme-toggle], [data-copy], [data-ask-hint]').forEach((el) => { el.hidden = false; });
  const isMac = /Mac|iPhone|iPad/.test(navigator.userAgentData?.platform || navigator.platform || navigator.userAgent);
  $$('[data-kbd]').forEach((k) => { k.textContent = isMac ? '⌘ K' : 'Ctrl K'; });
});

// ---------------------------------------------------------------- theme
feature('theme', () => {
  const btn = $('[data-theme-toggle]');
  if (!btn) return;
  const systemDark = window.matchMedia('(prefers-color-scheme: dark)');
  const effective = () => root.getAttribute('data-theme') || (systemDark.matches ? 'dark' : 'light');
  const sync = () => btn.setAttribute('aria-label', `Switch to the ${effective() === 'dark' ? 'day' : 'night'} workshop`);
  btn.addEventListener('click', () => {
    const next = effective() === 'dark' ? 'light' : 'dark';
    const apply = () => {
      root.setAttribute('data-theme', next);
      try { localStorage.setItem('theme', next); } catch { /* private mode: not persisted */ }
      sync();
    };
    // Lights on / lights off: the new theme spreads out from the lamp switch.
    if (document.startViewTransition && !reducedMotion() && !root.classList.contains('mode-recruiter')) {
      const r = btn.getBoundingClientRect();
      root.style.setProperty('--vt-x', `${Math.round(r.left + r.width / 2)}px`);
      root.style.setProperty('--vt-y', `${Math.round(r.top + r.height / 2)}px`);
      document.startViewTransition(apply);
    } else apply();
  });
  systemDark.addEventListener?.('change', sync);
  sync();
});

// ---------------------------------------------------------------- cartoon motion
feature('scenes', initScenes);
feature('hero', initHero);
feature('motion-toggle', initMotionToggle);
feature('journey', initJourney);
feature('iris', initIris);

// ---------------------------------------------------------------- copy email
feature('copy', () => {
  $$('[data-copy]').forEach((btn) => btn.addEventListener('click', async () => {
    const value = btn.getAttribute('data-copy');
    const label = btn.textContent;
    const ok = await copyText(value);
    toast(ok ? 'Email address copied.' : `Couldn't copy automatically. The address is ${value}`);
    if (ok) { btn.textContent = 'Copied'; setTimeout(() => { btn.textContent = label; }, 2000); }
  }));
});

// ---------------------------------------------------------------- architecture diagrams
feature('architecture', () => {
  for (const arch of $$('.arch')) {
    const nodes = $$('.arch__node', arch);
    const detail = $('.arch__detail', arch);
    nodes.forEach((n) => { n.disabled = false; }); // inert without JS; the list carries the content
    const select = (btn) => {
      const id = btn.dataset.node;
      const outbound = new Set((btn.dataset.links || '').split(' ').filter(Boolean));
      const inbound = new Set(nodes.filter((n) => (n.dataset.links || '').split(' ').includes(id)).map((n) => n.dataset.node));
      for (const n of nodes) {
        n.setAttribute('aria-pressed', String(n === btn));
        n.classList.toggle('is-linked', outbound.has(n.dataset.node) || inbound.has(n.dataset.node));
      }
      const src = $(`[data-node-detail="${CSS.escape(id)}"]`, arch);
      if (src && detail) {
        const h = document.createElement('h5');
        h.append(...[...src.querySelector('dt').childNodes].map((c) => c.cloneNode(true)));
        detail.replaceChildren(h, ...[...src.querySelector('dd').childNodes].map((c) => c.cloneNode(true)));
      }
    };
    nodes.forEach((n) => n.addEventListener('click', () => select(n)));
    arch.addEventListener('keydown', (e) => {
      if (!['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp'].includes(e.key) || !e.target.classList.contains('arch__node')) return;
      e.preventDefault();
      const i = nodes.indexOf(e.target);
      const next = nodes[(i + (e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : -1) + nodes.length) % nodes.length];
      next.focus();
      select(next);
    });
    if (nodes[0]) select(nodes[0]);
  }
});

// ---------------------------------------------------------------- skills explorer
feature('skills', () => {
  $$('[data-skill]').forEach((chip) => chip.addEventListener('click', (e) => {
    if (showSkill(chip.dataset.skill, { focus: true })) e.preventDefault();
  }));
  viewer?.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#project-"]');
    if (!a) return;
    e.preventDefault();
    const r = openCaseStudy(a.getAttribute('href').slice('#project-'.length), 'overview');
    if (r.ok) scrollToEl(r.article);
  });
});

// ---------------------------------------------------------------- recruiter mode / panel links
feature('recruiter', () => {
  $$('[data-recruiter-link]').forEach((a) => a.addEventListener('click', () => {
    setTimeout(() => $('.role-picker input:checked')?.focus({ preventScroll: true }), 450);
  }));
  document.addEventListener('click', (e) => {
    const link = e.target.closest('[data-open-panel]');
    if (!link) return;
    const [id, panel] = link.dataset.openPanel.split(':');
    const r = openCaseStudy(id, panel);
    if (r.ok) { e.preventDefault(); scrollToEl(r.el); }
  });
});

// ---------------------------------------------------------------- lab (lazy)
feature('lab', () => {
  const lab = $('#lab');
  if (!lab) return;
  const load = () => import('./lab.js').then((m) => m.initLab(lab)).catch((err) => console.error('[lab] failed to load', err));
  if (!('IntersectionObserver' in window)) { load(); return; }
  const io = new IntersectionObserver((entries) => {
    if (entries.some((en) => en.isIntersecting)) { io.disconnect(); load(); }
  }, { rootMargin: '600px 0px' });
  io.observe(lab);
});

// ---------------------------------------------------------------- assistant (lazy)
feature('assistant', () => {
  let assistant;
  const get = () => {
    if (!assistant) {
      assistant = import('./assistant.js')
        .then((m) => m.createAssistant({ openCaseStudy, navigateTo, showSkill, toast }))
        .catch((err) => { assistant = undefined; throw err; }); // allow a retry later
    }
    return assistant;
  };
  const failed = () => toast('The assistant could not load. Everything it knows is on this page.');
  const openIt = (opener) => get().then((a) => a.open(opener)).catch(failed);
  $$('[data-ask-open]').forEach((btn) => btn.addEventListener('click', () => openIt(btn)));
  document.addEventListener('keydown', (e) => {
    const typing = e.target.closest?.('input, textarea, select, [contenteditable="true"]');
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      get().then((a) => a.toggle(document.activeElement)).catch(failed);
    } else if (e.key === '/' && !typing && !e.metaKey && !e.ctrlKey && !e.altKey) {
      e.preventDefault();
      openIt(document.activeElement);
    }
  });
});
