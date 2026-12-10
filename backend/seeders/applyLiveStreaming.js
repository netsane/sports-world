
const fs = require('fs');
const path = require('path');
const { Client } = require('pg');
require('dotenv').config();
async function main() {
  const client = new Client(process.env.DATABASE_URL
    ? { connectionString: process.env.DATABASE_URL }
    : { host: process.env.DB_HOST || 'localhost', port: Number(process.env.DB_PORT || 5432),
        user: process.env.DB_USER || 'postgres', password: process.env.DB_PASSWORD || 'postgres',
        database: process.env.DB_NAME || 'sports_world' });
  await client.connect();
  try {
    await client.query(fs.readFileSync(path.join(__dirname, '../sql/live_streaming.sql'), 'utf8'));
    console.log('Live-streaming database tables are ready.');
  } finally { await client.end(); }
}
main().catch(err => { console.error(err); process.exit(1); });
