# Neon configuration

Set `DATABASE_URL` through the deployment secret store. Use Neon's pooled connection URL for the runtime backend. Use a direct connection URL only for migration tooling if the selected Neon setup requires it. Do not place connection strings in YAML, Docker images, or source control.

The pool uses `DB_POOL_MAX` (default 10), a 20-second idle timeout, and a 10-second connect timeout. Remote connections require TLS. `/api/ready` checks the connection and returns 503 until PostgreSQL responds.

Kubernetes expects a pre-created `backend-secret` containing `DATABASE_URL`, `SUPABASE_URL`, and `SUPABASE_ANON_KEY`. The checked-in manifests do not create a Secret with credentials. Set a trusted `CLIENT_ORIGIN` in the ConfigMap when the frontend is cross-origin. Configure `TRUST_PROXY` with ingress proxy addresses only when forwarded HTTPS headers are needed.
