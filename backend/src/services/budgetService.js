// In-memory repository for local development; replace with a database repository later.
const budgets = new Map();

function getByMonth(userId, month) {
  return budgets.get(`${userId}:${month}`) ?? 0;
}

function save(userId, month, amount) {
  budgets.set(`${userId}:${month}`, amount);
  return getByMonth(userId, month);
}

module.exports = { getByMonth, save };
