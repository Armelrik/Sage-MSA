import { getSession } from "@/lib/auth";
import { hasDatabase } from "@/lib/db";
import { chunkedInfo, readChunkedRange, readFile } from "@/lib/storage";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!hasDatabase() || !UUID.test(id)) return new Response("Introuvable", { status: 404 });
  // Long fichier audio découpé : réponse par plages de 2 Mo au plus.
  const big = await chunkedInfo(null, id);
  if (big) return serveChunked(req, id, big);
  // Fichier public d'abord (mis en cache), sinon avec les droits de l'utilisateur.
  let file = await readFile(null, id);
  if (!file) {
    const session = await getSession();
    if (session && !session.demo) file = await readFile(session.userId, id);
  }
  if (!file) return new Response("Introuvable", { status: 404 });
  const inline = file.mime.startsWith("image/") || file.mime.startsWith("audio/") || file.mime === "application/pdf";
  const headers: Record<string, string> = {
    "Content-Type": file.mime,
    "Accept-Ranges": "bytes",
    "Cache-Control": file.is_private ? "private, no-store" : "public, max-age=31536000, immutable",
    "Content-Disposition": `${inline ? "inline" : "attachment"}; filename*=UTF-8''${encodeURIComponent(file.filename ?? "fichier")}`,
    "X-Content-Type-Options": "nosniff",
    "Content-Security-Policy": "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; sandbox",
  };
  // Lecture partielle (Range) : exigée par Safari et iOS pour l'audio.
  const range = /^bytes=(\d*)-(\d*)$/.exec(req.headers.get("range") ?? "");
  const size = file.data.length;
  if (range && (range[1] || range[2])) {
    let start = range[1] ? Number(range[1]) : Math.max(size - Number(range[2]), 0);
    let end = range[1] && range[2] ? Number(range[2]) : size - 1;
    end = Math.min(end, size - 1);
    if (start > end || start >= size) return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${size}` } });
    start = Math.max(start, 0);
    return new Response(new Uint8Array(file.data.subarray(start, end + 1)), {
      status: 206, headers: { ...headers, "Content-Range": `bytes ${start}-${end}/${size}`, "Content-Length": String(end - start + 1) },
    });
  }
  return new Response(new Uint8Array(file.data), { headers: { ...headers, "Content-Length": String(size) } });
}

const SLICE = 2 * 1024 * 1024;

/**
 * Lecture par plages (Range) d'un fichier stocké en morceaux. Sans plage, ou pour
 * une plage ouverte, on renvoie les 2 premiers Mo demandés : les lecteurs audio
 * redemandent la suite d'eux-mêmes.
 */
async function serveChunked(req: Request, id: string, f: { mime: string; size: number; filename: string | null }) {
  const size = Number(f.size);
  const headers: Record<string, string> = {
    "Content-Type": f.mime, "Accept-Ranges": "bytes", "Cache-Control": "public, max-age=31536000, immutable",
    "Content-Disposition": `inline; filename*=UTF-8''${encodeURIComponent(f.filename ?? "audio")}`, "X-Content-Type-Options": "nosniff",
  };
  const m = /^bytes=(\d*)-(\d*)$/.exec(req.headers.get("range") ?? "");
  let start = 0, end = size - 1;
  if (m && (m[1] || m[2])) {
    if (m[1]) { start = Number(m[1]); end = m[2] ? Math.min(Number(m[2]), size - 1) : size - 1; }
    else { start = Math.max(size - Number(m[2]), 0); }
    if (start > end || start >= size) return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${size}` } });
  }
  if (req.method === "HEAD") return new Response(null, { headers: { ...headers, "Content-Length": String(size) } });
  end = Math.min(end, start + SLICE - 1);
  const bytes = await readChunkedRange(null, id, start, end);
  return new Response(bytes, { status: 206, headers: { ...headers, "Content-Range": `bytes ${start}-${end}/${size}`, "Content-Length": String(bytes.length) } });
}
