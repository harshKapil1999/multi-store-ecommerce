import { Pool } from 'pg';
let pool: Pool | undefined;
export function platformDatabase() {
  const connectionString = process.env.PLATFORM_DATABASE_URL;
  if (!connectionString)
    throw Object.assign(new Error('Configure the separate platform database first.'), {
      statusCode: 503,
    });
  const commerce = new URL(
    process.env.DATABASE_URL ||
      process.env.DATABASE_CONNECTION_STRING ||
      'postgres://localhost/commerce'
  );
  const platform = new URL(connectionString);
  if (
    commerce.hostname === platform.hostname &&
    commerce.port === platform.port &&
    commerce.pathname === platform.pathname
  )
    throw Object.assign(
      new Error('The platform database must be separate from the commerce database.'),
      { statusCode: 503 }
    );
  pool ||= new Pool({
    connectionString,
    max: 3,
    idleTimeoutMillis: 10000,
    connectionTimeoutMillis: 15000,
    allowExitOnIdle: true,
  });
  return pool;
}
export async function closePlatformDatabase() {
  await pool?.end();
  pool = undefined;
}
export async function migratePlatformDatabase() {
  await platformDatabase().query(`
    CREATE TABLE IF NOT EXISTS platform_administrator (
      id text PRIMARY KEY, email text NOT NULL UNIQUE, name text NOT NULL,
      password_hash text NOT NULL, active boolean NOT NULL DEFAULT true,
      created_at timestamptz NOT NULL DEFAULT now()
    );
    CREATE TABLE IF NOT EXISTS platform_store (
      store_id text PRIMARY KEY, owner_id text, owner_email text, owner_name text,
      name text NOT NULL, slug text NOT NULL UNIQUE, active boolean NOT NULL,
      created_at timestamptz NOT NULL, synced_at timestamptz NOT NULL DEFAULT now()
    );
    CREATE TABLE IF NOT EXISTS platform_audit (
      id bigserial PRIMARY KEY, administrator_id text NOT NULL,
      action text NOT NULL, store_id text, created_at timestamptz NOT NULL DEFAULT now()
    );
  `);
}
