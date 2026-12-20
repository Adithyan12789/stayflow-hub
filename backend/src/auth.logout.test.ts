import { describe, expect, it } from "vitest";
import { appRouter } from "./routers";
import { COOKIE_NAME } from "@shared/const";
import type { TrpcContext } from "./_core/context";

type CookieCall = {
  name: string;
  options: Record<string, unknown>;
};

type AuthenticatedUser = NonNullable<TrpcContext["user"]>;

function createAuthContext(): { ctx: TrpcContext; clearedCookies: CookieCall[] } {
  const clearedCookies: CookieCall[] = [];

  const user: AuthenticatedUser = {
    id: 1,
    openId: "sample-user",
    email: "sample@example.com",
    name: "Sample User",
    loginMethod: "manus",
    passwordHash: null,
    role: "user",
    createdAt: new Date(),
    updatedAt: new Date(),
    lastSignedIn: new Date(),
  };

  const ctx: TrpcContext = {
    user,
    req: { protocol: "https", headers: {}, cookies: {} } as TrpcContext["req"],
    res: {
      clearCookie: (name: string, options: Record<string, unknown>) => {
        clearedCookies.push({ name, options });
      },
    } as unknown as TrpcContext["res"],
  };

  return { ctx, clearedCookies };
}

describe("auth.logout", () => {
  it("clears the session cookie and reports success", async () => {
    const { ctx, clearedCookies } = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.auth.logout();

    expect(result).toEqual({ success: true });
    expect(clearedCookies).toHaveLength(1);
    expect(clearedCookies[0]?.name).toBe(COOKIE_NAME);
    expect(clearedCookies[0]?.options).toMatchObject({
      maxAge: 0,
      secure: true,
      sameSite: "lax",
      httpOnly: true,
      path: "/",
    });
  });
});

describe("authorization", () => {
  it("rejects property writes from an unauthenticated caller", async () => {
    const ctx = { ...createAuthContext().ctx, user: null };
    const caller = appRouter.createCaller(ctx);
    await expect(caller.propertyCreate({ name: "Private", location: "Test", status: "setup" })).rejects.toMatchObject({ code: "UNAUTHORIZED" });
  });

  it("protects workspace catalog reads from unauthenticated callers", async () => {
    const caller = appRouter.createCaller({ ...createAuthContext().ctx, user: null });
    await expect(caller.propertyCatalog()).rejects.toMatchObject({ code: "UNAUTHORIZED" });
    await expect(caller.rooms()).rejects.toMatchObject({ code: "UNAUTHORIZED" });
  });

  it("rejects admin property writes from an ordinary user", async () => {
    const caller = appRouter.createCaller(createAuthContext().ctx);
    await expect(caller.propertyCreate({ name: "Private", location: "Test", status: "setup" })).rejects.toMatchObject({ code: "FORBIDDEN" });
  });
});
