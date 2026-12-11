# Finance Tracker

A full-stack personal finance management application built to help users record daily expenses, organize spending by category, and understand their financial habits through monthly summaries and interactive visualizations.

The application uses a **React + Vite** frontend, a **Java Spring Boot REST API**, and a **MySQL** database. User authentication is handled using **JSON Web Tokens (JWT)**, and expense APIs are protected so that each user can access only their own records.

## Features

- **User authentication:** Register and log in using email and password.
- **JWT security:** Authenticate API requests with a bearer token.
- **Expense management:** Create, view, update, and delete expense records.
- **Expense categorization:** Organize spending into categories.
- **Spending summaries:** Review expenses by month and category.
- **Data visualization:** Explore spending patterns through interactive Chart.js charts.
- **Protected user data:** Restrict expense access to the authenticated user.
- **Responsive interface:** React-based interface with light and dark themes.

## Technology Stack

| Layer | Technologies |
|---|---|
| Backend | Java 17+, Spring Boot 3.5, Spring Security |
| API | Spring Boot REST controllers |
| Authentication | JWT |
| Persistence | Spring Data JPA / Hibernate |
| Database | MySQL 8+ |
| Frontend | React 18, Vite 5, JavaScript |
| Routing | React Router |
| Charts | Chart.js |
| Build tools | Maven Wrapper, npm |

## Architecture Overview

```text
+---------------------------+
|       React Frontend      |
|       (Vite :5173)        |
|                           |
| Pages, Components,        |
| Context, API client       |
+-------------+-------------+
              |
              | HTTP requests
              | Authorization: Bearer <JWT>
              v
+---------------------------+
|    Spring Boot Backend    |
|        (:8080)            |
|                           |
| Controllers               |
| Services                  |
| Security / JWT Filter     |
| Spring Data JPA           |
+-------------+-------------+
              |
              | JPA / Hibernate
              v
+---------------------------+
|        MySQL 8            |
|      finance_tracker      |
|                           |
| Users and Expenses        |
+---------------------------+
```

### Request flow

1. The user interacts with the React application.
2. React sends an HTTP request to the Spring Boot API.
3. For protected endpoints, the frontend includes the JWT in the `Authorization` header.
4. Spring Security and the JWT authentication filter validate the request.
5. The controller passes the operation to the appropriate service.
6. The service uses Spring Data JPA repositories to read or update database records.
7. The backend returns an HTTP response, and React updates the interface.

## Repository Structure

```text
Finance-Tracker/
├── backend/
│   └── src/
│       ├── main/
│       │   ├── java/com/budgetproj/project/
│       │   │   ├── controllers/   # REST endpoints and API exception handling
│       │   │   ├── services/      # Application/business logic
│       │   │   ├── models/        # User and expense entities
│       │   │   ├── repositories/  # Spring Data JPA data access
│       │   │   └── security/      # JWT and Spring Security configuration
│       │   └── resources/         # Application configuration
│       └── test/                 # Backend tests
└── frontend/
    └── src/
        ├── api/                  # Backend API client functions
        ├── context/              # Authentication, theme, and toast contexts
        ├── hooks/                # Reusable React hooks
        ├── components/           # Shared UI components
        ├── pages/                # Application pages
        └── styles/               # Styling and theme definitions
```

## Getting Started

### Prerequisites

Install the following:

- JDK 17 or newer
- Node.js 18 or newer and npm
- MySQL 8 or newer
- Git

The backend includes a Maven Wrapper, so a separate Maven installation is generally not required.

### 1. Clone the repository

```bash
git clone https://github.com/Rishibala-b/Finance-Tracker.git
cd Finance-Tracker
```

### 2. Create the MySQL database

Start MySQL and run:

```sql
CREATE DATABASE finance_tracker
CHARACTER SET utf8mb4
COLLATE utf8mb4_unicode_ci;
```

The project configuration uses Hibernate schema update (`ddl-auto=update`) to create or update the required tables when the backend starts.

### 3. Configure and run the backend

Open a terminal in the `backend` directory:

```bash
cd backend
```

Configure the environment variables documented in `backend/.env.example` (if present in your checkout).

**Windows PowerShell:**

```powershell
$env:DB_URL="jdbc:mysql://localhost:3306/finance_tracker"
$env:DB_USER="root"
$env:DB_PASSWORD="your-mysql-password"
$env:JWT_SECRET="replace-with-a-long-random-secret"
```

**Linux / macOS:**

```bash
export DB_URL="jdbc:mysql://localhost:3306/finance_tracker"
export DB_USER="root"
export DB_PASSWORD="your-mysql-password"
export JWT_SECRET="$(openssl rand -base64 48)"
```

Start the Spring Boot server:

**Windows:**

```powershell
.\mvnw.cmd spring-boot:run
```

**Linux / macOS:**

```bash
./mvnw spring-boot:run
```

The backend runs at:

```text
http://localhost:8080
```

Run backend tests with:

```bash
# Windows
.\mvnw.cmd test

# Linux / macOS
./mvnw test
```

The project's tests are configured to use an in-memory H2 database, so they do not require the local MySQL database.

### 4. Configure and run the frontend

Open a second terminal:

```bash
cd frontend
npm install
npm run dev
```

Open the frontend at:

```text
http://localhost:5173
```

During local development, Vite proxies `/api` requests to the backend at `http://localhost:8080`.

To create a production frontend build:

```bash
npm run build
```

The generated files are placed in `frontend/dist/`.

If the frontend and backend are hosted on different origins, configure `VITE_API_BASE_URL` and add the frontend origin to the backend's `CORS_ALLOWED_ORIGINS` setting. Refer to the frontend and backend example environment files for the exact configuration supported by your checkout.

## API Overview

Protected expense requests must include:

```http
Authorization: Bearer <JWT_TOKEN>
```

### Authentication

| Method | Endpoint | Purpose |
|---|---|---|
| `POST` | `/api/auth/register` | Register a user |
| `POST` | `/api/auth/login` | Authenticate a user and obtain a JWT |

Example login or registration request:

```json
{
  "email": "user@example.com",
  "password": "your-password"
}
```

### Expenses

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/api/expenses` | Get the authenticated user's expenses |
| `POST` | `/api/expenses` | Create an expense |
| `PUT` | `/api/expenses/{id}` | Update an expense |
| `DELETE` | `/api/expenses/{id}` | Delete an expense |

Example expense request:

```json
{
  "title": "Grocery Shopping",
  "description": "Weekly groceries",
  "amount": 1500,
  "category": "Food",
  "date": "2026-12-04"
}
```

The date uses the `yyyy-MM-dd` format. The backend defaults it to the current date when the field is omitted.

> The API overview above reflects the repository's documented endpoints. Check the controller classes for the definitive request and response contracts.

## Security Notes

- Expense endpoints require JWT authentication.
- Passwords should be stored as password hashes, never as plain text.
- Expense operations are scoped to the authenticated user.
- Keep database credentials and JWT secrets outside source control.
- Never commit real `.env` files, passwords, or production secrets.
- Use a strong, randomly generated JWT secret outside local development.

## Current Limitations

The repository currently documents the following limitations:

- The signup form collects a full name, but the backend does not currently persist it.
- Expense amounts use Java `double`; `BigDecimal` with a suitable SQL `DECIMAL` column is preferable for monetary calculations.
- Password reset functionality is not implemented.

## Possible Future Enhancements

- Add email verification and password reset.
- Persist and display user profile information.
- Export expense reports to CSV or PDF.
- Introduce monthly budgets and spending alerts.
- Add recurring expenses and income tracking.
- Expand analytics with trends and comparisons.
- Add stronger validation and integration tests.

## License

This project was developed for educational and learning purposes. 
