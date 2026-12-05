const assert = require('node:assert/strict');
const { once } = require('node:events');
const test = require('node:test');
const app = require('../src/config/app');

test('accounts authenticate and keep expenses and budgets private', async (t) => {
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => new Promise((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  }));

  const address = server.address();
  const baseUrl = `http://127.0.0.1:${address.port}`;
  async function request(path, { method = 'GET', body, cookie } = {}) {
    const response = await fetch(`${baseUrl}${path}`, {
      method,
      headers: {
        ...(body ? { 'Content-Type': 'application/json' } : {}),
        ...(cookie ? { Cookie: cookie } : {}),
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
    const data = await response.json();
    return { response, data };
  }

  const email = `ledger-${Date.now()}@example.test`;
  const password = 'correct horse battery staple';
  const registration = await request('/api/auth/register', {
    method: 'POST',
    body: { name: 'Alex Ledger', email, password },
  });
  assert.equal(registration.response.status, 201);
  assert.equal(registration.data.user.email, email);
  assert.equal(Object.hasOwn(registration.data.user, 'password'), false);
  assert.equal(Object.hasOwn(registration.data.user, 'passwordHash'), false);
  const aliceCookie = registration.response.headers.get('set-cookie').split(';', 1)[0];
  assert.match(registration.response.headers.get('set-cookie'), /HttpOnly/);
  assert.match(registration.response.headers.get('set-cookie'), /SameSite=Lax/);

  const unauthorized = await request('/api/expenses');
  assert.equal(unauthorized.response.status, 401);

  const created = await request('/api/expenses', {
    method: 'POST',
    cookie: aliceCookie,
    body: {
      title: 'Market shopping',
      amount: 1250,
      category: 'Food',
      date: '2026-12-05',
      notes: '',
    },
  });
  assert.equal(created.response.status, 201);
  assert.equal(Object.hasOwn(created.data.expense, 'userId'), false);

  const updated = await request(`/api/expenses/${created.data.expense.id}`, {
    method: 'PUT',
    cookie: aliceCookie,
    body: {
      title: 'Market shopping updated',
      amount: 1300,
      category: 'Food',
      date: '2026-12-05',
      notes: 'Updated record',
    },
  });
  assert.equal(updated.response.status, 200);
  assert.equal(updated.data.expense.title, 'Market shopping updated');

  const savedBudget = await request('/api/budgets/2026-12', {
    method: 'PUT',
    cookie: aliceCookie,
    body: { amount: 5000 },
  });
  assert.equal(savedBudget.data.budget, 5000);

  const login = await request('/api/auth/login', {
    method: 'POST',
    body: { email: ` ${email.toUpperCase()} `, password },
  });
  assert.equal(login.response.status, 200);
  const priorSessionCookie = login.response.headers.get('set-cookie').split(';', 1)[0];

  const profileUpdate = await request('/api/auth/profile', {
    method: 'PATCH',
    cookie: aliceCookie,
    body: {
      name: 'Alex Updated',
      email: `updated-${email}`,
      currentPassword: password,
      newPassword: 'a newer secure password',
    },
  });
  assert.equal(profileUpdate.response.status, 200);
  assert.equal(profileUpdate.data.user.name, 'Alex Updated');
  assert.equal(profileUpdate.data.user.email, `updated-${email}`);
  assert.equal(Object.hasOwn(profileUpdate.data.user, 'passwordHash'), false);

  const currentUser = await request('/api/auth/me', { cookie: aliceCookie });
  assert.equal(currentUser.data.user.email, `updated-${email}`);
  const revokedSession = await request('/api/expenses', { cookie: priorSessionCookie });
  assert.equal(revokedSession.response.status, 401);

  const incorrectCurrentPassword = await request('/api/auth/profile', {
    method: 'PATCH',
    cookie: aliceCookie,
    body: {
      name: 'Should Not Save',
      email: `updated-${email}`,
      currentPassword: 'incorrect password',
    },
  });
  assert.equal(incorrectCurrentPassword.response.status, 403);

  const oldCredentials = await request('/api/auth/login', {
    method: 'POST',
    body: { email, password },
  });
  assert.equal(oldCredentials.response.status, 401);

  const updatedLogin = await request('/api/auth/login', {
    method: 'POST',
    body: { email: `updated-${email}`, password: 'a newer secure password' },
  });
  assert.equal(updatedLogin.response.status, 200);
  const aliceLoginCookie = updatedLogin.response.headers.get('set-cookie').split(';', 1)[0];

  const anotherAccount = await request('/api/auth/register', {
    method: 'POST',
    body: {
      name: 'Jordan Ledger',
      email: `other-${Date.now()}@example.test`,
      password,
    },
  });
  assert.equal(anotherAccount.response.status, 201);
  const otherCookie = anotherAccount.response.headers.get('set-cookie').split(';', 1)[0];

  const otherExpenses = await request('/api/expenses', { cookie: otherCookie });
  assert.deepEqual(otherExpenses.data.expenses, []);
  const otherBudget = await request('/api/budgets/2026-12', { cookie: otherCookie });
  assert.equal(otherBudget.data.budget, 0);
  const privateExpense = await request(`/api/expenses/${created.data.expense.id}`, {
    cookie: otherCookie,
  });
  assert.equal(privateExpense.response.status, 404);

  const wrongPassword = await request('/api/auth/login', {
    method: 'POST',
    body: { email, password: 'not the password' },
  });
  assert.equal(wrongPassword.response.status, 401);

  const logout = await request('/api/auth/logout', { method: 'POST', cookie: aliceCookie });
  assert.equal(logout.response.status, 200);
  const signedOut = await request('/api/expenses', { cookie: aliceCookie });
  assert.equal(signedOut.response.status, 401);

  const restoredSession = await request('/api/expenses', { cookie: aliceLoginCookie });
  assert.equal(restoredSession.data.expenses.length, 1);
  assert.equal(restoredSession.data.expenses[0].title, 'Market shopping updated');

  const removed = await request(`/api/expenses/${created.data.expense.id}`, {
    method: 'DELETE',
    cookie: aliceLoginCookie,
  });
  assert.equal(removed.response.status, 200);
  const afterDelete = await request('/api/expenses', { cookie: aliceLoginCookie });
  assert.deepEqual(afterDelete.data.expenses, []);
});
