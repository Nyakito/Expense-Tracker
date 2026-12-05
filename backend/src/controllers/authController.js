const userService = require('../services/userService');
const sessionService = require('../services/sessionService');
const {
  validateRegistration,
  validateLogin,
  validateProfileUpdate,
} = require('../validators/authValidator');
const { setSessionCookie, clearSessionCookie } = require('../middleware/authentication');
const HttpError = require('../utils/HttpError');

async function register(req, res) {
  const validationError = validateRegistration(req.body);
  if (validationError) throw new HttpError(400, validationError);

  const user = await userService.create(req.body);
  setSessionCookie(res, sessionService.create(user.id));
  res.status(201).json({ user });
}

async function login(req, res) {
  const validationError = validateLogin(req.body);
  if (validationError) throw new HttpError(400, validationError);

  const user = await userService.authenticate(req.body.email, req.body.password);
  setSessionCookie(res, sessionService.create(user.id));
  res.json({ user });
}

function currentUser(req, res) {
  res.json({ user: req.user });
}

async function updateProfile(req, res) {
  const validationError = validateProfileUpdate(req.body);
  if (validationError) throw new HttpError(400, validationError);

  const user = await userService.updateProfile(req.user.id, req.body);
  if (req.body.newPassword) {
    sessionService.removeOtherSessions(req.user.id, req.sessionToken);
  }
  res.json({ user });
}

function logout(req, res) {
  sessionService.remove(req.sessionToken);
  clearSessionCookie(res);
  res.json({ message: 'Signed out successfully' });
}

module.exports = { register, login, currentUser, updateProfile, logout };
