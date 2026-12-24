// Pure calculations: no network, no clock. All weights are kilograms.
export type Set_ = { type: string; weight_kg: number | null; reps: number | null };
export type Workout = { start_time: string; exercises: { exercise_template_id: string; title: string; sets: Set_[] }[] };
export type Template = { id: string; title: string; type: string; primary_muscle_group: string; secondary_muscle_groups: string[]; equipment: string; thumbnail_url?: string | null };
export type Settings = { base: Record<string, number>; pair: Record<string, boolean>; target: Record<string, number> };

export const emptySettings = (): Settings => ({ base: {}, pair: {}, target: {} });
const WEEK = 7 * 86_400_000;
const HIDDEN = new Set(["cardio", "full_body", "other"]);

/** Splits chest and shoulders further, from the exercise name. An estimate, and labelled as one in the app. */
export function fineMuscle(muscle: string, title: string) {
  if (muscle === "chest") return /incline|low.to.high/i.test(title) ? "upper chest" : "mid and lower chest";
  if (muscle === "shoulders") {
    if (/rear|reverse (pec|fly)|face pull/i.test(title)) return "rear delts";
    if (/lateral|upright row|side raise/i.test(title)) return "side delts";
    return "front delts";
  }
  return muscle.replace(/_/g, " ");
}

export const isDumbbell = (t: Template) => t.equipment === "dumbbell";
/** Dumbbell weight is assumed to be per hand, except for moves that use a single dumbbell. */
export const usesPair = (t: Template, s: Settings) =>
  isDumbbell(t) && (s.pair[t.id] ?? !/goblet|pullover|waiter|single|one.arm|concentration|hip thrust/i.test(t.title));
export const takesBase = (t: Template) => t.type === "weight_reps" && ["machine", "barbell", "plate", "other"].includes(t.equipment);
/** Where an empty bar or sled usually matters. Cable and stack machines are listed separately. */
export const hasEmptyWeight = (t: Template) => takesBase(t) &&
  (t.equipment === "barbell" || t.equipment === "plate" || /leg press|smith|hack|t.bar|belt squat|iso.lateral|sled|calf raise|hip thrust/i.test(t.title));
export const isAssisted = (t: Template) => t.type === "bodyweight_assisted_reps";

export function trueWeight(set: Set_, t: Template, s: Settings) {
  if (isAssisted(t) || set.weight_kg == null) return 0; // assistance is not load lifted
  return set.weight_kg * (usesPair(t, s) ? 2 : 1) + (takesBase(t) ? s.base[t.id] ?? 0 : 0);
}

const e1rm = (kg: number, reps: number) => kg * (1 + Math.min(reps, 15) / 30);

export type Record_ = { id: string; title: string; kind: "stronger" | "less help"; nowKg: number; beforeKg: number; nowReps: number; beforeReps: number };

export function summarize(workouts: Workout[], templates: Record<string, Template>, settings: Settings, weekStart: number) {
  const done: Record<string, number> = {};
  const history: Record<string, number>[] = [{}, {}, {}, {}]; // the four weeks before this one
  const trained = [false, false, false, false];
  let logged = 0, truth = 0, sessions = 0;
  const days = Array.from({ length: 7 }, () => ({ logged: 0, truth: 0 })); // Monday first
  type Best = { kg: number; reps: number; score: number };
  const best: Record<string, { now?: Best; before?: Best }> = {};

  for (const w of workouts) {
    const at = Date.parse(w.start_time);
    const ago = at >= weekStart ? -1 : Math.floor((weekStart - at - 1) / WEEK);
    if (ago > 3) continue;
    if (ago === -1) sessions++; else trained[ago] = true;
    for (const e of w.exercises) {
      const t = templates[e.exercise_template_id];
      if (!t) continue;
      const bucket = ago === -1 ? done : history[ago];
      for (const set of e.sets) {
        if (set.type === "warmup") continue;
        const add = (m: string, n: number) => { if (!HIDDEN.has(m)) { const k = fineMuscle(m, t.title); bucket[k] = (bucket[k] ?? 0) + n; } };
        add(t.primary_muscle_group, 1);
        for (const m of t.secondary_muscle_groups ?? []) add(m, 0.5);
        const reps = set.reps ?? 0;
        if (!reps) continue;
        const kg = trueWeight(set, t, settings);
        if (ago === -1) {
          const day = days[Math.min(6, Math.floor((at - weekStart) / 86_400_000))];
          const asLogged = (isAssisted(t) ? 0 : set.weight_kg ?? 0) * reps;
          logged += asLogged; day.logged += asLogged; truth += kg * reps; day.truth += kg * reps;
        }
        let score: number, shown: number;
        if (isAssisted(t)) { if (set.weight_kg == null) continue; shown = set.weight_kg; score = -set.weight_kg * 1000 + reps; }
        else { if (!kg) continue; shown = kg; score = e1rm(kg, reps); }
        const slot = (best[t.id] ??= {});
        const key = ago === -1 ? "now" : "before";
        if (!slot[key] || score > slot[key]!.score) slot[key] = { kg: shown, reps, score };
      }
    }
  }

  const weeks = trained.filter(Boolean).length;
  const usual: Record<string, number> = {};
  for (const h of history) for (const [m, n] of Object.entries(h)) usual[m] = (usual[m] ?? 0) + n / Math.max(weeks, 1);

  const names = new Set([...Object.keys(done), ...Object.keys(usual), ...Object.keys(settings.target)]);
  const muscles = [...names].map((muscle) => {
    const target = settings.target[muscle] ?? Math.round(usual[muscle] ?? 0);
    const sets = done[muscle] ?? 0;
    return { muscle, sets, target, left: Math.max(0, target - sets), custom: muscle in settings.target };
  }).filter((m) => m.sets || m.target >= 2 || m.custom) // a one-set average is noise
    .sort((a, b) => b.left - a.left || b.target - a.target || a.muscle.localeCompare(b.muscle));

  const records: Record_[] = Object.entries(best).flatMap(([id, { now, before }]) => {
    if (!now || !before || now.score <= before.score + 1e-9) return [];
    const t = templates[id];
    return [{ id, title: t.title, kind: isAssisted(t) ? "less help" as const : "stronger" as const, nowKg: now.kg, beforeKg: before.kg, nowReps: now.reps, beforeReps: before.reps }];
  });

  return { muscles, records, days, logged, truth, sessions, weeksOfHistory: weeks };
}
