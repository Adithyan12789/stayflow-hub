# StayFlow Hub

StayFlow Hub is a Next.js App Router frontend with React 19 and a Fastify + tRPC backend. The backend uses Drizzle ORM with PostgreSQL (Neon is the managed production target). MongoDB is retained only as a source for the guarded, non-destructive data import; the application runtime no longer reads or writes MongoDB.

## Local development

1. Install dependencies: `npm run install:all`.
2. Copy `.env.example` to `.env` and supply a **development** PostgreSQL URL plus your Supabase URL and public anon/publishable key. For local processes, also copy `backend/.env.example` and `frontend/.env.example` to their `.env` files and set those values.
3. In `backend/`, apply migrations with `npm run db:migrate`.
4. Start the backend and Next.js frontend from the repository root with `npm run dev`.

The backend serves `/api/health` for process health and `/api/ready` for PostgreSQL readiness. Next.js rewrites `/api` to port 5000. Production frontend requests reach the backend through the Next.js server and Kubernetes Ingress. Set `TRUST_PROXY` to trusted ingress IPs only when forwarding HTTPS headers.

Authentication uses Supabase Auth email/password. The frontend sends Supabase access tokens to tRPC, and the backend validates them with Supabase Auth before resolving the app user. Enable email/password in the Supabase project and configure allowed site URLs for the app. Keep the service role key out of this application; only the public anon/publishable key is used.

## Checks

- `npm run typecheck` checks backend and frontend TypeScript.
- `npm run lint` runs backend ESLint.
- `npm run build` type-checks and builds both applications.
- `npm run test` runs offline backend tests. The credential-dependent Razorpay API test is excluded; do not run it with production credentials.

## Data migration

Keep the MongoDB source intact. First run `npm --prefix backend run db:inspect-mongo` with read-only MongoDB credentials. Apply PostgreSQL migrations to an empty development database, then run the import only with `MIGRATION_TARGET=development` and `NODE_ENV` other than `production`. The importer uses deterministic IDs and conflict-safe inserts so retries are possible. Review source/target counts and failed-record summaries before cutover. Production migration, write freeze, backup, and cutover require a separate approved maintenance plan.

## Architecture and operations

- [Backend/API architecture](docs/architecture/backend-architecture.md)
- [Database schema and ownership](docs/database/schema.md)
- [MongoDB to PostgreSQL migration](docs/migration/mongodb-to-postgresql.md)
- [Fastify migration notes](docs/migration/express-to-fastify.md)
- [Docker setup](docs/deployment/docker-setup.md)
- [Neon configuration](docs/deployment/neon-configuration.md)
- [Authentication and security](docs/security/authentication.md)

Kubernetes manifests are templates. Supply `DATABASE_URL`, `SUPABASE_URL`, and `SUPABASE_ANON_KEY` through the pre-created `backend-secret`; do not commit credentials. The Docker publish workflow runs checks before building images; it does not deploy them.
