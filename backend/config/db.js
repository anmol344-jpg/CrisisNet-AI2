const { Pool } = require('pg');

// Local development fallback to file storage if no PG URL
const connectionString = process.env.DATABASE_URL || '';

let pool = null;
if (connectionString) {
  pool = new Pool({ connectionString, ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false });
}

module.exports = {
  query: async (text, params) => {
    if (!pool) throw new Error('Postgres not configured. Use JSON fallback services.');
    return pool.query(text, params);
  },
  pool,
};
