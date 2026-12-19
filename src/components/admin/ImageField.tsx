"use client";
import { useRef, useState } from "react";
import { ImagePlus, Loader2, X } from "lucide-react";
import { uploadFile } from "@/lib/upload-client";

/** Champ image : envoi dans Neon, aperçu, ou URL saisie à la main. */
export function ImageField({ label, name, defaultValue, hint, accept = "image/*", allowPdf = false }: {
  label: string; name: string; defaultValue?: string | null; hint?: string; accept?: string; allowPdf?: boolean;
}) {
  const [url, setUrl] = useState(defaultValue ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const isPdf = url.endsWith(".pdf") || (allowPdf && url.startsWith("/api/media/") && !url.match(/image/));
  return (
    <div>
      <span className="label">{label}</span>
      <input type="hidden" name={name} value={url} />
      <div className="flex flex-wrap items-start gap-3">
        {url && !allowPdf ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={url} alt="" className="h-24 w-36 rounded-lg object-cover ring-1 ring-slate-200" />
        ) : url ? (
          <a href={url} target="_blank" rel="noreferrer" className="chip chip-off text-xs">{isPdf ? "Document" : "Fichier"} envoyé — ouvrir</a>
        ) : null}
        <div className="flex flex-col gap-2">
          <button type="button" className="btn btn-ghost px-4 py-1.5" disabled={busy} onClick={() => input.current?.click()}>
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <ImagePlus className="h-4 w-4" />} {url ? "Remplacer" : "Envoyer un fichier"}
          </button>
          {url && <button type="button" className="flex items-center gap-1 text-xs text-slate-500 underline" onClick={() => setUrl("")}><X className="h-3 w-3" /> Retirer</button>}
        </div>
        <input ref={input} type="file" accept={allowPdf ? `${accept},application/pdf` : accept} className="hidden"
          onChange={async (e) => {
            const f = e.target.files?.[0];
            e.target.value = "";
            if (!f) return;
            setBusy(true); setError("");
            try { setUrl((await uploadFile(f, "public")).url); } catch (err) { setError((err as Error).message); } finally { setBusy(false); }
          }} />
      </div>
      <input className="input mt-2 text-xs" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="… ou adresse d'une image (https://…)" aria-label={`${label} — adresse`} />
      {hint && <span className="mt-1 block text-xs text-slate-500">{hint}</span>}
      {error && <span role="alert" className="mt-1 block text-xs text-red-700">{error}</span>}
    </div>
  );
}
