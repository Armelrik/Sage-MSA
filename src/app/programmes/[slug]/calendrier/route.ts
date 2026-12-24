import { getEvent } from "@/lib/data";
import { SITE_URL } from "@/lib/format";

const stamp = (iso: string) => new Date(iso).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
const esc = (s: string) => s.replace(/\\/g, "\\\\").replace(/[;,]/g, (c) => `\\${c}`).replace(/\r?\n/g, "\\n");
// Lignes de 75 octets au plus (RFC 5545).
const fold = (line: string) => { const out: string[] = []; let s = line; while (Buffer.byteLength(s) > 74) { let n = 74; while (Buffer.byteLength(s.slice(0, n)) > 74) n--; out.push(s.slice(0, n)); s = " " + s.slice(n); } out.push(s); return out.join("\r\n"); };

/** Fichier calendrier (.ics) avec rappels la veille et une heure avant. */
export async function GET(_: Request, { params }: { params: Promise<{ slug: string }> }) {
  const e = await getEvent((await params).slug);
  if (!e) return new Response("Programme introuvable", { status: 404 });
  const end = e.endsAt ?? new Date(new Date(e.startsAt).getTime() + 2 * 3600_000).toISOString();
  const url = `${SITE_URL.replace(/\/$/, "")}/programmes/${e.slug}`;
  const ics = [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Sage MSA//Programmes//FR", "CALSCALE:GREGORIAN", "METHOD:PUBLISH",
    "BEGIN:VEVENT", `UID:${e.id}@sage-msa`, `DTSTAMP:${stamp(new Date().toISOString())}`, `DTSTART:${stamp(e.startsAt)}`, `DTEND:${stamp(end)}`,
    `SUMMARY:${esc(e.name)}`, `LOCATION:${esc([e.venue, e.city, e.country].filter(Boolean).join(", "))}`,
    `DESCRIPTION:${esc(`${e.theme ? `Thème : ${e.theme}\n` : ""}${e.description}\n\n${url}`)}`, `URL:${url}`,
    "BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${esc(`Demain : ${e.name}`)}`, "TRIGGER:-P1D", "END:VALARM",
    "BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${esc(`Dans une heure : ${e.name}`)}`, "TRIGGER:-PT1H", "END:VALARM",
    "END:VEVENT", "END:VCALENDAR",
  ].map(fold).join("\r\n");
  return new Response(ics + "\r\n", {
    headers: { "content-type": "text/calendar; charset=utf-8", "content-disposition": `attachment; filename="${e.slug}.ics"`, "cache-control": "public, s-maxage=300" },
  });
}
