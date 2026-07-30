import { readFile } from "node:fs/promises";
import path from "node:path";
import pg from "pg";

const { Pool } = pg;

let pool: pg.Pool | null = null;
let schemaReady = false;

export function getOperatingDb() {
  if (!process.env.DATABASE_URL) {
    throw Object.assign(new Error("DATABASE_URL is required for LEO operating-system persistence."), { status: 503 });
  }

  if (!pool) {
    pool = new Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: process.env.DATABASE_SSL === "true" ? { rejectUnauthorized: false } : undefined,
    });
  }

  return pool;
}

export async function ensureOperatingSchema() {
  if (schemaReady) return;

  const db = getOperatingDb();
  const migrationDir = path.join(process.cwd(), "db", "migrations");
  const migrations = ["001_lead_engine.sql", "002_operating_system.sql"];

  for (const migration of migrations) {
    const sql = await readFile(path.join(migrationDir, migration), "utf8");
    await db.query(sql);
  }

  schemaReady = true;
}
