# Demo reviewer account for App Store Review

App Review needs a login that already has data in it (training log, journal,
a check-in) and the paid tier unlocked, since the free tier doesn't show
every screen.

## Create / refresh it

```
node scripts/seed-demo-reviewer.mjs
```

Needs `SUPABASE_URL` (or `NEXT_PUBLIC_SUPABASE_URL`) and
`SUPABASE_SERVICE_ROLE_KEY` in `.env.local` — **this writes to whatever
Supabase project that file points at.** For App Review the account has to
exist in production, so pointing it at prod here is intentional; just check
which project's keys are in `.env.local` before running.

Optional overrides:
```
DEMO_REVIEWER_EMAIL=appreview@powerflow.training DEMO_REVIEWER_PASSWORD=... node scripts/seed-demo-reviewer.mjs
```
If you don't set `DEMO_REVIEWER_PASSWORD`, one is generated for you.

Safe to re-run: it finds the existing account by a `coach_notes` tag, resets
its password, and replaces its sample rows — it never creates a duplicate
account.

## Where the credentials go

Written to `scripts/.demo-reviewer-credentials.local.json` (gitignored —
`*.local.json`). The password is never printed to the terminal and never
committed. Open that file locally to read it.

## Giving it to Apple

App Store Connect → your app version → **App Review Information** → check
**Sign-In required** → paste the email and password from the credentials
file into the Username / Password fields. That's the only place these
credentials need to go.
