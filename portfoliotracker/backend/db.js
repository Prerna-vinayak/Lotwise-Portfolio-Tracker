const { Pool } = require('pg');
require('dotenv').config();

// Build pool config and enable SSL for managed Postgres (Render) or when PGSSLMODE=require
const poolConfig = { connectionString: process.env.DATABASE_URL };
if (process.env.PGSSLMODE === 'require' || (process.env.DATABASE_URL && process.env.DATABASE_URL.includes('.render.com'))) {
  // Render Postgres requires SSL but uses a self-signed cert; allow it by disabling strict auth
  poolConfig.ssl = { rejectUnauthorized: false };
  console.log('ℹ️ Enabling SSL for Postgres connection (PGSSLMODE=require or render.com detected)');
}

const pool = new Pool(poolConfig);

// Create tables
const createTables = async () => {
  const client = await pool.connect();
  try {
    await client.query(`
      CREATE TABLE IF NOT EXISTS trades (
        id SERIAL PRIMARY KEY,
        symbol TEXT NOT NULL,
        qty INTEGER NOT NULL,
        price REAL NOT NULL,
        timestamp TEXT NOT NULL
      )
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS positions (
        symbol TEXT PRIMARY KEY,
        qty INTEGER NOT NULL,
        avg_cost REAL NOT NULL,
        lots TEXT NOT NULL
      )
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS pnl (
        symbol TEXT PRIMARY KEY,
        realized_pnl REAL NOT NULL,
        details TEXT NOT NULL
      )
    `);

    console.log("✅ Connected to PostgreSQL database");
  } catch (err) {
    console.error('Error creating tables:', err);
  } finally {
    client.release();
  }
};

createTables();

module.exports = pool;