import "server-only";
import { withUser } from "@/lib/db";
import type { Session } from "@/lib/auth";
import { can } from "@/lib/permissions";

// Fichiers stockés dans Neon (media_assets.data, bytea). Taille limitée pour
// rester sous la limite de requête de Vercel (4,5 Mo) : les images sont
// réduites dans le navigateur avant l'envoi.

export const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;
const DAILY_PRIVATE_QUOTA = 20;

const SIGNATURES: { mime: string; kind: "image" | "document"; test: (b: Uint8Array) => boolean }[] = [
  { mime: "image/jpeg", kind: "image", test: (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
  { mime: "image/png", kind: "image", test: (b) => b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47 },
  { mime: "image/webp", kind: "image", test: (b) => String.fromCharCode(...b.slice(0, 4)) === "RIFF" && String.fromCharCode(...b.slice(8, 12)) === "WEBP" },
  { mime: "application/pdf", kind: "document", test: (b) => String.fromCharCode(...b.slice(0, 5)) === "%PDF-" },
];

/** Type réel du fichier d'après son contenu (et non son extension). */
export function sniff(bytes: Uint8Array) {
  return SIGNATURES.find((s) => s.test(bytes)) ?? null;
}

export const canUploadPublic = (s: Session) =>
  ["media.manage", "events.manage", "magazine.manage", "news.write", "library.manage"].some((p) => can(s.roles, p as never));

export type Purpose = "public" | "testimony";

export async function storeFile(session: Session, file: { bytes: Uint8Array; name: string }, purpose: Purpose, medical = false) {
  if (file.bytes.length === 0) throw new UploadError("Fichier vide.");
  if (file.bytes.length > MAX_UPLOAD_BYTES) throw new UploadError("Fichier trop volumineux (4 Mo maximum).");
  const type = sniff(file.bytes);
  if (!type) throw new UploadError("Format non accepté : JPEG, PNG, WebP ou PDF.");
  if (purpose === "public" && !canUploadPublic(session)) throw new UploadError("Envoi réservé aux équipes MSA.", 403);
  const isPrivate = purpose === "testimony";
  const name = file.name.replace(/[^\p{L}\p{N}._ -]/gu, "_").slice(0, 120) || "fichier";

  return withUser(session.userId, async (c) => {
    if (isPrivate) {
      const { rows } = await c.query(
        "select count(*)::int n from media_assets where uploaded_by = $1 and purpose = 'testimony' and created_at > now() - interval '1 day'",
        [session.userId]);
      if (rows[0].n >= DAILY_PRIVATE_QUOTA) throw new UploadError("Limite quotidienne d'envoi atteinte. Réessayez demain.", 429);
    }
    const { rows } = await c.query(
      `with g as (select gen_random_uuid() id)
       insert into media_assets (id, kind, url, storage_key, is_private, is_medical_proof, uploaded_by, mime, size_bytes, filename, data, purpose)
       select g.id, $1, '/api/media/' || g.id, 'neon', $2, $3, $4, $5, $6, $7, $8, $9 from g returning id, url`,
      [type.kind, isPrivate, isPrivate && medical, session.userId, type.mime, file.bytes.length, name, Buffer.from(file.bytes), purpose]);
    const { id, url } = rows[0] as { id: string; url: string };
    return { id, url, mime: type.mime, kind: type.kind, name, size: file.bytes.length };
  });
}

export class UploadError extends Error {
  constructor(message: string, public status = 400) { super(message); }
}

/** Lit un fichier en appliquant la RLS de l'utilisateur (null = visiteur). */
export async function readFile(userId: string | null, id: string) {
  return withUser(userId, async (c) =>
    (await c.query("select mime, data, is_private, filename from media_assets where id = $1 and data is not null", [id])).rows[0] as
      { mime: string; data: Buffer; is_private: boolean; filename: string | null } | undefined);
}

export type TestimonyFile = {
  testimonyId: string; id: string; url: string; kind: string; name: string | null; caption: string | null;
  isPrivate: boolean; medical: boolean; mediaConsent: boolean;
};

/** Pièces jointes des témoignages, selon les droits (le comité voit tout, le média sans les justificatifs). */
export async function testimonyFiles(session: Session, testimonyIds: string[]): Promise<TestimonyFile[]> {
  if (!testimonyIds.length || session.demo) return [];
  return withUser(session.userId, async (c) => (await c.query(
    `select tm.testimony_id, m.id, m.url, m.kind, m.filename, tm.caption, m.is_private, m.is_medical_proof,
       coalesce((select cr.media_usage from consent_records cr where cr.testimony_id = tm.testimony_id order by cr.created_at desc limit 1), false) consent
     from testimony_media tm join media_assets m on m.id = tm.media_id
     where tm.testimony_id = any($1) order by tm.created_at`, [testimonyIds])).rows.map((r) => ({
    testimonyId: r.testimony_id, id: r.id, url: r.url, kind: r.kind, name: r.filename, caption: r.caption,
    isPrivate: r.is_private, medical: r.is_medical_proof, mediaConsent: r.consent,
  })));
}

/** Photos rendues publiques par le comité, pour un témoignage publié. */
export async function publicTestimonyPhotos(testimonyId: string) {
  return withUser(null, async (c) => (await c.query(
    `select m.url, tm.caption from testimony_media tm join media_assets m on m.id = tm.media_id
     where tm.testimony_id = $1 and m.kind = 'image' and not m.is_private order by tm.created_at`, [testimonyId])).rows as { url: string; caption: string | null }[]);
}

// ── Longs fichiers audio (radio) : découpés en morceaux de 3 Mo ─────────────

export const AUDIO_CHUNK = 3 * 1024 * 1024;
export const MAX_AUDIO_BYTES = 300 * 1024 * 1024;

/** Type audio réel d'après le début du fichier. */
export function sniffAudio(b: Uint8Array): string | null {
  const s = (i: number, n: number) => String.fromCharCode(...b.slice(i, i + n));
  if (s(0, 3) === "ID3" || (b[0] === 0xff && (b[1] & 0xe0) === 0xe0)) return "audio/mpeg";
  if (s(4, 4) === "ftyp") return "audio/mp4";
  if (s(0, 4) === "OggS") return "audio/ogg";
  if (s(0, 4) === "RIFF" && s(8, 4) === "WAVE") return "audio/wav";
  return null;
}

export async function startAudioUpload(session: Session, name: string, size: number) {
  if (!can(session.roles, "radio.manage")) throw new UploadError("Envoi réservé aux programmateurs de la radio.", 403);
  if (!(size > 0) || size > MAX_AUDIO_BYTES) throw new UploadError("Fichier trop volumineux (300 Mo maximum).", 413);
  const clean = name.replace(/[^\p{L}\p{N}._ -]/gu, "_").slice(0, 120) || "audio";
  return withUser(session.userId, async (c) => {
    const { rows } = await c.query(
      `with g as (select gen_random_uuid() id)
       insert into media_assets (id, kind, url, storage_key, is_private, uploaded_by, mime, size_bytes, filename, purpose, chunked, complete)
       select g.id, 'audio', '/api/media/' || g.id, 'neon-chunks', false, $1, 'application/octet-stream', $2, $3, 'public', true, false from g returning id`,
      [session.userId, size, clean]);
    return rows[0].id as string;
  });
}

export async function putAudioChunk(session: Session, id: string, n: number, bytes: Uint8Array) {
  if (!Number.isInteger(n) || n < 0 || n > 199 || !bytes.length || bytes.length > AUDIO_CHUNK) throw new UploadError("Morceau invalide.");
  await withUser(session.userId, async (c) => {
    if (n === 0) {
      const mime = sniffAudio(bytes);
      if (!mime) throw new UploadError("Format non accepté : MP3, M4A, OGG ou WAV.");
      await c.query("update media_assets set mime = $2 where id = $1", [id, mime]);
    }
    await c.query("delete from media_chunks where media_id = $1 and n = $2", [id, n]);
    await c.query("insert into media_chunks (media_id, n, data) values ($1, $2, $3)", [id, n, Buffer.from(bytes)]);
  });
}

export async function finishAudioUpload(session: Session, id: string) {
  return withUser(session.userId, async (c) => {
    const { rows } = await c.query(
      `select m.size_bytes, m.mime, count(k.n)::int parts, coalesce(sum(length(k.data)), 0)::bigint total
       from media_assets m left join media_chunks k on k.media_id = m.id where m.id = $1 and m.chunked and not m.complete group by m.id`, [id]);
    const r = rows[0] as { size_bytes: number; mime: string; parts: number; total: string } | undefined;
    if (!r) throw new UploadError("Envoi introuvable.", 404);
    if (Number(r.total) !== r.size_bytes || r.parts !== Math.ceil(r.size_bytes / AUDIO_CHUNK)) throw new UploadError("Envoi incomplet : recommencez.");
    if (!r.mime.startsWith("audio/")) throw new UploadError("Format non accepté.");
    await c.query("update media_assets set complete = true where id = $1", [id]);
    return { id, url: `/api/media/${id}`, mime: r.mime, size: r.size_bytes };
  });
}

/** Métadonnées d'un fichier découpé, avec la RLS du lecteur. */
export async function chunkedInfo(userId: string | null, id: string) {
  return withUser(userId, async (c) => (await c.query(
    "select mime, size_bytes size, filename from media_assets where id = $1 and chunked and complete", [id])).rows[0] as
    { mime: string; size: number; filename: string | null } | undefined);
}

/** Octets [start, end] d'un fichier découpé. */
export async function readChunkedRange(userId: string | null, id: string, start: number, end: number) {
  const a = Math.floor(start / AUDIO_CHUNK), b = Math.floor(end / AUDIO_CHUNK);
  const rows = await withUser(userId, async (c) => (await c.query(
    "select n, data from media_chunks where media_id = $1 and n between $2 and $3 order by n", [id, a, b])).rows as { n: number; data: Buffer }[]);
  const out = new Uint8Array(end - start + 1);
  for (const r of rows) {
    const base = r.n * AUDIO_CHUNK;
    const from = Math.max(start, base), to = Math.min(end, base + r.data.length - 1);
    if (to >= from) out.set(r.data.subarray(from - base, to - base + 1), from - start);
  }
  return out;
}
