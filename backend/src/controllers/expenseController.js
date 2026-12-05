const service = require('../services/expenseService');
const { validateExpense } = require('../validators/expenseValidator');
const HttpError = require('../utils/HttpError');

function getAll(req, res) {
  res.json({ expenses: service.getAll(req.user.id) });
}

function getOne(req, res) {
  res.json({ expense: service.getById(req.user.id, req.params.id) });
}

function create(req, res) {
  const validationError = validateExpense(req.body);
  if (validationError) throw new HttpError(400, validationError);
  res.status(201).json({ message: 'Expense created successfully', expense: service.create(req.user.id, req.body) });
}

function replace(req, res) {
  const validationError = validateExpense(req.body);
  if (validationError) throw new HttpError(400, validationError);
  res.json({ message: 'Expense updated successfully', expense: service.replace(req.user.id, req.params.id, req.body) });
}

function remove(req, res) {
  service.remove(req.user.id, req.params.id);
  res.json({ message: 'Expense deleted successfully' });
}

module.exports = { getAll, getOne, create, replace, remove };
