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
