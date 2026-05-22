#!/usr/bin/env node
/**
 * Simple migration runner — reads DATABASE_URL from env and executes .sql files in order.
 * Usage:
 *   node database/migrate.js         → runs all pending migrations
 *   node database/migrate.js up 4    → runs migrations up to 004
 *   node database/migrate.js down    → drops all tables (dev only)
 */

// dotenv optional — env vars injected by docker-compose in container
try {
  require('dotenv').config({ path: require('path').join(__dirname, '../server/.env') });
} catch { /* rely on process.env */ }

const { Client } = require('pg');
const fs = require('fs');
const path = require('path');

const MIGRATIONS_DIR = path.join(__dirname, 'migrations');

async function getClient() {
  const client = new Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();
  return client;
}

async function ensureMigrationsTable(client) {
  await client.query(`
    CREATE TABLE IF NOT EXISTS _migrations (
      id         SERIAL PRIMARY KEY,
      filename   VARCHAR(255) UNIQUE NOT NULL,
      applied_at TIMESTAMP DEFAULT NOW()
    )
  `);
}

async function getApplied(client) {
  const { rows } = await client.query('SELECT filename FROM _migrations ORDER BY id');
  return new Set(rows.map(r => r.filename));
}

async function runMigrations(upTo) {
  const client = await getClient();

  try {
    await ensureMigrationsTable(client);
    const applied = await getApplied(client);

    const files = fs.readdirSync(MIGRATIONS_DIR)
      .filter(f => f.endsWith('.sql'))
      .sort();

    const pending = files.filter(f => {
      if (applied.has(f)) return false;
      if (upTo) {
        const num = parseInt(f.split('_')[0], 10);
        return num <= upTo;
      }
      return true;
    });

    if (pending.length === 0) {
      console.log('No pending migrations.');
      return;
    }

    for (const file of pending) {
      const sql = fs.readFileSync(path.join(MIGRATIONS_DIR, file), 'utf8');
      console.log(`Running migration: ${file}`);
      await client.query('BEGIN');
      try {
        await client.query(sql);
        await client.query('INSERT INTO _migrations (filename) VALUES ($1)', [file]);
        await client.query('COMMIT');
        console.log(`  ✓ ${file}`);
      } catch (err) {
        await client.query('ROLLBACK');
        console.error(`  ✗ ${file}: ${err.message}`);
        throw err;
      }
    }

    console.log('\nAll migrations applied successfully.');
  } finally {
    await client.end();
  }
}

async function dropAll() {
  if (process.env.NODE_ENV === 'production') {
    console.error('Cannot drop tables in production.');
    process.exit(1);
  }
  const client = await getClient();
  try {
    await client.query('DROP SCHEMA public CASCADE; CREATE SCHEMA public;');
    console.log('All tables dropped.');
  } finally {
    await client.end();
  }
}

const [,, command, arg] = process.argv;

if (command === 'down') {
  dropAll().catch(err => { console.error(err); process.exit(1); });
} else {
  const upTo = command === 'up' && arg ? parseInt(arg, 10) : null;
  runMigrations(upTo).catch(err => { console.error(err); process.exit(1); });
}
