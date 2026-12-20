import { getMagazine } from "@/lib/data";
import { abs, ok } from "@/lib/api";

export async function GET() {
  const issues = await getMagazine();
  return ok({ issues: issues.map((m) => ({ ...m, cover: abs(m.cover) ?? null, url: abs(m.url) })) }, { cache: 300 });
}
