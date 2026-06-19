import { readFile } from "node:fs/promises";
import path from "node:path";
import pg from "pg";

const { Pool } = pg;

let pool: pg.Pool | null = null;
let schemaReady = false;

export function getLeadEngineDb() {
  if (!process.env.DATABASE_URL) {
    throw Object.assign(new Error("DATABASE_URL is required for Lead Engine."), { status: 503 });
  }

  if (!pool) {
    pool = new Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: process.env.DATABASE_SSL === "true" ? { rejectUnauthorized: false } : undefined,
    });
  }

  return pool;
}

export async function ensureLeadEngineSchema() {
  if (schemaReady) return;

  const db = getLeadEngineDb();
  const migrationPath = path.join(process.cwd(), "db", "migrations", "001_lead_engine.sql");
  const sql = await readFile(migrationPath, "utf8");
  await db.query(sql);
  schemaReady = true;
}
