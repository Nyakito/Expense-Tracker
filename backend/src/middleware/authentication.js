const userService = require('../services/userService');
const sessionService = require('../services/sessionService');
const HttpError = require('../utils/HttpError');

const SESSION_COOKIE = 'ledger_session';

function getSessionToken(req) {
  const cookieHeader = req.headers.cookie || '';
  const cookie = cookieHeader.split(';').map((part) => part.trim())
    .find((part) => part.startsWith(`${SESSION_COOKIE}=`));
  return cookie ? cookie.slice(SESSION_COOKIE.length + 1) : null;
}

function setSessionCookie(res, token) {
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
  res.setHeader(
    'Set-Cookie',
    `${SESSION_COOKIE}=${token}; HttpOnly; Path=/; SameSite=Lax; Max-Age=${Math.floor(sessionService.SESSION_TTL_MS / 1000)}${secure}`,
  );
}

function clearSessionCookie(res) {
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
  res.setHeader('Set-Cookie', `${SESSION_COOKIE}=; HttpOnly; Path=/; SameSite=Lax; Max-Age=0${secure}`);
}

function loadUser(req, res, next) {
  const token = getSessionToken(req);
  const session = sessionService.get(token);
  req.sessionToken = token;
  req.user = session ? userService.getById(session.userId) : null;
  next();
}

function requireAuthentication(req, res, next) {
  if (!req.user) {
    next(new HttpError(401, 'Please sign in to continue'));
    return;
  }
  next();
}

module.exports = {
  SESSION_COOKIE,
  getSessionToken,
  setSessionCookie,
  clearSessionCookie,
  loadUser,
  requireAuthentication,
};
