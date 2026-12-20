import { searchBible } from "@/lib/data";
import { versionByCode } from "@/lib/bible/text";
import { bookByOsis } from "@/lib/bible/books";
import { ok } from "@/lib/api";

export async function GET(req: Request) {
  const u = new URL(req.url).searchParams;
  const q = (u.get("q") ?? "").trim().slice(0, 100);
  const version = versionByCode(u.get("version")).code;
  const results = q.length < 2 ? [] : await searchBible(version, q, 50);
  return ok({ results: results.map((r) => ({ ...r, ref: `${bookByOsis(r.book)?.name ?? r.book} ${r.chapter}:${r.verse}` })) }, { cache: 3600 });
}
