import { describe, it, expect } from "vitest";
import {
  DEMO_REVIEWER_TAG,
  DEFAULT_DEMO_REVIEWER_EMAIL,
  generatePassword,
  buildDemoReviewerProfile,
  buildSampleTrainingEntries,
  buildSampleJournalEntries,
  buildSampleCheckin,
} from "./seed-demo-reviewer.lib.mjs";

describe("generatePassword", () => {
  it("is long enough and free of ambiguous/shell-unsafe characters", () => {
    const pw = generatePassword();
    expect(pw.length).toBeGreaterThanOrEqual(16);
    expect(pw).toMatch(/^[A-Za-z0-9]+$/);
  });

  it("is not the same every call", () => {
    expect(generatePassword()).not.toBe(generatePassword());
  });
});

describe("buildDemoReviewerProfile", () => {
  it("is tagged, paid tier, and fully onboarded so review lands straight in the app", () => {
    const p = buildDemoReviewerProfile();
    expect(p.coach_notes).toBe(DEMO_REVIEWER_TAG);
    expect(p.plan_tier).toBe("pr");
    expect(p.onboarding_complete).toBe(true);
    expect(p.ai_access).toBe(true);
    expect(p.test_access).toBe(true);
  });
});

describe("sample data", () => {
  it("gives the reviewer something to look at in every tab", () => {
    expect(buildSampleTrainingEntries().length).toBeGreaterThan(0);
    expect(buildSampleJournalEntries().length).toBeGreaterThan(0);
    expect(buildSampleCheckin().biggest_win).toBeTruthy();
  });
});

describe("DEFAULT_DEMO_REVIEWER_EMAIL", () => {
  it("is a real-looking address, not a placeholder", () => {
    expect(DEFAULT_DEMO_REVIEWER_EMAIL).toMatch(/^[^@]+@[^@]+\.[^@]+$/);
  });
});
