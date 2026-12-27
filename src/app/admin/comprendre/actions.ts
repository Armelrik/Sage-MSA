"use server";
import { revalidatePath } from "next/cache";
import { withUser } from "@/lib/db";
import { slugify } from "@/lib/data";
import { bookByOsis } from "@/lib/bible/books";
import { can } from "@/lib/permissions";
import { actionSession, dbError, str as raw, type ActionState } from "@/lib/admin/guard";
import { BOOK_SECTIONS, GROUP_SECTIONS, groupByKey, type TeachingKind, type TeachingStatus } from "@/lib/teaching/structure";

/** Texte saisi, retours à la ligne normalisés (les navigateurs envoient \r\n). */
const str = (f: FormData, k: string) => raw(f, k).replace(/\r\n?/g, "\n");

const KINDS: TeachingKind[] = ["bible", "testament", "groupe", "livre", "theme", "charte"];
const lines = (v: string) => v.split("\n").map((l) => l.trim()).filter(Boolean);
const cells = (v: string, n: number) => lines(v).map((l) => { const c = l.split("|").map((x) => x.trim()); while (c.length < n) c.push(""); return c.slice(0, n); });

function validKey(kind: TeachingKind, key: string): boolean {
  if (kind === "bible" || kind === "charte") return key === kind;
  if (kind === "testament") return key === "AT" || key === "NT";
  if (kind === "groupe") return !!groupByKey(key);
  if (kind === "livre") return !!bookByOsis(key);
  return /^[a-z0-9-]{1,40}$/.test(key);
}

function content(kind: TeachingKind, f: FormData): Record<string, unknown> {
  switch (kind) {
    case "bible": {
      const axes = [];
      for (let i = 0; i < 30; i++) {
        const name = str(f, `axis_name_${i}`);
        if (name) axes.push({ name, message: str(f, `axis_message_${i}`), development: str(f, `axis_dev_${i}`) });
      }
      return { conclusion: str(f, "conclusion"), refs: lines(str(f, "refs")), axes, testamentsNote: str(f, "testamentsNote"), foundingText: str(f, "foundingText") };
    }
    case "testament": return { label: str(f, "label"), principles: lines(str(f, "principles")) };
    case "groupe": return { dimension: str(f, "subtitle"), sections: Object.fromEntries(GROUP_SECTIONS.map((s) => [s.key, str(f, `s_${s.key}`)])) };
    case "livre": return {
      centralIdea: str(f, "centralIdea"),
      sections: Object.fromEntries(BOOK_SECTIONS.map((s) => [s.key, str(f, `s_${s.key}`)])),
      principles: cells(str(f, "principles"), 3).map(([principle, ref, teaching]) => ({ principle, ref, teaching })),
      connections: cells(str(f, "connections"), 3).map(([from, to, ref]) => ({ from, to, ref })),
    };
    case "theme": return { items: lines(str(f, "items")) };
    case "charte": return { foundations: lines(str(f, "foundations")), distinctions: cells(str(f, "distinctions"), 2).map(([title, text]) => ({ title, text })) };
  }
}

/** Enregistre une fiche. intent : (vide) garder l'état, a_valider, publie, brouillon (retirer de la publication). */
export async function saveTeachingAction(_: ActionState, f: FormData): Promise<ActionState> {
  const auth = await actionSession("teaching.write");
  if ("error" in auth) return auth;
  const kind = str(f, "kind") as TeachingKind;
  const isNewTheme = kind === "theme" && str(f, "key") === "nouveau";
  const title = str(f, "title");
  const key = isNewTheme ? slugify(title).slice(0, 40).replace(/-+$/, "") : str(f, "key");
  if (!KINDS.includes(kind) || !validKey(kind, key)) return { error: "Fiche inconnue." };
  if (!title) return { error: "Le titre est obligatoire." };
  const intent = str(f, "intent");
  const publisher = can(auth.session.roles, "teaching.publish");
  if ((intent === "publie" || intent === "brouillon") && !publisher) return { error: "La publication est réservée au comité MSA." };
  const data = content(kind, f);
  if (JSON.stringify(data).length > 190_000) return { error: "Fiche trop longue." };
  try {
    await withUser(auth.session.userId, async (c) => {
      const cur = (await c.query("select status from teaching_entries where kind = $1 and key = $2", [kind, key])).rows[0] as { status: TeachingStatus } | undefined;
      if (isNewTheme && cur) throw new Error("duplicate key");
      const status: TeachingStatus = intent === "publie" || intent === "a_valider" || intent === "brouillon" ? intent : cur?.status ?? "brouillon";
      await c.query(`insert into teaching_entries (kind, key, title, subtitle, summary, content, position, status, updated_by)
        values ($1, $2, $3, $4, $5, $6::jsonb, $7, $8, $9)
        on conflict (kind, key) do update set title = excluded.title, subtitle = excluded.subtitle, summary = excluded.summary,
          content = excluded.content, position = excluded.position, status = excluded.status, updated_by = excluded.updated_by`,
        [kind, key, title, str(f, "subtitle"), str(f, "summary"), JSON.stringify(data), Math.trunc(Number(str(f, "position") || 0)) || 0, status, auth.session.userId]);
    });
  } catch (e) {
    const m = e instanceof Error ? e.message : "";
    return { error: /comité/.test(m) ? m : dbError(e) };
  }
  revalidatePath("/comprendre", "layout");
  revalidatePath("/admin/comprendre", "layout");
  const message = intent === "publie" ? "Fiche publiée." : intent === "a_valider" ? "Fiche soumise au comité pour validation." : intent === "brouillon" ? "Fiche retirée de la publication." : "Fiche enregistrée.";
  return isNewTheme ? { ok: true, redirect: `/admin/comprendre/theme/${key}` } : { ok: true, message };
}

export async function deleteTeachingAction(_: ActionState, f: FormData): Promise<ActionState> {
  const auth = await actionSession("teaching.write");
  if ("error" in auth) return auth;
  const [kind, key] = str(f, "id").split(":");
  if (kind !== "theme") return { error: "Seuls les parcours peuvent être supprimés." };
  try {
    await withUser(auth.session.userId, (c) => c.query("delete from teaching_entries where kind = 'theme' and key = $1", [key]));
  } catch (e) {
    const m = e instanceof Error ? e.message : "";
    return { error: /comité/.test(m) ? m : dbError(e) };
  }
  revalidatePath("/comprendre", "layout");
  return { ok: true, redirect: "/admin/comprendre" };
}
