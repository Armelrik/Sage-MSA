import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { hasDatabase } from "@/lib/db";
import { AUDIO_CHUNK, finishAudioUpload, putAudioChunk, startAudioUpload, UploadError } from "@/lib/storage";

// Envoi d'un long fichier audio en morceaux de 3 Mo (limite de 4,5 Mo par requête sur Vercel) :
// POST ?step=start {name,size} → {id, chunk} ; PUT ?id=…&n=… (octets bruts) ; POST ?step=finish&id=… → {url}.

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const maxDuration = 60;

async function guard() {
  const session = await getSession();
  if (!session || session.demo || !hasDatabase()) throw new UploadError("Connectez-vous pour envoyer un fichier.", 401);
  return session;
}
const fail = (e: unknown) => {
  if (e instanceof UploadError) return NextResponse.json({ error: e.message }, { status: e.status });
  console.error(e);
  return NextResponse.json({ error: "Envoi impossible. Réessayez." }, { status: 500 });
};

export async function POST(req: Request) {
  try {
    const session = await guard();
    const url = new URL(req.url);
    if (url.searchParams.get("step") === "finish") {
      const id = url.searchParams.get("id") ?? "";
      if (!UUID.test(id)) throw new UploadError("Envoi introuvable.", 404);
      return NextResponse.json(await finishAudioUpload(session, id));
    }
    const body = await req.json().catch(() => ({})) as { name?: string; size?: number };
    const id = await startAudioUpload(session, String(body.name ?? ""), Number(body.size));
    return NextResponse.json({ id, chunk: AUDIO_CHUNK });
  } catch (e) { return fail(e); }
}

export async function PUT(req: Request) {
  try {
    const session = await guard();
    const url = new URL(req.url);
    const id = url.searchParams.get("id") ?? "", n = Number(url.searchParams.get("n"));
    if (!UUID.test(id)) throw new UploadError("Envoi introuvable.", 404);
    if (Number(req.headers.get("content-length") ?? 0) > AUDIO_CHUNK) throw new UploadError("Morceau trop gros.", 413);
    const bytes = new Uint8Array(await req.arrayBuffer());
    await putAudioChunk(session, id, n, bytes);
    return NextResponse.json({ ok: true });
  } catch (e) { return fail(e); }
}
