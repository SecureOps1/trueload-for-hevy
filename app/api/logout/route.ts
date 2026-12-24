import { session } from "../../../lib/hevy";
export async function POST() { (await session()).destroy(); return Response.json({ ok: true }); }
