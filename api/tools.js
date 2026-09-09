import * as data from './portfolioData.js';

// ============================================================
// VASU AI — Tool Registry
// Two kinds of tools:
//  - DATA tools: executed on the server, return real JSON the
//    model can ground its answer in.
//  - ACTION tools: validated on the server (allowlist), then
//    turned into an `action` descriptor sent to the browser,
//    which is the only thing allowed to touch the DOM. The
//    server never executes arbitrary JS in the client.
// ============================================================

const VALID_SECTIONS = ['hero', 'projects', 'experience', 'certs', 'ai', 'contact'];
const VALID_PROJECT_IDS = ['docsign', 'civilianshield', 'skillgap', 'aicode'];

export const toolSchemas = [
  tool('getProfile', 'Get Vasu\'s profile summary and education.', {}),
  tool('getSkills', 'Get Vasu\'s skills grouped by category.', {}),
  tool('getExperience', 'Get Vasu\'s work experience.', {}),
  tool('getEducation', 'Get Vasu\'s education history.', {}),
  tool('getCertifications', 'Get Vasu\'s certifications.', {}),
  tool('getResume', 'Get resume file info.', {}),
  tool('getProjects', 'Get the full list of portfolio projects.', {}),
  tool('getProject', 'Get full details for one project by id.', {
    projectId: { type: 'string', description: 'One of docsign, civilianshield, skillgap, aicode' }
  }, ['projectId']),
  tool('getProjectArchitecture', 'Get the architecture explanation for one project.', {
    projectId: { type: 'string' }
  }, ['projectId']),
  tool('getProjectEvidence', 'Get evidence (live demo, repo, tech, features) for one project.', {
    projectId: { type: 'string' }
  }, ['projectId']),
  tool('getProjectCode', 'Attempt to get embedded source code for a project (usually not available — use GitHub instead).', {
    projectId: { type: 'string' }
  }, ['projectId']),
  tool('findProjectsByTechnology', 'Find projects that use a given technology.', {
    technology: { type: 'string' }
  }, ['technology']),
  tool('findProjectsByRole', 'Find projects most relevant to a target job role.', {
    role: { type: 'string', description: 'e.g. java, backend, full stack, ai, frontend' }
  }, ['role']),
  tool('compareProjects', 'Compare two projects side by side.', {
    projectA: { type: 'string' },
    projectB: { type: 'string' }
  }, ['projectA', 'projectB']),
  tool('generateRecruiterSummary', 'Generate a structured recruiter-facing evaluation for a target role.', {
    role: { type: 'string' }
  }, ['role']),
  tool('generateQuickPitch', 'Generate the 30-second pitch: who, what, strongest project, evidence, next action.', {}),
  tool('getGitHubRepositories', 'Get Vasu\'s real public GitHub repositories.', {}),
  tool('getGitHubRepository', 'Get real public details for one GitHub repository.', {
    repository: { type: 'string' }
  }, ['repository']),
  tool('getGitHubActivity', 'Get Vasu\'s recent real public GitHub activity.', {}),

  // ---- UI action tools ----
  tool('navigateToSection', 'Scroll the portfolio to a section.', {
    section: { type: 'string', enum: VALID_SECTIONS }
  }, ['section']),
  tool('openProject', 'Open a project\'s detail modal in the UI.', {
    projectId: { type: 'string', enum: VALID_PROJECT_IDS }
  }, ['projectId']),
  tool('openArchitecture', 'Open a project\'s architecture explanation in the UI (also returns the architecture text).', {
    projectId: { type: 'string', enum: VALID_PROJECT_IDS }
  }, ['projectId']),
  tool('openEvidence', 'Open a project\'s evidence panel in the UI (also returns the evidence data).', {
    projectId: { type: 'string', enum: VALID_PROJECT_IDS }
  }, ['projectId']),
  tool('openResume', 'Open/download the resume PDF in a new tab.', {}),
  tool('openGitHub', 'Open the GitHub profile in a new tab.', {}),
  tool('openContact', 'Scroll to the contact section.', {})
];

function tool(name, description, properties, required = []) {
  return {
    type: 'function',
    function: {
      name,
      description,
      parameters: {
        type: 'object',
        properties,
        required
      }
    }
  };
}

const ACTION_TOOLS = new Set([
  'navigateToSection',
  'openProject',
  'openArchitecture',
  'openEvidence',
  'openResume',
  'openGitHub',
  'openContact'
]);

// Execute a single tool call. Returns { result, action? }
// `result` is what's fed back to the model as the tool output.
// `action` (if present) is appended to the actions[] array sent to the client.
export async function executeTool(name, args) {
  switch (name) {
    case 'getProfile':
      return { result: data.getProfile() };
    case 'getSkills':
      return { result: data.getSkills() };
    case 'getExperience':
      return { result: data.getExperience() };
    case 'getEducation':
      return { result: data.getEducation() };
    case 'getCertifications':
      return { result: data.getCertifications() };
    case 'getResume':
      return { result: data.getResumeInfo() };
    case 'getProjects':
      return { result: data.getProjects() };
    case 'getProject':
      return { result: data.getProject(args) };
    case 'getProjectArchitecture':
      return { result: data.getProjectArchitecture(args) };
    case 'getProjectEvidence':
      return { result: data.getProjectEvidence(args) };
    case 'getProjectCode':
      return { result: data.getProjectCode(args) };
    case 'findProjectsByTechnology':
      return { result: data.findProjectsByTechnology(args) };
    case 'findProjectsByRole':
      return { result: data.findProjectsByRole(args) };
    case 'compareProjects':
      return { result: data.compareProjects(args) };
    case 'generateRecruiterSummary':
      return { result: data.generateRecruiterSummary(args) };
    case 'generateQuickPitch':
      return { result: data.generateQuickPitch() };
    case 'getGitHubRepositories':
      return { result: await data.getGitHubRepositories() };
    case 'getGitHubRepository':
      return { result: await data.getGitHubRepository(args) };
    case 'getGitHubActivity':
      return { result: await data.getGitHubActivity() };

    // ---- action tools: validate against allowlist, no arbitrary JS ----
    case 'navigateToSection': {
      const section = String(args?.section || '');
      if (!VALID_SECTIONS.includes(section)) {
        return { result: { ok: false, message: `Unknown section "${section}".` } };
      }
      return {
        result: { ok: true, message: `Navigated to ${section}.` },
        action: { type: 'navigate', section }
      };
    }
    case 'openProject': {
      const projectId = normalizeId(args?.projectId);
      if (!VALID_PROJECT_IDS.includes(projectId)) {
        return { result: { ok: false, message: `Unknown project "${args?.projectId}".` } };
      }
      return {
        result: { ok: true, message: `Opened ${projectId}.` },
        action: { type: 'openProject', projectId }
      };
    }
    case 'openArchitecture': {
      const projectId = normalizeId(args?.projectId);
      const archResult = data.getProjectArchitecture({ projectId });
      if (!archResult.found) return { result: archResult };
      return {
        result: archResult,
        action: { type: 'openArchitecture', projectId, architecture: archResult.architecture, name: archResult.name }
      };
    }
    case 'openEvidence': {
      const projectId = normalizeId(args?.projectId);
      const evResult = data.getProjectEvidence({ projectId });
      if (!evResult.found) return { result: evResult };
      return {
        result: evResult,
        action: { type: 'openEvidence', projectId, evidence: evResult.evidence, name: evResult.name }
      };
    }
    case 'openResume':
      return {
        result: { ok: true, message: 'Opened resume.' },
        action: { type: 'openResume' }
      };
    case 'openGitHub':
      return {
        result: { ok: true, message: 'Opened GitHub profile.' },
        action: { type: 'openGitHub' }
      };
    case 'openContact':
      return {
        result: { ok: true, message: 'Navigated to contact.' },
        action: { type: 'navigate', section: 'contact' }
      };
    default:
      return { result: { ok: false, message: `Unknown tool "${name}".` } };
  }
}

export function isActionTool(name) {
  return ACTION_TOOLS.has(name);
}

function normalizeId(input) {
  return String(input || '').toLowerCase().replace(/[^a-z]/g, '');
}
