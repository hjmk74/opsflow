# Production deployment runbook

This runbook describes the checks an operator must complete before enabling real company data. Values in angle brackets are placeholders; never commit credentials or certificates.

## 1. Hosting prerequisites

- Deploy the API behind an HTTPS reverse proxy/load balancer. Forward the original host/protocol correctly and restrict direct public access to the Node.js port.
- Set `NODE_ENV=production`, `COOKIE_SECURE=true`, and `CLIENT_ORIGIN` to the exact HTTPS frontend origin(s), comma-separated when needed.
- Set independent random `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET` values (at least 32 bytes each). Store them in the hosting provider's secret manager.
- Set `DB_SSL=true`, `DB_ALLOW_PUBLIC_KEY_RETRIEVAL=false`, and configure `DB_SSL_CA` when the database provider requires a private CA. Production startup refuses a non-TLS database configuration.
- Use a dedicated MySQL application account with only the required privileges. Do not use `root`.
- Set `UPLOAD_DIR` to a persistent, private mounted volume outside the frontend/public directory. The directory must be writable by the API process and included in backup/restore.
- Configure log retention, uptime/error monitoring, disk/quota alerts, and database connection/resource alerts at the hosting provider.

## 2. Database rollout

1. Take a consistent database backup and record its timestamp.
2. Restore that backup into a separate staging database and verify that the restored application can read representative records.
3. Review pending files in `database/migrations/` and apply them manually in numeric order during a maintenance window. Do not rerun a migration blindly; inspect the target schema first.
4. Confirm schema compatibility and verify login, refresh, logout, role scopes, task workflows and read-only Test Viewer behavior against staging.
5. Promote the same application build and migration set to production only after staging sign-off.

The repository currently has no automated migration runner or migration ledger. Keep an operator-maintained record of applied migration filenames and timestamps.

## 3. Backup and restore

- Schedule encrypted MySQL backups and retain copies outside the database host.
- Back up the private `UPLOAD_DIR` volume consistently with the database. Attachment metadata without the corresponding file bytes is not a complete backup.
- Define retention and recovery-point/recovery-time objectives with the system owner.
- Perform a restore drill into an isolated environment before launch and on a recurring schedule. Verify database records, attachment downloads and application login after restore.
- Do not test restore procedures against the live production database.

## 4. Pre-launch manual verification

- Confirm the frontend origin is allowed and an unapproved browser origin is rejected.
- Confirm cookies are HttpOnly, Secure and use the intended SameSite policy over HTTPS.
- Verify access-token expiry, refresh rotation, logout revocation and replay rejection.
- Verify each role's read/write scope, including that Test Viewer can read demo content but cannot mutate it.
- Upload, download and delete permitted PDF/PNG/JPEG attachments; restart/redeploy the API and confirm files remain available.
- Verify database TLS certificate validation and ensure the API fails to start when production TLS requirements are missing.
- Check health endpoint, logs, alert delivery, disk capacity and backup/restore evidence.

## 5. Explicitly not complete in this repository

- Password reset delivery and token consumption are not implemented. The API returns HTTP 501; do not advertise password reset as available until a mail provider, single-use hashed reset tokens, expiry, rate limits and end-to-end verification are implemented.
- Generic CRUD field-level validation still needs a dedicated review.
- There is no built-in monitoring vendor integration, backup scheduler, object-storage adapter or migration runner. Configure and verify these operational services in the hosting environment.
- CI performs dependency installation, backend syntax checks and frontend build only. It is not a substitute for manual staging verification.

## Launch decision

Do not use real company data until the hosting owner has completed and recorded every environment-dependent check above. A green CI run alone is not production approval.
