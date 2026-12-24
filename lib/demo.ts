// Made-up sample training, so the app can be tried without a Hevy account.
import type { Template, Workout } from "./engine";

type Ex = [id: string, title: string, muscle: string, secondary: string[], equipment: string, type: string, sets: number, kg: number, reps: number];
const day: Record<string, Ex[]> = {
  push: [["bench", "Bench Press (Barbell)", "chest", ["triceps", "shoulders"], "barbell", "weight_reps", 4, 50, 8],
    ["incline", "Incline Bench Press (Dumbbell)", "chest", ["shoulders", "triceps"], "dumbbell", "weight_reps", 3, 22.5, 10],
    ["lateral", "Lateral Raise (Cable)", "shoulders", [], "machine", "weight_reps", 3, 7.5, 15],
    ["pushdown", "Triceps Pushdown", "triceps", [], "machine", "weight_reps", 3, 25, 12]],
  pull: [["assist", "Pull Up (Assisted)", "lats", ["biceps"], "machine", "bodyweight_assisted_reps", 3, 30, 8],
    ["row", "Seated Cable Row", "upper_back", ["biceps", "lats"], "machine", "weight_reps", 3, 55, 10],
    ["facepull", "Face Pull", "shoulders", ["upper_back"], "machine", "weight_reps", 3, 20, 15],
    ["curl", "Incline Curl (Dumbbell)", "biceps", [], "dumbbell", "weight_reps", 3, 10, 12]],
  legs: [["legpress", "Leg Press", "quadriceps", ["glutes"], "machine", "weight_reps", 4, 100, 10],
    ["legcurl", "Seated Leg Curl", "hamstrings", [], "machine", "weight_reps", 3, 40, 12],
    ["calf", "Standing Calf Raise (Smith Machine)", "calves", [], "machine", "weight_reps", 3, 60, 12]],
  upper: [["press", "Shoulder Press (Dumbbell)", "shoulders", ["triceps"], "dumbbell", "weight_reps", 3, 17.5, 10],
    ["incline", "Incline Bench Press (Dumbbell)", "chest", ["shoulders", "triceps"], "dumbbell", "weight_reps", 3, 22.5, 10],
    ["row", "Seated Cable Row", "upper_back", ["biceps", "lats"], "machine", "weight_reps", 3, 55, 10],
    ["lateral", "Lateral Raise (Cable)", "shoulders", [], "machine", "weight_reps", 4, 7.5, 15],
    ["rear", "Rear Delt Reverse Fly (Cable)", "shoulders", [], "machine", "weight_reps", 3, 10, 15]],
};

export const templates: Record<string, Template> = {};
for (const list of Object.values(day)) for (const [id, title, primary_muscle_group, secondary_muscle_groups, equipment, type] of list)
  templates[id] = { id, title, type, primary_muscle_group, secondary_muscle_groups, equipment };

export const demoBase = { legpress: 75, bench: 0, calf: 10 };

/** Four full weeks, then a week that is part-way through and a little stronger. */
export function demoWorkouts(weekStart: number): Workout[] {
  const out: Workout[] = [];
  for (let ago = 4; ago >= 0; ago--) {
    const names = ago === 0 ? ["push", "pull", "legs"] : ["push", "pull", "legs", "upper"];
    names.forEach((name, i) => out.push({
      start_time: new Date(weekStart - ago * 7 * 86_400_000 + i * 86_400_000 + 3_600_000).toISOString(),
      exercises: day[name].map(([id, title, , , , , sets, kg, reps]) => {
        const better = ago === 0 && (id === "legpress" || id === "bench" || id === "assist");
        const weight_kg = !better ? kg : id === "assist" ? kg - 7.5 : id === "legpress" ? kg + 10 : kg + 2.5;
        return { exercise_template_id: id, title, sets: Array.from({ length: sets }, () => ({ type: "normal", weight_kg, reps })) };
      }),
    }));
  }
  return out;
}
