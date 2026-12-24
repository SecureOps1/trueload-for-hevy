"use client";
import { useEffect, useMemo, useState } from "react";
import { demoBase, demoWorkouts, templates as demoTemplates } from "../lib/demo";
import { emptySettings, hasEmptyWeight, isDumbbell, summarize, takesBase, usesPair, type Settings, type Template, type Workout } from "../lib/engine";

type Data = { workouts: Workout[]; templates: Record<string, Template> };
const LB = 2.2046226;
type Tab = "week" | "muscles" | "setup";
const TABS: { id: Tab; label: string; icon: string }[] = [
  { id: "week", label: "This week", icon: "M5 20v-7M12 20V4M19 20v-11" },
  { id: "muscles", label: "Muscles", icon: "M4 6h16M4 12h11M4 18h7" },
  { id: "setup", label: "Setup", icon: "M4 8h9M17 8h3M4 16h3M11 16h9M15 5.5v5M9 13.5v5" },
];
const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

function Avatar({ t }: { t?: Template }) {
  const [broken, setBroken] = useState(false);
  return <span className="avatar" aria-hidden="true">{t?.thumbnail_url && !broken
    ? <img src={t.thumbnail_url} alt="" onError={() => setBroken(true)} /> : t?.title.charAt(0)}</span>;
}

function monday() {
  const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return d.getTime();
}
const read = <T,>(k: string, fallback: T): T => { try { return JSON.parse(localStorage.getItem(k) ?? "null") ?? fallback; } catch { return fallback; } };
const write = (k: string, v: unknown) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };

export default function Page() {
  const [data, setData] = useState<Data | null>(null);
  const [live, setLive] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [settings, setSettings] = useState<Settings>(emptySettings());
  const [unit, setUnit] = useState<"kg" | "lb">("kg");
  const [week, setWeek] = useState(0);
  const [tab, setTab] = useState<Tab>("week");

  const sample = (start: number) => {
    setLive(false); setData({ workouts: demoWorkouts(start), templates: demoTemplates });
    setSettings({ ...emptySettings(), base: { ...demoBase } });
  };

  useEffect(() => {
    const start = monday(); setWeek(start); setUnit(read("unit", "kg"));
    fetch(`/api/data?weekStart=${new Date(start).toISOString()}`).then((r) => r.json()).then((d) => {
      if (d.error) { setError(d.error); sample(start); }
      else if (d.connected) { setLive(true); setData(d); setSettings({ ...emptySettings(), ...read("settings", {}) }); }
      else sample(start);
    }).catch(() => { setError("Could not reach the server. Showing sample data."); sample(start); }).finally(() => setLoading(false));
  }, []);

  const result = useMemo(() => data && summarize(data.workouts, data.templates, settings, week), [data, settings, week]);
  const save = (next: Settings) => { setSettings(next); if (live) write("settings", next); };
  const toUnit = (kg: number) => Math.round((unit === "kg" ? kg : kg * LB) * 100) / 100;
  const show = (kg: number) => `${toUnit(kg).toLocaleString()} ${unit}`;
  const total = (kg: number) => `${Math.round(unit === "kg" ? kg : kg * LB).toLocaleString()} ${unit}`;
  const used = data ? Object.values(data.templates).filter((t) => takesBase(t) || isDumbbell(t)).sort((a, b) => a.title.localeCompare(b.title)) : [];
  const equipment = (t: Template) => (
    <div className="row" key={t.id}>
      <Avatar t={t} />
      <span className="grow">{t.title}</span>
      {takesBase(t) && <label className="mute">+ <input type="number" min={0} step="any" placeholder="0" aria-label={`Empty weight for ${t.title} in ${unit}`}
        value={settings.base[t.id] ? toUnit(settings.base[t.id]) : ""}
        onChange={(e) => save({ ...settings, base: { ...settings.base, [t.id]: Math.max(0, +e.target.value) / (unit === "kg" ? 1 : LB) } })} /> {unit}</label>}
      {isDumbbell(t) && <label className="mute"><input type="checkbox" checked={usesPair(t, settings)}
        onChange={(e) => save({ ...settings, pair: { ...settings.pair, [t.id]: e.target.checked } })} /> Two dumbbells</label>}
    </div>
  );

  const top = result ? Math.max(1, ...result.days.map((d) => d.truth)) : 1;
  const open = result?.muscles.filter((m) => m.left) ?? [];
  const met = result?.muscles.filter((m) => !m.left) ?? [];
  const muscle = (m: (typeof open)[number]) => (
    <div className="row" key={m.muscle}>
      <div className="grow">
        <div className="line"><strong className="cap">{m.muscle}</strong><span className={m.left ? "mute" : "good"}>{m.left ? `${m.left} left` : m.target ? "Done" : "Extra"}</span></div>
        <div className={`bar ${m.left ? "" : "full"}`}><i style={{ width: `${m.target ? Math.min(100, (m.sets / m.target) * 100) : 100}%` }} /></div>
        <span className="mute">{m.target ? `${m.sets} of ${m.target} sets` : `${m.sets} sets`}</span>
      </div>
      <input type="number" inputMode="numeric" min={0} max={60} aria-label={`Weekly target for ${m.muscle}`} value={m.target}
        onChange={(e) => { const t = { ...settings.target }; if (e.target.value === "") delete t[m.muscle]; else t[m.muscle] = Math.max(0, +e.target.value); save({ ...settings, target: t }); }} />
    </div>
  );

  return (
    <>
      <header className="top">
        <img src="/logo.svg" alt="" />
        <h1>TrueLoad <span>for Hevy</span></h1>
        <button className="unit" aria-label={`Weights in ${unit}. Switch to ${unit === "kg" ? "lb" : "kg"}`}
          onClick={() => { const u = unit === "kg" ? "lb" : "kg"; setUnit(u); write("unit", u); }}>{unit}</button>
      </header>

      <main>
        {error && <p className="notice bad" role="alert">{error}</p>}
        {loading && <div className="skeleton" role="status" aria-label="Loading your week"><i /><i /><i /></div>}
        {!loading && !live && (
          <section className="notice">
            <p>This is made-up sample data. Connect to see your own week</p>
            <a className="btn" href="/api/oauth/login">Connect Hevy</a>
          </section>
        )}

        {!loading && result && data && tab === "week" && <>
          <section>
            <dl className="stats">
              <div><dt>Workouts</dt><dd>{result.sessions}</dd></div>
              <div><dt>As logged</dt><dd>{total(result.logged)}</dd></div>
              <div><dt>True load</dt><dd className="accent">{total(result.truth)}</dd></div>
            </dl>
            <div className="chart" role="img" aria-label={result.days.map((d, i) => `${DAYS[i]} ${total(d.truth)}`).join(", ")}>
              {result.days.map((d, i) => (
                <div className="col" key={DAYS[i]} title={`${DAYS[i]}: ${total(d.logged)} logged, ${total(d.truth)} true load`}>
                  <div className="stack">
                    <i className="added" style={{ height: `${(Math.max(0, d.truth - d.logged) / top) * 100}%` }} />
                    <i style={{ height: `${(Math.min(d.truth, d.logged) / top) * 100}%` }} />
                  </div>
                  <span>{DAYS[i]}</span>
                </div>
              ))}
            </div>
            <p className="key"><span><i />As logged</span><span><i className="added" />Added by TrueLoad</span></p>
            <p className="mute">Weight × reps without warm-ups. True load adds bar and sled weights and counts both dumbbells</p>
          </section>

          <section>
            <h2>Better than the last four weeks</h2>
            {result.records.length === 0 && <p className="mute">No new bests yet this week. They appear here when a lift beats your recent four weeks</p>}
            {result.records.map((r) => (
              <div className="row" key={r.id}>
                <Avatar t={data.templates[r.id]} />
                <div className="grow"><strong>{r.title}</strong>
                  <div className="mute">{r.kind === "less help" ? "Help " : ""}{show(r.beforeKg)} × {r.beforeReps} → <b>{show(r.nowKg)} × {r.nowReps}</b></div></div>
                <span className="good">{r.kind === "less help" ? "Less help" : "Stronger"}</span>
              </div>
            ))}
          </section>
        </>}

        {!loading && result && tab === "muscles" && <>
          <section>
            <h2>Sets left this week</h2>
            {open.length === 0 && <p className="mute">{met.length ? "Every target is met" : "No training found in the last five weeks"}</p>}
            {open.map(muscle)}
          </section>
          {met.length > 0 && <section><h2>Done</h2>{met.map(muscle)}</section>}
          <p className="mute pad">The box is your weekly target, starting from your average over recent weeks. A helper muscle counts as half a set. Chest and shoulder splits are estimated from exercise names</p>
        </>}

        {!loading && data && tab === "setup" && <>
          <section>
            <h2>Bar and sled weights</h2>
            <p className="mute">Set once. Add the empty weight only if you do not already include it when logging</p>
            {used.filter(hasEmptyWeight).map(equipment)}
            {[
              { label: "Dumbbell exercises", list: used.filter(isDumbbell) },
              { label: "Cables and other machines", list: used.filter((t) => takesBase(t) && !hasEmptyWeight(t)) },
            ].map((g) => g.list.length > 0 && (
              <details key={g.label}><summary>{g.label}<span className="mute">{g.list.length}</span></summary>{g.list.map(equipment)}</details>
            ))}
          </section>
          <section>
            <h2>Privacy</h2>
            <p className="mute">TrueLoad only reads your workouts and exercise list, and never changes anything in Hevy. Your training data is not stored on our server. Sign-in tokens stay in an encrypted cookie, and your equipment and targets stay in this browser.</p>
            {live && <button className="btn quiet" onClick={async () => { await fetch("/api/logout", { method: "POST" }); location.reload(); }}>Disconnect Hevy</button>}
          </section>
        </>}

        <p className="mute pad">TrueLoad is an independent add-on for Hevy, not sponsored or endorsed by Hevy. It is not medical advice.</p>
      </main>

      <nav>
        {TABS.map((t) => (
          <button key={t.id} aria-current={tab === t.id ? "page" : undefined} onClick={() => { setTab(t.id); scrollTo(0, 0); }}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d={t.icon} /></svg>{t.label}
          </button>
        ))}
      </nav>
    </>
  );
}
