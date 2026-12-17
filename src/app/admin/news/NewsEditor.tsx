"use client";
import { useActionState, useState } from "react";
import { saveNewsAction, type NewsState } from "./actions";

export function NewsEditor({ categories }: { categories: { slug: string; name: string }[] }) {
  const [state, action, pending] = useActionState(saveNewsAction, {} as NewsState);
  const [preview, setPreview] = useState(false);
  const [body, setBody] = useState("");
  const [title, setTitle] = useState("");
  return (
    <form action={action} className="card mt-6 space-y-4 p-6">
      <input className="input text-lg font-semibold" name="title" placeholder="Titre" value={title} onChange={(e) => setTitle(e.target.value)} required />
      <input className="input" name="subtitle" placeholder="Sous-titre" />
      <div className="grid gap-4 sm:grid-cols-2">
        <select className="input" name="category">{categories.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}</select>
        <input className="input" name="imageUrl" placeholder="URL de l'image principale" />
      </div>
      {preview ? (
        <div className="rounded-xl bg-msa-mist p-4"><p className="text-xl font-bold">{title}</p>{body.split(/\n{2,}/).map((p, i) => <p key={i} className="mt-2">{p}</p>)}</div>
      ) : (
        <textarea className="input min-h-64" name="body" placeholder="Contenu (paragraphes séparés par une ligne vide)" value={body} onChange={(e) => setBody(e.target.value)} required />
      )}
      {preview && <input type="hidden" name="body" value={body} />}
      <div className="flex flex-wrap items-center gap-4 text-sm">
        <label className="flex items-center gap-2"><input type="checkbox" name="featured" /> Mettre en avant sur l&apos;accueil</label>
        <label className="flex items-center gap-2">Programmer le <input type="datetime-local" name="scheduledFor" className="input w-auto py-1" /></label>
      </div>
      {state.error && <p role="alert" className="text-sm text-red-700">{state.error}</p>}
      {state.message && <p role="status" className="text-sm text-emerald-700">{state.message}</p>}
      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn btn-ghost" onClick={() => setPreview(!preview)}>{preview ? "Modifier" : "Prévisualiser"}</button>
        <button className="btn btn-ghost" name="intent" value="brouillon" disabled={pending}>Enregistrer le brouillon</button>
        <button className="btn btn-ghost" name="intent" value="programme" disabled={pending}>Programmer</button>
        <button className="btn btn-gold" name="intent" value="publie" disabled={pending}>Publier</button>
      </div>
    </form>
  );
}
