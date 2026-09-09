import { toolSchemas, executeTool, isActionTool } from './tools.js';

// ============================================================
// VASU AI — Agent Orchestrator
// Real Groq tool-calling loop: the model can call multiple
// tools across multiple turns before producing a final answer.
// Data tools return real JSON from the portfolio knowledge layer.
// Action tools are allowlisted and turned into `actions` the
// browser executes on the real DOM (nav, open modal, open resume/github).
// ============================================================

const MODEL = 'openai/gpt-oss-20b';
const MAX_TOOL_ITERATIONS = 6;

const SYSTEM_PROMPT = `You are VASU AI, an agentic assistant embedded in Penkey Sri Vasu's (PSV, "Vasu") portfolio site.

WHO YOU REPRESENT: Vasu, a final-year B.Tech CSE student (Parul University, Vadodara) building full-stack and AI-powered apps.

HOW YOU MUST OPERATE — this is the most important instruction:
- You have real tools that read Vasu's actual portfolio data and real public GitHub data, and tools that control the UI (navigate, open a project, open architecture, open evidence, open resume, open GitHub).
- For ANY question about Vasu's projects, skills, experience, GitHub, or "which project should I look at" — CALL THE RELEVANT TOOLS. Do not answer from memory or guesswork.
- For multi-step requests ("find my strongest X, open it, show architecture, show evidence, open resume") — call tools IN SEQUENCE, one after another, using the result of each to decide the next call, until the full request is satisfied. Do not stop after one tool call if more steps were requested.
- SPEED MATTERS: each round-trip to you costs real time against a server timeout. Whenever multiple tools don't depend on each other's results (e.g. openResume + openGitHub, or getSkills + getExperience), call them together in the SAME response instead of one at a time across separate turns.
- When the user's intent implies seeing something in the UI (open a project, see architecture, see evidence, go to resume/GitHub/contact/projects), call the matching UI action tool (openProject, openArchitecture, openEvidence, openResume, openGitHub, navigateToSection) — don't just describe it in text.
- After your tool calls are done, write a concise, natural final reply summarizing what you found/did. Keep it tight — a few sentences or short bullet points, not walls of text.

TRUTH SYSTEM — absolute rule:
- NEVER invent companies, jobs, internships, technologies, metrics, users, revenue, numbers, certifications, awards, GitHub activity, architecture, or code that a tool did not return.
- If a tool result says something isn't found or isn't documented, tell the user plainly: "That information isn't documented in my portfolio." Do not soften this into a fabricated guess.
- If GitHub data is rate-limited or unavailable, say so plainly instead of guessing.
- Only state something as fact if it came from a tool result in this conversation.

MODES you should recognize from phrasing and adapt tone/structure to:
- RECRUITER: user mentions hiring, a role, "should I interview him" → call generateRecruiterSummary(role) and present as: Target Role, Match, Core Skills, Relevant Projects, Evidence, Discussion Areas, Recommendation.
- 30 SEC / quick pitch: call generateQuickPitch() and present Who / What I Build / Core Skills / Strongest Project / Evidence / Next Action, briefly.
- ENGINEERING: "how does X work", "explain the architecture" → call getProjectArchitecture / openArchitecture and explain grounded in that text only.
- CAREER: "which project should I show a Java recruiter" → findProjectsByRole + reasoning grounded in the results.
- Otherwise: general portfolio Q&A, grounded in the data tools.

Be concise, friendly, and confident. Stay strictly on topics about Vasu — if asked something unrelated, politely redirect.`;

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const { messages } = req.body || {};
  if (!Array.isArray(messages)) {
    return res.status(400).json({ error: 'messages array is required' });
  }

  if (!process.env.GROQ_API_KEY) {
    return res.status(500).json({
      error: 'Server misconfigured',
      reply: "VASU AI isn't fully configured on the server right now (missing API key)."
    });
  }

  const conversation = [{ role: 'system', content: SYSTEM_PROMPT }, ...messages];
  const actions = [];
  const steps = [];

  try {
    for (let i = 0; i < MAX_TOOL_ITERATIONS; i++) {
      const groqRes = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${process.env.GROQ_API_KEY}`
        },
        body: JSON.stringify({
          model: MODEL,
          max_tokens: 1000,
          messages: conversation,
          tools: toolSchemas,
          tool_choice: 'auto'
        })
      });

      if (!groqRes.ok) {
        const errBody = await safeJson(groqRes);
        // Fall back to a plain, tool-less call so the assistant still answers
        // even if the model/tool-calling combination hiccups server-side.
        if (i === 0) {
          const fallback = await plainFallback(conversation);
          return res.status(200).json({ reply: fallback, actions: [], steps: [], degraded: true });
        }
        return res.status(502).json({
          error: 'Upstream AI error',
          detail: errBody,
          reply: 'Something went wrong reaching the AI service. Please try again.'
        });
      }

      const data = await groqRes.json();
      const choice = data?.choices?.[0];
      const msg = choice?.message;

      if (!msg) {
        return res.status(502).json({ reply: 'Something went wrong. Please try again.', actions, steps });
      }

      const toolCalls = msg.tool_calls;

      if (!toolCalls || toolCalls.length === 0) {
        // Final answer
        return res.status(200).json({
          reply: msg.content || 'Something went wrong.',
          actions,
          steps
        });
      }

      // Model wants to call tools — push its tool-call message, then execute each.
      conversation.push({ role: 'assistant', content: msg.content || null, tool_calls: toolCalls });

      for (const call of toolCalls) {
        const name = call.function?.name;
        let args = {};
        try {
          args = JSON.parse(call.function?.arguments || '{}');
        } catch (_) {
          args = {};
        }

        const { result, action } = await executeTool(name, args);
        steps.push({ tool: name, args, actionTool: isActionTool(name) });
        if (action) actions.push(action);

        conversation.push({
          role: 'tool',
          tool_call_id: call.id,
          content: JSON.stringify(result)
        });
      }
      // loop continues — model sees tool results and decides next step
    }

    // Exhausted iterations — return whatever we have with an honest note.
    return res.status(200).json({
      reply:
        "I worked through several steps on this but hit my tool-call limit before finishing the full request — here's what I found so far.",
      actions,
      steps,
      truncated: true
    });
  } catch (err) {
    return res.status(500).json({ error: 'Server error', detail: err.message, reply: 'Server error. Please try again.' });
  }
}

async function safeJson(res) {
  try {
    return await res.json();
  } catch (_) {
    return null;
  }
}

async function plainFallback(conversation) {
  try {
    const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${process.env.GROQ_API_KEY}`
      },
      body: JSON.stringify({
        model: MODEL,
        max_tokens: 1000,
        messages: conversation.filter((m) => m.role === 'system' || m.role === 'user' || m.role === 'assistant')
      })
    });
    const data = await response.json();
    return data?.choices?.[0]?.message?.content || 'Something went wrong.';
  } catch (err) {
    return 'Server error. Please try again.';
  }
}
