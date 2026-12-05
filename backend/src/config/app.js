const path = require('node:path');
const express = require('express');
const authRoutes = require('../routes/authRoutes');
const expenseRoutes = require('../routes/expenseRoutes');
const budgetRoutes = require('../routes/budgetRoutes');
const { notFoundHandler, errorHandler } = require('../middleware/errorHandler');
const securityHeaders = require('../middleware/securityHeaders');
const { loadUser, requireAuthentication } = require('../middleware/authentication');

const app = express();
const projectRoot = path.resolve(__dirname, '../../..');

app.disable('x-powered-by');
app.use(securityHeaders);
app.use(express.json({ limit: '100kb' }));

app.get('/api/health', (req, res) => {
  res.status(200).json({ status: 'ok', message: 'Ledger API is running' });
});

app.use('/api/auth', authRoutes);
app.use('/api/expenses', loadUser, requireAuthentication, expenseRoutes);
app.use('/api/budgets', loadUser, requireAuthentication, budgetRoutes);

// Serve only the frontend files; keep backend source and configuration private.
app.get('/', (req, res) => {
  res.sendFile(path.join(projectRoot, 'index.html'));
});
app.use('/src', express.static(path.join(projectRoot, 'src')));

app.use('/api', notFoundHandler);
app.use(errorHandler);

module.exports = app;
