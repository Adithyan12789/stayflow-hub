import { sdk } from "./_core/sdk";
import { cleanupAbandonedBookings } from "./repositories";

export async function cleanupPendingBookingsHandler(req: import("fastify").FastifyRequest, res: import("fastify").FastifyReply) {
  try {
    const user = await sdk.authenticateRequest(req);
    if (!user.isCron) return res.code(403).send({ error: "cron-only" });
    const result = await cleanupAbandonedBookings(30 * 60 * 1000);
    return res.send({ ok: true, ...result });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Cleanup failed";
    return res.code(500).send({ error: message, timestamp: new Date().toISOString() });
  }
}
