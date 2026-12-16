// ============================================================
// Automation lab — two small, deterministic experiments.
// All providers, scores and events are SYNTHETIC. Nothing here talks to
// a network, a company system, or a payment provider.
// ============================================================

const SVG = 'http://www.w3.org/2000/svg';
const sv = (tag, attrs = {}, ...kids) => {
  const n = document.createElementNS(SVG, tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  for (const c of kids.flat()) if (c != null) n.append(c);
  return n;
};
const h = (tag, attrs = {}, ...kids) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'class') n.className = v;
    else if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else n.setAttribute(k, v);
  }
  for (const c of kids.flat()) if (c != null) n.append(c);
  return n;
};

// ---------------------------------------------------------------- decision matrix
export const CRITERIA = [
  { id: 'fees', label: 'Transaction fees', weight: 3 },
  { id: 'settle', label: 'Settlement speed', weight: 2 },
  { id: 'api', label: 'API & documentation', weight: 4 },
  { id: 'hooks', label: 'Webhook features', weight: 4 },
  { id: 'recurring', label: 'Recurring payments', weight: 2 },
  { id: 'effort', label: 'Ease of integration', weight: 3 }
];
// Synthetic 1–5 scores. Not real providers.
export const PROVIDERS = [
  { id: 'A', name: 'Provider A', scores: { fees: 5, settle: 3, api: 3, hooks: 2, recurring: 3, effort: 4 } },
  { id: 'B', name: 'Provider B', scores: { fees: 3, settle: 4, api: 5, hooks: 5, recurring: 4, effort: 3 } },
  { id: 'C', name: 'Provider C', scores: { fees: 4, settle: 5, api: 3, hooks: 3, recurring: 2, effort: 5 } }
];

export function rankProviders(weights) {
  const total = Object.values(weights).reduce((a, b) => a + b, 0);
  const rows = PROVIDERS.map((p) => {
    const sum = CRITERIA.reduce((s, c) => s + weights[c.id] * p.scores[c.id], 0);
    return { ...p, avg: total ? sum / total : 0 };
  }).sort((a, b) => b.avg - a.avg || a.id.localeCompare(b.id));
  const [lead, next] = rows;
  const deciding = CRITERIA.map((c) => ({ c, gain: (lead.scores[c.id] - next.scores[c.id]) * weights[c.id] }))
    .filter((x) => x.gain > 0).sort((a, b) => b.gain - a.gain).slice(0, 2);
  const weakest = CRITERIA.filter((c) => weights[c.id] > 0).map((c) => ({ c, loss: (next.scores[c.id] - lead.scores[c.id]) * weights[c.id] }))
    .filter((x) => x.loss > 0).sort((a, b) => b.loss - a.loss)[0];
  return { rows, lead, next, deciding, weakest, total };
}

// One flask per provider; liquid height = weighted average out of 5.
function buildFlasks(host) {
  if (!host) return () => {};
  const glass = 'M24 4h16v22l18 44q3 10-8 10H14q-11 0-8-10l18-44z';
  const flasks = PROVIDERS.map((p) => {
    const liq = sv('rect', { class: 'flask__liq', x: '0', y: '8', width: '64', height: '76' });
    const fig = h('figure', { class: 'flask' },
      sv('svg', { viewBox: '0 0 64 84', 'aria-hidden': 'true' },
        sv('defs', {}, sv('clipPath', { id: `flask-clip-${p.id}` }, sv('path', { d: glass }))),
        sv('g', { 'clip-path': `url(#flask-clip-${p.id})` }, liq),
        sv('path', { class: 'flask__glass', d: glass })),
      h('figcaption', {}, p.name));
    return { p, fig, liq };
  });
  host.replaceChildren(...flasks.map((f) => f.fig));
  return (r) => {
    for (const f of flasks) {
      const row = r.rows.find((x) => x.id === f.p.id);
      f.liq.style.transform = `scaleY(${r.total ? (row.avg / 5).toFixed(3) : 0})`;
      f.fig.classList.toggle('is-lead', !!r.total && r.lead.id === f.p.id && Math.abs(r.lead.avg - r.next.avg) >= 0.005);
    }
  };
}

function initMatrix(host, flaskHost) {
  const drawFlasks = buildFlasks(flaskHost);
  const weights = Object.fromEntries(CRITERIA.map((c) => [c.id, c.weight]));
  const tbody = h('tbody');
  const result = h('p', { class: 'matrix__result', 'aria-live': 'polite' });
  const head = h('tr', {}, h('th', { scope: 'col' }, 'Criterion'), h('th', { scope: 'col' }, 'Weight'), PROVIDERS.map((p) => h('th', { scope: 'col' }, p.name)));

  const sliders = CRITERIA.map((c) => {
    const out = h('output', { for: `w-${c.id}` }, String(weights[c.id]));
    const input = h('input', { type: 'range', min: '0', max: '5', step: '1', value: String(weights[c.id]), id: `w-${c.id}`, 'aria-describedby': `w-${c.id}-out` });
    out.id = `w-${c.id}-out`;
    input.addEventListener('input', () => { weights[c.id] = Number(input.value); out.textContent = input.value; update(); });
    return h('div', { class: 'matrix__weight' }, h('label', { for: `w-${c.id}` }, c.label), input, out);
  });

  function update() {
    const r = rankProviders(weights);
    drawFlasks(r);
    tbody.replaceChildren(
      ...CRITERIA.map((c) => h('tr', {}, h('td', {}, c.label), h('td', {}, String(weights[c.id])), PROVIDERS.map((p) => h('td', {}, String(p.scores[c.id]))))),
      h('tr', { class: 'is-top' }, h('td', {}, 'Weighted average'), h('td', {}, '—'), PROVIDERS.map((p) => h('td', {}, r.total ? r.rows.find((x) => x.id === p.id).avg.toFixed(2) : '—')))
    );
    if (!r.total) { result.textContent = 'Give at least one criterion some weight.'; return; }
    if (Math.abs(r.lead.avg - r.next.avg) < 0.005) { result.textContent = `${r.lead.name} and ${r.next.name} tie at these weights. A tie means the criteria you chose don't separate them; add a criterion that does.`; return; }
    const why = r.deciding.map((d) => `${d.c.label.toLowerCase()} (${r.lead.scores[d.c.id]} vs ${r.next.scores[d.c.id]}, weight ${weights[d.c.id]})`).join(' and ');
    result.textContent = `${r.lead.name} leads ${r.next.name} by ${(r.lead.avg - r.next.avg).toFixed(2)}, mainly on ${why}.${r.weakest ? ` Its trade-off: ${r.weakest.c.label.toLowerCase()} (${r.lead.scores[r.weakest.c.id]} vs ${r.next.scores[r.weakest.c.id]}).` : ''}`;
  }

  host.replaceChildren(
    h('fieldset', { class: 'matrix__weights' }, h('legend', { class: 'mono-label' }, 'How much does each criterion matter? (0–5)'), sliders),
    h('div', { class: 'table-scroll' }, h('table', { class: 'matrix__table' }, h('caption', { class: 'sr-only' }, 'Synthetic provider scores (1–5) per criterion'), h('thead', {}, head), tbody)),
    result
  );
  update();
}

// ---------------------------------------------------------------- webhook simulator
const RANK = { created: 0, authorized: 1, captured: 2, refunded: 3 };
const EVENT_STATE = { 'payment.authorized': 'authorized', 'payment.captured': 'captured', 'payment.refunded': 'refunded' };

export function buildEvents(opts) {
  let events = [
    { id: 'evt_101', type: 'payment.authorized', signed: true },
    { id: 'evt_102', type: 'payment.captured', signed: true }
  ];
  if (opts.outOfOrder) events = [events[1], events[0]];
  if (opts.forged) events.splice(1, 0, { id: 'evt_666', type: 'payment.refunded', signed: false });
  if (opts.duplicate) events.push({ ...events.find((e) => e.id === 'evt_102') });
  return events;
}

/** Safe handler: signature → idempotency → forward-only state → retried side effect. */
export function runSafe(events, opts) {
  const lines = [];
  const seen = new Set();
  let state = 'created';
  let t = 0;
  let fulfilments = 0;
  let downstreamFailsLeft = opts.timeout ? 1 : 0;
  const stats = { rejected: 0, duplicates: 0, stale: 0, retries: 0 };
  for (const e of events) {
    t += 120;
    lines.push(['dim', `t+${t}ms  received ${e.id} ${e.type}`]);
    if (!e.signed) { stats.rejected++; lines.push(['err', '        ✕ signature mismatch → 401, event discarded']); continue; }
    if (seen.has(e.id)) { stats.duplicates++; lines.push(['warn', '        ↺ already processed → 200, no side effects']); continue; }
    seen.add(e.id);
    const next = EVENT_STATE[e.type];
    if (RANK[next] <= RANK[state]) { stats.stale++; lines.push(['warn', `        ⤓ stale: ${state} is already past ${next} → ignored`]); continue; }
    if (next === 'refunded' && state !== 'captured') { stats.stale++; lines.push(['warn', '        ✕ refund before capture → ignored']); continue; }
    lines.push(['ok', `        ✓ ${state} → ${next}`]);
    state = next;
    if (next === 'captured') {
      let attempt = 1;
      let delay = 1000;
      while (true) {
        if (downstreamFailsLeft > 0) {
          downstreamFailsLeft--;
          stats.retries++;
          lines.push(['err', `        fulfilment call #${attempt} timed out → retry in ${delay}ms`]);
          t += delay; delay *= 2; attempt++;
          continue;
        }
        fulfilments++;
        lines.push(['ok', `        ✓ fulfilment call #${attempt} succeeded (idempotency key ord_1001)`]);
        break;
      }
    }
  }
  return { lines, state, fulfilments, stats };
}

/** Naive handler for contrast: trusts every event and acts on every delivery. */
export function runNaive(events, opts) {
  const lines = [];
  let state = 'created';
  let t = 0;
  let fulfilments = 0;
  let downstreamFailsLeft = opts.timeout ? 1 : 0;
  for (const e of events) {
    t += 120;
    lines.push(['dim', `t+${t}ms  received ${e.id} ${e.type}`]);
    const next = EVENT_STATE[e.type];
    lines.push([RANK[next] < RANK[state] ? 'err' : 'ok', `        ${state} → ${next}${RANK[next] < RANK[state] ? '  (moved backwards!)' : ''}`]);
    state = next;
    if (next === 'captured') {
      if (downstreamFailsLeft > 0) { downstreamFailsLeft--; lines.push(['err', '        fulfilment timed out → gave up, order never fulfilled on this delivery']); continue; }
      fulfilments++;
      lines.push([fulfilments > 1 ? 'err' : 'ok', `        fulfilment call → shipped${fulfilments > 1 ? ' AGAIN' : ''}`]);
    }
  }
  return { lines, state, fulfilments, stats: null };
}

/** Per-event outcome from a handler log: the last line logged for each delivery (its final result). */
export function eventOutcomes(lines) {
  const out = [];
  for (const [cls, text] of lines) {
    const m = /received (evt_\d+)/.exec(text);
    if (cls === 'dim' && m) out.push({ id: m[1], cls: null });
    else if (out.length) out[out.length - 1].cls = cls;
  }
  return out;
}

function drawPipeline(host, lines) {
  if (!host) return;
  const MARK = { ok: '✓', err: '✕', warn: '↺' };
  host.replaceChildren(...eventOutcomes(lines).map((e, i) => {
    const li = h('li', { class: `env env--${e.cls || 'ok'}` },
      sv('svg', { viewBox: '0 0 46 34' },
        sv('rect', { class: 'env__body', x: '2', y: '2', width: '42', height: '30', rx: '3' }),
        sv('path', { class: 'env__flap', d: 'M2 4l21 15l21-15' }),
        sv('text', { class: 'env__mark', x: '36', y: '30', 'text-anchor': 'middle' }, MARK[e.cls] || '·')),
      e.id.replace('evt_', '#'));
    li.style.setProperty('--i', i);
    return li;
  }));
}

function initSim(host, pipeHost) {
  const opts = [
    ['duplicate', 'Deliver the capture event twice'],
    ['outOfOrder', 'Deliver events out of order'],
    ['forged', 'Inject a forged refund event (bad signature)'],
    ['timeout', 'Fulfilment service times out once']
  ];
  const boxes = opts.map(([id, label]) => {
    const input = h('input', { type: 'checkbox', id: `sim-${id}`, name: id });
    if (id === 'duplicate') input.checked = true;
    return [id, input, h('label', { for: `sim-${id}` }, input, label)];
  });
  const logEl = h('ol', { class: 'sim__log', 'aria-label': 'Handler log' });
  const summary = h('p', { class: 'sim__summary', 'aria-live': 'polite' });
  const read = () => Object.fromEntries(boxes.map(([id, input]) => [id, input.checked]));
  function run(kind) {
    const o = read();
    const events = buildEvents(o);
    const r = kind === 'safe' ? runSafe(events, o) : runNaive(events, o);
    logEl.replaceChildren(...r.lines.map(([cls, text]) => h('li', { class: cls }, text)));
    drawPipeline(pipeHost, r.lines);
    if (kind === 'safe') {
      summary.textContent = `Safe handler: final state “${r.state}”, fulfilled ${r.fulfilments} time${r.fulfilments === 1 ? '' : 's'}. ${r.stats.rejected} forged rejected, ${r.stats.duplicates} duplicate ignored, ${r.stats.stale} stale ignored, ${r.stats.retries} retr${r.stats.retries === 1 ? 'y' : 'ies'}.`;
    } else {
      summary.textContent = `Naive handler: final state “${r.state}”, fulfilled ${r.fulfilments} time${r.fulfilments === 1 ? '' : 's'}. ${r.fulfilments === 1 && r.state === 'captured' ? 'It got lucky with these conditions.' : 'Compare with the safe handler.'}`;
    }
  }
  host.replaceChildren(
    h('fieldset', { class: 'sim__controls' }, h('legend', { class: 'mono-label' }, 'What goes wrong'), boxes.map((b) => b[2])),
    h('p', { class: 'hero__actions' },
      h('button', { type: 'button', class: 'btn btn--ink btn--small', onclick: () => run('safe') }, 'Run safe handler'),
      h('button', { type: 'button', class: 'btn btn--ghost btn--small', onclick: () => run('naive') }, 'Run naive handler')),
    summary, logEl
  );
  run('safe');
}

export function initLab(root) {
  const m = root.querySelector('[data-matrix]');
  const s = root.querySelector('[data-sim]');
  if (m) initMatrix(m, root.querySelector('[data-flasks]'));
  if (s) initSim(s, root.querySelector('[data-pipeline]'));
}
