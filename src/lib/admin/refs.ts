import "server-only";
import { withUser } from "@/lib/db";
import type { Session } from "@/lib/auth";

export type Opt = { value: string; label: string };

/** Listes de choix communes : programmes, intervenants, églises. */
export async function refOptions(session: Session) {
  return withUser(session.userId, async (c) => {
    const [events, speakers, churches] = await Promise.all([
      c.query("select id, name as title, starts_at from events order by starts_at desc"),
      c.query("select id, name from speakers order by name"),
      c.query("select id, name, city from churches order by name"),
    ]);
    return {
      events: events.rows.map((r) => ({ value: r.id, label: `${r.title} (${new Date(r.starts_at).toLocaleDateString("fr-FR", { timeZone: "UTC" })})` })) as Opt[],
      speakers: speakers.rows.map((r) => ({ value: r.id, label: r.name })) as Opt[],
      churches: churches.rows.map((r) => ({ value: r.id, label: r.city ? `${r.name} — ${r.city}` : r.name })) as Opt[],
    };
  });
}
