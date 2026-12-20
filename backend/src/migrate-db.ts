import "dotenv/config";
import postgres from "postgres";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import { drizzle } from "drizzle-orm/postgres-js";

const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL is required to apply PostgreSQL migrations.");
if (process.env.NODE_ENV === "production") throw new Error("Automatic migration runner refuses production; use a separately reviewed deployment procedure.");
const sql = postgres(url, { max: 1, ssl: url.includes("localhost") || url.includes("127.0.0.1") ? false : "require" });
try {
  await migrate(drizzle(sql), { migrationsFolder: "./drizzle/migrations" });
  console.info("PostgreSQL migrations applied.");
} finally {
  await sql.end();
}
