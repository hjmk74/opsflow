# Implementation status — OpsFlow

This document separates repository implementation from checks that require a live environment. It reflects the current `fix/production-readiness` branch.

## Implemented

- Short-lived HS256 access tokens and rotating refresh tokens stored as SHA-256 hashes.
- Refresh-token lookup by hash, expiry/revocation checks, and logout revocation.
- Startup validation for JWT secrets and production cookie/CORS requirements.
- HttpOnly refresh-cookie session restoration and shared refresh handling for concurrent 401 responses.
- Zod validation for authentication/profile and leave-request payloads; leave dates are calendar-validated and ordered.
- Transactional leave decisions, task status changes, and activity writes for supported create/delete flows.
- Role and record-scope checks for task, customer, employee, department and request routes.
- Employee task-attachment deletion limited to the uploader; attachments are task-scoped and served through authenticated routes.
- PDF, PNG and JPEG upload allow-list, signature checks, bounded uploads and randomized server-side filenames.
- Explicit CORS origin allow-list and login rate limiting.
- Error logging avoids raw request bodies, SQL parameters and tokens.
- Production database TLS is now enforced at startup; certificate verification is enabled and public-key retrieval is rejected in production.
- Non-destructive fresh-database schema in `database/schema.sql`, plus ordered upgrade migrations in `database/migrations/`.
- Demo data and password hashing are handled by `backend/src/seed.js`; demo passwords are supplied through environment variables.
- Private attachment storage is excluded from Git.
- The repository contains no automated test files or test scripts by project decision. The `test_viewer` application role remains a read-only demo account and is not an automated test.

## Incomplete or requires a live environment

- Password-reset delivery and token consumption are not implemented; the API reports the feature as unavailable.
- Configurable permissions tables are not the authorization source of truth; role rules remain code-based.
- Attachments support an explicit `UPLOAD_DIR`; production still requires a persistent private volume, retention/cleanup policy, backup/restore coverage and quota monitoring.
- Full database migration tooling and a rehearsed production backup/restore procedure are not implemented.
- Generic CRUD payloads still need comprehensive field-level validation for types, lengths, enums, dates and cross-field rules.
- Query performance has not been benchmarked with representative data.
- Responsive, accessibility and browser workflow checks still require manual verification.
- Production HTTPS, secure cookies, secrets, CORS, reverse-proxy settings, database TLS certificates, persistent upload volume and backup/restore must be verified in the actual hosting environment.

## Validation boundaries

- GitHub Actions checks dependency installation, backend JavaScript syntax and the frontend production build.
- CI does not run behavioral API or MySQL integration tests.
- Passing CI does not prove live database connectivity, role isolation, upload persistence, deployment or browser behavior.
- The original `main` branch remains unchanged; work is isolated on `fix/production-readiness`.
