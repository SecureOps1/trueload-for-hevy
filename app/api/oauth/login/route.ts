import { redirect } from "next/navigation";
import { configured, redirectUri, session } from "../../../../lib/hevy";

export async function GET() {
  if (!configured()) return new Response("Hevy sign-in is not set up yet. See the README.", { status: 503 });
  const s = await session();
  s.state = crypto.randomUUID();
  await s.save();
  redirect(`https://hevy.com/oauth/authorize?${new URLSearchParams({ client_id: process.env.HEVY_CLIENT_ID!, redirect_uri: redirectUri(), state: s.state })}`);
}
