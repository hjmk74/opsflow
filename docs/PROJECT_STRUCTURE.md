# Project structure and maintenance notes

## Frontend

- `src/pages/` contains route-level screens.
- `src/components/` contains reusable UI components.
- `src/config/modules.js` contains the shared module metadata, form fields, role rules, and display helpers used by `ModulePage.jsx`.
- `src/services/api.js` centralizes Axios configuration and token handling.

`ModulePage.jsx` remains the shared list/create/edit screen for customers, employees, departments, tasks, requests, reports, activity, notifications, users, and settings. Keeping the module definitions outside the page makes it easier to add or change a module without growing the page component further.

## Backend

- `src/routes/` contains API route handlers.
- `src/middleware/` contains authentication, authorization, and error handling.
- `src/config/db.js` owns the MySQL connection pool.

The department list joins `departments.manager_id` to `employees.id` because the schema defines the manager as an employee, not as a user. The task report returns all supported statuses (`To Do`, `In Progress`, `Completed`) including zero counts.

## Deletion behavior

- Tasks and customers use soft deletion (`is_deleted = 1`) and are hidden from normal list queries.
- Employees and departments use physical deletion, subject to MySQL foreign-key constraints.
- Delete operations are not allowed to silently fall back from a failed update to a physical delete.

## Secrets and dependencies

Never commit `.env` files or `node_modules`. Create `backend/.env` from `.env.example` on each development machine and install dependencies with npm.
