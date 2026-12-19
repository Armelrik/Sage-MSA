"use client";
import { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { Check, ChevronLeft, ChevronRight, FileText, Loader2, Paperclip, Plus, Trash2 } from "lucide-react";
import { uploadFile } from "@/lib/upload-client";
import { submitTestimonyAction, type SubmitState } from "./actions";
import { parseRef } from "@/lib/bible/refs";

type Opt = { id: string; name: string };
type Ev = Opt & { date: string; speakerIds: string[]; churchId?: string; venue: string };

const STEPS = ["Identification", "Événement", "Récit", "Versets", "Médias", "Consentements", "Soumission"];
const ASSOC = [
  ["predication", "Communiqué pendant une prédication"],
  ["service_prophetique", "Communiqué pendant un service prophétique"],
  ["personnel", "Reçu ou médité personnellement"],
  ["priere", "Évoqué pendant un temps de prière"],
  ["a_posteriori", "Associé après l'événement"],
  ["autre", "Autre"],
] as const;

type Attachment = { id: string; url: string; name: string; kind: string; medical: boolean; caption?: string };
const MAX_FILES = 6;

const DRAFT_KEY = "sage-msa:temoignage-brouillon";

const initial = {
  name: "", email: "", phone: "", churchId: "", anonymous: false, publicName: "",
  eventId: "", eventDate: "", place: "", speakerId: "",
  title: "", situation: "", circonstances: "", deroulement: "", resultat: "", resultDate: "",
  categoryIds: [] as string[],
  verses: [] as { ref: string; version: string; association: string; note: string }[],
  videoUrl: "", videoStart: "", videoEnd: "",
  attachments: [] as Attachment[],
  consentPublication: false, consentMedia: false, consentPrivacy: false, website: "",
};

export function TestimonyWizard({ defaultName, churches, events, speakers, categories, canUpload }: { defaultName: string; churches: Opt[]; events: Ev[]; speakers: Opt[]; categories: Opt[]; canUpload: boolean }) {
  const [step, setStep] = useState(0);
  const [f, setF] = useState({ ...initial, name: defaultName });
  const [result, setResult] = useState<SubmitState | null>(null);
  const [pending, start] = useTransition();

  // Sauvegarde locale automatique du brouillon (jamais envoyée sans action de l'utilisateur)
  useEffect(() => {
    const saved = localStorage.getItem(DRAFT_KEY);
    if (saved) try { setF((x) => ({ ...x, ...JSON.parse(saved) })); } catch { /* ignore */ }
  }, []);
  useEffect(() => { localStorage.setItem(DRAFT_KEY, JSON.stringify(f)); }, [f]);

  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((x) => ({ ...x, [k]: v }));
  const err = (k: string) => result?.errors?.[k];

  const submit = (asDraft = false) => start(async () => {
    const r = await submitTestimonyAction({ ...f, attachments: f.attachments.map((a) => ({ id: a.id, caption: a.caption })), asDraft });
    setResult(r);
    if (r.ok) localStorage.removeItem(DRAFT_KEY);
    else if (r.errors) {
      const firstKey = Object.keys(r.errors)[0] ?? "";
      const stepOf: Record<string, number> = { name: 0, email: 0, churchId: 0, title: 2, situation: 2, deroulement: 2, resultat: 2, categoryIds: 2, videoUrl: 4, videoEnd: 4, consentPublication: 5, consentPrivacy: 5 };
      setStep(firstKey.startsWith("verses") ? 3 : stepOf[firstKey] ?? step);
    }
  });

  if (result?.ok)
    return (
      <div className="card mt-8 p-8 text-center">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100"><Check className="h-7 w-7 text-emerald-700" /></div>
        <h2 className="text-xl font-bold text-msa-deep">{result.status === "brouillon" ? "Brouillon enregistré" : "Témoignage soumis"}</h2>
        <p className="mt-2 text-slate-600">{result.message}</p>
        <Link href="/mon-espace" className="btn btn-primary mt-6">Suivre dans Mon espace</Link>
      </div>
    );

  return (
    <div className="mt-6">
      <ol className="no-scrollbar mb-6 flex gap-2 overflow-x-auto">
        {STEPS.map((s, i) => (
          <li key={s}>
            <button onClick={() => setStep(i)} className={`chip shrink-0 gap-1.5 text-xs ${i === step ? "chip-on" : i < step ? "bg-emerald-50 text-emerald-800" : "chip-off"}`}>
              <span className="font-bold">{i + 1}</span> {s}
            </button>
          </li>
        ))}
      </ol>

      <div className="card space-y-4 p-5 sm:p-6">
        {step === 0 && (
          <>
            <Field label="Nom et prénom" error={err("name")}><input className="input" value={f.name} onChange={(e) => set("name", e.target.value)} autoComplete="name" /></Field>
            <Field label="E-mail" error={err("email")}><input className="input" type="email" value={f.email} onChange={(e) => set("email", e.target.value)} autoComplete="email" /></Field>
            <Field label="Téléphone (facultatif)"><input className="input" type="tel" value={f.phone} onChange={(e) => set("phone", e.target.value)} autoComplete="tel" /></Field>
            <Field label="Église de rattachement" error={err("churchId")}>
              <select className="input" value={f.churchId} onChange={(e) => set("churchId", e.target.value)}>
                <option value="">Choisir…</option>
                {churches.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </Field>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={f.anonymous} onChange={(e) => set("anonymous", e.target.checked)} /> Publier de façon anonyme</label>
            {!f.anonymous && <Field label="Nom public affiché (ex. « Sœur A. K. »)"><input className="input" value={f.publicName} onChange={(e) => set("publicName", e.target.value)} placeholder={f.name} /></Field>}
            <input className="hidden" tabIndex={-1} aria-hidden value={f.website} onChange={(e) => set("website", e.target.value)} />
          </>
        )}

        {step === 1 && (
          <>
            <Field label="Programme concerné">
              <select className="input" value={f.eventId} onChange={(e) => {
                const ev = events.find((x) => x.id === e.target.value);
                setF((x) => ({ ...x, eventId: e.target.value, eventDate: ev?.date ?? x.eventDate, place: ev?.venue ?? x.place, speakerId: ev?.speakerIds[0] ?? x.speakerId }));
              }}>
                <option value="">Aucun / autre</option>
                {events.map((e) => <option key={e.id} value={e.id}>{e.name} — {e.date}</option>)}
              </select>
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Date"><input className="input" type="date" value={f.eventDate} onChange={(e) => set("eventDate", e.target.value)} /></Field>
              <Field label="Lieu"><input className="input" value={f.place} onChange={(e) => set("place", e.target.value)} /></Field>
            </div>
            <Field label="Intervenant">
              <select className="input" value={f.speakerId} onChange={(e) => set("speakerId", e.target.value)}>
                <option value="">Non précisé</option>
                {speakers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </Field>
          </>
        )}

        {step === 2 && (
          <>
            <Field label="Titre" error={err("title")}><input className="input" value={f.title} onChange={(e) => set("title", e.target.value)} placeholder="Ex. Restauration de mon emploi" /></Field>
            <Field label="Catégories" group error={err("categoryIds")}>
              <div className="flex flex-wrap gap-2">
                {categories.map((c) => {
                  const on = f.categoryIds.includes(c.id);
                  return <button type="button" key={c.id} onClick={() => set("categoryIds", on ? f.categoryIds.filter((x) => x !== c.id) : [...f.categoryIds, c.id])} className={`chip text-xs ${on ? "chip-on" : "chip-off"}`}>{c.name}</button>;
                })}
              </div>
            </Field>
            <Field label="Situation initiale" error={err("situation")}><textarea className="input min-h-24" value={f.situation} onChange={(e) => set("situation", e.target.value)} /></Field>
            <Field label="Circonstances"><textarea className="input min-h-20" value={f.circonstances} onChange={(e) => set("circonstances", e.target.value)} /></Field>
            <Field label="Déroulement" error={err("deroulement")}><textarea className="input min-h-28" value={f.deroulement} onChange={(e) => set("deroulement", e.target.value)} /></Field>
            <Field label="Résultat constaté" error={err("resultat")}><textarea className="input min-h-24" value={f.resultat} onChange={(e) => set("resultat", e.target.value)} /></Field>
            <Field label="Date du résultat"><input className="input" type="date" value={f.resultDate} onChange={(e) => set("resultDate", e.target.value)} /></Field>
          </>
        )}

        {step === 3 && (
          <>
            <p className="text-sm text-slate-600">Ajoutez les versets liés à votre témoignage. Ils deviendront cliquables et ouvriront le lecteur biblique.</p>
            {f.verses.map((v, i) => {
              const ok = parseRef(v.ref);
              return (
                <div key={i} className="space-y-3 rounded-xl bg-msa-mist p-4">
                  <div className="grid gap-3 sm:grid-cols-[1fr_140px_auto]">
                    <Field label="Référence" error={err(`verses.${i}.ref`) ?? (v.ref && !ok ? "Format : Marc 5:34" : undefined)}>
                      <input className="input" value={v.ref} placeholder="Marc 5:34" onChange={(e) => set("verses", f.verses.map((x, j) => (j === i ? { ...x, ref: e.target.value } : x)))} />
                    </Field>
                    <Field label="Version">
                      <select className="input" value={v.version} onChange={(e) => set("verses", f.verses.map((x, j) => (j === i ? { ...x, version: e.target.value } : x)))}>
                        <option value="lsg">LSG 1910</option><option value="martin">Martin</option><option value="darby">Darby</option><option value="kjf">King James Française</option>
                      </select>
                    </Field>
                    <button type="button" aria-label="Retirer" className="self-end p-3 text-slate-500" onClick={() => set("verses", f.verses.filter((_, j) => j !== i))}><Trash2 className="h-5 w-5" /></button>
                  </div>
                  <Field label="Type d'association">
                    <select className="input" value={v.association} onChange={(e) => set("verses", f.verses.map((x, j) => (j === i ? { ...x, association: e.target.value } : x)))}>
                      {ASSOC.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
                    </select>
                  </Field>
                  <Field label="Explication (facultatif)"><input className="input" value={v.note} onChange={(e) => set("verses", f.verses.map((x, j) => (j === i ? { ...x, note: e.target.value } : x)))} /></Field>
                </div>
              );
            })}
            <button type="button" className="btn btn-ghost" onClick={() => set("verses", [...f.verses, { ref: "", version: "lsg", association: "predication", note: "" }])}><Plus className="h-4 w-4" /> Ajouter un verset</button>
          </>
        )}

        {step === 4 && (
          <>
            <p className="text-sm text-slate-600">Proposez le lien de la prédication et le minutage du moment concerné : le responsable média vérifiera et créera l&apos;extrait.</p>
            <Field label="Lien vers la prédication (YouTube, Facebook)" error={err("videoUrl")}><input className="input" value={f.videoUrl} onChange={(e) => set("videoUrl", e.target.value)} placeholder="https://www.youtube.com/watch?v=…" /></Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Début (hh:mm:ss)"><input className="input" value={f.videoStart} onChange={(e) => set("videoStart", e.target.value)} placeholder="00:42:15" /></Field>
              <Field label="Fin (hh:mm:ss)" error={err("videoEnd")}><input className="input" value={f.videoEnd} onChange={(e) => set("videoEnd", e.target.value)} placeholder="00:45:30" /></Field>
            </div>
            <Attachments files={f.attachments} onChange={(v) => set("attachments", v)} canUpload={canUpload} />
          </>
        )}

        {step === 5 && (
          <>
            <Consent checked={f.consentPublication} onChange={(v) => set("consentPublication", v)} error={err("consentPublication")}>J&apos;autorise le comité MSA à publier mon témoignage sur Sage MSA après vérification.</Consent>
            <Consent checked={f.consentMedia} onChange={(v) => set("consentMedia", v)}>J&apos;autorise l&apos;utilisation des photos et vidéos que je fournis (droit à l&apos;image).</Consent>
            <p className="text-sm text-slate-600">Nom public choisi : <strong>{f.anonymous ? "Anonyme" : f.publicName || f.name || "—"}</strong></p>
            <Consent checked={f.consentPrivacy} onChange={(v) => set("consentPrivacy", v)} error={err("consentPrivacy")}>J&apos;accepte la <Link href="/confidentialite" className="underline" target="_blank">politique de confidentialité</Link>. Je peux demander le retrait ou la rectification à tout moment.</Consent>
          </>
        )}

        {step === 6 && (
          <div className="space-y-2 text-sm">
            <p><strong>Titre :</strong> {f.title || "—"}</p>
            <p><strong>Église :</strong> {churches.find((c) => c.id === f.churchId)?.name ?? "—"}</p>
            <p><strong>Programme :</strong> {events.find((e) => e.id === f.eventId)?.name ?? "—"}</p>
            <p><strong>Fichiers joints :</strong> {f.attachments.length || "aucun"}</p>
            <p><strong>Versets :</strong> {f.verses.map((v) => v.ref).filter(Boolean).join(", ") || "—"}</p>
            <p><strong>Publication :</strong> {f.anonymous ? "anonyme" : f.publicName || f.name}</p>
            {result && !result.ok && <p role="alert" className="rounded-lg bg-red-50 p-3 text-red-800">{result.message}</p>}
          </div>
        )}
      </div>

      <div className="mt-5 flex items-center gap-3">
        {step > 0 && <button className="btn btn-ghost" onClick={() => setStep(step - 1)}><ChevronLeft className="h-4 w-4" /> Précédent</button>}
        <button className="btn ml-auto text-sm text-slate-600 underline" disabled={pending} onClick={() => submit(true)}>Enregistrer le brouillon</button>
        {step < STEPS.length - 1 ? (
          <button className="btn btn-primary" onClick={() => setStep(step + 1)}>Suivant <ChevronRight className="h-4 w-4" /></button>
        ) : (
          <button className="btn btn-gold" disabled={pending} onClick={() => submit(false)}>{pending ? "Envoi…" : "Soumettre au comité"}</button>
        )}
      </div>
      {result && !result.ok && step !== 6 && <p role="alert" className="mt-3 text-sm text-red-700">{result.message}</p>}
    </div>
  );
}

function Attachments({ files, onChange, canUpload }: { files: Attachment[]; onChange: (v: Attachment[]) => void; canUpload: boolean }) {
  const [medical, setMedical] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const add = async (list: FileList | null) => {
    if (!list?.length) return;
    setBusy(true); setError("");
    const added: Attachment[] = [];
    for (const file of Array.from(list).slice(0, MAX_FILES - files.length)) {
      try {
        const r = await uploadFile(file, "testimony", { medical });
        added.push({ id: r.id, url: r.url, name: r.name, kind: r.kind, medical });
      } catch (e) { setError(`${file.name} : ${(e as Error).message}`); }
    }
    onChange([...files, ...added]);
    setBusy(false);
  };
  return (
    <div className="rounded-xl border border-dashed border-slate-300 p-4 text-sm">
      <p className="flex items-center gap-2 font-semibold text-msa-deep"><Paperclip className="h-4 w-4" /> Photos et documents (facultatif)</p>
      <p className="mt-1 text-slate-600">
        Photos (JPEG, PNG, WebP) ou PDF, {MAX_FILES} fichiers au plus. Ils restent privés : seuls le comité MSA et vous les voyez.
        Une photo ne sera publiée qu&apos;avec votre accord (étape suivante). Les justificatifs médicaux ne sont jamais publiés.
      </p>
      {files.length > 0 && (
        <ul className="mt-3 space-y-2">
          {files.map((a) => (
            <li key={a.id} className="flex items-center gap-3 rounded-lg bg-white p-2 ring-1 ring-slate-200">
              {a.kind === "image"
                // eslint-disable-next-line @next/next/no-img-element
                ? <img src={a.url} alt="" className="h-12 w-12 rounded object-cover" />
                : <span className="flex h-12 w-12 items-center justify-center rounded bg-msa-mist"><FileText className="h-5 w-5 text-msa-blue" /></span>}
              <span className="min-w-0 flex-1">
                <span className="block truncate">{a.name}</span>
                {a.medical && <span className="text-xs text-amber-800">Justificatif médical — confidentiel</span>}
              </span>
              <button type="button" aria-label={`Retirer ${a.name}`} className="p-2 text-slate-500" onClick={() => onChange(files.filter((x) => x.id !== a.id))}><Trash2 className="h-4 w-4" /></button>
            </li>
          ))}
        </ul>
      )}
      {canUpload ? files.length < MAX_FILES && (
        <div className="mt-3 flex flex-wrap items-center gap-4">
          <label className={`btn btn-ghost cursor-pointer ${busy ? "pointer-events-none opacity-60" : ""}`}>
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />} {busy ? "Envoi…" : "Ajouter des fichiers"}
            <input type="file" multiple accept="image/jpeg,image/png,image/webp,application/pdf" className="sr-only" disabled={busy}
              onChange={(e) => { const l = e.target.files; void add(l).then(() => { e.target.value = ""; }); }} />
          </label>
          <label className="flex items-center gap-2"><input type="checkbox" checked={medical} onChange={(e) => setMedical(e.target.checked)} /> Il s&apos;agit d&apos;un justificatif médical</label>
        </div>
      ) : <p className="mt-3 text-slate-500">Connectez-vous pour joindre des fichiers.</p>}
      {error && <p role="alert" className="mt-2 text-xs text-red-700">{error}</p>}
    </div>
  );
}

function Field({ label, error, group, children }: { label: string; error?: string; group?: boolean; children: React.ReactNode }) {
  // <label> relie le libellé au champ (lecteurs d'écran) ; un groupe de boutons utilise role="group".
  const body = (
    <>
      <span className="label">{label}</span>
      {children}
      {error && <span className="mt-1 block text-xs text-red-700">{error}</span>}
    </>
  );
  return group ? <div role="group" aria-label={label}>{body}</div> : <label className="block">{body}</label>;
}

function Consent({ checked, onChange, error, children }: { checked: boolean; onChange: (v: boolean) => void; error?: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="flex items-start gap-3 rounded-xl bg-msa-mist p-4 text-sm"><input type="checkbox" className="mt-1" checked={checked} onChange={(e) => onChange(e.target.checked)} /> <span>{children}</span></label>
      {error && <p className="mt-1 text-xs text-red-700">{error}</p>}
    </div>
  );
}
