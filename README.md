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
OpsFlow/
├── .github/
│   └── workflows/             # CI and formatting workflows
├── backend/
│   └── src/
│       ├── config/            # Database connection
│       ├── middleware/        # Authentication and error handling
│       ├── routes/            # API and authentication routes
│       ├── utils/              # Token utilities
│       ├── validators/         # Request validation
│       ├── app.js              # Express application setup
│       ├── seed.js             # Demo data setup
│       └── server.js           # API entry point
├── database/
│   ├── migrations/            # Versioned database updates
│   └── schema.sql             # Database bootstrap schema
├── docs/
│   ├── API.md                 # API documentation
│   ├── DATABASE.md            # Database documentation
│   ├── IMPLEMENTATION_STATUS.md
│   ├── PRODUCTION_DEPLOYMENT.md
│   ├── PROJECT_STRUCTURE.md
│   ├── QA_TEST_PLAN.md
│   └── UI_UX_REDESIGN.md
├── frontend/
│   ├── public/                # Static public assets
│   └── src/
│       ├── components/        # Shared UI components
│       ├── config/             # Workspace module configuration
│       ├── context/            # Authentication and app state
│       ├── layouts/            # Application layouts
│       ├── pages/              # Dashboard, modules, profile and settings
│       ├── services/           # API client
│       ├── App.jsx             # Main application and routes
│       ├── index.css           # Global styles
│       └── main.jsx            # Frontend entry point
├── .gitignore
├── .prettierrc.json
├── package.json               # Root development scripts
└── README.md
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

5. Start the application:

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
