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

## Keep the free database awake

Add repository secrets `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY`. The `Keep Supabase awake` workflow then pings the database once a day.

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
