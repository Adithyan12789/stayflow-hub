# Backend architecture

## Current implementation

StayFlow is a modular monolith. Fastify owns HTTP lifecycle, routing, logging, CORS, cookies, and graceful shutdown. The `@trpc/server` Fastify adapter serves the existing router at `/api/trpc`, so frontend procedure names and inferred types remain shared. REST endpoints remain for health/readiness, login/signup, OAuth callback, signed storage redirects, Razorpay webhooks, and scheduled cleanup.

Fastify is configured with a 50 MiB request body limit. Raw request bytes are captured only for the Razorpay webhook routes so the HMAC is checked against the signed payload. Proxy forwarding is disabled by default; set `TRUST_PROXY` to the trusted proxy IPs/CIDRs before relying on forwarded protocol headers.

## Request path

```mermaid
flowchart LR
  Browser --> Ingress["Ingress / Next.js server"]
  Ingress --> UI["Next.js App Router + React 19"]
  UI --> Supabase["Supabase Auth"]
  UI --> Fastify
  Fastify --> Supabase
  Fastify --> TRPC["tRPC procedures"]
  Fastify --> REST["Auth, health, webhook, storage"]
  TRPC --> Drizzle["Drizzle repositories"]
  Drizzle --> Neon["PostgreSQL / Neon"]
```

The frontend continues using the tRPC React/TanStack Query client. No GraphQL, gRPC, gateway product, or microservice layer was added.

## Maintaining the server

`src/index.ts` registers plugins before routes and stops accepting requests before closing the PostgreSQL pool on SIGTERM/SIGINT. `/api/health` only reports process health; `/api/ready` checks PostgreSQL and returns 503 on failure. For local debugging, run `npm run dev` in `backend/`, inspect Fastify structured logs, and check `/api/ready` before diagnosing frontend data calls.
