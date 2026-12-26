'use strict';

/**
 * Initialize the PostgreSQL schema (db/schema.sql) against DATABASE_URL.
 * Idempotent — safe to run repeatedly.
 *   npm run db:init
 */

const fs = require('fs');
const path = require('path');

async function main() {
  if (!process.env.DATABASE_URL) {
    console.error('DATABASE_URL is not set. Example:');
    console.error('  DATABASE_URL=postgres://postgres:postgres@localhost:5432/cloudwise npm run db:init');
    process.exit(1);
  }
  const { Client } = require('pg');
  const client = new Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();
  const sql = fs.readFileSync(path.join(__dirname, '..', 'db', 'schema.sql'), 'utf8');
  await client.query(sql);
  console.log('Schema applied:', 'scenarios table ready.');
  await client.end();
}

main().catch((err) => {
  console.error('db:init failed:', err.message);
  process.exit(1);
});
