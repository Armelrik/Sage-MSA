import "server-only";
import { withUser } from "@/lib/db";
import type { Session } from "@/lib/auth";

type Named = { name: string; n: number };
export type Stats = {
  testimonies: { by_status: Record<string, number>; submitted: number; published: number; avg_days_to_publish: number | null; by_church: Named[]; by_category: Named[]; monthly: { month: string; submitted: number; published: number }[] };
  content: { clips: number; clips_unlinked: number; news: number; events_upcoming: number; magazine: number; storage_mb: number };
  community: { members: number; new_members: number; active_members: number; push_devices: number; email_subscribers: number };
  audience: { views: number; shares: number; top: { entity: string; key: string; n: number; title?: string; href?: string }[] };
  notifications: { created: number; sent: number; failed: number };
};

const SOURCES: Record<string, { table: string; col: string; path: string }> = {
  testimony: { table: "testimonies", col: "title", path: "/temoignages" },
  clip: { table: "video_clips", col: "title", path: "/extraits" },
  news: { table: "news_articles", col: "title", path: "/news" },
  event: { table: "events", col: "name", path: "/programmes" },
  church: { table: "churches", col: "name", path: "/eglises" },
  speaker: { table: "speakers", col: "name", path: "/intervenants" },
};

export async function getStats(session: Session, days: number): Promise<Stats> {
  return withUser(session.userId, async (c) => {
    const s = (await c.query("select admin_stats($1) s", [days])).rows[0].s as Stats;
    for (const t of s.audience.top) {
      const src = SOURCES[t.entity];
      if (!src) continue;
      const r = await c.query(`select ${src.col} as title from ${src.table} where slug = $1`, [t.key]).catch(() => ({ rows: [] }));
      t.title = r.rows[0]?.title ?? t.key;
      t.href = `${src.path}/${t.key}`;
    }
    return s;
  });
}

type Row = { name: string; n: number };
export type ConnectionStats = {
  days: number;
  visits: { pages: number; visitors: number; today: number; daily: { day: string; visitors: number; pages: number }[]; top_pages: Row[]; devices: Row[]; sources: Row[] };
  logins: {
    total: number; members: number; registrations: number; failed_24h: number; via: Row[]; daily: { day: string; n: number }[];
    recent: { id: string; name: string; email: string; via: string; at: string; count: number }[] | null;
  };
};

export async function getConnectionStats(session: Session, days: number): Promise<ConnectionStats> {
  return withUser(session.userId, async (c) => (await c.query("select connection_stats($1) s", [days])).rows[0].s as ConnectionStats);
}
