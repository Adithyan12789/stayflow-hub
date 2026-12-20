# API architecture

The UI uses typed tRPC procedures at `/api/trpc`; input schemas are Zod and the frontend imports `AppRouter` for inferred client types. REST routes remain for OAuth and local email/password auth, health/readiness, scheduled cleanup, the storage proxy, and Razorpay webhooks.

Public reads are limited to availability checks and current-user lookup. Property and room workspace catalogs, profile and guest operations require a session. Property/booking administration requires an admin role; hosts see and edit records scoped to their authenticated owner ID. Do not add a public mutation that accepts an owner or user ID from the client.

Razorpay signatures use constant-time HMAC comparison. Captured-payment state is checked with the provider and matched to the booking amount before status changes are committed. Webhook writes are idempotent through provider ID uniqueness and conflict-safe payment records.
