import { getClips, normalize } from "@/lib/data";
import { ok } from "@/lib/api";
import { clipCard } from "@/lib/api-views";

export async function GET(req: Request) {
  const u = new URL(req.url).searchParams;
  const kind = u.get("kind");
  const audio = u.get("audio") === "1";
  const q = normalize(u.get("q")?.slice(0, 100) ?? "");
  const clips = (await getClips()).filter((c) => (!kind || c.kind === kind) && (!audio || Boolean(c.audioUrl)) && (!q || normalize(`${c.title} ${c.description}`).includes(q)));
  return ok({ clips: clips.map(clipCard) }, { cache: 60 });
}
