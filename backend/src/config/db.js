import mysql from "mysql2/promise";

// Local MySQL 8 installations commonly use caching_sha2_password.
// allowPublicKeyRetrieval is enabled for local development connections.
// For production, prefer a TLS connection with certificate validation.
const pool = mysql.createPool({
  host: process.env.DB_HOST || "localhost",
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_NAME || "opsflow",
  waitForConnections: true,
  connectionLimit: 10,
  timezone: "Z",
  decimalNumbers: true,
  allowPublicKeyRetrieval: true,
});

export default pool;
