// ============================================================
// Progressive enhancement for the pre-rendered page.
// Everything readable already exists in the HTML; this module adds
// interaction. If it fails to load, the page stays fully usable.
// ============================================================
import { openCaseStudy, navigateTo, toast, scrollToEl } from './page-actions.js';

const root = document.documentElement;
root.classList.add('js');
const $ = (sel, ctx = document) => ctx.querySelector(sel);
const $$ = (sel, ctx = document) => [...ctx.querySelectorAll(sel)];

// Reveal controls that only work with JavaScript.
$$('[data-ask-open], [data-theme-toggle], [data-copy], [data-ask-hint]').forEach((el) => { el.hidden = false; });
const isMac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
$$('[data-kbd]').forEach((k) => { k.textContent = isMac ? '⌘ K' : 'Ctrl K'; });

// ---------------------------------------------------------------- theme
const themeBtn = $('[data-theme-toggle]');
const systemDark = window.matchMedia('(prefers-color-scheme: dark)');
const effectiveTheme = () => root.getAttribute('data-theme') || (systemDark.matches ? 'dark' : 'light');
function syncThemeButton() {
  const next = effectiveTheme() === 'dark' ? 'light' : 'dark';
  themeBtn?.setAttribute('aria-label', `Switch to ${next} theme`);
}
themeBtn?.addEventListener('click', () => {
  const next = effectiveTheme() === 'dark' ? 'light' : 'dark';
  root.setAttribute('data-theme', next);
  try { localStorage.setItem('theme', next); } catch { /* not persisted */ }
  syncThemeButton();
});
systemDark.addEventListener?.('change', syncThemeButton);
syncThemeButton();

// ---------------------------------------------------------------- mobile nav
const navToggle = $('.nav-toggle');
const navList = $('#nav-list');
function setNav(open) {
  navList?.classList.toggle('is-open', open);
  navToggle?.setAttribute('aria-expanded', String(open));
}
navToggle?.addEventListener('click', () => setNav(navToggle.getAttribute('aria-expanded') !== 'true'));
navList?.addEventListener('click', (e) => { if (e.target.closest('a')) setNav(false); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && navToggle?.getAttribute('aria-expanded') === 'true') { setNav(false); navToggle.focus(); } });

// ---------------------------------------------------------------- copy email
async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.append(ta);
    ta.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch { ok = false; }
    ta.remove();
    return ok;
  }
}
$$('[data-copy]').forEach((btn) => btn.addEventListener('click', async () => {
  const value = btn.getAttribute('data-copy');
  const ok = await copyText(value);
  toast(ok ? 'Email address copied.' : `Couldn't copy automatically. The address is ${value}`);
  if (ok) { btn.textContent = 'Copied'; setTimeout(() => { btn.textContent = 'Copy email'; }, 2000); }
}));

// ---------------------------------------------------------------- architecture diagrams
for (const arch of $$('.arch')) {
  const nodes = $$('.arch__node', arch);
  const detail = $('.arch__detail', arch);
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
  // Arrow-key movement between components.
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

// ---------------------------------------------------------------- skills explorer
const viewer = $('[data-skill-viewer]');
function showSkill(id, { focus = false } = {}) {
  const src = document.getElementById(`skill-${id}`);
  if (!src || !viewer) return false;
  viewer.replaceChildren(...[...src.childNodes].map((c) => c.cloneNode(true)));
  $$('[data-skill]').forEach((c) => c.setAttribute('aria-current', String(c.dataset.skill === id)));
  if (focus && window.matchMedia('(max-width: 960px)').matches) scrollToEl(viewer);
  return true;
}
$$('[data-skill]').forEach((chip) => chip.addEventListener('click', (e) => {
  if (showSkill(chip.dataset.skill, { focus: true })) e.preventDefault();
}));
viewer?.addEventListener('click', (e) => {
  const a = e.target.closest('a[href^="#project-"]');
  if (!a) return;
  e.preventDefault();
  const id = a.getAttribute('href').slice('#project-'.length);
  const r = openCaseStudy(id, 'overview');
  if (r.ok) scrollToEl(r.article);
});
export { showSkill };

// ---------------------------------------------------------------- recruiter mode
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

// ---------------------------------------------------------------- lab (lazy)
const labEl = $('#lab');
if (labEl) {
  const loadLab = () => import('./lab.js').then((m) => m.initLab(labEl)).catch(() => { /* noscript text remains */ });
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      if (entries.some((en) => en.isIntersecting)) { io.disconnect(); loadLab(); }
    }, { rootMargin: '600px 0px' });
    io.observe(labEl);
  } else loadLab();
}

// ---------------------------------------------------------------- assistant (lazy)
let assistant;
async function getAssistant() {
  if (!assistant) assistant = import('./assistant.js').then((m) => m.createAssistant({ openCaseStudy, navigateTo, showSkill, toast }));
  return assistant;
}
async function openAssistant(opener, initial) {
  try {
    const a = await getAssistant();
    a.open(opener, initial);
  } catch {
    toast('The assistant could not load. Everything it knows is on this page.');
  }
}
$$('[data-ask-open]').forEach((btn) => btn.addEventListener('click', () => openAssistant(btn)));
document.addEventListener('keydown', (e) => {
  const typing = e.target.closest?.('input, textarea, select, [contenteditable="true"]');
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault();
    getAssistant().then((a) => a.toggle(document.activeElement)).catch(() => {});
  } else if (e.key === '/' && !typing && !e.metaKey && !e.ctrlKey && !e.altKey) {
    e.preventDefault();
    openAssistant(document.activeElement);
  }
});
