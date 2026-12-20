import "dotenv/config";
import { createHash } from "node:crypto";
import { MongoClient, type Db, type Document } from "mongodb";
import { eq } from "drizzle-orm";
import { getDatabase, closeDatabase } from "./database";
import { bookings, payments, profiles, properties, rooms, users } from "../drizzle/schema";

const verifyOnly = process.argv.includes("--verify");
const inspectOnly = process.argv.includes("--inspect");
if (!inspectOnly && (process.env.NODE_ENV === "production" || process.env.MIGRATION_TARGET !== "development")) {
  throw new Error("MongoDB import is blocked unless MIGRATION_TARGET=development and NODE_ENV is not production.");
}
const mongoUri = process.env.MONGODB_URI;
if (!mongoUri) throw new Error("MONGODB_URI is required for the non-destructive import.");

function uuidFor(collection: string, id: unknown) {
  const bytes = createHash("sha256").update(`${collection}:${String(id)}`).digest().subarray(0, 16);
  bytes[6] = (bytes[6]! & 0x0f) | 0x50; bytes[8] = (bytes[8]! & 0x3f) | 0x80;
  const hex = bytes.toString("hex"); return `${hex.slice(0,8)}-${hex.slice(8,12)}-${hex.slice(12,16)}-${hex.slice(16,20)}-${hex.slice(20)}`;
}
function plainId(doc: Document) { return doc.id ?? doc._id?.toString?.() ?? String(doc._id); }
function date(value: unknown, fallback = new Date()) { const result = value instanceof Date ? value : new Date(String(value ?? fallback.toISOString())); return Number.isNaN(result.valueOf()) ? fallback : result; }
function optional<T>(value: unknown): T | undefined { return value === undefined || value === null ? undefined : value as T; }
function sourceCollection<T extends Document>(database: Db, name: string) { return database.collection<T>(name).find({}).toArray(); }

const mongo = new MongoClient(mongoUri, { serverSelectionTimeoutMS: 10000 });
const report: Record<string, unknown> = { mode: verifyOnly ? "verify" : "import", startedAt: new Date().toISOString(), sourceCounts: {}, targetCounts: {}, failures: [] };
const failures: Array<{ collection: string; sourceId: string }> = [];
try {
  await mongo.connect();
  const source = mongo.db(process.env.MONGODB_DB_NAME || "stayflow");
  const names = ["users", "properties", "rooms", "bookings", "profiles"];
  const collectionNames = (await source.listCollections({}, { nameOnly: true }).toArray()).map(({ name }) => name);
  const unmappedCollections = collectionNames.filter((name) => !names.includes(name) && !name.startsWith("system."));
  report.allSourceCollections = collectionNames;
  report.unmappedCollections = unmappedCollections;
  if (unmappedCollections.length && !inspectOnly) throw new Error("Unmapped MongoDB collections exist; inspect and map them before importing.");
  const sourceCounts: Record<string, number> = {};
  for (const name of names) sourceCounts[name] = await source.collection(name).countDocuments();
  report.sourceCounts = sourceCounts;
  if (inspectOnly) {
    console.info(JSON.stringify(report, null, 2));
    process.exitCode = unmappedCollections.length ? 2 : 0;
  } else {
    const target = getDatabase();

  if (!verifyOnly) {
    const userDocs = await sourceCollection(source, "users");
    const userIds = new Map<string, number>();
    for (const doc of userDocs) {
      try {
        await target.insert(users).values({ openId: String(doc.openId), name: optional<string | null>(doc.name) ?? null,
          email: optional<string | null>(doc.email) ?? null, loginMethod: optional<string | null>(doc.loginMethod) ?? null,
          passwordHash: optional<string | null>(doc.passwordHash) ?? null, role: doc.role === "admin" ? "admin" : "user",
          createdAt: date(doc.createdAt), updatedAt: date(doc.updatedAt), lastSignedIn: date(doc.lastSignedIn) })
          .onConflictDoNothing({ target: users.openId });
        const inserted = (await target.select({ id: users.id }).from(users).where(eq(users.openId, String(doc.openId))).limit(1))[0];
        if (inserted) { userIds.set(plainId(doc), inserted.id); if (doc.id !== undefined) userIds.set(String(doc.id), inserted.id); }
      } catch { failures.push({ collection: "users", sourceId: plainId(doc) }); }
    }

    const propertyDocs = await sourceCollection(source, "properties");
    const propertyIds = new Map<string, string>();
    const propertyOwnerIds = new Map<string, number | undefined>();
    for (const doc of propertyDocs) {
      try {
        const id = uuidFor("properties", plainId(doc)); propertyIds.set(String(doc.name), id); propertyIds.set(plainId(doc), id);
        propertyOwnerIds.set(String(doc.name), userIds.get(String(doc.ownerId)));
        await target.insert(properties).values({ id, ownerId: userIds.get(String(doc.ownerId)), name: String(doc.name), location: String(doc.location),
          status: String(doc.status ?? "setup"), occupancy: Number(doc.occupancy ?? 0), revenue: String(doc.revenue ?? "—"),
          type: optional<string>(doc.type), rooms: optional<number>(doc.rooms), price: optional<number>(doc.price), description: optional<string>(doc.description), updatedAt: date(doc.updatedAt) }).onConflictDoNothing();
      } catch { failures.push({ collection: "properties", sourceId: plainId(doc) }); }
    }

    const roomDocs = await sourceCollection(source, "rooms");
    const roomIds = new Map<string, string>();
    for (const doc of roomDocs) {
      try {
        const id = uuidFor("rooms", plainId(doc)); roomIds.set(`${doc.name} · ${doc.number}`, id);
        await target.insert(rooms).values({ id, propertyId: propertyIds.get(String(doc.stay)), number: String(doc.number), name: String(doc.name), stay: String(doc.stay),
          type: String(doc.type ?? "Room"), status: String(doc.status ?? "Ready"), rate: String(doc.rate ?? ""), updatedAt: date(doc.updatedAt) }).onConflictDoNothing();
      } catch { failures.push({ collection: "rooms", sourceId: plainId(doc) }); }
    }

    const bookingDocs = await sourceCollection(source, "bookings");
    for (const doc of bookingDocs) {
      try {
        const id = uuidFor("bookings", plainId(doc));
        await target.insert(bookings).values({ id, userId: userIds.get(String(doc.userId)), ownerId: userIds.get(String(doc.ownerId)) ?? propertyOwnerIds.get(String(doc.stay)),
          propertyId: propertyIds.get(String(doc.stay)), roomId: roomIds.get(String(doc.room)), guest: String(doc.guest ?? "Guest"),
          email: optional<string>(doc.email), phone: optional<string>(doc.phone), stay: String(doc.stay ?? ""), room: String(doc.room ?? ""),
          checkIn: String(doc.checkIn ?? ""), checkOut: String(doc.checkOut ?? ""), nights: Number(doc.nights ?? 1), amount: String(doc.amount ?? ""),
          status: String(doc.status ?? "Pending"), paymentStatus: optional<string>(doc.paymentStatus), refundStatus: optional<string>(doc.refundStatus),
          cancelledAt: doc.cancelledAt ? date(doc.cancelledAt) : undefined, paymentProvider: optional<string>(doc.paymentProvider),
          providerOrderId: optional<string>(doc.providerOrderId), providerPaymentId: optional<string>(doc.providerPaymentId),
          providerRefundId: optional<string>(doc.providerRefundId), amountInPaise: optional<number>(doc.amountInPaise), updatedAt: date(doc.updatedAt) }).onConflictDoNothing();
        if (doc.providerPaymentId && doc.amountInPaise) await target.insert(payments).values({ bookingId: id, provider: String(doc.paymentProvider ?? "razorpay"),
          providerPaymentId: String(doc.providerPaymentId), amountInPaise: Number(doc.amountInPaise), status: String(doc.paymentStatus ?? "Pending") }).onConflictDoNothing();
      } catch { failures.push({ collection: "bookings", sourceId: plainId(doc) }); }
    }

    for (const doc of await sourceCollection(source, "profiles")) {
      try {
        const userId = userIds.get(String(doc.userId)); if (!userId) throw new Error("unmapped user");
        const payoutMethod = ["Bank transfer", "UPI", "PayPal"].includes(String(doc.payoutMethod))
          ? doc.payoutMethod as "Bank transfer" | "UPI" | "PayPal" : undefined;
        if (doc.payoutMethod != null && !payoutMethod) throw new Error("unsupported payout method");
        await target.insert(profiles).values({ userId, displayName: optional<string>(doc.displayName), avatarDataUrl: optional<string>(doc.avatarDataUrl),
          payoutMethod, payoutAccount: optional<string>(doc.payoutAccount),
          propertyPhotoUrls: Array.isArray(doc.propertyPhotoUrls) ? doc.propertyPhotoUrls.map(String) : undefined, updatedAt: date(doc.updatedAt) }).onConflictDoNothing();
      } catch { failures.push({ collection: "profiles", sourceId: plainId(doc) }); }
    }
  }

  const targetCounts = {
    users: (await target.select().from(users)).length,
    properties: (await target.select().from(properties)).length,
    rooms: (await target.select().from(rooms)).length,
    bookings: (await target.select().from(bookings)).length,
    profiles: (await target.select().from(profiles)).length,
  };
  report.targetCounts = targetCounts;
  report.countsMatch = Object.fromEntries(Object.entries(sourceCounts).map(([collection, count]) => [collection, targetCounts[collection as keyof typeof targetCounts] === count]));
  report.failures = failures;
  report.finishedAt = new Date().toISOString();
  console.info(JSON.stringify(report, null, 2));
  if (failures.length) process.exitCode = 1;
  }
} finally {
  await mongo.close();
  await closeDatabase();
}
