import { and, asc, desc, eq, gt, lt, ne } from "drizzle-orm";
import { randomUUID } from "node:crypto";
import { bookings, payments, profiles, properties, rooms } from "../drizzle/schema";
import { getDatabase } from "./database";

export type UserProfileRecord = { userId: number; displayName?: string; avatarDataUrl?: string; payoutMethod?: "Bank transfer" | "UPI" | "PayPal"; payoutAccount?: string; propertyPhotoUrls?: string[]; updatedAt: Date };
export type PropertyCatalogItem = { id?: string; name: string; location: string; status: "live" | "setup" | "paused"; occupancy: number; revenue: string; type?: string; rooms?: number; price?: number; description?: string; updatedAt?: Date; ownerId?: number };
export type RoomCatalogItem = { id?: string; number: string; name: string; stay: string; type: string; status: "Ready" | "Occupied" | "Cleaning"; rate: string; updatedAt?: Date };
export type BookingCatalogItem = { id?: string; userId?: number; ownerId?: number; guest: string; email?: string; phone?: string; stay: string; room: string; checkIn: string; checkOut: string; nights: number; amount: string; status: "Confirmed" | "Checked in" | "Pending" | "Cancelled"; paymentStatus?: "Pending" | "Paid"; refundStatus?: "Not eligible" | "Requested" | "Processing" | "Refunded"; cancelledAt?: Date; paymentProvider?: "razorpay" | "cashfree" | "stripe"; providerOrderId?: string; providerPaymentId?: string; providerRefundId?: string; amountInPaise?: number; updatedAt?: Date };

const db = () => getDatabase();
export async function listCatalogProperties() { return db().select().from(properties).orderBy(desc(properties.updatedAt)).limit(100); }
export async function createCatalogProperty(input: Omit<PropertyCatalogItem, "id" | "updatedAt">) { const record = { ...input, id: randomUUID(), updatedAt: new Date() }; await db().insert(properties).values(record); return record; }
export async function updateCatalogProperty(id: string, input: Partial<Omit<PropertyCatalogItem, "id" | "updatedAt">>, ownerId?: number) {
  const where = ownerId === undefined ? eq(properties.id, id) : and(eq(properties.id, id), eq(properties.ownerId, ownerId));
  return (await db().update(properties).set({ ...input, updatedAt: new Date() }).where(where).returning())[0] ?? null;
}
export async function deleteCatalogProperty(id: string) { const rows = await db().delete(properties).where(eq(properties.id, id)).returning({ id: properties.id }); return { id, deleted: rows.length > 0 }; }
export async function listRooms() { return db().select().from(rooms).orderBy(asc(rooms.number)).limit(200); }
export async function listBookings() { return db().select().from(bookings).orderBy(asc(bookings.checkIn)).limit(500); }
export async function listBookingsForUser(userId: number) { return db().select().from(bookings).where(eq(bookings.userId, userId)).orderBy(asc(bookings.checkIn)).limit(500); }
export async function getRoomRateInPaise(label: string) { const [name, number] = label.split(" · "); const room = (await db().select().from(rooms).where(and(eq(rooms.name, name || ""), eq(rooms.number, number || ""))).limit(1))[0]; return room ? Math.round(Number(room.rate.replace(/[^0-9.]/g, "")) * 100) : 0; }
export async function createBooking(input: Omit<BookingCatalogItem, "id" | "updatedAt">) {
  if (!input.checkIn || !input.checkOut || input.checkIn >= input.checkOut) throw new Error("Check-out must be after check-in.");
  return db().transaction(async (tx) => {
    const property = (await tx.select().from(properties).where(eq(properties.name, input.stay)).limit(1))[0];
    const [roomName, roomNumber] = input.room.split(" · ");
    const roomRecord = (await tx.select().from(rooms).where(and(eq(rooms.name, roomName || ""), eq(rooms.number, roomNumber || ""))).for("update").limit(1))[0];
    const conflict = await tx.select({ id: bookings.id }).from(bookings).where(and(
      roomRecord ? eq(bookings.roomId, roomRecord.id) : eq(bookings.room, input.room),
      ne(bookings.status, "Cancelled"), lt(bookings.checkIn, input.checkOut), gt(bookings.checkOut, input.checkIn),
    )).limit(1);
    if (conflict.length) throw new Error("The selected room is no longer available for these dates.");
    const record = { ...input, id: randomUUID(), propertyId: property?.id, roomId: roomRecord?.id, ownerId: property?.ownerId ?? input.ownerId, updatedAt: new Date() };
    await tx.insert(bookings).values(record);
    return record;
  });
}
export async function cancelBookingForUser(id: string, userId: number) { return (await db().update(bookings).set({ status: "Cancelled", refundStatus: "Requested", cancelledAt: new Date(), updatedAt: new Date() }).where(and(eq(bookings.id, id), eq(bookings.userId, userId))).returning())[0] ?? null; }
export async function getBookingForUser(id: string, userId: number) { return (await db().select().from(bookings).where(and(eq(bookings.id, id), eq(bookings.userId, userId))).limit(1))[0] ?? null; }
export async function updateBooking(id: string, update: Partial<BookingCatalogItem>, ownerId?: number) { const where = ownerId === undefined ? eq(bookings.id, id) : and(eq(bookings.id, id), eq(bookings.ownerId, ownerId)); return (await db().update(bookings).set({ ...update, updatedAt: new Date() }).where(where).returning())[0] ?? null; }
export async function updateBookingByProvider(field: "providerOrderId" | "providerPaymentId" | "providerRefundId", value: string, update: Partial<BookingCatalogItem>) {
  const column = field === "providerOrderId" ? bookings.providerOrderId : field === "providerPaymentId" ? bookings.providerPaymentId : bookings.providerRefundId;
  return (await db().update(bookings).set({ ...update, updatedAt: new Date() }).where(eq(column, value)).returning())[0] ?? null;
}
export async function getBookingByProvider(field: "providerOrderId" | "providerPaymentId" | "providerRefundId", value: string) {
  const column = field === "providerOrderId" ? bookings.providerOrderId : field === "providerPaymentId" ? bookings.providerPaymentId : bookings.providerRefundId;
  return (await db().select().from(bookings).where(eq(column, value)).limit(1))[0] ?? null;
}
export async function recordPayment(bookingId: string, provider: string, providerPaymentId: string, amountInPaise: number, status: string) {
  await db().insert(payments).values({ bookingId, provider, providerPaymentId, amountInPaise, status })
    .onConflictDoNothing({ target: [payments.provider, payments.providerPaymentId] });
}
export async function cleanupAbandonedBookings(maxAgeMs: number) { const cutoff = new Date(Date.now() - maxAgeMs); const rows = await db().delete(bookings).where(and(eq(bookings.status, "Pending"), lt(bookings.updatedAt, cutoff))).returning({ id: bookings.id }); return { removed: rows.length, cutoff: cutoff.toISOString() }; }
export async function checkRoomAvailability(roomLabel: string, checkIn: string, checkOut: string) {
  if (!checkIn || !checkOut || checkIn >= checkOut) throw new Error("Check-out must be after check-in.");
  const conflicts = await db().select({ id: bookings.id }).from(bookings).where(and(eq(bookings.room, roomLabel), ne(bookings.status, "Cancelled"), lt(bookings.checkIn, checkOut), gt(bookings.checkOut, checkIn)));
  return { available: conflicts.length === 0, room: roomLabel, checkIn, checkOut };
}
export async function getUserProfile(userId: number) { return (await db().select().from(profiles).where(eq(profiles.userId, userId)).limit(1))[0] ?? null; }
export async function updateUserProfile(userId: number, data: Omit<Partial<UserProfileRecord>, "userId" | "updatedAt">) { const record = { userId, ...data, updatedAt: new Date() }; await db().insert(profiles).values(record).onConflictDoUpdate({ target: profiles.userId, set: { ...data, updatedAt: record.updatedAt } }); return record; }
export async function listHostProperties(ownerId: number) { return db().select().from(properties).where(eq(properties.ownerId, ownerId)).orderBy(desc(properties.updatedAt)).limit(100); }
export async function listHostBookingRequests(ownerId: number) { return db().select().from(bookings).where(eq(bookings.ownerId, ownerId)).orderBy(asc(bookings.checkIn)).limit(100); }
