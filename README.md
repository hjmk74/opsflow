# OpsFlow

OpsFlow is a full-stack operations and workflow management application built with React, Vite, Tailwind CSS, Node.js, Express and MySQL.

## Features

- Role-aware workspace for administrators, managers, team leaders and employees
- Dashboard and operational summaries
- Employee, department, customer and task management
- Leave requests and approval workflows
- Notifications, activity history and company settings
- Read-only demonstration account

## Repository structure

```text
backend/       Express API, authentication, middleware, validation and demo seed
frontend/      React application
database/      MySQL bootstrap schema and versioned upgrade migrations
docs/          API, database, architecture, QA and implementation documentation
```

## Requirements

- Node.js 22 or newer
- MySQL 8.0 or newer

## Local setup

1. Create a fresh MySQL database using `database/schema.sql`.
2. Configure the backend environment by copying `backend/.env.example` to `backend/.env`.
3. Set strong, unique JWT secrets and database credentials.
4. Install dependencies:

```bash
npm ci
npm ci --prefix backend
npm ci --prefix frontend
```

5. Seed optional demo data only after setting `DEMO_SEED_PASSWORD` and `TEST_VIEWER_SEED_PASSWORD` (each at least 12 characters) in the backend environment:

```bash
npm run seed --prefix backend
```

6. Start the application:

```bash
npm run dev
```

Frontend: `http://localhost:5173`  
API: `http://localhost:5000/api`  
Health check: `http://localhost:5000/api/health`

## Environment variables

See [backend/.env.example](backend/.env.example). Never commit real `.env` files or production secrets.

## Database migrations

The schema file is a non-destructive bootstrap for a fresh database. It does not drop or truncate existing tables. If the database already exists, back it up and apply only the relevant versioned migration files in order. Migration `002_refresh_token_hash_index.sql` adds the index required by refresh-token rotation. Existing refresh sessions created by the older bcrypt-token implementation may require users to sign in again after deployment.

## CI verification

The GitHub Actions workflow runs independent backend and frontend jobs:

- Backend: installs dependencies with `npm ci` and checks JavaScript syntax.
- Frontend: installs dependencies with `npm ci` and runs the production build.

Automated test scripts and test files have been removed from this repository by project decision. CI does not claim to run behavioral or database integration tests. Validate backend behavior manually against a disposable MySQL database before deploying changes.

## Security notes

- Access tokens are sent in the Authorization header.
- Refresh tokens are stored in HttpOnly cookies and hashed in the database.
- Configure HTTPS and `COOKIE_SECURE=true` in production.
- Configure `CLIENT_ORIGIN` to the exact frontend origin(s).
- Password reset delivery is not implemented yet; the API intentionally reports that it is unavailable.
- Review role permissions and data-scope rules before using real company data.

## Current status

OpsFlow is an actively developed portfolio project. Do not treat the current deployment as production-ready until the integration, authorization, upload, backup/restore and deployment checks are completed.
