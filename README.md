# Ledger

Ledger is a personal expense tracker with an overview dashboard, searchable
transactions, category summaries, and monthly budgets. It includes account
registration, sign-in, and sign-out.

## Run locally

Requirements: Node.js 18 or newer.

```sh
cd backend
npm install
npm start
```

Open [http://localhost:3000](http://localhost:3000). Create an account on the
sign-in screen. For development with automatic server restarts, run
`npm run dev` from `backend/`. Run the API tests with `npm test` from the same
directory.

## Accounts and data

Passwords are hashed with Node.js `scrypt`; the browser receives only a
seven-day, HTTP-only, same-site session cookie. Expenses and monthly budgets
are scoped to the signed-in account. The account, session, expense, and budget
repositories currently use in-memory storage so the project runs without
external services. Their contents reset whenever the server restarts.

To connect a database, replace the in-memory implementations in
`backend/src/services/` with database-backed repositories and configure the
database connection in the server environment. Keep the existing API
contracts and enforce the `userId` ownership condition in every database
query. No database credentials or provider are assumed by this starter.

## API

- `GET /api/health` — service health
- `POST /api/auth/register` — create an account (`name`, `email`, `password`)
- `POST /api/auth/login` — start a session (`email`, `password`)
- `GET /api/auth/me` — current account, or `{ "user": null }`
- `PATCH /api/auth/profile` — update name/email and optionally change password
- `POST /api/auth/logout` — end the current session
- `/api/expenses` — authenticated expense CRUD
- `/api/budgets/:month` — authenticated monthly budget read/write (`YYYY-MM`)
