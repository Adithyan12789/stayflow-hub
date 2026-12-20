# MongoDB to PostgreSQL migration

The Fastify application now reads/writes PostgreSQL through Drizzle. The MongoDB driver remains only for source inspection/import; the previous MongoDB repository has been removed from the application. The original MongoDB database is not modified by either migration script.

## Data model mapping

- `users` maps by `openId`; PostgreSQL assigns integer user IDs used by the app.
- `properties`, `rooms`, and `bookings` receive deterministic UUIDs derived from the source collection and source ID, so retries produce the same IDs.
- Property ownership and room/property relationships are populated where source values match.
- Booking guest/property/room/payment fields are copied; payment records are created for source bookings with a provider payment ID and amount.
- `profiles` are linked only when their source `userId` can be resolved. Unmatched profile/foreign references are counted as failures for review.

`backend/src/inspect-mongo.ts` reports collection counts, sampled field names, indexes, and duplicate groups without printing document values. Use a read-only MongoDB account for this step. It samples up to 1,000 records per collection to discover field names; counts are exact.

## Development import

1. Back up the source database and use a separate development MongoDB account/database and empty development Neon database.
2. Run PostgreSQL migrations first: `npm --prefix backend run db:migrate`.
3. Run inspection: `npm --prefix backend run db:inspect-mongo`.
4. Run import with `MIGRATION_TARGET=development`, `NODE_ENV=development`, `MONGODB_URI`, `MONGODB_DB_NAME`, and `DATABASE_URL` set in the backend environment. Import stops if an unrecognized source collection exists.
5. Review source/target counts, the count comparison, and failure IDs; correct mappings, then rerun. Inserts use deterministic IDs and conflict-safe writes; the source remains unchanged.
6. Compare every source collection count with target counts and inspect unresolved relationships before cutover.

The importer is sequential and retryable, not a cross-database atomic transaction. Do not point it at production. Production requires a separately approved backup, write-pause/reconciliation window, verified count/relationship report, rollback point, and cutover plan. No production migration was run as part of this implementation.
