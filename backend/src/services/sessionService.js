const { randomBytes } = require('node:crypto');

const sessions = new Map();
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

function create(userId) {
  const token = randomBytes(32).toString('base64url');
  sessions.set(token, { userId, expiresAt: Date.now() + SESSION_TTL_MS });
  return token;
}

function get(token) {
  if (!token) return null;

  const session = sessions.get(token);
  if (!session) return null;
  if (session.expiresAt <= Date.now()) {
    sessions.delete(token);
    return null;
  }
  return session;
}

function remove(token) {
  if (token) sessions.delete(token);
}

function removeOtherSessions(userId, retainedToken) {
  for (const [token, session] of sessions) {
    if (session.userId === userId && token !== retainedToken) sessions.delete(token);
  }
}

module.exports = { create, get, remove, removeOtherSessions, SESSION_TTL_MS };
