# Sign in with Apple — setup

Guideline 4.8 requires an equivalent login option whenever an app offers a
third-party login (we offer Google). The button exists in the code
(`app/auth/sign-in/page.tsx`) but stays hidden until `NEXT_PUBLIC_APPLE_SIGNIN_ENABLED`
is set to the literal string `"true"` — default is off, no behavior change
until David flips it on.

This repo cannot do any of the steps below: they need an enrolled Apple
Developer account (seller: **Prepare To Win Kft.**, needs a D-U-N-S number)
and access to the Apple Developer / Supabase dashboards.

## 1. Apple Developer portal

1. Certificates, Identifiers & Profiles → Identifiers → **+** → register an
   **App ID** for the PowerFlow bundle ID if one doesn't already exist, and
   check **Sign in with Apple** as a capability on it.
2. Identifiers → **+** → **Services ID**. This is the OAuth client ID
   Supabase will use. Give it a reverse-domain identifier, e.g.
   `training.powerflow.signin`.
3. On that Services ID, enable **Sign in with Apple**, configure it, and add:
   - **Domains**: the Supabase project's domain, e.g. `xxxx.supabase.co`
   - **Return URLs**: `https://<SUPABASE_PROJECT_REF>.supabase.co/auth/v1/callback`
4. Keys → **+** → check **Sign in with Apple**, associate it with the App ID
   from step 1, register it, and download the `.p8` key file (one-time
   download — Apple won't let you re-download it). Note the **Key ID** and
   your **Team ID** (top-right of the portal).

## 2. Supabase

Supabase Dashboard → Authentication → Providers → **Apple**:
- **Client ID**: the Services ID from step 2 (e.g. `training.powerflow.signin`)
- **Secret Key**: Supabase can generate this for you if you give it the Team
  ID, Key ID, and the contents of the `.p8` file from step 4 — follow the
  "Sign in with Apple" instructions on that provider's config page, they
  walk through the exact JWT it needs.
- Confirm the **Redirect URL** shown there matches the Return URL you put
  in the Apple Services ID in step 3.

## 3. This app

Once the above works end-to-end from the Supabase side:

1. Set `NEXT_PUBLIC_APPLE_SIGNIN_ENABLED=true` in Vercel (and locally in
   `.env.local` if testing).
2. Redeploy. The Apple buttons appear next to the Google ones on
   `/auth/sign-in` for both the athlete and coach flows — no other code
   change needed, `app/auth/callback/route.ts` already handles any OAuth
   provider the same way.
3. Test a real sign-in on a device signed into iCloud before submitting a
   build that enables this — Apple review will try it.

No secrets for this live in the repo or were read while writing this doc.
