const service = require('../services/budgetService');
const { validateBudget, validateMonth } = require('../validators/budgetValidator');
const HttpError = require('../utils/HttpError');

function get(req, res) {
  if (!validateMonth(req.params.month)) throw new HttpError(400, 'Month must use YYYY-MM format');
  res.json({ month: req.params.month, budget: service.getByMonth(req.user.id, req.params.month) });
}

function save(req, res) {
  if (!validateMonth(req.params.month)) throw new HttpError(400, 'Month must use YYYY-MM format');
  const validationError = validateBudget(req.body);
  if (validationError) throw new HttpError(400, validationError);
  const budget = service.save(req.user.id, req.params.month, req.body.amount);
  res.json({ message: 'Monthly budget saved successfully', month: req.params.month, budget });
}

module.exports = { get, save };
