import { getChurches, getClips, getEvent, getSpeakers, getTestimonies } from "@/lib/data";
import { fail, ok } from "@/lib/api";
import { clipCard, eventCard, speakerCard, testimonyCard } from "@/lib/api-views";

export async function GET(_: Request, { params }: { params: Promise<{ slug: string }> }) {
  const e = await getEvent((await params).slug);
  if (!e) return fail("Programme introuvable.", 404);
  const [churches, speakers, clips, testimonies] = await Promise.all([getChurches(), getSpeakers(), getClips(), getTestimonies({ event: e.id })]);
  return ok({
    ...eventCard(e, churches), description: e.description, sessions: e.sessions ?? [],
    speakers: speakers.filter((s) => e.speakerIds.includes(s.id)).map(speakerCard),
    clips: clips.filter((c) => c.eventId === e.id).map(clipCard),
    testimonies: testimonies.map((t) => testimonyCard(t, churches)),
  }, { cache: 60 });
}
