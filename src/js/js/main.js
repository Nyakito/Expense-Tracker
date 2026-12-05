/* ==========================================================================
   Ledger — Expense Tracker
   src/js/js/main.js

   Complete application logic:
   - Authenticated API state
   - Expense CRUD and validation
   - Search, category, month and sort filters
   - Dashboard, category chart and budget rendering
   - Modals, navigation and event listeners
   ========================================================================== */

/* --------------------------------------------------------------------------
   1. CONSTANTS + STATE
   -------------------------------------------------------------------------- */

const API_BASE = '/api';

const CATEGORIES = [
  'Food',
  'Transport',
  'Housing',
  'Bills',
  'Shopping',
  'Health',
  'Work',
  'Other',
];

const VIEW_TITLES = {
  overview: 'Overview',
  transactions: 'Transactions',
  budget: 'Budget',
};

function currentMonthValue() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

function todayValue() {
  const now = new Date();
  return `${currentMonthValue()}-${String(now.getDate()).padStart(2, '0')}`;
}

function isValidDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

async function apiRequest(path, options = {}) {
  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...options.headers,
    },
  });

  const contentType = response.headers.get('content-type') || '';
  const data = contentType.includes('application/json') ? await response.json() : {};
  if (!response.ok) {
    const error = new Error(data.message || `Request failed (${response.status})`);
    error.status = response.status;
    throw error;
  }
  if (!contentType.includes('application/json')) {
    throw new Error('The server returned an unexpected response');
  }
  return data;
}

const state = {
  expenses: [],
  budget: 0,
  search: '',
  category: 'all',
  sort: 'newest',
  month: currentMonthValue(),
  view: 'overview',
};

async function loadExpenses() {
  const data = await apiRequest('/expenses');
  state.expenses = data.expenses;
}

async function loadBudget(month = state.month) {
  const data = await apiRequest(`/budgets/${month}`);
  state.budget = data.budget;
}

async function loadAccountData() {
  await Promise.all([loadExpenses(), loadBudget(state.month)]);
}

/* --------------------------------------------------------------------------
   2. SELECT DOM ELEMENTS
   -------------------------------------------------------------------------- */

// Expense form and fields
const expenseForm = document.querySelector("#expense-form");
const expenseIdInput = document.querySelector("#expense-id");
const expenseTitleInput = document.querySelector("#expense-title");
const expenseAmountInput = document.querySelector("#expense-amount");
const expenseCategoryInput = document.querySelector("#expense-category");
const expenseDateInput = document.querySelector("#expense-date");
const expenseNotesInput = document.querySelector("#expense-notes");
const expenseModalTitle = document.querySelector("#expense-modal-title");
const saveExpenseButton = document.querySelector("#save-expense-button");

// Transactions table
const expenseTableBody = document.querySelector("#expense-table-body");
const recentExpenseTableBody = document.querySelector("#recent-expense-table-body");

// Dashboard
const totalSpentEl = document.querySelector("#total-spent");
const transactionCountEl = document.querySelector("#transaction-count");
const averageExpenseEl = document.querySelector("#average-expense");
const categoryChartEl = document.querySelector("#category-chart");

// Search and filters
const searchInput = document.querySelector("#search-input");
const categoryFilter = document.querySelector("#category-filter");
const sortFilter = document.querySelector("#sort-filter");
const monthFilter = document.querySelector("#month-filter");
const transactionsMonthFilter = document.querySelector("#transactions-month-filter");
const budgetMonthFilter = document.querySelector("#budget-month-filter");
const transactionsTotalEl = document.querySelector("#transactions-total");
const transactionsCountEl = document.querySelector("#transactions-count");
const transactionsAverageEl = document.querySelector("#transactions-average");
const transactionsAddExpenseButton = document.querySelector("#transactions-add-expense");
const budgetViewRemainingEl = document.querySelector("#budget-view-remaining");
const budgetViewLimitEl = document.querySelector("#budget-view-limit");
const budgetViewSpentEl = document.querySelector("#budget-view-spent");
const budgetViewPercentEl = document.querySelector("#budget-view-percent");
const budgetViewBalanceEl = document.querySelector("#budget-view-balance");
const budgetViewProgressEl = document.querySelector("#budget-view-progress");
const budgetViewUsedEl = document.querySelector("#budget-view-used");
const budgetViewPercentLabelEl = document.querySelector("#budget-view-percent-label");
const budgetCategoryChartEl = document.querySelector("#budget-category-chart");

// Modals and modal controls
const expenseModal = document.querySelector("#expense-modal");
const budgetModal = document.querySelector("#budget-modal");
const transactionDetailModal = document.querySelector("#transaction-detail-modal");
const detailTitleEl = document.querySelector("#detail-title");
const detailAmountEl = document.querySelector("#detail-amount");
const detailCategoryEl = document.querySelector("#detail-category");
const detailDateEl = document.querySelector("#detail-date");
const detailNotesEl = document.querySelector("#detail-notes");
const detailIdEl = document.querySelector("#detail-id");
const detailEditButton = document.querySelector("#detail-edit-button");
const detailDeleteButton = document.querySelector("#detail-delete-button");
let activeDetailExpenseId = null;
const openExpenseModalButton = document.querySelector("#open-expense-modal");
const closeModalButtons = document.querySelectorAll("[data-close-modal]");

// Budget
const budgetForm = document.querySelector("#budget-form");
const budgetInput = document.querySelector("#budget-input");
const budgetAmountEl = document.querySelector("#budget-amount");
const budgetProgressEl = document.querySelector("#budget-progress");
const budgetUsedEl = document.querySelector("#budget-used");
const budgetPercentEl = document.querySelector("#budget-percent");
const editBudgetButton = document.querySelector("#edit-budget-button");
const budgetViewEditButton = document.querySelector("#budget-view-edit");

// Navigation and page sections
const viewTriggers = document.querySelectorAll("[data-view]");
const navLinks = document.querySelectorAll(".nav-link");
const pageTitleEl = document.querySelector("#page-title");
const todayLabelEl = document.querySelector("#today-label");

const sections = {
  overview: document.querySelector("#overview-view"),
  transactions: document.querySelector("#transactions-view"),
  budget: document.querySelector("#budget-view"),
};

// Toast
const toastEl = document.querySelector("#toast");
const authScreen = document.querySelector('#auth-screen');
const appShell = document.querySelector('#app-shell');
const authForm = document.querySelector('#auth-form');
const authTitle = document.querySelector('#auth-title');
const authDescription = document.querySelector('#auth-description');
const authNameField = document.querySelector('#auth-name-field');
const authNameInput = document.querySelector('#auth-name');
const authEmailInput = document.querySelector('#auth-email');
const authPasswordInput = document.querySelector('#auth-password');
const authPasswordHint = document.querySelector('#auth-password-hint');
const authError = document.querySelector('#auth-error');
const authSubmit = document.querySelector('#auth-submit');
const authSwitchPrompt = document.querySelector('#auth-switch-prompt');
const authModeToggle = document.querySelector('#auth-mode-toggle');
const signOutButton = document.querySelector('#sign-out-button');
const userAvatarEl = document.querySelector('#user-avatar');
const openProfileButton = document.querySelector('#open-profile-button');
const profileModal = document.querySelector('#profile-modal');
const profileForm = document.querySelector('#profile-form');
const profileNameInput = document.querySelector('#profile-name');
const profileEmailInput = document.querySelector('#profile-email');
const profileCurrentPasswordInput = document.querySelector('#profile-current-password');
const profileNewPasswordInput = document.querySelector('#profile-new-password');
const profileConfirmPasswordInput = document.querySelector('#profile-confirm-password');
const profileDisplayName = document.querySelector('#profile-display-name');
const profileDisplayEmail = document.querySelector('#profile-display-email');
const profileAvatar = document.querySelector('#profile-avatar');
const profileError = document.querySelector('#profile-error');
const saveProfileButton = document.querySelector('#save-profile-button');
let authMode = 'login';

/* --------------------------------------------------------------------------
   3. GENERAL HELPERS
   -------------------------------------------------------------------------- */

const numberFormat = new Intl.NumberFormat("en-KE", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

function formatMoney(value) {
  return `KES ${numberFormat.format(value)}`;
}

function formatDate(isoDate) {
  const [year, month, day] = isoDate.split("-").map(Number);

  return new Date(year, month - 1, day).toLocaleDateString("en-KE", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

// All user-provided text is inserted through textContent, never innerHTML.
function createElement(tag, className = "", text = undefined) {
  const node = document.createElement(tag);

  if (className) node.className = className;
  if (text !== undefined) node.textContent = String(text);

  return node;
}

let toastTimer;

function setAuthMode(mode) {
  authMode = mode;
  const registering = mode === 'register';
  authNameField.classList.toggle('hidden', !registering);
  authNameInput.required = registering;
  authPasswordInput.autocomplete = registering ? 'new-password' : 'current-password';
  authPasswordHint.classList.toggle('hidden', !registering);
  authTitle.textContent = registering ? 'Create your account' : 'Welcome back';
  authDescription.textContent = registering
    ? 'Create a secure account to start tracking your expenses.'
    : 'Sign in to securely view and manage your expenses.';
  authSubmit.textContent = registering ? 'Create account' : 'Sign in';
  authSwitchPrompt.textContent = registering ? 'Already have an account?' : 'New to Ledger?';
  authModeToggle.textContent = registering ? 'Sign in' : 'Create an account';
  authError.textContent = '';
}

function showAuthScreen(message = '') {
  appShell.classList.add('hidden');
  authScreen.classList.remove('hidden');
  authError.textContent = message;
  setAuthMode('login');
}

function showApplication(user) {
  const initials = getInitials(user.name);
  userAvatarEl.textContent = initials;
  profileAvatar.textContent = initials;
  profileDisplayName.textContent = user.name;
  profileDisplayEmail.textContent = user.email;
  profileNameInput.value = user.name;
  profileEmailInput.value = user.email;
  authScreen.classList.add('hidden');
  appShell.classList.remove('hidden');
}

function getInitials(name) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');
}

function openProfile() {
  profileForm.reset();
  profileNameInput.value = profileDisplayName.textContent;
  profileEmailInput.value = profileDisplayEmail.textContent;
  profileError.textContent = '';
  profileModal.showModal();
}

openProfileButton.addEventListener('click', openProfile);

profileForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  profileError.textContent = '';

  const newPassword = profileNewPasswordInput.value;
  const confirmedPassword = profileConfirmPasswordInput.value;
  if ((newPassword || confirmedPassword) && newPassword !== confirmedPassword) {
    profileError.textContent = 'New password and confirmation do not match.';
    profileConfirmPasswordInput.focus();
    return;
  }

  saveProfileButton.disabled = true;
  const body = {
    name: profileNameInput.value.trim(),
    email: profileEmailInput.value.trim(),
    currentPassword: profileCurrentPasswordInput.value,
  };
  if (newPassword) body.newPassword = newPassword;

  try {
    const data = await apiRequest('/auth/profile', {
      method: 'PATCH',
      body: JSON.stringify(body),
    });
    showApplication(data.user);
    profileModal.close();
    profileForm.reset();
    showToast('Profile updated.');
  } catch (error) {
    profileError.textContent = error.message;
  } finally {
    saveProfileButton.disabled = false;
  }
});

profileModal.addEventListener('close', () => {
  profileCurrentPasswordInput.value = '';
  profileNewPasswordInput.value = '';
  profileConfirmPasswordInput.value = '';
});

authModeToggle.addEventListener('click', () => {
  setAuthMode(authMode === 'login' ? 'register' : 'login');
});

authForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  authError.textContent = '';
  authSubmit.disabled = true;

  const endpoint = authMode === 'register' ? '/auth/register' : '/auth/login';
  const body = {
    email: authEmailInput.value.trim(),
    password: authPasswordInput.value,
  };
  if (authMode === 'register') body.name = authNameInput.value.trim();

  try {
    const data = await apiRequest(endpoint, {
      method: 'POST',
      body: JSON.stringify(body),
    });
    authForm.reset();
    showApplication(data.user);
  } catch (error) {
    authError.textContent = error.message;
    return;
  } finally {
    authSubmit.disabled = false;
  }

  try {
    await loadAccountData();
    render();
  } catch (error) {
    if (error.status === 401) {
      showAuthScreen('Your session has expired. Please sign in again.');
      return;
    }
    showToast(`Signed in, but Ledger data could not be loaded: ${error.message}`);
  }
});

signOutButton.addEventListener('click', async () => {
  signOutButton.disabled = true;
  try {
    await apiRequest('/auth/logout', { method: 'POST' });
    state.expenses = [];
    state.budget = 0;
    render();
    showAuthScreen();
  } catch (error) {
    showToast(error.message);
  } finally {
    signOutButton.disabled = false;
  }
});

function showToast(message) {
  if (!toastEl) return;

  toastEl.textContent = message;
  toastEl.classList.add("show");

  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    toastEl.classList.remove("show");
  }, 2600);
}

function getMonthExpenses() {
  return state.expenses.filter((expense) =>
    expense.date.startsWith(state.month),
  );
}

function getVisibleExpenses() {
  const term = state.search.trim().toLowerCase();

  const visible = getMonthExpenses().filter((expense) => {
    const matchesCategory =
      state.category === "all" || expense.category === state.category;

    const matchesSearch =
      !term ||
      expense.title.toLowerCase().includes(term) ||
      expense.category.toLowerCase().includes(term) ||
      expense.notes.toLowerCase().includes(term);

    return matchesCategory && matchesSearch;
  });

  const sorters = {
    newest: (a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt,
    oldest: (a, b) => a.date.localeCompare(b.date) || a.createdAt - b.createdAt,
    highest: (a, b) => b.amount - a.amount,
    lowest: (a, b) => a.amount - b.amount,
  };

  // Sort a copy so the original state array is not mutated.
  return [...visible].sort(sorters[state.sort] || sorters.newest);
}

/* --------------------------------------------------------------------------
   4. EXPENSE VALIDATION + CRUD
   -------------------------------------------------------------------------- */

function validateExpense(expense) {
  if (typeof expense.title !== "string" || !expense.title.trim()) {
    throw new Error("Enter an expense description.");
  }

  if (
    expense.amount === "" ||
    !Number.isFinite(Number(expense.amount)) ||
    Number(expense.amount) <= 0
  ) {
    throw new Error("Enter an amount greater than zero.");
  }

  if (!CATEGORIES.includes(expense.category)) {
    throw new Error("Choose a valid expense category.");
  }

  if (!isValidDate(expense.date)) {
    throw new Error("Choose a valid expense date.");
  }

  return true;
}

async function addExpense(expenseData) {
  validateExpense(expenseData);
  const data = await apiRequest('/expenses', {
    method: 'POST',
    body: JSON.stringify({
      title: expenseData.title.trim(),
      amount: Number(expenseData.amount),
      category: expenseData.category,
      date: expenseData.date,
      notes: expenseData.notes?.trim() || '',
    }),
  });
  state.expenses.push(data.expense);
  return data.expense;
}

async function updateExpense(id, updatedData) {
  validateExpense(updatedData);
  const data = await apiRequest(`/expenses/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify({
      title: updatedData.title.trim(),
      amount: Number(updatedData.amount),
      category: updatedData.category,
      date: updatedData.date,
      notes: updatedData.notes?.trim() || '',
    }),
  });
  const index = state.expenses.findIndex((expense) => expense.id === String(id));
  if (index !== -1) state.expenses[index] = data.expense;
  return data.expense;
}

async function deleteExpense(id) {
  await apiRequest(`/expenses/${encodeURIComponent(id)}`, { method: 'DELETE' });
  const index = state.expenses.findIndex((expense) => expense.id === String(id));
  if (index === -1) throw new Error('The selected expense could not be found.');
  return state.expenses.splice(index, 1)[0];
}

/* --------------------------------------------------------------------------
   5. RENDER TRANSACTION TABLE
   -------------------------------------------------------------------------- */

function buildEmptyRow() {
  const hasAnyExpenses = state.expenses.length > 0;
  const hasFilters = state.search.trim() || state.category !== "all";

  let heading = "No transactions yet";
  let message = "Add your first expense to get started.";

  if (hasAnyExpenses && hasFilters) {
    heading = "No matching transactions";
    message = "Try a different search term or category.";
  } else if (hasAnyExpenses) {
    heading = "Nothing recorded this month";
    message = "Add an expense or choose another month.";
  }

  const row = createElement("tr", "empty-row");
  const cell = createElement("td");
  cell.colSpan = 3;

  const empty = createElement("div", "empty-state");
  empty.append(
    createElement("span", "empty-icon", "+"),
    createElement("strong", "", heading),
    createElement("span", "", message),
  );

  cell.append(empty);
  row.append(cell);
  return row;
}

function buildExpenseRow(expense) {
  const row = createElement("tr", "transaction-row");
  row.dataset.id = expense.id;
  row.tabIndex = 0;
  row.setAttribute("role", "button");
  row.setAttribute("aria-label", `View transaction: ${expense.title}`);

  const titleCell = createElement("td", "transaction-cell");
  titleCell.append(createElement("strong", "transaction-title", expense.title));

  const dateCell = createElement("td", "date-cell", formatDate(expense.date));
  const amountCell = createElement("td", "amount-cell", formatMoney(expense.amount));

  row.append(titleCell, dateCell, amountCell);
  return row;
}

function renderExpenses() {
  const visibleExpenses = getVisibleExpenses();
  expenseTableBody.replaceChildren();

  if (visibleExpenses.length === 0) {
    expenseTableBody.append(buildEmptyRow());
  } else {
    const fragment = document.createDocumentFragment();
    visibleExpenses.forEach((expense) => {
      fragment.append(buildExpenseRow(expense));
    });
    expenseTableBody.append(fragment);
  }

  // Overview shows only the five most recent records; Transactions shows all.
  if (recentExpenseTableBody) {
    recentExpenseTableBody.replaceChildren();
    const recent = [...getMonthExpenses()]
      .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt)
      .slice(0, 5);

    if (recent.length === 0) {
      const row = createElement("tr", "empty-row");
      const cell = createElement("td", "", "No recent transactions for this month.");
      cell.colSpan = 3;
      row.append(cell);
      recentExpenseTableBody.append(row);
    } else {
      recent.forEach((expense) => {
        const row = createElement("tr");
        row.className = "transaction-row";
        row.dataset.id = expense.id;
        row.tabIndex = 0;
        row.setAttribute("role", "button");
        row.setAttribute("aria-label", `View transaction: ${expense.title}`);
        const title = createElement("td", "transaction-cell");
        title.append(createElement("strong", "transaction-title", expense.title));
        const date = createElement("td", "date-cell", formatDate(expense.date));
        const amount = createElement("td", "amount-cell", formatMoney(expense.amount));
        row.append(title, date, amount);
        recentExpenseTableBody.append(row);
      });
    }
  }

  const monthExpenses = getMonthExpenses();
  const total = monthExpenses.reduce((sum, expense) => sum + expense.amount, 0);
  if (transactionsTotalEl) transactionsTotalEl.textContent = formatMoney(total);
  if (transactionsCountEl) transactionsCountEl.textContent = String(monthExpenses.length);
  if (transactionsAverageEl) {
    transactionsAverageEl.textContent = formatMoney(
      monthExpenses.length ? total / monthExpenses.length : 0
    );
  }
}

/* --------------------------------------------------------------------------
   6. RENDER DASHBOARD + CATEGORY BREAKDOWN
   -------------------------------------------------------------------------- */

function renderStats() {
  const monthExpenses = getMonthExpenses();
  const total = monthExpenses.reduce((sum, expense) => sum + expense.amount, 0);

  const count = monthExpenses.length;
  const average = count > 0 ? total / count : 0;

  totalSpentEl.textContent = formatMoney(total);
  transactionCountEl.textContent = String(count);
  averageExpenseEl.textContent = formatMoney(average);
}

function renderCategoryChart() {
  const expenses = getMonthExpenses();
  categoryChartEl.replaceChildren();

  if (expenses.length === 0) {
    categoryChartEl.append(
      createElement("div", "empty-state compact-empty", "No spending recorded for this month."),
    );
    return;
  }

  const [year, month] = state.month.split("-").map(Number);
  const daysInMonth = new Date(year, month, 0).getDate();
  const dailyTotals = Array(daysInMonth).fill(0);

  expenses.forEach((expense) => {
    const day = Number(expense.date.slice(8, 10));
    if (day >= 1 && day <= daysInMonth) dailyTotals[day - 1] += expense.amount;
  });

  const width = 720;
  const height = 270;
  const left = 72;
  const right = 18;
  const top = 18;
  const bottom = 38;
  const plotWidth = width - left - right;
  const plotHeight = height - top - bottom;
  const maxAmount = Math.max(...dailyTotals, 0);
  const scaleMax = maxAmount > 0 ? maxAmount * 1.18 : 100;
  const x = (dayIndex) => left + (dayIndex / Math.max(daysInMonth - 1, 1)) * plotWidth;
  const y = (amount) => top + plotHeight - (amount / scaleMax) * plotHeight;
  const points = dailyTotals.map((amount, index) => [x(index), y(amount)]);
  const path = points.map(([px, py], index) => `${index ? "L" : "M"} ${px.toFixed(2)} ${py.toFixed(2)}`).join(" ");
  const areaPath = `${path} L ${x(daysInMonth - 1)} ${top + plotHeight} L ${left} ${top + plotHeight} Z`;

  const svgNS = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(svgNS, "svg");
  svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
  svg.setAttribute("class", "spending-line-svg");
  svg.setAttribute("role", "img");
  svg.setAttribute("aria-label", `Daily spending in KES for ${state.month}`);

  [0, 1, 2, 3].forEach((step) => {
    const value = (scaleMax / 3) * step;
    const py = y(value);
    const grid = document.createElementNS(svgNS, "line");
    grid.setAttribute("x1", left);
    grid.setAttribute("x2", width - right);
    grid.setAttribute("y1", py);
    grid.setAttribute("y2", py);
    grid.setAttribute("class", "chart-grid-line");
    svg.append(grid);

    const label = document.createElementNS(svgNS, "text");
    label.setAttribute("x", left - 10);
    label.setAttribute("y", py + 4);
    label.setAttribute("text-anchor", "end");
    label.setAttribute("class", "chart-axis-label");
    label.textContent = compactMoney(value);
    svg.append(label);
  });

  const area = document.createElementNS(svgNS, "path");
  area.setAttribute("d", areaPath);
  area.setAttribute("class", "chart-area");
  svg.append(area);

  const line = document.createElementNS(svgNS, "path");
  line.setAttribute("d", path);
  line.setAttribute("class", "chart-line");
  svg.append(line);

  const tickDays = daysInMonth <= 10
    ? Array.from({ length: daysInMonth }, (_, index) => index)
    : [0, 4, 9, 14, 19, 24, daysInMonth - 1].filter((day, index, list) => day < daysInMonth && list.indexOf(day) === index);

  tickDays.forEach((dayIndex) => {
    const label = document.createElementNS(svgNS, "text");
    label.setAttribute("x", x(dayIndex));
    label.setAttribute("y", height - 10);
    label.setAttribute("text-anchor", "middle");
    label.setAttribute("class", "chart-axis-label");
    label.textContent = String(dayIndex + 1);
    svg.append(label);
  });

  points.forEach(([px, py], index) => {
    if (!dailyTotals[index]) return;
    const point = document.createElementNS(svgNS, "circle");
    point.setAttribute("cx", px);
    point.setAttribute("cy", py);
    point.setAttribute("r", "4");
    point.setAttribute("class", "chart-point");
    const tooltip = document.createElementNS(svgNS, "title");
    tooltip.textContent = `${state.month}-${String(index + 1).padStart(2, "0")}: ${formatMoney(dailyTotals[index])}`;
    point.append(tooltip);
    svg.append(point);
  });

  categoryChartEl.append(svg);
}

function compactMoney(value) {
  if (value >= 1000000) return `KES ${(value / 1000000).toFixed(1)}m`;
  if (value >= 1000) return `KES ${(value / 1000).toFixed(value >= 10000 ? 0 : 1)}k`;
  return `KES ${Math.round(value)}`;
}

function renderBudgetPieChart() {
  if (!budgetCategoryChartEl) return;

  const totals = {};
  getMonthExpenses().forEach((expense) => {
    totals[expense.category] = (totals[expense.category] || 0) + expense.amount;
  });

  const entries = Object.entries(totals).sort((a, b) => b[1] - a[1]);
  const total = entries.reduce((sum, [, amount]) => sum + amount, 0);
  budgetCategoryChartEl.replaceChildren();

  if (total <= 0) {
    budgetCategoryChartEl.append(
      createElement("div", "empty-state compact-empty", "No spending recorded for this month."),
    );
    return;
  }

  const colors = ["#315efb", "#18a58b", "#e5a33b", "#8b70d6", "#e27683", "#7b8798"];
  let cumulative = 0;
  const slices = entries.map(([, amount], index) => {
    const from = (cumulative / total) * 100;
    cumulative += amount;
    const to = (cumulative / total) * 100;
    return `${colors[index % colors.length]} ${from.toFixed(2)}% ${to.toFixed(2)}%`;
  });

  const layout = createElement("div", "budget-pie-layout");
  const pie = createElement("div", "budget-pie-chart");
  pie.style.background = `conic-gradient(${slices.join(", ")})`;

  const center = createElement("div", "budget-pie-hole");
  center.append(
    createElement("span", "", "TOTAL SPENT"),
    createElement("strong", "", formatMoney(total)),
  );
  pie.append(center);

  const legend = createElement("div", "budget-pie-legend");
  entries.forEach(([category, amount], index) => {
    const item = createElement("div", "pie-legend-item");
    const name = createElement("div", "pie-legend-name");
    const swatch = createElement("span", "pie-legend-swatch");
    swatch.style.background = colors[index % colors.length];
    name.append(swatch, createElement("span", "", category));

    const values = createElement("div", "pie-legend-values");
    values.append(
      createElement("strong", "", formatMoney(amount)),
      createElement("span", "", `${Math.round((amount / total) * 100)}%`),
    );
    item.append(name, values);
    legend.append(item);
  });

  layout.append(pie, legend);
  budgetCategoryChartEl.append(layout);
}

/* --------------------------------------------------------------------------
   7. RENDER MONTHLY BUDGET
   -------------------------------------------------------------------------- */

function renderBudget() {
  const spent = getMonthExpenses().reduce(
    (sum, expense) => sum + expense.amount,
    0,
  );

  if (state.budget <= 0) {
    budgetAmountEl.textContent = formatMoney(0);
    budgetAmountEl.classList.remove("over-budget");
    budgetProgressEl.style.width = "0%";
    budgetProgressEl.classList.remove("over-budget");
    budgetUsedEl.textContent = `${formatMoney(spent)} spent`;
    budgetPercentEl.textContent = "No budget set";
    if (budgetViewRemainingEl) budgetViewRemainingEl.textContent = formatMoney(0);
    if (budgetViewLimitEl) budgetViewLimitEl.textContent = formatMoney(0);
    if (budgetViewSpentEl) budgetViewSpentEl.textContent = formatMoney(spent);
    if (budgetViewPercentEl) budgetViewPercentEl.textContent = "No budget set";
    if (budgetViewBalanceEl) budgetViewBalanceEl.textContent = formatMoney(0);
    if (budgetViewProgressEl) {
      budgetViewProgressEl.style.width = "0%";
      budgetViewProgressEl.classList.remove("over-budget");
    }
    if (budgetViewUsedEl) budgetViewUsedEl.textContent = `${formatMoney(spent)} spent`;
    if (budgetViewPercentLabelEl) budgetViewPercentLabelEl.textContent = "No budget set";
    renderBudgetPieChart();
    return;
  }

  const remaining = state.budget - spent;
  const percentage = (spent / state.budget) * 100;

  budgetAmountEl.textContent = formatMoney(remaining);
  budgetAmountEl.classList.toggle("over-budget", remaining < 0);

  budgetProgressEl.style.width = `${Math.min(percentage, 100)}%`;
  budgetProgressEl.classList.toggle("over-budget", percentage > 100);

  budgetUsedEl.textContent = `${formatMoney(spent)} spent of ${formatMoney(state.budget)}`;

  budgetPercentEl.textContent = `${Math.round(percentage)}%`;

  // Full Budget tab mirrors the same monthly budget calculations.
  if (budgetViewRemainingEl) budgetViewRemainingEl.textContent = formatMoney(remaining);
  if (budgetViewLimitEl) budgetViewLimitEl.textContent = formatMoney(state.budget);
  if (budgetViewSpentEl) budgetViewSpentEl.textContent = formatMoney(spent);
  if (budgetViewPercentEl) budgetViewPercentEl.textContent = `${Math.round(percentage)}% of budget used`;
  if (budgetViewBalanceEl) budgetViewBalanceEl.textContent = formatMoney(remaining);
  if (budgetViewProgressEl) {
    budgetViewProgressEl.style.width = `${Math.min(percentage, 100)}%`;
    budgetViewProgressEl.classList.toggle("over-budget", percentage > 100);
  }
  if (budgetViewUsedEl) {
    budgetViewUsedEl.textContent = `${formatMoney(spent)} spent of ${formatMoney(state.budget)}`;
  }
  if (budgetViewPercentLabelEl) budgetViewPercentLabelEl.textContent = `${Math.round(percentage)}%`;
  renderBudgetPieChart();
}

/* --------------------------------------------------------------------------
   8. NAVIGATION + COMPLETE RENDER
   -------------------------------------------------------------------------- */

function renderView() {
  Object.entries(sections).forEach(([name, section]) => {
    section.classList.toggle("hidden", name !== state.view);
  });

  navLinks.forEach((link) => {
    const active = link.dataset.view === state.view;
    link.classList.toggle("active", active);

    if (active) {
      link.setAttribute("aria-current", "page");
    } else {
      link.removeAttribute("aria-current");
    }
  });

  pageTitleEl.textContent = VIEW_TITLES[state.view] || "Overview";
}

function render() {
  renderStats();
  renderCategoryChart();
  renderBudget();
  renderExpenses();
  renderView();
}

function showView(view) {
  if (!sections[view]) return;

  state.view = view;
  renderView();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

/* --------------------------------------------------------------------------
   9. MODAL HELPERS
   -------------------------------------------------------------------------- */

function openExpenseModal(expense = null) {
  expenseForm.reset();

  if (expense) {
    expenseModalTitle.textContent = "Edit expense";
    saveExpenseButton.textContent = "Save changes";

    expenseIdInput.value = expense.id;
    expenseTitleInput.value = expense.title;
    expenseAmountInput.value = expense.amount;
    expenseCategoryInput.value = expense.category;
    expenseDateInput.value = expense.date;
    expenseNotesInput.value = expense.notes || "";
  } else {
    expenseModalTitle.textContent = "Add an expense";
    saveExpenseButton.textContent = "Save expense";

    expenseIdInput.value = "";
    expenseDateInput.value = todayValue();
  }

  expenseModal.showModal();
  expenseTitleInput.focus();
}

function openTransactionDetails(expense) {
  if (!expense) return;

  activeDetailExpenseId = expense.id;
  detailTitleEl.textContent = expense.title;
  detailAmountEl.textContent = formatMoney(expense.amount);
  detailCategoryEl.textContent = expense.category;
  detailDateEl.textContent = formatDate(expense.date);
  detailNotesEl.textContent = expense.notes || "No notes were added.";
  detailIdEl.textContent = expense.id;

  transactionDetailModal.showModal();
}

function openBudgetModal() {
  budgetInput.value = state.budget > 0 ? state.budget : "";
  budgetModal.showModal();
  budgetInput.focus();
}

function resetExpenseForm() {
  expenseForm.reset();
  expenseIdInput.value = "";
}

/* --------------------------------------------------------------------------
   10. EVENT LISTENERS
   -------------------------------------------------------------------------- */

// Add or update an expense.
expenseForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  const expenseData = {
    title: expenseTitleInput.value,
    amount: expenseAmountInput.value,
    category: expenseCategoryInput.value,
    date: expenseDateInput.value,
    notes: expenseNotesInput.value,
  };

  const editingId = expenseIdInput.value;

  try {
    validateExpense(expenseData);

    if (editingId) {
      await updateExpense(editingId, expenseData);
      showToast("Expense updated.");
    } else {
      await addExpense(expenseData);
      showToast("Expense added.");
    }

    // Switch to the month containing the saved expense.
    state.month = expenseData.date.slice(0, 7);
    monthFilter.value = state.month;
    if (transactionsMonthFilter) transactionsMonthFilter.value = state.month;
    if (budgetMonthFilter) budgetMonthFilter.value = state.month;
    await loadBudget(state.month);

    resetExpenseForm();
    expenseModal.close();
    render();
  } catch (error) {
    showToast(error.message);
  }
});

// Open the add-expense modal.
openExpenseModalButton.addEventListener("click", () => {
  openExpenseModal();
});

// Close dialogs using their close controls.
closeModalButtons.forEach((button) => {
  button.addEventListener("click", () => {
    button.closest("dialog").close();
  });
});

// Close a dialog when its backdrop is clicked.
[expenseModal, budgetModal, transactionDetailModal, profileModal].forEach((dialog) => {
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) dialog.close();
  });
});

// Reset form after the expense dialog closes, including Escape.
expenseModal.addEventListener("close", resetExpenseForm);

// Open a transaction detail card when a transaction row is selected.
function handleTransactionRowClick(event) {
  const row = event.target.closest("tr[data-id]");
  if (!row) return;

  const expense = state.expenses.find((item) => item.id === row.dataset.id);
  if (expense) openTransactionDetails(expense);
}

expenseTableBody.addEventListener("click", handleTransactionRowClick);
if (recentExpenseTableBody) {
  recentExpenseTableBody.addEventListener("click", handleTransactionRowClick);
}

function handleTransactionRowKeydown(event) {
  if (event.key !== "Enter" && event.key !== " ") return;
  const row = event.target.closest("tr[data-id]");
  if (!row) return;
  event.preventDefault();
  const expense = state.expenses.find((item) => item.id === row.dataset.id);
  if (expense) openTransactionDetails(expense);
}

expenseTableBody.addEventListener("keydown", handleTransactionRowKeydown);
if (recentExpenseTableBody) {
  recentExpenseTableBody.addEventListener("keydown", handleTransactionRowKeydown);
}

// Actions are available from the transaction detail card.
detailEditButton.addEventListener("click", () => {
  const expense = state.expenses.find((item) => item.id === activeDetailExpenseId);
  if (!expense) return;
  transactionDetailModal.close();
  openExpenseModal(expense);
});

detailDeleteButton.addEventListener("click", async () => {
  const expense = state.expenses.find((item) => item.id === activeDetailExpenseId);
  if (!expense) return;

  const confirmed = window.confirm(`Delete "${expense.title}"?`);
  if (!confirmed) return;

  try {
    await deleteExpense(expense.id);
    transactionDetailModal.close();
    render();
    showToast("Expense deleted.");
  } catch (error) {
    showToast(error.message);
  }
});

// Search updates as the user types.
searchInput.addEventListener("input", () => {
  state.search = searchInput.value;
  renderExpenses();
});

// Category filter.
categoryFilter.addEventListener("change", () => {
  state.category = categoryFilter.value;
  renderExpenses();
});

// Sort filter.
sortFilter.addEventListener("change", () => {
  state.sort = sortFilter.value;
  renderExpenses();
});

// Selected month drives the dashboard and transaction list.
async function changeSelectedMonth(value) {
  state.month = value || currentMonthValue();
  monthFilter.value = state.month;
  if (transactionsMonthFilter) transactionsMonthFilter.value = state.month;
  if (budgetMonthFilter) budgetMonthFilter.value = state.month;
  try {
    await loadBudget(state.month);
    render();
  } catch (error) {
    showToast(error.message);
  }
}

monthFilter.addEventListener("change", () => changeSelectedMonth(monthFilter.value));
if (transactionsMonthFilter) {
  transactionsMonthFilter.addEventListener("change", () => changeSelectedMonth(transactionsMonthFilter.value));
}
if (budgetMonthFilter) {
  budgetMonthFilter.addEventListener("change", () => changeSelectedMonth(budgetMonthFilter.value));
}
if (transactionsAddExpenseButton) {
  transactionsAddExpenseButton.addEventListener("click", () => openExpenseModal());
}

// Save monthly budget.
budgetForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  const value = Number(budgetInput.value);

  if (!Number.isFinite(value) || value <= 0) {
    showToast("Enter a budget greater than zero.");
    return;
  }

  try {
    const data = await apiRequest(`/budgets/${state.month}`, {
      method: 'PUT',
      body: JSON.stringify({ amount: value }),
    });
    state.budget = data.budget;
  } catch (error) {
    showToast(error.message);
    return;
  }

  budgetModal.close();
  render();
  showToast("Monthly budget saved.");
});

editBudgetButton.addEventListener("click", openBudgetModal);
budgetViewEditButton.addEventListener("click", openBudgetModal);

// Sidebar and other view navigation.
viewTriggers.forEach((trigger) => {
  trigger.addEventListener("click", (event) => {
    event.preventDefault();

    const view = trigger.dataset.view;
    if (!sections[view]) return;

    showView(view);
    history.replaceState(null, "", `#${view}`);
  });
});

// Support direct links such as index.html#transactions.
window.addEventListener("hashchange", () => {
  const view = window.location.hash.slice(1);

  if (sections[view]) {
    showView(view);
  }
});

/* --------------------------------------------------------------------------
   11. INITIALIZE APPLICATION
   -------------------------------------------------------------------------- */

async function init() {
  monthFilter.value = state.month;
  if (transactionsMonthFilter) transactionsMonthFilter.value = state.month;
  if (budgetMonthFilter) budgetMonthFilter.value = state.month;

  todayLabelEl.textContent = new Date()
    .toLocaleDateString("en-KE", {
      weekday: "short",
      day: "numeric",
      month: "short",
      year: "numeric",
    })
    .toUpperCase();

  const initialView = window.location.hash.slice(1);

  if (sections[initialView]) {
    state.view = initialView;
  }

  try {
    const { user } = await apiRequest('/auth/me');
    if (!user) {
      showAuthScreen();
      return;
    }
    showApplication(user);
    await loadAccountData();
    render();
  } catch (error) {
    if (error.status === 401) {
      showAuthScreen('Your session has expired. Please sign in again.');
      return;
    }
    showAuthScreen(`Could not connect to Ledger API: ${error.message}`);
  }
}

init();
