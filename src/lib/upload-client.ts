"use client";

export type Uploaded = { id: string; url: string; mime: string; kind: "image" | "document"; name: string; size: number };

/** Réduit une image (2000 px max, JPEG) avant l'envoi ; les PDF sont envoyés tels quels. */
async function shrink(file: File, maxSide = 2000): Promise<Blob> {
  if (!file.type.startsWith("image/") || file.type === "image/gif") return file;
  try {
    const bmp = await createImageBitmap(file);
    const scale = Math.min(1, maxSide / Math.max(bmp.width, bmp.height));
    if (scale === 1 && file.size < 1.5 * 1024 * 1024 && /jpeg|png|webp/.test(file.type)) return file;
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bmp.width * scale);
    canvas.height = Math.round(bmp.height * scale);
    canvas.getContext("2d")!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
    return await new Promise<Blob>((res, rej) => canvas.toBlob((b) => (b ? res(b) : rej(new Error("conversion"))), "image/jpeg", 0.85));
  } catch {
    return file;
  }
}

export async function uploadFile(file: File, purpose: "public" | "testimony", opts: { medical?: boolean } = {}): Promise<Uploaded> {
  const blob = await shrink(file);
  const name = blob === file ? file.name : file.name.replace(/\.\w+$/, "") + ".jpg";
  const form = new FormData();
  form.set("file", blob, name);
  form.set("purpose", purpose);
  if (opts.medical) form.set("medical", "1");
  const res = await fetch("/api/upload", { method: "POST", body: form });
  const json = await res.json().catch(() => ({ error: "Envoi impossible." }));
  if (!res.ok) throw new Error(json.error ?? "Envoi impossible.");
  return json as Uploaded;
}
