const { randomUUID, scrypt: scryptCallback, randomBytes, timingSafeEqual } = require('node:crypto');
const { promisify } = require('node:util');
const HttpError = require('../utils/HttpError');

const scrypt = promisify(scryptCallback);
const users = new Map();
const usersByEmail = new Map();
const PASSWORD_SALT_BYTES = 16;
const PASSWORD_KEY_BYTES = 64;

async function hashPassword(password) {
  const salt = randomBytes(PASSWORD_SALT_BYTES);
  const derivedKey = await scrypt(password, salt, PASSWORD_KEY_BYTES);
  return `${salt.toString('hex')}:${derivedKey.toString('hex')}`;
}

async function verifyPassword(password, passwordHash) {
  const [saltHex, keyHex] = passwordHash.split(':');
  const expectedKey = Buffer.from(keyHex, 'hex');
  const actualKey = await scrypt(password, Buffer.from(saltHex, 'hex'), PASSWORD_KEY_BYTES);
  return expectedKey.length === actualKey.length && timingSafeEqual(expectedKey, actualKey);
}

function publicUser(user) {
  return { id: user.id, name: user.name, email: user.email };
}

async function create({ name, email, password }) {
  const normalizedEmail = email.trim().toLowerCase();
  if (usersByEmail.has(normalizedEmail)) {
    throw new HttpError(409, 'An account with this email already exists');
  }

  const passwordHash = await hashPassword(password);
  if (usersByEmail.has(normalizedEmail)) {
    throw new HttpError(409, 'An account with this email already exists');
  }

  const user = {
    id: randomUUID(),
    name: name.trim(),
    email: normalizedEmail,
    passwordHash,
  };

  users.set(user.id, user);
  usersByEmail.set(normalizedEmail, user.id);
  return publicUser(user);
}

async function authenticate(email, password) {
  const userId = usersByEmail.get(email.trim().toLowerCase());
  const user = userId ? users.get(userId) : null;
  if (!user || !(await verifyPassword(password, user.passwordHash))) {
    throw new HttpError(401, 'Invalid email or password');
  }
  return publicUser(user);
}

function getById(id) {
  const user = users.get(id);
  return user ? publicUser(user) : null;
}

async function updateProfile(userId, { name, email, currentPassword, newPassword }) {
  const user = users.get(userId);
  if (!user || !(await verifyPassword(currentPassword, user.passwordHash))) {
    throw new HttpError(403, 'Current password is incorrect');
  }

  const normalizedEmail = email.trim().toLowerCase();
  const existingUserId = usersByEmail.get(normalizedEmail);
  if (existingUserId && existingUserId !== userId) {
    throw new HttpError(409, 'An account with this email already exists');
  }

  const passwordHash = newPassword ? await hashPassword(newPassword) : user.passwordHash;
  const updatedEmailUserId = usersByEmail.get(normalizedEmail);
  if (updatedEmailUserId && updatedEmailUserId !== userId) {
    throw new HttpError(409, 'An account with this email already exists');
  }

  usersByEmail.delete(user.email);
  user.name = name.trim();
  user.email = normalizedEmail;
  user.passwordHash = passwordHash;
  usersByEmail.set(normalizedEmail, userId);
  return publicUser(user);
}

module.exports = { create, authenticate, getById, updateProfile };
