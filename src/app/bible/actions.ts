"use server";
import { getSession } from "@/lib/auth";
import { hasDatabase } from "@/lib/db";
import { importReads, loadReads, setChapterRead } from "@/lib/reading-server";
import type { ReadMap } from "@/lib/bible/reading";

const member = async () => {
  const s = await getSession();
  return s && !s.demo && hasDatabase() ? s : null;
};

/** Chapitres lus du membre ; null si non connecté (lecture gardée sur l'appareil). */
export async function loadReadsAction(local: ReadMap | null): Promise<ReadMap | null> {
  const s = await member();
  if (!s) return null;
  if (local && Object.keys(local).length) await importReads(s, local);
  return loadReads(s);
}

export async function setReadAction(version: string, book: string, chapter: number, read: boolean): Promise<{ ok: boolean }> {
  const s = await member();
  if (!s) return { ok: false };
  await setChapterRead(s, { version, book, chapter, read });
  return { ok: true };
}
