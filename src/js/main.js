/* ==========================================================================
   Ledger — Expense Tracker
   src/js/main.js

   Complete application logic:
   - State and Local Storage
   - Expense CRUD and validation
   - Search, category, month and sort filters
   - Dashboard, category chart and budget rendering
   - Modals, navigation and event listeners
   ========================================================================== */

/* --------------------------------------------------------------------------
   1. CONSTANTS + STATE
   -------------------------------------------------------------------------- */

const STORAGE_KEYS = {
  expenses: "ledger.expenses",
  budget: "ledger.budget",
};

const LEGACY_STORAGE_KEYS = {
  expenses: "ledger-expenses",
  budget: "ledger-budget",
};

const CATEGORIES = [
  "Food",
  "Transport",
  "Housing",
  "Bills",
  "Shopping",
  "Health",
  "Work",
  "Other",
];

const VIEW_TITLES = {
  overview: "Overview",
  transactions: "Transactions",
  budget: "Budget",
};

const SAMPLE_EXPENSES = [
  {
    id: "sample-1",
    title: "Weekly groceries",
    amount: 2500,
    category: "Food",
    date: "2026-11-25",
    notes: "Shopping at the supermarket",
    createdAt: 1,
  },
  {
    id: "sample-2",
    title: "Bus fare",
    amount: 300,
    category: "Transport",
    date: "2026-11-26",
    notes: "Daily commute",
    createdAt: 2,
  },
  {
    id: "sample-3",
    title: "Electricity tokens",
    amount: 1500,
    category: "Bills",
    date: "2026-11-27",
    notes: "Monthly electricity",
    createdAt: 3,
  },
  {
    id: "sample-4",
    title: "Rent",
    amount: 12000,
    category: "Housing",
    date: "2026-11-28",
    notes: "Monthly rent payment",
    createdAt: 4,
  },
  {
    id: "sample-5",
    title: "Office supplies",
    amount: 800,
    category: "Work",
    date: "2026-11-29",
    notes: "Shop supplies",
    createdAt: 5,
  },
];

function currentMonthValue() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

function todayValue() {
  const now = new Date();
  return `${currentMonthValue()}-${String(now.getDate()).padStart(2, "0")}`;
}

function isValidDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const date = new Date(`${value}T00:00:00`);
  return (
    !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value
  );
}

function normalizeExpenses(value) {
  if (!Array.isArray(value)) return null;

  const validExpenses = [];

  for (const expense of value) {
    if (
      !expense ||
      typeof expense !== "object" ||
      typeof expense.title !== "string" ||
      !expense.title.trim() ||
      !Number.isFinite(Number(expense.amount)) ||
      Number(expense.amount) <= 0 ||
      !CATEGORIES.includes(expense.category) ||
      !isValidDate(expense.date)
    ) {
      continue;
    }

    validExpenses.push({
      id: String(expense.id || generateId()),
      title: expense.title.trim(),
      amount: Number(expense.amount),
      category: expense.category,
      date: expense.date,
      notes: typeof expense.notes === "string" ? expense.notes.trim() : "",
      createdAt: Number(expense.createdAt) || Date.now(),
    });
  }

  return validExpenses;
}

function readStoredValue(key, legacyKey) {
  try {
    let raw = localStorage.getItem(key);

    if (raw === null && legacyKey) {
      raw = localStorage.getItem(legacyKey);

      if (raw !== null) {
        localStorage.setItem(key, raw);
      }
    }

    return raw === null ? null : JSON.parse(raw);
  } catch (error) {
    console.error(`Could not read ${key} from storage:`, error);
    return null;
  }
}

function loadExpenses() {
  const stored = readStoredValue(
    STORAGE_KEYS.expenses,
    LEGACY_STORAGE_KEYS.expenses,
  );

  if (stored === null) {
    return [...SAMPLE_EXPENSES];
  }

  const normalized = normalizeExpenses(stored);

  if (normalized === null) {
    console.warn("Stored expenses were invalid. Starting with sample data.");
    return [...SAMPLE_EXPENSES];
  }

  return normalized;
}

function loadBudget() {
  const stored = readStoredValue(
    STORAGE_KEYS.budget,
    LEGACY_STORAGE_KEYS.budget,
  );

  if (typeof stored !== "number" || !Number.isFinite(stored) || stored < 0) {
    return 30000;
  }

  return stored;
}

const state = {
  expenses: loadExpenses(),
  budget: loadBudget(),
  search: "",
  category: "all",
  sort: "newest",
  month: currentMonthValue(),
  view: "overview",
};

function saveToStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    console.error(`Could not save ${key}:`, error);
    showToast("Could not save changes in this browser.");
  }
}

function persistExpenses() {
  saveToStorage(STORAGE_KEYS.expenses, state.expenses);
}

function persistBudget() {
  saveToStorage(STORAGE_KEYS.budget, state.budget);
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
const recentExpenseTableBody = document.querySelector(
  "#recent-expense-table-body",
);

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
const transactionsMonthFilter = document.querySelector(
  "#transactions-month-filter",
);
const budgetMonthFilter = document.querySelector("#budget-month-filter");
const transactionsTotalEl = document.querySelector("#transactions-total");
const transactionsCountEl = document.querySelector("#transactions-count");
const transactionsAverageEl = document.querySelector("#transactions-average");
const transactionsAddExpenseButton = document.querySelector(
  "#transactions-add-expense",
);
const budgetViewRemainingEl = document.querySelector("#budget-view-remaining");
const budgetViewLimitEl = document.querySelector("#budget-view-limit");
const budgetViewSpentEl = document.querySelector("#budget-view-spent");
const budgetViewPercentEl = document.querySelector("#budget-view-percent");
const budgetViewBalanceEl = document.querySelector("#budget-view-balance");
const budgetViewProgressEl = document.querySelector("#budget-view-progress");
const budgetViewUsedEl = document.querySelector("#budget-view-used");
const budgetViewPercentLabelEl = document.querySelector(
  "#budget-view-percent-label",
);
const budgetCategoryChartEl = document.querySelector("#budget-category-chart");

// Modals and modal controls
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

function generateId() {
  if (window.crypto && typeof window.crypto.randomUUID === "function") {
    return window.crypto.randomUUID();
  }

  return `exp-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

// All user-provided text is inserted through textContent, never innerHTML.
function createElement(tag, className = "", text = undefined) {
  const node = document.createElement(tag);

  if (className) node.className = className;
  if (text !== undefined) node.textContent = String(text);

  return node;
}

let toastTimer;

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

function addExpense(expenseData) {
  validateExpense(expenseData);

  const expense = {
    id: generateId(),
    title: expenseData.title.trim(),
    amount: Number(expenseData.amount),
    category: expenseData.category,
    date: expenseData.date,
    notes: expenseData.notes?.trim() || "",
    createdAt: Date.now(),
  };

  state.expenses.push(expense);
  persistExpenses();

  return expense;
}

function updateExpense(id, updatedData) {
  const index = state.expenses.findIndex(
    (expense) => expense.id === String(id),
  );

  if (index === -1) {
    throw new Error("The selected expense could not be found.");
  }

  const updatedExpense = {
    ...state.expenses[index],
    ...updatedData,
    id: state.expenses[index].id,
    title: updatedData.title?.trim() ?? state.expenses[index].title,
    amount: Number(updatedData.amount ?? state.expenses[index].amount),
    category: updatedData.category ?? state.expenses[index].category,
    date: updatedData.date ?? state.expenses[index].date,
    notes: updatedData.notes?.trim() ?? "",
  };

  validateExpense(updatedExpense);
  state.expenses[index] = updatedExpense;
  persistExpenses();

  return updatedExpense;
}

function deleteExpense(id) {
  const index = state.expenses.findIndex(
    (expense) => expense.id === String(id),
  );

  if (index === -1) {
    throw new Error("The selected expense could not be found.");
  }

  const [deletedExpense] = state.expenses.splice(index, 1);
  persistExpenses();

  return deletedExpense;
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
  cell.colSpan = 5;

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
  const row = createElement("tr");
  row.dataset.id = expense.id;

  const titleCell = createElement("td", "transaction-cell");
  titleCell.append(createElement("strong", "transaction-title", expense.title));

  if (expense.notes) {
    titleCell.append(createElement("span", "transaction-note", expense.notes));
  }

  const categoryCell = createElement("td");
  const categoryClass = expense.category
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, "");

  categoryCell.append(
    createElement(
      "span",
      `category-pill category-${categoryClass}`,
      expense.category,
    ),
  );

  const dateCell = createElement("td", "date-cell", formatDate(expense.date));
  const amountCell = createElement(
    "td",
    "amount-cell",
    formatMoney(expense.amount),
  );

  const actionsCell = createElement("td", "actions-cell");

  const editButton = createElement("button", "table-action", "Edit");
  editButton.type = "button";
  editButton.dataset.action = "edit";
  editButton.dataset.id = expense.id;
  editButton.setAttribute("aria-label", `Edit ${expense.title}`);

  const deleteButton = createElement(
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
      const cell = createElement(
        "td",
        "",
        "No recent transactions for this month.",
      );
      cell.colSpan = 4;
      row.append(cell);
      recentExpenseTableBody.append(row);
    } else {
      recent.forEach((expense) => {
        const row = createElement("tr");
        const title = createElement("td", "transaction-cell");
        title.append(
          createElement("strong", "transaction-title", expense.title),
        );
        const category = createElement("td", "", expense.category);
        const date = createElement("td", "date-cell", formatDate(expense.date));
        const amount = createElement(
          "td",
          "amount-cell",
          formatMoney(expense.amount),
        );
        row.append(title, category, date, amount);
        recentExpenseTableBody.append(row);
      });
    }
  }

  const monthExpenses = getMonthExpenses();
  const total = monthExpenses.reduce((sum, expense) => sum + expense.amount, 0);
  if (transactionsTotalEl) transactionsTotalEl.textContent = formatMoney(total);
  if (transactionsCountEl)
    transactionsCountEl.textContent = String(monthExpenses.length);
  if (transactionsAverageEl) {
    transactionsAverageEl.textContent = formatMoney(
      monthExpenses.length ? total / monthExpenses.length : 0,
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
  const monthExpenses = getMonthExpenses();
  categoryChartEl.replaceChildren();

  if (monthExpenses.length === 0) {
    categoryChartEl.append(
      createElement(
        "div",
        "empty-state compact-empty",
        "Category breakdown will appear here.",
      ),
    );
    return;
  }

  const totals = {};

  monthExpenses.forEach((expense) => {
    totals[expense.category] = (totals[expense.category] || 0) + expense.amount;
  });

  const grandTotal = Object.values(totals).reduce(
    (sum, amount) => sum + amount,
    0,
  );

  const sortedCategories = Object.entries(totals).sort((a, b) => b[1] - a[1]);

  sortedCategories.forEach(([category, amount]) => {
    const percentage = grandTotal > 0 ? (amount / grandTotal) * 100 : 0;

    const row = createElement("div", "category-row");
    const meta = createElement("div", "category-meta");

    meta.append(createElement("span", "category-name", category));
    meta.append(
      createElement(
        "span",
        "category-value",
        `${formatMoney(amount)} · ${Math.round(percentage)}%`,
      ),
    );

    const track = createElement("div", "category-bar-track");
    const fill = createElement("div", "category-bar-fill");
    fill.style.width = `${percentage}%`;

    track.append(fill);
    row.append(meta, track);
    categoryChartEl.append(row);
  });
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
    if (budgetViewRemainingEl)
      budgetViewRemainingEl.textContent = formatMoney(0);
    if (budgetViewLimitEl) budgetViewLimitEl.textContent = formatMoney(0);
    if (budgetViewSpentEl) budgetViewSpentEl.textContent = formatMoney(spent);
    if (budgetViewPercentEl) budgetViewPercentEl.textContent = "No budget set";
    if (budgetViewBalanceEl) budgetViewBalanceEl.textContent = formatMoney(0);
    if (budgetViewProgressEl) {
      budgetViewProgressEl.style.width = "0%";
      budgetViewProgressEl.classList.remove("over-budget");
    }
    if (budgetViewUsedEl)
      budgetViewUsedEl.textContent = `${formatMoney(spent)} spent`;
    if (budgetViewPercentLabelEl)
      budgetViewPercentLabelEl.textContent = "No budget set";
    if (budgetCategoryChartEl) {
      budgetCategoryChartEl.replaceChildren();
      budgetCategoryChartEl.append(
        createElement(
          "div",
          "empty-state compact-empty",
          "Set a budget to monitor your monthly spending.",
        ),
      );
    }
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
  if (budgetViewRemainingEl)
    budgetViewRemainingEl.textContent = formatMoney(remaining);
  if (budgetViewLimitEl)
    budgetViewLimitEl.textContent = formatMoney(state.budget);
  if (budgetViewSpentEl) budgetViewSpentEl.textContent = formatMoney(spent);
  if (budgetViewPercentEl)
    budgetViewPercentEl.textContent = `${Math.round(percentage)}% of budget used`;
  if (budgetViewBalanceEl)
    budgetViewBalanceEl.textContent = formatMoney(remaining);
  if (budgetViewProgressEl) {
    budgetViewProgressEl.style.width = `${Math.min(percentage, 100)}%`;
    budgetViewProgressEl.classList.toggle("over-budget", percentage > 100);
  }
  if (budgetViewUsedEl) {
    budgetViewUsedEl.textContent = `${formatMoney(spent)} spent of ${formatMoney(state.budget)}`;
  }
  if (budgetViewPercentLabelEl)
    budgetViewPercentLabelEl.textContent = `${Math.round(percentage)}%`;
  if (budgetCategoryChartEl) {
    budgetCategoryChartEl.replaceChildren();
    const totals = {};
    getMonthExpenses().forEach((expense) => {
      totals[expense.category] =
        (totals[expense.category] || 0) + expense.amount;
    });
    const totalByCategory = Object.values(totals).reduce(
      (sum, amount) => sum + amount,
      0,
    );
    if (!totalByCategory) {
      budgetCategoryChartEl.append(
        createElement(
          "div",
          "empty-state compact-empty",
          "No spending recorded for this month.",
        ),
      );
    } else {
      Object.entries(totals)
        .sort((a, b) => b[1] - a[1])
        .forEach(([category, amount]) => {
          const row = createElement("div", "category-row");
          const meta = createElement("div", "category-meta");
          meta.append(
            createElement("span", "category-name", category),
            createElement(
              "span",
              "category-value",
              `${formatMoney(amount)} · ${Math.round((amount / totalByCategory) * 100)}%`,
            ),
          );
          const track = createElement("div", "category-bar-track");
          const fill = createElement("div", "category-bar-fill");
          fill.style.width = `${(amount / totalByCategory) * 100}%`;
          track.append(fill);
          row.append(meta, track);
          budgetCategoryChartEl.append(row);
        });
    }
  }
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
expenseForm.addEventListener("submit", (event) => {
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
      updateExpense(editingId, expenseData);
      showToast("Expense updated.");
    } else {
      addExpense(expenseData);
      showToast("Expense added.");
    }

    // Switch to the month containing the saved expense.
    state.month = expenseData.date.slice(0, 7);
    monthFilter.value = state.month;
    if (transactionsMonthFilter) transactionsMonthFilter.value = state.month;
    if (budgetMonthFilter) budgetMonthFilter.value = state.month;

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
[expenseModal, budgetModal].forEach((dialog) => {
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) dialog.close();
  });
});

// Reset form after the expense dialog closes, including Escape.
expenseModal.addEventListener("close", resetExpenseForm);

// Handle Edit and Delete through event delegation.
expenseTableBody.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-action]");
  if (!button) return;

  const { action, id } = button.dataset;
  const expense = state.expenses.find((item) => item.id === String(id));

  if (!expense) {
    showToast("Expense not found.");
    return;
  }

  if (action === "edit") {
    openExpenseModal(expense);
    return;
  }

  if (action === "delete") {
    const confirmed = window.confirm(`Delete "${expense.title}"?`);
    if (!confirmed) return;

    try {
      deleteExpense(id);
      render();
      showToast("Expense deleted.");
    } catch (error) {
      showToast(error.message);
    }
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
function changeSelectedMonth(value) {
  state.month = value || currentMonthValue();
  monthFilter.value = state.month;
  if (transactionsMonthFilter) transactionsMonthFilter.value = state.month;
  if (budgetMonthFilter) budgetMonthFilter.value = state.month;
  render();
}

monthFilter.addEventListener("change", () =>
  changeSelectedMonth(monthFilter.value),
);
if (transactionsMonthFilter) {
  transactionsMonthFilter.addEventListener("change", () =>
    changeSelectedMonth(transactionsMonthFilter.value),
  );
}
if (budgetMonthFilter) {
  budgetMonthFilter.addEventListener("change", () =>
    changeSelectedMonth(budgetMonthFilter.value),
  );
}
if (transactionsAddExpenseButton) {
  transactionsAddExpenseButton.addEventListener("click", () =>
    openExpenseModal(),
  );
}

// Save monthly budget.
budgetForm.addEventListener("submit", (event) => {
  event.preventDefault();

  const value = Number(budgetInput.value);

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

function init() {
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

  render();
}

init();
