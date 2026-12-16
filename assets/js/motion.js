// ============================================================
// Cartoon motion controller.
// The artwork animates with CSS; this module only decides *when*:
//  - a scene's loops run only while it is on screen (.is-live), so
//    off-screen SVG never repaints;
//  - one-shot set pieces play the first time a scene enters (.is-played)
//    and can be replayed;
//  - the hero character reacts to clicks and follows the pointer;
//  - section navigation uses an iris wipe.
// Reduced motion and recruiter mode skip all of it. Nothing here is
// needed to read the page.
// ============================================================
import { reducedMotion } from './page-actions.js';

const root = document.documentElement;
const recruiter = () => root.classList.contains('mode-recruiter');
const $ = (sel, ctx = document) => ctx.querySelector(sel);
const $$ = (sel, ctx = document) => [...ctx.querySelectorAll(sel)];

// ---------------------------------------------------------------- scene lifecycle
const REST_AFTER_MS = 12000;
const liveHandlers = new Map(); // scene name → (live:boolean) => void

export function onSceneLive(name, fn) { liveHandlers.set(name, fn); }

export function initScenes() {
  const scenes = $$('.scene');
  if (!('IntersectionObserver' in window)) {
    scenes.forEach((s) => s.classList.add('is-live', 'is-played'));
    return;
  }
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      const el = e.target;
      el.classList.toggle('is-live', e.isIntersecting);
      if (e.isIntersecting && !el.classList.contains('is-played')) el.classList.add('is-played');
      liveHandlers.get(el.dataset.scene)?.(e.isIntersecting);
    }
  }, { threshold: 0.2 });
  scenes.forEach((s) => io.observe(s));

  // Rest: after a while without any input, visible scenes freeze on their
  // current frame (no repaints); any scroll, pointer or key wakes them.
  let restTimer;
  const wake = () => {
    if (root.classList.contains('is-resting-all')) {
      root.classList.remove('is-resting-all');
      scenes.forEach((s) => s.classList.remove('is-resting'));
    }
    clearTimeout(restTimer);
    restTimer = setTimeout(() => {
      root.classList.add('is-resting-all');
      scenes.forEach((s) => s.classList.add('is-resting'));
    }, REST_AFTER_MS);
  };
  for (const ev of ['scroll', 'pointermove', 'pointerdown', 'keydown', 'touchstart']) window.addEventListener(ev, wake, { passive: true });
  wake();

  const replays = $$('[data-replay]');
  if (reducedMotion()) return;
  replays.forEach((btn) => {
    btn.hidden = false;
    btn.addEventListener('click', () => {
      const s = btn.closest('.scene');
      s.classList.remove('is-played');
      void s.offsetWidth; // restart the CSS animations
      s.classList.add('is-played');
    });
  });
}

// ---------------------------------------------------------------- hero: poke + gaze
const LINES = [
  'Hi! I’m Vasu. This machine turns tangled workflows into tidy, checked steps.',
  'All four projects below have public code. Open any case file.',
  'In a hurry? Recruiter mode, top right, gives the two-minute version.',
  'Questions? Ask mini-Vasu, bottom right. He only answers from this site.'
];

export function initHero() {
  const v = document.getElementById('hero-vasu');
  const bubble = $('[data-bubble]');
  const btn = $('[data-poke]');
  if (!v || !bubble || !btn) return;
  let i = 0;
  let moodTimer;
  let bubbleTimer;
  const say = () => {
    bubble.textContent = LINES[i++ % LINES.length];
    bubble.classList.add('is-on');
    v.dataset.mood = 'grin';
    v.classList.remove('is-poked');
    void v.getBoundingClientRect();
    v.classList.add('is-poked');
    clearTimeout(moodTimer);
    clearTimeout(bubbleTimer);
    moodTimer = setTimeout(() => { v.dataset.mood = 'smile'; v.classList.remove('is-poked'); }, 900);
    bubbleTimer = setTimeout(() => bubble.classList.remove('is-on'), 5200);
  };
  btn.hidden = false;
  btn.addEventListener('click', say);
  // Clicking (or Enter/Space on) the agent opens the existing assistant.
  const ask = () => $('[data-ask-open]')?.click();
  v.addEventListener('click', ask);
  v.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); ask(); } });

  // The lever: one coordinated crank of the machine, and the mascots react.
  const lever = $('[data-lever]');
  const frame = v.closest('.scene__frame');
  let crankTimer;
  const crank = () => {
    setMotionPaused(false);
    frame.classList.remove('is-cranking');
    void frame.getBoundingClientRect();
    frame.classList.add('is-cranking');
    clearTimeout(crankTimer);
    crankTimer = setTimeout(() => frame.classList.remove('is-cranking'), 1800);
    clearTimeout(bubbleTimer);
    bubble.textContent = 'Lever pulled: one tangle in, three checked steps out. (Pip and Bolt did not expect that.)';
    bubble.classList.add('is-on');
    bubbleTimer = setTimeout(() => bubble.classList.remove('is-on'), 4200);
  };
  lever?.addEventListener('click', crank);
  lever?.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); crank(); } });

  let greeted = false;
  onSceneLive('hero', (live) => {
    if (live && !greeted && !recruiter()) { greeted = true; setTimeout(say, 900); }
    gaze(live);
  });

  // Pupils follow the pointer while the hero is on screen (fine pointers only).
  const fine = window.matchMedia('(pointer: fine)').matches;
  const head = $('.v-head, .ag-head', v);
  let raf = 0;
  let px = 0;
  let py = 0;
  const update = () => {
    raf = 0;
    const r = head.getBoundingClientRect();
    const dx = px - (r.left + r.width / 2);
    const dy = py - (r.top + r.height * 0.5);
    const d = Math.hypot(dx, dy) || 1;
    const k = Math.min(1, d / 260);
    v.style.setProperty('--lx', ((dx / d) * k).toFixed(2));
    v.style.setProperty('--ly', ((dy / d) * k).toFixed(2));
  };
  const onMove = (e) => { px = e.clientX; py = e.clientY; if (!raf) raf = requestAnimationFrame(update); };
  let listening = false;
  function gaze(live) {
    const want = live && fine && !reducedMotion();
    if (want === listening) return;
    listening = want;
    if (want) window.addEventListener('pointermove', onMove, { passive: true });
    else { window.removeEventListener('pointermove', onMove); cancelAnimationFrame(raf); raf = 0; }
  }
}

// ---------------------------------------------------------------- travel map (SMIL)
export function initJourney() {
  const motion = $('.traveller animateMotion');
  const svg = motion?.ownerSVGElement;
  if (!motion || !svg || typeof motion.beginElement !== 'function') return;
  let started = false;
  onSceneLive('journey', (live) => {
    if (reducedMotion()) return;
    if (live && !started) { started = true; motion.beginElement(); }
    if (live && !root.classList.contains('is-motion-paused')) svg.unpauseAnimations(); else svg.pauseAnimations();
  });
}

// ---------------------------------------------------------------- iris navigation
export function initIris() {
  const iris = $('.iris');
  if (!iris) return;
  let busy = false;
  document.addEventListener('click', (e) => {
    const a = e.target.closest?.('.site-nav a[href^="#"]:not([data-mode-toggle]), a.wordmark');
    if (!a || busy || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (reducedMotion() || recruiter()) return;
    const id = a.getAttribute('href').slice(1);
    const target = document.getElementById(id);
    if (!target) return;
    e.preventDefault();
    busy = true;
    root.classList.add('is-irising');
    iris.className = 'iris is-closing';
    setTimeout(() => {
      history.pushState(null, '', `#${id}`);
      target.scrollIntoView({ block: 'start', behavior: 'instant' });
      if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
      target.focus({ preventScroll: true });
      iris.className = 'iris is-opening';
      setTimeout(() => { iris.className = 'iris'; root.classList.remove('is-irising'); busy = false; }, 440);
    }, 300);
  });
}

// ---------------------------------------------------------------- pause / resume all animation
const PAUSE_KEY = 'motion-paused';
export function setMotionPaused(on) {
  root.classList.toggle('is-motion-paused', on);
  try { on ? localStorage.setItem(PAUSE_KEY, '1') : localStorage.removeItem(PAUSE_KEY); } catch {}
  document.querySelectorAll('svg').forEach((s) => { if (s.querySelector('animateMotion')) on ? s.pauseAnimations() : s.unpauseAnimations(); });
  for (const b of document.querySelectorAll('[data-anim-toggle]')) {
    b.setAttribute('aria-pressed', String(on));
    b.textContent = on ? 'Resume animation' : 'Pause animation';
  }
}
export function initMotionToggle() {
  if (reducedMotion()) return; // nothing animates: no control needed
  const btns = [...document.querySelectorAll('[data-anim-toggle]')];
  btns.forEach((b) => { b.hidden = false; b.addEventListener('click', () => setMotionPaused(!root.classList.contains('is-motion-paused'))); });
  let saved = false;
  try { saved = localStorage.getItem(PAUSE_KEY) === '1'; } catch {}
  if (saved) setMotionPaused(true);
}
