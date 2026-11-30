/* ==========================================================================
   Ledger — Expense Tracker
   src/js/main.js

   Complete application logic:
   - State and Local Storage
   - Expense CRUD and validation
   - Search, category, month and sort filters
   - Dashboard, spending line graph, budget pie chart and budget rendering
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

const SAMPLE_EXPENSES = [];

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

  // Compare the parts rather than toISOString(), which converts to UTC and
  // makes every date look invalid in time zones ahead of UTC (e.g. Kenya).
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(year, month - 1, day);

  return (
    date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day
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
const transactionDetailModal = document.querySelector(
  "#transaction-detail-modal",
);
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
  const amountCell = createElement(
    "td",
    "amount-cell",
    formatMoney(expense.amount),
  );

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
      const cell = createElement(
        "td",
        "",
        "No recent transactions for this month.",
      );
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
        title.append(
          createElement("strong", "transaction-title", expense.title),
        );
        const date = createElement("td", "date-cell", formatDate(expense.date));
        const amount = createElement(
          "td",
          "amount-cell",
          formatMoney(expense.amount),
        );
        row.append(title, date, amount);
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

/* Category colours, shared by the legend and the pie chart. */
const CATEGORY_COLORS = {
  Food: "#2563eb",
  Transport: "#06b6d4",
  Housing: "#f95738",
  Bills: "#f59e0b",
  Shopping: "#8b5cf6",
  Health: "#16a34a",
  Work: "#ec4899",
  Other: "#64748b",
};

const SVG_NS = "http://www.w3.org/2000/svg";

function svgEl(tag, attrs = {}) {
  const node = document.createElementNS(SVG_NS, tag);
  Object.entries(attrs).forEach(([name, value]) =>
    node.setAttribute(name, String(value)),
  );
  return node;
}

function getCategoryTotals() {
  const totals = {};

  getMonthExpenses().forEach((expense) => {
    totals[expense.category] = (totals[expense.category] || 0) + expense.amount;
  });

  const total = Object.values(totals).reduce((sum, amount) => sum + amount, 0);
  const sorted = Object.entries(totals).sort((a, b) => b[1] - a[1]);

  return { totals, total, sorted };
}

function buildCategoryLegend(sorted, total) {
  const legend = createElement("div", "pie-legend");

  sorted.forEach(([category, amount]) => {
    const item = createElement("div", "legend-item");
    item.dataset.category = category;

    const dot = createElement("span", "legend-dot");
    dot.style.background = CATEGORY_COLORS[category] || "#64748b";

    item.append(
      dot,
      createElement("span", "legend-name", category),
      createElement(
        "span",
        "legend-percent",
        `${formatMoney(amount)} · ${Math.round((amount / total) * 100)}%`,
      ),
    );

    legend.append(item);
  });

  return legend;
}

function formatCompact(value) {
  if (value >= 1000) {
    return `${Number((value / 1000).toFixed(1))}k`;
  }
  return String(Math.round(value));
}

// Rounds a raw step up to a tidy number (1, 2, 2.5, 5, 10 × a power of ten).
function niceStep(raw) {
  const magnitude = Math.pow(10, Math.floor(Math.log10(raw)));
  const fraction = raw / magnitude;
  const nice = [1, 2, 2.5, 5, 10].find((n) => fraction <= n);
  return nice * magnitude;
}

// Smooth curve that never overshoots (monotone cubic interpolation).
function smoothPath(points) {
  const n = points.length;
  if (n === 1) return `M${points[0].x},${points[0].y}`;

  const dx = [];
  const slope = [];

  for (let i = 0; i < n - 1; i++) {
    dx[i] = points[i + 1].x - points[i].x;
    slope[i] = (points[i + 1].y - points[i].y) / dx[i];
  }

  const tangent = new Array(n);
  tangent[0] = slope[0];
  tangent[n - 1] = slope[n - 2];

  for (let i = 1; i < n - 1; i++) {
    tangent[i] =
      slope[i - 1] * slope[i] <= 0 ? 0 : (slope[i - 1] + slope[i]) / 2;
  }

  for (let i = 0; i < n - 1; i++) {
    if (slope[i] === 0) {
      tangent[i] = 0;
      tangent[i + 1] = 0;
      continue;
    }

    const a = tangent[i] / slope[i];
    const b = tangent[i + 1] / slope[i];
    const h = a * a + b * b;

    if (h > 9) {
      const tau = 3 / Math.sqrt(h);
      tangent[i] = tau * a * slope[i];
      tangent[i + 1] = tau * b * slope[i];
    }
  }

  let path = `M${points[0].x},${points[0].y}`;

  for (let i = 0; i < n - 1; i++) {
    const third = dx[i] / 3;
    path +=
      ` C${points[i].x + third},${points[i].y + tangent[i] * third}` +
      ` ${points[i + 1].x - third},${points[i + 1].y - tangent[i + 1] * third}` +
      ` ${points[i + 1].x},${points[i + 1].y}`;
  }

  return path;
}

/* Overview: line graph of spending building up through the month. */
function renderCategoryChart() {
  const monthExpenses = getMonthExpenses();
  categoryChartEl.replaceChildren();

  if (monthExpenses.length === 0) {
    categoryChartEl.append(
      createElement(
        "div",
        "empty-state compact-empty",
        "Your spending trend will appear here.",
      ),
    );
    return;
  }

  const { total, sorted } = getCategoryTotals();

  // One point per day, with a running total.
  const [year, month] = state.month.split("-").map(Number);
  const daysInMonth = new Date(year, month, 0).getDate();
  const dayOf = (expense) => Number(expense.date.slice(8, 10));
  const daily = new Array(daysInMonth + 1).fill(0);
  monthExpenses.forEach((expense) => {
    daily[dayOf(expense)] += expense.amount;
  });

  const latestExpenseDay = Math.max(...monthExpenses.map(dayOf));
  const reachedDay =
    state.month === currentMonthValue() ? new Date().getDate() : daysInMonth;
  const lastDay = Math.min(daysInMonth, Math.max(reachedDay, latestExpenseDay));

  const days = [];
  let running = 0;
  for (let day = 1; day <= lastDay; day++) {
    running += daily[day];
    days.push({ day, spent: daily[day], cumulative: running });
  }

  // Chart geometry.
  const W = 600;
  const H = 250;
  const M = { top: 16, right: 18, bottom: 30, left: 46 };
  const plotW = W - M.left - M.right;
  const plotH = H - M.top - M.bottom;
  const xMax = Math.max(lastDay, 2);
  const step = niceStep(total / 4);
  const yMax = step * 4;
  const xAt = (day) => M.left + ((day - 1) / (xMax - 1)) * plotW;
  const yAt = (value) => M.top + plotH - (value / yMax) * plotH;
  const baseY = yAt(0);

  const svg = svgEl("svg", {
    class: "trend-svg",
    viewBox: `0 0 ${W} ${H}`,
    role: "img",
    "aria-label": `Spending through the month, ${formatMoney(total)} in total`,
  });

  const defs = svgEl("defs");
  const gradient = svgEl("linearGradient", {
    id: "trend-fill",
    x1: 0,
    y1: 0,
    x2: 0,
    y2: 1,
  });
  gradient.append(
    svgEl("stop", {
      offset: "0%",
      style: "stop-color: var(--accent-blue); stop-opacity: 0.28",
    }),
    svgEl("stop", {
      offset: "100%",
      style: "stop-color: var(--accent-blue); stop-opacity: 0",
    }),
  );
  defs.append(gradient);
  svg.append(defs);

  // Horizontal grid + amount labels.
  for (let i = 0; i <= 4; i++) {
    const value = step * i;
    const y = yAt(value);
    svg.append(
      svgEl("line", {
        class: i === 0 ? "trend-grid trend-baseline" : "trend-grid",
        x1: M.left,
        x2: W - M.right,
        y1: y,
        y2: y,
      }),
    );
    const label = svgEl("text", {
      class: "trend-axis",
      x: M.left - 10,
      y: y + 4,
      "text-anchor": "end",
    });
    label.textContent = formatCompact(value);
    svg.append(label);
  }

  // Day labels along the bottom.
  const interval = Math.max(1, Math.ceil(lastDay / 7));
  const ticks = [];
  for (let day = 1; day <= lastDay; day += interval) ticks.push(day);
  if (lastDay - ticks[ticks.length - 1] >= interval * 0.6) ticks.push(lastDay);

  ticks.forEach((day) => {
    const label = svgEl("text", {
      class: "trend-axis",
      x: xAt(day),
      y: H - 8,
      "text-anchor": "middle",
    });
    label.textContent = String(day);
    svg.append(label);
  });

  // The line, the soft area under it and the dots.
  const points = days.map((d) => ({ x: xAt(d.day), y: yAt(d.cumulative) }));
  const linePath = smoothPath(points);

  if (points.length > 1) {
    const last = points[points.length - 1];
    svg.append(
      svgEl("path", {
        class: "trend-area",
        d: `${linePath} L${last.x},${baseY} L${points[0].x},${baseY} Z`,
        fill: "url(#trend-fill)",
      }),
    );
  }

  svg.append(
    svgEl("path", { class: "trend-line", d: linePath, pathLength: 1 }),
  );

  days.forEach((d, index) => {
    if (d.spent <= 0) return;
    const dot = svgEl("circle", {
      class: "trend-dot",
      cx: points[index].x,
      cy: points[index].y,
      r: 4,
    });
    dot.style.animationDelay = `${0.35 + (index / days.length) * 0.75}s`;
    svg.append(dot);
  });

  // Hover / touch cursor.
  const cursor = svgEl("g", { class: "trend-cursor" });
  cursor.append(
    svgEl("line", { class: "trend-guide", x1: 0, x2: 0, y1: M.top, y2: baseY }),
  );
  const focus = svgEl("circle", { class: "trend-focus", cx: 0, cy: 0, r: 5.5 });
  svg.append(cursor, focus);

  const hitArea = svgEl("rect", {
    class: "trend-hit",
    x: M.left,
    y: M.top,
    width: plotW,
    height: plotH,
    fill: "transparent",
  });
  svg.append(hitArea);

  const wrap = createElement("div", "trend-wrap");
  const tooltip = createElement("div", "trend-tooltip");
  wrap.append(svg, tooltip);

  function showDay(clientX) {
    const rect = svg.getBoundingClientRect();
    const px = (clientX - rect.left) * (W / rect.width);
    const ratio = Math.min(1, Math.max(0, (px - M.left) / plotW));
    const day = Math.min(lastDay, Math.round(ratio * (xMax - 1)) + 1);
    const point = days[day - 1];
    const x = xAt(day);
    const y = yAt(point.cumulative);

    // On first contact, jump straight to the day instead of sliding in from the corner.
    const firstContact = !wrap.classList.contains("is-hovering");
    const movers = [cursor, focus, tooltip];
    if (firstContact)
      movers.forEach((node) => (node.style.transition = "none"));

    cursor.style.transform = `translate(${x}px, 0px)`;
    focus.style.transform = `translate(${x}px, ${y}px)`;

    const dateLabel = formatDate(
      `${state.month}-${String(day).padStart(2, "0")}`,
    );
    tooltip.replaceChildren(
      createElement("strong", "", dateLabel),
      createElement("span", "", `That day: ${formatMoney(point.spent)}`),
      createElement(
        "span",
        "",
        `Total so far: ${formatMoney(point.cumulative)}`,
      ),
    );
    tooltip.style.left = `${Math.min(82, Math.max(18, (x / W) * 100))}%`;
    tooltip.style.top = `${(y / H) * 100}%`;
    if (firstContact) {
      void svg.getBoundingClientRect(); // flush the instant move
      movers.forEach((node) => (node.style.transition = ""));
    }
    wrap.classList.add("is-hovering");
  }

  hitArea.addEventListener("pointermove", (event) => showDay(event.clientX));
  hitArea.addEventListener("pointerdown", (event) => showDay(event.clientX));
  hitArea.addEventListener("pointerleave", () =>
    wrap.classList.remove("is-hovering"),
  );

  categoryChartEl.append(wrap, buildCategoryLegend(sorted, total));
}

/* Budget: pie chart. The slices are kept between renders so they glide to
   their new sizes instead of jumping. */
let pieData = { totals: {}, total: 0 };

function setPieActive(category) {
  const chart = budgetCategoryChartEl;
  if (!chart) return;

  chart.classList.toggle("has-active", Boolean(category));
  chart.querySelectorAll(".pie-slice, .legend-item").forEach((node) => {
    node.classList.toggle("is-active", node.dataset.category === category);
  });

  const label = chart.querySelector(".pie-readout-label");
  const value = chart.querySelector(".pie-readout-value");
  if (!label || !value) return;

  if (category && pieData.totals[category]) {
    const amount = pieData.totals[category];
    label.textContent = category;
    value.textContent = `${formatMoney(amount)} · ${Math.round((amount / pieData.total) * 100)}%`;
  } else {
    label.textContent = "Total spent";
    value.textContent = formatMoney(pieData.total);
  }
}

function buildPie() {
  const wrapper = createElement("div", "pie-chart");
  const svg = svgEl("svg", {
    class: "pie-svg",
    viewBox: "0 0 200 200",
    role: "img",
  });

  CATEGORIES.forEach((category) => {
    const slice = svgEl("circle", {
      class: "pie-slice",
      cx: 100,
      cy: 100,
      r: 50,
      fill: "none",
      stroke: CATEGORY_COLORS[category],
      "stroke-width": 100,
      pathLength: 100,
      transform: "rotate(-90 100 100)",
    });
    slice.dataset.category = category;
    slice.style.strokeDasharray = "0 100";
    slice.style.strokeDashoffset = "0";
    slice.addEventListener("pointerenter", () => setPieActive(category));
    slice.addEventListener("pointerleave", () => setPieActive(null));
    svg.append(slice);
  });

  wrapper.append(svg);
  return wrapper;
}

function renderBudgetChart() {
  if (!budgetCategoryChartEl) return;

  const { totals, total, sorted } = getCategoryTotals();

  if (!total) {
    budgetCategoryChartEl.classList.remove("has-active");
    budgetCategoryChartEl.replaceChildren(
      createElement(
        "div",
        "empty-state compact-empty",
        "No spending recorded for this month.",
      ),
    );
    return;
  }

  pieData = { totals, total };

  let pie = budgetCategoryChartEl.querySelector(".pie-chart");
  const isNew = !pie;

  if (isNew) {
    budgetCategoryChartEl.replaceChildren();
    pie = buildPie();
    budgetCategoryChartEl.append(pie);
  }

  // Readout and legend are cheap, so they are rebuilt each time.
  budgetCategoryChartEl
    .querySelectorAll(".pie-readout, .pie-legend")
    .forEach((node) => node.remove());

  const readout = createElement("div", "pie-readout");
  readout.append(
    createElement("span", "pie-readout-label", "Total spent"),
    createElement("strong", "pie-readout-value", formatMoney(total)),
  );

  const legend = buildCategoryLegend(sorted, total);
  legend.querySelectorAll(".legend-item").forEach((item) => {
    item.addEventListener("pointerenter", () =>
      setPieActive(item.dataset.category),
    );
    item.addEventListener("pointerleave", () => setPieActive(null));
  });

  budgetCategoryChartEl.append(readout, legend);
  budgetCategoryChartEl.classList.remove("has-active");

  pie
    .querySelector("svg")
    .setAttribute(
      "aria-label",
      `Spending by category, ${formatMoney(total)} in total`,
    );

  const applySlices = () => {
    let start = 0;

    pie.querySelectorAll(".pie-slice").forEach((slice) => {
      const amount = totals[slice.dataset.category] || 0;
      const percent = (amount / total) * 100;

      if (percent <= 0) {
        slice.style.strokeDasharray = "0 100";
        return;
      }

      // A hairline gap between slices, except when one slice is everything.
      const gap = percent < 99.9 ? Math.min(0.5, percent / 2) : 0;
      const length = percent - gap;

      slice.style.strokeDasharray = `${length} ${100 - length}`;
      slice.style.strokeDashoffset = String(-(start + gap / 2));
      start += percent;
    });
  };

  if (isNew) {
    // Let the empty pie paint first so the slices animate open.
    requestAnimationFrame(() => requestAnimationFrame(applySlices));
  } else {
    applySlices();
  }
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
  renderBudgetChart();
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
[expenseModal, budgetModal, transactionDetailModal].forEach((dialog) => {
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
  recentExpenseTableBody.addEventListener(
    "keydown",
    handleTransactionRowKeydown,
  );
}

// Actions are available from the transaction detail card.
detailEditButton.addEventListener("click", () => {
  const expense = state.expenses.find(
    (item) => item.id === activeDetailExpenseId,
  );
  if (!expense) return;
  transactionDetailModal.close();
  openExpenseModal(expense);
});

detailDeleteButton.addEventListener("click", () => {
  const expense = state.expenses.find(
    (item) => item.id === activeDetailExpenseId,
  );
  if (!expense) return;

  const confirmed = window.confirm(`Delete "${expense.title}"?`);
  if (!confirmed) return;

  try {
    deleteExpense(expense.id);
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
