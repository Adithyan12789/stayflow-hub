import { index, integer, pgTable, serial, text, timestamp, uniqueIndex, uuid, varchar } from "drizzle-orm/pg-core";

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  openId: varchar("open_id", { length: 255 }).notNull(),
  name: text("name"), email: varchar("email", { length: 320 }),
  loginMethod: varchar("login_method", { length: 80 }), passwordHash: text("password_hash"),
  role: varchar("role", { length: 20 }).notNull().default("user"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  lastSignedIn: timestamp("last_signed_in", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [uniqueIndex("users_open_id_uq").on(table.openId), uniqueIndex("users_email_uq").on(table.email)]);

export const profiles = pgTable("profiles", {
  userId: integer("user_id").primaryKey().references(() => users.id, { onDelete: "cascade" }),
  displayName: varchar("display_name", { length: 80 }), avatarDataUrl: text("avatar_data_url"),
  payoutMethod: varchar("payout_method", { length: 40 }).$type<"Bank transfer" | "UPI" | "PayPal">(), payoutAccount: varchar("payout_account", { length: 160 }),
  propertyPhotoUrls: text("property_photo_urls").array(), updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const properties = pgTable("properties", {
  id: uuid("id").primaryKey(), ownerId: integer("owner_id").references(() => users.id, { onDelete: "set null" }),
  name: varchar("name", { length: 200 }).notNull(), location: varchar("location", { length: 300 }).notNull(),
  status: varchar("status", { length: 20 }).notNull().default("setup"), occupancy: integer("occupancy").notNull().default(0),
  revenue: varchar("revenue", { length: 80 }).notNull().default("—"), type: varchar("type", { length: 100 }), rooms: integer("rooms"),
  price: integer("price"), description: text("description"), updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [index("properties_owner_idx").on(table.ownerId), index("properties_status_idx").on(table.status)]);

export const rooms = pgTable("rooms", {
  id: uuid("id").primaryKey(), propertyId: uuid("property_id").references(() => properties.id, { onDelete: "set null" }),
  number: varchar("number", { length: 40 }).notNull(), name: varchar("name", { length: 200 }).notNull(), stay: varchar("stay", { length: 200 }).notNull(),
  type: varchar("type", { length: 100 }).notNull(), status: varchar("status", { length: 20 }).notNull(), rate: varchar("rate", { length: 80 }).notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [index("rooms_property_idx").on(table.propertyId), index("rooms_status_idx").on(table.status), uniqueIndex("rooms_property_number_uq").on(table.propertyId, table.number)]);

export const bookings = pgTable("bookings", {
  id: uuid("id").primaryKey(), userId: integer("user_id").references(() => users.id, { onDelete: "set null" }),
  ownerId: integer("owner_id").references(() => users.id, { onDelete: "set null" }),
  propertyId: uuid("property_id").references(() => properties.id, { onDelete: "set null" }), roomId: uuid("room_id").references(() => rooms.id, { onDelete: "set null" }),
  guest: varchar("guest", { length: 200 }).notNull(), email: varchar("email", { length: 320 }), phone: varchar("phone", { length: 80 }),
  stay: varchar("stay", { length: 200 }).notNull(), room: varchar("room", { length: 200 }).notNull(),
  checkIn: varchar("check_in", { length: 40 }).notNull(), checkOut: varchar("check_out", { length: 40 }).notNull(), nights: integer("nights").notNull(),
  amount: varchar("amount", { length: 80 }).notNull(), status: varchar("status", { length: 30 }).notNull(),
  paymentStatus: varchar("payment_status", { length: 30 }), refundStatus: varchar("refund_status", { length: 30 }), cancelledAt: timestamp("cancelled_at", { withTimezone: true }),
  paymentProvider: varchar("payment_provider", { length: 30 }), providerOrderId: varchar("provider_order_id", { length: 120 }),
  providerPaymentId: varchar("provider_payment_id", { length: 120 }), providerRefundId: varchar("provider_refund_id", { length: 120 }),
  amountInPaise: integer("amount_in_paise"), updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [index("bookings_user_idx").on(table.userId), index("bookings_owner_idx").on(table.ownerId), index("bookings_dates_idx").on(table.roomId, table.checkIn, table.checkOut),
  uniqueIndex("bookings_order_uq").on(table.providerOrderId), uniqueIndex("bookings_payment_uq").on(table.providerPaymentId), uniqueIndex("bookings_refund_uq").on(table.providerRefundId)]);

export const payments = pgTable("payments", {
  id: serial("id").primaryKey(), bookingId: uuid("booking_id").notNull().references(() => bookings.id, { onDelete: "cascade" }),
  provider: varchar("provider", { length: 30 }).notNull(), providerPaymentId: varchar("provider_payment_id", { length: 120 }).notNull(),
  amountInPaise: integer("amount_in_paise").notNull(), status: varchar("status", { length: 30 }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [uniqueIndex("payments_provider_payment_uq").on(table.provider, table.providerPaymentId), index("payments_booking_idx").on(table.bookingId)]);

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;
