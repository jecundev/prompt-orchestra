import { readFile } from "node:fs/promises";
import path from "node:path";
import { config } from "dotenv";
import { Pool } from "pg";

config({ path: ".env.local" });
config({ path: ".env" });

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error("DATABASE_URL is missing.");
  }
  const sql = await readFile(
    path.join(process.cwd(), "drizzle/0000_init.sql"),
    "utf8",
  );
  const pool = new Pool({ connectionString: url });
  await pool.query(sql);
  await pool.end();
  console.log("Schema is ready.");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
