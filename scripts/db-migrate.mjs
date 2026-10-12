// Aplica prisma/migrations/* sobre DATABASE_URL usando node-postgres.
//
// Por qué existe: la conexión directa de Supabase es solo IPv6 y el pooler en modo
// transacción (puerto 6543) hace que `prisma migrate deploy` se quede colgado.
// Este script registra cada migración en `_prisma_migrations` con el mismo formato
// que Prisma, así que ambos métodos son intercambiables.
//
// Uso: npm run db:migrate            (aplica las pendientes)
//      npm run db:migrate -- --status
import "dotenv/config";
import { createHash, randomUUID } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import pg from "pg";

const MIGRATIONS_DIR = path.resolve("prisma/migrations");
const statusOnly = process.argv.includes("--status");

const client = new pg.Client({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});

await client.connect();

await client.query(`
  CREATE TABLE IF NOT EXISTS "_prisma_migrations" (
    "id"                  VARCHAR(36) PRIMARY KEY NOT NULL,
    "checksum"            VARCHAR(64) NOT NULL,
    "finished_at"         TIMESTAMPTZ,
    "migration_name"      VARCHAR(255) NOT NULL,
    "logs"                TEXT,
    "rolled_back_at"      TIMESTAMPTZ,
    "started_at"          TIMESTAMPTZ NOT NULL DEFAULT now(),
    "applied_steps_count" INTEGER NOT NULL DEFAULT 0
  )`);

const { rows } = await client.query(
  `SELECT migration_name, checksum FROM "_prisma_migrations"
   WHERE finished_at IS NOT NULL AND rolled_back_at IS NULL`,
);
const applied = new Map(rows.map((r) => [r.migration_name, r.checksum]));

const dirs = (await readdir(MIGRATIONS_DIR, { withFileTypes: true }))
  .filter((d) => d.isDirectory())
  .map((d) => d.name)
  .sort();

let pending = 0;
for (const name of dirs) {
  const sql = await readFile(path.join(MIGRATIONS_DIR, name, "migration.sql"), "utf8");
  const checksum = createHash("sha256").update(sql).digest("hex");

  if (applied.has(name)) {
    const flag = applied.get(name) === checksum ? "✓" : "⚠ modificada después de aplicarse";
    console.log(`${flag} ${name}`);
    continue;
  }

  pending++;
  if (statusOnly) {
    console.log(`… ${name} (pendiente)`);
    continue;
  }

  process.stdout.write(`→ ${name} … `);
  const id = randomUUID();
  try {
    await client.query("BEGIN");
    // Si otra conexión (p. ej. la API de Storage) retiene un bloqueo, fallar en vez de colgarse.
    await client.query("SET LOCAL lock_timeout = '20s'");
    await client.query(sql);
    await client.query(
      `INSERT INTO "_prisma_migrations" (id, checksum, migration_name, finished_at, applied_steps_count)
       VALUES ($1, $2, $3, now(), 1)`,
      [id, checksum, name],
    );
    await client.query("COMMIT");
    console.log("aplicada");
  } catch (err) {
    await client.query("ROLLBACK");
    console.log("ERROR");
    console.error(err.message);
    await client.end();
    process.exit(1);
  }
}

if (pending === 0) console.log("La base de datos está al día.");
await client.end();
