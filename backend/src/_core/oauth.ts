import { COOKIE_NAME, SESSION_LIFETIME_MS, OAUTH_STATE_COOKIE, decodeOAuthState } from "@shared/const";
import { parse as parseCookieHeader } from "cookie";
import type { FastifyInstance } from "fastify";
import * as db from "../db";
import { getSessionCookieOptions } from "./cookies";
import { sdk } from "./sdk";

function getQueryParam(req: { query: Record<string, unknown> }, key: string): string | undefined {
  const value = req.query[key];
  return typeof value === "string" ? value : undefined;
}

export function registerOAuthRoutes(app: FastifyInstance) {
  app.get<{ Querystring: { code?: string; state?: string } }>("/api/oauth/callback", async (req, res) => {
    const code = getQueryParam(req, "code");
    const state = getQueryParam(req, "state");

    if (!code || !state) {
      return res.code(400).send({ error: "code and state are required" });
    }

    // CSRF guard: the nonce in `state` must match the one-time cookie that
    // startLogin set in the browser that began this login. An attacker can
    // forge `state`, but cannot plant this cookie in the victim's browser.
    const { nonce, returnPath } = decodeOAuthState(state);
    const expectedNonce = req.cookies[OAUTH_STATE_COOKIE] ?? parseCookieHeader(req.headers.cookie ?? "")[OAUTH_STATE_COOKIE];
    if (!nonce || nonce !== expectedNonce) {
      return res.code(403).send({ error: "invalid oauth state" });
    }
    res.clearCookie(OAUTH_STATE_COOKIE, { path: "/", secure: true, sameSite: "lax" });

    try {
      const tokenResponse = await sdk.exchangeCodeForToken(code, state);
      const userInfo = await sdk.getUserInfo(tokenResponse.accessToken);

      if (!userInfo.openId) {
        return res.code(400).send({ error: "openId missing from user info" });
      }

      await db.upsertUser({
        openId: userInfo.openId,
        name: userInfo.name || null,
        email: userInfo.email ?? null,
        loginMethod: userInfo.loginMethod ?? userInfo.platform ?? null,
        lastSignedIn: new Date(),
      });

      const sessionToken = await sdk.createSessionToken(userInfo.openId, {
        name: userInfo.name || "",
        expiresInMs: SESSION_LIFETIME_MS,
      });

      const cookieOptions = getSessionCookieOptions(req);
      res.setCookie(COOKIE_NAME, sessionToken, { ...cookieOptions, maxAge: SESSION_LIFETIME_MS / 1000 });

      const safeReturnPath = returnPath && returnPath.startsWith("/") && !returnPath.startsWith("//") ? returnPath : "/";
    return res.redirect(safeReturnPath, 302);
    } catch (error) {
      console.error("[OAuth] Callback failed", error);
      return res.code(500).send({ error: "OAuth callback failed" });
    }
  });
}
