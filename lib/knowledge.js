// ============================================================
// Deterministic knowledge queries over data/portfolio.js.
// Isomorphic: imported by the browser (assistant fallback, search)
// and by the server (AI tools, deterministic router).
// Pure functions only — no I/O, no DOM, no Node APIs.
// ============================================================
import {
  projects, technologies, experience, skillGroups, roles, certifications,
  education, profile, contact, sections, thisSite, EVIDENCE, STAGES, LEVELS, SITE
} from '../data/portfolio.js';

export { projects, technologies, experience, skillGroups, roles, certifications, education, profile, contact, sections, thisSite, EVIDENCE, STAGES, LEVELS, SITE };

const PROJECT_ALIASES = {
  docsign: ['docsign', 'doc sign', 'doc-sign', 'document signing', 'document signature', 'signature app', 'e-sign', 'esign'],
  civilianshield: ['civilianshield', 'civilian shield', 'cshield', 'c.shield', 'safety app', 'sos app'],
  skillgap: ['skill gap analyzer', 'skill gap analyser', 'skillgap', 'skill gap', 'skill-gap', 'gap analyzer'],
  aicode: ['ai code review assistant', 'ai code review', 'code review assistant', 'code reviewer', 'code review', 'aicode']
};

// Common technologies that are NOT documented anywhere in the portfolio.
// Used to answer "does he use X?" honestly instead of guessing.
export const UNDOCUMENTED_TECH = [
  'kubernetes', 'k8s', 'graphql', 'rust', 'golang', 'go lang', 'django', 'flask', 'fastapi', 'angular', 'vue', 'svelte',
  'next.js', 'nextjs', 'nuxt', 'kotlin', 'swift', 'c#', '.net', 'dotnet', 'c++', 'php', 'laravel', 'ruby', 'rails',
  'terraform', 'ansible', 'kafka', 'rabbitmq', 'redis', 'elasticsearch', 'cassandra', 'dynamodb', 'firebase',
  'tensorflow', 'pytorch', 'keras', 'scikit-learn', 'pandas', 'spark', 'hadoop', 'airflow', 'langchain', 'llamaindex',
  'flutter', 'react native', 'android', 'ios', 'unity', 'solidity', 'blockchain', 'web3', 'snowflake', 'tableau',
  'power bi', 'salesforce', 'sap', 'jenkins', 'azure devops', 'openshift', 'microservices mesh', 'istio', 'grpc', 'webrtc'
];

export function normalize(text) {
  return String(text ?? '').toLowerCase().replace(/[’']/g, "'").replace(/\s+/g, ' ').trim();
}

function escapeRe(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }

// Whole-term match that treats "java" and "javascript" as different words.
export function hasTerm(text, term) {
  const re = new RegExp(`(^|[^a-z0-9+#.])${escapeRe(term)}($|[^a-z0-9+#])`, 'i');
  return re.test(text);
}

export function getProject(id) {
  return projects.find((p) => p.id === id) || null;
}

export function techName(id) {
  return technologies[id]?.name || id;
}

/** Returns project ids mentioned in free text, in order of first appearance. */
export function findProjectIds(text) {
  const t = normalize(text);
  const hits = [];
  for (const [id, aliases] of Object.entries(PROJECT_ALIASES)) {
    let best = -1;
    for (const a of aliases) {
      const re = new RegExp(`(^|[^a-z0-9])${escapeRe(a)}($|[^a-z0-9])`, 'i');
      const m = re.exec(t);
      if (m && (best === -1 || m.index < best)) best = m.index;
    }
    if (best !== -1) hits.push({ id, at: best });
  }
  return hits.sort((a, b) => a.at - b.at).map((h) => h.id);
}

export function resolveProjectId(input) {
  if (!input) return null;
  const raw = normalize(input);
  if (getProject(raw)) return raw;
  const compact = raw.replace(/[^a-z]/g, '');
  const direct = projects.find((p) => p.id === compact || p.name.toLowerCase().replace(/[^a-z]/g, '') === compact);
  if (direct) return direct.id;
  return findProjectIds(raw)[0] || null;
}

/** Technology ids mentioned in free text. */
export function findTechIds(text) {
  const t = normalize(text);
  const found = [];
  for (const [id, tech] of Object.entries(technologies)) {
    if (tech.aliases.some((a) => hasTerm(t, a))) found.push(id);
  }
  // "spring boot" also contains "spring"; "node.js" etc. — keep unique ids only.
  return [...new Set(found)];
}

export function findUndocumentedTech(text) {
  const t = normalize(text);
  return UNDOCUMENTED_TECH.filter((term) => hasTerm(t, term));
}

/** Projects that use a technology, with the evidence for each. */
export function projectsUsingTech(techId) {
  const out = [];
  for (const p of projects) {
    const s = p.stack.find((x) => x.tech === techId);
    if (s) out.push({ id: p.id, name: p.name, evidence: s.evidence, where: s.where });
  }
  return out;
}

export function internshipStreamsForTech(techId) {
  const exp = experience[0];
  return exp.streams.filter((s) => s.tech.includes(techId)).map((s) => ({ id: s.id, title: s.title, stage: s.stage }));
}

export function skillLevel(techId) {
  for (const g of skillGroups) {
    const item = g.items.find((i) => i.tech === techId);
    if (item) return { level: item.level, note: item.note || null, group: g.id };
  }
  return null;
}

export function skillEvidence(techId) {
  if (!technologies[techId]) return null;
  const lvl = skillLevel(techId);
  return {
    tech: techId,
    name: techName(techId),
    level: lvl?.level || null,
    levelLabel: lvl ? LEVELS[lvl.level].label : null,
    note: lvl?.note || null,
    projects: projectsUsingTech(techId),
    internship: internshipStreamsForTech(techId),
    thisSite: thisSite.tech.includes(techId)
  };
}

/** Deterministic, explainable role ranking. */
export function rankProjectsForRole(roleId) {
  const role = roles.find((r) => r.id === roleId);
  if (!role) return null;
  const ranked = projects.map((p, order) => {
    const verified = [];
    const selfReported = [];
    for (const sig of role.signals) {
      const s = p.stack.find((x) => x.tech === sig);
      if (!s) continue;
      if (s.evidence === 'repo') verified.push(sig);
      else selfReported.push(sig);
    }
    return { id: p.id, name: p.name, score: verified.length * 2 + selfReported.length, verified, selfReported, order };
  });
  ranked.sort((a, b) => b.score - a.score || a.order - b.order);
  return {
    role: { id: role.id, label: role.label, pitch: role.pitch },
    rule: 'Each role has a fixed list of technology signals. A signal verified in public code counts 2; a self-reported one counts 1. Ties keep the page order.',
    results: ranked.filter((r) => r.score > 0).map(({ order, ...r }) => r)
  };
}

export function resolveRoleId(text) {
  const t = normalize(text);
  // "java backend" → java (more specific than backend). hasTerm keeps JavaScript out.
  if (hasTerm(t, 'java') || hasTerm(t, 'spring boot')) return 'java';
  if (/(full[\s-]?stack)/.test(t)) return 'fullstack';
  if (/(\bai\b|\bml\b|automation|genai|llm|machine learning|artificial intelligence)/.test(t)) return 'ai';
  if (/(back[\s-]?end|api developer|server[\s-]side)/.test(t)) return 'backend';
  if (/(front[\s-]?end|ui developer|react developer)/.test(t)) return 'fullstack';
  return null;
}

export function compareProjects(aId, bId) {
  const a = getProject(aId);
  const b = getProject(bId);
  if (!a || !b || a.id === b.id) return null;
  const at = a.stack.map((s) => s.tech);
  const bt = b.stack.map((s) => s.tech);
  return {
    a: { id: a.id, name: a.name, kind: a.kind, stage: a.stage, problem: a.problem, onlyHere: at.filter((t) => !bt.includes(t)).map(techName) },
    b: { id: b.id, name: b.name, kind: b.kind, stage: b.stage, problem: b.problem, onlyHere: bt.filter((t) => !at.includes(t)).map(techName) },
    shared: at.filter((t) => bt.includes(t)).map(techName)
  };
}

// ---------------------------------------------------------------------------
// Bounded projections for tool results — select fields, never cut strings.
// ---------------------------------------------------------------------------
export const PROJECT_FIELDS = ['overview', 'architecture', 'evidence', 'security', 'testing', 'limitations', 'lessons', 'discuss'];

export function projectView(id, fields = ['overview']) {
  const p = getProject(id);
  if (!p) return null;
  const want = new Set(fields.filter((f) => PROJECT_FIELDS.includes(f)));
  if (!want.size) want.add('overview');
  const out = { id: p.id, name: p.name, kind: p.kind, stage: STAGES[p.stage].label };
  if (want.has('overview')) {
    Object.assign(out, { problem: p.problem, solution: p.solution, contribution: p.contribution, technologies: p.stack.map((s) => techName(s.tech)) });
  }
  if (want.has('architecture')) {
    out.architecture = {
      summary: p.architecture.summary,
      components: p.architecture.nodes.map((n) => ({ name: n.label, responsibility: n.role, evidence: EVIDENCE[n.evidence].label }))
    };
  }
  if (want.has('evidence')) {
    out.evidence = {
      links: { demo: p.links.demo || null, repository: p.links.repo || null, ...(p.links.repo2 ? { repository2: p.links.repo2 } : {}) },
      technologies: p.stack.map((s) => ({ name: techName(s.tech), evidence: EVIDENCE[s.evidence].label, where: s.where }))
    };
  }
  if (want.has('security')) out.security = p.security;
  if (want.has('testing')) out.testing = p.testing;
  if (want.has('limitations')) out.limitations = p.limitations;
  if (want.has('lessons')) out.lessons = p.lessons;
  if (want.has('discuss')) out.interviewTopics = p.discuss;
  return out;
}

export function projectList() {
  return projects.map((p) => ({ id: p.id, name: p.name, kind: p.kind, tagline: p.tagline, stage: STAGES[p.stage].label }));
}

export function internshipView() {
  const e = experience[0];
  return {
    organisation: e.org, short: e.orgShort, role: e.role, period: e.period, summary: e.summary,
    workstreams: e.streams.map((s) => ({ title: s.title, stage: STAGES[s.stage].label, description: s.text })),
    confidentiality: e.confidentiality
  };
}

export function profileView() {
  return {
    name: profile.name, role: `${profile.role} at ${experience[0].org} (${experience[0].orgShort})`, summary: profile.summary,
    hometown: profile.hometown, languages: profile.languages,
    education: education.map((e) => ({ level: e.level, institution: e.institution, period: e.period, detail: e.detail })),
    contact: { email: contact.email, github: contact.github, website: contact.portfolio }
  };
}

export function certificationsView() {
  return certifications.map((c) => ({ issuer: c.issuer, name: c.name, type: c.type, credentialId: c.credentialId }));
}

// ---------------------------------------------------------------------------
// Lightweight search across the knowledge base (palette + fallback).
// ---------------------------------------------------------------------------
export function search(query, limit = 6) {
  const q = normalize(query);
  if (!q) return [];
  const words = q.split(/[^a-z0-9.+#-]+/).filter((w) => w.length > 1 && !STOP.has(w));
  const items = [];
  const score = (hay) => {
    const h = normalize(hay);
    let s = 0;
    for (const w of words) if (h.includes(w)) s += w.length > 3 ? 2 : 1;
    return s;
  };
  for (const p of projects) {
    let s = score(`${p.name} ${p.kind} ${p.tagline} ${p.problem} ${p.stack.map((x) => techName(x.tech)).join(' ')}`);
    if (findProjectIds(q).includes(p.id)) s += 10;
    if (s) items.push({ type: 'project', id: p.id, label: p.name, hint: p.kind, score: s });
  }
  for (const [id, t] of Object.entries(technologies)) {
    if (t.aliases.some((a) => hasTerm(q, a)) || words.some((w) => w.length > 2 && normalize(t.name).includes(w))) {
      const ev = projectsUsingTech(id);
      items.push({ type: 'skill', id, label: t.name, hint: ev.length ? `Used in ${ev.map((e) => e.name).join(', ')}` : (skillLevel(id) ? LEVELS[skillLevel(id).level].label : 'Not documented'), score: 5 + ev.length });
    }
  }
  for (const s of experience[0].streams) {
    const sc = score(`${s.title} ${s.text} internship pacpl`);
    if (sc) items.push({ type: 'internship', id: s.id, label: s.title, hint: `PACPL · ${STAGES[s.stage].label}`, score: sc });
  }
  for (const sec of sections) {
    const sc = score(sec.label);
    if (sc) items.push({ type: 'section', id: sec.id, label: sec.label, hint: 'Section', score: sc + 1 });
  }
  for (const c of certifications) {
    const sc = score(`${c.name} ${c.issuer} certification certificate`);
    if (sc) items.push({ type: 'cert', id: c.id, label: c.name, hint: c.issuer, score: sc });
  }
  return items.sort((a, b) => b.score - a.score).slice(0, limit);
}

const STOP = new Set(['the', 'and', 'for', 'with', 'what', 'which', 'does', 'did', 'his', 'him', 'vasu', 'vasus', "vasu's", 'show', 'tell', 'about', 'me', 'is', 'are', 'a', 'an', 'of', 'to', 'in', 'on', 'he', 'it', 'project', 'projects', 'use', 'uses', 'used', 'any', 'how', 'do', 'you', 'can', 'please']);

/** Every URL the assistant is allowed to output. */
export function allowedUrls() {
  const urls = new Set([contact.github, contact.portfolio, SITE.url, thisSite.repo, `mailto:${contact.email}`]);
  for (const p of projects) for (const u of Object.values(p.links)) if (u) urls.add(u);
  return urls;
}
