# Finance Tracker

Personal finance tracker: expenses, income and savings, monthly budgets, recurring expenses, filters, charts and CSV export.

| Layer | Stack |
|-------|-------|
| Backend | Java 17+, Spring Boot 3.5, Spring Security (JWT), Spring Data JPA, MySQL |
| Frontend | React 18, Vite 5, React Router, Chart.js |

```
backend/    Spring Boot REST API (port 8080)
frontend/   React + Vite single-page app (port 5173)
```

## Prerequisites

- JDK 17 or newer (Maven is bundled via `./mvnw`)
- Node.js 18+ and npm
- A running MySQL 8+ server

## 1. Database

```bash
mysql -u root -p -e "CREATE DATABASE finance_tracker CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
```

The schema is managed by **Flyway** (`backend/src/main/resources/db/migration`); migrations run automatically on startup.
Hibernate only validates the schema (`ddl-auto=validate`).

| Migration | Purpose |
|-----------|---------|
| `V1__baseline.sql` | `users` and `expenses` as created by the old `ddl-auto=update` |
| `V2__money_precision_and_user_name.sql` | `expenses.amount` -> `DECIMAL(12,2)`, `users.name`, date index |
| `V3__income_budgets_recurring.sql` | `incomes`, `budgets`, `recurring_expenses`, `expenses.recurring_expense_id` |

**Existing database with data** (created by an older version): just start the backend. Flyway baselines it at V1
(`baseline-on-migrate`), then applies V2 and V3 in place; existing rows are kept (amounts are rounded to 2 decimals,
existing users have no name, so the dashboard shows a generic title for them).
Take a backup first: `mysqldump -u root -p finance_tracker > backup.sql`.
**Empty database**: all three migrations run in order.
Never edit an applied migration; add a new `V4__...sql` instead.

## 2. Backend

Set the environment variables listed in [`.env.example`](.env.example), then start the API:

```bash
cd backend
export DB_URL=jdbc:mysql://localhost:3306/finance_tracker
export DB_USER=root
export DB_PASSWORD=your-password
export JWT_SECRET="$(openssl rand -base64 48)"   # >= 32 characters
./mvnw spring-boot:run                            # Windows: mvnw.cmd spring-boot:run
```

The API is served at `http://localhost:8080`.
Run the tests (in-memory H2, no MySQL needed): `./mvnw test`

## 3. Frontend

```bash
cd frontend
npm install
npm run dev          # http://localhost:5173
```

In development, Vite proxies `/api` to `http://localhost:8080`, so no CORS setup is needed.
Open <http://localhost:5173>, create an account, and start adding expenses.

Production build: `npm run build` (output in `frontend/dist`). If the API lives on another origin,
build with `VITE_API_BASE_URL=https://your-api.example.com/api npm run build` and add the site's
origin to `CORS_ALLOWED_ORIGINS` on the backend.

Frontend options are documented in [`frontend/.env.example`](frontend/.env.example).

## API

All routes except `/api/auth/**` need `Authorization: Bearer <token>` and only touch the caller's own data
(other users' ids return 404). Money is sent and returned as decimal numbers with at most 2 decimals.
Errors are plain-text messages with the matching HTTP status.

| Method | Path | Notes |
|--------|------|-------|
| POST | `/api/auth/register` | `{ name, email, password }` -> `{ token, name, email }` |
| POST | `/api/auth/login` | `{ email, password }` -> `{ token, name, email }` |
| GET | `/api/users/me` | `{ name, email }` |
| GET | `/api/expenses` | filters `month=yyyy-MM`, `from`, `to`, `category`, `q`; paging `page` (0-based), `size` (max 100) -> `{ content, page, size, totalElements, totalPages }` |
| GET | `/api/expenses/summary` | same filters -> `{ total, count, byCategory, byMonth }` |
| GET | `/api/expenses/export` | same filters -> `expenses.csv` |
| POST/GET/PUT/DELETE | `/api/expenses[/{id}]` | `{ title, description?, amount, category, date? }` |
| GET/POST/PUT/DELETE | `/api/incomes[/{id}]` | `{ source, description?, amount, date }`; list supports `month`, `from`, `to`, `q`, paging |
| GET | `/api/summary` | total income / expenses / savings, plus the current month |
| GET | `/api/summary/monthly?months=12` | per-month income, expenses, savings |
| GET/POST/DELETE | `/api/budgets[/{id}]` | POST `{ category, monthlyLimit }` creates or replaces the category budget |
| GET | `/api/budgets/progress?month=yyyy-MM` | spent, remaining, percent, status `OK` / `WARNING` (>=80%) / `EXCEEDED` |
| GET/POST/PUT/DELETE | `/api/recurring[/{id}]` | `{ title, amount, category, frequency (DAILY/WEEKLY/MONTHLY/YEARLY), startDate, endDate?, status? }` |

Recurring expenses are generated at startup, daily at 00:10, and whenever expenses/summaries are loaded. A unique key
on `(recurring_expense_id, date)` guarantees no duplicates.

## Project layout

```
backend/src/main/java/com/budgetproj/project/
  controllers/   Auth, User, Expense, Income, Budget, Recurring, Summary, ApiExceptionHandler
  dto/ util/     request/response records, validation, CSV writer, filter specs
  services/      Expense, Income, Budget, Summary, RecurringExpense services
  models/        User, Expenses, Income, Budget, RecurringExpense        repositories/  Spring Data repositories
  security/      JwtUtil, JwtAuthFilter, SecurityConfig
frontend/src/
  api/           fetch client + auth/expense endpoints
  context/       Auth, Theme, Toast providers
  hooks/         useAsync, useDebouncedValue, useInView
  components/    reusable UI (forms, charts, list, dialog, layout)
  pages/         Landing, Auth, Dashboard, Income, Budgets, Recurring, ExpenseFormPage
  styles/        design tokens + styles (light/dark)
```

## Known limitations

- Existing users created before the `name` field have no name; the dashboard shows a generic title for them.
- Budgets are per category and apply to every month (no per-month overrides).
- There is no password-reset flow.
- The backend tests (`./mvnw test`) use H2 in MySQL mode; run the app against real MySQL once to confirm migrations.
