import { Pool } from "pg";

const globalForPg = globalThis as unknown as { __neonPgPool?: Pool };

/**
 * Shared node-postgres pool on the pooled Neon connection string.
 * The app runs on a long-lived Node server, so a small client-side pool
 * reused across requests is appropriate (per Neon's connection guidance).
 */
export function getPool(): Pool {
  if (!globalForPg.__neonPgPool) {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) {
      throw new Error("DATABASE_URL is not set");
    }
    globalForPg.__neonPgPool = new Pool({
      connectionString,
      max: 5,
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 15_000,
    });
  }
  return globalForPg.__neonPgPool;
}
