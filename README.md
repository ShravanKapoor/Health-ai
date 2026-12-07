# Health.AI

A calorie-first health website with a frosted-glass look and lots of motion. Built with Next.js, Supabase and free services only.

**Phase 0 (this version):** animated homepage, sign up / log in (email or Google), password reset, onboarding that works out daily calorie and macro targets, and a protected dashboard.

## Run it locally

```bash
npm install
cp .env.example .env.local   # then fill in the values
npm run dev                  # http://localhost:3000
```

Without Supabase keys the homepage still works and sign-in shows a setup note. While `npm run dev` is running you can also preview the signed-in screens with sample data at http://localhost:3000/preview/onboarding and http://localhost:3000/preview/dashboard (these pages don't exist in production).

## Connect Supabase (free)

1. Create a project at [supabase.com](https://supabase.com) (Free plan).
2. **SQL Editor:** paste and run `supabase/migrations/0001_profiles_and_goals.sql`.
3. **Project Settings > API:** copy the Project URL and the publishable key into `.env.local` as `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.
4. **Authentication > URL Configuration:** set Site URL to your live URL and add `http://localhost:3000/**` and `https://<your-site>/**` to Redirect URLs.
5. **Google login (optional):** Authentication > Providers > Google. Create an OAuth client in Google Cloud Console with the redirect URL Supabase shows you. Then set `NEXT_PUBLIC_GOOGLE_AUTH=on` and redeploy; the Google button stays hidden until you do.
6. **Emails:** Supabase's built-in mailer is for testing only (a few emails an hour). For real users, add a free [Resend](https://resend.com) account under Authentication > SMTP Settings.

## Deploy (free)

**Vercel (recommended):** import the GitHub repo, add the three environment variables from `.env.example` (with `NEXT_PUBLIC_SITE_URL` set to the Vercel URL) and deploy. Every push to `main` deploys; every pull request gets a preview link.

**Render (alternative):** New > Web Service, build command `npm ci && npm run build`, start command `npm start`, same environment variables. The free plan sleeps after 15 idle minutes and takes about a minute to wake.

## Production safety

- **Database setup:** run every file in `supabase/migrations/` in order in the SQL Editor (each is safe to re-run). `0003_safety.sql` adds rate limiting, self-service account deletion and the keep-awake ping.
- **Backups:** nightly encrypted dumps via GitHub Actions. Setup and restore steps: [docs/backups.md](docs/backups.md).
- **Keep the free database awake:** add repository secrets `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY`; the `Keep Supabase awake` workflow calls a tiny function daily.
- **Rate limiting:** sign-in, sign-up, password reset, food search, saving and data export are limited per person and per IP, shared across servers through Postgres. Set `RATE_LIMIT_SECRET` (any long random string) in Vercel so signed-out limits are shared too; without it they are per server instance.
- **Error monitoring:** set `SENTRY_DSN` (free Sentry Developer plan) in Vercel. Server and browser errors are reported with the page path only, never form contents. Without it, errors still go to Vercel's logs.
- **Your data:** people can download everything (Settings > Download my data) or delete their account, which cascades to every table. New tables must reference `auth.users ... on delete cascade`, turn on RLS (a unit test checks both) and be added to `USER_TABLES` in `src/lib/account.ts`.
- **Headers:** strict per-request CSP with nonces, HSTS, no framing, `nosniff`, a tight Permissions-Policy.
- **Legal:** `/privacy` and `/terms`. Set `NEXT_PUBLIC_CONTACT_EMAIL` so they show a contact address.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Local dev server |
| `npm test` | Unit tests (calorie maths, safe redirects) |
| `npm run lint` / `npm run typecheck` | Code checks |
| `npm run build` | Production build |

## How it's built

- `src/proxy.ts` refreshes the Supabase session on every request and sends signed-out visitors from `/dashboard` and `/onboarding` to `/login`.
- `src/lib/dal.ts` verifies the user again on the server before any data is read.
- Row-level security in Postgres means each user can only read their own rows.
- `src/lib/nutrition.ts` holds the target maths (Mifflin-St Jeor BMR, activity factor, goal adjustment, macro split).
- Motion: Motion (springs, layout and page animations), GSAP ScrollTrigger (homepage scroll story), Lenis (smooth scroll). Everything respects the "reduce motion" setting.

Health.AI gives general guidance, not medical advice.
