import { ok } from "@/lib/api";
import { currentLive, pastLives } from "@/lib/live";

// Direct en cours (null s'il n'y en a pas) et derniers directs. Mis en cache 20 s.
export async function GET(req: Request) {
  const withPast = new URL(req.url).searchParams.get("past") === "1";
  const [live, past] = await Promise.all([currentLive(), withPast ? pastLives() : Promise.resolve([])]);
  return ok({ live, past }, { cache: 20 });
}
