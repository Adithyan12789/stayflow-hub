import postgres from "postgres";
import { drizzle, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import * as schema from "../drizzle/schema";

let sql: ReturnType<typeof postgres> | undefined;
let database: PostgresJsDatabase<typeof schema> | undefined;

export function getDatabase() {
  if (database) return database;
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is required; PostgreSQL persistence is unavailable.");
  sql = postgres(url, { max: Number(process.env.DB_POOL_MAX || 10), idle_timeout: 20, connect_timeout: 10,
    ssl: url.includes("localhost") || url.includes("127.0.0.1") ? false : "require" });
  database = drizzle(sql, { schema });
  return database;
}

export async function checkDatabase() {
  if (!sql) getDatabase();
  await sql!.unsafe("select 1");
}

export async function closeDatabase() {
  const connection = sql;
  sql = undefined;
  database = undefined;
  if (connection) await connection.end({ timeout: 5 });
}
