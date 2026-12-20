import { eq } from "drizzle-orm";
import { getDatabase } from "./database";
import { users, type InsertUser, type User } from "../drizzle/schema";

export type { InsertUser, User };

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) throw new Error("User openId is required for upsert");
  const db = getDatabase();
  const { id, ...values } = user;
  void id;
  await db.insert(users).values({ ...values, openId: user.openId }).onConflictDoUpdate({
    target: users.openId,
    set: { ...values, updatedAt: new Date() },
  });
}

export async function getUserByOpenId(openId: string): Promise<User | undefined> {
  return (await getDatabase().select().from(users).where(eq(users.openId, openId)).limit(1))[0];
}

export async function getUserByEmail(email: string): Promise<User | undefined> {
  return (await getDatabase().select().from(users).where(eq(users.email, email)).limit(1))[0];
}

export async function linkUserToExternalIdentity(email: string, openId: string): Promise<User | undefined> {
  const db = getDatabase();
  await db.update(users).set({ openId, loginMethod: "supabase", lastSignedIn: new Date(), updatedAt: new Date() }).where(eq(users.email, email));
  return getUserByOpenId(openId);
}
