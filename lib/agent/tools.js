// ============================================================
// Tool registry for the AI path.
// - Allowlisted: only names in TOOLS can run.
// - Typed: arguments are validated against a small JSON schema subset.
// - Bounded: results are projections of selected fields; a result that
//   would exceed MAX_RESULT_BYTES is replaced by an error, never cut.
// - External text (GitHub) is marked untrusted and treated as data.
// ============================================================
import {
  projectList, projectView, PROJECT_FIELDS, internshipView, profileView, certificationsView,
  rankProjectsForRole, compareProjects, skillEvidence, resolveProjectId, findTechIds, findUndocumentedTech,
  search, projects, roles, sections, contact
} from '../knowledge.js';
import { sanitizeActions, PANELS } from '../actions.js';

export const MAX_RESULT_BYTES = 8000;
const PROJECT_IDS = projects.map((p) => p.id);
const ROLE_IDS = roles.map((r) => r.id);
const SECTION_IDS = sections.map((s) => s.id);

const obj = (properties = {}, required = []) => ({ type: 'object', properties, required, additionalProperties: false });
const str = (description, extra = {}) => ({ type: 'string', description, maxLength: 120, ...extra });

export const TOOLS = {
  get_profile: {
    description: 'Vasu’s profile: current role, summary, education and public contact details.',
    parameters: obj(),
    run: () => ({ ok: true, profile: profileView() })
  },
  get_internship: {
    description: 'Public-safe description of the PACPL internship, with the stage (research, proposal, proof of concept…) of each workstream.',
    parameters: obj(),
    run: () => ({ ok: true, internship: internshipView() })
  },
  list_projects: {
    description: 'The four portfolio projects with one-line descriptions.',
    parameters: obj(),
    run: () => ({ ok: true, projects: projectList() })
  },
  get_project: {
    description: 'Details of one project. Choose only the fields you need.',
    parameters: obj({
      project_id: str('Project id', { enum: PROJECT_IDS }),
      fields: { type: 'array', items: { type: 'string', enum: PROJECT_FIELDS }, maxItems: PROJECT_FIELDS.length, description: 'Which details to return (default overview).' }
    }, ['project_id']),
    run: ({ project_id, fields }) => ({ ok: true, project: projectView(project_id, fields || ['overview']) })
  },
  find_projects_for_role: {
    description: 'Deterministic, explainable ranking of projects for a target role.',
    parameters: obj({ role: str('Target role', { enum: ROLE_IDS }) }, ['role']),
    run: ({ role }) => ({ ok: true, ranking: rankProjectsForRole(role) })
  },
  lookup_technology: {
    description: 'Where a technology appears: projects (with evidence), internship work, skill level. Reports when a technology is not documented.',
    parameters: obj({ technology: str('Technology name, e.g. "Spring Boot"') }, ['technology']),
    run: ({ technology }) => {
      const ids = findTechIds(technology);
      if (!ids.length) {
        const undocumented = findUndocumentedTech(technology);
        return { ok: true, documented: false, technology, message: `"${technology}" is not documented in the portfolio.${undocumented.length ? '' : ' Check the spelling, or treat it as not documented.'}` };
      }
      return { ok: true, documented: true, results: ids.slice(0, 3).map(skillEvidence) };
    }
  },
  compare_projects: {
    description: 'Compare two projects: shared and distinct technologies, problems, status.',
    parameters: obj({ project_a: str('First project id', { enum: PROJECT_IDS }), project_b: str('Second project id', { enum: PROJECT_IDS }) }, ['project_a', 'project_b']),
    run: ({ project_a, project_b }) => {
      const c = compareProjects(project_a, project_b);
      return c ? { ok: true, comparison: c } : { ok: false, error: 'invalid_pair', message: 'Choose two different projects.' };
    }
  },
  get_certifications: {
    description: 'Certifications with issuers and credential IDs. Job simulations are not employment.',
    parameters: obj(),
    run: () => ({ ok: true, certifications: certificationsView() })
  },
  search_portfolio: {
    description: 'Keyword search across projects, skills, internship work, sections and certifications.',
    parameters: obj({ query: str('Search words') }, ['query']),
    run: ({ query }) => ({ ok: true, results: search(query, 6).map(({ score, ...r }) => r) })
  },
  get_github_repositories: {
    description: 'Live list of Vasu’s public GitHub repositories (external data; may be unavailable).',
    parameters: obj(),
    run: (_args, ctx) => githubRepos(ctx)
  },
  // ---- UI actions: produce allowlisted action descriptors only ----
  open_case_study: {
    description: 'Open a project case study on the page, with the requested panels (overview, architecture, evidence). Panels stay open together.',
    parameters: obj({
      project_id: str('Project id', { enum: PROJECT_IDS }),
      panels: { type: 'array', items: { type: 'string', enum: PANELS }, maxItems: 3, description: 'Panels to open, in order.' }
    }, ['project_id']),
    ui: true,
    run: ({ project_id, panels }) => {
      const list = (panels && panels.length ? panels : ['overview']);
      const actions = sanitizeActions([{ type: 'openCaseStudy', projectId: project_id, panel: 'overview' }, ...list.map((panel) => ({ type: 'openCaseStudy', projectId: project_id, panel }))]);
      return { ok: true, queued: actions.map((a) => `${a.projectId}:${a.panel}`), note: 'Queued for the page. The interface reports whether each step succeeded; do not describe it as done.', __actions: actions };
    }
  },
  navigate_to_section: {
    description: 'Scroll the page to a section.',
    parameters: obj({ section: str('Section id', { enum: SECTION_IDS }) }, ['section']),
    ui: true,
    run: ({ section }) => ({ ok: true, queued: [section], note: 'Queued for the page.', __actions: sanitizeActions([{ type: 'navigate', section }]) })
  },
  offer_resume: {
    description: 'Show a button that opens Vasu’s résumé PDF.',
    parameters: obj(),
    ui: true,
    run: () => ({ ok: true, queued: ['resume'], note: 'A résumé button will be shown to the visitor.', __actions: [{ type: 'offerResume' }] })
  },
  offer_contact: {
    description: 'Show Vasu’s public contact options (email, GitHub).',
    parameters: obj(),
    ui: true,
    run: () => ({ ok: true, email: contact.email, github: contact.github, __actions: [{ type: 'offerLink', kind: 'email' }, { type: 'offerLink', kind: 'github' }] })
  }
};

/** OpenAI/Groq tool schema list. */
export const toolSchemas = Object.entries(TOOLS).map(([name, t]) => ({
  type: 'function',
  function: { name, description: t.description, parameters: t.parameters }
}));

// ---- minimal JSON-schema validation (object/string/enum/array) ----
export function validateArgs(schema, args) {
  if (args === null || typeof args !== 'object' || Array.isArray(args)) return { ok: false, error: 'arguments must be an object' };
  const out = {};
  for (const key of Object.keys(args)) {
    if (!schema.properties[key]) return { ok: false, error: `unexpected argument "${key}"` };
  }
  for (const key of schema.required) {
    if (args[key] === undefined || args[key] === null || args[key] === '') return { ok: false, error: `missing argument "${key}"` };
  }
  for (const [key, spec] of Object.entries(schema.properties)) {
    let v = args[key];
    if (v === undefined) continue;
    if (spec.type === 'string') {
      if (typeof v !== 'string') return { ok: false, error: `"${key}" must be a string` };
      v = v.trim();
      if (spec.maxLength && v.length > spec.maxLength) return { ok: false, error: `"${key}" is too long` };
      if (spec.enum) {
        const resolved = key.startsWith('project') ? resolveProjectId(v) : v.toLowerCase();
        if (!spec.enum.includes(resolved)) return { ok: false, error: `"${key}" must be one of ${spec.enum.join(', ')}` };
        v = resolved;
      }
    } else if (spec.type === 'array') {
      if (!Array.isArray(v)) return { ok: false, error: `"${key}" must be an array` };
      if (spec.maxItems && v.length > spec.maxItems) return { ok: false, error: `"${key}" has too many items` };
      if (spec.items?.enum && !v.every((x) => typeof x === 'string' && spec.items.enum.includes(x))) {
        return { ok: false, error: `"${key}" items must be from ${spec.items.enum.join(', ')}` };
      }
    }
    out[key] = v;
  }
  return { ok: true, value: out };
}

/**
 * Execute one tool call safely.
 * @returns {Promise<{name:string, ok:boolean, content:string, actions:object[], projectIds:string[]}>}
 */
export async function executeToolCall(call, ctx = {}) {
  const name = call?.function?.name;
  const tool = Object.prototype.hasOwnProperty.call(TOOLS, name) ? TOOLS[name] : null;
  const finish = (result, actions = []) => {
    let content = JSON.stringify(result);
    if (content.length > MAX_RESULT_BYTES) {
      content = JSON.stringify({ ok: false, error: 'result_too_large', message: 'Request fewer fields.' });
    }
    return { name: tool ? name : 'unknown', ok: result.ok !== false, content, actions, projectIds: collectProjectIds(result) };
  };
  if (!tool) return finish({ ok: false, error: 'unknown_tool', message: 'That tool does not exist. Use only the listed tools.' });

  let args;
  try {
    args = call.function.arguments ? JSON.parse(call.function.arguments) : {};
  } catch {
    return finish({ ok: false, error: 'invalid_arguments', message: 'Arguments were not valid JSON.' });
  }
  const v = validateArgs(tool.parameters, args);
  if (!v.ok) return finish({ ok: false, error: 'invalid_arguments', message: v.error });

  try {
    const result = await tool.run(v.value, ctx);
    const { __actions, ...visible } = result || { ok: false, error: 'empty_result' };
    return finish(visible, __actions || []);
  } catch {
    return finish({ ok: false, error: 'tool_failed', message: 'The tool failed; answer without it or say the information is unavailable.' });
  }
}

function collectProjectIds(result) {
  const s = JSON.stringify(result);
  return PROJECT_IDS.filter((id) => s.includes(`"${id}"`));
}

// ---- GitHub: external, untrusted, cached, time-bounded ----
let ghCache = null;
export function resetGithubCache() { ghCache = null; }

async function githubRepos(ctx = {}) {
  const fetchImpl = ctx.fetchImpl || globalThis.fetch;
  const now = (ctx.now || Date.now)();
  if (ghCache && ghCache.expires > now) return ghCache.value;
  let res;
  try {
    res = await fetchImpl('https://api.github.com/users/pvasu9055-hash/repos?per_page=30&sort=updated', {
      headers: { 'User-Agent': 'portfolio-assistant', Accept: 'application/vnd.github+json' },
      signal: AbortSignal.timeout(4000)
    });
  } catch {
    return { ok: false, error: 'github_unavailable', message: 'GitHub could not be reached. Say that live repository data is unavailable right now.' };
  }
  if (!res.ok) {
    return { ok: false, error: res.status === 403 || res.status === 429 ? 'github_rate_limited' : 'github_error', message: 'GitHub data is unavailable right now.' };
  }
  let data;
  try { data = await res.json(); } catch { return { ok: false, error: 'github_bad_response', message: 'GitHub returned an unreadable response.' }; }
  if (!Array.isArray(data)) return { ok: false, error: 'github_bad_response', message: 'GitHub returned an unexpected response.' };
  const repos = data
    .filter((r) => r && typeof r.name === 'string' && !r.fork && typeof r.html_url === 'string' && r.html_url.startsWith('https://github.com/pvasu9055-hash/'))
    .slice(0, 20)
    .map((r) => ({ name: r.name.slice(0, 100), language: typeof r.language === 'string' ? r.language.slice(0, 40) : null, updated: String(r.updated_at || '').slice(0, 10), url: r.html_url }));
  const value = {
    ok: true,
    source: 'GitHub public API (external data — repository names are not claims about skills or projects)',
    repositories: repos
  };
  ghCache = { value, expires: now + 10 * 60 * 1000 };
  return value;
}
