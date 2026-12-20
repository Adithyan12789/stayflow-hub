import Fastify, { type RawServerDefault } from "fastify";
import cors from "@fastify/cors";
import cookie from "@fastify/cookie";
import formbody from "@fastify/formbody";
import fastifyStatic from "@fastify/static";
import rawBody from "fastify-raw-body";
import rateLimit from "@fastify/rate-limit";
import { fastifyTRPCPlugin } from "@trpc/server/adapters/fastify";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { appRouter } from "./routers";
import { createContext } from "./_core/context";
import { registerOAuthRoutes } from "./_core/oauth";
import { registerStorageProxy } from "./_core/storageProxy";
import { cleanupPendingBookingsHandler } from "./scheduled";
import { registerRazorpayWebhook } from "./razorpay";
import { checkDatabase } from "./database";
import { ENV } from "./_core/env";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export async function createApp() {
  const trustProxy: string[] | boolean = process.env.TRUST_PROXY ? process.env.TRUST_PROXY.split(",").map((entry) => entry.trim()).filter(Boolean) : false;
  const app = Fastify<RawServerDefault>({ logger: true, trustProxy, bodyLimit: 50 * 1024 * 1024 });
  const allowedOrigins = new Set([process.env.CLIENT_ORIGIN, ...(process.env.CORS_ORIGINS ?? "").split(",")].map((origin) => origin?.trim()).filter((origin): origin is string => Boolean(origin)));

  await app.register(cors, { credentials: true, origin: (origin, callback) => callback(null, !origin || allowedOrigins.has(origin)) });
  await app.register(cookie);
  await app.register(formbody);
  await app.register(rateLimit, { max: 300, timeWindow: "1 minute" });
  await app.register(rawBody, { field: "rawBody", global: false, encoding: false, runFirst: true });

  app.get("/api/health", async () => ({ status: "ok", time: new Date().toISOString() }));
  app.get("/api/ready", async (_request, reply) => {
    try { await checkDatabase(); return { status: "ready" }; }
    catch { return reply.code(503).send({ status: "not-ready" }); }
  });
  app.post("/api/scheduled/cleanupPendingBookings", cleanupPendingBookingsHandler);
  registerRazorpayWebhook(app);
  registerStorageProxy(app);
  if (ENV.oAuthServerUrl) registerOAuthRoutes(app);
  await app.register(fastifyTRPCPlugin, { prefix: "/api/trpc", trpcOptions: { router: appRouter, createContext } });

  const frontendDist = path.resolve(__dirname, "../../frontend/dist");
  if (process.env.NODE_ENV === "production" && fs.existsSync(frontendDist)) {
    await app.register(fastifyStatic, { root: frontendDist, prefix: "/" });
    app.setNotFoundHandler((request, reply) => {
      if (request.url.startsWith("/api/")) return reply.code(404).send({ error: "Not found" });
      return reply.type("text/html").send(fs.createReadStream(path.join(frontendDist, "index.html")));
    });
  }

  app.setErrorHandler((error, _request, reply) => {
    const issue = error instanceof Error ? error : new Error(String(error));
    app.log.error(issue);
    const statusCode = "statusCode" in issue && typeof issue.statusCode === "number" && issue.statusCode >= 400 && issue.statusCode < 600 ? issue.statusCode : 500;
    return reply.code(statusCode).send({ error: statusCode === 500 ? "Internal server error" : issue.message });
  });
  return app;
}
