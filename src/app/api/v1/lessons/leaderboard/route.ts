import { getSession } from "@/lib/auth";
import { fail, ok } from "@/lib/api";
import { userMessage } from "@/lib/community";
import { churchLeaderboard, leaderboard, leaderboardVisibility, PERIODS, setLeaderboardVisibility, type Period } from "@/lib/lessons";

/** Classement des membres et des églises : ?periode=semaine|mois|tout. */
export async function GET(req: Request) {
  const session = await getSession();
  if (!session) return fail("Connectez-vous pour voir le classement.", 401);
  const p = new URL(req.url).searchParams.get("periode") ?? "semaine";
  const period = (p in PERIODS ? p : "semaine") as Period;
  const [members, churches, visible] = await Promise.all([leaderboard(session, period, 50), churchLeaderboard(session, period), leaderboardVisibility(session)]);
  return ok({ period, periods: Object.entries(PERIODS).map(([value, label]) => ({ value, label })), members, churches, visible });
}

/** Apparaître ou non sous son nom : { visible }. */
export async function PATCH(req: Request) {
  const session = await getSession();
  if (!session) return fail("Non connecté.", 401);
  const body = (await req.json().catch(() => null)) as { visible?: unknown } | null;
  if (typeof body?.visible !== "boolean") return fail("Paramètre « visible » attendu.");
  try { await setLeaderboardVisibility(session, body.visible); return ok({ visible: body.visible }); } catch (e) { return fail(userMessage(e)); }
}
