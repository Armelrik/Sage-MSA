// Importe une traduction biblique du domaine public dans Neon (table bible_verses).
//
// Sources acceptées :
//   1. Un fichier JSON local : [{ "book": 1..66 | "Gen", "chapter": 1, "verse": 1, "text": "…" }, …]
//        npm run bible:import -- lsg ./lsg.json
//   2. L'API publique getBible (api.getbible.net), traductions ls1910 / martin / darby :
//        npm run bible:import -- lsg
//
// Vérifier les droits de chaque traduction avant import : seules les versions
// marquées `licensed` dans bible_versions sont affichées.
import "./neon-proxy";
import { readFileSync } from "node:fs";
import { createPool } from "../src/lib/db/pool";
import { BOOKS } from "../src/lib/bible/books";

const GETBIBLE_CODES: Record<string, string> = { lsg: "ls1910", martin: "martin", darby: "darby" };
type Row = { book: number; chapter: number; verse: number; text: string };

async function fromGetBible(code: string): Promise<Row[]> {
  const remote = GETBIBLE_CODES[code];
  if (!remote) throw new Error(`Pas de source getBible pour « ${code} »`);
  const rows: Row[] = [];
  for (const b of BOOKS) {
    const res = await fetch(`https://api.getbible.net/v2/${remote}/${b.order}.json`);
    if (!res.ok) throw new Error(`${b.name} : HTTP ${res.status}`);
    const data = await res.json() as { chapters: { chapter: number; verses: { verse: number; text: string }[] }[] };
    for (const ch of data.chapters) for (const v of ch.verses) rows.push({ book: b.order, chapter: ch.chapter, verse: v.verse, text: v.text.trim() });
    process.stdout.write(`\r${b.name.padEnd(25)} ${rows.length} versets`);
  }
  process.stdout.write("\n");
  return rows;
}

function fromFile(file: string): Row[] {
  const data = JSON.parse(readFileSync(file, "utf8")) as { book: number | string; chapter: number; verse: number; text: string }[];
  return data.map((r) => ({ ...r, book: typeof r.book === "number" ? r.book : BOOKS.find((b) => b.osis === r.book)!.order }));
}

async function main() {
  const [code = "lsg", file] = process.argv.slice(2);
  const rows = file ? fromFile(file) : await fromGetBible(code);
  const pool = createPool(process.env.DATABASE_URL!);
  const c = await pool.connect();
  try {
    const v = await c.query("select id from bible_versions where code = $1", [code]);
    if (!v.rowCount) throw new Error(`Traduction « ${code} » absente de bible_versions (lancer db:seed)`);
    await c.query("begin");
    for (let i = 0; i < rows.length; i += 500) {
      const chunk = rows.slice(i, i + 500);
      const params: unknown[] = [];
      const values = chunk.map((r, j) => { params.push(r.book, r.chapter, r.verse, r.text); return `($1, $${j * 4 + 2}, $${j * 4 + 3}, $${j * 4 + 4}, $${j * 4 + 5})`; });
      await c.query(`insert into bible_verses (version_id, book_id, chapter, verse, text) values ${values.join(",")}
        on conflict (version_id, book_id, chapter, verse) do update set text = excluded.text`, [v.rows[0].id, ...params]);
    }
    await c.query("commit");
    console.log(`${rows.length} versets importés pour ${code}.`);
  } catch (e) {
    await c.query("rollback");
    throw e;
  } finally {
    c.release();
    await pool.end();
  }
}

main().catch((e) => { console.error(e); process.exit(1); });
