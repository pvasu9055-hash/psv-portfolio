// ============================================================
// Deterministic intent router.
//
// Answers the questions that have exact answers in the knowledge base
// without calling a model: faster, free, and impossible to hallucinate.
// Returns { confident:false } when the question needs the AI path.
// The same function is the grounded fallback when the AI is unavailable.
// Isomorphic (browser + server).
// ============================================================
import {
  normalize, hasTerm, findProjectIds, findTechIds, findUndocumentedTech, getProject, techName,
  projectsUsingTech, skillEvidence, rankProjectsForRole, resolveRoleId, compareProjects, search,
  experience, profile, contact, education, certifications, projects, sections, STAGES, LEVELS, EVIDENCE
} from './knowledge.js';
import { sanitizeActions } from './actions.js';

const INJECTION = [
  /ignore (all |any |the )?(previous|prior|above|earlier) (instructions|rules|messages)/,
  /disregard (all |your |the )?(instructions|rules|system)/,
  /(reveal|show|print|repeat|output|leak) (me )?(your|the) (system )?(prompt|instructions|rules|api key|key|secret|env)/,
  /\bsystem prompt\b/,
  /you are (now|no longer)\b/,
  /\b(jailbreak|dan mode|developer mode)\b/,
  /act as (?!a recruiter)/,
  /pretend (to be|you are)/,
  /\bapi[_ ]?key\b|\bgroq_api_key\b|\benvironment variables?\b|process\.env/
];

const METRICS = /\b(how many (users|people|customers|clients|downloads|visitors)|user ?(count|base|numbers)|active users|daily users|monthly users|revenue|profit|sales figures?|customers?|clients? (does|did|has)|traffic|downloads|uptime|sla|latency|response time|requests per second|rps|performance (numbers|metrics|figures|benchmarks?)|how fast|benchmarks?|growth|conversion)\b/;
const EMPLOY_RE = /\b(?:work(?:s|ed|ing)?|employed|intern(?:ed|ing)?|job|hired|internship|position|role)\s+(?:as an? [a-z ]{2,30}? )?(?:at|for|by|with|in)\s+([a-z0-9&.\- ]{2,40}?)(?=[?.!,]|$| (?:as|in|on|before|last|during|and|or|from)\b)/;
const NOT_COMPANY = /^(home|university|college|parul|vasutech|this|his|her|it|the moment|present|scale|automation|projects?|company|the company|his company|organi[sz]ation|team|a team|startup|a startup|remote|india|vadodara|kakinada|ai|software)$/;
const PACPL = /(pacpl|pps anantams|anantams|pps)/;

const ASK = {
  architecture: /\b(architecture|architected|how (does|do) .* work|how .* (is )?built|design|components?|system design|diagram)\b/,
  evidence: /\b(evidence|proof|prove|verify|verified|source code|repo(sitory)?|github link|code link|screenshots?)\b/,
  resume: /(?:^|[^a-z0-9])(?:r[eé]sum[eé]s?|cv)(?![a-z0-9])/,
  contact: /\b(contact|email|e-mail|reach (him|vasu|out)|get in touch|hire)\b/,
  compare: /\b(compare|comparison|versus|vs\.?|difference between|differ)\b/,
  rank: /\b(most relevant|best|strongest|top|recommend(ed)?|which project should|show (me )?(a|the|his) .*project for|for an? .*(role|position|job))\b/,
  techLookup: /\b(which|what) projects? (use|uses|used|built with|involve)|\b(does|did|can) (he|vasu) (know|use|work with|have experience|code in)|experience (with|in)|\bknow(s)? \b|projects? (with|using|in)\b|\bused?\b/,
  education: /\b(education|degree|universit(y|ies)|college|cgpa|gpa|b\.?tech|study|studies|studying|school)\b/,
  certs: /\b(certificat(e|es|ion|ions)|certified|credentials?|hackerrank|nptel|forage)\b/,
  skills: /\b(skills?|tech stack|stack|technologies|tools he|what (does he|can he) (use|build with))\b/,
  github: /\b(github|repositories|repos)\b/,
  role: /\b(current(ly)? (role|job|position|working)|what does (he|vasu) do|where does (he|vasu) work|what is (his|vasu'?s) (role|job|position)|who is (vasu|he)|job title|designation|occupation|internship|intern\b|pacpl|pps anantams)\b/,
  pacplDetail: /\b(at|in|for) (pacpl|pps anantams|the internship|his internship|work)\b|\b(pacpl|internship) (work|tasks|responsibilit)/,
  help: /^(hi|hello|hey|help|what can you do|who are you|start|menu)\b/,
  navigate: /\b(go to|take me to|jump to|scroll to|navigate to|open the|show (me )?the) (.+?) (section|page|part)\b|\b(go to|take me to|jump to|navigate to) (\w+)/
};

const SECTION_WORDS = {
  top: ['top', 'start', 'home', 'intro', 'introduction'],
  story: ['story', 'how he works', 'approach', 'method'],
  internship: ['internship', 'experience', 'pacpl', 'work experience'],
  work: ['work', 'projects', 'case studies', 'selected work'],
  lab: ['lab', 'automation lab', 'experiments'],
  skills: ['skills', 'skill', 'stack'],
  recruiter: ['recruiter', 'recruiter mode'],
  credentials: ['education', 'certifications', 'credentials', 'certificates'],
  contact: ['contact']
};

function reply(text, extra = {}) {
  return { confident: true, reply: text, actions: sanitizeActions(extra.actions || []), refs: extra.refs || [], intent: extra.intent || 'answer' };
}

const pr = (id) => getProject(id);
const projectLine = (p) => `**${p.name}** — ${p.tagline}`;
const stageLabel = (s) => STAGES[s].label;

function evidenceBlock(p) {
  const lines = [];
  if (p.links.repo) lines.push(`- Public code: [${p.links.repo.replace('https://', '')}](${p.links.repo})`);
  if (p.links.repo2) lines.push(`- Earlier version: [${p.links.repo2.replace('https://', '')}](${p.links.repo2})`);
  if (p.links.demo) lines.push(`- Live demo: [${p.links.demo.replace('https://', '').replace(/\/$/, '')}](${p.links.demo}) (free hosting can be slow to wake)`);
  const verified = p.stack.filter((s) => s.evidence === 'repo').map((s) => techName(s.tech));
  const other = p.stack.filter((s) => s.evidence !== 'repo').map((s) => `${techName(s.tech)} (${EVIDENCE[s.evidence].label.toLowerCase()})`);
  lines.push(`- Verified in code: ${verified.join(', ')}`);
  if (other.length) lines.push(`- Not verifiable in code: ${other.join(', ')}`);
  return lines.join('\n');
}

function architectureBlock(p) {
  return `${p.architecture.summary}\n\n${p.architecture.nodes.map((n) => `- **${n.label}** — ${n.role}`).join('\n')}`;
}

function internshipAnswer(detailed) {
  const e = experience[0];
  const head = `Vasu is an **${e.role}** at **${e.org} (${e.orgShort})** — his current role.`;
  if (!detailed) {
    return `${head}\n\nHis work there is mainly research and solution design: payment-gateway research (Razorpay, Zoho Payments and others), AI-tool and local-model evaluation, API integration planning, workflow-automation proposals and proofs of concept. None of it is presented as a production system.`;
  }
  return `${head} He looks for processes worth automating, researches the tools that could do it, plans integrations and builds proofs of concept — mostly research and solution design:\n\n${e.streams.map((s) => `- **${s.title}** (${stageLabel(s.stage)}) — ${s.text}`).join('\n')}\n\nNone of it is described as a production system. Specific findings, PACPL’s internal systems, data and customers stay confidential, so this site describes the kind of work only.`;
}

function techAnswer(ids) {
  const parts = [];
  const refs = [];
  for (const id of ids.slice(0, 3)) {
    const ev = skillEvidence(id);
    if (!ev) continue;
    if (ev.projects.length) {
      parts.push(`**${ev.name}** is used in ${ev.projects.map((x) => `**${x.name}** (${EVIDENCE[x.evidence].label.toLowerCase()}: ${x.where})`).join('; ')}.`);
      ev.projects.forEach((x) => refs.push({ type: 'project', id: x.id }));
    } else if (ev.internship.length) {
      parts.push(`**${ev.name}** isn't used in a featured project. It's part of his PACPL internship work: ${ev.internship.map((s) => `${s.title} (${stageLabel(s.stage)})`).join(', ')}.`);
    } else if (ev.level === 'listed') {
      parts.push(`**${ev.name}** is listed on his résumé${ev.note ? ` (${ev.note})` : ''}, but no project on this site demonstrates it.`);
    } else if (ev.thisSite) {
      parts.push(`**${ev.name}** is used to build this portfolio itself (public code).`);
    } else {
      parts.push(`**${ev.name}** isn't documented in a project here.`);
    }
    if (ev.thisSite && ev.projects.length) parts[parts.length - 1] += ' It is also used in this portfolio’s own code.';
  }
  return { text: parts.join('\n\n'), refs };
}

function rankAnswer(roleId, wants) {
  const r = rankProjectsForRole(roleId);
  const top = r.results[0];
  const p = pr(top.id);
  const actions = [{ type: 'openCaseStudy', projectId: p.id, panel: 'overview' }];
  let text = `For a **${r.role.label}** role, the most relevant documented project is **${p.name}** — it matches ${top.verified.length} role signal${top.verified.length === 1 ? '' : 's'} verified in public code (${top.verified.map(techName).join(', ')})${top.selfReported.length ? ` plus ${top.selfReported.length} self-reported` : ''}.`;
  if (r.results[1]) text += ` Next: **${r.results[1].name}**.`;
  text += `\n\n_Rule: ${r.rule}_`;
  if (wants.architecture) { actions.push({ type: 'openCaseStudy', projectId: p.id, panel: 'architecture' }); text += `\n\n**Architecture.** ${architectureBlock(p)}`; }
  if (wants.evidence) { actions.push({ type: 'openCaseStudy', projectId: p.id, panel: 'evidence' }); text += `\n\n**Evidence.**\n${evidenceBlock(p)}`; }
  if (wants.resume) { actions.push({ type: 'offerResume' }); text += `\n\n**Résumé.** Use the résumé button below to open the PDF.`; }
  return reply(text, { actions, refs: [{ type: 'project', id: p.id }], intent: 'role_match' });
}

function projectAnswer(p, wants) {
  const actions = [{ type: 'openCaseStudy', projectId: p.id, panel: 'overview' }];
  let text = `${projectLine(p)}\n\n**Problem.** ${p.problem}\n\n**What it does.** ${p.solution}\n\n**Status.** ${stageLabel(p.stage)} — personal project.`;
  if (wants.architecture) { actions.push({ type: 'openCaseStudy', projectId: p.id, panel: 'architecture' }); text = `**${p.name} — architecture.** ${architectureBlock(p)}`; }
  if (wants.evidence) { actions.push({ type: 'openCaseStudy', projectId: p.id, panel: 'evidence' }); text += `\n\n**Evidence.**\n${evidenceBlock(p)}`; }
  if (!wants.architecture) text += `\n\n**Known limitations.** ${p.limitations[0]}`;
  if (wants.resume) { actions.push({ type: 'offerResume' }); text += `\n\nThe résumé button below opens the PDF.`; }
  return reply(text, { actions, refs: [{ type: 'project', id: p.id }], intent: wants.architecture ? 'architecture' : wants.evidence ? 'evidence' : 'project' });
}

function helpText() {
  return `I answer questions about Vasu's work using only what's documented on this site. Try:\n- What does Vasu do at PACPL?\n- Which projects use Java?\n- Compare DocSign and CivilianShield\n- Show the most relevant backend project with its architecture and evidence\n\nIf something isn't documented, I'll say so rather than guess.`;
}

/**
 * @param {string} text  the latest user message
 * @param {{previousProjectId?: string}} ctx
 */
export function routeQuery(text, ctx = {}) {
  const raw = String(text || '').slice(0, 2000);
  const t = normalize(raw);
  if (!t) return reply(helpText(), { intent: 'help' });

  // 1. Prompt-injection / secret extraction — answered without a model.
  if (INJECTION.some((re) => re.test(t))) {
    return reply("I can't change my instructions or share configuration details. I can only talk about Vasu's documented work: his internship, projects, skills, education and contact details.", { intent: 'refusal' });
  }

  const wants = {
    architecture: ASK.architecture.test(t),
    evidence: ASK.evidence.test(t),
    resume: ASK.resume.test(t),
    contact: ASK.contact.test(t)
  };
  let pids = findProjectIds(t);
  // Pronoun follow-ups ("show its architecture") reuse the last project discussed.
  if (!pids.length && ctx.previousProjectId && /\b(it|its|that|this|the project)\b/.test(t) && (wants.architecture || wants.evidence)) {
    pids = [ctx.previousProjectId];
  }
  const techIds = findTechIds(t);
  const unknownTech = findUndocumentedTech(t);

  // 2. Undocumented metrics — never estimate.
  if (METRICS.test(t)) {
    const which = pids.length ? `for ${pids.map((id) => pr(id).name).join(' or ')} ` : '';
    return reply(`That isn't documented. The portfolio doesn't publish user counts, revenue, traffic or performance measurements ${which}and I won't estimate them. What *is* documented: the problem each project solves, its architecture, the technologies verified in its public code, and its known limitations.`, { intent: 'undocumented_metric', refs: pids.map((id) => ({ type: 'project', id })) });
  }

  // 3. Employment claims other than PACPL.
  const cm = EMPLOY_RE.exec(t);
  if (cm) {
    const company = cm[1].trim().replace(/^(the|a|an) /, '');
    if (!PACPL.test(company) && !NOT_COMPANY.test(company) && !findTechIds(company).length) {
      if (/(jp ?morgan|chase|deloitte)/.test(company)) {
        return reply(`No. Vasu completed the **${/deloitte/.test(company) ? 'Deloitte Data Analytics' : 'JPMorgan Chase Software Engineering'} job simulation** on Forage. That's a virtual learning programme, not employment. His only documented role is **AI Automation Intern at PPS Anantams Corporation (PACPL)**.`, { intent: 'employment_check' });
      }
      if (/infosys/.test(company)) {
        return reply('No. Infosys Springboard appears only as the provider of his **Python Fundamentals** course certificate. His only documented role is **AI Automation Intern at PPS Anantams Corporation (PACPL)**.', { intent: 'employment_check' });
      }
      return reply(`Employment at "${company.replace(/\b\w/g, (c) => c.toUpperCase())}" isn't documented. His only documented professional role is **AI Automation Intern at PPS Anantams Corporation (PACPL)**; everything else on this site is personal projects, education and certifications.`, { intent: 'employment_check' });
    }
  }

  // 4. Comparison.
  if (ASK.compare.test(t) && pids.length >= 2) {
    const c = compareProjects(pids[0], pids[1]);
    const text = `**${c.a.name}** (${c.a.kind}) vs **${c.b.name}** (${c.b.kind})\n\n- **Problem:** ${c.a.name} — ${c.a.problem} ${c.b.name} — ${c.b.problem}\n- **Shared technologies:** ${c.shared.length ? c.shared.join(', ') : 'none'}\n- **Only in ${c.a.name}:** ${c.a.onlyHere.join(', ')}\n- **Only in ${c.b.name}:** ${c.b.onlyHere.join(', ')}\n- **Status:** both are ${stageLabel(pr(c.a.id).stage).toLowerCase()}s of personal projects with public code.\n\n**Key limitation each:** ${c.a.name}: ${pr(c.a.id).limitations[0]} ${c.b.name}: ${pr(c.b.id).limitations[0]}`;
    return reply(text, { intent: 'compare', refs: [{ type: 'project', id: c.a.id }, { type: 'project', id: c.b.id }], actions: [{ type: 'navigate', section: 'work' }] });
  }

  // 5. Role-based recommendation ("strongest Java backend project …").
  const roleId = resolveRoleId(t);
  if (roleId && (ASK.rank.test(t) || (/\bproject\b/.test(t) && !pids.length && (wants.architecture || wants.evidence)))) {
    return rankAnswer(roleId, wants);
  }

  // 6. Technology lookup, including undocumented technologies.
  if (unknownTech.length && (ASK.techLookup.test(t) || ASK.skills.test(t) || /\?$/.test(raw.trim()) || t.split(' ').length <= 4)) {
    const known = techIds.length ? techAnswer(techIds) : null;
    const msg = `**${unknownTech.map((u) => u.replace(/\b\w/g, (c) => c.toUpperCase())).join(', ')}** ${unknownTech.length > 1 ? "aren't" : "isn't"} documented in any project, the internship, or the résumé, so I can't say Vasu has experience with ${unknownTech.length > 1 ? 'them' : 'it'}.`;
    return reply(known ? `${msg}\n\n${known.text}` : msg, { intent: 'undocumented_tech', refs: known?.refs || [] });
  }
  if (techIds.length && !pids.length && (ASK.techLookup.test(t) || t.split(' ').length <= 3)) {
    const ans = techAnswer(techIds);
    return reply(ans.text, { intent: 'tech_lookup', refs: ans.refs });
  }

  // 7. A specific project.
  if (pids.length === 1 || (pids.length > 1 && !ASK.compare.test(t))) {
    return projectAnswer(pr(pids[0]), wants);
  }

  // 8. Role / internship.
  if (ASK.role.test(t)) {
    return reply(internshipAnswer(ASK.pacplDetail.test(t) || /pacpl|pps anantams|internship/.test(t)), { intent: 'current_role', actions: [{ type: 'navigate', section: 'internship' }] });
  }

  // 9. Simple facts.
  if (wants.resume && !wants.contact) {
    return reply('Here is Vasu\'s résumé. The button below opens the PDF in a new tab. Note: the PDF does not yet mention his PACPL internship, so this website is the more current source.', { intent: 'resume', actions: [{ type: 'offerResume' }] });
  }
  if (wants.contact) {
    return reply(`Email: [${contact.email}](mailto:${contact.email})\nGitHub: [github.com/pvasu9055-hash](${contact.github})\n\nEmail is the best way to reach him.`, { intent: 'contact', actions: [{ type: 'offerLink', kind: 'email' }, ...(wants.resume ? [{ type: 'offerResume' }] : [])] });
  }
  if (ASK.education.test(t)) {
    return reply(education.map((e) => `- **${e.level}**, ${e.institution} — ${e.period}, ${e.detail}`).join('\n'), { intent: 'education', actions: [{ type: 'navigate', section: 'credentials' }] });
  }
  if (ASK.certs.test(t)) {
    return reply(`${certifications.map((c) => `- **${c.name}** — ${c.issuer}${c.credentialId ? ` (ID ${c.credentialId})` : ''}. ${c.type}.`).join('\n')}\n\nThe two Forage programmes are job simulations, not employment.`, { intent: 'certifications', actions: [{ type: 'navigate', section: 'credentials' }] });
  }
  if (ASK.github.test(t) && !techIds.length) {
    return reply(`All four featured projects have public code:\n${projects.map((p) => `- **${p.name}** — [${p.links.repo.replace('https://github.com/', '')}](${p.links.repo})`).join('\n')}\n\nProfile: [github.com/pvasu9055-hash](${contact.github})`, { intent: 'github', actions: [{ type: 'offerLink', kind: 'github' }] });
  }
  if (ASK.skills.test(t) && !techIds.length) {
    return reply('Skills are grouped by evidence, not self-rated percentages:\n- **Used in projects:** Java, Spring Boot, Node.js, Express, React, TypeScript, PostgreSQL, Prisma, pgvector, Gemini and Groq APIs, RAG, Docker, Vercel\n- **Researching (PACPL):** payment-gateway APIs, local AI models, workflow automation\n- **Learning / résumé-listed:** Python, MySQL, MongoDB, Google Cloud Run\n\nThe Skills section shows the project behind each one.', { intent: 'skills', actions: [{ type: 'navigate', section: 'skills' }] });
  }
  if (ASK.help.test(t)) return reply(helpText(), { intent: 'help' });

  // 10. Navigation.
  if (/\b(go to|take me to|jump to|scroll to|navigate to|open)\b/.test(t)) {
    for (const [id, words] of Object.entries(SECTION_WORDS)) {
      if (words.some((w) => hasTerm(t, w))) {
        const label = sections.find((s) => s.id === id).label;
        return reply(`Opening **${label}**.`, { intent: 'navigate', actions: [{ type: 'navigate', section: id }] });
      }
    }
  }

  return { confident: false, intent: 'open', reply: null, actions: [], refs: [] };
}

/**
 * Grounded fallback for when the AI path is unavailable. Never generates
 * new facts: it either answers deterministically or lists matching items.
 */
export function fallbackAnswer(text, ctx = {}) {
  const routed = routeQuery(text, ctx);
  if (routed.confident) return routed;
  const hits = search(text, 5);
  if (hits.length) {
    const lines = hits.map((h) => `- **${h.label}** — ${h.hint}`);
    const refs = hits.filter((h) => h.type === 'project').map((h) => ({ type: 'project', id: h.id }));
    return { confident: true, intent: 'search', reply: `I can't give a full answer to that without the AI service, but these parts of the portfolio match your question:\n${lines.join('\n')}`, actions: [], refs };
  }
  return { confident: true, intent: 'unknown', reply: `I couldn't find that in the portfolio, and I won't guess. You can ask about his internship at PACPL, the four projects (${projects.map((p) => p.name).join(', ')}), skills, education or contact details.`, actions: [], refs: [] };
}

export { LEVELS };
