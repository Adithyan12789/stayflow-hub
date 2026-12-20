import { afterEach, describe, expect, it } from "vitest";
import { createApp } from "./app";
import { closeDatabase } from "./database";

const previousUrl = process.env.DATABASE_URL;
afterEach(async () => {
  if (previousUrl === undefined) delete process.env.DATABASE_URL;
  else process.env.DATABASE_URL = previousUrl;
  await closeDatabase();
});

describe("Fastify application", () => {
  it("starts and exposes process health without requiring a database", async () => {
    const app = await createApp();
    try {
      const response = await app.inject({ method: "GET", url: "/api/health" });
      expect(response.statusCode).toBe(200);
      expect(response.json()).toMatchObject({ status: "ok" });
    } finally { await app.close(); }
  });

  it("reports PostgreSQL unavailable as not ready", async () => {
    delete process.env.DATABASE_URL;
    const app = await createApp();
    try {
      const response = await app.inject({ method: "GET", url: "/api/ready" });
      expect(response.statusCode).toBe(503);
      expect(response.json()).toEqual({ status: "not-ready" });
    } finally { await app.close(); }
  });

  it("does not grant CORS access to an unconfigured origin", async () => {
    delete process.env.CLIENT_ORIGIN;
    delete process.env.CORS_ORIGINS;
    const app = await createApp();
    try {
      const response = await app.inject({ method: "GET", url: "/api/health", headers: { origin: "https://unapproved.invalid" } });
      expect(response.headers["access-control-allow-origin"]).toBeUndefined();
    } finally { await app.close(); }
  });

  it("rejects unsigned Razorpay webhook requests", async () => {
    const app = await createApp();
    try {
      const response = await app.inject({ method: "POST", url: "/api/razorpay/webhook", headers: { "content-type": "application/json" }, payload: { event: "payment.captured" } });
      expect(response.statusCode).toBe(400);
    } finally { await app.close(); }
  });
});
