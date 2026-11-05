import { describe, it, expect } from "vitest";
import { validateTrainingSet, topSetsPerExercise, type TrainingSet } from "./training";

describe("validateTrainingSet", () => {
  const base = { training_entry_id: "entry-1", exercise: "squat", reps: 5 };

  it("accepts a minimal valid set", () => {
    expect(validateTrainingSet(base)).toBeNull();
  });

  it("accepts a full set with load, rpe, bar speed", () => {
    expect(validateTrainingSet({ ...base, load_kg: 140, sets: 3, rpe: 8.5, bar_speed_mps: 0.42 })).toBeNull();
  });

  it("rejects a missing training_entry_id", () => {
    expect(validateTrainingSet({ ...base, training_entry_id: "" })).toMatch(/training_entry_id/);
  });

  it("rejects a blank exercise", () => {
    expect(validateTrainingSet({ ...base, exercise: "   " })).toMatch(/exercise/);
  });

  it("rejects non-positive reps", () => {
    expect(validateTrainingSet({ ...base, reps: 0 })).toMatch(/reps/);
  });

  it("rejects non-integer sets", () => {
    expect(validateTrainingSet({ ...base, sets: 2.5 })).toMatch(/sets/);
  });

  it("rejects negative load", () => {
    expect(validateTrainingSet({ ...base, load_kg: -10 })).toMatch(/load_kg/);
  });

  it("rejects rpe below 5", () => {
    expect(validateTrainingSet({ ...base, rpe: 4.5 })).toMatch(/rpe/);
  });

  it("rejects rpe above 10", () => {
    expect(validateTrainingSet({ ...base, rpe: 10.5 })).toMatch(/rpe/);
  });

  it("rejects rpe not on a 0.5 step", () => {
    expect(validateTrainingSet({ ...base, rpe: 7.3 })).toMatch(/rpe/);
  });

  it("accepts rpe exactly on a 0.5 step", () => {
    expect(validateTrainingSet({ ...base, rpe: 7.5 })).toBeNull();
  });

  it("rejects negative bar speed", () => {
    expect(validateTrainingSet({ ...base, bar_speed_mps: -0.1 })).toMatch(/bar_speed_mps/);
  });
});

describe("topSetsPerExercise", () => {
  const mkSet = (over: Partial<TrainingSet>): TrainingSet => ({
    id: "id", training_entry_id: "e", user_id: "u", exercise: "squat",
    load_kg: null, sets: 1, reps: 5, rpe: null, bar_speed_mps: null, note: null,
    created_at: "", updated_at: "",
    ...over,
  });

  it("returns an empty map for no sets", () => {
    expect(topSetsPerExercise([])).toEqual({});
  });

  it("picks the heaviest set per exercise", () => {
    const sets = [
      mkSet({ id: "a", exercise: "squat", load_kg: 100, reps: 5 }),
      mkSet({ id: "b", exercise: "squat", load_kg: 140, reps: 3 }),
      mkSet({ id: "c", exercise: "squat", load_kg: 120, reps: 5 }),
    ];
    expect(topSetsPerExercise(sets).squat.id).toBe("b");
  });

  it("tracks each exercise independently", () => {
    const sets = [
      mkSet({ id: "a", exercise: "squat", load_kg: 140 }),
      mkSet({ id: "b", exercise: "bench", load_kg: 90 }),
    ];
    const top = topSetsPerExercise(sets);
    expect(top.squat.id).toBe("a");
    expect(top.bench.id).toBe("b");
  });

  it("breaks a load tie by higher reps", () => {
    const sets = [
      mkSet({ id: "a", exercise: "deadlift", load_kg: 160, reps: 3 }),
      mkSet({ id: "b", exercise: "deadlift", load_kg: 160, reps: 5 }),
    ];
    expect(topSetsPerExercise(sets).deadlift.id).toBe("b");
  });

  it("treats a null load as lighter than any logged load", () => {
    const sets = [
      mkSet({ id: "a", exercise: "squat", load_kg: null, reps: 20 }),
      mkSet({ id: "b", exercise: "squat", load_kg: 60, reps: 5 }),
    ];
    expect(topSetsPerExercise(sets).squat.id).toBe("b");
  });
});
