// Page operations shared by the UI and the assistant.
// Inputs are validated ids (see lib/actions.js), never selectors or URLs.

const PANELS = ['overview', 'architecture', 'evidence'];
export const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function flash(el) {
  el.classList.add('is-flash');
  setTimeout(() => el.classList.remove('is-flash'), 1600);
}

/** Opens one panel of a case study without closing any other panel. */
export function openCaseStudy(projectId, panel = 'overview') {
  if (!PANELS.includes(panel) || !/^[a-z]+$/.test(projectId)) return { ok: false, reason: 'invalid' };
  const article = document.getElementById(`project-${projectId}`);
  if (!article) return { ok: false, reason: 'missing' };
  const details = article.querySelector(`details[data-panel="${panel}"]`);
  if (!details) return { ok: false, reason: 'missing' };
  details.open = true;
  flash(details);
  return { ok: details.open === true, el: details, article };
}

export function navigateTo(sectionId) {
  if (!/^[a-z-]+$/.test(sectionId)) return { ok: false };
  const el = document.getElementById(sectionId);
  if (!el) return { ok: false };
  el.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'start' });
  return { ok: true, el };
}

export function scrollToEl(el) {
  el.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'start' });
}

let toastTimer;
export function toast(message) {
  const t = document.querySelector('[data-toast]');
  if (!t) return;
  t.textContent = message;
  t.classList.add('is-on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('is-on'), 2600);
}
