# Implementation status — OpsFlow

This file distinguishes implemented repository behavior from checks that still require a live environment. It reflects the current `fix/production-readiness` branch.

## Implemented

- Access tokens are short-lived JWTs; refresh tokens are stored as SHA-256 hashes, carry unique JWT identifiers, and rotate on refresh.
- Refresh requests lock the user's token rows, reject expired/revoked/unrecognized tokens, and revoke the previous token.
- Logout revokes the matching refresh session and clears the HttpOnly cookie.
- JWT verification is explicitly restricted to HS256.
- Startup rejects missing, identical, or shorter-than-32-byte JWT secrets.
- Production startup requires `COOKIE_SECURE=true` and HTTPS values for every configured `CLIENT_ORIGIN`.
- Frontend session restoration uses the HttpOnly refresh cookie after reload; concurrent 401 responses share one refresh request.
- Authentication, profile and leave-request payloads use Zod validation; leave dates are checked as real calendar dates and date ranges are ordered.
- Leave approval/rejection, task status updates, and generic create/delete activity writes use transactions where required.
- Task status changes use an explicit role allow-list and record-scope checks.
- Employee task attachment deletion is restricted to the uploader; managers and team leaders remain limited by task access.
- Task attachments accept bounded PDF, PNG and JPEG raw uploads, check file signatures, use random server-side filenames, and are downloaded through authenticated task-scoped routes.
- Login has a stricter rate limit; CORS uses an explicit configured origin allow-list.
- Error logging avoids dumping raw error objects, request bodies, SQL parameters or tokens.
- Database public-key retrieval is disabled unless explicitly enabled; optional TLS validates certificates.
- Demo seed passwords are supplied through environment variables rather than committed credentials.
- The database bootstrap schema is non-destructive and versioned migration files are provided.
- The GitHub Actions workflow installs frontend dependencies and runs the frontend production build.
- The repository intentionally contains no automated test files or test scripts, per project decision. The `test_viewer` application role is not an automated test and remains available as a read-only demo account.

## Incomplete or requires a live environment

- Password-reset delivery and token consumption are not implemented. The API returns 501 for reset until an email provider and secure token workflow are configured.
- Configurable permissions tables are not the source of truth for authorization; role rules remain code-based and need a full permission matrix review.
- Attachment files are stored on the backend's local filesystem. Production deployment needs persistent private storage, retention/cleanup policy, backup and restore coverage, and size/quota monitoring.
- Full database migration tooling and a tested production backup/restore procedure are not implemented.
- Generic customer, employee, department and task payloads still need comprehensive field-level validation (types, lengths, enums, dates and cross-field rules).
- The seed script is intended for demo initialization and is not fully idempotent for all generated customers, tasks, leave requests, notifications and activities. Do not repeatedly run it against a database containing real data.
- The larger module page still needs careful component/service decomposition; do this incrementally to avoid regressions.
- Performance has not been benchmarked with representative data; query plans and indexes need workload-based verification.
- Responsive and accessibility checks still require browser/device testing.
- Production deployment settings (HTTPS, secure cookies, secrets, CORS origins, reverse-proxy configuration and database TLS) must be verified in the actual hosting environment.

## Validation

- GitHub Actions currently verifies the frontend dependency installation and production build only.
- Automated tests and test files have been removed from this repository by project decision; do not add them back unless explicitly requested.
- Passing CI and a frontend build do not prove live MySQL connectivity, authorization isolation, upload persistence, deployment or browser behavior.
- The original `main` branch is intentionally unchanged; changes are isolated on `fix/production-readiness`.
