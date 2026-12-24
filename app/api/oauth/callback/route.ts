import { redirect } from "next/navigation";
import { appUrl, fail, redirectUri, session, token } from "../../../../lib/hevy";

export async function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  const s = await session();
  const code = q.get("code");
  if (!code) redirect(appUrl());
  if (!s.state || q.get("state") !== s.state) return fail(new Error("Sign-in expired. Please try again."));
  s.state = undefined;
  try { await token(s, { grant_type: "authorization_code", code, redirect_uri: redirectUri() }); } catch (e) { return fail(e); }
  redirect(appUrl());
}
