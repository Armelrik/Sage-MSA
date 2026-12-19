import { getSession } from "@/lib/auth";
import { hasDatabase } from "@/lib/db";
import { readFile } from "@/lib/storage";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!hasDatabase() || !UUID.test(id)) return new Response("Introuvable", { status: 404 });
  // Fichier public d'abord (mis en cache), sinon avec les droits de l'utilisateur.
  let file = await readFile(null, id);
  if (!file) {
    const session = await getSession();
    if (session && !session.demo) file = await readFile(session.userId, id);
  }
  if (!file) return new Response("Introuvable", { status: 404 });
  const inline = file.mime.startsWith("image/") || file.mime === "application/pdf";
  return new Response(new Uint8Array(file.data), {
    headers: {
      "Content-Type": file.mime,
      "Content-Length": String(file.data.length),
      "Cache-Control": file.is_private ? "private, no-store" : "public, max-age=31536000, immutable",
      "Content-Disposition": `${inline ? "inline" : "attachment"}; filename*=UTF-8''${encodeURIComponent(file.filename ?? "fichier")}`,
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; sandbox",
    },
  });
}
