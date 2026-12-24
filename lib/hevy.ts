import { getIronSession, type IronSession } from "iron-session";
import { cookies } from "next/headers";
import type { Template, Workout } from "./engine";

export type Session = { state?: string; tokens?: { access: string; refresh: string; expiresAt: number } };

const env = (k: string) => { const v = process.env[k]; if (!v) throw new Error(`${k} is not set`); return v; };
export const configured = () => ["HEVY_CLIENT_ID", "HEVY_CLIENT_SECRET", "APP_URL", "SESSION_SECRET"].every((k) => process.env[k]);
export const appUrl = () => env("APP_URL").replace(/\/$/, "");
export const redirectUri = () => `${appUrl()}/api/oauth/callback`;

export const session = async () => getIronSession<Session>(await cookies(), {
  cookieName: "trueload", password: env("SESSION_SECRET"),
  cookieOptions: { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production" },
});

export async function token(s: IronSession<Session>, params: Record<string, string>) {
  const res = await fetch("https://hevy.com/api/token", {
    method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ ...params, client_id: env("HEVY_CLIENT_ID"), client_secret: env("HEVY_CLIENT_SECRET") }),
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) throw new Error(`Hevy sign-in failed (${res.status}). Please connect again.`);
  const t = await res.json();
  s.tokens = { access: t.access_token, refresh: t.refresh_token, expiresAt: Date.now() + t.expires_in * 1000 };
  await s.save(); // refresh tokens are single-use, so save before doing anything else
}

/** Read-only: this app never writes to Hevy. */
async function get(s: IronSession<Session>, path: string) {
  if (!s.tokens) throw new Error("Not connected to Hevy.");
  if (s.tokens.expiresAt - Date.now() < 60_000) await token(s, { grant_type: "refresh_token", refresh_token: s.tokens.refresh });
  const res = await fetch(`https://api.hevyapp.com${path}`, { cache: "no-store", signal: AbortSignal.timeout(15_000), headers: { Authorization: `Bearer ${s.tokens!.access}` } });
  if (!res.ok) throw new Error(`Hevy returned ${res.status} for ${path.split("?")[0]}`);
  return res.json();
}

async function pages<T>(s: IronSession<Session>, path: string, key: string, size: number, more: (rows: T[]) => boolean = () => true) {
  const rows: T[] = [];
  for (let page = 1, count = 1; page <= count; page++) { // one at a time, so a token refresh is never spent twice
    const d = await get(s, `${path}?page=${page}&pageSize=${size}`);
    rows.push(...d[key]); count = d.page_count ?? 1;
    if (!more(d[key])) break;
  }
  return rows;
}

export async function load(s: IronSession<Session>, since: number) {
  const recent = (w: Workout) => Date.parse(w.start_time) >= since;
  const workouts = (await pages<Workout>(s, "/v1/workouts", "workouts", 10, (r) => r.every(recent))).filter(recent);
  const used = new Set(workouts.flatMap((w) => w.exercises.map((e) => e.exercise_template_id)));
  const all = await pages<Template>(s, "/v1/exercise_templates", "exercise_templates", 100);
  return {
    // Send the browser only what the calculations use: no notes, descriptions or photos.
    workouts: workouts.map((w) => ({ start_time: w.start_time, exercises: w.exercises.map((e) => ({ exercise_template_id: e.exercise_template_id, title: e.title, sets: e.sets.map((x) => ({ type: x.type, weight_kg: x.weight_kg, reps: x.reps })) })) })),
    templates: Object.fromEntries(all.filter((t) => used.has(t.id)).map((t) => [t.id, t])),
  };
}

export const fail = (e: unknown, status = 400) => Response.json({ error: e instanceof Error ? e.message : "Something went wrong" }, { status });
