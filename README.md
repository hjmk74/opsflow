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
backend/       Express API, authentication, middleware and tests
frontend/      React application
database/      MySQL schema, seed data and migrations
docs/          API and database documentation
```

## Requirements

- Node.js 20 or newer
- MySQL 8.0 or newer

## Local setup

1. Create a MySQL database using `database/schema.sql`.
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

The schema file is intended for a fresh development database. It contains destructive reset statements and must **not** be run against an existing production database.

For existing installations, back up the database and apply the relevant migration files in order. Migration `002_refresh_token_hash_index.sql` adds the index required by refresh-token rotation. Existing refresh sessions created by the older bcrypt-token implementation will require users to sign in again after deployment.

## Tests and build

```bash
npm test
npm run build --prefix frontend
```

Backend tests use Node's built-in test runner. A passing unit/smoke suite does not replace integration testing against a disposable MySQL database.

## Security notes

- Access tokens are sent in the Authorization header.
- Refresh tokens are stored in HttpOnly cookies and hashed in the database.
- Configure HTTPS and `COOKIE_SECURE=true` in production.
- Configure `CLIENT_ORIGIN` to the exact frontend origin(s).
- Password reset delivery is not implemented yet; the API intentionally reports that it is unavailable.
- Review role permissions and data-scope rules before using real company data.

## Current status

OpsFlow is an actively developed portfolio project. Do not treat the current deployment as production-ready until the integration, authorization, upload, backup/restore and deployment checks are completed.
