// ============================================================
// VASU AI — Portfolio Knowledge Layer
// Single source of truth for structured portfolio data.
// Every fact in here is what actually appears on vasutech.online
// and in the resume. Tools only ever read from this file —
// nothing here is invented at request time.
// ============================================================

export const profile = {
  name: 'Penkey Sri Vasu',
  shortName: 'Vasu',
  dob: 'October 20, 2005',
  nativePlace: 'Kakinada, Andhra Pradesh, India',
  currentCity: 'Vadodara, Gujarat, India (for studies)',
  summary:
    'Software Engineering student building AI-powered, cloud-native full-stack apps with React.js, Node.js, Spring Boot, PostgreSQL, Docker, and AWS.',
  contact: {
    phone: '+91-9014735556',
    email: 'pvasu9055@gmail.com',
    github: 'github.com/pvasu9055-hash',
    portfolio: 'vasutech.online'
  },
  languagesSpoken: ['English', 'Hindi', 'Telugu']
};

export const education = [
  {
    level: 'B.Tech CSE',
    institution: 'Parul University, Vadodara, Gujarat',
    period: '2023–2027',
    detail: 'CGPA 7.25/10'
  },
  {
    level: 'Intermediate (MPC)',
    institution: 'Narayana Junior College, Kakinada',
    period: null,
    detail: '826/1000'
  },
  {
    level: 'SSC',
    institution: 'Narayana EM School, Kakinada',
    period: null,
    detail: '557/600 (92.83%)'
  }
];

export const skills = {
  languages: ['Java', 'Python', 'JavaScript', 'SQL', 'HTML/CSS'],
  frameworksAndDbs: [
    'Spring Boot',
    'React.js',
    'Node.js',
    'Express.js',
    'PostgreSQL',
    'MySQL',
    'MongoDB'
  ],
  cloudAndDevOps: [
    'AWS',
    'GCP (Cloud Run)',
    'Docker',
    'Vercel',
    'Render',
    'GitHub Actions',
    'CI/CD'
  ],
  tools: [
    'Git',
    'GitHub',
    'Postman',
    'IntelliJ IDEA',
    'VS Code',
    'REST APIs',
    'WebSocket',
    'Groq API'
  ]
};

// projectData keys MUST match the `projKeys` array / modal keys already
// used in index.html (docsign, civilianshield, skillgap, aicode) so that
// UI actions (openProject) can address the exact same DOM modal.
export const projects = {
  docsign: {
    id: 'docsign',
    name: 'DocSign',
    tag: 'AI-Powered Digital Document Signature Platform',
    problem:
      'Paper-based document signing is slow, insecure, and hard to audit.',
    solution:
      'A cloud-based platform for uploading, digitally signing, sharing, and managing PDF documents securely, replacing paper-based workflows.',
    description:
      'Full stack built with JWT authentication, AI-powered document summarization, public signing links, audit logging, and automated email notifications via Nodemailer. Deployed as a scalable multi-cloud app: frontend on Vercel, backend on AWS Elastic Beanstalk, with Cloudflare integration.',
    architecture:
      'React/TypeScript SPA (Vercel) talks to an Express.js REST API (AWS Elastic Beanstalk) over HTTPS via Cloudflare. Prisma ORM sits in front of a PostgreSQL database hosted on Supabase. JWT issued at login is sent on every request and validated by Express middleware. Uploaded PDFs are stored and processed server-side; an AI summarization step calls an LLM to generate a plain-English summary of each document. Every signing action is written to an audit log table. Nodemailer sends signing-link and completion emails through SMTP.',
    technologies: [
      'React.js',
      'TypeScript',
      'Node.js',
      'Express.js',
      'PostgreSQL',
      'Supabase',
      'Prisma',
      'AWS Elastic Beanstalk',
      'Vercel',
      'Cloudflare'
    ],
    features: [
      'JWT authentication',
      'AI document summarization',
      'Public signing links',
      'Audit logging',
      'Automated email via Nodemailer'
    ],
    role: ['full-stack', 'backend', 'cloud'],
    repository: null, // no public repo linked from the portfolio for this project
    demo: 'https://docsign.vasutech.online/',
    liveStatus: 'live',
    img: 'docsign.png'
  },
  civilianshield: {
    id: 'civilianshield',
    name: 'CivilianShield',
    tag: 'AI-Powered Civilian Safety Platform',
    problem:
      'Civilians in emergencies need a fast, reliable way to alert contacts and responders with location context.',
    solution:
      'A production-ready, full-stack civilian safety platform with 5+ REST API endpoints serving real users: SOS alerts, incident mapping, and an emergency contact module.',
    description:
      'Iterated across 3 major versions to reach the final stable release. Integrates an AI-based threat detection pipeline to automate emergency alert handling and improve response efficiency.',
    architecture:
      'A React frontend calls a Spring Boot REST API (5+ endpoints) for SOS alerts, incident reports, and contact management. Spring Boot persists to an H2 database. A WebSocket channel pushes real-time SOS/incident updates to connected clients instead of polling. An AI threat-detection step screens incoming reports before they are surfaced as active alerts.',
    technologies: ['Spring Boot', 'REST API', 'H2', 'WebSocket', 'React'],
    features: [
      'SOS alert system',
      'Incident mapping',
      'Emergency contact module',
      'AI-based threat detection pipeline',
      'Real-time updates via WebSocket'
    ],
    role: ['java', 'backend', 'full-stack'],
    repository: 'https://github.com/pvasu9055-hash/CivilianShield',
    demo: 'https://civilianshield.onrender.com/',
    liveStatus: 'live',
    img: 'civilianshield.png'
  },
  skillgap: {
    id: 'skillgap',
    name: 'Skill Gap Analyzer',
    tag: 'AI Career Intelligence Tool',
    problem:
      'Job seekers struggle to quickly see how their resume stacks up against a specific job description.',
    solution:
      'An AI-powered career intelligence platform that analyzes resumes against job descriptions and generates prioritized skill-gap reports in under 3 seconds.',
    description:
      'Leverages Groq LLM for rapid inference, streamlining resume and job description analysis using AI-powered insights.',
    architecture:
      'A React frontend collects the resume and job description and posts them to a Node.js serverless API on Vercel. The API sends both documents to the Groq LLM API for rapid inference and returns a structured, prioritized skill-gap report, rendered back in the UI in under 3 seconds end to end.',
    technologies: ['React', 'Node.js', 'Groq API', 'Vercel'],
    features: [
      'Resume vs job description analysis',
      'Prioritized skill-gap report',
      'Sub-3-second generation via Groq LLM'
    ],
    role: ['ai', 'full-stack', 'frontend'],
    repository: null,
    demo: 'https://analyzer.vasutech.online/',
    liveStatus: 'live',
    img: 'skillgap.png'
  },
  aicode: {
    id: 'aicode',
    name: 'AI Code Review Assistant',
    tag: 'GenAI Engineering Platform',
    problem:
      'Manual code review is slow and inconsistent, and teams struggle to enforce org-specific coding standards automatically.',
    solution:
      'A full-stack GenAI platform that automates software code reviews using Google Gemini, a multi-agent AI architecture, and Retrieval-Augmented Generation (RAG).',
    description:
      'Four specialized agents — Bug Detection, Security Review, Performance Optimization, and Code Quality — collaborate and merge results into a single comprehensive review. RAG lets teams upload their own coding standards (PDF/TXT), which are chunked, embedded via Gemini, stored in PostgreSQL with pgvector, and retrieved via semantic similarity search for context-aware reviews. Integrates directly with GitHub for repository and pull-request diff-based analysis, with an analytics dashboard tracking review scores, repo health, security issues, and trends over time.',
    architecture:
      'A React/TypeScript/Tailwind frontend talks to a Node.js/Express API backed by Prisma ORM over PostgreSQL with the pgvector extension. On PR/diff analysis, the backend fans the diff out to four specialized Gemini-backed agents (bug, security, performance, quality) running in parallel, then merges their findings into one review. Uploaded coding-standard docs are chunked, embedded via Gemini, stored as vectors in pgvector, and retrieved by semantic similarity to ground each review in team-specific standards (RAG). GitHub integration pulls repo/PR diffs directly. Hosted on Azure App Service with the frontend on Vercel.',
    technologies: [
      'React.js',
      'TypeScript',
      'Tailwind CSS',
      'Node.js',
      'Express.js',
      'Prisma ORM',
      'PostgreSQL + pgvector',
      'Google Gemini AI',
      'Multi-Agent AI',
      'RAG',
      'Azure App Service',
      'Vercel'
    ],
    features: [
      'Multi-agent AI code review (bug/security/performance/quality)',
      'RAG over org-specific coding standards',
      'GitHub PR diff-based analysis',
      'Analytics dashboard'
    ],
    role: ['ai', 'full-stack', 'backend'],
    repository: null,
    demo: 'https://aicode.vasutech.online/login',
    liveStatus: 'live',
    img: 'aicode.png'
  }
};

export const experience = [
  {
    title: 'Full Stack Developer',
    org: 'Freelance · Remote',
    location: 'Vadodara, Gujarat',
    period: 'Jan 2026 — Present',
    bullets: [
      'Developed and maintained 4+ full-stack web apps using Spring Boot, React, PostgreSQL, and Docker across AWS, Render, and Vercel.',
      'Integrated RESTful APIs, WebSocket channels, and third-party services into Spring Boot microservices with CI/CD pipelines — cut deployment time by 50%.',
      'Developed an AI-powered chat application using Groq API and real-time WebSocket communication, containerized with Docker for cloud deployment.'
    ]
  },
  {
    title: 'Open Source Developer',
    org: 'Open Source · GitHub',
    location: 'github.com/pvasu9055-hash',
    period: '2025 — Present',
    bullets: [
      'Maintained 5+ open-source repositories with clean architecture and Git best practices; contributed 100+ commits across full-stack and AI projects.',
      'Built and published an AI-powered CS tutor chatbot using Groq API (Llama model) with a Vercel serverless backend, handling 50+ concurrent sessions with secure API key management.'
    ]
  }
];

export const certifications = [
  { org: 'NPTEL · IIT Kharagpur', name: 'Computer Networks' },
  { org: 'HackerRank', name: 'Java (Basic)' },
  { org: 'HackerRank', name: 'SQL (Basic)' },
  { org: 'Forage', name: 'JPMorgan Chase Software Engineering Job Simulation' },
  { org: 'Forage', name: 'Deloitte Data Analytics Simulation' },
  { org: 'Infosys Springboard', name: 'Python Fundamentals' }
];

export const resume = {
  fileName: 'resume (1).pdf',
  urlPath: 'resume%20(1).pdf'
};

export const githubUsername = 'pvasu9055-hash';

// ---- Tool implementations ------------------------------------------------
// Every function below is a pure/deterministic lookup over the data above,
// EXCEPT the getGitHub* functions which call the real public GitHub API.

export function getProfile() {
  return { profile, education, verified: true };
}

export function getSkills() {
  return { skills, verified: true };
}

export function getExperience() {
  return { experience, verified: true };
}

export function getEducation() {
  return { education, verified: true };
}

export function getCertifications() {
  return { certifications, verified: true };
}

export function getResumeInfo() {
  return { resume, verified: true };
}

export function getProjects() {
  return { projects: Object.values(projects), verified: true };
}

export function getProject({ projectId }) {
  const key = normalizeProjectId(projectId);
  const p = projects[key];
  if (!p) {
    return {
      found: false,
      verified: false,
      message: `No project matching "${projectId}" is documented in the portfolio.`,
      availableProjects: Object.keys(projects)
    };
  }
  return { found: true, project: p, verified: true };
}

export function getProjectArchitecture({ projectId }) {
  const key = normalizeProjectId(projectId);
  const p = projects[key];
  if (!p) {
    return { found: false, verified: false, message: `No project matching "${projectId}".` };
  }
  return { found: true, projectId: key, name: p.name, architecture: p.architecture, verified: true };
}

export function getProjectEvidence({ projectId }) {
  const key = normalizeProjectId(projectId);
  const p = projects[key];
  if (!p) {
    return { found: false, verified: false, message: `No project matching "${projectId}".` };
  }
  return {
    found: true,
    projectId: key,
    name: p.name,
    evidence: {
      liveDemo: p.demo || null,
      repository: p.repository || null,
      technologiesUsed: p.technologies,
      featuresShipped: p.features,
      liveStatus: p.liveStatus
    },
    verified: true
  };
}

export function getProjectCode() {
  // No project has an in-portfolio code viewer / embedded source today.
  return {
    found: false,
    verified: false,
    message:
      "That information isn't documented in my portfolio. Source isn't embedded here — use openGitHub or the project's repository link instead.",
    simulated: false
  };
}

export function findProjectsByTechnology({ technology }) {
  if (!technology) return { matches: [], verified: true };
  const q = technology.toLowerCase();
  const matches = Object.values(projects).filter((p) =>
    p.technologies.some((t) => t.toLowerCase().includes(q))
  );
  return { query: technology, matches, verified: true };
}

export function findProjectsByRole({ role }) {
  if (!role) return { matches: [], verified: true };
  const q = role.toLowerCase();
  const roleMap = {
    java: 'java',
    backend: 'backend',
    'back-end': 'backend',
    'full stack': 'full-stack',
    fullstack: 'full-stack',
    'full-stack': 'full-stack',
    ai: 'ai',
    genai: 'ai',
    frontend: 'frontend',
    'front-end': 'frontend',
    'software engineer': 'backend'
  };
  const tag = roleMap[q] || q;
  const matches = Object.values(projects).filter((p) => p.role.includes(tag));
  return { query: role, resolvedTag: tag, matches, verified: true };
}

export function compareProjects({ projectA, projectB }) {
  const a = projects[normalizeProjectId(projectA)];
  const b = projects[normalizeProjectId(projectB)];
  if (!a || !b) {
    return {
      found: false,
      verified: false,
      message: `Couldn't find both projects to compare ("${projectA}", "${projectB}").`
    };
  }
  const sharedTech = a.technologies.filter((t) => b.technologies.includes(t));
  return {
    found: true,
    verified: true,
    comparison: {
      [a.id]: { name: a.name, technologies: a.technologies, role: a.role, features: a.features },
      [b.id]: { name: b.name, technologies: b.technologies, role: b.role, features: b.features },
      sharedTechnologies: sharedTech
    }
  };
}

export function generateRecruiterSummary({ role }) {
  const { matches } = findProjectsByRole({ role });
  const ranked = matches.length ? matches : Object.values(projects);
  const flatSkills = [
    ...skills.languages,
    ...skills.frameworksAndDbs,
    ...skills.cloudAndDevOps,
    ...skills.tools
  ];
  return {
    verified: true,
    targetRole: role,
    coreSkills: flatSkills,
    relevantProjects: ranked.map((p) => ({
      id: p.id,
      name: p.name,
      technologies: p.technologies,
      demo: p.demo,
      repository: p.repository
    })),
    experienceHighlights: experience,
    certifications,
    note: matches.length
      ? undefined
      : 'No project was tagged specifically for this role in the portfolio data; showing all documented projects instead.'
  };
}

export function generateQuickPitch() {
  // "30 SEC" mode — strongest project chosen by: has a public repo AND
  // is tagged backend/full-stack (closest to the freelance/production work
  // documented in experience). This is a documented, explainable selection,
  // not a fabricated ranking.
  const strongest = projects.civilianshield;
  return {
    verified: true,
    who: profile.summary,
    whatIBuild: 'AI-powered, cloud-native full-stack applications',
    coreSkills: [...skills.languages, ...skills.frameworksAndDbs].slice(0, 8),
    strongestProject: {
      id: strongest.id,
      name: strongest.name,
      why: 'Production-ready with 5+ live REST endpoints, real users, and a public repository as evidence.'
    },
    evidence: {
      repository: strongest.repository,
      demo: strongest.demo
    }
  };
}

function normalizeProjectId(input) {
  if (!input) return input;
  const key = String(input).toLowerCase().replace(/[^a-z]/g, '');
  const aliases = {
    docsign: 'docsign',
    civilianshield: 'civilianshield',
    skillgap: 'skillgap',
    skillgapanalyzer: 'skillgap',
    aicode: 'aicode',
    aicodereview: 'aicode',
    aicodereviewassistant: 'aicode'
  };
  return aliases[key] || key;
}

// ---- GitHub tools (real public API, no auth) ------------------------------

export async function getGitHubRepositories() {
  try {
    const res = await fetch(
      `https://api.github.com/users/${githubUsername}/repos?sort=updated&per_page=20`,
      { headers: { 'User-Agent': 'vasu-ai-agent' } }
    );
    if (res.status === 403) {
      return {
        verified: false,
        rateLimited: true,
        message: 'GitHub API rate limit reached — repository list unavailable right now.'
      };
    }
    if (!res.ok) {
      return { verified: false, message: `GitHub API returned ${res.status}.` };
    }
    const data = await res.json();
    return {
      verified: true,
      repositories: data.map((r) => ({
        name: r.name,
        description: r.description,
        language: r.language,
        stars: r.stargazers_count,
        url: r.html_url,
        updatedAt: r.updated_at,
        fork: r.fork
      }))
    };
  } catch (err) {
    return { verified: false, message: `GitHub fetch failed: ${err.message}` };
  }
}

export async function getGitHubRepository({ repository }) {
  if (!repository) return { verified: false, message: 'No repository name provided.' };
  try {
    const res = await fetch(
      `https://api.github.com/repos/${githubUsername}/${repository}`,
      { headers: { 'User-Agent': 'vasu-ai-agent' } }
    );
    if (res.status === 404) {
      return {
        verified: false,
        found: false,
        message: `That information isn't documented in my portfolio — no public repository named "${repository}" was found.`
      };
    }
    if (res.status === 403) {
      return { verified: false, rateLimited: true, message: 'GitHub API rate limit reached.' };
    }
    if (!res.ok) return { verified: false, message: `GitHub API returned ${res.status}.` };
    const r = await res.json();
    return {
      verified: true,
      found: true,
      repository: {
        name: r.name,
        description: r.description,
        language: r.language,
        stars: r.stargazers_count,
        forks: r.forks_count,
        openIssues: r.open_issues_count,
        url: r.html_url,
        updatedAt: r.updated_at,
        createdAt: r.created_at
      }
    };
  } catch (err) {
    return { verified: false, message: `GitHub fetch failed: ${err.message}` };
  }
}

export async function getGitHubActivity() {
  try {
    const res = await fetch(
      `https://api.github.com/users/${githubUsername}/events/public?per_page=15`,
      { headers: { 'User-Agent': 'vasu-ai-agent' } }
    );
    if (res.status === 403) {
      return { verified: false, rateLimited: true, message: 'GitHub API rate limit reached.' };
    }
    if (!res.ok) return { verified: false, message: `GitHub API returned ${res.status}.` };
    const data = await res.json();
    return {
      verified: true,
      activity: data.map((e) => ({
        type: e.type,
        repo: e.repo?.name,
        createdAt: e.created_at
      }))
    };
  } catch (err) {
    return { verified: false, message: `GitHub fetch failed: ${err.message}` };
  }
}
