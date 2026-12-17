"use client";
import { useMemo, useState } from "react";
import { Plus } from "lucide-react";
import { BOOKS } from "@/lib/bible/books";
import { buildCustomPlan } from "@/lib/plans";
import { usePersonal } from "@/lib/personal";

export function CustomPlanForm() {
  const { update } = usePersonal();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [from, setFrom] = useState("Matt");
  const [to, setTo] = useState("John");
  const [perDay, setPerDay] = useState(1);
  const preview = useMemo(() => buildCustomPlan({ title, fromOsis: from, toOsis: to, perDay }), [title, from, to, perDay]);

  if (!open) {
    return (
      <button className="btn btn-ghost mt-6" onClick={() => setOpen(true)}>
        <Plus className="h-4 w-4" /> Créer mon propre plan
      </button>
    );
  }

  return (
    <form
      className="card mt-6 grid gap-4 p-5 sm:grid-cols-2"
      onSubmit={(e) => {
        e.preventDefault();
        if (!preview) return;
        update((s) => ({
          ...s,
          customPlans: [...s.customPlans, preview],
          plans: [...s.plans, { planSlug: preview.slug, startedOn: new Date().toISOString().slice(0, 10), completed: [], reminders: false }],
        }));
        setOpen(false);
        setTitle("");
      }}
    >
      <p className="text-lg font-semibold text-msa-deep sm:col-span-2">Nouveau plan personnel</p>
      <label className="grid gap-1 text-sm sm:col-span-2">
        Titre
        <input className="input" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Ex. Les Évangiles en 3 mois" maxLength={120} />
      </label>
      <label className="grid gap-1 text-sm">
        Du livre
        <select className="input" value={from} onChange={(e) => setFrom(e.target.value)}>
          {BOOKS.map((b) => <option key={b.osis} value={b.osis}>{b.name}</option>)}
        </select>
      </label>
      <label className="grid gap-1 text-sm">
        Au livre
        <select className="input" value={to} onChange={(e) => setTo(e.target.value)}>
          {BOOKS.map((b) => <option key={b.osis} value={b.osis}>{b.name}</option>)}
        </select>
      </label>
      <label className="grid gap-1 text-sm">
        Chapitres par jour
        <input className="input" type="number" min={1} max={20} value={perDay} onChange={(e) => setPerDay(Number(e.target.value))} />
      </label>
      <p className="self-end text-sm text-slate-600">{preview ? preview.description : "Le livre de fin doit suivre le livre de début."}</p>
      <div className="flex gap-2 sm:col-span-2">
        <button className="btn btn-primary" disabled={!preview}>Créer et commencer</button>
        <button type="button" className="btn btn-ghost" onClick={() => setOpen(false)}>Annuler</button>
      </div>
    </form>
  );
}
