function validateRegistration(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return 'An account object is required';
  }
  if (typeof input.name !== 'string' || !input.name.trim() || input.name.trim().length > 80) {
    return 'Name must be between 1 and 80 characters';
  }
  if (typeof input.email !== 'string' || input.email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email.trim())) {
    return 'Enter a valid email address';
  }
  if (typeof input.password !== 'string' || input.password.length < 10 || input.password.length > 128) {
    return 'Password must be between 10 and 128 characters';
  }
  return null;
}

function validateLogin(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return 'Email and password are required';
  }
  if (
    typeof input.email !== 'string' ||
    !input.email.trim() ||
    typeof input.password !== 'string' ||
    !input.password ||
    input.password.length > 128
  ) {
    return 'Email and password are required';
  }
  return null;
}

function validateProfileUpdate(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return 'Profile details are required';
  }
  if (typeof input.name !== 'string' || !input.name.trim() || input.name.trim().length > 80) {
    return 'Name must be between 1 and 80 characters';
  }
  if (typeof input.email !== 'string' || input.email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email.trim())) {
    return 'Enter a valid email address';
  }
  if (typeof input.currentPassword !== 'string' || input.currentPassword.length < 10 || input.currentPassword.length > 128) {
    return 'Enter your current password to save profile changes';
  }
  if (
    input.newPassword !== undefined &&
    (typeof input.newPassword !== 'string' || input.newPassword.length < 10 || input.newPassword.length > 128)
  ) {
    return 'New password must be between 10 and 128 characters';
  }
  return null;
}

module.exports = { validateRegistration, validateLogin, validateProfileUpdate };
