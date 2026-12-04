const http = require("http");

// Temporary expense storage
let expenses = [
  {
    id: 1,
    name: "Internet",
    amount: 2500,
    category: "Utilities",
  },
  {
    id: 2,
    name: "Transport",
    amount: 1500,
    category: "Transport",
  },
];

let nextId = 3;

// Read incoming JSON data
function readBody(req) {
  return new Promise((resolve, reject) => {
    let body = "";

    req.on("data", (chunk) => {
      body += chunk;
    });

    req.on("end", () => {
      try {
        resolve(JSON.parse(body));
      } catch (error) {
        reject(new Error("Invalid JSON data"));
      }
    });

    req.on("error", reject);
  });
}

// Send JSON responses
function sendResponse(res, statusCode, data) {
  res.statusCode = statusCode;
  res.setHeader("Content-Type", "application/json");
  res.end(JSON.stringify(data));
}

// Validate expense information
function validateExpense(data) {
  return (
    typeof data.name === "string" &&
    data.name.trim() !== "" &&
    typeof data.amount === "number" &&
    Number.isFinite(data.amount) &&
    data.amount >= 0 &&
    typeof data.category === "string" &&
    data.category.trim() !== ""
  );
}

// Create server
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, "http://localhost:3000");
  const pathname = url.pathname;

  console.log(req.method, pathname);

  try {
    // GET: Retrieve all expenses
    if (req.method === "GET" && pathname === "/expenses") {
      return sendResponse(res, 200, {
        message: "Expenses retrieved successfully",
        expenses,
      });
    }

    // Identify an individual expense route
    const expenseRoute = pathname.match(/^\/expenses\/(\d+)$/);

    if (expenseRoute) {
      const id = Number(expenseRoute[1]);

      const expenseIndex = expenses.findIndex((expense) => expense.id === id);

      const expense = expenses[expenseIndex];

      // GET: Retrieve one expense
      if (req.method === "GET") {
        if (!expense) {
          return sendResponse(res, 404, {
            message: "Expense not found",
          });
        }

        return sendResponse(res, 200, {
          message: "Expense retrieved successfully",
          expense,
        });
      }

      // PUT: Replace an entire expense
      if (req.method === "PUT") {
        if (!expense) {
          return sendResponse(res, 404, {
            message: "Expense not found",
          });
        }

        const data = await readBody(req);

        if (!validateExpense(data)) {
          return sendResponse(res, 400, {
            message: "Name, amount and category are required",
          });
        }

        const updatedExpense = {
          id,
          name: data.name.trim(),
          amount: data.amount,
          category: data.category.trim(),
        };

        expenses[expenseIndex] = updatedExpense;

        return sendResponse(res, 200, {
          message: "Expense replaced successfully",
          expense: updatedExpense,
        });
      }

      // PATCH: Update selected expense fields
      if (req.method === "PATCH") {
        if (!expense) {
          return sendResponse(res, 404, {
            message: "Expense not found",
          });
        }

        const data = await readBody(req);

        const allowedFields = ["name", "amount", "category"];

        const invalidField = Object.keys(data).some(
          (field) => !allowedFields.includes(field),
        );

        if (
          invalidField ||
          Object.keys(data).length === 0 ||
          (data.name !== undefined &&
            (typeof data.name !== "string" || data.name.trim() === "")) ||
          (data.amount !== undefined &&
            (typeof data.amount !== "number" ||
              !Number.isFinite(data.amount) ||
              data.amount < 0)) ||
          (data.category !== undefined &&
            (typeof data.category !== "string" || data.category.trim() === ""))
        ) {
          return sendResponse(res, 400, {
            message: "Invalid expense update",
          });
        }

        const updatedExpense = {
          ...expense,
          ...data,
        };

        if (data.name !== undefined) {
          updatedExpense.name = data.name.trim();
        }

        if (data.category !== undefined) {
          updatedExpense.category = data.category.trim();
        }

        expenses[expenseIndex] = updatedExpense;

        return sendResponse(res, 200, {
          message: "Expense updated successfully",
          expense: updatedExpense,
        });
      }

      // DELETE: Remove an expense
      if (req.method === "DELETE") {
        if (!expense) {
          return sendResponse(res, 404, {
            message: "Expense not found",
          });
        }

        expenses.splice(expenseIndex, 1);

        return sendResponse(res, 200, {
          message: "Expense deleted successfully",
        });
      }
    }

    // POST: Create a new expense
    if (req.method === "POST" && pathname === "/expenses") {
      const data = await readBody(req);

      if (!validateExpense(data)) {
        return sendResponse(res, 400, {
          message: "Name, amount and category are required",
        });
      }

      const newExpense = {
        id: nextId++,
        name: data.name.trim(),
        amount: data.amount,
        category: data.category.trim(),
      };

      expenses.push(newExpense);

      return sendResponse(res, 201, {
        message: "Expense created successfully",
        expense: newExpense,
      });
    }

    // Unknown routes or unsupported methods
    return sendResponse(res, 404, {
      message: "Route not found",
    });
  } catch (error) {
    return sendResponse(res, 400, {
      message: error.message,
    });
  }
});

// Start server
server.listen(3000, () => {
  console.log("Ledger API running at http://localhost:3000");
});
