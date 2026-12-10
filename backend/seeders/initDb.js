const fs = require('fs');
const path = require('path');
const { Client } = require('pg');
require('dotenv').config();

async function ensureDb() {
  const dbName = process.env.DB_NAME || 'sports_world';
  const admin = new Client({
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT || 5432),
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD || 'postgres',
    database: 'postgres',
  });
  await admin.connect();
  const exists = await admin.query('SELECT 1 FROM pg_database WHERE datname = $1', [dbName]);
  if (!exists.rowCount) {
    await admin.query(`CREATE DATABASE ${dbName}`);
    console.log('Created database', dbName);
  } else {
    console.log('Database exists', dbName);
  }
  await admin.end();
}

async function main() {
  await ensureDb();
  const client = new Client({
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT || 5432),
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD || 'postgres',
    database: process.env.DB_NAME || 'sports_world',
  });
  await client.connect();
  const sql = fs.readFileSync(path.join(__dirname, '../sql/schema.sql'), 'utf8');
  await client.query(sql);
  const liveSql = fs.readFileSync(path.join(__dirname, '../sql/live_streaming.sql'), 'utf8');
  await client.query(liveSql);
  console.log('Schema and live-streaming tables applied');
  await client.end();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
