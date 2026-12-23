"use client";
import { useRef, useState } from "react";
import { FileUp, Loader2 } from "lucide-react";
import { uploadFile } from "@/lib/upload-client";

/** Édition en PDF (hébergée dans Neon, 4 Mo max) ou lien externe. */
export function PdfField({ value, label = "Édition à lire", placeholder = "… ou lien vers l'édition (Calameo, Drive, site…)" }: { value: string; label?: string; placeholder?: string }) {
  const hosted = value.startsWith("/api/media/");
  const [pdf, setPdf] = useState(hosted ? value : "");
  const [link, setLink] = useState(hosted ? "" : value);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const input = useRef<HTMLInputElement>(null);
  return (
    <div className="space-y-2">
      <span className="label">{label}</span>
      <input type="hidden" name="pdf" value={pdf} />
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" className="btn btn-ghost" disabled={busy} onClick={() => input.current?.click()}>
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileUp className="h-4 w-4" />} {pdf ? "Remplacer le PDF" : "Envoyer le PDF"}
        </button>
        {pdf && <><a href={pdf} target="_blank" rel="noreferrer" className="text-sm text-msa-sky underline">Ouvrir le PDF</a>
          <button type="button" className="text-xs text-slate-500 underline" onClick={() => setPdf("")}>Retirer</button></>}
      </div>
      <input ref={input} type="file" accept="application/pdf" className="hidden" onChange={async (e) => {
        const f = e.target.files?.[0];
        e.target.value = "";
        if (!f) return;
        setBusy(true); setError("");
        try { setPdf((await uploadFile(f, "public")).url); } catch (err) { setError((err as Error).message); } finally { setBusy(false); }
      }} />
      {!pdf && <input className="input" name="link" value={link} onChange={(e) => setLink(e.target.value)} placeholder={placeholder} aria-label={label} />}
      <span className="block text-xs text-slate-500">PDF de 4 Mo maximum (au-delà, publiez-le ailleurs et collez le lien).</span>
      {error && <span role="alert" className="block text-xs text-red-700">{error}</span>}
    </div>
  );
}
