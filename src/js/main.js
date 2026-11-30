function loadExpenses() {
  try {
    const savedExpenses = localStorage.getItem("ledger-expenses");

    if (!savedExpenses) {
      return [
        {
          id: 1,
          title: "Weekly groceries",
          amount: 2500,
          category: "Food",
          date: "2026-11-25",
          notes: "Shopping at the supermarket",
        },
        {
          id: 2,
          title: "Bus fare",
          amount: 300,
          category: "Transport",
          date: "2026-11-26",
          notes: "Daily commute",
        },
        {
          id: 3,
          title: "Electricity tokens",
          amount: 1500,
          category: "Bills",
          date: "2026-11-27",
          notes: "Monthly electricity",
        },
        {
          id: 4,
          title: "Rent",
          amount: 12000,
          category: "Housing",
          date: "2026-11-28",
          notes: "Monthly rent payment",
        },
        {
          id: 5,
          title: "Office supplies",
          amount: 800,
          category: "Work",
          date: "2026-11-29",
          notes: "Shop supplies",
        },
      ];
    }

    const parsedExpenses = JSON.parse(savedExpenses);

    if (!Array.isArray(parsedExpenses)) {
      throw new Error("Invalid expenses data");
    }

    return parsedExpenses;
  } catch (error) {
    console.error("Could not load expenses:", error);
    return [];
  }
}

// ==========================================
// 2. LOAD SAVED BUDGET
// ==========================================

function loadBudget() {
  try {
    const savedBudget = localStorage.getItem("ledger-budget");

    if (savedBudget === null) {
      return 30000;
    }

    const parsedBudget = JSON.parse(savedBudget);

    if (
      typeof parsedBudget !== "number" ||
      !Number.isFinite(parsedBudget) ||
      parsedBudget < 0
    ) {
      throw new Error("Invalid budget data");
    }

    return parsedBudget;
  } catch (error) {
    console.error("Could not load budget:", error);
    return 30000;
  }
}

// ==========================================
// 3. CREATE APPLICATION STATE
// ==========================================

// Original expense data
let expenses = loadExpenses();

// Monthly spending limit
let monthlyBudget = loadBudget();

// Initially selected month
let selectedMonth = new Date().toISOString().slice(0, 7);

// Separate array for displaying filtered expenses
let filteredExpenses = [...expenses];

// ==========================================
// 4. SAVE DATA TO LOCAL STORAGE
// ==========================================

function saveExpenses() {
  try {
    localStorage.setItem("ledger-expenses", JSON.stringify(expenses));
  } catch (error) {
    console.error("Could not save expenses:", error);
  }
}

function saveBudget() {
  try {
    localStorage.setItem("ledger-budget", JSON.stringify(monthlyBudget));
  } catch (error) {
    console.error("Could not save budget:", error);
  }
}

// ==========================================
// 1. GENERATE A UNIQUE ID
// ==========================================

function generateExpenseId() {
  return crypto.randomUUID();
}

// ==========================================
// 2. VALIDATE EXPENSE DATA
// ==========================================

function validateExpense(expense) {
  const { title, amount, category, date } = expense;

  if (typeof title !== "string" || title.trim() === "") {
    throw new Error("Expense title is required.");
  }

  if (
    amount === "" ||
    !Number.isFinite(Number(amount)) ||
    Number(amount) <= 0
  ) {
    throw new Error("Enter a valid expense amount.");
  }

  if (typeof category !== "string" || category.trim() === "") {
    throw new Error("Select an expense category.");
  }

  if (typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    throw new Error("Enter a valid expense date.");
  }

  const parsedDate = new Date(`${date}T00:00:00`);

  if (
    Number.isNaN(parsedDate.getTime()) ||
    parsedDate.toISOString().slice(0, 10) !== date
  ) {
    throw new Error("Enter a valid calendar date.");
  }

  return true;
}

// ==========================================
// 3. ADD AN EXPENSE
// ==========================================

function addExpense(expenseData) {
  validateExpense(expenseData);

  const newExpense = {
    id: generateExpenseId(),
    title: expenseData.title.trim(),
    amount: Number(expenseData.amount),
    category: expenseData.category.trim(),
    date: expenseData.date,
    notes: expenseData.notes?.trim() || "",
  };

  expenses.push(newExpense);

  saveExpenses();

  return newExpense;
}

// ==========================================
// 4. UPDATE AN EXISTING EXPENSE
// ==========================================

function updateExpense(id, updatedData) {
  const expenseIndex = expenses.findIndex((expense) => expense.id === id);

  if (expenseIndex === -1) {
    throw new Error("Expense not found.");
  }

  const updatedExpense = {
    ...expenses[expenseIndex],
    ...updatedData,
  };

  validateExpense(updatedExpense);

  updatedExpense.title = updatedExpense.title.trim();
  updatedExpense.amount = Number(updatedExpense.amount);
  updatedExpense.category = updatedExpense.category.trim();
  updatedExpense.notes = updatedExpense.notes?.trim() || "";

  expenses[expenseIndex] = updatedExpense;

  saveExpenses();

  return updatedExpense;
}

// ==========================================
// 5. DELETE AN EXPENSE
// ==========================================

function deleteExpense(id) {
  const expenseIndex = expenses.findIndex((expense) => expense.id === id);

  if (expenseIndex === -1) {
    throw new Error("Expense not found.");
  }

  const deletedExpense = expenses.splice(expenseIndex, 1)[0];

  saveExpenses();

  return deletedExpense;
}

// ==========================================
// 6. GET EXPENSES FOR A SELECTED MONTH
// ==========================================

function getExpensesForMonth(month) {
  return expenses.filter((expense) => expense.date.startsWith(month));
}

// ==========================================
// 7. FORMAT AMOUNTS AS KES
// ==========================================

function formatCurrency(amount) {
  return new Intl.NumberFormat("en-KE", {
    style: "currency",
    currency: "KES",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
} /*
  4. RENDER THE DOM
     - Create a renderExpenses() function.
     - Render each expense as a table row inside #expense-table-body.
     - Show a useful empty state when there are no matching records.
     - Add Edit and Delete controls to each row.
     - Render the dashboard total, transaction count, and average.
     - Render the category breakdown and its proportional bars.
     - Render the budget remaining, progress bar, and percentage.
     - Re-render the interface whenever the state changes.
     - Avoid inserting untrusted user input with unsafe innerHTML.
       Prefer createElement() and textContent for user-provided values.

  6. FILTER AND SORT
     - Search by expense title and notes.
     - Filter by category.
     - Filter records to the selected month.
     - Sort by newest, oldest, highest amount, or lowest amount.
     - Make sure filters can be used together.
     - Make sure clearing the search restores the matching records.

  7. LOCAL STORAGE
     - Save expenses whenever they change.
     - Save the monthly budget whenever it changes.
     - Restore both values on page load.
     - Wrap JSON parsing in try/catch.
     - Remember: localStorage stores strings, so use JSON.stringify()
       when saving and JSON.parse() when reading.

  8. FINAL CHECKS
     - Add an expense, refresh, and confirm it remains.
     - Edit an expense and confirm the dashboard updates.
     - Delete an expense and confirm totals update.
     - Search for a term that does not exist, then clear the search.
     - Combine search, category, and month filters.
     - Test empty fields, zero amounts, and invalid values.
     - Set a budget and test spending below and above the limit.
     - Test the interface at desktop and mobile widths.

  IMPORTANT:
  - The UI is already structured. Do not rewrite the HTML or CSS unless
    a genuine bug requires it.
  - Keep the data/state logic in this file for the first version.
  - You can split functions into modules after the application works.
  - Do not leave buttons that look functional but do nothing.
*/

// Your implementation starts here.

/* ==========================================================================
   Ledger — Expense Tracker
   src/js/main.js
   ========================================================================== */

/* --------------------------------------------------------------------------
   0. STATE + STORAGE
   -------------------------------------------------------------------------- */
const STORAGE_KEYS = {
  expenses: "ledger.expenses",
  budget: "ledger.budget",
};

const CATEGORIES = [
  "Food",
  "Transport",
  "Housing",
  "Bills",
  "Shopping",
  "Health",
  "Other",
];

const VIEW_TITLES = {
  overview: "Overview",
  transactions: "Transactions",
  budget: "Budget",
};

function loadFromStorage(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw === null ? fallback : JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function saveToStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    showToast("Could not save to browser storage.");
  }
}

function currentMonthValue() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

function todayValue() {
  const now = new Date();
  return `${currentMonthValue()}-${String(now.getDate()).padStart(2, "0")}`;
}

const state = {
  expenses: loadFromStorage(STORAGE_KEYS.expenses, []),
  budget: Number(loadFromStorage(STORAGE_KEYS.budget, 0)) || 0,
  search: "",
  category: "all",
  sort: "newest",
  month: currentMonthValue(),
  view: "overview",
};

function persistExpenses() {
  saveToStorage(STORAGE_KEYS.expenses, state.expenses);
}

function persistBudget() {
  saveToStorage(STORAGE_KEYS.budget, state.budget);
}

/* --------------------------------------------------------------------------
   1. SELECT THE DOM ELEMENTS
   -------------------------------------------------------------------------- */
// Expense form + fields
const expenseForm = document.querySelector("#expense-form");
const expenseIdInput = document.querySelector("#expense-id");
const expenseTitleInput = document.querySelector("#expense-title");
const expenseAmountInput = document.querySelector("#expense-amount");
const expenseCategoryInput = document.querySelector("#expense-category");
const expenseDateInput = document.querySelector("#expense-date");
const expenseNotesInput = document.querySelector("#expense-notes");
const expenseModalTitle = document.querySelector("#expense-modal-title");
const saveExpenseButton = document.querySelector("#save-expense-button");

// Table
const expenseTableBody = document.querySelector("#expense-table-body");

// Dashboard stats
const totalSpentEl = document.querySelector("#total-spent");
const transactionCountEl = document.querySelector("#transaction-count");
const averageExpenseEl = document.querySelector("#average-expense");
const categoryChartEl = document.querySelector("#category-chart");

// Controls
const searchInput = document.querySelector("#search-input");
const categoryFilter = document.querySelector("#category-filter");
const sortFilter = document.querySelector("#sort-filter");
const monthFilter = document.querySelector("#month-filter");

// Dialogs + buttons
const expenseModal = document.querySelector("#expense-modal");
const budgetModal = document.querySelector("#budget-modal");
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

// Navigation + page sections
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

/* --------------------------------------------------------------------------
   HELPERS
   -------------------------------------------------------------------------- */
const numberFormat = new Intl.NumberFormat("en-KE", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

function formatMoney(value) {
  return `KES ${numberFormat.format(value)}`;
}

function formatDate(isoDate) {
  // Parse as a local date to avoid timezone shifting.
  const [year, month, day] = isoDate.split("-").map(Number);
  return new Date(year, month - 1, day).toLocaleDateString("en-KE", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function generateId() {
  if (window.crypto && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `exp-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

/** Create an element safely. User text always goes through textContent. */
function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

let toastTimer;
function showToast(message) {
  toastEl.textContent = message;
  toastEl.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove("show"), 2600);
}

/* --------------------------------------------------------------------------
   DATA SELECTORS
   -------------------------------------------------------------------------- */
/** Expenses belonging to the selected month (drives the dashboard). */
function getMonthExpenses() {
  return state.expenses.filter((expense) =>
    expense.date.startsWith(state.month),
  );
}

/** Month expenses with search, category and sort applied (drives the table). */
function getVisibleExpenses() {
  const term = state.search.trim().toLowerCase();

  const filtered = getMonthExpenses().filter((expense) => {
    const matchesCategory =
      state.category === "all" || expense.category === state.category;
    const matchesSearch =
      !term ||
      expense.title.toLowerCase().includes(term) ||
      expense.category.toLowerCase().includes(term) ||
      (expense.notes || "").toLowerCase().includes(term);
    return matchesCategory && matchesSearch;
  });

  const sorters = {
    newest: (a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt,
    oldest: (a, b) => a.date.localeCompare(b.date) || a.createdAt - b.createdAt,
    highest: (a, b) => b.amount - a.amount,
    lowest: (a, b) => a.amount - b.amount,
  };

  return filtered.sort(sorters[state.sort] || sorters.newest);
}

/* --------------------------------------------------------------------------
   4. RENDER THE DOM
   -------------------------------------------------------------------------- */
function renderExpenses() {
  const expenses = getVisibleExpenses();
  expenseTableBody.replaceChildren();

  if (expenses.length === 0) {
    expenseTableBody.append(buildEmptyRow());
    return;
  }

  const fragment = document.createDocumentFragment();
  expenses.forEach((expense) => fragment.append(buildExpenseRow(expense)));
  expenseTableBody.append(fragment);
}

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
    message = "Add an expense or pick another month.";
  }

  const row = el("tr", "empty-row");
  const cell = el("td");
  cell.colSpan = 5;

  const empty = el("div", "empty-state");
  empty.append(el("span", "empty-icon", "＋"));
  empty.append(el("strong", "", heading));
  empty.append(el("span", "", message));

  cell.append(empty);
  row.append(cell);
  return row;
}

function buildExpenseRow(expense) {
  const row = el("tr");
  row.dataset.id = expense.id;

  // Transaction (title + optional note)
  const titleCell = el("td", "transaction-cell");
  titleCell.append(el("strong", "transaction-title", expense.title));
  if (expense.notes) {
    titleCell.append(el("span", "transaction-note", expense.notes));
  }

  // Category
  const categoryCell = el("td");
  categoryCell.append(
    el(
      "span",
      `category-pill category-${expense.category.toLowerCase()}`,
      expense.category,
    ),
  );

  // Date
  const dateCell = el("td", "date-cell", formatDate(expense.date));

  // Amount
  const amountCell = el("td", "amount-cell", formatMoney(expense.amount));

  // Actions
  const actionsCell = el("td", "actions-cell");
  const editButton = el("button", "table-action", "Edit");
  editButton.type = "button";
  editButton.dataset.action = "edit";
  editButton.dataset.id = expense.id;
  editButton.setAttribute("aria-label", `Edit ${expense.title}`);

  const deleteButton = el(
    "button",
    "table-action table-action-danger",
    "Delete",
  );
  deleteButton.type = "button";
  deleteButton.dataset.action = "delete";
  deleteButton.dataset.id = expense.id;
  deleteButton.setAttribute("aria-label", `Delete ${expense.title}`);

  actionsCell.append(editButton, deleteButton);
  row.append(titleCell, categoryCell, dateCell, amountCell, actionsCell);
  return row;
}

function renderStats() {
  const monthExpenses = getMonthExpenses();
  const total = monthExpenses.reduce((sum, e) => sum + e.amount, 0);
  const count = monthExpenses.length;
  const average = count ? total / count : 0;

  totalSpentEl.textContent = formatMoney(total);
  transactionCountEl.textContent = String(count);
  averageExpenseEl.textContent = formatMoney(average);
}

function renderCategoryChart() {
  const monthExpenses = getMonthExpenses();
  categoryChartEl.replaceChildren();

  if (monthExpenses.length === 0) {
    categoryChartEl.append(
      el(
        "div",
        "empty-state compact-empty",
        "Category breakdown will appear here.",
      ),
    );
    return;
  }

  const totals = {};
  monthExpenses.forEach((e) => {
    totals[e.category] = (totals[e.category] || 0) + e.amount;
  });

  const grandTotal = Object.values(totals).reduce((a, b) => a + b, 0);
  const sorted = Object.entries(totals).sort((a, b) => b[1] - a[1]);

  sorted.forEach(([category, amount]) => {
    const percent = grandTotal ? (amount / grandTotal) * 100 : 0;

    const row = el("div", "category-row");

    const meta = el("div", "category-meta");
    meta.append(el("span", "category-name", category));
    meta.append(
      el(
        "span",
        "category-value",
        `${formatMoney(amount)} · ${Math.round(percent)}%`,
      ),
    );

    const track = el("div", "category-bar-track");
    const fill = el("div", "category-bar-fill");
    fill.style.width = `${percent}%`;
    track.append(fill);

    row.append(meta, track);
    categoryChartEl.append(row);
  });
}

function renderBudget() {
  const spent = getMonthExpenses().reduce((sum, e) => sum + e.amount, 0);

  if (state.budget <= 0) {
    budgetAmountEl.textContent = formatMoney(0);
    budgetAmountEl.classList.remove("over-budget");
    budgetProgressEl.style.width = "0%";
    budgetUsedEl.textContent = `${formatMoney(spent)} spent`;
    budgetPercentEl.textContent = "No budget set";
    return;
  }

  const remaining = state.budget - spent;
  const percent = (spent / state.budget) * 100;

  budgetAmountEl.textContent = formatMoney(remaining);
  budgetAmountEl.classList.toggle("over-budget", remaining < 0);
  budgetProgressEl.style.width = `${Math.min(percent, 100)}%`;
  budgetProgressEl.classList.toggle("over-budget", percent > 100);
  budgetUsedEl.textContent = `${formatMoney(spent)} spent of ${formatMoney(state.budget)}`;
  budgetPercentEl.textContent = `${Math.round(percent)}%`;
}

function renderView() {
  Object.entries(sections).forEach(([name, section]) => {
    section.classList.toggle("hidden", name !== state.view);
  });

  navLinks.forEach((link) => {
    const isActive = link.dataset.view === state.view;
    link.classList.toggle("active", isActive);
    if (isActive) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  });

  pageTitleEl.textContent = VIEW_TITLES[state.view];
}

/** Re-render the whole interface. Call this whenever state changes. */
function render() {
  renderStats();
  renderCategoryChart();
  renderBudget();
  renderExpenses();
  renderView();
}

/* --------------------------------------------------------------------------
   MODAL HELPERS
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
   5. CONNECT THE EVENT LISTENERS
   -------------------------------------------------------------------------- */

// --- Expense form: create or edit -----------------------------------------
expenseForm.addEventListener("submit", (event) => {
  event.preventDefault();

  const title = expenseTitleInput.value.trim();
  const amount = parseFloat(expenseAmountInput.value);
  const category = expenseCategoryInput.value;
  const date = expenseDateInput.value;
  const notes = expenseNotesInput.value.trim();
  const editingId = expenseIdInput.value;

  if (!title || !Number.isFinite(amount) || amount <= 0 || !date) {
    showToast("Please fill in a description, a valid amount and a date.");
    return;
  }
  if (!CATEGORIES.includes(category)) {
    showToast("Please choose a category.");
    return;
  }

  if (editingId) {
    const expense = state.expenses.find((e) => e.id === editingId);
    if (expense) {
      Object.assign(expense, { title, amount, category, date, notes });
    }
    showToast("Expense updated.");
  } else {
    state.expenses.push({
      id: generateId(),
      title,
      amount,
      category,
      date,
      notes,
      createdAt: Date.now(),
    });
    showToast("Expense added.");
  }

  // If the saved expense is in another month, jump to that month so it's visible.
  const savedMonth = date.slice(0, 7);
  if (savedMonth !== state.month) {
    state.month = savedMonth;
    monthFilter.value = savedMonth;
  }

  persistExpenses();
  resetExpenseForm();
  expenseModal.close();
  render();
});

// --- Open / close dialogs ---------------------------------------------------
openExpenseModalButton.addEventListener("click", () => openExpenseModal());

closeModalButtons.forEach((button) => {
  button.addEventListener("click", () => {
    button.closest("dialog").close();
  });
});

// Clicking the dark backdrop (outside the card) closes the dialog too.
[expenseModal, budgetModal].forEach((dialog) => {
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) dialog.close();
  });
});

// Clean up the form whenever the expense dialog closes (button, Esc, backdrop).
expenseModal.addEventListener("close", resetExpenseForm);

// --- Table: Edit / Delete via event delegation -----------------------------
expenseTableBody.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-action]");
  if (!button) return;

  const { action, id } = button.dataset;
  const expense = state.expenses.find((e) => e.id === id);
  if (!expense) return;

  if (action === "edit") {
    openExpenseModal(expense);
  } else if (action === "delete") {
    const confirmed = window.confirm(`Delete "${expense.title}"?`);
    if (!confirmed) return;
    state.expenses = state.expenses.filter((e) => e.id !== id);
    persistExpenses();
    render();
    showToast("Expense deleted.");
  }
});

// --- Search / filter / sort / month ----------------------------------------
searchInput.addEventListener("input", () => {
  state.search = searchInput.value;
  render();
});

categoryFilter.addEventListener("change", () => {
  state.category = categoryFilter.value;
  render();
});

sortFilter.addEventListener("change", () => {
  state.sort = sortFilter.value;
  render();
});

monthFilter.addEventListener("change", () => {
  // Cleared input falls back to the current month.
  state.month = monthFilter.value || currentMonthValue();
  monthFilter.value = state.month;
  render();
});

// --- Budget -----------------------------------------------------------------
budgetForm.addEventListener("submit", (event) => {
  event.preventDefault();

  const value = parseFloat(budgetInput.value);
  if (!Number.isFinite(value) || value <= 0) {
    showToast("Enter a budget greater than zero.");
    return;
  }

  state.budget = value;
  persistBudget();
  budgetModal.close();
  render();
  showToast("Monthly budget saved.");
});

editBudgetButton.addEventListener("click", openBudgetModal);
budgetViewEditButton.addEventListener("click", openBudgetModal);

// --- Navigation -------------------------------------------------------------
function showView(view) {
  if (!sections[view]) return;
  state.view = view;
  renderView();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

viewTriggers.forEach((trigger) => {
  trigger.addEventListener("click", (event) => {
    event.preventDefault();
    const view = trigger.dataset.view;
    showView(view);
    history.replaceState(null, "", `#${view}`);
  });
});

// Support loading the page directly on #transactions or #budget.
window.addEventListener("hashchange", () => {
  const view = location.hash.replace("#", "");
  if (sections[view]) showView(view);
});

/* --------------------------------------------------------------------------
   INIT
   -------------------------------------------------------------------------- */
function init() {
  monthFilter.value = state.month;

  todayLabelEl.textContent = new Date()
    .toLocaleDateString("en-KE", {
      weekday: "short",
      day: "numeric",
      month: "short",
      year: "numeric",
    })
    .toUpperCase();

  const initialView = location.hash.replace("#", "");
  if (sections[initialView]) state.view = initialView;

  render();
}

init();
