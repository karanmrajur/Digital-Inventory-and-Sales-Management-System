const { Pool } = require('pg');
const path = require('path');
const dotenv = require('dotenv');

// Load .env.local (created by `neon deploy`) and .env from the project root
dotenv.config({ path: path.resolve(__dirname, '../../../.env.local') });
dotenv.config({ path: path.resolve(__dirname, '../../../.env') });
dotenv.config(); // Also allow backend/.env if present

// Create a reusable PostgreSQL connection pool.
// Supports both cloud DATABASE_URL (Neon PostgreSQL with SSL) and local DB_* vars.
const connectionString = process.env.DATABASE_URL;

const pool = connectionString
    ? new Pool({
          connectionString,
          ssl: {
              rejectUnauthorized: false,
          },
          max: 10,
          idleTimeoutMillis: 30000,
          connectionTimeoutMillis: 15000,
      })
    : new Pool({
          host: process.env.DB_HOST || 'localhost',
          port: Number(process.env.DB_PORT) || 5432,
          database: process.env.DB_NAME || 'inventory_sales_db',
          user: process.env.DB_USER || 'postgres',
          password: process.env.DB_PASSWORD || 'postgres',
          max: 10,
      });

pool.on('error', (err) => {
    console.error('Unexpected PostgreSQL pool error:', err.message);
});

module.exports = pool;
