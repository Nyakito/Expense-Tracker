const { randomUUID } = require('node:crypto');
const HttpError = require('../utils/HttpError');

// In-memory repository for local development; replace with a database repository later.
const expenses = [];

function publicExpense(expense) {
  const { userId, ...publicData } = expense;
  return publicData;
}

function getAll(userId) {
  return expenses.filter((item) => item.userId === userId)
    .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt)
    .map(publicExpense);
}

function getById(userId, id) {
  const expense = expenses.find((item) => item.userId === userId && item.id === id);
  if (!expense) throw new HttpError(404, 'Expense not found');
  return publicExpense(expense);
}

function create(userId, data) {
  const expense = {
    id: randomUUID(),
    userId,
    title: data.title.trim(),
    amount: data.amount,
    category: data.category,
    date: data.date,
    notes: (data.notes || '').trim(),
    createdAt: Date.now(),
  };
  expenses.push(expense);
  return publicExpense(expense);
}

function replace(userId, id, data) {
  const index = expenses.findIndex((item) => item.userId === userId && item.id === id);
  if (index === -1) throw new HttpError(404, 'Expense not found');
  const updated = {
    id,
    userId,
    title: data.title.trim(),
    amount: data.amount,
    category: data.category,
    date: data.date,
    notes: (data.notes || '').trim(),
    createdAt: expenses[index].createdAt,
  };
  expenses[index] = updated;
  return publicExpense(updated);
}

function remove(userId, id) {
  const index = expenses.findIndex((item) => item.userId === userId && item.id === id);
  if (index === -1) throw new HttpError(404, 'Expense not found');
  return expenses.splice(index, 1)[0];
}

module.exports = { getAll, getById, create, replace, remove };
