import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

const globalForDb = globalThis as unknown as { orchestraPool?: Pool };

function pool(): Pool {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error("DATABASE_URL is missing.");
  }
  if (!globalForDb.orchestraPool) {
    globalForDb.orchestraPool = new Pool({
      connectionString: url,
      max: 8,
    });
  }
  return globalForDb.orchestraPool;
}

export function db() {
  return drizzle(pool(), { schema });
}
