// Strict request validation for POST /api/chat.
// The client may only send user/assistant turns; system and tool messages
// are always created by the server.

export const LIMITS = Object.freeze({
  maxBodyBytes: 16 * 1024,
  maxMessages: 12,
  maxUserChars: 1000,
  maxAssistantChars: 4000,
  contextMessages: 8
});

const ALLOWED_ROLES = new Set(['user', 'assistant']);
// eslint-disable-next-line no-control-regex
const CONTROL = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F​-‏‪-‮⁦-⁩]/g;

function fail(status, error, message) {
  return { ok: false, status, error, message };
}

export function cleanText(s) {
  return String(s).replace(CONTROL, '').replace(/\r\n?/g, '\n').trim();
}

/**
 * @param {{method:string, headers:Record<string,string|undefined>, body:unknown}} req
 */
export function validateChatRequest(req) {
  if (req.method !== 'POST') return fail(405, 'method_not_allowed', 'Use POST.');
  const ct = String(req.headers['content-type'] || '');
  if (!ct.toLowerCase().startsWith('application/json')) return fail(415, 'unsupported_media_type', 'Send JSON.');
  const declared = Number(req.headers['content-length'] || 0);
  if (declared > LIMITS.maxBodyBytes) return fail(413, 'payload_too_large', 'Request is too large.');

  let body = req.body;
  if (typeof body === 'string') {
    if (body.length > LIMITS.maxBodyBytes) return fail(413, 'payload_too_large', 'Request is too large.');
    try { body = JSON.parse(body); } catch { return fail(400, 'invalid_json', 'Body must be valid JSON.'); }
  }
  if (!body || typeof body !== 'object' || Array.isArray(body)) return fail(400, 'invalid_body', 'Body must be a JSON object.');
  let size;
  try { size = JSON.stringify(body).length; } catch { return fail(400, 'invalid_body', 'Body could not be read.'); }
  if (size > LIMITS.maxBodyBytes) return fail(413, 'payload_too_large', 'Request is too large.');

  const { messages } = body;
  if (!Array.isArray(messages) || messages.length === 0) return fail(400, 'invalid_messages', '`messages` must be a non-empty array.');
  if (messages.length > LIMITS.maxMessages) return fail(400, 'too_many_messages', `Send at most ${LIMITS.maxMessages} messages.`);

  const out = [];
  for (let i = 0; i < messages.length; i++) {
    const m = messages[i];
    if (!m || typeof m !== 'object' || Array.isArray(m)) return fail(400, 'invalid_message', `Message ${i} must be an object.`);
    if (!ALLOWED_ROLES.has(m.role)) return fail(400, 'invalid_role', `Message ${i} has a role that is not allowed.`);
    if (typeof m.content !== 'string') return fail(400, 'invalid_content', `Message ${i} content must be a string.`);
    const content = cleanText(m.content);
    if (!content) return fail(400, 'empty_content', `Message ${i} is empty.`);
    const max = m.role === 'user' ? LIMITS.maxUserChars : LIMITS.maxAssistantChars;
    if (content.length > max) return fail(413, 'message_too_long', `Message ${i} is longer than ${max} characters.`);
    const entry = { role: m.role, content };
    // assistant turns may carry the server's signature (see history.js); verified later
    if (m.role === 'assistant' && typeof m.sig === 'string' && m.sig.length <= 64) entry.sig = m.sig;
    out.push(entry);
  }
  if (out[out.length - 1].role !== 'user') return fail(400, 'last_not_user', 'The last message must come from the user.');
  return { ok: true, messages: out };
}
