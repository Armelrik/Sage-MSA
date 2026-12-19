// Met à jour en base les vidéos de src/lib/data/seed.ts dont le lien est renseigné
// (ajout d'un nouvel extrait, lien YouTube, durée, couverture), sans toucher au reste.
// Usage : DATABASE_URL=… npm run db:clips
import "./neon-proxy";
import { createPool } from "../src/lib/db/pool";
import * as seed from "../src/lib/data/seed";
import { BOOKS } from "../src/lib/bible/books";
import { parseTimecode } from "../src/lib/video";

async function main() {
  const pool = createPool(process.env.DATABASE_URL!);
  const c = await pool.connect();
  let n = 0;
  try {
    await c.query("begin");
    for (const clip of seed.CLIPS.filter((x) => !x.sourceUrl.includes("VIDEO_ID_A_RENSEIGNER"))) {
      const src = await c.query(
        `insert into video_sources (url, platform, duration_seconds, event_id) values ($1,$2,$3,$4)
         on conflict (url) do update set duration_seconds = excluded.duration_seconds, event_id = excluded.event_id returning id`,
        [`${clip.sourceUrl}#${clip.slug}`, clip.platform, clip.fullDuration ? parseTimecode(clip.fullDuration) : null, clip.eventId ?? null]);
      await c.query(
        `insert into video_clips (id, slug, source_id, title, description, kind, start_seconds, end_seconds, is_full_video, cover_url,
           speaker_id, church_id, event_id, recorded_on, published, full_duration)
         values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,true,$15)
         on conflict (id) do update set source_id = excluded.source_id, title = excluded.title, description = excluded.description,
           start_seconds = excluded.start_seconds, end_seconds = excluded.end_seconds, cover_url = excluded.cover_url,
           event_id = excluded.event_id, full_duration = excluded.full_duration, updated_at = now()`,
        [clip.id, clip.slug, src.rows[0].id, clip.title, clip.description, clip.kind, clip.startSeconds, clip.endSeconds ?? null, clip.isFullVideo,
         clip.cover, clip.speakerId ?? null, clip.churchId ?? null, clip.eventId ?? null, clip.date, clip.fullDuration ?? null]);
      await c.query("delete from sermon_verses where clip_id = $1", [clip.id]);
      for (const v of clip.verses)
        await c.query("insert into sermon_verses (clip_id, book_id, chapter, verse_start, verse_end) values ($1,$2,$3,$4,$5)",
          [clip.id, BOOKS.find((b) => b.osis === v.book)!.order, v.chapter, v.verseStart, v.verseEnd ?? null]);
      // L'ancienne source « à renseigner » de cet extrait n'est plus utilisée.
      await c.query("delete from video_sources where url like '%VIDEO_ID_A_RENSEIGNER#' || $1 and not exists (select 1 from video_clips where source_id = video_sources.id)", [clip.slug]);
      n++;
    }
    await c.query("commit");
    console.log(`${n} vidéo(s) à jour.`);
  } catch (e) {
    await c.query("rollback");
    throw e;
  } finally {
    c.release();
    await pool.end();
  }
}
main().catch((e) => { console.error(e); process.exit(1); });
