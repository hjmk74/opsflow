# Implementation status — OpsFlow

This file records the current implementation and distinguishes code changes from checks that still require a live environment.

## Implemented on `fix/production-readiness`

- Refresh tokens are now stored as SHA-256 hashes, have unique JWT identifiers, and are rotated on refresh.
- Refresh requests lock the user's token rows, reject expired/revoked/unrecognized tokens, and revoke the previous token.
- Logout revokes the matching refresh session and clears the HttpOnly cookie.
- Cookie lifetime is derived from the same validated setting as the refresh JWT lifetime.
- Frontend session restoration now uses the HttpOnly refresh cookie after reload; concurrent 401 responses share one refresh request.
- Authentication and profile payloads use shared Zod schemas.
- Leave request payloads use a shared Zod schema with calendar-date and date-range validation.
- Leave rejection now uses a transaction and row lock, and records the decision, notification and activity atomically.
- Generic create/delete flows now commit the record change and activity/notification writes atomically.
- Task status changes require an explicit role allow-list in addition to record-scope checks.
- Login has a stricter rate limit; CORS uses an explicit configured origin allow-list.
- Error logging avoids dumping raw error objects and request data.
- Database public-key retrieval is disabled unless explicitly enabled; optional TLS requires certificate validation.
- Demo seed passwords are no longer hardcoded; seed execution requires environment-provided passwords.
- Login no longer pre-fills demo credentials and form labels are associated with their inputs.
- README and environment example were added/updated; a GitHub Actions workflow now runs backend tests and the frontend production build.
- Unit tests cover token hashing/configuration and Zod input validation.

## Still incomplete / requires product or environment decisions

- Password-reset delivery and token consumption are not implemented. The API continues to return 501 for reset until an email provider and secure workflow are configured.
- The configurable permissions tables are not yet the source of truth for authorization; role rules remain code-based and need a full permission matrix review.
- File upload storage and validation are not implemented end-to-end.
- Full database migration tooling and a tested production backup/restore procedure are not implemented.
- Comprehensive API integration tests against disposable MySQL and end-to-end tests for every role are still required.
- The larger module page still needs careful component/service decomposition; this should be done incrementally to avoid regressions.
- Performance has not been benchmarked with representative data; query plans and indexes need workload-based verification.
- Responsive and accessibility checks still require browser/device testing.
- Production deployment settings (HTTPS, secure cookies, secrets, CORS origins, proxy trust and database TLS) must be verified in the actual hosting environment.

## Validation

- GitHub Actions is configured to run `npm test` in `backend` and `npm run build` in `frontend`.
- The CI runs on this branch must pass at the latest commit before merging.
- Passing unit/smoke tests and a frontend build do not prove live MySQL, authorization isolation, deployment or browser behavior.
- The original `main` branch is intentionally unchanged; these changes are isolated on `fix/production-readiness`.
