# Database Design

MySQL 8 schema is in `database/schema.sql`. The design separates identity, organizational structure, operational records, workflow history, notifications and audit activity.

Core tables:
- `users`, `roles`, `permissions`, `role_permissions`
- `departments`, `employees`, `customers`
- `tasks`, `task_comments`, `task_attachments`, `task_history`
- `leave_requests`, `approval_history`
- `notifications`, `activities`
- `company_settings`, `password_reset_tokens`, `refresh_tokens`

Foreign keys maintain referential integrity. Unique constraints protect user emails, employee codes, department names and permission pairs. Indexes cover role/department, task status/deadline, task ownership, request status, notification state and activity timestamps.

Demo users and related records are created by `backend/src/seed.js`; password hashes are generated using bcryptjs at seed time.
