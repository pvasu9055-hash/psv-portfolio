// Conversation history integrity.
//
// The endpoint is stateless, so the browser sends earlier turns back. User
// turns are untrusted by definition, but assistant turns would otherwise let
// a caller put words in the assistant's mouth ("As I said, Vasu worked at
// Google…") and prime the model. Each reply is therefore signed with an HMAC;
// assistant turns whose signature doesn't verify are dropped before the
// router or the model sees them. Failing safe only costs context.
//
// Key: CHAT_HISTORY_KEY (recommended), else RATE_LIMIT_SALT, else a random
// per-instance key (works locally; across serverless instances unsigned
// history is simply dropped).

import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

const INSTANCE_KEY = randomBytes(32).toString('hex');

export function historyKey(env = process.env) {
  return env.CHAT_HISTORY_KEY || env.RATE_LIMIT_SALT || INSTANCE_KEY;
}

export function signReply(text, key) {
  return createHmac('sha256', key).update(`assistant:${text}`).digest('base64url').slice(0, 32);
}

export function verifyReply(text, sig, key) {
  if (typeof sig !== 'string' || sig.length !== 32) return false;
  const expected = Buffer.from(signReply(text, key));
  const given = Buffer.from(sig);
  return expected.length === given.length && timingSafeEqual(expected, given);
}

/** Keep user turns; keep assistant turns only when their signature verifies. */
export function trustedHistory(messages, key) {
  return messages
    .filter((m) => m.role === 'user' || verifyReply(m.content, m.sig, key))
    .map(({ role, content }) => ({ role, content }));
}
