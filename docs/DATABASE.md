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

## Production connection and operations

- Set `DB_SSL=true` in production. The connection rejects untrusted certificates; provide the database provider's PEM CA in `DB_SSL_CA` when its CA is not in the runtime trust store. Do not enable `DB_ALLOW_PUBLIC_KEY_RETRIEVAL` in production.
- Use a dedicated least-privilege database account. Do not run the application as MySQL root.
- Back up the database before every migration. Test restores into a separate disposable database and verify row counts and application reads before relying on a backup.
- Apply numbered SQL migrations manually and in order during a maintenance window. The repository does not currently include a migration runner or migration ledger.
- Include the private attachment volume configured by `UPLOAD_DIR` in backups. Database-only backups do not contain uploaded file bytes.
