const CATEGORIES = ['Food', 'Transport', 'Housing', 'Bills', 'Shopping', 'Health', 'Work', 'Other'];

function validateExpense(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return 'An expense object is required';
  }
  if (typeof input.title !== 'string' || !input.title.trim()) {
    return 'A non-empty expense title is required';
  }
  if (typeof input.amount !== 'number' || !Number.isFinite(input.amount) || input.amount <= 0) {
    return 'Amount must be a number greater than zero';
  }
  if (!CATEGORIES.includes(input.category)) {
    return 'Choose a valid expense category';
  }
  if (typeof input.date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(input.date)) {
    return 'A valid date in YYYY-MM-DD format is required';
  }
  const parsedDate = new Date(`${input.date}T00:00:00Z`);
  if (Number.isNaN(parsedDate.getTime()) || parsedDate.toISOString().slice(0, 10) !== input.date) {
    return 'A valid date in YYYY-MM-DD format is required';
  }
  if (input.notes !== undefined && typeof input.notes !== 'string') {
    return 'Notes must be text';
  }
  return null;
}

module.exports = { validateExpense };
