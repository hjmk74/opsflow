import mysql from 'mysql2/promise';

const isProduction = process.env.NODE_ENV === 'production';
const useTls = process.env.DB_SSL === 'true';

if (isProduction && !useTls) {
  throw new Error('Production database connections require DB_SSL=true.');
}
if (isProduction && process.env.DB_ALLOW_PUBLIC_KEY_RETRIEVAL === 'true') {
  throw new Error('DB_ALLOW_PUBLIC_KEY_RETRIEVAL must be disabled in production.');
}

const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'opsflow',
  waitForConnections: true,
  connectionLimit: 10,
  timezone: 'Z',
  decimalNumbers: true,
  // Enable only for local development when the MySQL server requires it.
  allowPublicKeyRetrieval: process.env.DB_ALLOW_PUBLIC_KEY_RETRIEVAL === 'true',
  // Production deployments should use TLS with certificate verification.
  ...(useTls
    ? {
        ssl: {
          rejectUnauthorized: true,
          ...(process.env.DB_SSL_CA ? { ca: process.env.DB_SSL_CA.replace(/\\n/g, '\n') } : {}),
        },
      }
    : {}),
});

export default pool;
