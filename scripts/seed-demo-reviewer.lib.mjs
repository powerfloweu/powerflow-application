/**
 * Pure data-builders for the App Review demo reviewer account.
 * No network calls, no env reads — kept separate from seed-demo-reviewer.mjs
 * so this half can be unit-tested (see seed-demo-reviewer.test.ts).
 */
import { randomBytes } from "node:crypto";

export const DEMO_REVIEWER_TAG = "DEMO_REVIEWER";
export const DEFAULT_DEMO_REVIEWER_EMAIL = "appreview@powerflow.training";

/** A password App Review can actually type: no ambiguous/shell-unsafe chars. */
export function generatePassword() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";
  const bytes = randomBytes(20);
  let out = "";
  for (let i = 0; i < bytes.length; i++) out += alphabet[bytes[i] % alphabet.length];
  return out;
}

function daysAgo(n) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d.toISOString().split("T")[0];
}

function isoTs(daysBack, hour = 19) {
  const d = new Date();
  d.setDate(d.getDate() - daysBack);
  d.setHours(hour, 0, 0, 0);
  return d.toISOString();
}

function isoWeekData(daysBack) {
  const d = new Date();
  d.setDate(d.getDate() - daysBack);
  d.setHours(12, 0, 0, 0);
  const day = d.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  const mon = new Date(d);
  mon.setDate(d.getDate() + diff);
  const thu = new Date(mon);
  thu.setDate(mon.getDate() + 3);
  const jan1 = new Date(thu.getFullYear(), 0, 1);
  const week = Math.ceil(((thu.getTime() - jan1.getTime()) / 86400000 + jan1.getDay() + 1) / 7);
  return { year: mon.getFullYear(), week_number: week, week_start: mon.toISOString().split("T")[0] };
}

/** Profile row — paid ("pr") tier, onboarded, so App Review lands straight in the app. */
export function buildDemoReviewerProfile() {
  return {
    display_name: "App Review",
    role: "athlete",
    gender: "male",
    federation: "IPF",
    bodyweight_kg: 83.2,
    squat_current_kg: 200, squat_goal_kg: 220,
    bench_current_kg: 130, bench_goal_kg: 142.5,
    deadlift_current_kg: 230, deadlift_goal_kg: 250,
    plan_tier: "pr",
    language: "en",
    onboarding_complete: true,
    ai_access: true,
    test_access: true,
    years_powerlifting: "5",
    coach_notes: DEMO_REVIEWER_TAG,
  };
}

export function buildSampleTrainingEntries() {
  return [
    { entry_date: daysAgo(4), is_training_day: true, mood_rating: 7, thoughts_before: "Ready to squat.", thoughts_after: "Solid session, numbers hit.", what_went_well: "Consistent depth", frustrations: null },
    { entry_date: daysAgo(2), is_training_day: true, mood_rating: 6, thoughts_before: "A bit tired.", thoughts_after: "Got through bench work fine.", what_went_well: "Technique held up", frustrations: "Low energy" },
    { entry_date: daysAgo(0), is_training_day: true, mood_rating: 8, thoughts_before: "Feeling sharp.", thoughts_after: "Deadlifts moved well.", what_went_well: "Good focus", frustrations: null },
  ];
}

export function buildSampleJournalEntries() {
  return [
    { created_at: isoTs(2), sentiment: "positive", context: "post-training", themes: ["confidence"], content: "Good session today, felt strong and focused." },
    { created_at: isoTs(0, 9), sentiment: "neutral", context: "general", themes: ["process"], content: "Staying consistent with the plan. One session at a time." },
  ];
}

export function buildSampleCheckin() {
  return {
    ...isoWeekData(7),
    mood_rating: 7, training_quality: 7, readiness_rating: 7, energy_rating: 7, sleep_rating: 7,
    biggest_win: "Consistent training week",
    biggest_challenge: "Sleep could be better",
    focus_next_week: "Keep the routine",
  };
}
