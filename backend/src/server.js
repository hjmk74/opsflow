import 'dotenv/config';
import app from './app.js';
import db from './config/db.js';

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
