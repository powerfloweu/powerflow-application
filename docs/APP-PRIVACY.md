# App Privacy — data collected by PowerFlow

Source for Apple's "App Privacy" (nutrition label) questionnaire in App Store Connect.
Derived from the actual schema (`supabase/migrations/00000000000000_baseline_schema.sql`)
and code, not from intentions. Update this file whenever a table or field that collects
new personal data is added.

Columns: **Apple category** is the top-level bucket in App Store Connect's Privacy
questionnaire. **Linked to identity?** = tied to the user's account (yes for everything
here — there is no anonymous usage). **Used for tracking?** = used to track the user
across apps/websites owned by other companies for ads (Apple's definition). PowerFlow
does none of this today.

| Data | Where (table / service) | Apple category | Linked to identity | Used for tracking |
|---|---|---|---|---|
| Name, email, profile photo | Google OAuth (Supabase `auth.users`), `profiles.display_name/avatar_url` | Contact Info | Yes | No |
| Apple ID (when Sign in with Apple ships) | Supabase `auth.users` | Contact Info | Yes | No |
| Gender, bodyweight, weight category, lift numbers, meet date, training days, mental goals | `profiles` | Health & Fitness / Fitness | Yes | No |
| Coach application answers (barriers, confidence, previous mental work, etc.) | `profiles` | Sensitive Info (mental health context) | Yes | No |
| Journal entries, sentiment, themes | `journal_entries` | User Content | Yes | No |
| Training session reflections (mood, thoughts before/after) | `training_entries` | User Content / Health & Fitness | Yes | No |
| Weekly & monthly check-ins (mood, readiness, sleep, energy ratings, wins/challenges) | `weekly_checkins`, `monthly_checkins` | Health & Fitness | Yes | No |
| Competition attempts & results | `meet_attempts`, `prep_lifts` | Health & Fitness | Yes | No |
| Post-competition reflections | `meet_reflections` | User Content | Yes | No |
| Psychological test results (ACSI, CSAI, DAS, SAT) | `acsi_results`, `csai_results`, `das_results`, `sat_results` | Sensitive Info | Yes | No |
| AI coach chat messages + ratings | `chat_messages`, `chat_message_ratings`, `conversation_summaries` | User Content | Yes | No |
| Lift videos | Mux (hosted), referenced by `prep_lifts.mux_playback_id` | User Content | Yes | No |
| Self-talk "voice" configuration (visualization tool) | `voices`, `voice_drafts` | User Content | Yes | No |
| Coach notes on an athlete | `coach_notes`, `checkin_feedback`, `entry_feedback` | User Content | Yes | No |
| Push notification subscription (endpoint, keys) | `push_subscriptions` | Identifiers (Device ID) | Yes | No |
| Survey / feedback responses (WTP, NPS, open text) | `survey_responses` | User Content | Yes | No |
| Library tool opens | `tool_usage` | Product Interaction | Yes | No |
| Payment status — plan tier, Stripe customer/subscription/price IDs | `profiles.stripe_*` (card data itself never touches our DB — handled by Stripe) | Purchases | Yes | No |
| Course progress / answers | `course_progress`, `course_answers` | Product Interaction | Yes | No |

## Not collected

- No location data, no contacts/camera-roll access, no third-party ad SDKs, no analytics
  SDK beyond our own `tool_usage` counter — nothing here is used for tracking (Apple's
  ATT-triggering definition).
- The `/life` lifestyle-guide beta (values, programming, body log, nutrition macros) is
  gated to David's own two accounts only (`profiles.lifestyle_beta`) — not general-user
  data today; revisit this table if that flag is ever opened up.

## When this needs an update

Grep the schema for new `CREATE TABLE` / `ALTER TABLE ... ADD COLUMN` touching a table
with a `user_id`/`athlete_id`/`coach_id` FK, and re-check anything that starts calling a
new third-party SDK (ads, analytics, crash reporting) — those are the two ways this file
goes stale.
