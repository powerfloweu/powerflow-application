export type TrainingEntry = {
  id: string;
  user_id: string;
  entry_date: string; // YYYY-MM-DD
  is_training_day: boolean;
  mood_rating: number | null;
  thoughts_before: string | null;
  thoughts_after: string | null;
  what_went_well: string | null;
  frustrations: string | null;
  next_session: string | null;
  coach_note?: string | null;
  created_at: string;
  updated_at: string;
};

export const TRAINING_QUESTIONS = [
  { key: "thoughts_before" as const, label: "What were your primary thoughts BEFORE your top sets today?" },
  { key: "thoughts_after"  as const, label: "What were your primary thoughts AFTER your top sets today?" },
  { key: "what_went_well"  as const, label: "What went really well today?" },
  { key: "frustrations"    as const, label: "Is there anything you're frustrated with from today?" },
  { key: "next_session"    as const, label: "What would you like to work on in your next session?" },
];

export type TrainingKey = "thoughts_before" | "thoughts_after" | "what_went_well" | "frustrations" | "next_session";

// ── Set logging (pilot) ────────────────────────────────────────────────────────

export type TrainingSet = {
  id: string;
  training_entry_id: string;
  user_id: string;
  exercise: string;
  load_kg: number | null;
  sets: number;
  reps: number;
  rpe: number | null;
  bar_speed_mps: number | null;
  note: string | null;
  created_at: string;
  updated_at: string;
};

/** Quick-pick exercise buttons — free text is still accepted for anything else. */
export const MAIN_LIFTS = ["squat", "bench", "deadlift"] as const;

/** Input shape accepted by POST /api/training/sets, before validation. */
export type TrainingSetInput = {
  training_entry_id: string;
  exercise: string;
  load_kg?: number | null;
  sets?: number;
  reps: number;
  rpe?: number | null;
  bar_speed_mps?: number | null;
  note?: string | null;
};

/**
 * Validate a logged-set input at the API boundary.
 * Returns an error message, or null if the input is valid.
 */
export function validateTrainingSet(input: TrainingSetInput): string | null {
  if (!input.training_entry_id || typeof input.training_entry_id !== "string") {
    return "training_entry_id is required";
  }
  if (!input.exercise || typeof input.exercise !== "string" || !input.exercise.trim()) {
    return "exercise is required";
  }
  const sets = input.sets ?? 1;
  if (!Number.isInteger(sets) || sets < 1) return "sets must be a positive integer";
  if (!Number.isInteger(input.reps) || input.reps < 1) return "reps must be a positive integer";
  if (input.load_kg != null && (typeof input.load_kg !== "number" || input.load_kg < 0)) {
    return "load_kg must be a non-negative number";
  }
  if (input.rpe != null && !isValidRpe(input.rpe)) {
    return "rpe must be between 5 and 10 in 0.5 steps";
  }
  if (input.bar_speed_mps != null && (typeof input.bar_speed_mps !== "number" || input.bar_speed_mps < 0)) {
    return "bar_speed_mps must be a non-negative number";
  }
  return null;
}

function isValidRpe(rpe: number): boolean {
  return typeof rpe === "number" && rpe >= 5 && rpe <= 10 && Math.round(rpe * 2) === rpe * 2;
}

/**
 * Heaviest set per exercise within one session's logged sets — "top set."
 * Ties broken by higher reps (more total work at that load).
 */
export function topSetsPerExercise(sets: TrainingSet[]): Record<string, TrainingSet> {
  const top: Record<string, TrainingSet> = {};
  for (const s of sets) {
    const current = top[s.exercise];
    if (!current) { top[s.exercise] = s; continue; }
    const sLoad = s.load_kg ?? -Infinity;
    const cLoad = current.load_kg ?? -Infinity;
    if (sLoad > cLoad || (sLoad === cLoad && s.reps > current.reps)) {
      top[s.exercise] = s;
    }
  }
  return top;
}

/** Ordered list of the 5 TrainingKey column names — index matches prompt position. */
export const TRAINING_KEYS: TrainingKey[] = [
  "thoughts_before",
  "thoughts_after",
  "what_went_well",
  "frustrations",
  "next_session",
];

/** Maximum number of custom journal prompt labels allowed. */
export const MAX_JOURNAL_PROMPTS = 5;

/**
 * Resolve the effective prompt labels to display in the training journal form.
 *
 * Priority: coachLabels > ownLabels > defaults (from TRAINING_QUESTIONS).
 * Returns an array of 1–5 label strings.
 */
export function resolvePromptLabels(
  coachLabels: string[] | null | undefined,
  ownLabels:   string[] | null | undefined,
  defaults:    string[],
): string[] {
  const effective = (coachLabels?.filter(Boolean).length ? coachLabels
    : ownLabels?.filter(Boolean).length ? ownLabels
    : null);
  if (!effective) return defaults;
  // Take up to MAX_JOURNAL_PROMPTS non-empty labels
  return effective.filter(Boolean).slice(0, MAX_JOURNAL_PROMPTS);
}
