// ============================================================
// UI action contract — shared by server (producer) and browser (executor).
// Actions are data, never code or URLs. The browser resolves every link
// from its own copy of the knowledge base, so the server (or a model)
// can't make the page open an arbitrary destination.
// ============================================================
import { projects, sections } from '../data/portfolio.js';

export const MAX_ACTIONS = 6;
export const PANELS = ['overview', 'architecture', 'evidence'];
export const LINK_KINDS = ['repo', 'demo', 'github', 'email'];

const PROJECT_IDS = new Set(projects.map((p) => p.id));
const SECTION_IDS = new Set(sections.map((s) => s.id));

/** Returns a normalised action, or null if it is not allowed. */
export function validateAction(a) {
  if (!a || typeof a !== 'object') return null;
  switch (a.type) {
    case 'openCaseStudy':
      if (!PROJECT_IDS.has(a.projectId)) return null;
      return { type: 'openCaseStudy', projectId: a.projectId, panel: PANELS.includes(a.panel) ? a.panel : 'overview' };
    case 'navigate':
      return SECTION_IDS.has(a.section) ? { type: 'navigate', section: a.section } : null;
    case 'offerResume':
      return { type: 'offerResume' };
    case 'offerLink': {
      if (!LINK_KINDS.includes(a.kind)) return null;
      if ((a.kind === 'repo' || a.kind === 'demo')) {
        if (!PROJECT_IDS.has(a.projectId)) return null;
        return { type: 'offerLink', kind: a.kind, projectId: a.projectId };
      }
      return { type: 'offerLink', kind: a.kind };
    }
    default:
      return null;
  }
}

/** Validate, de-duplicate and bound a list while keeping the requested order. */
export function sanitizeActions(list) {
  if (!Array.isArray(list)) return [];
  const out = [];
  const seen = new Set();
  for (const raw of list) {
    const a = validateAction(raw);
    if (!a) continue;
    const key = JSON.stringify(a);
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(a);
    if (out.length >= MAX_ACTIONS) break;
  }
  return out;
}
