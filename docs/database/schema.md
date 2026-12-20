# Database schema

Drizzle schema source is `backend/drizzle/schema.ts`; committed SQL is under `backend/drizzle/migrations/`. PostgreSQL is the application source of truth. Neon is the managed target; local PostgreSQL can be used for development.

| Table | Purpose | Relationships |
|---|---|---|
| `users` | OAuth and email/password identities, role, sign-in timestamps | Parent for profiles, owned properties, and bookings |
| `profiles` | Payout and profile fields | One-to-one with users; cascades on user deletion |
| `properties` | Host stay catalog and status | Optional owner user; indexed by owner and status |
| `rooms` | Rooms and displayed rates | Optional property; unique property/room number |
| `bookings` | Guest booking lifecycle and provider identifiers | Optional guest, owner, property, and room references |
| `payments` | Captured provider payment records | Booking child; unique provider/payment ID |

`bookings` keeps the original display strings for dates, amounts, stay, and room while relational IDs provide ownership and joins. Before adding stricter foreign-key requirements, inspect actual MongoDB records for missing links. Booking creation locks the room row and checks overlapping active reservations in a transaction. Payment provider IDs are unique to make webhook retries safe.

Collection import ownership is explicit: `users` owns identity; `properties` owns host catalog data; `rooms` belongs to properties when a matching stay exists; `bookings` references user/property/room where the source mapping is unambiguous; `profiles` belongs to a user. Unmatched references must be reviewed from importer failure/count reports, not silently guessed.

## Migrations

Generate SQL with `npm run db:generate`, inspect the SQL, and apply with `npm run db:migrate`. Never use schema push against production. `DATABASE_URL` must point to a development target for this project phase.
