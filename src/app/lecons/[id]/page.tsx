import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getSession } from "@/lib/auth";
import { getQuestion } from "@/lib/lessons";
import { QuestionView } from "@/components/lessons/QuestionView";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ tri?: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const q = await getQuestion(null, (await params).id);
  return q ? { title: `${q.title} — Leçons du culte`, description: q.context || "Proposez votre leçon et votez pour celles qui vous édifient." } : {};
}

export default async function LessonPage({ params, searchParams }: Props) {
  const [{ id }, { tri }, session] = await Promise.all([params, searchParams, getSession()]);
  const q = await getQuestion(session, id);
  if (!q || (q.status !== "publie" && !session)) notFound();
  return <QuestionView q={q} session={session} order={tri === "recentes" ? "recentes" : "votes"} />;
}
