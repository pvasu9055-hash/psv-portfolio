// ============================================================
// Portfolio knowledge base — the ONE source of truth.
//
// Consumed by:
//   - scripts/generate.mjs  → pre-renders index.html (works without JS / AI)
//   - lib/knowledge.js      → deterministic queries (browser + server)
//   - lib/agent/*           → AI tool results (server)
//
// Rules for editing this file:
//   1. Public information only. No phone number, date of birth, credentials,
//      employer internals, customer data or private repository contents.
//   2. Every technical claim carries an evidence level (see EVIDENCE).
//      "repo" means it can be checked in the named public file.
//   3. Never describe research, a proposal or a proof of concept as a
//      production system. Use the STAGES vocabulary.
// ============================================================

export const SITE = {
  url: 'https://www.vasutech.online/',
  title: 'Penkey Sri Vasu — AI Automation Intern & Software Engineer',
  description:
    'Field notes from Penkey Sri Vasu, AI Automation Intern at PPS Anantams Corporation (PACPL): automation research, proofs of concept, and four full-stack projects with public code.',
  resume: { href: 'resume%20(1).pdf', downloadName: 'Penkey-Sri-Vasu-Resume.pdf' },
  ogImage: 'https://www.vasutech.online/assets/img/og-card.jpg'
};

export const EVIDENCE = {
  repo: { label: 'Public code', note: 'Checkable in the linked public repository file.' },
  readme: { label: 'Project README', note: 'Stated in the project README (self-documented).' },
  resume: { label: 'Résumé', note: 'Self-reported in my résumé; no independent public evidence on this site.' },
  screenshot: { label: 'Screenshot', note: 'Visible in a screenshot of the running app.' },
  live: { label: 'Live demo', note: 'A public demo URL exists; availability can vary (free hosting tiers).' },
  private: { label: 'Not public', note: 'Source is not publicly available, so this cannot be verified here.' }
};

// Vocabulary used everywhere a piece of work is labelled.
export const STAGES = {
  research: { label: 'Research', note: 'Reading documentation, comparing options, writing findings.' },
  exploration: { label: 'Exploration', note: 'Hands-on trials of a tool or idea; nothing built to keep.' },
  proposal: { label: 'Proposal', note: 'A recommended solution or plan, not yet built.' },
  poc: { label: 'Proof of concept', note: 'A small working build that tests whether an approach is viable.' },
  implementation: { label: 'Implementation', note: 'Built as a complete feature or application.' },
  testing: { label: 'Testing', note: 'Verifying behaviour, including failure paths.' },
  deployed: { label: 'Deployed demo', note: 'Running publicly on a hosting provider as a personal project.' },
  production: { label: 'Production', note: 'Used by an organisation in day-to-day operations.' }
};

export const profile = {
  name: 'Penkey Sri Vasu',
  shortName: 'Vasu',
  headline: 'I turn tangled workflows into dependable software.',
  role: 'AI Automation Intern',
  company: 'PPS Anantams Corporation Pvt Ltd',
  companyShort: 'PACPL',
  hometown: 'Kakinada, Andhra Pradesh',
  studyCity: 'Vadodara, Gujarat',
  languages: ['English', 'Hindi', 'Telugu'],
  intro:
    "I'm Vasu — an AI Automation Intern at PPS Anantams Corporation (PACPL), where I research where automation is worth it, compare payment gateways and AI tools, and build proofs of concept. Alongside my computer-science degree I've designed, built and deployed four full-stack projects of my own, and their code is public.",
  summary:
    'AI Automation Intern at PACPL working on automation research, API-integration planning and proofs of concept. Builds full-stack applications with Java/Spring Boot, Node.js/Express, React/TypeScript and PostgreSQL, with LLM features (Groq, Gemini, RAG) where they are useful.',
  currently: [
    { label: 'Role', value: 'AI Automation Intern, PACPL' },
    { label: 'Researching', value: 'Payment gateways · local AI models · workflow automation' },
    { label: 'Studying', value: 'B.Tech CSE, Parul University' },
    { label: 'From', value: 'Kakinada, on the Andhra coast' }
  ]
};

export const contact = {
  email: 'pvasu9055@gmail.com',
  github: 'https://github.com/pvasu9055-hash',
  portfolio: 'https://www.vasutech.online/',
  // A personal LinkedIn URL has not been provided; the link stays hidden until it is.
  linkedin: null
};

export const education = [
  { id: 'parul', level: 'B.Tech, Computer Science & Engineering', institution: 'Parul University, Vadodara', period: '2023 – 2027', detail: 'CGPA 7.25 / 10' },
  { id: 'inter', level: 'Intermediate (MPC)', institution: 'Narayana Junior College, Kakinada', period: 'Completed 2023', detail: '826 / 1000' },
  { id: 'ssc', level: 'SSC', institution: 'Narayana EM School, Kakinada', period: 'Completed 2021', detail: '557 / 600 (92.83%)' }
];

export const story = [
  "I grew up in Kakinada, on the Andhra coast, and moved across the country to Vadodara to study computer science. The habit that stuck from those first years wasn't a language or a framework. It was taking things apart until I could explain why they worked, and writing down what I found.",
  "My own projects taught me most of what I know about shipping. A document-signing app needed an audit trail before it needed a nicer button. A Spring Boot safety app showed me how quickly “real-time” becomes a promise you have to keep. A skill matcher's bug, where “Java” quietly matched “JavaScript”, taught me more than its features did. And a code reviewer made me split one large AI prompt into four narrow agents.",
  "As an AI Automation Intern at PACPL, I now spend most of my time on the questions that come before the code. Is this worth automating? Which tool fits, and what does it cost? What breaks if we do it? I research, compare, prototype and write up what held and what didn't. That's where the field-notes idea on this site comes from."
];

export const method = [
  { id: 'observe', title: 'Observe', text: 'Write the workflow down as it actually happens, workarounds included, before deciding anything should change.' },
  { id: 'compare', title: 'Compare', text: 'Score tools against criteria agreed up front (cost, API quality, failure behaviour, data handling), not against their demos.' },
  { id: 'prototype', title: 'Prototype', text: 'Build the smallest proof of concept that can fail in an informative way, and label it as one.' },
  { id: 'test', title: 'Test', text: 'Try the unhappy paths: timeouts, duplicate events, malformed input. Then record what held and what didn’t.' }
];

// ---------------------------------------------------------------------------
// Professional experience
// ---------------------------------------------------------------------------
export const experience = [
  {
    id: 'pacpl',
    org: 'PPS Anantams Corporation Pvt Ltd',
    orgShort: 'PACPL',
    role: 'AI Automation Intern',
    period: 'Current',
    summary:
      'I look for business processes that could be automated, research the tools and services that could do it, plan the integrations, and build proofs of concept to test the ideas. The work is mostly research and solution design. I don’t present any of it as a production system.',
    confidentiality:
      'I describe the kind of work I do, not PACPL’s systems, data, customers or decisions. Specific findings and internal architecture stay with the company.',
    streams: [
      {
        id: 'payments',
        title: 'Payment gateway research',
        stage: 'research',
        text: 'Comparing Razorpay, Zoho Payments and other providers on documented criteria such as pricing model, settlement, API and webhook design, recurring payments and integration effort.',
        tech: ['payment-apis', 'webhooks']
      },
      {
        id: 'api-planning',
        title: 'API integration planning',
        stage: 'proposal',
        text: 'Mapping how external services would connect to existing workflows: authentication, data flow, error handling and what has to happen when a call fails.',
        tech: ['rest-api', 'webhooks']
      },
      {
        id: 'ai-tools',
        title: 'AI tools evaluation',
        stage: 'research',
        text: 'Evaluating AI tools and services for specific tasks: what they do well, where they fail, what they cost, and how they handle data.',
        tech: ['llm-apis']
      },
      {
        id: 'local-models',
        title: 'Local AI models',
        stage: 'exploration',
        text: 'Exploring models that run on local hardware, where keeping data on the machine matters more than raw capability.',
        tech: ['local-llms']
      },
      {
        id: 'automation',
        title: 'Workflow automation opportunities',
        stage: 'proposal',
        text: 'Identifying repetitive business processes and proposing where automation would remove manual steps, and where it would add risk.',
        tech: ['workflow-automation']
      },
      {
        id: 'poc',
        title: 'Proofs of concept',
        stage: 'poc',
        text: 'Building small working prototypes to test whether a proposed approach is viable before anyone commits to building it properly.',
        tech: ['workflow-automation', 'rest-api']
      },
      {
        id: 'ai-dev',
        title: 'AI-assisted development & testing',
        stage: 'testing',
        text: 'Using AI coding assistants in development with review and testing as non-negotiable steps, and testing prototypes against failure cases, not just the happy path.',
        tech: ['ai-assisted-dev', 'testing']
      }
    ]
  }
];

// ---------------------------------------------------------------------------
// Technology registry — ids are referenced by projects, skills and roles.
// ---------------------------------------------------------------------------
export const technologies = {
  java: { name: 'Java', aliases: ['java'], category: 'programming' },
  javascript: { name: 'JavaScript', aliases: ['javascript', 'js', 'ecmascript'], category: 'programming' },
  typescript: { name: 'TypeScript', aliases: ['typescript', 'ts'], category: 'programming' },
  python: { name: 'Python', aliases: ['python'], category: 'programming' },
  sql: { name: 'SQL', aliases: ['sql'], category: 'programming' },
  'spring-boot': { name: 'Spring Boot', aliases: ['spring boot', 'springboot', 'spring'], category: 'backend' },
  jpa: { name: 'Spring Data JPA', aliases: ['jpa', 'spring data', 'hibernate'], category: 'backend' },
  node: { name: 'Node.js', aliases: ['node', 'nodejs', 'node.js', 'node js'], category: 'backend' },
  express: { name: 'Express', aliases: ['express', 'expressjs', 'express.js'], category: 'backend' },
  'rest-api': { name: 'REST API design', aliases: ['rest', 'rest api', 'restful', 'api design'], category: 'apis' },
  jwt: { name: 'JWT authentication', aliases: ['jwt', 'json web token', 'auth', 'authentication'], category: 'backend' },
  serverless: { name: 'Serverless functions', aliases: ['serverless', 'vercel functions', 'lambda'], category: 'cloud' },
  react: { name: 'React', aliases: ['react', 'reactjs', 'react.js'], category: 'frontend' },
  'html-css': { name: 'HTML & CSS', aliases: ['html', 'css', 'html/css'], category: 'frontend' },
  tailwind: { name: 'Tailwind CSS', aliases: ['tailwind', 'tailwindcss'], category: 'frontend' },
  vite: { name: 'Vite', aliases: ['vite'], category: 'frontend' },
  leaflet: { name: 'Leaflet maps', aliases: ['leaflet', 'maps'], category: 'frontend' },
  postgresql: { name: 'PostgreSQL', aliases: ['postgresql', 'postgres', 'psql'], category: 'databases' },
  prisma: { name: 'Prisma ORM', aliases: ['prisma'], category: 'databases' },
  pgvector: { name: 'pgvector', aliases: ['pgvector', 'vector database', 'vector search'], category: 'databases' },
  h2: { name: 'H2 (in-memory)', aliases: ['h2'], category: 'databases' },
  mysql: { name: 'MySQL', aliases: ['mysql'], category: 'databases' },
  mongodb: { name: 'MongoDB', aliases: ['mongodb', 'mongo'], category: 'databases' },
  groq: { name: 'Groq API', aliases: ['groq'], category: 'ai' },
  gemini: { name: 'Google Gemini API', aliases: ['gemini', 'google gemini'], category: 'ai' },
  rag: { name: 'Retrieval-augmented generation', aliases: ['rag', 'retrieval augmented generation', 'retrieval'], category: 'ai' },
  embeddings: { name: 'Embeddings', aliases: ['embedding', 'embeddings'], category: 'ai' },
  'multi-agent': { name: 'Multi-agent LLM workflows', aliases: ['multi agent', 'multi-agent', 'agents', 'agentic'], category: 'ai' },
  'llm-apis': { name: 'LLM APIs & tool calling', aliases: ['llm', 'llms', 'tool calling', 'function calling', 'openai api', 'ai api'], category: 'ai' },
  'local-llms': { name: 'Local AI models', aliases: ['local models', 'local llm', 'local ai', 'ollama', 'on-device'], category: 'ai' },
  'workflow-automation': { name: 'Workflow automation', aliases: ['automation', 'workflow automation', 'business process automation'], category: 'ai' },
  'ai-assisted-dev': { name: 'AI-assisted development', aliases: ['ai assisted development', 'ai coding', 'copilot', 'ai pair programming'], category: 'tools' },
  'payment-apis': { name: 'Payment gateway APIs', aliases: ['payment', 'payments', 'payment gateway', 'razorpay', 'zoho payments'], category: 'apis' },
  webhooks: { name: 'Webhooks', aliases: ['webhook', 'webhooks'], category: 'apis' },
  'github-api': { name: 'GitHub API', aliases: ['github api', 'github integration'], category: 'apis' },
  email: { name: 'Transactional email (SMTP)', aliases: ['nodemailer', 'smtp', 'email', 'spring mail'], category: 'apis' },
  'pdf-processing': { name: 'PDF processing', aliases: ['pdf', 'pdf-lib', 'pdf parsing'], category: 'backend' },
  docker: { name: 'Docker', aliases: ['docker', 'dockerfile', 'containers'], category: 'cloud' },
  vercel: { name: 'Vercel', aliases: ['vercel'], category: 'cloud' },
  'aws-eb': { name: 'AWS Elastic Beanstalk', aliases: ['aws', 'elastic beanstalk', 'amazon web services', 'beanstalk'], category: 'cloud' },
  render: { name: 'Render', aliases: ['render', 'render.com'], category: 'cloud' },
  cloudflare: { name: 'Cloudflare DNS/SSL', aliases: ['cloudflare'], category: 'cloud' },
  'github-actions': { name: 'GitHub Actions', aliases: ['github actions', 'ci', 'ci/cd', 'cicd'], category: 'cloud' },
  gcp: { name: 'Google Cloud Run', aliases: ['gcp', 'google cloud', 'cloud run'], category: 'cloud' },
  git: { name: 'Git & GitHub', aliases: ['git', 'github'], category: 'tools' },
  postman: { name: 'Postman', aliases: ['postman'], category: 'tools' },
  testing: { name: 'Automated testing', aliases: ['testing', 'tests', 'unit tests', 'qa', 'quality assurance'], category: 'tools' },
  playwright: { name: 'Playwright', aliases: ['playwright', 'browser testing', 'e2e'], category: 'tools' },
  security: { name: 'Web application security', aliases: ['security', 'xss', 'csp', 'rate limiting', 'owasp'], category: 'tools' }
};

// ---------------------------------------------------------------------------
// Projects — personal projects, all four with public code.
// ---------------------------------------------------------------------------
const GH = 'https://github.com/pvasu9055-hash';

export const projects = [
  {
    id: 'docsign',
    name: 'DocSign',
    kind: 'Document signing platform',
    year: '2026',
    stage: 'deployed',
    tagline: 'Upload a PDF, sign it in the browser, send a link to the next signer, and keep a record of every step.',
    problem:
      'Signing a document often still means print, sign, scan and email, with no reliable record of who signed what, or when.',
    solution:
      'A web app where users upload PDFs, draw and place signatures, invite other signers through a public link, read an AI-generated summary before signing, and see an audit trail of every action.',
    contribution:
      'Personal project. I designed and built the React/TypeScript frontend, the Express API, the Prisma database schema and the deployment.',
    stack: [
      { tech: 'react', evidence: 'repo', where: 'frontend/package.json' },
      { tech: 'typescript', evidence: 'repo', where: 'frontend/src/*.tsx' },
      { tech: 'vite', evidence: 'repo', where: 'frontend/vite.config.ts' },
      { tech: 'tailwind', evidence: 'repo', where: 'frontend/package.json' },
      { tech: 'node', evidence: 'repo', where: 'backend/package.json' },
      { tech: 'express', evidence: 'repo', where: 'backend/src/index.js' },
      { tech: 'rest-api', evidence: 'repo', where: 'backend/src/routes/' },
      { tech: 'jwt', evidence: 'repo', where: 'backend/src/middleware/authMiddleware.js' },
      { tech: 'prisma', evidence: 'repo', where: 'backend/prisma/schema.prisma' },
      { tech: 'postgresql', evidence: 'repo', where: 'backend/prisma/schema.prisma' },
      { tech: 'pdf-processing', evidence: 'repo', where: 'backend/src/controllers/signatureController.js (pdf-lib)' },
      { tech: 'groq', evidence: 'repo', where: 'backend/src/controllers/aiController.js' },
      { tech: 'llm-apis', evidence: 'repo', where: 'backend/src/controllers/aiController.js' },
      { tech: 'email', evidence: 'repo', where: 'backend/package.json (nodemailer)' },
      { tech: 'github-actions', evidence: 'repo', where: '.github/workflows/' },
      { tech: 'postman', evidence: 'repo', where: 'postman/' },
      { tech: 'vercel', evidence: 'readme', where: 'README.md' },
      { tech: 'aws-eb', evidence: 'readme', where: 'README.md' },
      { tech: 'cloudflare', evidence: 'readme', where: 'README.md' }
    ],
    architecture: {
      summary:
        'A React single-page app talks to an Express REST API. The API authenticates requests with JWT, stores users, documents, signatures and audit entries in PostgreSQL through Prisma, stamps signatures into PDFs with pdf-lib, and calls Groq for document summaries.',
      layers: ['Client', 'API', 'Services', 'Data & external'],
      nodes: [
        { id: 'spa', label: 'React SPA', layer: 0, role: 'Renders PDFs (react-pdf), captures drawn signatures, and validates forms with react-hook-form and zod.', links: ['api'], evidence: 'repo', where: 'frontend/src/components/' },
        { id: 'api', label: 'Express API', layer: 1, role: 'REST routes for auth, documents, signatures, email, audit, AI and two-factor auth.', links: ['auth', 'pdf', 'ai', 'db', 'mail'], evidence: 'repo', where: 'backend/src/index.js' },
        { id: 'auth', label: 'Auth', layer: 2, role: 'JWT middleware on protected routes, bcrypt password hashing, optional TOTP two-factor (speakeasy) and Google sign-in.', links: ['db'], evidence: 'repo', where: 'backend/src/middleware/authMiddleware.js' },
        { id: 'pdf', label: 'Signature stamping', layer: 2, role: 'Writes the signature image into the PDF with pdf-lib and saves a signed copy.', links: ['store'], evidence: 'repo', where: 'backend/src/controllers/signatureController.js' },
        { id: 'ai', label: 'AI summary', layer: 2, role: 'Extracts text with pdf-parse (first 8,000 characters) and asks a Groq-hosted model for a plain-language summary.', links: ['groq'], evidence: 'repo', where: 'backend/src/controllers/aiController.js' },
        { id: 'db', label: 'PostgreSQL', layer: 3, role: 'User, Document, Signature and AuditLog models managed through eight Prisma migrations.', links: [], evidence: 'repo', where: 'backend/prisma/schema.prisma' },
        { id: 'store', label: 'File storage', layer: 3, role: 'Uploaded and signed PDFs are stored on the API server’s disk.', links: [], evidence: 'repo', where: 'backend/src/index.js' },
        { id: 'groq', label: 'Groq API', layer: 3, role: 'External LLM inference used only for summaries.', links: [], evidence: 'repo', where: 'backend/package.json (groq-sdk)' },
        { id: 'mail', label: 'Email', layer: 3, role: 'Sends signing links and notifications through Nodemailer.', links: [], evidence: 'repo', where: 'backend/src/controllers/emailController.js' }
      ]
    },
    logic: [
      'Every document moves through explicit states (pending, signed, rejected), added in its own migration rather than inferred from other fields.',
      'Each signing action writes an AuditLog row, so the history of a document can be reconstructed.',
      'External signers use a public signing link, so they don’t need an account.'
    ],
    security: [
      'Protected routes require a valid JWT; passwords are hashed with bcrypt.',
      'Optional TOTP two-factor authentication.',
      'Document text sent for summarisation is capped at 8,000 characters.'
    ],
    testing: [
      'API requests are exercised with Postman collections kept in the repository.',
      'There is no automated test suite in the public repository yet.'
    ],
    lessons: [
      'The schema grew across eight migrations, from users and documents to signatures, the audit log, signature reasons, images and signed-file paths. Designing the audit trail earlier would have saved several of those steps.',
      'Server-side stamping with pdf-lib keeps the signed file consistent no matter which browser the signer used.'
    ],
    limitations: [
      'Uploaded files live on the server’s disk; object storage with short-lived signed URLs would be the next step.',
      'Summaries only consider the first 8,000 characters of a document.',
      'The README and résumé describe AWS Elastic Beanstalk for the backend; the repository also contains a GitHub Actions workflow that targets Azure App Service.'
    ],
    discuss: [
      'How the audit log is written for each signing action',
      'Why signatures are stamped server-side with pdf-lib',
      'Moving file storage from local disk to object storage',
      'The TOTP two-factor flow'
    ],
    links: { demo: 'https://docsign.vasutech.online/', repo: `${GH}/doc-signature-app` },
    image: { variants: [['assets/img/docsign-640.webp', 640], ['assets/img/docsign-1100.webp', 1100]], w: 1100, h: 291, alt: 'DocSign dashboard: counters for total, pending, completed and rejected documents, with Upload, Sign and Share actions.' },
    roles: ['fullstack', 'backend']
  },
  {
    id: 'civilianshield',
    name: 'CivilianShield',
    kind: 'Civilian safety app',
    year: '2026',
    stage: 'deployed',
    tagline: 'A Spring Boot safety app: raise an SOS, report and map threats, share your location.',
    problem:
      'In an emergency people need one fast way to raise an alert and tell others where they are.',
    solution:
      'A Java/Spring Boot application with SOS and threat-report endpoints, a Leaflet map using the browser’s geolocation, WhatsApp location sharing, and email OTP verification at sign-up.',
    contribution:
      'Personal project. I built the Spring Boot API (controllers, JPA entities and repositories), the browser client and the Docker deployment.',
    stack: [
      { tech: 'java', evidence: 'repo', where: 'build.gradle (Java 17)' },
      { tech: 'spring-boot', evidence: 'repo', where: 'build.gradle (Spring Boot 3.2)' },
      { tech: 'jpa', evidence: 'repo', where: 'repository/ThreatRepository.java' },
      { tech: 'rest-api', evidence: 'repo', where: 'controller/' },
      { tech: 'h2', evidence: 'repo', where: 'application.properties' },
      { tech: 'jwt', evidence: 'repo', where: 'JwtUtil.java' },
      { tech: 'email', evidence: 'repo', where: 'EmailService.java' },
      { tech: 'leaflet', evidence: 'repo', where: 'static/index.html' },
      { tech: 'javascript', evidence: 'repo', where: 'static/index.html' },
      { tech: 'html-css', evidence: 'repo', where: 'static/index.html' },
      { tech: 'docker', evidence: 'repo', where: 'Dockerfile' },
      { tech: 'render', evidence: 'live', where: 'civilianshield.onrender.com' }
    ],
    architecture: {
      summary:
        'A single Spring Boot service serves both the browser client and a REST API. Controllers handle SOS, threats and users; Spring Data JPA persists to an in-memory H2 database; Spring Mail sends OTP codes. The app ships as a Docker image.',
      layers: ['Client', 'API', 'Services', 'Data & external'],
      nodes: [
        { id: 'client', label: 'Browser client', layer: 0, role: 'Static HTML/JS served by Spring Boot. Uses a Leaflet map, the Geolocation API and wa.me links to share location.', links: ['sos', 'threats', 'users'], evidence: 'repo', where: 'src/main/resources/static/index.html' },
        { id: 'sos', label: 'SOSController', layer: 1, role: 'POST /api/sos raises an alert; GET /api/sos/status reports its state.', links: [], evidence: 'repo', where: 'controller/SOSController.java' },
        { id: 'threats', label: 'ThreatController', layer: 1, role: 'List, add and delete threat reports; GET /api/threats/level returns the area threat level.', links: ['repo'], evidence: 'repo', where: 'controller/ThreatController.java' },
        { id: 'users', label: 'UserController', layer: 1, role: 'Registration with email OTP verification and password reset.', links: ['repo', 'mail', 'jwt'], evidence: 'repo', where: 'controller/UserController.java' },
        { id: 'jwt', label: 'JwtUtil', layer: 2, role: 'Issues and validates signed tokens (jjwt).', links: [], evidence: 'repo', where: 'JwtUtil.java' },
        { id: 'repo', label: 'JPA repositories', layer: 2, role: 'ThreatRepository and UserRepository built on Spring Data JPA.', links: ['h2'], evidence: 'repo', where: 'repository/' },
        { id: 'h2', label: 'H2 database', layer: 3, role: 'In-memory database. Simple to run, but data resets when the service restarts.', links: [], evidence: 'repo', where: 'application.properties' },
        { id: 'mail', label: 'SMTP relay', layer: 3, role: 'Spring Mail sends one-time passwords for sign-up verification.', links: [], evidence: 'repo', where: 'EmailService.java' }
      ]
    },
    logic: [
      'Sign-up is a two-step flow: the account is held as pending until the emailed OTP is verified.',
      'Threat reports are ordinary JPA entities (type, description, location), so listing and deleting them is standard repository work.',
      'Location sharing deliberately reuses WhatsApp links rather than building a messaging system.'
    ],
    security: [
      'Email OTP verification before an account is created.',
      'Token signing with jjwt; the H2 web console is disabled.'
    ],
    testing: [
      'Automated testing is limited to the default Spring Boot context-load test.'
    ],
    lessons: [
      'The WebSocket starter is declared but real-time push was never wired up. Updates are fetched over REST. Declaring a dependency is not the same as having a feature, and I now check claims against the code.',
      'An in-memory database made early iteration fast, but it makes the app unsuitable for keeping real reports.'
    ],
    limitations: [
      'The “area threat level” is currently a fixed placeholder value returned by the API. No AI threat-detection model exists in the public code.',
      'Data is stored in-memory (H2) and does not survive restarts.',
      'No real-time push; WebSocket support is not implemented.'
    ],
    discuss: [
      'Controller → repository layering in Spring Boot',
      'Moving from in-memory H2 to PostgreSQL',
      'How real threat scoring could work, and how to validate it',
      'The OTP verification flow and its expiry'
    ],
    links: { demo: 'https://civilianshield.onrender.com/', repo: `${GH}/CivilianShield` },
    image: { variants: [['assets/img/civilianshield-515.webp', 515]], w: 515, h: 1000, alt: 'CivilianShield home screen: threat-level card, quick actions for safe route, family, offline and hospitals, and a large SOS button.' },
    roles: ['java', 'backend']
  },
  {
    id: 'skillgap',
    name: 'Skill Gap Analyzer',
    kind: 'Career tool',
    year: '2026',
    stage: 'deployed',
    tagline: 'Compare the skills you have with the skills a job asks for: exact matches, close matches, gaps.',
    problem:
      'Job seekers can’t easily see which of a posting’s required skills they already have and which they’d need to learn.',
    solution:
      'Paste your skills and the job’s required skills. The analyzer sorts them into exact, close and missing matches, shows a match percentage and links learning resources for the gaps. The live version adds AI features (coaching, interview preparation, salary insight) behind its API.',
    contribution:
      'Personal project. I built the React frontend and the original Spring Boot matching service; the live version calls a separate API.',
    stack: [
      { tech: 'react', evidence: 'repo', where: 'skillgap-frontend/package.json' },
      { tech: 'javascript', evidence: 'repo', where: 'skillgap-frontend/src/App.js' },
      { tech: 'java', evidence: 'repo', where: 'skillgap-analyzer (Spring Boot)' },
      { tech: 'spring-boot', evidence: 'repo', where: 'skillgap-analyzer/build.gradle' },
      { tech: 'jpa', evidence: 'repo', where: 'skillgap-analyzer/build.gradle' },
      { tech: 'postgresql', evidence: 'repo', where: 'skillgap-analyzer/build.gradle (driver)' },
      { tech: 'rest-api', evidence: 'repo', where: 'SkillGapController.java (POST /analyze)' },
      { tech: 'docker', evidence: 'repo', where: 'skillgap-analyzer/Dockerfile' },
      { tech: 'groq', evidence: 'resume', where: 'Résumé / earlier portfolio (API source not public)' },
      { tech: 'vercel', evidence: 'resume', where: 'Résumé' }
    ],
    architecture: {
      summary:
        'A React frontend sends both skill lists to a REST API. The matching logic, public in the original Spring Boot service, normalises skills and classifies each required skill as exact, close or missing. AI features in the live version run behind the API, whose current source is not public.',
      layers: ['Client', 'API', 'Logic', 'External'],
      nodes: [
        { id: 'ui', label: 'React frontend', layer: 0, role: 'Collects skills (or extracts them from a résumé or job description) and renders the match report.', links: ['api'], evidence: 'repo', where: 'skillgap-frontend/src/App.js' },
        { id: 'api', label: 'Analysis API', layer: 1, role: 'Endpoints for /analyze, résumé and JD extraction, progress and AI features.', links: ['match', 'ai'], evidence: 'private', where: 'skillgap-api (source not public)' },
        { id: 'match', label: 'Matching logic', layer: 2, role: 'Exact match first, then “close” matches by substring and skill groups; learning links for each gap.', links: [], evidence: 'repo', where: 'skillgap-analyzer/…/SkillGapController.java' },
        { id: 'ai', label: 'AI features', layer: 3, role: 'Coaching, interview and salary features. Described in my résumé as Groq-backed; not publicly verifiable.', links: [], evidence: 'resume', where: 'Résumé' }
      ]
    },
    logic: [
      'Skills are lower-cased and trimmed, then checked for exact matches before anything fuzzier.',
      '“Close” matches use substring checks and hand-written skill groups (for example, spring and spring boot).',
      'Each missing skill links to an official learning resource from a curated map.'
    ],
    security: [
      'Authenticated features send a bearer token; analysis of pasted text needs no account.'
    ],
    testing: [
      'Only the scaffolded default tests exist in the public repositories.'
    ],
    lessons: [
      'Substring matching treats “Java” and “JavaScript” as close. Tokenising skills and using an explicit alias table would fix it, and it’s a good example of why fuzzy matching needs a test table.'
    ],
    limitations: [
      'The current API source is private, so its AI features can’t be verified publicly.',
      'Matching is string-based and produces false “close” matches.',
      'Earlier descriptions quoted a generation-time figure that I can’t back with a measurement, so I removed it.'
    ],
    discuss: [
      'Exact vs close matching, and the Java/JavaScript false positive',
      'Separating deterministic matching from AI features',
      'How you would test a fuzzy matcher'
    ],
    links: { demo: 'https://analyzer.vasutech.online/', repo: `${GH}/skillgap-frontend`, repo2: `${GH}/skillgap-analyzer` },
    image: { variants: [['assets/img/skillgap-430.webp', 430]], w: 430, h: 640, alt: 'Skill Gap Analyzer: two skill inputs and a match report showing 80%, matched skills and one skill to acquire.' },
    roles: ['fullstack', 'java']
  },
  {
    id: 'aicode',
    name: 'AI Code Review Assistant',
    kind: 'GenAI engineering tool',
    year: '2026',
    stage: 'deployed',
    tagline: 'Four narrow AI reviewers run in parallel and are grounded in your own coding standards.',
    problem:
      'Code review is slow and inconsistent, and a team’s coding standards usually live in documents nobody re-reads.',
    solution:
      'Submit code, a diff or a GitHub pull request. Four specialised Gemini agents (bugs, security, performance, quality) review it in parallel and their findings are merged. Uploaded coding standards are chunked, embedded and retrieved with pgvector so reviews cite the team’s own rules.',
    contribution:
      'Personal project. I built the Express API and services, the agent and RAG pipeline, the GitHub integration and the React/TypeScript dashboard.',
    stack: [
      { tech: 'typescript', evidence: 'repo', where: 'frontend/src/*.tsx' },
      { tech: 'react', evidence: 'repo', where: 'frontend/package.json' },
      { tech: 'node', evidence: 'repo', where: 'backend/package.json' },
      { tech: 'express', evidence: 'repo', where: 'backend/src/server.js' },
      { tech: 'rest-api', evidence: 'repo', where: 'backend/src/routes/' },
      { tech: 'jwt', evidence: 'repo', where: 'backend/src/middleware/authMiddleware.js' },
      { tech: 'prisma', evidence: 'repo', where: 'backend/prisma/schema.prisma' },
      { tech: 'postgresql', evidence: 'repo', where: 'backend/prisma/schema.prisma' },
      { tech: 'pgvector', evidence: 'repo', where: 'schema.prisma — vector(768)' },
      { tech: 'gemini', evidence: 'repo', where: 'services/multiAgentReviewService.js' },
      { tech: 'multi-agent', evidence: 'repo', where: 'services/multiAgentReviewService.js' },
      { tech: 'rag', evidence: 'repo', where: 'services/standardsService.js' },
      { tech: 'embeddings', evidence: 'repo', where: 'services/embeddingService.js' },
      { tech: 'llm-apis', evidence: 'repo', where: 'services/aiReviewService.js' },
      { tech: 'github-api', evidence: 'repo', where: 'services/githubService.js' },
      { tech: 'webhooks', evidence: 'repo', where: 'services/githubWebhookVerify.js' },
      { tech: 'security', evidence: 'repo', where: 'middleware/otpRateLimiter.js' },
      { tech: 'aws-eb', evidence: 'readme', where: 'README.md' },
      { tech: 'vercel', evidence: 'readme', where: 'README.md' },
      { tech: 'cloudflare', evidence: 'readme', where: 'README.md' }
    ],
    architecture: {
      summary:
        'A React/TypeScript dashboard calls an Express API. For a review, the API runs four Gemini agents in parallel and merges their findings. Coding standards are chunked, embedded and stored in PostgreSQL with pgvector, and the most relevant chunks are added to each review. GitHub webhooks are verified with HMAC before diffs are analysed.',
      layers: ['Client', 'API', 'Services', 'Data & external'],
      nodes: [
        { id: 'dash', label: 'React dashboard', layer: 0, role: 'Review screens (new, diff, multi-agent, RAG), history and analytics.', links: ['api'], evidence: 'repo', where: 'frontend/src/pages/' },
        { id: 'gh', label: 'GitHub', layer: 0, role: 'Sends pull-request webhooks; repositories and diffs are fetched through the API.', links: ['hook'], evidence: 'repo', where: 'services/githubService.js' },
        { id: 'api', label: 'Express API', layer: 1, role: 'Auth, review, standards and GitHub routes, with request validation and rate limiting on OTP endpoints.', links: ['agents', 'rag', 'static', 'db'], evidence: 'repo', where: 'backend/src/server.js' },
        { id: 'hook', label: 'Webhook verify', layer: 1, role: 'Recomputes the HMAC-SHA256 signature and compares it with timingSafeEqual before trusting a payload.', links: ['api'], evidence: 'repo', where: 'services/githubWebhookVerify.js' },
        { id: 'agents', label: '4 review agents', layer: 2, role: 'Bug, security, performance and quality prompts run together with Promise.all; failures degrade to a clear “temporarily unavailable” result.', links: ['gemini'], evidence: 'repo', where: 'services/multiAgentReviewService.js' },
        { id: 'rag', label: 'Standards RAG', layer: 2, role: 'Chunks documents (≈500–1,000 tokens, 100 overlap), embeds them, and retrieves similar chunks for each review.', links: ['db', 'gemini'], evidence: 'repo', where: 'services/standardsService.js' },
        { id: 'static', label: 'Static analysis', layer: 2, role: 'Parses code with Babel/Acorn for complexity metrics that don’t need a model.', links: [], evidence: 'repo', where: 'services/complexityAnalysisService.js' },
        { id: 'db', label: 'PostgreSQL + pgvector', layer: 3, role: 'Reviews, findings, standards and 768-dimension embedding vectors.', links: [], evidence: 'repo', where: 'prisma/schema.prisma' },
        { id: 'gemini', label: 'Gemini API', layer: 3, role: 'gemini-flash-lite for review agents, gemini-embedding-001 for embeddings.', links: [], evidence: 'repo', where: 'services/embeddingService.js' }
      ]
    },
    logic: [
      'Each agent receives a narrow focus and must return a fixed JSON shape, which makes the four results mergeable.',
      'Retrieval adds the team’s most relevant standards to the prompt, so the review cites their rules rather than generic advice.',
      'Deterministic static analysis runs alongside the model instead of asking the model to count complexity.'
    ],
    security: [
      'GitHub webhooks are verified with HMAC-SHA256 and a constant-time comparison.',
      'express-validator on inputs and express-rate-limit on OTP endpoints.',
      'JWT-protected API routes; secrets come from environment variables.'
    ],
    testing: [
      'No automated test suite in the public repository yet. Agent failures are handled with an explicit fallback result.'
    ],
    lessons: [
      'One large “review everything” prompt produced vague output. Four narrow agents with a fixed output schema were easier to merge and to judge.',
      'Agent scores are model judgements, not measurements, so the UI should present them that way.'
    ],
    limitations: [
      'Review quality depends on an external model and its availability.',
      'Agent scores are not calibrated against human reviewers.'
    ],
    discuss: [
      'Fan-out to four agents with Promise.all, and merging their results',
      'Chunk size, overlap and 768-dimension embeddings',
      'HMAC webhook verification with timingSafeEqual',
      'Graceful degradation when Gemini is overloaded'
    ],
    links: { demo: 'https://aicode.vasutech.online/login', repo: `${GH}/ai-code-review-assistant` },
    image: { variants: [['assets/img/aicode-640.webp', 640], ['assets/img/aicode-1100.webp', 1100]], w: 1100, h: 688, alt: 'AI Code Review Assistant profile page: counts of projects, reviews and findings, a findings breakdown bar and recent reviews with scores.' },
    roles: ['ai', 'fullstack', 'backend']
  }
];

// This portfolio is also an engineering artifact with public code.
export const thisSite = {
  id: 'portfolio',
  name: 'This portfolio',
  repo: `${GH}/psv-portfolio`,
  tech: ['javascript', 'html-css', 'node', 'serverless', 'vercel', 'groq', 'llm-apis', 'testing', 'playwright', 'security', 'rest-api'],
  note: 'Framework-free site with a tool-calling assistant, deterministic fallback, request validation, rate limiting, and a node:test + Playwright test suite.'
};

// ---------------------------------------------------------------------------
// Skills — grouped, with evidence instead of percentages.
//   applied     → used in a project with public code
//   researching → part of current internship research
//   listed      → on my résumé; no project evidence on this site yet
// ---------------------------------------------------------------------------
export const skillGroups = [
  { id: 'programming', label: 'Programming', items: [
    { tech: 'java', level: 'applied' }, { tech: 'javascript', level: 'applied' }, { tech: 'typescript', level: 'applied' },
    { tech: 'sql', level: 'applied', note: 'Through Prisma/JPA-backed schemas; HackerRank SQL (Basic) certificate.' },
    { tech: 'python', level: 'listed', note: 'Infosys Springboard Python Fundamentals; no featured Python project here.' }
  ] },
  { id: 'backend', label: 'Backend engineering', items: [
    { tech: 'spring-boot', level: 'applied' }, { tech: 'jpa', level: 'applied' }, { tech: 'node', level: 'applied' },
    { tech: 'express', level: 'applied' }, { tech: 'jwt', level: 'applied' }, { tech: 'pdf-processing', level: 'applied' }
  ] },
  { id: 'frontend', label: 'Frontend engineering', items: [
    { tech: 'react', level: 'applied' }, { tech: 'html-css', level: 'applied' }, { tech: 'tailwind', level: 'applied' },
    { tech: 'vite', level: 'applied' }, { tech: 'leaflet', level: 'applied' }
  ] },
  { id: 'databases', label: 'Databases', items: [
    { tech: 'postgresql', level: 'applied' }, { tech: 'prisma', level: 'applied' }, { tech: 'pgvector', level: 'applied' },
    { tech: 'h2', level: 'applied' }, { tech: 'mysql', level: 'listed' }, { tech: 'mongodb', level: 'listed' }
  ] },
  { id: 'ai', label: 'AI integration & automation', items: [
    { tech: 'llm-apis', level: 'applied' }, { tech: 'gemini', level: 'applied' }, { tech: 'groq', level: 'applied' },
    { tech: 'rag', level: 'applied' }, { tech: 'embeddings', level: 'applied' }, { tech: 'multi-agent', level: 'applied' },
    { tech: 'workflow-automation', level: 'researching' }, { tech: 'local-llms', level: 'researching' }
  ] },
  { id: 'apis', label: 'APIs & integrations', items: [
    { tech: 'rest-api', level: 'applied' }, { tech: 'webhooks', level: 'applied' }, { tech: 'github-api', level: 'applied' },
    { tech: 'email', level: 'applied' }, { tech: 'payment-apis', level: 'researching', note: 'Research and integration planning only; no live payment integration.' }
  ] },
  { id: 'cloud', label: 'Cloud & DevOps', items: [
    { tech: 'vercel', level: 'applied' }, { tech: 'serverless', level: 'applied' }, { tech: 'docker', level: 'applied' },
    { tech: 'aws-eb', level: 'applied' }, { tech: 'render', level: 'applied' }, { tech: 'cloudflare', level: 'applied' },
    { tech: 'github-actions', level: 'applied' }, { tech: 'gcp', level: 'listed' }
  ] },
  { id: 'tools', label: 'Testing & engineering tools', items: [
    { tech: 'git', level: 'applied' }, { tech: 'postman', level: 'applied' }, { tech: 'testing', level: 'applied' },
    { tech: 'playwright', level: 'applied' }, { tech: 'security', level: 'applied' }, { tech: 'ai-assisted-dev', level: 'researching' }
  ] }
];

export const LEVELS = {
  applied: { label: 'Used in projects', note: 'Used in at least one project with public code.' },
  researching: { label: 'Researching', note: 'Part of my current internship research or exploration.' },
  listed: { label: 'Learning', note: 'On my résumé; no project evidence on this site yet.' }
};

// ---------------------------------------------------------------------------
// Recruiter roles — deterministic, explainable matching.
// Score = verified signals × 2 + self-reported signals × 1. No percentages.
// ---------------------------------------------------------------------------
export const roles = [
  { id: 'backend', label: 'Backend developer', signals: ['java', 'spring-boot', 'jpa', 'node', 'express', 'rest-api', 'jwt', 'postgresql', 'prisma', 'webhooks', 'docker'],
    pitch: 'REST APIs in Spring Boot and Express, relational schemas with migrations, authentication, and webhook verification.' },
  { id: 'fullstack', label: 'Full-stack developer', signals: ['react', 'typescript', 'javascript', 'node', 'express', 'spring-boot', 'rest-api', 'postgresql', 'prisma', 'vercel', 'tailwind'],
    pitch: 'End-to-end features from React/TypeScript screens to APIs, databases and deployment.' },
  { id: 'ai', label: 'AI automation engineer', signals: ['llm-apis', 'gemini', 'groq', 'rag', 'embeddings', 'multi-agent', 'pgvector', 'webhooks', 'workflow-automation', 'local-llms', 'payment-apis'],
    pitch: 'LLM features with grounding and fallbacks, automation research, and integration planning in a current internship.' },
  { id: 'java', label: 'Java developer', signals: ['java', 'spring-boot', 'jpa', 'rest-api', 'h2', 'postgresql', 'docker', 'jwt'],
    pitch: 'Java 17 / Spring Boot 3 services with JPA repositories and REST controllers.' }
];

export const certifications = [
  { id: 'nptel-cn', issuer: 'NPTEL · IIT Kharagpur', name: 'Computer Networks', type: 'Online course certification', credentialId: null },
  { id: 'hr-java', issuer: 'HackerRank', name: 'Java (Basic)', type: 'Skill certification', credentialId: '38E096934D73' },
  { id: 'hr-sql', issuer: 'HackerRank', name: 'SQL (Basic)', type: 'Skill certification', credentialId: 'CC6ED25F9B03' },
  { id: 'jpmc', issuer: 'JPMorgan Chase & Co. via Forage', name: 'Software Engineering Job Simulation', type: 'Virtual job simulation, not employment', credentialId: null },
  { id: 'deloitte', issuer: 'Deloitte via Forage', name: 'Data Analytics Job Simulation', type: 'Virtual job simulation, not employment', credentialId: null },
  { id: 'infosys-python', issuer: 'Infosys Springboard', name: 'Python Fundamentals', type: 'Course certification', credentialId: null }
];

// Sections the assistant may navigate to (ids must exist in index.html).
export const sections = [
  { id: 'top', label: 'Introduction' },
  { id: 'story', label: 'How I work' },
  { id: 'internship', label: 'Internship at PACPL' },
  { id: 'work', label: 'Selected work' },
  { id: 'lab', label: 'Automation lab' },
  { id: 'skills', label: 'Skills' },
  { id: 'recruiter', label: 'Recruiter mode' },
  { id: 'credentials', label: 'Education & certifications' },
  { id: 'contact', label: 'Contact' }
];
