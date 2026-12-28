import "server-only";
import { asVisitor, hasDatabase, withUser } from "@/lib/db";
import { onAir, upcoming, type ProgramMode, type RadioKind } from "@/lib/radio";

export type RadioTrack = {
  id: string; title: string; artist: string; kind: RadioKind; src: string; duration: number;
  clipId: string | null; position: number; active: boolean;
  theme: string | null; series: string | null; part: number | null; summary: string | null; aiStatus: "aucune" | "analysee" | "erreur";
};
export type RadioSettings = { name: string; tagline: string; onAir: boolean; epoch: number; mode: ProgramMode };

const COLS = `id, title, artist, kind, audio_url src, duration_seconds duration, clip_id "clipId", position, active,
  theme, series, series_part part, summary, ai_status "aiStatus"`;
const ORDER = "order by position, created_at";

export async function loadSettings(db: { query: (q: string) => Promise<{ rows: unknown[] }> }): Promise<RadioSettings> {
  const { rows } = await db.query(`select name, tagline, on_air "onAir", extract(epoch from epoch) * 1000 epoch, program_mode mode from radio_settings`);
  const r = rows[0] as { name: string; tagline: string; onAir: boolean; epoch: string; mode: ProgramMode } | undefined;
  return r ? { ...r, epoch: Number(r.epoch) } : { name: "Radio MSA", tagline: "", onAir: false, epoch: 0, mode: "manuel" };
}

/** Ce que le public entend : piste en cours, position, et la suite de la grille. */
export async function radioNow(nowMs = Date.now(), next = 8) {
  if (!hasDatabase()) return { name: "Radio MSA", tagline: "", onAir: false, serverTime: nowMs, now: null, next: [] };
  return asVisitor(async (db) => {
    const s = await loadSettings(db);
    const tracks = s.onAir ? (await db.query(`select ${COLS} from radio_tracks where active ${ORDER}`)).rows as RadioTrack[] : [];
    const cur = s.onAir ? onAir(tracks, s.epoch, nowMs) : null;
    const pub = (t: RadioTrack) => ({
      id: t.id, title: t.title, artist: t.artist, kind: t.kind, src: t.src, duration: t.duration, clipId: t.clipId,
      theme: t.theme, series: t.series, part: t.part, summary: t.summary,
    });
    return {
      name: s.name, tagline: s.tagline, onAir: !!cur, serverTime: nowMs,
      now: cur && { ...pub(tracks[cur.index]), offset: Math.floor(cur.offset), startsAt: cur.startsAt, endsAt: cur.startsAt + tracks[cur.index].duration * 1000 },
      next: cur ? upcoming(tracks, s.epoch, nowMs, Math.min(next, tracks.length - 1 || 0)).map((u) => ({ ...pub(u.track), startsAt: u.startsAt })) : [],
    };
  });
}
export type RadioNow = Awaited<ReturnType<typeof radioNow>>;

/** Grille complète pour l'administration. */
export async function radioAdmin(userId: string) {
  return withUser(userId, async (db) => ({
    settings: await loadSettings(db),
    tracks: (await db.query(`select ${COLS} from radio_tracks ${ORDER}`)).rows as RadioTrack[],
    clips: (await db.query(`select id, title, audio_url "audioUrl" from video_clips where audio_url is not null and published order by recorded_on desc nulls last`)).rows as { id: string; title: string; audioUrl: string }[],
  }));
}
