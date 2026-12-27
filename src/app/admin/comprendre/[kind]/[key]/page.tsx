import Link from "next/link";
import { notFound } from "next/navigation";
import { pageSession } from "@/lib/admin/guard";
import { AdminForm } from "@/components/admin/AdminForm";
import { DeleteButton } from "@/components/admin/DeleteButton";
import { Area, Grid, Text } from "@/components/admin/fields";
import { NotAllowed } from "@/components/admin/NotAllowed";
import { bookByOsis } from "@/lib/bible/books";
import { can } from "@/lib/permissions";
import { getTeaching } from "@/lib/teaching/data";
import {
  BOOK_SECTIONS, GROUP_SECTIONS, groupByKey, STATUS_LABELS,
  type BibleContent, type BookContent, type CharterContent, type GroupContent, type TeachingKind, type TestamentContent, type ThemeContent,
} from "@/lib/teaching/structure";
import { deleteTeachingAction, saveTeachingAction } from "../../actions";

export const metadata = { title: "Fiche — Comprendre la Bible" };

const PUBLIC: Record<TeachingKind, (key: string) => string> = {
  bible: () => "/comprendre#bible", testament: () => "/comprendre#testaments", groupe: (k) => `/comprendre/groupes/${k}`,
  livre: (k) => `/comprendre/livres/${bookByOsis(k)?.slug}`, theme: () => "/comprendre#parcours", charte: () => "/comprendre/charte",
};

function defaultTitle(kind: TeachingKind, key: string): string | null {
  if (kind === "livre") return bookByOsis(key)?.name ?? null;
  if (kind === "groupe") return groupByKey(key)?.name ?? null;
  if (kind === "testament") return key === "AT" ? "Ancien Testament" : key === "NT" ? "Nouveau Testament" : null;
  if (kind === "bible" && key === "bible") return "La Bible entière";
  if (kind === "charte" && key === "charte") return "Notre charte doctrinale et méthodologique";
  if (kind === "theme") return key === "nouveau" ? "" : null;
  return null;
}

export default async function EditTeaching({ params }: { params: Promise<{ kind: string; key: string }> }) {
  const { kind: k, key } = await params;
  const kind = k as TeachingKind;
  const session = await pageSession("teaching.write", `/admin/comprendre/${k}/${key}`);
  if (!session) return <NotAllowed />;
  if (!(kind in PUBLIC)) notFound();
  const e = key === "nouveau" ? null : await getTeaching<Record<string, unknown>>(kind, key, session.userId);
  const fallback = defaultTitle(kind, key);
  if (!e && fallback === null) notFound();
  const publisher = can(session.roles, "teaching.publish");
  const locked = e?.status === "publie" && !publisher;
  const c = (e?.content ?? {}) as Record<string, unknown>;
  const title = e?.title ?? fallback ?? "";

  const buttons = (
    <>
      {e?.status !== "publie" && <button name="intent" value="a_valider" className="btn btn-ghost">Soumettre au comité</button>}
      {publisher && e?.status !== "publie" && <button name="intent" value="publie" className="btn bg-emerald-700 text-white hover:bg-emerald-800">Publier</button>}
      {publisher && e?.status === "publie" && <button name="intent" value="brouillon" className="btn btn-ghost">Retirer de la publication</button>}
      {kind === "theme" && e && <DeleteButton action={deleteTeachingAction} id={`theme:${e.key}`} confirm="Supprimer ce parcours ?" />}
    </>
  );

  return (
    <div className="container-page max-w-3xl py-8">
      <Link href="/admin/comprendre" className="text-sm text-msa-sky">← Comprendre la Bible</Link>
      <div className="mt-2 flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-bold text-msa-deep">{title || "Nouveau parcours"}</h1>
        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-600">{e ? STATUS_LABELS[e.status] : "À rédiger"}</span>
        {e?.status === "publie" && <Link href={PUBLIC[kind](key)} className="text-sm text-msa-sky hover:underline">Voir sur le site</Link>}
      </div>
      <p className="mt-2 text-sm text-slate-600">
        Les références bibliques écrites en toutes lettres (« Genèse 1:26 », « Romains 4 ») deviennent des liens vers la Bible.
        Une ligne commençant par « - » forme une liste ; une ligne vide sépare les paragraphes.
      </p>
      {locked ? (
        <p className="card mt-6 p-5 text-sm text-slate-700">Cette fiche est publiée : seul le comité MSA peut la modifier ou la retirer de la publication pour la retravailler.</p>
      ) : (
        <AdminForm action={saveTeachingAction} className="card mt-6 p-5 sm:p-6" submitLabel="Enregistrer" extra={buttons}>
          <input type="hidden" name="kind" value={kind} />
          <input type="hidden" name="key" value={key} />
          <Grid>
            <Text label="Titre" name="title" defaultValue={title} required />
            <Text label={kind === "groupe" ? "Dimension principale" : kind === "livre" ? "Sous-titre (ex. Le livre des origines et des fondements)" : "Sous-titre"} name="subtitle" defaultValue={e?.subtitle} />
          </Grid>
          {kind === "bible" && <BibleFields c={c as BibleContent} summary={e?.summary} />}
          {kind === "testament" && <>
            <Area label="Présentation" name="summary" defaultValue={e?.summary} />
            <Text label="Repère (ex. 39 livres)" name="label" defaultValue={(c as TestamentContent).label} />
            <Area label="Principes dominants (un par ligne)" name="principles" rows={7} defaultValue={(c as TestamentContent).principles?.join("\n")} />
          </>}
          {kind === "groupe" && <>
            <Area label="Présentation (facultatif)" name="summary" defaultValue={e?.summary} />
            {GROUP_SECTIONS.map((s) => <Area key={s.key} label={s.title} name={`s_${s.key}`} rows={4} defaultValue={(c as GroupContent).sections?.[s.key]} />)}
          </>}
          {kind === "livre" && <BookFields c={c as BookContent} summary={e?.summary} />}
          {kind === "theme" && <>
            <Area label="Présentation du parcours" name="summary" defaultValue={e?.summary} />
            <Area label="Livres et personnages du parcours (un par ligne)" name="items" rows={6} defaultValue={(c as ThemeContent).items?.join("\n")} hint="Un nom de livre devient un lien vers sa fiche (ex. Romains, 1 Jean)." />
            <Text label="Ordre d'affichage" name="position" type="number" defaultValue={e?.position ?? 0} />
          </>}
          {kind === "charte" && <>
            <Area label="Les fondements (un par ligne)" name="foundations" rows={8} defaultValue={(c as CharterContent).foundations?.join("\n")} />
            <Area label="Les distinctions (une par ligne : Titre | Explication)" name="distinctions" rows={5} defaultValue={(c as CharterContent).distinctions?.map((d) => `${d.title} | ${d.text}`).join("\n")} />
            <Area label="Note sur la méthode et le canon" name="summary" defaultValue={e?.summary} />
          </>}
          {kind !== "theme" && <input type="hidden" name="position" value={e?.position ?? 0} />}
        </AdminForm>
      )}
    </div>
  );
}

function BibleFields({ c, summary }: { c: BibleContent; summary?: string }) {
  const axes = [...(c.axes ?? []), { name: "", message: "", development: "" }, { name: "", message: "", development: "" }];
  return (
    <>
      <Area label="Résumé de la Bible entière" name="summary" rows={8} defaultValue={summary} />
      <Text label="Phrase de conclusion" name="conclusion" defaultValue={c.conclusion} />
      <Area label="Références pour comprendre cette vision (une par ligne)" name="refs" rows={3} defaultValue={c.refs?.join("\n")} />
      <fieldset className="space-y-3">
        <legend className="label">Axes de lecture (laisser le nom vide pour retirer un axe)</legend>
        {axes.map((a, i) => (
          <div key={i} className="rounded-xl bg-slate-50 p-3 ring-1 ring-slate-200">
            <Grid>
              <Text label={`Axe ${i + 1}`} name={`axis_name_${i}`} defaultValue={a.name} />
              <Text label="Message central" name={`axis_message_${i}`} defaultValue={a.message} />
            </Grid>
            <Area label="Développement de l'axe" name={`axis_dev_${i}`} rows={3} defaultValue={a.development} />
          </div>
        ))}
      </fieldset>
      <Area label="Note sur les deux Testaments" name="testamentsNote" rows={3} defaultValue={c.testamentsNote} />
      <Area label="Le verset fondateur (Luc 24:45) : commentaire" name="foundingText" rows={5} defaultValue={c.foundingText} />
    </>
  );
}

function BookFields({ c, summary }: { c: BookContent; summary?: string }) {
  return (
    <>
      <Area label="En une phrase (ex. De la création du monde à…)" name="summary" rows={2} defaultValue={summary} />
      <Area label="Idée centrale" name="centralIdea" rows={3} defaultValue={c.centralIdea} />
      {BOOK_SECTIONS.map((s, i) => (
        <Area key={s.key} label={`${String(i + 1).padStart(2, "0")} — ${s.title}`} hint={s.hint} name={`s_${s.key}`} rows={4} defaultValue={c.sections?.[s.key]} />
      ))}
      <Area label="Tableau des principes (une ligne : Principe | Référence | Enseignement)" name="principles" rows={8}
        defaultValue={c.principles?.map((p) => `${p.principle} | ${p.ref} | ${p.teaching}`).join("\n")} />
      <Area label="Connexions bibliques (une ligne : Dans ce livre | Accomplissement ou écho | Référence)" name="connections" rows={6}
        defaultValue={c.connections?.map((x) => `${x.from} | ${x.to} | ${x.ref}`).join("\n")} />
    </>
  );
}
