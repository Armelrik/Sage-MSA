// Charge le référentiel (livres, traductions, églises, catégories…) et les
// contenus de démonstration dans Neon.
// Usage : DATABASE_URL=… npm run db:seed            (référentiel + démo)
//         DATABASE_URL=… npm run db:seed -- --ref   (référentiel seul)
import "./neon-proxy";
import type { PoolClient } from "pg";
import { createPool } from "../src/lib/db/pool";
import { BOOKS } from "../src/lib/bible/books";
import { VERSIONS, getChapterSample, sampleChapters } from "../src/lib/bible/text";
import * as seed from "../src/lib/data/seed";
import { parseTimecode } from "../src/lib/video";
import { officialPlans } from "../src/lib/plans";

const referenceOnly = process.argv.includes("--ref");

async function reference(c: PoolClient) {
  for (const b of BOOKS)
    await c.query(`insert into bible_books (id, osis, slug, name_fr, abbr_fr, testament, chapters) values ($1,$2,$3,$4,$5,$6,$7)
      on conflict (id) do update set name_fr = excluded.name_fr, chapters = excluded.chapters`, [b.order, b.osis, b.slug, b.name, b.abbr, b.testament, b.chapters]);
  for (const v of VERSIONS)
    await c.query(`insert into bible_versions (code, name, license, licensed, is_default) values ($1,$2,$3,$4,$5)
      on conflict (code) do update set name = excluded.name, license = excluded.license`, [v.code, v.name, v.license, v.licensed, !!v.isDefault]);
  // Échantillon LSG (remplacé par l'import intégral : npm run bible:import)
  for (const { book, chapter } of sampleChapters())
    for (const l of getChapterSample("lsg", book, chapter))
      await c.query(`insert into bible_verses (version_id, book_id, chapter, verse, text)
        values ((select id from bible_versions where code = 'lsg'), $1, $2, $3, $4) on conflict do nothing`,
        [BOOKS.find((b) => b.osis === book)!.order, chapter, l.verse, l.text]);
  for (const ch of seed.CHURCHES)
    await c.query(`insert into churches (id, slug, name, country, city, description, is_main) values ($1,$2,$3,$4,$5,$6,$7) on conflict (id) do nothing`,
      [ch.id, ch.slug, ch.name, ch.country, ch.city, ch.description, !!ch.isMain]);
  for (const [i, cat] of seed.CATEGORIES.entries())
    await c.query(`insert into categories (id, slug, name, position) values ($1,$2,$3,$4) on conflict (id) do nothing`, [cat.id, cat.slug, cat.name, i]);
  for (const s of seed.SPEAKERS)
    await c.query(`insert into speakers (id, slug, name, role, ministry, country, bio, photo_url) values ($1,$2,$3,$4,$5,$6,$7,$8) on conflict (id) do nothing`,
      [s.id, s.slug, s.name, s.role, s.ministry, s.country, s.bio, s.photo ?? null]);
  for (const e of seed.EVENTS) {
    await c.query(`insert into events (id, slug, name, series, theme, type, description, starts_at, ends_at, country, city, venue, church_id, poster_url, status)
      values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15) on conflict (id) do nothing`,
      [e.id, e.slug, e.name, e.series ?? null, e.theme ?? null, e.type, e.description, e.startsAt, e.endsAt ?? null, e.country, e.city, e.venue, e.churchId ?? null, e.poster ?? null, e.status]);
    for (const sp of e.speakerIds) await c.query("insert into event_speakers (event_id, speaker_id) values ($1,$2) on conflict do nothing", [e.id, sp]);
    for (const s of e.sessions ?? []) await c.query("insert into event_sessions (event_id, label, starts_at) values ($1,$2,$3)", [e.id, s.label, s.date]);
  }
  for (const p of officialPlans()) {
    const r = await c.query(`insert into reading_plans (slug, title, description, total_days, is_official) values ($1,$2,$3,$4,true)
      on conflict (slug) do update set title = excluded.title, description = excluded.description, total_days = excluded.total_days returning id`,
      [p.slug, p.title, p.description, p.totalDays]);
    for (const d of p.days)
      await c.query(`insert into reading_plan_days (plan_id, day, readings) values ($1,$2,$3)
        on conflict (plan_id, day) do update set readings = excluded.readings`, [r.rows[0].id, d.day, JSON.stringify(d.readings)]);
  }
  for (const m of seed.MAGAZINE)
    await c.query(`insert into magazine_publications (id, title, issue_label, published_on, description, external_url) values ($1,$2,$3,$4,$5,$6) on conflict (id) do nothing`,
      [m.id, m.title, m.issue, m.date, m.description, m.url]);
}

async function demo(c: PoolClient) {
  for (const clip of seed.CLIPS) {
    const src = await c.query(`insert into video_sources (url, platform, duration_seconds, event_id) values ($1,$2,$3,$4)
      on conflict (url) do update set url = excluded.url returning id`,
      [`${clip.sourceUrl}#${clip.slug}`, clip.platform, clip.fullDuration ? parseTimecode(clip.fullDuration) : null, clip.eventId ?? null]);
    await c.query(`insert into video_clips (id, slug, source_id, title, description, kind, start_seconds, end_seconds, is_full_video, cover_url, speaker_id, church_id, event_id, recorded_on, published, full_duration)
      values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,true,$15) on conflict (id) do nothing`,
      [clip.id, clip.slug, src.rows[0].id, clip.title, clip.description, clip.kind, clip.startSeconds, clip.endSeconds ?? null, clip.isFullVideo, clip.cover, clip.speakerId ?? null, clip.churchId ?? null, clip.eventId ?? null, clip.date, clip.fullDuration ?? null]);
    for (const v of clip.verses)
      await c.query("insert into sermon_verses (clip_id, book_id, chapter, verse_start, verse_end) values ($1,$2,$3,$4,$5)",
        [clip.id, BOOKS.find((b) => b.osis === v.book)!.order, v.chapter, v.verseStart, v.verseEnd ?? null]);
  }
  for (const t of seed.TESTIMONIES) {
    await c.query(`insert into testimonies (id, slug, title, summary, story, contributor_name, contributor_email, public_name, is_anonymous, church_id, event_id, speaker_id, event_date, status, qualification, published_at)
      values ($1,$2,$3,$4,$5,'Démonstration','demo@sage-msa.invalid',$6,$7,$8,$9,$10,$11,$12,$13,$14) on conflict (id) do nothing`,
      [t.id, t.slug, t.title, t.summary, JSON.stringify({ paragraphs: t.story }), t.publicName, t.publicName === "Anonyme", t.churchId, t.eventId ?? null, t.speakerId ?? null, t.eventDate, t.status, t.qualification, t.publishedAt ?? null]);
    for (const [i, cat] of t.categoryIds.entries()) await c.query("insert into testimony_categories values ($1,$2,$3) on conflict do nothing", [t.id, cat, i === 0]);
    for (const clip of t.clipIds) await c.query("insert into testimony_clip_relations (testimony_id, clip_id) values ($1,$2) on conflict do nothing", [t.id, clip]);
    for (const v of t.verses)
      await c.query(`insert into testimony_verses (testimony_id, book_id, chapter, verse_start, verse_end, version_id, association, note)
        values ($1,$2,$3,$4,$5,(select id from bible_versions where code = $6),$7,$8)`,
        [t.id, BOOKS.find((b) => b.osis === v.book)!.order, v.chapter, v.verseStart, v.verseEnd ?? null, v.version, v.association, v.note ?? null]);
  }
  for (const n of seed.NEWS)
    await c.query(`insert into news_articles (id, slug, title, subtitle, body, image_url, category_id, status, featured, published_at, church_id, event_id)
      values ($1,$2,$3,$4,$5,$6,(select id from news_categories where slug = $7),$8,$9,$10,$11,$12) on conflict (id) do nothing`,
      [n.id, n.slug, n.title, n.subtitle, n.body.join("\n\n"), n.image, n.category, n.status, !!n.featured, n.publishedAt, n.churchId ?? null, n.eventId ?? null]);
}

async function main() {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL manquant");
  const pool = createPool(process.env.DATABASE_URL!);
  const c = await pool.connect();
  try {
    await c.query("begin");
    await c.query("select set_config('app.seeding', 'on', true)");
    await reference(c);
    if (!referenceOnly) await demo(c);
    await c.query("commit");
    console.log(referenceOnly ? "Référentiel chargé." : "Référentiel et contenus de démonstration chargés.");
  } catch (e) {
    await c.query("rollback");
    throw e;
  } finally {
    c.release();
    await pool.end();
  }
}

main().catch((e) => { console.error(e); process.exit(1); });
