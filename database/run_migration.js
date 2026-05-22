const { Client } = require('pg');
const fs = require('fs');
const path = require('path');

const file = process.argv[2];
if (!file) { console.error('Usage: node run_migration.js <sql_file>'); process.exit(1); }

const sql = fs.readFileSync(path.resolve(file), 'utf8');
const client = new Client('postgresql://kasirku:kasirku123@localhost:5432/kasirku');

client.connect()
  .then(() => client.query(sql))
  .then(() => { console.log('Migration OK'); client.end(); })
  .catch(e => { console.error('Error:', e.message); client.end(); process.exit(1); });
