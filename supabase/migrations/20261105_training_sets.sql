-- Pilot set logging: structured sets (load/sets/reps/RPE) attached to a
-- training_entries journal row. Gated per-athlete by profiles.set_logging_pilot
-- (default false — admin turns it on by hand for pilot athletes, never via API).

ALTER TABLE profiles ADD COLUMN IF NOT EXISTS set_logging_pilot boolean NOT NULL DEFAULT false;

CREATE TABLE IF NOT EXISTS training_sets (
  id                uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  training_entry_id uuid        NOT NULL REFERENCES training_entries(id) ON DELETE CASCADE,
  user_id           uuid        NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  exercise          text        NOT NULL,
  load_kg           numeric,
  sets              int         NOT NULL DEFAULT 1,
  reps              int         NOT NULL,
  rpe               numeric,
  bar_speed_mps     numeric,
  note              text,
  -- Planned-vs-actual, for a later job — unused until a plan editor exists.
  target_rpe        numeric,
  planned_load_kg   numeric,
  plan_item_id      uuid,
  created_at        timestamptz NOT NULL DEFAULT now(),
  updated_at        timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT training_sets_rpe_range CHECK (rpe IS NULL OR (rpe >= 5 AND rpe <= 10 AND rpe * 2 = round(rpe * 2))),
  CONSTRAINT training_sets_target_rpe_range CHECK (target_rpe IS NULL OR (target_rpe >= 5 AND target_rpe <= 10 AND target_rpe * 2 = round(target_rpe * 2))),
  CONSTRAINT training_sets_sets_positive CHECK (sets > 0),
  CONSTRAINT training_sets_reps_positive CHECK (reps > 0)
);
CREATE INDEX IF NOT EXISTS training_sets_entry_idx ON training_sets(training_entry_id);
CREATE INDEX IF NOT EXISTS training_sets_user_idx  ON training_sets(user_id, created_at DESC);

ALTER TABLE training_sets ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "training_sets_own"        ON training_sets;
DROP POLICY IF EXISTS "training_sets_coach_read" ON training_sets;
CREATE POLICY "training_sets_own" ON training_sets FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "training_sets_coach_read" ON training_sets FOR SELECT USING (
  EXISTS (SELECT 1 FROM profiles p WHERE p.id = training_sets.user_id AND p.coach_id = auth.uid())
);
