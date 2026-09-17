const { Pool } = require('pg');

// Fail fast with a clear message when the server has no database connection string.
if (!process.env.DATABASE_URL) {
  throw new Error('DATABASE_URL is required.');
}

// A connection pool reuses PostgreSQL connections instead of opening one for every request.
const pool = new Pool({ connectionString: process.env.DATABASE_URL });

module.exports = pool;
