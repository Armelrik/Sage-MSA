"use client";
import { useState, useTransition } from "react";
import { FileText, Lock, Globe } from "lucide-react";
import type { TestimonyFile } from "@/lib/storage";
import { togglePhotoAction } from "./actions";

export function TestimonyAttachments({ files, canPublish }: { files: TestimonyFile[]; canPublish: boolean }) {
  const [state, setState] = useState(() => Object.fromEntries(files.map((f) => [f.id, f.isPrivate])));
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  if (!files.length) return null;
  return (
    <div className="mt-3">
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Pièces jointes</p>
      <ul className="mt-2 flex flex-wrap gap-3">
        {files.map((f) => (
          <li key={f.id} className="w-36 text-xs">
            <a href={f.url} target="_blank" rel="noreferrer" className="block overflow-hidden rounded-lg ring-1 ring-slate-200">
              {f.kind === "image"
                // eslint-disable-next-line @next/next/no-img-element
                ? <img src={f.url} alt={f.caption ?? ""} className="h-24 w-full object-cover" />
                : <span className="flex h-24 items-center justify-center bg-msa-mist"><FileText className="h-8 w-8 text-msa-blue" /></span>}
            </a>
            <p className="mt-1 truncate" title={f.name ?? ""}>{f.name}</p>
            {f.medical ? <p className="flex items-center gap-1 text-amber-800"><Lock className="h-3 w-3" /> Justificatif médical</p>
              : state[f.id] ? <p className="flex items-center gap-1 text-slate-500"><Lock className="h-3 w-3" /> Privé</p>
              : <p className="flex items-center gap-1 text-emerald-700"><Globe className="h-3 w-3" /> Publiée</p>}
            {canPublish && !f.medical && f.kind === "image" && (state[f.id] ? f.mediaConsent : true) && (
              <button type="button" disabled={pending} className="mt-1 text-msa-sky underline"
                onClick={() => start(async () => {
                  setError("");
                  const r = await togglePhotoAction(f.id, f.testimonyId);
                  if (r.ok) setState((s) => ({ ...s, [f.id]: !!r.isPrivate })); else setError(r.error ?? "");
                })}>
                {state[f.id] ? "Publier avec le témoignage" : "Retirer du site"}
              </button>
            )}
            {canPublish && !f.medical && f.kind === "image" && state[f.id] && !f.mediaConsent && <p className="mt-1 text-slate-400">Pas d&apos;accord photo</p>}
          </li>
        ))}
      </ul>
      {error && <p role="alert" className="mt-1 text-xs text-red-700">{error}</p>}
    </div>
  );
}
