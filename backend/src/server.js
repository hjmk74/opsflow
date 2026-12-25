import 'dotenv/config';
import app from './app.js';
import db from './config/db.js';
import { accessTokenMinutes, refreshTokenDays } from './utils/tokens.js';

const requiredSecrets = ['JWT_ACCESS_SECRET', 'JWT_REFRESH_SECRET'];
const missingSecrets = requiredSecrets.filter((key) => !process.env[key]?.trim());

if (missingSecrets.length) {
  console.error(`Missing required environment variables: ${missingSecrets.join(', ')}`);
  process.exit(1);
}

if (process.env.JWT_ACCESS_SECRET === process.env.JWT_REFRESH_SECRET) {
  console.error('JWT_ACCESS_SECRET and JWT_REFRESH_SECRET must be different values.');
  process.exit(1);
}

try {
  accessTokenMinutes();
  refreshTokenDays();
} catch (error) {
  console.error(error.message);
  process.exit(1);
}

const weakSecrets = requiredSecrets.filter(
  (key) => Buffer.byteLength(process.env[key], 'utf8') < 32,
);
if (weakSecrets.length) {
  console.error(`JWT secrets must each contain at least 32 bytes: ${weakSecrets.join(', ')}`);
  process.exit(1);
}

if (process.env.NODE_ENV === 'production') {
  const origins = (process.env.CLIENT_ORIGIN || '')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
  const invalidOrigins = origins.filter((origin) => {
    try {
      return new URL(origin).protocol !== 'https:';
    } catch {
      return true;
    }
  });

  if (
    process.env.COOKIE_SECURE !== 'true' ||
    !origins.length ||
    invalidOrigins.length ||
    process.env.DB_SSL !== 'true' ||
    process.env.DB_ALLOW_PUBLIC_KEY_RETRIEVAL === 'true'
  ) {
    console.error(
      'Production requires COOKIE_SECURE=true, HTTPS CLIENT_ORIGIN values, DB_SSL=true and disabled public-key retrieval.',
    );
    process.exit(1);
  }
}

const port = Number(process.env.PORT || 5000);

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  console.error('PORT must be a valid TCP port between 1 and 65535.');
  process.exit(1);
}

try {
  await db.query('SELECT 1');
  console.log('MySQL connected');
} catch (error) {
  console.error('MySQL connection failed:', error.message);
  process.exit(1);
}

app.listen(port, () => {
  console.log(`OpsFlow API running on port ${port}`);
});
