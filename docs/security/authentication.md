# Authentication and security

Email/password authentication is handled by Supabase Auth. The browser stores Supabase access and refresh tokens and sends the access token as a bearer token to tRPC. Fastify validates each access token through the Supabase Auth user endpoint using only the public anon/publishable key. Never expose a Supabase service role key. The app maps Supabase user IDs to its local user table and links existing records by email on first sign-in to retain app data and roles.

The API distinguishes unauthenticated users (401/UNAUTHORIZED) from signed-in users without admin permission (403/FORBIDDEN). Property administration and full booking lists require admin role. Host changes are filtered by the authenticated owner ID, and guest operations are scoped to the guest ID. Never accept a user/owner ID from client input for these checks.

CORS accepts only `CLIENT_ORIGIN` and entries in comma-separated `CORS_ORIGINS`. Same-origin requests need no CORS allowance. Do not use wildcard origins with credentials.

Supabase applies its configured auth limits to login and signup; Fastify limits requests per client IP globally. When behind an ingress, configure only trusted proxy addresses so rate-limit keys cannot be forged through arbitrary forwarded headers.

## Credential rotation

The previous Kubernetes configuration contained a database credential in a tracked file. Treat it as exposed. Rotate/revoke that MongoDB database user in the provider console if it is still valid, create a new least-privilege credential, update the approved secret store, and remove the credential from Git history according to repository policy. Deleting the current manifest line does not remove the credential from earlier commits. The runtime requires separately managed Neon `DATABASE_URL`, `SUPABASE_URL`, and `SUPABASE_ANON_KEY`; do not put them in YAML or commit them.

## Payment/webhook checks

Razorpay payment signatures are compared with constant-time HMAC checks. The server fetches the provider payment and validates captured state and amount before confirming a booking. Webhooks require a signature over the raw body. Provider IDs are unique in PostgreSQL and repeated events use idempotent writes. Never use frontend checkout success alone to mark a booking paid.
