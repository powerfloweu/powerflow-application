# PowerFlow — Project Memory

This file is read by Claude Code at the start of every session and rendered on
the **Roadmap** tab of the master admin page (`/admin/master`). Update it as
work progresses to keep both Claude and the dashboard in sync.

## Status legend

- `[ ]` — Todo
- `[~]` — In progress
- `[x]` — Done

The parser at `app/api/admin/roadmap/route.ts` reads `### Section` headers and
`- [x|~| ] item` lines under the `## Roadmap` heading. Don't change the
heading structure without updating the parser.

## Roadmap

### Payments & Tiers
- [x] Stripe payment for all three tiers (opener / second / pr) with upgrade options

### Coach AI
- [x] Clarice voice install
- [x] Voice selector for Coach AI
- [x] Coach dashboard (replace "just select an athlete" with a real dashboard)
- [x] Monthly check-in simulation

### Coach features
- [x] Coach can suggest a library tool to an athlete (`tool_suggestions` table, POST /api/coach/suggest-tool)
- [x] Athlete sees coach tool suggestion as a card on Today page, tapping opens the tool directly
- [x] Mobile bottom sheet drag-to-expand (handle is live drag target, snaps to 90vh or closes)
- [x] Mobile check-in rows tappable — expands to show all 5 scores + Biggest Win / Challenge / Focus
- [x] Coach athletes sheet shows full check-in text answers (no truncation)

### Athlete experience
- [x] Coach AI one-time nudge cron — PR-tier athletes who haven't used Coach AI after 7 days get a push notification (fires once only, marks `coach_ai_nudge_sent_at`)

### Analytics & feedback
- [x] Tool usage tracking — `tool_usage` table, POST /api/tools/track fires on library tool open
- [x] Admin Tool Usage tab (◈) — per-tool open counts, last 30d, last used
- [x] In-app feedback survey — fires at day 30 (everyone), then 30d after each submission (rounds 2 & 3); role-specific questions; WTP + NPS; results in admin Surveys tab (◉)

### Public-facing / marketing
- [x] Coaches page — Clarice and Kate have individual Google Form apply links
- [x] `/coaches` accessible to unauthenticated users (proxy.ts exact-match fix)
- [x] Onboarding `?coach=` URL param survives Google OAuth and pre-selects the right coach
- [x] Demo pages — guided auto-play presentations for athlete and coach demos
- [x] Coach demo — callout arrows, phone glow, interactive pricing calculator
- [x] Seminar sign-up form (`/seminar`) — public, topic picks, 20-person cap + waitlist, admin Seminar tab (◐)
- [x] Seminar confirmation email + self-service `/seminar/manage/[token]` (change topics, cancel, auto-promote waitlist)

### Localization
- [x] Hide languages that are not translated yet (ES, FR hidden until complete — use READY_LOCALES)
- [ ] Ask someone for Hungarian translation
- [x] Fix national flags on coach language selector (fixed by hiding incomplete locales)

### Admin / Tools
- [x] Move AI Insights to Dev Tools
- [x] Admin Surveys tab — all survey responses with summary stats, collapsible per-response detail

### Guides
- [x] Athlete & coach printable guides updated with monthly check-ins, tool suggestions, push notifications
- [x] Interactive guide updated with same + demo CTA card linking to /demo/athlete or /demo/coach

### Suggested fixes & cleanup
- [ ] Replace the create-next-app boilerplate README with real project docs
- [x] Consolidate duplicate `next.config.js` and `next.config.ts` into one file
- [ ] Refresh the docstring at the top of `app/admin/master/page.tsx` (lists only 5 tabs; we now have 11+)
- [ ] Split `app/admin/master/page.tsx` (3000+ lines) into per-tab files under `app/admin/master/tabs/`
- [x] Add a basic test setup (vitest + unit tests + GitHub Actions CI)

### Security & hardening
- [x] Stop accepting `ADMIN_PASSWORD` via URL query param in `app/api/admin/all-results` and `app/api/admin/results` (leaks into logs)
- [x] Add TOTP 2FA gate to `/admin/master` (Google Authenticator, RFC 6238, 4 h HttpOnly session cookie)
- [x] Consolidate inconsistent admin auth in `/api/admin/*` into one shared `requireAdmin()` helper
- [x] Add per-user rate limiting on AI endpoints (`lib/rateLimit.ts` on `/api/chat`, `/api/tts`, `/api/chat/summarize`)

### Code quality
- [x] Remove `PowerFlow course _ AI.zip` from repo root
- [ ] Audit `/scripts/` and `/handoff/` folders — archive or delete unused files
- [x] Strip stray `console.log` calls — down to 5 (was ~19)
- [x] Audit `as any` / unchecked casts — down to 1 (was ~59)

### Dev experience
- [x] Add `"typecheck": "tsc --noEmit"` script to `package.json`
- [ ] Add Husky + lint-staged for pre-commit lint/typecheck

### Accessibility
- [ ] Add `aria-label`s to icon-only buttons across `app/components/`

### Push notifications
- [x] Create `public/manifest.webmanifest` (referenced in `app/layout.tsx` but missing — 404 in prod)
- [x] Add a service worker (`public/sw.js`) and register it on app load
- [x] Generate VAPID keys and add `NEXT_PUBLIC_VAPID_PUBLIC_KEY` + `VAPID_PRIVATE_KEY` env vars
- [x] Install `web-push`, add `push_subscriptions` table in Supabase, create `/api/push/subscribe` endpoint
- [x] Build a sender (e.g. `/api/push/send` or cron) that calls `webpush.sendNotification` for check-in reminders and broadcasts

## Medium-term tasks
These are the next meaningful features after quick wins are done.

- **Monthly check-in simulation** — let coaches trigger/preview a monthly check-in for an athlete without waiting for the real date
- **Per-user rate limiting on AI endpoints** — sliding-window limiter (Vercel KV or in-memory) on `/api/chat`, `/api/tts`, `/api/coach/*`
- **Split `admin/master/page.tsx`** — 3000+ lines; move each tab into `app/admin/master/tabs/<tab>.tsx`
- **Clarice voice install** — add Clarice as a selectable Coach AI voice (ElevenLabs voice ID needed)
- **Hungarian translation** — find someone to translate remaining i18n keys

## Session log

### 2026-12-18 — conductor/315cb0b9 (App section on the home page)
- `app/page.tsx`: new `AppSection` (`id="app"`) between the hero and the
  application form, plus a "See the app ↓" button in the hero. Three tier cards
  (Opener / Second / PR) with two demo-athlete screenshots each, prices read
  from `lib/stripePricing.ts`, EN descriptions from `lib/plan.ts`, tool
  placement per `lib/toolTiers.ts`; "also inside" row; desktop coach dashboard
  with /demo links; "Start free" → /auth/sign-in, "Compare tiers" → /tiers.
  EN/DE/HU copy in the existing `copy` object; EN/DE/HU pills in the section
  share the form's `lang` state. Form untouched.
- Screenshots: `public/app-shots/*.jpg`, pre-cropped (no status bar, demo
  control bar or dev badge), demo athlete only, taken from the one-page site
  mockup; the guides keep the originals in `public/guide-assets/`.
- `app/tiers/page.tsx` now follows `lib/toolTiers.ts`: relaxation audio in
  Opener, squat/bench/deadlift visualizations + resource activation and
  affirmations in Second, barrier work / error correction / competition-day
  visualization in PR. Cards stack below 640px on screen (PR card was cut off).
- Kate Cohen-Maher stays `hidden: true` in `lib/coaches.ts` (Dávid, 2026-12-18:
  leave her hidden, do not delete).
- Follow-up same day (main): from `lg` up each tier is its own row (text left,
  two phones right at ~270px) so the screenshots are readable and the price
  stays on one line; both phones in a row share one aspect ratio.
- Migration `20261105_training_sets.sql` was applied to prod on 2026-12-18 and
  main (363a9aa) deployed, so set logging, account deletion, `/privacy` and
  `/terms` (drafts) are live; `set_logging_pilot` is still off for everyone.

### 2026-11-05 — conductor/e2ab2be0 (pilot set logging)
- **`training_sets`** table (`supabase/migrations/20261105_training_sets.sql`,
  not yet applied to prod): FK to `training_entries` (cascade) + denormalized
  `user_id` for RLS, same own/coach-read policy pattern as `training_entries`.
  Columns: exercise (free text, no enum), load_kg, sets, reps, rpe (5–10 in
  0.5 steps, CHECK constraint), bar_speed_mps, note — plus unused
  target_rpe/planned_load_kg/plan_item_id for a later plan-vs-actual job.
- **Pilot flag**: `profiles.set_logging_pilot`, same shape as `lifestyle_beta`
  — added to `/api/me` SELECT_COLS, NOT patchable; default false everywhere,
  not set for anyone. David turns it on by hand for Niina/Katja/Carole/Marthe.
- **API**: `app/api/training/sets/route.ts` (GET by entry_id, POST, DELETE —
  separate from `training/entries` since that route has no PATCH/DELETE).
  POST 403s unless the caller's `set_logging_pilot` is true; validates ranges
  via `lib/training.ts` `validateTrainingSet`; checks the journal entry being
  attached to belongs to the caller.
- **Athlete UI**: collapsible "Today's sets" block (`TodaysSets` in
  `app/(app)/journal/page.tsx`) inside `TrainingJournalForm`, wired only at
  the today call site (`showSets={!!profile?.set_logging_pilot}`) — not
  `PastDateForm`. Quick-pick squat/bench/deadlift buttons + free text, "Add
  set" and "Repeat last set" (reposts the prior set's exercise/load/reps/rpe).
- **Coach view**: `app/coach/page.tsx` `TrainingLogTab` (now takes `client`,
  not just `trainingThisWeek`) shows a per-entry sets list under each day in
  the existing Daily Log, plus a "Recent top sets" strip above it
  (`topSetsPerExercise` in `lib/training.ts`). Both read-only, hidden unless
  `client.setLoggingPilot`. Bulk fetch in `app/api/coach/athletes/route.ts`
  only queries `training_sets` for athletes with the flag on.
- Verified: `npm run typecheck` clean, `npm test` 344/344 (17 new in
  `lib/training.test.ts` — validation + top-set-per-exercise).
- Next: David applies the migration to prod, flips `set_logging_pilot` for
  the 4 pilot athletes, lets a few weeks of real data accumulate. No plan
  editor or RPE-gap alerts yet — that's the follow-up job once data exists.

### 2026-11-04 — conductor/b8bb5720 (App Store readiness, ticket 3 parts 2+3)
- **Sign in with Apple (4.8)**: Apple button next to Google on `/auth/sign-in` for both
  athlete and coach, gated by `isAppleSignInEnabled()` (`lib/authConfig.ts`, checks
  `NEXT_PUBLIC_APPLE_SIGNIN_ENABLED === "true"`) — off by default, zero visual change
  until David sets the var. `docs/APPLE-SIGNIN-SETUP.md` lists what he must do once Apple
  Developer enrollment (Prepare To Win Kft.) is done: Services ID, Sign in with Apple key,
  Supabase provider config, return URLs.
- **Demo reviewer account**: `scripts/seed-demo-reviewer.mjs` — idempotent (tags the
  profile via `coach_notes`, resets password + sample rows on re-run instead of
  duplicating), paid tier, credentials from `DEMO_REVIEWER_EMAIL`/`DEMO_REVIEWER_PASSWORD`
  env or generated, written only to gitignored `scripts/.demo-reviewer-credentials.local.json`
  (`*.local.json` added to `.gitignore`), never printed/committed. Pure data-builders split
  into `scripts/seed-demo-reviewer.lib.mjs` so they're unit-testable without hitting
  Supabase. `docs/APP-REVIEW-DEMO-ACCOUNT.md` covers running it and handing credentials to
  App Store Connect. Not run against any database — this worktree has no `.env.local`.
- Both verified: `npm run typecheck` clean, `npm test` 327/327 (8 new).
- Next: David runs the seed script once `.env.local` points at prod, pastes the demo
  credentials into App Store Connect; Apple sign-in stays off until enrollment finishes.

### 2026-08-18 — main (seminar sign-up)
- **`/seminar`** — public, unauthenticated sign-up for "Mental Performance for Coaches",
  3 Oct 2026 10:00 CEST, 60–90 min. Collects name/email/country/context plus the seven
  topics; also polls workshop-vs-seminar format and written-vs-video follow-up, both of
  which are still undecided. Cap 20 → waitlist; min 10 is an owner-only go/no-go gauge.
- **Public-route defences**: per-IP rate limit (5/5min), off-screen honeypot (200 + no
  write), whitelist validation dropping unknown ids, unique index on (slug, lower(email)).
  A repeat sign-up returns the existing status instead of an error.
- **`seminar_signups`** has RLS on with **no policies** — service-role only, so a leaked
  anon key yields nothing. Migration applied to prod and verified end-to-end.
- `lib/seminar.ts` is the single source of truth (config, topics, capacity, validator),
  19 tests. Admin **Seminar tab (◐)** shows go/no-go, counts, topic-demand chart and
  per-person detail with status moves.
- Open with Dávid: it's a **Saturday at 10:00**, not the "Wed evening ≤6pm" in his notes;
  and "App / upgraded coach's guide / testimonials" from the brief are not on the page yet
  — unclear whether they're attendee perks, agenda items or separate marketing work.
- **2026-08-20 follow-up**: confirmation email to the registrant now sent (waitlist gets
  different wording), carrying a personal `/seminar/manage/<token>` link where they can
  change topics/format or cancel. Cancelling a booked place auto-promotes the
  longest-waiting person and emails them. A cancelled person who signs up again
  reactivates their row. `manage_token` is separate from `id`; name/email are not
  editable there (a leaked link must not become account takeover). Email bodies live in
  `lib/seminarEmails.ts` with 13 tests.
- Still not built: page and emails are English-only.

### 2026-07-06 — main (lifestyle guide beta)
- **/life section (beta)** — Dávid's personal operating system prototype, gated by `profiles.lifestyle_beta` (true only for his two accounts). Tabs: Today (values strip, due check-in quick-taps, workout logger, weight + one-tap meal macros), Plan (week stepper, structure editor, history), Check-in, Trends, Setup.
- **Adaptive check-in cadence** (`lib/life.ts`, 14 tests): daily items daily; weekly items every 7d, but two consecutive below-threshold scores → focus mode (every 3d) until one good score recovers it.
- **Data**: `lifestyle_config/plans/workouts/checkins/body_log` tables (migration 20260706, applied + seeded — his 3-week 7/5/3 wave block loaded). Owner-only RLS.
- **API**: `/api/life/{config,plan,workouts,checkins,body}`, all flag-gated and write-checked. `lifestyle_beta` exposed via /api/me; Life card on You page links to /life.
- Earlier same session: coach notified of journal entries + post-comp reflections (`notifyCoachOfActivity`); coach variant of the notification-permission banner.
- Next: Dávid fills in values + meals in Setup, uses it for a week; then consider a push reminder for due check-in items and a "kcal vs target" trend.

### 2026-07-02 — main (professionalism hardening)
- **Data layer honesty**: `dbPatch` now uses `return=representation` and returns false on zero-row matches; `dbPatch`/`dbDelete` strip a redundant `eq.` prefix and log loudly (root cause of the meet-reflections silent data loss — `id=eq.eq.<uuid>`). ~20 API routes now check write results and return HTTP 500 instead of a fake `{ ok: true }`. Stripe webhook handlers throw on failed patches so Stripe retries.
- **No more silent failures**: replaced all 68 empty `.catch(() => {})` with logged catches (per-file context label); awaited previously fire-and-forget `sendEmail`/`sendPushToUser` calls in serverless routes; PostCompReflection shows "Save failed — tap to retry".
- **Security**: Make.com webhook URL → `APPLY_WEBHOOK_URL` env; `/api/coach/suggest-tool` now verifies the athlete belongs to the coach; new `lib/rateLimit.ts` (Upstash Redis REST or in-memory fallback) applied to `/api/chat` (20/min), `/api/tts` (60/min), `/api/chat/summarize` (10/min); enabled RLS on all 33 tables earlier in the session.
- **Tests + CI**: added vitest with tests for `buildMatchQuery` (covers the eq.eq. bug) and the rate limiter; `.github/workflows/ci.yml` gates typecheck + tests on push/PR (lint reported non-blocking until ~19 pre-existing errors are burned down); eslint now ignores `.claude/`, `supabase/`, `public/`.
- **Reproducible schema**: `supabase/migrations/00000000000000_baseline_schema.sql` reconstructs the full production schema (33 tables, 41 FKs, 34 indexes, RLS + 74 policies) via the Management API + `pg_get_constraintdef`; verified against a clean Postgres 16 (builds clean + idempotent). Adds migrations/README.
- **Coach page split (started)**: extracted `app/coach/model.ts` (types, computeClient, flag constants) and `app/coach/helpers.ts` (pure helpers); page.tsx 4,252 → 3,915 lines. Follow-up: extract ClientCard, MobileAthleteSheet, CoachHomePanel.
- Next: burn down the ~19 lint errors so CI lint can become a hard gate; continue coach-page component extraction; split `admin/master/page.tsx`.

### 2026-06-24 — main
- Fixed mental tests bug: logged-in athletes were auto-skipped past the intro page (setPage(1) in /api/me effect), leaving gender=null and causing submit to silently do nothing. Fixed in ACSI, CSAI, and Self-Awareness tests by removing setPage(1) — name/email still auto-fill but user must pick gender before starting.
- NavBar Sign In link now passes ?next= pointing to current path, so clicking it from a test page returns the user to the test after auth.
- Post-competition reflection: new meet_reflections table (athlete_id, meet_date, answers JSONB). Athletes see a 5-question reflection card on Today page for 7 days after their meet (questions from w16-post-meet course module). Coach sees all past reflections in the athlete's Profile tab under "Competition Reflections". API at /api/meet-reflections (GET single/list, POST upsert-merge).
- Next: deploy migration (already ran via Management API), have athletes test the reflection card, confirm coach view works.

Append a short note at the end of each working session: date, branch, what
changed, and what's next. Newest entries on top.

### 2026-06-02 — main
- Coaches page: Clarice & Kate apply links; /coaches open to unauthenticated users (proxy.ts fix); ?coach= param survives OAuth.
- Tool usage tracking: tool_usage table, /api/tools/track, admin Tool Usage tab.
- Coach AI nudge: one-time push to PR-tier athletes who haven't used AI after 7 days.
- Coach tool suggestions: tool_suggestions table, POST /api/coach/suggest-tool, GET/PATCH /api/me/tool-suggestions, SuggestToolSection in coach ProfileTab, violet card on athlete Today page.
- In-app feedback survey: survey_responses table, /api/survey, SurveyModal (fires on next login for everyone, then 30d apart for rounds 2–3), role-specific open-ended questions, WTP + NPS.
- Admin Surveys tab with summary stats and collapsible response cards.
- Demo pages: guided auto-play presentation for coach demo (12 steps, callout arrows, phone glow, interactive pricing calculator with team size slider).
- Mobile fixes: BottomSheet drag-to-expand, tappable check-in rows with full text, athletes/page.tsx check-in text no longer truncated.
- Guides: athlete & coach printable + interactive guides updated with monthly check-ins, tool suggestions, push notifications, demo CTA.
- Next: monthly check-in simulation, per-user AI rate limiting, Clarice voice, Hungarian translation.

### 2026-05-13 — main (continued)
- Coach dashboard revamp: mobile home (greeting, 3-tile strip, priority/stable sections, MobileAthleteSheet), desktop home (CoachHomePanel with stats + attention list + activity feed), sticky athlete header, sidebar sparklines + grouped Priority/Stable sections.
- 4-tab coach bottom nav (Home/Athletes/Activity/You) + new /coach/athletes and /coach/activity pages.
- Broadcast push notifications on publish (fire-and-forget, tag dedup).
- AI voice selector on You page (Clarice/David/Jacqueline, play preview, auto-save via preferred_voice_id).
- Quick wins: hide incomplete locales (ES/FR) via READY_LOCALES, typecheck script, merged next.config, roadmap search.
- Next: monthly check-in simulation or per-user AI rate limiting.

### 2026-05-13 — main
- Stripe integration: checkout sessions, billing portal, webhook handler syncing plan_tier + access flags, admin migrate-stripe endpoint, setup script for products.
- Upgrade page: real Stripe CTAs (replaces mailto), manage-subscription link, success/cancel toasts.
- stripe_customer_id + stripe_subscription_id + stripe_price_id added to profiles table (migration + /api/me exposure).
- Next: run `node scripts/stripe-setup.mjs` (with sk_live_ key) to create products, add env vars (STRIPE_SECOND_PRICE_ID, STRIPE_PR_PRICE_ID, STRIPE_WEBHOOK_SECRET, NEXT_PUBLIC_APP_URL), apply DB migration via /api/admin/migrate-stripe.

### 2026-05-12 — main (continued)
- Security: `ADMIN_PASSWORD` moved from URL query param to `Authorization: Bearer` header in `all-results` and `results` routes.
- Security: TOTP 2FA added to `/admin/master` — RFC 6238 implementation using Node built-in crypto, HttpOnly 4 h session cookie, Google Authenticator compatible. Env vars (`TOTP_SECRET`, `TOTP_SESSION_SECRET`) added via Vercel CLI and deployed.
- Push notifications: completed — Vercel cron at 17:00 UTC sends web-push to all subscribers via `web-push`; service worker handles delivery even when browser is closed.
- Admin auth: consolidated 13 routes from 5 different local copies into one shared `lib/adminAuth.ts` `requireAdmin()` helper (−144 lines).
- Next: Stripe tiers (needs product decisions on what's included per tier).

### 2026-05-12 — main
- Push notification UX: 7-day snooze on banner (was permanent dismiss), push subscription status (bell colour) in admin Users tab, Notifications card in You tab.
- Guide refresh: both printable (`content.ts`) and interactive (i18n keys) coach guide updated with accurate approval flow; athlete guide gained "Enable notifications" step.
- Roadmap tab fixes: optimistic updates, all-buttons-disabled-during-patch (prevents concurrent GitHub SHA conflicts), done-item hover cue.
- Roadmap production bug fixed: GET and PATCH now read from GitHub API (`cache: no-store`) when `GITHUB_TOKEN` is set, so sequential clicks accumulate instead of overwriting each other (Vercel filesystem is a frozen build snapshot).

### 2026-05-11 — claude/review-context-Wu0t5
- Added `CLAUDE.md` and `/admin/master` Roadmap tab so progress is visible from the admin dashboard.
- Next: pick a roadmap item to start on — Stripe tiers and Coach AI voice selector are the highest-impact items currently listed.
