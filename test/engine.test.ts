import test from "node:test";
import assert from "node:assert/strict";
import { emptySettings, fineMuscle, summarize, trueWeight, usesPair, type Template, type Workout } from "../lib/engine.ts";
import { demoWorkouts, templates } from "../lib/demo.ts";

const monday = Date.parse("2026-12-21T00:00:00Z");
const set = { type: "normal", weight_kg: 100, reps: 10 };
const one = (id: string, at: number, sets = [set]): Workout => ({ start_time: new Date(at).toISOString(), exercises: [{ exercise_template_id: id, title: id, sets }] });

test("adds the sled to each rep and leaves the logged total alone", () => {
  const r = summarize([one("legpress", monday + 1000)], templates, { ...emptySettings(), base: { legpress: 75 } }, monday);
  assert.equal(r.logged, 1000);
  assert.equal(r.truth, 1750);
});
test("counts both dumbbells, and the user can switch it off", () => {
  assert.equal(trueWeight(set, templates.incline, emptySettings()), 200);
  assert.equal(trueWeight(set, templates.incline, { ...emptySettings(), pair: { incline: false } }), 100);
  const goblet: Template = { ...templates.incline, id: "g", title: "Goblet Squat" };
  assert.equal(usesPair(goblet, emptySettings()), false);
});
test("warm-ups are ignored; secondary muscles count half", () => {
  const r = summarize([one("bench", monday + 1000, [set, { ...set, type: "warmup" }])], templates, emptySettings(), monday);
  const by = Object.fromEntries(r.muscles.map((m) => [m.muscle, m.sets]));
  assert.equal(by["mid and lower chest"], 1);
  assert.equal(by.triceps, 0.5);
});
test("less assistance is progress and is not counted as load", () => {
  const r = summarize([one("assist", monday - 86_400_000, [{ ...set, weight_kg: 30 }]), one("assist", monday + 1000, [{ ...set, weight_kg: 22.5 }])], templates, emptySettings(), monday);
  assert.equal(r.records[0].kind, "less help");
  assert.equal(r.truth, 0);
});
test("usual week is averaged over trained weeks only", () => {
  const r = summarize([one("legcurl", monday - 1000), one("legcurl", monday - 8 * 86_400_000, [set, set, set])], templates, emptySettings(), monday);
  assert.equal(r.weeksOfHistory, 2);
  assert.equal(r.muscles.find((m) => m.muscle === "hamstrings")!.left, 2);
});
test("splits shoulders and chest by exercise name", () => {
  assert.equal(fineMuscle("shoulders", "Face Pull"), "rear delts");
  assert.equal(fineMuscle("shoulders", "Lateral Raise (Cable)"), "side delts");
  assert.equal(fineMuscle("chest", "Incline Bench Press"), "upper chest");
});
test("sample data shows records and work still to do", () => {
  const r = summarize(demoWorkouts(monday), templates, emptySettings(), monday);
  assert.deepEqual(r.records.map((x) => x.id).sort(), ["assist", "bench", "legpress"]);
  assert.ok(r.muscles.some((m) => m.left > 0));
});

test("one-set averages are hidden, and a waiter curl uses one dumbbell", () => {
  const t = (title: string, equipment: string, muscle: string) => ({ id: title, title, type: "weight_reps", primary_muscle_group: muscle, secondary_muscle_groups: [], equipment });
  const templates = { a: t("Cable Crunch", "machine", "abdominals") };
  const week = Date.parse("2026-12-21T00:00:00Z");
  const w = { start_time: "2026-12-15T00:00:00Z", exercises: [{ exercise_template_id: "a", title: "Cable Crunch", sets: [{ type: "normal", weight_kg: 10, reps: 10 }] }] };
  assert.equal(summarize([w], templates, emptySettings(), week).muscles.length, 0);
  assert.equal(usesPair(t("Waiter Curl (Dumbbell)", "dumbbell", "biceps"), emptySettings()), false);
});

test("muscles with the most sets left come first", () => {
  const left = summarize(demoWorkouts(Date.parse("2026-12-21T00:00:00Z")), templates, emptySettings(), Date.parse("2026-12-21T00:00:00Z")).muscles.map((m) => m.left);
  assert.deepEqual(left, [...left].sort((a, b) => b - a));
});
