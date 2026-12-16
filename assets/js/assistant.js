// ============================================================
// Assistant panel: search-as-you-type + grounded Q&A.
// Safety: replies are rendered from a parsed token tree with textContent;
// links must be in the knowledge-base allowlist; actions are validated
// again here and executed in order, and each result is reported from the
// actual page state.
// ============================================================
import { search, allowedUrls, getProject, contact, SITE, projects } from '../../lib/knowledge.js';
import { validateAction } from '../../lib/actions.js';
import { parseMarkup } from '../../lib/markup.js';

const PANEL_LABEL = { overview: 'How it works', architecture: 'Architecture', evidence: 'Evidence & limitations' };
const SOURCE_LABEL = {
  deterministic: ['From portfolio data', 'badge'],
  ai: ['AI answer · grounded in tool results', 'badge badge--ai'],
  fallback: ['Fallback · portfolio data', 'badge badge--fallback'],
  local: ['Answered in your browser', 'badge badge--fallback']
};
const SUGGESTIONS = [
  'What does Vasu do at PACPL?',
  'Show the most relevant Java backend project, explain its architecture, show the evidence and give me the résumé',
  'Compare DocSign and CivilianShield',
  'Which projects use Node.js?'
];
const MAX_HISTORY = 8;
const MAX_BODY = 12000; // server rejects bodies over 16 KB
const ALLOWED = allowedUrls();
const isAllowedUrl = (u) => ALLOWED.has(u) || /^mailto:pvasu9055@gmail\.com$/.test(u);
const narrow = () => window.matchMedia('(max-width: 640px)').matches;

function el(tag, attrs = {}, ...children) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'class') n.className = v;
    else if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else n.setAttribute(k, v);
  }
  for (const c of children.flat()) if (c != null) n.append(c);
  return n;
}

function renderInline(tokens) {
  return tokens.map((t) => {
    if (t.t === 'strong') return el('strong', {}, t.text);
    if (t.t === 'em') return el('em', {}, t.text);
    if (t.t === 'code') return el('code', {}, t.text);
    if (t.t === 'link') {
      const external = !t.href.startsWith('mailto:');
      return el('a', external ? { href: t.href, target: '_blank', rel: 'noopener' } : { href: t.href }, t.text);
    }
    return document.createTextNode(t.text);
  });
}

export function renderMarkup(text) {
  const frag = document.createDocumentFragment();
  for (const b of parseMarkup(text, isAllowedUrl)) {
    if (b.type === 'ul') frag.append(el('ul', {}, b.items.map((it) => el('li', {}, renderInline(it)))));
    else {
      const p = el('p');
      b.lines.forEach((line, i) => { if (i) p.append(el('br')); p.append(...renderInline(line)); });
      frag.append(p);
    }
  }
  return frag;
}

export function createAssistant(page) {
  const dialog = document.querySelector('[data-assistant]');
  const log = dialog.querySelector('[data-log]');
  const form = dialog.querySelector('[data-ask-form]');
  const input = dialog.querySelector('#ask-input');
  const submit = form.querySelector('button[type="submit"]');
  const results = dialog.querySelector('#ask-results');
  const fabs = [...document.querySelectorAll('.ask-fab')];
  const history = [];
  let opener = null;
  let busy = false;
  let active = -1;
  let current = [];

  // Mini-Vasu's face mirrors the conversation state; purely decorative.
  const faces = [...document.querySelectorAll('.mini-vasu')];
  let moodTimer;
  function mood(m, ms = 0, after = 'smile') {
    clearTimeout(moodTimer);
    faces.forEach((f) => { f.dataset.mood = m; });
    if (ms) moodTimer = setTimeout(() => faces.forEach((f) => { f.dataset.mood = after; }), ms);
  }

  function scrollLog() { log.scrollTop = log.scrollHeight; }

  function showSuggestions() {
    if (log.childElementCount) return;
    log.append(el('div', { class: 'msg msg--bot' },
      el('p', {}, 'Ask about Vasu’s internship, projects, skills or education. If something isn’t documented here, I’ll say so.'),
      el('div', { class: 'suggestions' }, SUGGESTIONS.map((s) => el('button', { type: 'button', onclick: () => ask(s) }, s)))
    ));
  }

  // ------------------------------------------------ open / close
  function open(from, initial) {
    opener = from instanceof HTMLElement ? from : null;
    if (!dialog.open) {
      if (narrow()) dialog.showModal(); else dialog.show();
    }
    fabs.forEach((f) => { f.hidden = true; });
    if (!busy) mood('grin', 1200);
    showSuggestions();
    input.focus();
    if (initial) ask(initial);
  }
  function close({ restoreFocus = true } = {}) {
    if (!dialog.open) return;
    dialog.close();
    fabs.forEach((f) => { f.hidden = false; });
    hideResults();
    if (restoreFocus && opener && document.contains(opener)) opener.focus();
  }
  function toggle(from) { dialog.open ? close() : open(from); }
  dialog.querySelector('[data-ask-close]').addEventListener('click', () => close());
  dialog.addEventListener('cancel', (e) => { e.preventDefault(); close(); });
  dialog.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.preventDefault(); if (!results.hidden) hideResults(); else close(); } });

  // ------------------------------------------------ live search results
  function hideResults() { results.hidden = true; input.setAttribute('aria-expanded', 'false'); input.removeAttribute('aria-activedescendant'); active = -1; }
  function renderResults() {
    const q = input.value.trim();
    current = q.length >= 2 ? search(q, 6) : [];
    results.replaceChildren(...current.map((r, i) => el('li', { id: `ask-r-${i}`, role: 'option', 'aria-selected': 'false', onmousedown: (e) => { e.preventDefault(); go(r); } },
      el('span', {}, r.label), el('span', { class: 'r-hint' }, r.hint))));
    results.hidden = !current.length;
    input.setAttribute('aria-expanded', String(!!current.length));
    active = -1;
  }
  function setActive(i) {
    active = i;
    [...results.children].forEach((li, j) => li.setAttribute('aria-selected', String(j === i)));
    if (i >= 0) input.setAttribute('aria-activedescendant', `ask-r-${i}`); else input.removeAttribute('aria-activedescendant');
  }
  input.addEventListener('input', renderResults);
  input.addEventListener('focus', () => { if (!busy) mood('listen'); });
  input.addEventListener('keydown', (e) => {
    if (results.hidden) return;
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive(Math.min(active + 1, current.length - 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive(Math.max(active - 1, -1)); }
    else if (e.key === 'Enter' && active >= 0) { e.preventDefault(); go(current[active]); }
  });
  // Delay lets a click on a result land first; re-check focus so a stale timer
  // (close → reopen → type within the delay) can't hide fresh results.
  input.addEventListener('blur', () => setTimeout(() => { if (document.activeElement !== input) { hideResults(); if (!busy) mood('smile'); } }, 120));

  function go(r) {
    hideResults();
    input.value = '';
    let ok = false;
    let target = null;
    if (r.type === 'project') { const res = page.openCaseStudy(r.id, 'overview'); ok = res.ok; target = res.article; }
    else if (r.type === 'skill') { ok = page.showSkill(r.id); target = document.getElementById('skills'); }
    else if (r.type === 'internship') { target = document.getElementById('internship'); ok = !!target; }
    else if (r.type === 'section') { target = document.getElementById(r.id); ok = !!target; }
    else if (r.type === 'cert') { target = document.getElementById('credentials'); ok = !!target; }
    if (ok && target) {
      if (narrow()) close({ restoreFocus: false });
      target.scrollIntoView({ block: 'start' });
    }
  }

  // ------------------------------------------------ asking
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const q = input.value.trim();
    if (q) ask(q);
  });

  // Newest turns first, within the server's limits (12 messages, 16 KB body).
  function requestBody() {
    const picked = [];
    let size = 40;
    for (let i = history.length - 1; i >= 0 && picked.length < MAX_HISTORY; i--) {
      const len = JSON.stringify(history[i]).length + 1;
      if (size + len > MAX_BODY) break;
      picked.unshift(history[i]);
      size += len;
    }
    while (picked.length && picked[0].role !== 'user') picked.shift();
    return JSON.stringify({ messages: picked });
  }

  async function ask(question) {
    if (busy) return;
    const q = question.slice(0, 1000);
    hideResults();
    input.value = '';
    log.querySelector('.suggestions')?.closest('.msg')?.remove();
    log.append(el('div', { class: 'msg msg--user' }, q));
    history.push({ role: 'user', content: q });
    const thinking = el('p', { class: 'thinking', role: 'status' }, 'Checking the portfolio');
    log.append(thinking);
    scrollLog();
    busy = true;
    submit.disabled = true;
    mood('think');

    let data = null;
    let note = null;
    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: requestBody(),
        signal: AbortSignal.timeout(30000)
      });
      let body = null;
      try { body = await res.json(); } catch { body = null; }
      if (res.ok && body && typeof body.reply === 'string') data = body;
      else if (res.status === 429) note = body?.reply || 'You’ve reached the question limit for now.';
      else if (res.status === 400 || res.status === 413) {
        thinking.remove();
        history.pop();
        log.append(el('div', { class: 'msg msg--bot' }, el('p', {}, body?.message ? `That message couldn’t be sent: ${body.message}` : 'That message couldn’t be sent.')));
        mood('o', 1800);
        return;
      } else note = 'The assistant service is unavailable right now.';
    } catch {
      note = 'The assistant service couldn’t be reached.';
    } finally {
      busy = false;
      submit.disabled = false;
    }

    if (!data) {
      // Grounded local fallback: same deterministic engine as the server.
      try {
        const { fallbackAnswer } = await import('../../lib/router.js');
        const prev = [...history].reverse().slice(1).map((m) => m.content).join(' ');
        const prevId = projects.find((p) => prev.toLowerCase().includes(p.name.toLowerCase()))?.id;
        const fb = fallbackAnswer(q, { previousProjectId: prevId });
        data = { reply: fb.reply, source: 'local', actions: fb.actions, refs: fb.refs, steps: [], notice: `${note} This answer comes from the data already on this page.` };
      } catch {
        data = { reply: 'I can’t answer right now. Everything I know is on this page: the internship, the four case studies, skills and contact details.', source: 'local', actions: [], refs: [], notice: note };
      }
    }
    thinking.remove();
    // Only server replies carry a signature; local fallback answers aren't sent back as history.
    if (typeof data.sig === 'string' && data.reply.length <= 4000) history.push({ role: 'assistant', content: data.reply, sig: data.sig });
    while (history.length > 12) history.shift();
    if (data.notice) mood('sorry', 2600); else mood('grin', 1800);
    await renderAnswer(data);
  }

  async function renderAnswer(data) {
    const [label, cls] = SOURCE_LABEL[data.source] || SOURCE_LABEL.deterministic;
    const msg = el('div', { class: 'msg msg--bot' });
    if (data.notice) msg.append(el('p', { class: 'msg__notice' }, data.notice));
    msg.append(renderMarkup(data.reply));
    const meta = el('div', { class: 'msg__meta' }, el('span', { class: cls }, label));
    if (Array.isArray(data.steps) && data.steps.length) meta.append(el('span', { class: 'badge' }, `${data.steps.length} tool call${data.steps.length === 1 ? '' : 's'}`));
    msg.append(meta);

    const refs = (Array.isArray(data.refs) ? data.refs : []).map((r) => getProject(r?.id)).filter(Boolean);
    if (refs.length) {
      msg.append(el('div', { class: 'msg__refs', 'aria-label': 'Sources on this page' }, refs.map((p) => el('button', {
        type: 'button', class: 'ref-chip',
        onclick: () => { const r = page.openCaseStudy(p.id, 'overview'); if (r.ok) { if (narrow()) close({ restoreFocus: false }); r.article.scrollIntoView({ block: 'start' }); } }
      }, `${p.name} case file`))));
    }
    log.append(msg);
    scrollLog();
    await runActions(Array.isArray(data.actions) ? data.actions : [], msg);
  }

  // ------------------------------------------------ actions: validated, ordered, verified
  async function runActions(list, msg) {
    if (!list.length) return;
    const logList = el('ul', { class: 'action-log', 'aria-label': 'What happened on the page' });
    const offers = el('div', { class: 'msg__actions' });
    let scrollTarget = null;
    let pageChanged = false;
    for (const raw of list.slice(0, 6)) {
      const a = validateAction(raw);
      if (!a) { logList.append(el('li', { class: 'fail' }, '✕ Skipped an unsupported step')); continue; }
      if (a.type === 'openCaseStudy') {
        const p = getProject(a.projectId);
        const r = page.openCaseStudy(a.projectId, a.panel);
        logList.append(el('li', { class: r.ok ? 'ok' : 'fail' }, `${r.ok ? '✓ Opened' : '✕ Couldn’t open'} ${p.name} · ${PANEL_LABEL[a.panel]}`));
        if (r.ok) { pageChanged = true; scrollTarget = scrollTarget || r.article; }
      } else if (a.type === 'navigate') {
        const target = document.getElementById(a.section);
        logList.append(el('li', { class: target ? 'ok' : 'fail' }, target ? `✓ Moved to ${target.querySelector('h1, h2')?.textContent.trim() || a.section}` : '✕ Section not found'));
        if (target) { pageChanged = true; scrollTarget = scrollTarget || target; }
      } else if (a.type === 'offerResume') {
        offers.append(el('a', { class: 'btn btn--ink btn--small', href: SITE.resume.href, target: '_blank', rel: 'noopener' }, 'Open résumé (PDF)'));
        logList.append(el('li', { class: 'ok' }, '✓ Résumé link ready below'));
      } else if (a.type === 'offerLink') {
        const link = resolveLink(a);
        if (link) { offers.append(el('a', link.attrs, link.label)); logList.append(el('li', { class: 'ok' }, `✓ ${link.label} link ready below`)); }
      }
      await new Promise((r) => setTimeout(r, 40));
    }
    // Verify the earlier panels are still open after later steps ran.
    for (const raw of list) {
      const a = validateAction(raw);
      if (a?.type === 'openCaseStudy') {
        const d = document.querySelector(`#project-${a.projectId} details[data-panel="${a.panel}"]`);
        if (d && !d.open) logList.append(el('li', { class: 'fail' }, `✕ ${PANEL_LABEL[a.panel]} closed again`));
      }
    }
    msg.append(logList);
    if (offers.childElementCount) msg.append(offers);
    scrollLog();
    if (pageChanged && scrollTarget) {
      if (narrow()) {
        close({ restoreFocus: false });
        page.toast('Opened on the page. Tap “Ask about my work” to return to the conversation.');
      }
      scrollTarget.scrollIntoView({ block: 'start' });
    }
  }

  function resolveLink(a) {
    if (a.kind === 'email') return { label: `Email ${contact.email}`, attrs: { class: 'btn btn--ghost btn--small', href: `mailto:${contact.email}` } };
    if (a.kind === 'github') return { label: 'GitHub profile', attrs: { class: 'btn btn--ghost btn--small', href: contact.github, target: '_blank', rel: 'noopener' } };
    const p = getProject(a.projectId);
    const href = a.kind === 'repo' ? p?.links.repo : p?.links.demo;
    if (!href || !isAllowedUrl(href)) return null;
    return { label: `${p.name} ${a.kind === 'repo' ? 'code' : 'demo'}`, attrs: { class: 'btn btn--ghost btn--small', href, target: '_blank', rel: 'noopener' } };
  }

  return { open, close, toggle, ask };
}
