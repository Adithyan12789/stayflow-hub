# Express to Fastify migration

The server entry point now uses Fastify 5. tRPC 11 has a supported Fastify adapter, so the existing `appRouter`, procedure names, Zod inputs, SuperJSON transformer, and frontend typed client remain in place. Express-specific app middleware was removed from the active backend. The frontend is served by Next.js App Router.

Routes were ported to Fastify handlers and plugins: CORS, cookie parsing, URL-encoded forms, static serving, and raw-body capture for Razorpay. The API port remains 5000. Health/readiness endpoints and graceful shutdown are implemented. The Next.js server rewrites `/api/` to the backend.

Smoke-check with `/api/health`, `/api/ready`, and a tRPC `auth.me` request. Browser checks should cover cookies through the local Next.js rewrite and production ingress. Do not trust `X-Forwarded-*` unless `TRUST_PROXY` names the real ingress addresses.
