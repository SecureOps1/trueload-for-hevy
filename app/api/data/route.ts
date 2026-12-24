import { configured, fail, load, session } from "../../../lib/hevy";

export async function GET(req: Request) {
  try {
    if (!configured()) return Response.json({ connected: false });
    const s = await session();
    if (!s.tokens) return Response.json({ connected: false });
    const weekStart = Date.parse(new URL(req.url).searchParams.get("weekStart") ?? "");
    if (!Number.isFinite(weekStart)) return fail(new Error("Missing week start."));
    return Response.json({ connected: true, ...(await load(s, weekStart - 28 * 86_400_000)) });
  } catch (e) { return fail(e); }
}
