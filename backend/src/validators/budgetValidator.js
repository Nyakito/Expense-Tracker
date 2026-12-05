function validateBudget(input) {
  if (!input || typeof input.amount !== 'number' || !Number.isFinite(input.amount) || input.amount < 0) {
    return 'Budget amount must be a number equal to or greater than zero';
  }
  return null;
}

function validateMonth(month) {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) return false;
  return true;
}

module.exports = { validateBudget, validateMonth };
