CREATE TABLE "bookings" (
	"id" uuid PRIMARY KEY NOT NULL,
	"user_id" integer,
	"owner_id" integer,
	"property_id" uuid,
	"room_id" uuid,
	"guest" varchar(200) NOT NULL,
	"email" varchar(320),
	"phone" varchar(80),
	"stay" varchar(200) NOT NULL,
	"room" varchar(200) NOT NULL,
	"check_in" varchar(40) NOT NULL,
	"check_out" varchar(40) NOT NULL,
	"nights" integer NOT NULL,
	"amount" varchar(80) NOT NULL,
	"status" varchar(30) NOT NULL,
	"payment_status" varchar(30),
	"refund_status" varchar(30),
	"cancelled_at" timestamp with time zone,
	"payment_provider" varchar(30),
	"provider_order_id" varchar(120),
	"provider_payment_id" varchar(120),
	"provider_refund_id" varchar(120),
	"amount_in_paise" integer,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "payments" (
	"id" serial PRIMARY KEY NOT NULL,
	"booking_id" uuid NOT NULL,
	"provider" varchar(30) NOT NULL,
	"provider_payment_id" varchar(120) NOT NULL,
	"amount_in_paise" integer NOT NULL,
	"status" varchar(30) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "profiles" (
	"user_id" integer PRIMARY KEY NOT NULL,
	"display_name" varchar(80),
	"avatar_data_url" text,
	"payout_method" varchar(40),
	"payout_account" varchar(160),
	"property_photo_urls" text[],
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "properties" (
	"id" uuid PRIMARY KEY NOT NULL,
	"owner_id" integer,
	"name" varchar(200) NOT NULL,
	"location" varchar(300) NOT NULL,
	"status" varchar(20) DEFAULT 'setup' NOT NULL,
	"occupancy" integer DEFAULT 0 NOT NULL,
	"revenue" varchar(80) DEFAULT '—' NOT NULL,
	"type" varchar(100),
	"rooms" integer,
	"price" integer,
	"description" text,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "rooms" (
	"id" uuid PRIMARY KEY NOT NULL,
	"property_id" uuid,
	"number" varchar(40) NOT NULL,
	"name" varchar(200) NOT NULL,
	"stay" varchar(200) NOT NULL,
	"type" varchar(100) NOT NULL,
	"status" varchar(20) NOT NULL,
	"rate" varchar(80) NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" serial PRIMARY KEY NOT NULL,
	"open_id" varchar(255) NOT NULL,
	"name" text,
	"email" varchar(320),
	"login_method" varchar(80),
	"password_hash" text,
	"role" varchar(20) DEFAULT 'user' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"last_signed_in" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_owner_id_users_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_property_id_properties_id_fk" FOREIGN KEY ("property_id") REFERENCES "public"."properties"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_room_id_rooms_id_fk" FOREIGN KEY ("room_id") REFERENCES "public"."rooms"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "payments" ADD CONSTRAINT "payments_booking_id_bookings_id_fk" FOREIGN KEY ("booking_id") REFERENCES "public"."bookings"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "profiles" ADD CONSTRAINT "profiles_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "properties" ADD CONSTRAINT "properties_owner_id_users_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "rooms" ADD CONSTRAINT "rooms_property_id_properties_id_fk" FOREIGN KEY ("property_id") REFERENCES "public"."properties"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "bookings_user_idx" ON "bookings" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "bookings_owner_idx" ON "bookings" USING btree ("owner_id");--> statement-breakpoint
CREATE INDEX "bookings_dates_idx" ON "bookings" USING btree ("room_id","check_in","check_out");--> statement-breakpoint
CREATE UNIQUE INDEX "bookings_order_uq" ON "bookings" USING btree ("provider_order_id");--> statement-breakpoint
CREATE UNIQUE INDEX "bookings_payment_uq" ON "bookings" USING btree ("provider_payment_id");--> statement-breakpoint
CREATE UNIQUE INDEX "bookings_refund_uq" ON "bookings" USING btree ("provider_refund_id");--> statement-breakpoint
CREATE UNIQUE INDEX "payments_provider_payment_uq" ON "payments" USING btree ("provider","provider_payment_id");--> statement-breakpoint
CREATE INDEX "payments_booking_idx" ON "payments" USING btree ("booking_id");--> statement-breakpoint
CREATE INDEX "properties_owner_idx" ON "properties" USING btree ("owner_id");--> statement-breakpoint
CREATE INDEX "properties_status_idx" ON "properties" USING btree ("status");--> statement-breakpoint
CREATE INDEX "rooms_property_idx" ON "rooms" USING btree ("property_id");--> statement-breakpoint
CREATE INDEX "rooms_status_idx" ON "rooms" USING btree ("status");--> statement-breakpoint
CREATE UNIQUE INDEX "users_open_id_uq" ON "users" USING btree ("open_id");--> statement-breakpoint
CREATE UNIQUE INDEX "users_email_uq" ON "users" USING btree ("email");