import "dotenv/config";
import { createApp } from "./app";
import { closeDatabase } from "./database";

const app = await createApp();
const port = Number(process.env.PORT ?? 5000);
const host = process.env.HOST ?? "0.0.0.0";
await app.listen({ port, host });

const shutdown = async (signal: string) => {
  app.log.info({ signal }, "Graceful shutdown started");
  await app.close();
  await closeDatabase();
  process.exit(0);
};
process.once("SIGTERM", () => void shutdown("SIGTERM"));
process.once("SIGINT", () => void shutdown("SIGINT"));
