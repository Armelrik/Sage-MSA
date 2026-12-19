import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { hasDatabase } from "@/lib/db";
import { MAX_UPLOAD_BYTES, storeFile, UploadError, type Purpose } from "@/lib/storage";

export async function POST(req: Request) {
  const session = await getSession();
  if (!session || session.demo || !hasDatabase()) return NextResponse.json({ error: "Connectez-vous pour envoyer un fichier." }, { status: 401 });
  if (Number(req.headers.get("content-length") ?? 0) > MAX_UPLOAD_BYTES + 64 * 1024)
    return NextResponse.json({ error: "Fichier trop volumineux (4 Mo maximum)." }, { status: 413 });
  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  const purpose = form?.get("purpose") === "public" ? "public" : ("testimony" as Purpose);
  if (!(file instanceof File)) return NextResponse.json({ error: "Aucun fichier reçu." }, { status: 400 });
  try {
    const stored = await storeFile(session, { bytes: new Uint8Array(await file.arrayBuffer()), name: file.name }, purpose, form?.get("medical") === "1");
    return NextResponse.json(stored);
  } catch (e) {
    if (e instanceof UploadError) return NextResponse.json({ error: e.message }, { status: e.status });
    throw e;
  }
}
