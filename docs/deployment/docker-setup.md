# Docker setup

Docker Compose runs the Fastify backend and standalone Next.js Node server. MongoDB is an optional source container under the `migration-source` profile and is not a runtime dependency for the app. Neon is external; no PostgreSQL container is started. The frontend listens on port 3000 and rewrites `/api` requests to the backend service. Set `SUPABASE_URL` and `SUPABASE_ANON_KEY` in the root `.env` before building; Compose passes them to the backend and into the frontend build.

Copy `.env.example` to `.env`, set a development `DATABASE_URL`, `SUPABASE_URL`, and `SUPABASE_ANON_KEY`, then run `docker compose up --build`. The backend readiness health check requires PostgreSQL; the frontend waits for backend health. The migration source can be started separately with `docker compose --profile migration-source up mongo`.

The backend image uses Node 22, runs as the non-root `node` user, and exposes readiness at `/api/ready`. Add GitHub Actions secrets `SUPABASE_URL` and `SUPABASE_ANON_KEY` so the frontend image gets its public Supabase configuration. Set the same keys in the Kubernetes `backend-secret`; production images are built and pushed by GitHub Actions after build and offline test checks, but the workflow does not deploy.
