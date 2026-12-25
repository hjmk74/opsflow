# OpsFlow API Reference

Base URL: `http://localhost:5000/api`

Authenticated endpoints require `Authorization: Bearer <accessToken>`. Login sets an HttpOnly refresh cookie.

## Authentication

- `POST /auth/login` — `{ email, password }`
- `POST /auth/logout`
- `POST /auth/refresh`
- `GET /auth/me`
- `POST /auth/forgot-password` — generic response only; delivery is not configured.
- `POST /auth/reset-password` — currently returns 501 until a delivery provider and token workflow are configured.

## Workspace

- `GET /dashboard`
- `GET|POST /customers`, `GET|PUT|DELETE /customers/:id`
- `GET|POST /employees`, `GET|PUT|DELETE /employees/:id`
- `GET|POST /departments`, `GET|PUT|DELETE /departments/:id`
- `GET|POST /tasks`, `GET|PUT|DELETE /tasks/:id`, `PATCH /tasks/:id/status`
- `GET|POST /requests`, `GET /requests/:id`, `PATCH /requests/:id/approve`, `PATCH /requests/:id/reject`
- `GET /reports/tasks`
- `GET /activities`
- `GET /notifications`, `PATCH /notifications/:id/read`, `PATCH /notifications/read-all`
- `GET /users` (admin only)
- `GET /settings` (admin only)

Responses use `{ success, data, message? }`. List endpoints currently return arrays and cap results at 100 records. Search is supported through `?search=` on primary list endpoints.
