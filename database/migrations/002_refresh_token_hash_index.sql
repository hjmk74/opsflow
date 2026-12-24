-- Adds an index used by the refresh-token rotation implementation.
-- Run once against an existing OpsFlow database after taking a verified backup.
-- Existing bcrypt-based refresh-token rows are intentionally not reusable by the
-- new SHA-256 lookup and users will need to sign in again after deployment.
ALTER TABLE refresh_tokens
  ADD UNIQUE KEY uq_refresh_token_hash (token_hash);
