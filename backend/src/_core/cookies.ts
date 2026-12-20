import type { FastifyRequest } from "fastify";

export function getSessionCookieOptions(req: FastifyRequest) {
  const forwardedProto = req.headers["x-forwarded-proto"];
  const secure = req.protocol === "https" || (typeof forwardedProto === "string" && forwardedProto.split(",")[0]?.trim() === "https");
  return { httpOnly: true, path: "/", sameSite: "lax" as const, secure };
}
