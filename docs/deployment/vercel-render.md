# Vercel frontend and Render backend

## Vercel

Create a Vercel project from this repository and set **Root Directory** to `frontend`. Keep the Next.js framework preset and default Next.js build settings.

Add these project environment variables for Production and Preview as needed:

- `BACKEND_URL`: the public HTTPS URL of the Render backend, without a trailing slash.
- `NEXT_PUBLIC_SUPABASE_URL`: the Supabase project URL.
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`: the Supabase anon/publishable key.

The `NEXT_PUBLIC_` values are embedded in browser code at build time. Redeploy the frontend after changing them. Do not put Supabase service-role keys in Vercel frontend variables.

## Render

Create a Blueprint from `render.yaml`, or create a Node web service with root directory `backend`, build command `npm ci && npm run build`, start command `npm start`, and health check path `/api/ready`.

Set `DATABASE_URL`, `SUPABASE_URL`, `SUPABASE_ANON_KEY`, and `CLIENT_ORIGIN` in the Render backend service. Set `CLIENT_ORIGIN` to the canonical Vercel production origin, such as `https://your-project.vercel.app`, with no path. Add Razorpay environment variables when payment processing is configured. Render provides `PORT` to the service.

## Supabase Auth

Enable Email auth in Supabase. Set the production site URL and allowed redirect URLs to the Vercel domain in Supabase Auth URL configuration. Repeat for Preview domains if previews need sign-in.

## Local files

The root `.env` is for Docker Compose. For local `npm run dev`, use `frontend/.env` and `backend/.env` (or `.env.local` for Next.js). These files are ignored by Git. They do not configure Vercel or Render; set hosted values in those service dashboards or import the example env files there.
