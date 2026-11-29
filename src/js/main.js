/*
  LEDGER — JAVASCRIPT IMPLEMENTATION TASKS

  The HTML, CSS, form fields, buttons, navigation, table body, and modal
  elements are already provided. Your job is to make the application work.

  Use single quotes for strings. Keep the code modular where appropriate.
  Do not use a framework or an external library.

  Suggested implementation order:

  1. SELECT THE DOM ELEMENTS
     - Select the expense form and all its fields.
     - Select the expense table body.
     - Select the dashboard statistic elements.
     - Select the search, category, sort, and month controls.
     - Select both dialogs and their open/close buttons.
     - Select the budget form and budget display elements.
     - Select the navigation links and page sections.

  2. CREATE YOUR STATE
     - Create an expenses array.
     - Add at least five sample expense objects.
     - Decide how to represent the monthly budget.
     - Decide how to represent the currently selected month.
     - Keep the original expense data separate from filtered display data.
     - Load saved data from localStorage when the application starts.
     - Handle invalid or missing stored data safely.

  3. BUILD THE EXPENSE FUNCTIONS
     - Create a function that generates a unique ID.
     - Create a function that adds an expense.
     - Create a function that updates an existing expense by ID.
     - Create a function that deletes an expense by ID.
     - Create a function that returns expenses for a selected month.
     - Create a function that formats amounts as KES currency.
     - Validate title, amount, category, and date before saving.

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

  5. CONNECT THE EVENT LISTENERS
     - Add a submit listener to #expense-form.
     - Read the form values and create an expense object.
     - Decide whether the form is creating a new expense or editing one.
     - Reset the form after a successful save.
     - Open #expense-modal when #open-expense-modal is clicked.
     - Close dialogs when a [data-close-modal] button is clicked.
     - Add a click listener to the table body for Edit and Delete actions.
       Use event delegation and the expense ID stored on each row/button.
     - Listen for input on #search-input.
     - Listen for change on #category-filter and #sort-filter.
     - Listen for change on #month-filter.
     - Add a submit listener to #budget-form.
     - Open the budget dialog from #edit-budget-button and
       #budget-view-edit.
     - Add click listeners to navigation controls with [data-view].
     - Show the correct page section and update the active navigation link.
     - Show feedback through #toast when useful.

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
